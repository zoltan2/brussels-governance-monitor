/**
 * Retrait des `utm_*` de la barre d'adresse, APRÈS que la visite a été remise
 * au traceur Umami. Exécute le script en ligne réel (`UMAMI_BEFORE_SEND_SCRIPT`)
 * dans un faux navigateur. Voir `umami-before-send.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import vm from 'node:vm';
import { UMAMI_BEFORE_SEND, UMAMI_BEFORE_SEND_SCRIPT } from './umami-before-send';

type Payload = { url?: string; referrer?: string; name?: string; [k: string]: unknown } | null;
type BeforeSend = (type: string, p: Payload) => Payload;

const ORIGINE = 'https://governance.brussels';
const ARRIVEE = `${ORIGINE}/fr/dossiers/lez?utm_source=bgm-digest&q=lez&utm_medium=email&utm_campaign=2026-w49#calendrier`;

interface Navigateur {
  hook: BeforeSend;
  location: URL;
  /** Appels à History.prototype.replaceState (le vrai, sans enveloppe). */
  natifs: { state: unknown; url: string }[];
  /** Appels à history.replaceState, enveloppé par Umami et par Next.js. */
  enveloppes: unknown[][];
  history: { state: unknown; replaceState: (...a: unknown[]) => void };
}

function charger(href = ARRIVEE, state: unknown = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: {} }): Navigateur {
  const location = new URL(href);
  const natifs: Navigateur['natifs'] = [];
  const enveloppes: unknown[][] = [];
  function History() {}
  History.prototype.replaceState = function (this: Navigateur['history'], s: unknown, _t: string, url: string) {
    natifs.push({ state: s, url });
    this.state = s;
    location.href = new URL(url, location.href).href;
  };
  // L'instance porte les enveloppes posées par le traceur Umami (qui compte
  // une nouvelle visite à chaque changement d'URL) et par Next.js.
  const history = Object.create(History.prototype) as Navigateur['history'];
  history.state = state;
  history.replaceState = (...a: unknown[]) => {
    enveloppes.push(a);
  };
  const fenetre: Record<string, unknown> = { history, History };
  const contexte = vm.createContext({
    window: fenetre,
    location,
    URL,
    URLSearchParams,
    setTimeout: (f: () => void, ms?: number) => setTimeout(f, ms),
  });
  vm.runInContext(UMAMI_BEFORE_SEND_SCRIPT, contexte);
  return { hook: fenetre[UMAMI_BEFORE_SEND] as BeforeSend, location, natifs, enveloppes, history };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("UTM retirées de la barre d'adresse après l'envoi de la visite", () => {
  it('la visite part avec ses UTM ; la barre est nettoyée ensuite, jamais avant', () => {
    const n = charger();
    const p = n.hook('event', { url: ARRIVEE, referrer: '' });
    // Charge utile de la visite : UTM intactes (attribution du digest).
    expect(p?.url).toBe(`${ORIGINE}/fr/dossiers/lez?utm_source=bgm-digest&utm_medium=email&utm_campaign=2026-w49`);
    // Rien n'est touché pendant le crochet : le traceur n'a pas encore envoyé.
    expect(n.natifs).toHaveLength(0);
    expect(n.location.search).toContain('utm_source');

    vi.runAllTimers();
    expect(n.natifs).toHaveLength(1);
    expect(n.location.href).toBe(`${ORIGINE}/fr/dossiers/lez?q=lez#calendrier`);
  });

  it("passe par le replaceState natif, avec l'état Next.js intact : pas de seconde visite comptée", () => {
    const etat = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { arbre: 1 } };
    const n = charger(ARRIVEE, etat);
    n.hook('event', { url: ARRIVEE });
    vi.runAllTimers();
    expect(n.enveloppes).toHaveLength(0);
    expect(n.natifs[0].state).toBe(etat);
  });

  it("nettoie aussi quand l'état Next.js a été effacé (replaceState(null) d'une fiche)", () => {
    const n = charger(ARRIVEE, null);
    n.hook('event', { url: ARRIVEE });
    vi.advanceTimersByTime(0);
    expect(n.location.search).toBe('?q=lez');
  });

  it("si Next.js remet l'adresse d'origine à l'hydratation, les UTM sont retirées de nouveau", () => {
    const n = charger();
    n.hook('event', { url: ARRIVEE });
    vi.advanceTimersByTime(0);
    expect(n.location.search).toBe('?q=lez');
    // Écriture initiale de Next.js, plus tard : adresse d'origine.
    n.location.href = ARRIVEE;
    vi.advanceTimersByTime(100);
    expect(n.location.search).toBe('?q=lez');
    expect(n.natifs).toHaveLength(2);
    expect(n.enveloppes).toHaveLength(0);
  });

  it('surveille 10 s au plus, puis ne touche plus à rien', () => {
    const n = charger();
    n.hook('event', { url: ARRIVEE });
    vi.advanceTimersByTime(11_000);
    n.location.href = ARRIVEE;
    vi.advanceTimersByTime(60_000);
    expect(n.location.search).toContain('utm_source');
  });

  it('ne touche jamais une autre page que celle d’arrivée', () => {
    const n = charger();
    n.hook('event', { url: ARRIVEE });
    // Le lecteur a quitté la page avant le nettoyage.
    n.location.href = `${ORIGINE}/fr/domaines?utm_source=autre`;
    vi.advanceTimersByTime(20_000);
    expect(n.natifs).toHaveLength(0);
  });

  it("ne nettoie pas quand l'envoi est annulé (page interne)", () => {
    const url = `${ORIGINE}/fr/admin?utm_source=x`;
    const n = charger(url);
    expect(n.hook('event', { url })).toBeNull();
    vi.runAllTimers();
    expect(n.natifs).toHaveLength(0);
  });

  it("ne nettoie que sur la visite de la page, pas sur un événement nommé ni une mesure", () => {
    const n = charger();
    n.hook('event', { url: ARRIVEE, name: 'clic-abonnement' });
    n.hook('performance', { url: ARRIVEE });
    vi.runAllTimers();
    expect(n.natifs).toHaveLength(0);
  });

  it("ne fait rien sans UTM dans l'adresse", () => {
    const url = `${ORIGINE}/fr/dossiers/lez?q=lez`;
    const n = charger(url);
    n.hook('event', { url });
    vi.runAllTimers();
    expect(n.natifs).toHaveLength(0);
  });

  it("une erreur du nettoyage n'annule jamais l'envoi de la visite", () => {
    const fenetre: Record<string, unknown> = {};
    // Pas de setTimeout ni d'History : la planification échoue.
    vm.runInContext(
      UMAMI_BEFORE_SEND_SCRIPT,
      vm.createContext({ window: fenetre, location: new URL(ARRIVEE), URL, URLSearchParams }),
    );
    const p = (fenetre[UMAMI_BEFORE_SEND] as BeforeSend)('event', { url: ARRIVEE });
    expect(p?.url).toContain('utm_source=bgm-digest');
  });

  it('une seule fois par chargement de page', () => {
    const n = charger();
    n.hook('event', { url: ARRIVEE });
    n.hook('event', { url: ARRIVEE });
    vi.runAllTimers();
    expect(n.natifs).toHaveLength(1);
  });
});

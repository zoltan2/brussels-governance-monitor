import { describe, it, expect, afterEach } from 'vitest';
import { renderMagazine } from '../render';
import { keepTogether, renderMagazineV2, repeats } from '../render-v2';
import { MAGAZINE_V2_CSS } from '../template-v2';
import type { MagazineDraft, MagazineItem } from '../types';

// Gabarit v2 (maquette du 27/09/2026) avec les corrections actées : palette du
// site, vouvoiement, Umami, Open Graph et canonique, statut tiré du niveau de
// confiance, sources par sujet, nuance titrée, « Comment lire » pour le lecteur.

function item(n: number, over: Partial<MagazineItem> = {}): MagazineItem {
  return {
    category: `Catégorie ${n} · Région`,
    short: `Court ${n}`,
    headline: `Titre du sujet ${n}.`,
    lead: `Chapeau du sujet ${n}, deux phrases au plus.`,
    path: '/fr/domaines/budget',
    stat: `${n}0 %`,
    stat_label: `libellé du chiffre ${n}`,
    facts: [`repère un du sujet ${n}`, `repère deux du sujet ${n}`],
    description: `Corps du sujet ${n}, assez long pour ressembler à un vrai paragraphe de magazine, avec une date et une source nommée dans le texte.`,
    nuance_title: `La nuance du sujet ${n}`,
    howto: `Texte de la nuance du sujet ${n}, qui dit ce que le chiffre ne mesure pas et comment le lire sans se tromper.`,
    confidence: n === 1 ? 'official' : n === 2 ? 'estimated' : 'unconfirmed',
    status: n === 1 ? 'Statistique publiée' : undefined,
    sources: [{ label: `Source ${n}`, url: `https://source.example/${n}`, kind: n === 1 ? 'primaire' : 'secondaire', note: 'précision' }],
    cover: n <= 3,
    ...over,
  };
}

function draft(): MagazineDraft {
  return {
    week: '2026-w39',
    weekShort: 's39',
    lang: 'fr',
    title: 'Digest BGM — Semaine 39 (21-27 septembre 2026)',
    generated_at: '2026-09-27',
    magazine: {
      version: 2,
      tagline: 'Six sujets, et ce que les chiffres ne disent pas.',
      closing_line: 'Retour lundi prochain.',
      period: '21 au 27 septembre 2026',
      consulted: '2026-09-27',
      items: [1, 2, 3, 4, 5, 6].map((n) => item(n)),
    },
  };
}

afterEach(() => {
  delete process.env.UMAMI_WEBSITE_ID;
});

describe('renderMagazineV2', () => {
  const html = renderMagazineV2(draft());

  it('est une page française avec un seul h1, une canonique et des balises Open Graph', () => {
    expect(html).toContain('<html lang="fr">');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain('<link rel="canonical" href="https://magazine.governance.brussels/s39/" />');
    expect(html).toContain('<meta property="og:title"');
    expect(html).toContain('<meta property="og:url" content="https://magazine.governance.brussels/s39/" />');
    expect(html).toContain('<meta name="description"');
  });

  it("porte une image d'aperçu produite par la route /og du site, à la langue de l'édition", () => {
    const m = html.match(/<meta property="og:image" content="([^"]+)" \/>/);
    expect(m).not.toBeNull();
    const url = new URL(m![1].replaceAll('&amp;', '&'));
    expect(`${url.origin}${url.pathname}`).toBe('https://governance.brussels/fr/og');
    expect(url.searchParams.get('title')).toBeTruthy();
    expect(JSON.parse(url.searchParams.get('stats') ?? '[]').length).toBeGreaterThan(0);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  });

  it("garde dans l'image seulement les chiffres dont les libellés tiennent dans la largeur", () => {
    const long = 'x'.repeat(60);
    const d = draft();
    d.magazine!.items = d.magazine!.items.map((it) => ({ ...it, cover: true, stat_label: long }));
    const out = renderMagazineV2(d);
    const u = new URL(out.match(/<meta property="og:image" content="([^"]+)" \/>/)![1].replaceAll('&amp;', '&'));
    expect(JSON.parse(u.searchParams.get('stats')!)).toHaveLength(2);
  });

  it('ouvre sur la couverture, la période et le sommaire des six sujets', () => {
    expect(html).toContain('21 au 27 septembre 2026');
    expect(html).toContain('Six sujets');
    const toc = html.slice(html.indexOf('id="sommaire"'));
    for (let n = 1; n <= 6; n++) expect(toc).toContain(`Court ${n}`);
    expect((html.match(/class="toc-link"/g) ?? []).length).toBe(6);
  });

  it('donne du rythme : couverture en deux colonnes, panneau du chiffre inversé sur les feuilles claires', () => {
    // Retour de Zoltán du 04/10/2026 : « travaille la couverture et l’alternance des couleurs ».
    expect(html).toContain('class="inner cover-grid"');
    expect(html).toContain('class="cover-issue"');
    const first = html.slice(html.indexOf('id="sujet-01-'), html.indexOf('id="sujet-02-'));
    const second = html.slice(html.indexOf('id="sujet-02-'), html.indexOf('id="sujet-03-'));
    expect(first).toContain('class="stat-panel inverse"');
    expect(second).toContain('class="stat-panel"');
    expect(first).toContain('<span class="rank-mark" aria-hidden="true">01</span>');
  });

  it('met en couverture les trois sujets marqués, pas les autres', () => {
    const cover = html.slice(html.indexOf('class="cover-numbers"'), html.indexOf('id="sommaire"'));
    expect(cover).toContain('10\u00a0%');
    expect(cover).toContain('30\u00a0%');
    expect(cover).not.toContain('40\u00a0%');
  });

  // Revue du s46 sur téléphone (15/11/2026) : en-tête sur deux lignes, libellé
  // collé au bord de la tuile, chiffre du sommaire sans son libellé.
  it('téléphone : en-tête raccourci, tuile avec marge droite, chiffre du sommaire libellé', () => {
    expect(html).toContain('<span class="brand-long">Le magazine · </span>');
    expect(html).toMatch(/@media\(max-width:520px\)\{\.brand-long\{display:none\}/);
    expect(html).toContain('.site-nav li,.brand{white-space:nowrap}');
    expect(html).toMatch(/\.cover-side \.cover-number\{[^}]*padding:\.9rem 1\.1rem \.9rem 1\.1rem/);
    const toc = html.slice(html.indexOf('class="toc-list"'), html.indexOf('id="sujet-01-'));
    expect(toc.match(/<span class="toc-stat">[^<]+<small> [^<]+<\/small><\/span>/g)).toHaveLength(draft().magazine!.items.length);
    expect(html).toContain('.toc-stat small{display:none}');
  });

  it('rend pour chaque sujet le chapeau, la nuance titrée et les repères', () => {
    expect(html).toContain('Chapeau du sujet 4');
    expect(html).toContain('<h3 class="nuance-title">La nuance du sujet 4</h3>');
    expect(html).toContain('repère deux du sujet 4');
  });

  it('ne montre ni source, ni lien vers un média, ni précision de statut : la porte d’entrée, c’est le site', () => {
    // Décision de Zoltán du 04/10/2026 : le magazine renvoie au site, où vivent les sources.
    expect(html).not.toContain('Sources et périmètre');
    expect(html).not.toContain('source.example');
    expect(html).not.toContain('Références consultées');
    expect(html).not.toContain('Statistique publiée');
    expect(html).not.toMatch(/Source (primaire|secondaire|tierce)/);
  });

  it('affiche un statut sobre tiré du niveau de confiance de la fiche', () => {
    expect(html).toContain('Donnée officielle');
    expect(html).toContain('Estimation');
    expect(html).toContain('À confirmer');
    expect(html).not.toContain('presse');
  });

  it('se termine par la carte de visite et un seul au revoir', () => {
    expect(html).toContain('Zoltán Jánosi');
    expect(html).toContain('Mon métier consiste à rendre lisible');
    expect(html).toContain('Édité par Advice That SRL');
    expect(html).toContain('contact@brusselsgovernance.be');
    // La phrase de clôture du numéro (« Retour lundi prochain. ») dit déjà au
    // revoir : la formule du gabarit ne la double plus (15/11/2026).
    expect(html).toContain('<h2 id="cloture-titre">Retour lundi prochain.</h2>');
    expect(html).not.toContain('À lundi prochain.');
    // Demande de Zoltán du 04/10/2026 : « Recevoir le digest » mène à l'abonnement.
    expect(html).toContain('href="https://governance.brussels/fr/subscribe">Recevoir le digest</a>');
    expect(html).not.toContain('/fr/digest"');
    expect(html.indexOf('Mon métier consiste')).toBeGreaterThan(html.indexOf('id="comment-lire"'));
  });

  it('vouvoie le lecteur et s’adresse à lui dans « Comment lire »', () => {
    expect(html).toContain('Choisissez');
    expect(html).not.toMatch(/\bChoisis ton\b/);
    expect(html).toContain('Comment lire');
    expect(html).not.toMatch(/citez-la/i);
  });

  it('utilise la palette du site et aucun tiret cadratin dans ses propres textes', () => {
    expect(html).not.toContain('#9a3c28');
    expect(html).not.toContain('#26392e');
    expect(html).not.toContain('—');
  });

  it('relie chaque sujet à sa fiche sur le site et porte la mesure Umami quand elle est réglée', () => {
    expect(html).toContain('href="https://governance.brussels/fr/domaines/budget"');
    process.env.UMAMI_WEBSITE_ID = 'abc';
    expect(renderMagazineV2(draft())).toContain('data-website-id="abc"');
  });
});

describe('renderMagazine aiguille vers le gabarit v2', () => {
  it('rend le gabarit v2 quand le bloc porte version: 2, l’ancien sinon', () => {
    const d = draft();
    expect(renderMagazine(d)).toBe(renderMagazineV2(d));
    const v1 = { ...d, magazine: { ...d.magazine!, version: undefined } };
    expect(renderMagazine(v1)).not.toContain('id="sommaire"');
  });
});

// Éditions traduites (spec magazine trilingue, 15/11/2026).
describe('renderMagazineV2, éditions nl et en', () => {
  const d = draft();
  const fr = renderMagazineV2(d);
  const frSeul = renderMagazineV2(d, { locale: 'fr', editions: ['fr'] });
  const frTrois = renderMagazineV2(d, { locale: 'fr', editions: ['fr', 'nl', 'en'] });
  const nlDraft: MagazineDraft = {
    ...d,
    lang: 'nl',
    magazine: { ...d.magazine!, items: d.magazine!.items.map((it) => ({ ...it, path: '/nl/domeinen/budget' })) },
  };
  const nl = renderMagazineV2(nlDraft, { locale: 'nl', editions: ['fr', 'nl', 'en'] });
  const en = renderMagazineV2(d, { locale: 'en', editions: ['fr', 'nl', 'en'] });

  it('français seul : la page est exactement celle d’avant, sans lien entre éditions', () => {
    expect(frSeul).toBe(fr);
    expect(fr).not.toContain('hreflang');
    expect(fr).not.toContain('class="editions"');
  });

  it('plusieurs éditions : hreflang et sélecteur vers les autres, pas vers soi', () => {
    for (const html of [frTrois, nl, en]) {
      expect(html).toContain('<link rel="alternate" hreflang="fr" href="https://magazine.governance.brussels/s39/" />');
      expect(html).toContain('<link rel="alternate" hreflang="nl" href="https://magazine.governance.brussels/nl/s39/" />');
      expect(html).toContain('<link rel="alternate" hreflang="en" href="https://magazine.governance.brussels/en/s39/" />');
    }
    const selecteur = nl.slice(nl.indexOf('class="editions"'), nl.indexOf('</nav>'));
    expect(selecteur).toContain('<span aria-current="true">NL</span>');
    expect(selecteur).toContain('href="https://magazine.governance.brussels/s39/"');
    expect(selecteur).toContain('href="https://magazine.governance.brussels/en/s39/"');
    expect(selecteur).not.toContain('href="https://magazine.governance.brussels/nl/s39/"');
  });

  it('édition nl : langue, adresse canonique, liens du site et textes du gabarit en néerlandais', () => {
    expect(nl).toContain('<html lang="nl">');
    expect(nl).toContain('<link rel="canonical" href="https://magazine.governance.brussels/nl/s39/" />');
    expect(nl).toContain('content="nl_BE"');
    expect(nl).toContain('href="https://governance.brussels/nl"');
    expect(nl).toContain('href="https://governance.brussels/nl/subscribe"');
    expect(nl).toContain('Verken het thema op governance.brussels');
    expect(nl).toContain('Brussel, achter de cijfers.');
    expect(nl).toContain('Officieel gegeven');
    expect(nl).toContain('Uitgegeven door Advice That SRL');
    expect(nl).not.toContain('https://governance.brussels/fr');
  });

  it('édition traduite : aucun texte français du gabarit ne reste', () => {
    const francais = ['Sommaire', 'Comment lire', 'Le site ↗', 'Explorer les sujets', 'La nuance qui compte', 'Donnée officielle', 'À confirmer', 'Qui écrit', 'À lundi prochain', 'Recevoir le digest', 'Ce numéro', 'Adresse de ce numéro', 'Semaine 39', 'Édité par', 'Mon métier'];
    for (const html of [nl, en]) for (const texte of francais) expect(html, texte).not.toContain(texte);
    expect(en).toContain('<html lang="en">');
    expect(en).toContain('Published by Advice That SRL');
    expect(en).toContain('Week 39');
  });

  it('l’ancien gabarit n’existe qu’en français', () => {
    const v1: MagazineDraft = { ...d, magazine: { ...d.magazine!, version: 1 } };
    expect(() => renderMagazine(v1, { locale: 'nl' })).toThrow(/version 2/);
    expect(() => renderMagazine(v1)).not.toThrow();
  });
});

// Retour de Zoltán sur la répétition du s46 (15/11/2026) : « Tot volgende
// maandag. » deux fois de suite en clôture, pareil en français et en anglais.
describe('clôture sans répétition', () => {
  const avec = (closing_line: string, locale: 'fr' | 'nl' | 'en') => {
    const d = draft();
    return renderMagazineV2({ ...d, magazine: { ...d.magazine!, closing_line } }, { locale });
  };

  it('la formule d’au revoir disparaît quand la phrase de clôture la dit déjà', () => {
    expect(avec('Retour lundi prochain.', 'fr')).not.toContain('class="a-lundi"');
    expect(avec('Tot volgende maandag.', 'nl')).not.toContain('class="a-lundi"');
    expect(avec('Back next Monday.', 'en')).not.toContain('class="a-lundi"');
    // La phrase de clôture, elle, reste.
    expect(avec('Tot volgende maandag.', 'nl')).toContain('<h2 id="cloture-titre">Tot volgende maandag.</h2>');
  });

  it('elle reste quand la phrase de clôture dit autre chose', () => {
    expect(avec('Le budget se vote le 18 décembre.', 'fr')).toContain('<p class="a-lundi">À lundi prochain.</p>');
    expect(avec('De begroting wordt op 18 december gestemd.', 'nl')).toContain('<p class="a-lundi">Tot volgende maandag.</p>');
  });

  it('repeats compare les mots, sans accents ni casse', () => {
    expect(repeats('Retour LUNDI prochain !', 'À lundi prochain.')).toBe(true);
    expect(repeats('Retour lundi.', 'À lundi prochain.')).toBe(false);
    expect(repeats('', 'À lundi prochain.')).toBe(false);
  });
});


describe('affichage des chiffres', () => {
  it('retient le signe avec le nombre et les tranches de milliers', () => {
    expect(keepTogether('Flandre +5 % ; 10 719 faillites, 60 000 €, 286 M€')).toBe(
      'Flandre +5\u00a0%\u00a0; 10\u00a0719 faillites, 60\u00a0000\u00a0€, 286\u00a0M€',
    );
    expect(keepTogether('« astuces »')).toBe('«\u00a0astuces\u00a0»');
  });

  it('ne lie pas une date à une année ni un mot ordinaire', () => {
    expect(keepTogether('le 31 décembre 2026 à 9 heures')).toBe('le 31 décembre 2026 à 9 heures');
    expect(keepTogether('en 2025 2026')).toBe('en 2025 2026');
  });

  it('demande des chiffres de même hauteur', () => {
    expect(MAGAZINE_V2_CSS).toContain('font-variant-numeric:lining-nums');
  });
});

// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Le contrat JSON commun impose `fenetre` au premier niveau de chaque bloc :
 * Search Console est en heure du Pacifique, Umami en UTC. Un rapprochement
 * entre un chiffre de l'un et un chiffre de l'autre est faux si leurs
 * fenêtres diffèrent sans qu'on le dise ; cette page doit donc les afficher
 * côte à côte, chacune avec son fuseau nommé en clair, jamais fusionnées ni
 * devinées.
 *
 * Refonte du 09/11/2026 (lot 3, spec bgm-ops section 5 et 14) : l'unique
 * lecteur, le lundi matin sur téléphone, demande d'abord « est-ce grave, et
 * pourquoi ? ». La page répond en tête (En bref, L'essentiel), puis dit quoi
 * faire ; la méthode et les tableaux de vérification passent en annexes.
 */
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/seo-report', async (importOriginal) => {
  const reel = await importOriginal<typeof import('@/lib/seo-report')>();
  return { ...reel, readSeoReport: vi.fn() };
});
// Le seuil de couverture lit le nombre réel d'URL du plan du site, qui
// importe tout le contenu (absent en CI quand les tests unitaires tournent).
vi.mock('@/lib/site-stats', () => ({ getNombreDePages: () => 708 }));
vi.mock('@/lib/require-admin', () => ({ requireAdmin: vi.fn().mockResolvedValue(undefined) }));

import { readSeoReport, type RapportSeo } from '@/lib/seo-report';
import AdminRapportPage from './page';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function blocOk<T>(donnees: T, fenetre: RapportSeo['blocs']['gsc']['fenetre'] = null): any {
  return {
    status: 'ok' as const,
    message: null,
    generatedAt: new Date().toISOString(),
    scriptSha256: 'a'.repeat(64),
    fenetre,
    donnees,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function blocEnPanne(status: 'error' | 'blocked' | 'absent', message: string | null): any {
  return {
    status,
    message,
    generatedAt: null,
    scriptSha256: null,
    fenetre: null,
    donnees: null,
  };
}

const DONNEES_GSC_VIDES = {
  totaux: { clics: null, impressions: null, ctr: null, position: null },
  totauxPrecedents: { clics: null, impressions: null, ctr: null, position: null },
  clicsBelgique: null,
  clicsBelgiquePrecedents: null,
  fenetre: null,
  pages: [],
  requetes: [],
  partRequetes: null,
  opportunitesTitre: [],
  actions: [],
  actionsEcartees: null,
  publieRecemment: { liste: [], total: null },
  requetesEmergentes: [],
  totauxBelgique: null,
  totauxBelgiquePrecedents: null,
  clicsBelgiqueParJour: null,
  clicsBelgiqueParJourPrecedent: null,
  parLangue: null,
  requetesBelgique: false,
};

const DONNEES_UMAMI_VIDES = {
  visites: null,
  visitesIa: [],
  pagesEntree: [],
  profondeur: null,
  evenements: null,
  referents: null,
  visitesParChemin: [],
  evenementsParNom: null,
  inscriptions: null,
  visitesParLangue: null,
};

const DONNEES_CRAWL_VIDES = { pages: [], bloquees: null, echecs: null };

const RAPPORT_NEUTRE = {
  blocs: {
    gsc: blocOk(DONNEES_GSC_VIDES),
    umami: blocOk(DONNEES_UMAMI_VIDES),
    crawl: blocOk(DONNEES_CRAWL_VIDES),
  },
  fraicheur: { gsc: null, umami: null, crawl: null },
} satisfies RapportSeo;

async function rendrePage() {
  return render(await AdminRapportPage({ params: Promise.resolve({ locale: 'fr' }) }));
}

describe('AdminRapportPage', () => {
  // Une section = une question, dans l'ordre où le lecteur se les pose
  // (spec du 09/11/2026, section 5). « Par langue » n'apparaît qu'avec ses
  // données : voir le test de cette section.
  it("range les sections dans l'ordre des questions, du verdict aux annexes", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    const titres = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titres).toEqual([
      'En bref',
      "L'essentiel",
      'À faire',
      'Recherche Google',
      "D'où viennent les lecteurs",
      'Pages modifiées récemment',
      'Santé technique',
      'Annexes',
    ]);
  });

  it('ne saute aucun niveau de titre', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      serie: [
        {
          semaine: '2026-W45',
          gsc: {
            fin: '2026-11-07',
            clicsBelgique: 860,
            clicsBelgiquePrecedents: 1012,
            clicsMonde: 1092,
            impressionsBelgique: 26513,
          },
          umami: {
            fin: '2026-11-07',
            visites: 5511,
            visitesIa: 383,
            inscriptions: 33,
            sansReferent: 2948,
          },
        },
      ],
    } satisfies RapportSeo);
    const { container } = await rendrePage();
    const niveaux = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) =>
      Number(h.tagName[1]),
    );
    expect(niveaux[0]).toBe(1);
    for (let i = 1; i < niveaux.length; i++) {
      expect(niveaux[i] - niveaux[i - 1]).toBeLessThanOrEqual(1);
    }
  });

  // Palette du site : slate, bleu foncé, blanc, ambre (jetons warning-*).
  // Jamais de rouge ni de vert, aucune classe `dark:` (les jetons s'adaptent
  // seuls), aucune couleur Tailwind brute pour l'ambre.
  it("n'emploie ni rouge, ni vert, ni ambre brut, ni classe dark:", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        gsc: blocEnPanne('error', 'HTTP 403'),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({ pages: [], bloquees: 0, echecs: 0 }),
      },
    } satisfies RapportSeo);
    const { container } = await rendrePage();
    const classes = Array.from(container.querySelectorAll('[class]'))
      .map((el) => el.getAttribute('class') ?? '')
      .join(' ');
    expect(classes).not.toMatch(/\b(dark:|text-red|bg-red|text-green|bg-green|amber-)/);
    expect(classes).toContain('warning');
  });

  it('affiche les fenêtres Search Console et Umami côte à côte, chacune avec son fuseau nommé', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-08-24',
          fin: '2026-09-20',
          fuseau: 'America/Los_Angeles',
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES, {
          debut: '2026-08-24',
          fin: '2026-09-20',
          fuseau: 'UTC',
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();

    // « Search Console » apparaît deux fois en <dt> dans « À propos de ce
    // relevé » (fenêtre, puis empreinte de script) : la fenêtre est la
    // première du document.
    const fenetreGsc = screen
      .getAllByText('Search Console', { selector: 'dt' })[0]
      .closest('div')
      ?.querySelector('dd');
    const fenetreUmami = screen
      .getAllByText('Umami', { selector: 'dt' })[0]
      .closest('div')
      ?.querySelector('dd');

    // Fuseau nommé en clair, pas l'identifiant IANA brut.
    expect(fenetreGsc?.textContent).toContain('heure du Pacifique');
    expect(fenetreUmami?.textContent).toContain('UTC');
    // Date lisible (JJ/MM/AAAA), pas l'ISO complet avec heure.
    expect(fenetreGsc?.textContent).toContain('24/08/2026');
    expect(fenetreGsc?.textContent).not.toContain('T00:00:00');
    expect(screen.queryByText(/ne rapprochez jamais un chiffre Search Console/)).toBeNull();
  });

  function sectionEssentiel(): Element | null {
    return screen.getByText("L'essentiel", { selector: 'h2' }).closest('section');
  }

  // Précision de l'éditeur (2026-09-20) : la question des périodes doit se
  // comprendre sans descendre en bas de page. Depuis la refonte, la
  // permission (fenêtres alignées) est une explication de méthode, repliée
  // dans « Comment lire » de L'essentiel ; seul le désaccord reste visible.
  it("autorise le rapprochement dans « Comment lire » de L'essentiel quand les fenêtres coïncident, avec ses deux réserves en français simple", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-08-24',
          fin: '2026-09-20',
          fuseau: 'America/Los_Angeles',
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES, {
          debut: '2026-08-24',
          fin: '2026-09-20',
          fuseau: 'UTC',
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const synthese = sectionEssentiel()?.querySelector('details [data-testid="rapprochement"]');
    expect(synthese).not.toBeNull();
    expect(sectionEssentiel()?.querySelector('[role="alert"]')).toBeNull();
    // La permission.
    expect(synthese?.textContent).toMatch(/mêmes 28 jours.*vous pouvez rapprocher/);
    // Réserve 1 : le retard de consolidation de Search Console.
    expect(synthese?.textContent).toMatch(/trois jours de retard/);
    // Réserve 2 : le décalage de fuseau, sans jargon technique entre
    // parenthèses.
    expect(synthese?.textContent).toMatch(/fuseaux différents/);
    expect(synthese?.textContent).not.toContain('(');
  });

  // Correctif lisibilité (2026-09-20) : la collecte peut renvoyer des
  // fenêtres Search Console et Umami qui ne coïncident pas (désynchronisation).
  // La page doit alors le dire explicitement, au-dessus des quatre chiffres,
  // aussi nettement qu'une alerte (ambre, role="alert"), jamais à la seule
  // couleur.
  it("affiche un avertissement ambre au-dessus des chiffres de L'essentiel quand les fenêtres ne coïncident pas", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-08-24',
          fin: '2026-09-20',
          fuseau: 'America/Los_Angeles',
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES, {
          debut: '2026-08-20',
          fin: '2026-09-16',
          fuseau: 'UTC',
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const synthese = sectionEssentiel()?.querySelector('[role="alert"]');
    expect(synthese?.textContent).toMatch(/ne coïncident pas/);
    expect(synthese?.textContent).toMatch(/ne rapprochez pas/);
    expect(synthese?.getAttribute('role')).toBe('alert');
    // Jeton adaptatif (clair et sombre), jamais une couleur Tailwind brute.
    expect(synthese?.className).toContain('warning');
    expect(synthese?.className).not.toContain('amber');
    expect(synthese?.textContent).not.toMatch(/mêmes 28 jours/);
    expect(sectionEssentiel()?.querySelector('[data-testid="rapprochement"]')).toBeNull();
  });

  // Une fenêtre manquante (bloc en panne, déjà signalé par sa bannière)
  // n'ajoute pas une seconde alerte ambre : l'ambre ne sert qu'à une
  // anomalie réelle. La phrase interdit quand même le rapprochement.
  it("n'alerte pas en ambre une fenêtre manquante, mais interdit le rapprochement", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    const essentiel = sectionEssentiel();
    expect(essentiel?.querySelector('[role="alert"]')).toBeNull();
    expect(essentiel?.textContent).toMatch(/indisponible : ne rapprochez pas leurs chiffres/);
  });

  it("n'invente pas de dates pour une fenêtre absente", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.getAllByText(/fenêtre indisponible/i).length).toBeGreaterThan(0);
  });

  it('ne mentionne aucun historique de semaines', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByText(/historique/i)).toBeNull();
  });

  // Red team (2026-09-20) : clicsBelgiquePrecedents est une fenêtre de
  // 28 jours, pas « la semaine précédente » — le chiffre était juste,
  // l'étiquette était fausse, à au moins trois endroits.
  it('nomme la fenêtre de comparaison « 28 jours », jamais « semaine précédente »', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByText(/semaine précédente/i)).toBeNull();
    expect(screen.getAllByText(/28 jours précédents/).length).toBeGreaterThan(0);
  });

  function statPagesPassees(): Element | null | undefined {
    return screen
      .getByText('Pages passées', { selector: 'dt' })
      .closest('div')
      ?.querySelector('dd');
  }

  it('affiche indisponible quand pages est absent, pas un zéro', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({ pages: null, bloquees: null, echecs: null }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(statPagesPassees()?.textContent).toBe('indisponible');
  });

  // Comportement explicitement demandé (relecture design) : une couverture
  // nulle est la panne la plus bruyante possible côté technique. Elle doit
  // s'afficher en alerte ambre, jamais comme un « Alertes techniques 0 »
  // calme et gris, même quand bloquées et échecs valent zéro.
  it('affiche une alerte ambre quand la couverture du crawl est nulle, jamais un zéro neutre', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({ pages: [], bloquees: 0, echecs: 0 }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const dd = statPagesPassees();
    expect(dd?.textContent).toMatch(/couverture/);
    expect(dd?.className).toContain('warning');
    // La carte qui l'entoure est en vigilance, pas neutre.
    expect(dd?.closest('div')?.className).toContain('warning');
  });

  // Distinct du cas « couverture nulle » ci-dessus : ici le crawl a bien
  // trouvé des pages (100), mais très en dessous des 708 URL du plan du site
  // (valeur simulée de getNombreDePages). Ce cas
  // n'emprunte pas le même chemin de code que le zéro strict.
  it('affiche une alerte ambre quand la couverture du crawl est très inférieure au sitemap, sans être nulle', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: Array.from({ length: 100 }, (_, i) => ({
            url: `https://governance.brussels/fr/${i}`,
            statut: 200,
            canonical: null,
            titre: 'Titre',
            description: 'Description',
            hreflang: ['fr'],
          })),
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const dd = statPagesPassees();
    expect(dd?.textContent).toMatch(/100.*couverture très faible/);
    expect(dd?.className).toContain('warning');
  });

  // Couverture bonne et aucune anomalie : la phrase affirmative, qui porte
  // le compte, remplace la carte « Pages passées » ; rien n'y est en ambre.
  it('affiche un compte neutre quand la couverture est bonne', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: Array.from({ length: 630 }, (_, i) => ({
            url: `https://governance.brussels/fr/${i}`,
            statut: 200,
            canonical: null,
            titre: 'Titre',
            description: 'Description',
            hreflang: ['fr'],
          })),
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const sante = screen.getByText('Santé technique', { selector: 'h2' }).closest('section');
    expect(sante?.textContent).toMatch(/630 pages contrôlées, aucune anomalie\./);
    expect(sante?.innerHTML).not.toMatch(/warning|amber/);
  });

  // La tuile du hub pointe vers #actions : l'ancre doit rester sur la
  // section « À faire ».
  function sectionActions(): Element | null {
    return document.querySelector('[data-testid="actions-suggerees"]');
  }

  it('garde l’ancre #actions sur la section À faire, qui contient les actions puis les titres à revoir', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    const { container } = await rendrePage();
    const section = container.querySelector('section#actions');
    expect(section?.querySelector('h2')?.textContent).toBe('À faire');
    const sousTitres = Array.from(section?.querySelectorAll('h3') ?? []).map((h) => h.textContent);
    expect(sousTitres).toEqual(['Actions suggérées', 'Titres à revoir']);
  });

  it('dit la panne du bloc GSC dans la section Actions, jamais « aucune action »', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocEnPanne('error', 'HTTP 403'),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionActions()?.textContent ?? '';
    expect(texte).toMatch(/indisponible/);
    expect(texte).not.toMatch(/Aucune action/);
  });

  // Comportement explicitement demandé (relecture design) : un bloc GSC
  // « ok » mais entièrement vide (aucune mesure) est un payload suspect,
  // pas une semaine sans action.
  it('dit indisponible, pas « aucune action », quand le bloc GSC est ok mais sans la moindre mesure', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({ ...DONNEES_GSC_VIDES, actions: [] }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionActions()?.textContent ?? '';
    expect(texte).toMatch(/indisponible/);
    expect(texte).not.toMatch(/Aucune action/);
  });

  it('affiche une bannière role="alert" pour un bloc en panne et un bloc bloqué', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocEnPanne('error', 'HTTP 403'),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocEnPanne('blocked', 'sonde bloquée'),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const textesAlertes = screen.getAllByRole('alert').map((a) => a.textContent ?? '');
    expect(textesAlertes.some((t) => t.includes('Search Console') && t.includes('en panne'))).toBe(
      true,
    );
    expect(textesAlertes.some((t) => t.includes('Crawl technique') && t.includes('bloqué'))).toBe(
      true,
    );
    // Pas de tiret cadratin dans les nouveaux textes.
    expect(textesAlertes.join('')).not.toContain('—');
  });

  function sectionActionsListItems(): Element[] {
    return Array.from(sectionActions()?.querySelectorAll('ul > li') ?? []);
  }

  function rapportAvecActions(actionsEcartees: number | null, geste: string | null) {
    return {
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actionsEcartees,
          actions: [
            {
              regle: 'position-glisse',
              url: 'https://governance.brussels/fr/dossiers/lez',
              preuve: 'position 7,1 contre 5, 1 000 impressions contre 1 000',
              titre: 'Position qui glisse : /fr/dossiers/lez',
              priorite: 5,
              fenetre: null,
              geste,
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo;
  }

  it('affiche le geste de chaque action (règles v2)', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(0, 'Vérifier la fraîcheur de la fiche.'));
    await rendrePage();
    expect(sectionActionsListItems()[0].textContent).toContain('Geste : Vérifier la fraîcheur de la fiche.');
  });

  it('affiche la raison quand la collecte la donne, et se tait sans elle', async () => {
    const avecRaison = rapportAvecActions(0, null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (avecRaison.blocs.gsc.donnees as any).actions[0].raison =
      "La moyenne baisse surtout parce que la page apparaît sur de nouvelles requêtes.";
    vi.mocked(readSeoReport).mockResolvedValue(avecRaison);
    const { unmount } = await rendrePage();
    expect(sectionActionsListItems()[0].textContent).toContain(
      'Pourquoi : La moyenne baisse surtout parce que la page apparaît sur de nouvelles requêtes.',
    );
    unmount();
    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(0, null));
    await rendrePage();
    expect(sectionActionsListItems()[0].textContent).not.toContain('Pourquoi');
  });

  it('bilan des actions passées : chiffres de la page et du site, recul manquant dit en clair', async () => {
    const rapport = {
      ...rapportAvecActions(0, null),
      bilans: [
        {
          regle: 'chute-clics-be',
          chemin: '/fr/dossiers/lez',
          titre: 'Chute de clics : /fr/dossiers/lez',
          semainesAffichee: 5,
          depart: { semaine: '2026-W41', fin: '2026-10-09', clics: 60, impressions: 642, position: 7.8, clicsSite: 1010 },
          apres4: { semaine: '2026-W45', fin: '2026-11-06', clics: 31, impressions: 869, position: 8.6, clicsSite: 878 },
          apres8: null,
        },
      ],
    } satisfies RapportSeo;
    vi.mocked(readSeoReport).mockResolvedValue(rapport);
    await rendrePage();
    const bloc = screen.getByTestId('bilans-actions');
    const texte = bloc.textContent ?? '';
    expect(texte).toContain('montrée dans 5 relevés');
    expect(texte).toContain('au 09/10/2026');
    expect(texte).toContain('pas encore de recul');
    expect(texte).toContain('Après 4 semaines : clics de la page \u221229 (\u221248,3 %), clics belges du site \u2212132 (\u221213,1 %).');
    expect(bloc.querySelector('a')?.getAttribute('href')).toBe('https://governance.brussels/fr/dossiers/lez');
    expect(texte).not.toContain('—');
  });

  it('bilan : indisponible sans données, phrase dédiée si la liste est vide', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(0, null));
    const { unmount } = await rendrePage();
    expect(screen.getByTestId('bilans-actions').textContent).toContain('indisponible');
    unmount();
    vi.mocked(readSeoReport).mockResolvedValue({ ...rapportAvecActions(0, null), bilans: [] });
    await rendrePage();
    expect(screen.getByTestId('bilans-actions').textContent).toContain("Aucune action à suivre dans l'historique.");
  });

  it('sans geste (relevé antérieur), ni libellé vide ni « null »', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(null, null));
    await rendrePage();
    const texte = sectionActionsListItems()[0].textContent ?? '';
    expect(texte).not.toMatch(/Geste|null/);
  });

  it('dit combien d actions sont écartées, au singulier comme au pluriel, et se tait à 0 ou sans compte', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(4, null));
    const { unmount } = await rendrePage();
    expect(screen.getByTestId('actions-ecartees').textContent).toBe('Et 4 autres actions, moins prioritaires, non affichées.');
    unmount();

    vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(1, null));
    const deuxieme = await rendrePage();
    expect(screen.getByTestId('actions-ecartees').textContent).toBe('Et 1 autre action, moins prioritaire, non affichée.');
    deuxieme.unmount();

    for (const compte of [0, null]) {
      vi.mocked(readSeoReport).mockResolvedValue(rapportAvecActions(compte, null));
      const rendu = await rendrePage();
      expect(screen.queryByTestId('actions-ecartees')).toBeNull();
      rendu.unmount();
    }
  });

  it("tait la ligne « Fenêtre » d'une action quand la valeur est indisponible", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'titre-manquant',
              url: 'https://governance.brussels/fr/page-1',
              preuve: 'Aucun titre détecté.',
              titre: null,
              priorite: 1,
              fenetre: { debut: null, fin: null, fuseau: null },
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const items = sectionActionsListItems();
    expect(items).toHaveLength(1);
    expect(items[0].textContent).not.toMatch(/Fenêtre/);
  });

  it("affiche la ligne « Fenêtre » d'une action quand la valeur est disponible", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'titre-manquant',
              url: 'https://governance.brussels/fr/page-1',
              preuve: 'Aucun titre détecté.',
              titre: null,
              priorite: 1,
              fenetre: {
                debut: '2026-08-21',
                fin: '2026-09-17',
                fuseau: 'America/Los_Angeles',
              },
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const items = sectionActionsListItems();
    expect(items[0].textContent).toMatch(/Fenêtre/);
  });

  it("n'affiche pas deux fois la même URL quand le titre de l'action est l'URL entière", async () => {
    const url = 'https://governance.brussels/fr/page-tres-longue-a-corriger';
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'titre-manquant',
              url,
              preuve: 'Aucun titre détecté.',
              titre: url,
              priorite: 1,
              fenetre: null,
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    // Le titre (premier <p>, en gras) ne doit pas répéter l'URL entière
    // affichée par ailleurs : combien de fois l'URL apparaît-elle en propre
    // texte de nœud dans l'action, tous éléments confondus ?
    const occurrences = Array.from(item.querySelectorAll('p, a')).filter(
      (el) => el.textContent === url,
    );
    expect(occurrences).toHaveLength(0);
    expect(screen.queryByText(url, { selector: 'p.font-semibold' })).toBeNull();
    // Le chemin (forme abrégée) reste affiché via le lien.
    expect(item.querySelector('a')?.textContent).toBe('/fr/page-tres-longue-a-corriger');
  });

  // Correctif lisibilité (2026-09-20, lecture du premier rapport réel) :
  // sans titre fourni, le repli affichait `règle : chemin`, alors que le
  // chemin est déjà répété juste en dessous par le lien. Une seule des deux
  // occurrences doit rester.
  it("sans titre fourni, n'affiche le chemin qu'une fois (dans le lien, pas dans le titre de repli)", async () => {
    const url = 'https://governance.brussels/fr/page-1';
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'titre-manquant',
              url,
              preuve: 'Aucun titre détecté.',
              titre: null,
              priorite: 1,
              fenetre: null,
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    const titre = item.querySelector('p.font-semibold');
    expect(titre?.textContent).toBe('titre-manquant');
    expect(titre?.textContent).not.toContain('/fr/page-1');
    expect(item.querySelector('a')?.textContent).toBe('/fr/page-1');
  });

  // Correctif lisibilité (2026-09-20) : la fenêtre d'une action venait
  // toujours étiquetée « Search Console », même pour un relevé UTC (donc pas
  // Search Console, dont la fenêtre est en heure du Pacifique). Constaté en
  // production : « 20/09/2026 → 20/09/2026 (UTC, celle de Search Console) »
  // pour un relevé du passage technique. Cette fenêtre à un seul jour (début
  // = fin) n'est en plus pas une période : elle doit se lire « Relevé du
  // 20 septembre 2026 », sans arrow ni nom de bloc.
  it("n'annonce jamais Search Console pour une fenêtre d'un seul jour, et l'affiche comme un relevé, pas une période", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'trafic-assistants-page-figee',
              url: 'https://governance.brussels/fr/page-2',
              preuve: 'Page inchangée depuis 90 jours malgré du trafic.',
              titre: null,
              priorite: 2,
              fenetre: { debut: '2026-09-20', fin: '2026-09-20', fuseau: 'UTC' },
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    expect(item.textContent).toMatch(/Relevé du 20 septembre 2026/);
    expect(item.textContent).not.toMatch(/→/);
    expect(item.textContent).not.toMatch(/Search Console/);
  });

  // Fenêtre multi-jours réellement issue de Search Console (heure du
  // Pacifique) : elle doit continuer à le dire, l'attribution correcte
  // n'est retirée que pour les fenêtres qui n'en viennent pas réellement.
  it('nomme Search Console pour une fenêtre multi-jours en heure du Pacifique', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'titre-manquant',
              url: 'https://governance.brussels/fr/page-3',
              preuve: 'Aucun titre détecté.',
              titre: null,
              priorite: 1,
              fenetre: { debut: '2026-08-21', fin: '2026-09-17', fuseau: 'America/Los_Angeles' },
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    expect(item.textContent).toMatch(/Search Console/);
  });

  // Fenêtre multi-jours en UTC (donc pas Search Console, dont la fenêtre est
  // en heure du Pacifique) : ne doit pas non plus annoncer Search Console à
  // tort, même hors du cas à un seul jour couvert par le test précédent.
  it('ne nomme pas Search Console pour une fenêtre multi-jours en UTC', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'trafic-assistants-page-figee',
              url: 'https://governance.brussels/fr/page-5',
              preuve: 'Page inchangée depuis 90 jours malgré du trafic.',
              titre: null,
              priorite: 2,
              fenetre: { debut: '2026-08-24', fin: '2026-09-20', fuseau: 'UTC' },
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    expect(item.textContent).toMatch(/Fenêtre/);
    expect(item.textContent).not.toMatch(/Search Console/);
  });

  // Correctif lisibilité (2026-09-20) : « 1 visites d'assistants », accord
  // fautif constaté dans une preuve d'action réelle.
  it("accorde le singulier dans la preuve d'une action (« 1 visite d'assistant », pas « 1 visites d'assistants »)", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          clicsBelgique: 10,
          actions: [
            {
              regle: 'trafic-assistants-page-figee',
              url: 'https://governance.brussels/fr/page-4',
              preuve: "1 visites d'assistants en 90 jours sans mise à jour.",
              titre: null,
              priorite: 3,
              fenetre: null,
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const item = sectionActionsListItems()[0];
    expect(item.textContent).toMatch(/1 visite d'assistant en 90 jours/);
    expect(item.textContent).not.toMatch(/1 visites d'assistants/);
  });

  // En-tête : une ligne d'état par source, en texte, avec la date des
  // DONNÉES ; avant le premier h2 (le verdict), lisible sur téléphone sans
  // défiler.
  it("affiche une ligne d'état par source sous le h1, avant le premier chiffre", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: {
        gsc: { label: 'en retard : dernier relevé il y a 10 j', level: 'stale' },
        umami: null,
        crawl: null,
      },
    } satisfies RapportSeo);

    await rendrePage();
    const lignes = screen.getByRole('list', { name: 'État des sources' });
    const items = Array.from(lignes.querySelectorAll('li')).map((li) => li.textContent);
    expect(items).toEqual([
      'Search Console : en retard : dernier relevé il y a 10 j, date des données indisponible',
      'Umami : fraîcheur inconnue, date des données indisponible',
      'Passage technique : fraîcheur inconnue, date des données indisponible',
    ]);
    const retard = screen.getByText('en retard : dernier relevé il y a 10 j', {
      selector: 'li span',
    });
    expect(retard.className).toContain('text-warning-fg');
    expect(
      screen.getByText('fraîcheur inconnue', { selector: 'li:nth-child(2) span' }).className,
    ).not.toContain('warning');
    const verdict = lignes;
    // Situé avant le premier h2 (En bref).
    const h1 = screen.getByRole('heading', { level: 1 });
    const premierH2 = screen.getAllByRole('heading', { level: 2 })[0];
    const position = h1.compareDocumentPosition(verdict);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const positionVsH2 = verdict.compareDocumentPosition(premierH2);
    expect(positionVsH2 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('dit « à jour » avec la date des données, et « en panne » sans date pour un bloc tombé', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-10-11',
          fin: '2026-11-07',
          fuseau: 'America/Los_Angeles',
        }),
        umami: blocEnPanne('error', 'HTTP 500'),
        crawl: blocOk(DONNEES_CRAWL_VIDES, {
          debut: '2026-11-09',
          fin: '2026-11-09',
          fuseau: 'UTC',
        }),
      },
      fraicheur: {
        gsc: { label: 'relevé il y a 2 h', level: 'fresh' },
        umami: null,
        crawl: { label: 'relevé il y a 2 h', level: 'fresh' },
      },
    } satisfies RapportSeo);
    await rendrePage();
    const items = Array.from(
      screen.getByRole('list', { name: 'État des sources' }).querySelectorAll('li'),
    ).map((li) => li.textContent);
    expect(items).toEqual([
      "Search Console : à jour, données jusqu'au 07/11/2026",
      'Umami : en panne',
      'Passage technique : à jour, contrôle du 09/11/2026',
    ]);
    expect(screen.getByText('en panne', { selector: 'li span' }).className).toContain('warning');
  });

  it('affiche les horodatages en heure de Bruxelles, jamais en UTC', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.queryByText(/Relevé \(UTC\)/)).toBeNull();
    expect(screen.getAllByText(/Relevé \(heure de Bruxelles\)/).length).toBeGreaterThan(0);
  });

  // Constaté le 09/11/2026 : la page demandait de comparer chaque bloc à
  // « sha256sum deploy/seo-report/bloc-XXX.mjs sur le dépôt », alors que la
  // collecte écrit UNE empreinte de l'ensemble (bgm-seo-report.sh) dans les
  // trois fichiers. La comparaison ne pouvait jamais tomber juste.
  it('affiche une seule empreinte de la collecte et la commande qui la reproduit', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByText(/bloc-gsc\.mjs/)).toBeNull();
    const commande = screen.getByText(/\| sha256sum$/);
    expect(commande.textContent).toContain('cat bgm-seo-report.sh seo-report/main.mjs');
    expect(commande.textContent).toContain('LC_ALL=C');
    expect(screen.queryByText(/ne viennent pas du même passage/)).toBeNull();
  });

  it('signale des empreintes différentes entre blocs, bloc par bloc', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        crawl: { ...RAPPORT_NEUTRE.blocs.crawl, scriptSha256: 'b'.repeat(64) },
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getByText(/ne viennent pas du même passage/)).toBeDefined();
  });

  function pageCrawl(url: string, statut: number | null) {
    return { url, statut, canonical: null, titre: 'Titre', description: 'Desc', hreflang: ['fr'] };
  }

  // Red team (2026-09-20) : la table « Pages sans statut 200 » rangeait
  // parmi les pages cassées celles dont le statut est inconnu (`null`) —
  // une page jamais contrôlée n'est pas prouvée cassée.
  it("distingue une page au statut inconnu d'une page réellement cassée dans la table", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: [pageCrawl('/a', 404), pageCrawl('/b', null), pageCrawl('/c', 200)],
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.getByText('/a')).toBeDefined();
    expect(screen.queryByText('/b')).toBeNull();
    expect(screen.queryByText('/c')).toBeNull();
    // La page au statut inconnu doit être comptée ailleurs, pas silencieuse.
    const statutInconnu = screen
      .getByText('Pages au statut inconnu', { selector: 'dt' })
      .closest('div')
      ?.querySelector('dd');
    expect(statutInconnu?.textContent).toBe('1');
  });

  // Red team (2026-09-20) : la liste tronque à vingt sans dire combien
  // restent.
  it('annonce le reste quand la liste des pages cassées est tronquée à vingt', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: [
            ...Array.from({ length: 25 }, (_, i) => pageCrawl(`/cassee-${i}`, 500)),
            ...Array.from({ length: 600 }, (_, i) => pageCrawl(`/ok-${i}`, 200)),
          ],
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.getByText(/20 premières sur 25/)).toBeDefined();
  });

  // Correctif lisibilité (2026-09-20) : l'éditeur lit les chiffres bien
  // avant d'atteindre « À propos de ce relevé ». Chaque section doit
  // annoncer sa fenêtre en dates lisibles, sous son propre titre.
  function fenetresParSection() {
    // « Search Console », « Umami » et « Passage technique » sont chacun
    // titre d'un h3 dans Chiffres clés ET d'un h3 dans Détails : on prend le
    // premier du document (Chiffres clés, lu avant Détails).
    return {
      gsc: screen.getAllByRole('heading', { level: 3, name: 'Search Console' })[0]
        .nextElementSibling,
      umami: screen.getAllByRole('heading', { level: 3, name: 'Umami' })[0].nextElementSibling,
      crawl: screen.getAllByRole('heading', { level: 3, name: 'Passage technique' })[0]
        .nextElementSibling,
    };
  }

  it('affiche la fenêtre en dates lisibles sous le titre de chaque section', async () => {
    const fenetre = { debut: '2026-08-21', fin: '2026-09-17', fuseau: 'America/Los_Angeles' };
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, fenetre),
        umami: blocOk(DONNEES_UMAMI_VIDES, { ...fenetre, fuseau: 'UTC' }),
        crawl: blocOk(DONNEES_CRAWL_VIDES, { ...fenetre, fuseau: 'UTC' }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const { gsc, umami, crawl } = fenetresParSection();
    expect(gsc?.textContent).toMatch(/28 jours, du 21 août au 17 septembre 2026/);
    expect(umami?.textContent).toMatch(/28 jours, du 21 août au 17 septembre 2026/);
    expect(crawl?.textContent).toMatch(/28 jours, du 21 août au 17 septembre 2026/);
  });

  it("n'affiche aucune phrase de fenêtre sous le titre d'une section dont la fenêtre est indisponible", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    const { gsc, umami, crawl } = fenetresParSection();
    expect(gsc?.textContent).not.toMatch(/\d+ jours, du/);
    expect(umami?.textContent).not.toMatch(/\d+ jours, du/);
    expect(crawl?.textContent).not.toMatch(/\d+ jours, du/);
  });

  it('nomme les chiffres en français simple, avec une explication sous chaque groupe', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();

    // Étiquettes qui se comprennent seules.
    expect(screen.getByText('Clics depuis la Belgique')).toBeDefined();
    expect(screen.queryByText('CTR', { selector: 'dt' })).toBeNull();
    // Impressions, taux de clic et position sont demandés sans filtre pays
    // par la collecte : le libellé le dit (constat du 09/11/2026).
    expect(screen.getByText('Taux de clic (le monde entier)', { selector: 'dt' })).toBeDefined();
    expect(
      screen.getByText('Position moyenne dans Google (le monde entier)', { selector: 'dt' }),
    ).toBeDefined();
    expect(screen.getByText('Impressions (le monde entier)', { selector: 'dt' })).toBeDefined();
    expect(
      screen.queryByText('Position moyenne (plus bas = mieux classé)', { selector: 'dt' }),
    ).toBeNull();
    expect(
      screen.getByText('Visites ayant vu au moins deux pages', { selector: 'dt' }),
    ).toBeDefined();
    expect(screen.queryByText('Part des visites multi-pages', { selector: 'dt' })).toBeNull();

    // Phrases d'explication en clair.
    expect(screen.getByText(/Clics totaux : le monde entier/)).toBeDefined();
    expect(screen.getByText(/bruit international/)).toBeDefined();
    expect(screen.getByText(/1 étant la première place/)).toBeDefined();
    expect(
      screen.getByText(/la part des affichages dans les résultats qui ont donné un clic/),
    ).toBeDefined();
    expect(screen.getByText(/reparti aussitôt n.y est pas compté/)).toBeDefined();
  });

  it('affiche les dates de la période de comparaison des clics Belgique (28 jours précédant la fenêtre courante)', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-08-21',
          fin: '2026-09-17',
          fuseau: 'America/Los_Angeles',
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    // Les 28 jours précédant le 21 août 2026 : du 24 juillet au 20 août 2026.
    expect(screen.getByText(/24 juillet au 20 août 2026/)).toBeDefined();
  });

  it('affiche une phrase de synthèse quand le crawl ne trouve aucune anomalie', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: Array.from({ length: 628 }, (_, i) => ({
            url: `https://governance.brussels/fr/${i}`,
            statut: 200,
            canonical: null,
            titre: 'Titre',
            description: 'Description',
            hreflang: ['fr'],
          })),
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.getByText(/628 pages contrôlées, aucune anomalie/)).toBeDefined();
    // Pas de grille de « aucune » à côté de la phrase de synthèse.
    expect(screen.queryByText('Bloquées', { selector: 'dt' })).toBeNull();
    expect(screen.queryByText('Échecs', { selector: 'dt' })).toBeNull();
  });

  it('liste les anomalies détaillées, y compris les pages cassées, au lieu de la phrase de synthèse', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk({
          pages: [
            ...Array.from({ length: 25 }, (_, i) => pageCrawl(`/cassee-${i}`, 500)),
            ...Array.from({ length: 600 }, (_, i) => pageCrawl(`/ok-${i}`, 200)),
          ],
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.queryByText(/pages contrôlées, aucune anomalie/)).toBeNull();
    const cassees = screen
      .getByText('Pages sans statut 200', { selector: 'dt' })
      .closest('div')
      ?.querySelector('dd');
    expect(cassees?.textContent).toBe('25');
  });

  // --- « D'où viennent les lecteurs » (referents Umami, contrat v2) -------

  function sectionReferents(): Element | null {
    return screen.getByText("D'où viennent les lecteurs", { selector: 'h2' }).closest('section');
  }

  const REFERENTS_VIDES = {
    moteursHorsGoogle: { liste: [], total: 0 },
    canauxFermes: [],
    sitesReferents: [],
    campagnes: [],
    sansReferent: 0,
  };

  it("affiche indisponible dans « D'où viennent les lecteurs » quand le bloc Umami n'est pas exploitable", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocEnPanne('error', 'HTTP 500'),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(sectionReferents()?.textContent).toMatch(/indisponible/);
  });

  it('dit indisponible quand « referents » est absent (mesure jamais transmise), jamais « aucun site »', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({ ...DONNEES_UMAMI_VIDES, referents: null }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);
    await rendrePage();
    const texteAbsent = sectionReferents()?.textContent ?? '';
    expect(texteAbsent).toMatch(/indisponible/);
    expect(texteAbsent).not.toMatch(/Aucun site référent/);
  });

  it('dit « aucun site référent » quand « referents » est présent aux listes vides (zéro constaté)', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({ ...DONNEES_UMAMI_VIDES, referents: REFERENTS_VIDES }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);
    await rendrePage();
    const texteVide = sectionReferents()?.textContent ?? '';
    expect(texteVide).toMatch(/Aucun site référent/);
  });

  // Cas central du contrat : le total ne doit jamais être recalculé à partir
  // de la liste, plafonnée à 10 côté producteur.
  it('affiche le total des moteurs hors Google tel quel, jamais recalculé à partir de la liste plafonnée', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: {
            ...REFERENTS_VIDES,
            moteursHorsGoogle: {
              liste: [
                { source: 'bing.com', visites: 40 },
                { source: 'duckduckgo.com', visites: 10 },
              ],
              total: 9999, // volontairement très différent de 40 + 10 = 50
            },
          },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';
    expect(texte).toMatch(/9\s?999/);
    expect(texte).not.toMatch(/\b50\b/);
  });

  it('affiche les sites référents, le détail des moteurs et les canaux fermés', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: {
            moteursHorsGoogle: { liste: [{ source: 'bing.com', visites: 40 }], total: 40 },
            canauxFermes: [{ source: 'outlook.office.com', visites: 3 }],
            sitesReferents: [{ source: 'lesoir.be', visites: 88 }],
            campagnes: [{ source: 'newsletter', visites: 250 }],
            sansReferent: 500,
          },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';
    expect(texte).toMatch(/lesoir\.be/);
    expect(texte).toMatch(/bing\.com/);
    expect(texte).toMatch(/outlook\.office\.com/);
    expect(texte).toMatch(/newsletter/);
  });

  // Correctif du premier passage réel (2026-09-20), puis lot 3 : `campagnes`
  // ventile TOUS les utm_source, y compris des assistants (chatgpt.com) qui
  // marquent leur propre lien et apparaissent donc AUSSI dans visitesIa.
  // Depuis la refonte, un assistant n'est listé qu'une fois, sous
  // « Assistants » (visitesIa, déjà dédoublonné par visite) ; il ne figure
  // jamais parmi les envois du site.
  it('liste un assistant une seule fois, sous Assistants, jamais parmi les envois du site', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          // chatgpt.com apparaît dans visitesIa (déjà compté comme
          // assistant) : c'est le repère qui permet de le distinguer de
          // bgm-digest, qui n'y figure pas.
          visitesIa: [{ source: 'chatgpt.com', visites: 110 }],
          referents: {
            moteursHorsGoogle: { liste: [], total: 0 },
            canauxFermes: [],
            sitesReferents: [],
            campagnes: [
              { source: 'chatgpt.com', visites: 236 },
              { source: 'bgm-digest', visites: 92 },
              { source: 'stuut', visites: 45 },
            ],
            sansReferent: 10,
          },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';

    // Les deux envois du site restent sous « Vos envois et campagnes ».
    const envois = screen.getByText('Vos envois et campagnes', { selector: 'h3' }).closest('div');
    expect(envois?.textContent).toMatch(/bgm-digest/);
    expect(envois?.textContent).toMatch(/stuut/);
    expect(envois?.textContent).not.toMatch(/chatgpt\.com/);

    // ChatGPT (chatgpt.com, nommé en clair) une seule fois sur toute la page, avec le compte de
    // visitesIa (110), jamais celui de la campagne (236).
    const assistants = screen.getByText(/^Assistants/, { selector: 'h3' }).closest('div');
    expect(assistants?.textContent).toMatch(/ChatGPT110/);
    expect(screen.getAllByText('ChatGPT')).toHaveLength(1);
    expect(screen.queryByText('chatgpt.com')).toBeNull();
    expect(texte).not.toMatch(/236/);
    expect(texte).not.toMatch(/seconde fois/);
  });

  // Spec section 14 : une campagne de moins de 5 visites ne tient pas une
  // ligne (constat du 09/11 : dubgtcg.dbz au rang de bgm-digest). Elles sont
  // regroupées, avec le nombre de sources et de visites ; 5 pile reste listé.
  it('regroupe les campagnes de moins de 5 visites en « autres (n sources, v visites) »', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: {
            ...REFERENTS_VIDES,
            campagnes: [
              { source: 'bgm-digest', visites: 92 },
              { source: 'signal', visites: 5 },
              { source: 'dubgtcg.dbz', visites: 2 },
              { source: 'test', visites: 4 },
              { source: 'inconnue', visites: null },
            ],
          },
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    const envois = screen.getByText('Vos envois et campagnes', { selector: 'h3' }).closest('div');
    expect(envois?.textContent).toMatch(/bgm-digest92/);
    expect(envois?.textContent).toMatch(/signal5/);
    // Un compte illisible n'est ni regroupé ni additionné comme un zéro.
    expect(envois?.textContent).toMatch(/inconnueindisponible/);
    expect(sectionReferents()?.textContent).not.toMatch(/dubgtcg/);
    expect(screen.getByTestId('campagnes-autres').textContent).toBe(
      'autres (2 sources, 6 visites)',
    );
  });

  it("dit l'absence de campagne sans inventer de groupe « autres »", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({ ...DONNEES_UMAMI_VIDES, referents: REFERENTS_VIDES }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(sectionReferents()?.textContent).toMatch(/Aucune visite de campagne sur la période/);
    expect(screen.queryByTestId('campagnes-autres')).toBeNull();
  });

  // Honnêteté obligatoire n°1 : la majorité des visites arrive sans
  // référent, avec le nombre.
  it('dit que la majorité des visites arrivent sans référent, avec le nombre', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: { ...REFERENTS_VIDES, sansReferent: 4200 },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';
    expect(texte).toMatch(/sans référent/);
    expect(texte).toMatch(/4\s?200/);
  });

  // Honnêteté obligatoire n°2 : un canal fermé prouve la lecture depuis un
  // outil de travail, jamais quelle organisation le lit. Aucun nom
  // d'organisation ne doit être inventé ou déduit.
  it("dit qu'un canal fermé ne révèle jamais quelle organisation le lit", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: {
            ...REFERENTS_VIDES,
            canauxFermes: [{ source: 'outlook.office.com', visites: 3 }],
          },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';
    expect(texte).toMatch(/outil de travail/);
    expect(texte).toMatch(/jamais quelle organisation/);
  });

  it('tronque chaque liste à cinq lignes et annonce le reste', async () => {
    const dixSites = Array.from({ length: 8 }, (_, i) => ({
      source: `site-${i}.be`,
      visites: 100 - i,
    }));
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          referents: { ...REFERENTS_VIDES, sitesReferents: dixSites },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionReferents()?.textContent ?? '';
    expect(texte).toMatch(/site-0\.be/);
    expect(texte).not.toMatch(/site-7\.be/);
    expect(texte).toMatch(/5 premiers sur 8/);
  });

  // --- Contrat v2 : « Ce que vous avez publié » (publieRecemment GSC) ------

  function sectionPublications(): Element | null {
    return screen.getByText('Pages modifiées récemment', { selector: 'h2' }).closest('section');
  }

  function pagePubliee(
    overrides: Partial<{
      chemin: string;
      datePublication: string | null;
      clics: number | null;
      impressions: number | null;
      visitesUmami: number | null;
    }> = {},
  ) {
    return {
      chemin: '/fr/dossiers/nouveau',
      datePublication: '2026-09-18',
      clics: 5,
      impressions: 40,
      visitesUmami: 12,
      ...overrides,
    };
  }

  it("affiche indisponible dans « Ce que vous avez publié » quand le bloc Search Console n'est pas exploitable", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocEnPanne('error', 'HTTP 403'),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(sectionPublications()?.textContent).toMatch(/indisponible/);
  });

  it("dit qu'aucune page n'a été publiée dans la fenêtre quand la liste est vide", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({ ...DONNEES_GSC_VIDES, publieRecemment: { liste: [], total: 0 } }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(sectionPublications()?.textContent).toMatch(/Aucune page modifiée/);
  });

  // Cas central du contrat (forme réelle depuis le premier passage : 144
  // pages, liste plafonnée à 15) : le total ne doit jamais être caché par le
  // plafond de la liste affichée, ni recalculé à partir de sa longueur.
  it('annonce le total réel quand la liste affichée est plus courte, sans le recalculer', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          publieRecemment: { liste: [pagePubliee({ chemin: '/fr/a' })], total: 144 },
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(sectionPublications()?.textContent).toMatch(
      /144 pages modifiées sur la période, 1 transmise par la collecte/,
    );
  });

  function ligneClics(chemin: string): Element | null | undefined {
    return screen
      .getByText(chemin, { selector: 'p' })
      .closest('li')
      ?.querySelector('[data-champ="clics"]');
  }

  function ligneVisitesUmami(chemin: string): Element | null | undefined {
    return screen
      .getByText(chemin, { selector: 'p' })
      .closest('li')
      ?.querySelector('[data-champ="visitesUmami"]');
  }

  // Cas central du contrat : un zéro constaté (page publiée sans le moindre
  // clic) est LE sujet de cette section, distingué visuellement d'un chiffre
  // ordinaire, jamais confondu avec une mesure indisponible.
  it("distingue visuellement un zéro constaté (page sans clic) d'un chiffre ordinaire", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          publieRecemment: {
            liste: [
              pagePubliee({ chemin: '/fr/zero', clics: 0, impressions: 0 }),
              pagePubliee({ chemin: '/fr/normal', clics: 5, impressions: 40 }),
            ],
            total: 2,
          },
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const zero = ligneClics('/fr/zero');
    const normal = ligneClics('/fr/normal');
    expect(zero?.textContent).toBe('0');
    expect(zero?.className).toContain('warning');
    expect(normal?.textContent).toBe('5');
    expect(normal?.className).not.toContain('warning');
  });

  // Cas central du contrat : visitesUmami peut valoir null (bloc Umami en
  // panne cette semaine-là) et doit s'afficher « indisponible », jamais
  // confondu avec un zéro constaté.
  it("affiche visitesUmami indisponible quand il vaut null, distinct d'un zéro constaté", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          publieRecemment: {
            liste: [
              pagePubliee({ chemin: '/fr/en-panne', visitesUmami: null }),
              pagePubliee({ chemin: '/fr/zero-visite', visitesUmami: 0 }),
            ],
            total: 2,
          },
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const enPanne = ligneVisitesUmami('/fr/en-panne');
    const zeroVisite = ligneVisitesUmami('/fr/zero-visite');
    expect(enPanne?.textContent).toBe('indisponible');
    expect(enPanne?.className).not.toContain('warning');
    expect(zeroVisite?.textContent).toBe('0');
    expect(zeroVisite?.className).toContain('warning');
  });

  // Constaté le 09/11/2026 : les 15 pages listées avaient toutes de un à six
  // jours de données (relevé arrêté au 07/11), presque toutes des traductions,
  // toutes à zéro. Un zéro mécanique présenté comme un signal. Une page
  // modifiée moins de sept jours avant la fin des données est comptée, pas
  // listée ; une page plus ancienne à zéro reste en évidence.
  it('ne liste pas une page modifiée moins de sept jours avant la fin des données, mais la compte', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(
          {
            ...DONNEES_GSC_VIDES,
            publieRecemment: {
              liste: [
                pagePubliee({
                  chemin: '/de/trop-recente',
                  datePublication: '2026-11-06',
                  clics: 0,
                }),
                pagePubliee({ chemin: '/fr/limite', datePublication: '2026-11-01', clics: 0 }),
                pagePubliee({ chemin: '/fr/ancienne', datePublication: '2026-10-20', clics: 0 }),
              ],
              total: 3,
            },
          },
          { debut: '2026-10-11', fin: '2026-11-07', fuseau: 'America/Los_Angeles' },
        ),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    const texte = sectionPublications()?.textContent ?? '';
    expect(texte).not.toMatch(/trop-recente/);
    // 01/11 → 07/11 inclus = 7 jours de données : assez pour être listée.
    expect(ligneClics('/fr/limite')?.textContent).toBe('0');
    expect(ligneClics('/fr/ancienne')?.textContent).toBe('0');
    expect(texte).toMatch(/1 a moins de 7 jours de données : trop tôt pour juger/);
  });

  // --- Contrat v2 : requêtes émergentes (section Search Console) -----------

  it("affiche les requêtes émergentes avec une phrase qui explique ce qu'elles signifient", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          requetesEmergentes: [
            {
              requete: 'permis environnement bruxelles',
              clics: 2,
              impressions: 30,
              impressionsPrecedentes: 0,
              position: 14.2,
              page: 'https://governance.brussels/fr/domaines/urban-planning',
            },
            {
              requete: 'sans page connue',
              clics: null,
              impressions: 20,
              impressionsPrecedentes: 0,
              position: 12,
              page: null,
            },
          ],
        }),
        umami: blocOk(DONNEES_UMAMI_VIDES),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);

    await rendrePage();
    expect(screen.getByText('permis environnement bruxelles')).toBeDefined();
    expect(screen.getByText(/classé au-delà de la première page/)).toBeDefined();
    // La page que Google montre est un lien : c'est elle qu'on retouche.
    const lien = screen.getByRole('link', { name: '/fr/domaines/urban-planning' });
    expect(lien.getAttribute('href')).toBe(
      'https://governance.brussels/fr/domaines/urban-planning',
    );
    expect(screen.getByText('Page montrée : indisponible')).toBeDefined();
    // Les clics quand le relevé les donne ; rien plutôt qu'un zéro inventé sinon.
    expect(screen.getAllByText(/ · Clics : /).map((e) => e.textContent)).toEqual([
      'Impressions : 30 (contre 0 avant) · Clics : 2 · Position : 14,2',
    ]);
  });

  // --- Vérité de l'affichage (revue du 09/11/2026) -------------------------

  it('titre la page « Audience et santé du site » et dit que le relevé est quotidien', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Audience et santé du site');
    expect(screen.getByText(/déposés chaque matin/)).toBeDefined();
    expect(screen.queryByText(/une fois par semaine/)).toBeNull();
  });

  it("n'ouvre pas de second <main> : le layout de locale en porte déjà un", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    const { container } = await rendrePage();
    expect(container.querySelector('main')).toBeNull();
  });

  it('donne une légende et des en-têtes de colonne à chaque tableau', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          requetes: [{ requete: 'lez bruxelles', clics: 18, impressions: 96, position: 1.9 }],
          pages: [
            {
              url: '/fr/dossiers/lez',
              clics: 30,
              impressions: 500,
              ctr: 0.06,
              position: 2,
              clicsPrecedents: 58,
            },
          ],
        }),
      },
    } satisfies RapportSeo);
    const { container } = await rendrePage();
    const tableaux = Array.from(container.querySelectorAll('table'));
    expect(tableaux.length).toBeGreaterThanOrEqual(2);
    for (const tableau of tableaux) {
      expect(tableau.querySelector('caption')?.textContent?.length).toBeGreaterThan(0);
      for (const th of Array.from(tableau.querySelectorAll('th'))) {
        expect(th.getAttribute('scope')).toBe('col');
      }
    }
  });

  it("titre un passage technique d'un seul jour comme un relevé, jamais « 1 jours »", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        crawl: blocOk(DONNEES_CRAWL_VIDES, {
          debut: '2026-11-09T00:00:00Z',
          fin: '2026-11-09T00:00:00Z',
          fuseau: 'UTC',
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.queryByText(/1 jours/)).toBeNull();
    expect(screen.getAllByText('Relevé du 9 novembre 2026').length).toBeGreaterThan(0);
  });

  it('lit la position moyenne affichée, jamais un exemple écrit en dur', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          totaux: { clics: 1092, impressions: 41644, ctr: 0.026, position: 6.9 },
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.queryByText(/6,6/)).toBeNull();
    expect(
      screen.getByText(/6,9 correspond à la sixième ou septième position en moyenne/),
    ).toBeDefined();
  });

  it("donne, à côté de l'heure du relevé, le dernier jour couvert par les données", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk(DONNEES_GSC_VIDES, {
          debut: '2026-10-11',
          fin: '2026-11-07',
          fuseau: 'America/Los_Angeles',
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getByText('07/11/2026 inclus')).toBeDefined();
  });

  it('affiche les titres à revoir transmis par la collecte, avec la comparaison qui les justifie', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...DONNEES_GSC_VIDES,
          opportunitesTitre: [
            {
              url: 'https://governance.brussels/fr/dossiers/acs',
              impressions: 1200,
              position: 3.3,
              ctr: 0.008,
              ctrMedianBande: 0.05,
              bande: '1-3',
            },
          ],
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    const section = screen.getByTestId('titres-a-revoir');
    expect(section?.textContent).toMatch(/\/fr\/dossiers\/acs/);
    expect(section?.textContent).toMatch(
      /Taux de clic 0,8 % contre 5,0 % en médiane pour les positions 1-3/,
    );
    expect(section?.textContent).toMatch(/1\s200 impressions/);
  });

  it("dit qu'aucun titre n'est à revoir quand la liste transmise est vide", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    const section = screen.getByTestId('titres-a-revoir');
    expect(section?.textContent).toMatch(/Aucune page ne remplit ces conditions/);
  });

  it("ne titre pas « Pages sans statut 200 » quand aucune page n'est cassée", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByText('Pages sans statut 200', { selector: 'h3' })).toBeNull();
  });

  // --- Lot 1 : lecture des formats GSC 4 et Umami 3 -------------------------

  const GSC_V4 = {
    ...DONNEES_GSC_VIDES,
    clicsBelgique: 860,
    clicsBelgiquePrecedents: 1012,
    totaux: { clics: 1092, impressions: 41644, ctr: 0.026, position: 6.9 },
    totauxBelgique: { clics: 860, impressions: 20000, ctr: 0.043, position: 5.1 },
    totauxBelgiquePrecedents: { clics: 1012, impressions: 21000, ctr: 0.048, position: 5 },
    requetes: [{ requete: 'lez bruxelles', clics: 18, impressions: 96, position: 1.9 }],
    parLangue: [
      { langue: 'fr', clics: 800, impressions: 18000, clicsPrecedents: 950 },
      { langue: 'de', clics: 3, impressions: 90, clicsPrecedents: 2 },
    ],
    requetesBelgique: true,
  };

  it('affiche impressions, taux de clic et position depuis la Belgique quand la collecte les transmet', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: { ...RAPPORT_NEUTRE.blocs, gsc: blocOk(GSC_V4) },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getByText('Impressions (depuis la Belgique)', { selector: 'dt' })).toBeDefined();
    expect(screen.queryByText('Impressions (le monde entier)', { selector: 'dt' })).toBeNull();
    expect(screen.getByText(/5,1 correspond à la cinquième ou sixième position/)).toBeDefined();
    expect(screen.getByText(/Requêtes les plus cliquées depuis la Belgique/)).toBeDefined();
  });

  it("donne l'écart des clics belges à la période précédente, signé, sans couleur de sens", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: { ...RAPPORT_NEUTRE.blocs, gsc: blocOk(GSC_V4) },
    } satisfies RapportSeo);
    await rendrePage();
    const ecart = screen.getByText(/par rapport aux 28 jours précédents/);
    expect(ecart.textContent).toBe('\u2212152 (\u221215,0 %) par rapport aux 28 jours précédents');
    expect(ecart.className).not.toMatch(/red|green|warning/);
  });

  it('affiche la section « Par langue » avec ses deux sources en colonnes séparées', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk(GSC_V4),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          visitesParLangue: [{ langue: 'nl', visites: 400 }],
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    const section = screen.getByTestId('par-langue');
    const lignes = Array.from(section?.querySelectorAll('tbody tr') ?? []).map((tr) =>
      Array.from(tr.querySelectorAll('td')).map((td) => td.textContent),
    );
    // Visites d'abord (mesure complète), triées par visites puis par clics ;
    // une langue vue d'un seul côté vaut 0 de l'autre.
    expect(lignes).toEqual([
      ['Néerlandais', '400', '0', '0'],
      ['Français', '0', '800', '950'],
      ['Allemand', '0', '3', '2'],
    ]);
    // Couverture des chiffres par page, chiffrée (constat du 09/11/2026 :
    // 77 clics par page pour 860 clics belges au total).
    expect(section?.textContent).toMatch(/couvrent 803 des 860 clics belges \(93,4\s%\)/);
  });

  it("n'affiche pas « Par langue » tant qu'aucune des deux sources ne la transmet", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByTestId('par-langue')).toBeNull();
    expect(screen.queryByText('Par langue')).toBeNull();
  });

  it('affiche les inscriptions, avec la réserve sur les réinscriptions, et les événements par nom', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          evenements: 1240,
          evenementsParNom: [{ nom: 'navigation-clic', total: 600, visites: 300 }],
          inscriptions: {
            total: 14,
            visites: 12,
            parPageEntree: [{ chemin: '/fr/dossiers/lez', visites: 4 }],
          },
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getByText('Inscriptions envoyées', { selector: 'dt' })).toBeDefined();
    expect(screen.getByText('dans 12 visites, réinscriptions comprises')).toBeDefined();
    expect(screen.getByText(/ce n.est pas le nombre de nouveaux abonnés/)).toBeDefined();
    expect(screen.queryByText('Événements (tous types)', { selector: 'dt' })).toBeNull();
    expect(screen.getByText('navigation-clic')).toBeDefined();
    expect(screen.getByText('/fr/dossiers/lez')).toBeDefined();
  });

  // --- Lot 2 : tendance ------------------------------------------------------

  it('dessine les clics belges jour par jour sur les deux fenêtres, un jour sans donnée restant un trou', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...GSC_V4,
          clicsBelgiqueParJourPrecedent: [{ date: '2026-10-09', clics: 40, impressions: 900 }],
          clicsBelgiqueParJour: [
            { date: '2026-11-06', clics: 30, impressions: 700 },
            { date: '2026-11-07', clics: null, impressions: null },
          ],
        }),
      },
    } satisfies RapportSeo);
    const { container } = await rendrePage();
    const svg = container.querySelector('[data-testid="graphique-clics-belgique-par-jour"]');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    const barres = Array.from(svg?.querySelectorAll('rect') ?? []);
    // Deux barres : le jour à null n'en dessine aucune.
    expect(barres).toHaveLength(2);
    expect(barres[0].getAttribute('class')).toContain('fill-neutral-300');
    expect(barres[1].getAttribute('class')).toContain('fill-brand-700');
    // Le tableau lu par les lecteurs d'écran garde le jour, « indisponible ».
    expect(screen.getByText('2026-11-07').closest('tr')?.textContent).toMatch(/indisponible/);
  });

  it('affiche la série hebdomadaire, la plus récente en premier, avec la réserve des fenêtres glissantes', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      serie: [
        {
          semaine: '2026-W44',
          gsc: {
            fin: '2026-10-31',
            clicsBelgique: 900,
            clicsBelgiquePrecedents: null,
            clicsMonde: null,
            impressionsBelgique: null,
          },
          umami: {
            fin: '2026-10-31',
            visites: 5000,
            visitesIa: 300,
            inscriptions: null,
            sansReferent: null,
          },
        },
        {
          semaine: '2026-W45',
          gsc: {
            fin: '2026-11-07',
            clicsBelgique: 860,
            clicsBelgiquePrecedents: 1012,
            clicsMonde: 1092,
            impressionsBelgique: 26513,
          },
          umami: {
            fin: '2026-11-07',
            visites: 5511,
            visitesIa: 383,
            inscriptions: 33,
            sansReferent: 2948,
          },
        },
      ],
    } satisfies RapportSeo);
    const { container } = await rendrePage();
    const tableau = container.querySelector('table caption')?.closest('table');
    const table = Array.from(container.querySelectorAll('table')).find((tb) =>
      tb.querySelector('caption')?.textContent?.includes('28 jours glissants'),
    );
    expect(tableau).toBeDefined();
    const lignes = Array.from(table?.querySelectorAll('tbody tr') ?? []).map((tr) =>
      Array.from(tr.querySelectorAll('td')).map((td) => td.textContent),
    );
    expect(lignes).toEqual([
      ['07/11/2026', '860', '5\u202f511', '383', '33'],
      ['31/10/2026', '900', '5\u202f000', '300', 'indisponible'],
    ]);
    expect(screen.getByText(/partagent trois semaines sur quatre/).textContent).toMatch(
      /2 relevés pour l.instant/,
    );
  });

  it("n'affiche pas de tendance tant que ni la série ni les clics par jour ne sont transmis", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(screen.queryByText('Tendance', { selector: 'h3' })).toBeNull();
  });
  // --- Lot 3 : En bref, L'essentiel, mouvements, annexes ---------------------

  /** 28 jours à `base` clics à partir de `debut`, dont un jour à `pic`. */
  function jours(debut: string, base: number, pic?: { date: string; clics: number }) {
    const [a, m, j] = debut.split('-').map(Number);
    return Array.from({ length: 28 }, (_, i) => {
      const date = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
      return { date, clics: pic && pic.date === date ? pic.clics : base, impressions: null };
    });
  }

  function valeurEssentiel(label: string): string | null | undefined {
    return Array.from(screen.getByTestId('essentiel').querySelectorAll(':scope > div'))
      .find((d) => d.querySelector('dt')?.textContent === label)
      ?.querySelector('dd')?.textContent;
  }

  function detailEssentiel(label: string): string | null | undefined {
    return Array.from(screen.getByTestId('essentiel').querySelectorAll(':scope > div'))
      .find((d) => d.querySelector('dt')?.textContent === label)
      ?.querySelectorAll('dd')[1]?.textContent;
  }

  // Relevé réel du 08/12/2026 : 7 175 visites contre 5 532, 54 inscriptions
  // contre 32. Avant, seuls les clics belges disaient leur évolution.
  it('compare aussi les visites et les inscriptions aux 28 jours précédents', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          visites: 7175,
          inscriptions: { total: 54, visites: 42, parPageEntree: [] },
          precedente: { visites: 5532, inscriptions: 32 },
        }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);
    await rendrePage();
    // Le séparateur de milliers de fr-BE est une espace fine insécable.
    expect(detailEssentiel('Visites')).toMatch(/^\+1\s643 \(\+29,7 %\) par rapport aux 28 jours précédents$/);
    expect(detailEssentiel('Inscriptions envoyées')).toBe('+22 (+68,8 %) par rapport aux 28 jours précédents');
  });

  it('sans fenêtre précédente transmise, n’invente aucune comparaison', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(DONNEES_GSC_VIDES),
        umami: blocOk({ ...DONNEES_UMAMI_VIDES, visites: 7175, inscriptions: { total: 54, visites: 42, parPageEntree: [] } }),
        crawl: blocOk(DONNEES_CRAWL_VIDES),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);
    await rendrePage();
    expect(detailEssentiel('Visites')).toBeUndefined();
    expect(detailEssentiel('Inscriptions envoyées')).toBe('dans 42 visites, réinscriptions comprises');
  });

  // Chiffres réels du relevé du 09/11/2026 : 860 clics belges contre 1 012,
  // 5 511 visites, 33 inscriptions, 383 visites d'assistants, et un jour
  // isolé à 106 clics dans la fenêtre précédente.
  it('rend le verdict et les quatre chiffres du relevé réel du 09/11/2026', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      blocs: {
        gsc: blocOk(
          {
            ...GSC_V4,
            clicsBelgiqueParJourPrecedent: jours('2026-09-13', 33, {
              date: '2026-09-27',
              clics: 106,
            }),
            clicsBelgiqueParJour: jours('2026-10-11', 31),
          },
          { debut: '2026-10-11', fin: '2026-11-07', fuseau: 'America/Los_Angeles' },
        ),
        umami: blocOk(
          {
            ...DONNEES_UMAMI_VIDES,
            visites: 5511,
            visitesIa: [
              { source: 'chatgpt.com', visites: 301 },
              { source: 'perplexity.ai', visites: 70 },
              { source: 'copilot.microsoft.com', visites: 12 },
            ],
            inscriptions: { total: 33, visites: 31, parPageEntree: [] },
          },
          { debut: '2026-10-11', fin: '2026-11-07', fuseau: 'UTC' },
        ),
        crawl: blocOk({
          pages: Array.from({ length: 708 }, (_, i) => pageCrawl(`/p-${i}`, 200)),
          bloquees: 0,
          echecs: 0,
        }),
      },
      fraicheur: { gsc: null, umami: null, crawl: null },
    } satisfies RapportSeo);
    await rendrePage();
    // 1 012 − 106 + 33 = 939 ; (860 − 939) / 939 = −8,4 %.
    expect(screen.getByTestId('verdict').textContent).toBe(
      'Clics depuis la Belgique en baisse de 15 % (860 contre 1 012). ' +
        "Sans le pic du 27 septembre (106 clics), l'écart serait de −8 %.",
    );
    expect(valeurEssentiel('Clics depuis la Belgique')).toBe('860');
    expect(valeurEssentiel('Visites')).toBe('5 511');
    expect(valeurEssentiel('Inscriptions envoyées')).toBe('33');
    expect(valeurEssentiel("Visites d'assistants")).toBe('383');
    expect(screen.getByText(/708 pages contrôlées, aucune anomalie/)).toBeDefined();
    // Le verdict vient juste après l'en-tête, avant les chiffres.
    const titres = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titres.slice(0, 2)).toEqual(['En bref', "L'essentiel"]);
  });

  it("met les quatre chiffres de L'essentiel en grille de deux colonnes sur téléphone", async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    const grille = screen.getByTestId('essentiel');
    expect(grille.tagName).toBe('DL');
    expect(grille.className).toMatch(/(^| )grid-cols-2( |$)/);
    expect(grille.querySelectorAll(':scope > div')).toHaveLength(4);
  });

  // null n'est jamais un zéro : bloc Umami en panne = indisponible ; une
  // liste d'assistants vide = un vrai zéro ; une ligne illisible rend la
  // somme indisponible plutôt que partielle.
  it("distingue, dans L'essentiel, un zéro constaté d'une mesure indisponible", async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: { ...RAPPORT_NEUTRE.blocs, umami: blocEnPanne('error', 'HTTP 500') },
    } satisfies RapportSeo);
    const premier = await rendrePage();
    expect(valeurEssentiel('Visites')).toBe('indisponible');
    expect(valeurEssentiel('Inscriptions envoyées')).toBe('indisponible');
    expect(valeurEssentiel("Visites d'assistants")).toBe('indisponible');
    expect(valeurEssentiel('Clics depuis la Belgique')).toBe('indisponible');
    premier.unmount();

    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({ ...DONNEES_UMAMI_VIDES, visites: 0, visitesIa: [] }),
      },
    } satisfies RapportSeo);
    const second = await rendrePage();
    expect(valeurEssentiel('Visites')).toBe('0');
    expect(valeurEssentiel("Visites d'assistants")).toBe('0');
    // Inscriptions jamais transmises (Umami 2) : indisponible, pas 0.
    expect(valeurEssentiel('Inscriptions envoyées')).toBe('indisponible');
    second.unmount();

    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          visitesIa: [
            { source: 'chatgpt.com', visites: 300 },
            { source: 'illisible', visites: null },
          ],
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(valeurEssentiel("Visites d'assistants")).toBe('indisponible');
  });

  // Une panne n'en masque aucune autre : Search Console tombée, le verdict
  // le dit en tête, la bannière reste en haut, et les chiffres d'Umami
  // restent affichés.
  it('dit la panne en tête du verdict sans masquer les chiffres des autres blocs', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        gsc: blocEnPanne('error', 'HTTP 403'),
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          visites: 5511,
          visitesIa: [{ source: 'chatgpt.com', visites: 383 }],
        }),
        crawl: blocOk({ pages: [pageCrawl('/cassee', 404)], bloquees: 0, echecs: 0 }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getByTestId('verdict').textContent).toBe(
      'Relevé incomplet : Search Console en panne. 1 page en erreur.',
    );
    const alerte = screen
      .getAllByRole('alert')
      .find((a) => a.textContent?.includes('Search Console'));
    const premierH2 = screen.getAllByRole('heading', { level: 2 })[0];
    expect(
      alerte!.compareDocumentPosition(premierH2) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(valeurEssentiel('Visites')).toBe('5 511');
    expect(valeurEssentiel("Visites d'assistants")).toBe('383');
    expect(screen.getByText('ChatGPT')).toBeDefined();
    const mouvements = screen
      .getByText('Recherche Google', { selector: 'h2' })
      .closest('section');
    expect(mouvements?.textContent).toMatch(/indisponible/);
  });

  it('classe les pages par écart, avec l’écart signé, une page sans comparaison en dernier', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...GSC_V4,
          pages: [
            {
              url: '/fr/a',
              clics: 40,
              impressions: 1,
              ctr: null,
              position: null,
              clicsPrecedents: 38,
            },
            {
              url: '/fr/nouvelle',
              clics: 35,
              impressions: 1,
              ctr: null,
              position: null,
              clicsPrecedents: null,
            },
            {
              url: '/fr/dossiers/lez',
              clics: 30,
              impressions: 1,
              ctr: null,
              position: null,
              clicsPrecedents: 58,
            },
            {
              url: '/fr/b',
              clics: 12,
              impressions: 1,
              ctr: null,
              position: null,
              clicsPrecedents: 2,
            },
          ],
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    // Le tableau des pages, pas celui des requêtes qui le précède.
    const tableau = screen
      .getByText(/^Pages les plus cliquées depuis la Belgique/, { selector: 'caption' })
      .closest('table');
    const section = tableau?.closest('section');
    const lignes = Array.from(tableau?.querySelectorAll('tbody tr') ?? []).map((tr) =>
      Array.from(tr.querySelectorAll('td')).map((td) => td.textContent),
    );
    expect(lignes).toEqual([
      ['/fr/dossiers/lez', '30', '58', '−28 (−48,3 %)'],
      ['/fr/b', '12', '2', '+10 (+500,0 %)'],
      ['/fr/a', '40', '38', '+2 (+5,3 %)'],
      ['/fr/nouvelle', '35', 'indisponible', 'indisponible'],
    ]);
    // La note de couverture (chiffres par page partiels) vit à côté du
    // tableau qu'elle concerne.
    expect(section?.textContent).toMatch(/couvrent 803 des 860 clics belges/);
  });

  it('range chaque annexe dans un <details> replié, avec les totaux mondiaux et l’empreinte', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    const { container } = await rendrePage();
    const annexes = screen.getByText('Annexes', { selector: 'h2' }).closest('section');
    const resumes = Array.from(annexes?.querySelectorAll(':scope > details > summary') ?? []).map(
      (s) => s.textContent,
    );
    expect(resumes).toEqual([
      'Chiffres détaillés par source',
      'Bilan des actions passées',
      "Pages d'entrée",
      'Événements par nom',
      "Pages d'entrée des inscrits",
      "Fenêtres d'analyse",
      'Empreinte de la collecte',
    ]);
    for (const d of Array.from(annexes?.querySelectorAll(':scope > details') ?? [])) {
      expect(d.hasAttribute('open')).toBe(false);
    }
    const chiffres = annexes?.querySelector('details');
    expect(chiffres?.textContent).toMatch(/Clics totaux \(le monde entier\)/);
    expect(container.querySelector('details pre code')?.textContent).toMatch(/sha256sum$/);
  });

  // Relecture de lisibilité du 08/12/2026 : « Par langue » et le bilan des
  // actions sont du détail à la demande, plus des sections du parcours.
  it('range « Par langue » parmi les annexes repliées, après le bilan des actions', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: { ...RAPPORT_NEUTRE.blocs, gsc: blocOk(GSC_V4) },
    } satisfies RapportSeo);
    await rendrePage();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).not.toContain('Par langue');
    const annexes = screen.getByText('Annexes', { selector: 'h2' }).closest('section');
    const resumes = Array.from(annexes?.querySelectorAll(':scope > details > summary') ?? []).map((x) => x.textContent);
    expect(resumes.slice(0, 3)).toEqual(['Chiffres détaillés par source', 'Bilan des actions passées', 'Par langue']);
    expect(screen.getByTestId('par-langue').closest('details')?.hasAttribute('open')).toBe(false);
    expect(screen.getByTestId('bilans-actions').closest('details')?.hasAttribute('open')).toBe(false);
  });

  it('ouvre par un sommaire dont chaque lien mène à une section présente', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    const { container } = await rendrePage();
    const liens = Array.from(screen.getByRole('navigation', { name: 'Sommaire' }).querySelectorAll('a'));
    expect(liens.map((a) => a.textContent)).toEqual(['En bref', 'À faire', 'Recherche Google', 'Lecteurs', 'Pages modifiées', 'Santé', 'Annexes']);
    for (const a of liens) {
      const cible = container.querySelector(a.getAttribute('href')!);
      expect(cible?.tagName, a.getAttribute('href')!).toBe('SECTION');
    }
  });

  it('montre les requêtes les plus cliquées dans « Recherche Google », plus en annexe', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: { ...RAPPORT_NEUTRE.blocs, gsc: blocOk(GSC_V4) },
    } satisfies RapportSeo);
    await rendrePage();
    const section = screen.getByText('Recherche Google', { selector: 'h2' }).closest('section');
    const sousTitres = Array.from(section?.querySelectorAll('h3') ?? []).map((h) => h.textContent);
    expect(sousTitres[0]).toBe('Requêtes les plus cliquées');
    const tableau = screen.getByText(/^Requêtes les plus cliquées/, { selector: 'caption' }).closest('table');
    expect(section?.contains(tableau!)).toBe(true);
    expect(tableau?.closest('details')).toBeNull();
  });

  it('nomme les sources en clair et réunit les deux écritures d’un même assistant', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        umami: blocOk({
          ...DONNEES_UMAMI_VIDES,
          visitesIa: [
            { source: 'chatgpt.com', visites: 410 },
            { source: 'perplexity.ai', visites: 19 },
            { source: 'perplexity', visites: 3 },
            { source: 'un-assistant-inconnu.example', visites: 2 },
          ],
          referents: {
            moteursHorsGoogle: { liste: [], total: 0 },
            sitesReferents: [],
            canauxFermes: [
              { source: 'com.google.android.gm', visites: 15 },
              { source: 'mail.google.com', visites: 5 },
              { source: 'teams.public.onecdn.static.microsoft', visites: 12 },
            ],
            campagnes: [],
            sansReferent: 0,
          },
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    const section = screen.getByText("D'où viennent les lecteurs", { selector: 'h2' }).closest('section');
    const lignes = Array.from(section?.querySelectorAll('li') ?? []).map((li) => li.textContent);
    // Les deux écritures de Perplexity (adresse d'origine et lien marqué)
    // font une ligne ; une source inconnue garde son nom brut.
    expect(lignes).toEqual([
      'ChatGPT410',
      'Perplexity22',
      'un-assistant-inconnu.example2',
      'Gmail (application Android)15',
      'Teams12',
      'Gmail (web)5',
    ]);
  });

  it('dit la nature d’une action en clair, sans nom de règle ni numéro de priorité', async () => {
    vi.mocked(readSeoReport).mockResolvedValue({
      ...RAPPORT_NEUTRE,
      blocs: {
        ...RAPPORT_NEUTRE.blocs,
        gsc: blocOk({
          ...GSC_V4,
          actions: [
            { regle: 'demande-a-servir', priorite: 7, titre: 'Recherche en hausse : « crèche bruxelles 2026 »', preuve: '137 impressions belges contre 0, 1 clic, position 10,4', raison: 'mots absents : « 2026 ».', geste: 'Ajouter un intertitre.', url: 'https://governance.brussels/fr/dossiers/petite-enfance', fenetre: null },
            { regle: 'regle-future', priorite: 2, titre: 'Autre', preuve: 'x', raison: null, geste: null, url: 'https://governance.brussels/fr', fenetre: null },
          ],
        }),
      },
    } satisfies RapportSeo);
    await rendrePage();
    const texte = screen.getByTestId('actions-suggerees').textContent ?? '';
    expect(texte).not.toMatch(/Règle :|priorité|demande-a-servir/);
    expect(texte).toContain('Une recherche en hausse, page mal placée');
    // Ce que la page écrit déjà n'est pas la cause de son rang.
    expect(texte).toContain('Sur la page : mots absents');
    expect(texte).not.toContain('Pourquoi :');
    // Une règle que la page ne connaît pas encore garde son nom : mieux
    // qu'une étiquette inventée.
    expect(texte).toContain('regle-future');
  });

  it('réduit une section vide à une seule ligne', async () => {
    vi.mocked(readSeoReport).mockResolvedValue(RAPPORT_NEUTRE);
    await rendrePage();
    expect(Array.from(screen.getByTestId('titres-a-revoir').querySelectorAll('p')).map((x) => x.textContent)).toEqual([
      'Aucune page ne remplit ces conditions sur la période.',
    ]);
    const publications = screen.getByText('Pages modifiées récemment', { selector: 'h2' }).closest('section');
    expect(publications?.querySelectorAll('p').length).toBe(1);
  });
});

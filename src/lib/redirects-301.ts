// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Redirections 301 permanentes : toute page publiée dont l'URL change.
 *
 * ╔══════════════════════════════════════════════════════════════════════╗
 * ║ ⚠ RÈGLE ÉDITORIALE MANDATORY                                          ║
 * ║                                                                        ║
 * ║ Toute modification qui change l'URL d'une page publiée (dossier,      ║
 * ║ domaine, solution, secteur, comparaison, commune, archive,            ║
 * ║ vérification) DOIT être accompagnée d'une entrée ici dans LE MÊME     ║
 * ║ COMMIT : slug renommé, `localizedSlugs.{locale}` d'un dossier ajouté  ║
 * ║ ou changé, fichier supprimé, date d'une vérification corrigée, ou     ║
 * ║ segment localisé renommé dans src/i18n/routing.ts.                    ║
 * ║                                                                        ║
 * ║ Sinon : les URLs externes (bookmarks, partages LinkedIn/X, citations  ║
 * ║ presse) qui pointent vers l'ancienne URL renvoient 404 silencieusement.║
 * ║ Pas d'erreur build, pas d'avertissement runtime, pas d'alerte.        ║
 * ║                                                                        ║
 * ║ Voir : mémoire `feedback_localized_slugs_redirect_pairing.md`         ║
 * ║ pour les 3 cas (ajout, renommage slug localisé, renommage canonique)  ║
 * ║ et la checklist PR.                                                   ║
 * ╚══════════════════════════════════════════════════════════════════════╝
 *
 * Format : `from` = ancienne URL absolue (avec préfixe locale), `to` =
 * nouvelle URL absolue. Les redirections sont toutes permanentes. Next.js
 * répond 308 (et non 301) pour `permanent: true` : même effet pour les moteurs
 * et les navigateurs, la méthode HTTP est conservée en plus.
 *
 * Entrée générique, pour un segment localisé renommé dans routing.ts (et
 * seulement ce cas) : `{ from: '/fr/secteurs/:slug', to: '/fr/filieres/:slug' }`.
 * Next l'applique telle quelle (path matching de redirects() : `:slug` vaut
 * exactement un segment). L'ordre compte comme chez Next, la première entrée
 * qui correspond l'emporte : une entrée exacte qui doit primer sur une entrée
 * générique se place AVANT elle.
 *
 * Évaluées au build via `next.config.ts` `redirects()`, appliquées avant le
 * proxy next-intl et avant les routes. Pas de coût runtime.
 *
 * Contrôlé en CI par scripts/content-lint/slug-redirects.ts : une URL de page
 * servie sur main et perdue par la PR fait échouer la vérification tant que
 * l'entrée correspondante manque. La table elle-même doit rester plate (pas
 * de chaîne A → B → C : réécrire A → C), sans boucle, une entrée par `from`,
 * même langue des deux côtés, cible servie (page de contenu, index ou page
 * statique de routing.ts).
 *
 * Pages fixes aussi (depuis le 24/09/2026) : un chemin localisé changé dans
 * routing.ts (ex. fr `/methodologie` → `/methode`) exige l'entrée exacte
 * `{ from: '/fr/methodologie', to: '/fr/methode' }`, même quand next-intl
 * redirigerait de lui-même (307 temporaire seulement) ; une clé de routing.ts
 * ou une page.tsx supprimée exige une redirection ou un retrait. Pages hors
 * [locale] (`/livre`…) : `from` sans préfixe de langue.
 *
 * Exemple (commenté tant qu'aucune migration éditoriale n'est effectuée) :
 *
 * ```ts
 * { from: '/nl/dossiers/cpas-bruxellois', to: '/nl/dossiers/ocmw-brussel' },
 * { from: '/fr/communes/bruxelles', to: '/fr/communes/bruxelles-ville' },
 * { from: '/fr/secteurs/:slug', to: '/fr/filieres/:slug' },
 * ```
 *
 * Spec : bgm-ops/specs/2026-05-03-localized-slugs-seo.md §3.5
 */
export interface SlugRedirect301 {
  from: string;
  to: string;
}

/** Nom néerlandais (slug) → slug de la fiche commune, quand ils diffèrent. */
const COMMUNES_NOMS_NL: ReadonlyArray<readonly [string, string]> = [
  ['oudergem', 'auderghem'],
  ['sint-agatha-berchem', 'berchem-sainte-agathe'],
  ['brussel-stad', 'bruxelles-ville'],
  ['stad-brussel', 'bruxelles-ville'],
  ['brussel', 'bruxelles-ville'],
  ['vorst', 'forest'],
  ['elsene', 'ixelles'],
  ['sint-jans-molenbeek', 'molenbeek-saint-jean'],
  ['sint-gillis', 'saint-gilles'],
  ['sint-joost-ten-node', 'saint-josse-ten-noode'],
  ['schaarbeek', 'schaerbeek'],
  ['ukkel', 'uccle'],
  ['watermaal-bosvoorde', 'watermael-boitsfort'],
  ['sint-lambrechts-woluwe', 'woluwe-saint-lambert'],
  ['sint-pieters-woluwe', 'woluwe-saint-pierre'],
];

function redirectionsNomsNeerlandaisCommunes(): SlugRedirect301[] {
  const segments = { fr: 'communes', nl: 'gemeenten', en: 'municipalities', de: 'gemeinden' } as const;
  return Object.entries(segments).flatMap(([langue, segment]) =>
    COMMUNES_NOMS_NL.map(([nom, slug]) => ({
      from: `/${langue}/${segment}/${nom}`,
      to: `/${langue}/${segment}/${slug}`,
    })),
  );
}

// Renommer une fiche : le contrôle reconnaît le renommage via `git diff -M`
// (similarité ≥ 50 %). Si le texte est aussi fortement réécrit dans le même
// commit, git y voit une suppression plus une création, et le contrôle demande
// « une décision explicite » : ajouter ici la redirection ancienne → nouvelle
// adresse, exactement comme pour un renommage simple. Plus sûr encore : renommer
// dans un commit, réécrire dans le suivant.
export const SLUG_REDIRECTS_301: ReadonlyArray<SlugRedirect301> = [
  // Pilote URL néerlandaise du dossier CPAS (2026-09-24) : slug localisé NL
  // ajouté (localizedSlugs.nl), ancienne URL = ancien slug canonique.
  { from: '/nl/dossiers/cpas-bruxellois', to: '/nl/dossiers/brusselse-ocmws' },
  { from: '/nl/dossiers/cpas-bruxellois/scrolly', to: '/nl/dossiers/brusselse-ocmws/scrolly' },
  // Dossier ZRU (2026-09-25) : né avec ses slugs localisés, il n'avait pas
  // d'ancienne URL, mais un post Bluesky NL a été publié avec le slug canonique
  // sous /nl (404). Le slug canonique sous chaque langue mène au slug localisé.
  { from: '/nl/dossiers/zone-revitalisation-urbaine', to: '/nl/dossiers/stedelijke-herwaarderingszone' },
  { from: '/nl/dossiers/zone-revitalisation-urbaine/scrolly', to: '/nl/dossiers/stedelijke-herwaarderingszone/scrolly' },
  { from: '/en/dossiers/zone-revitalisation-urbaine', to: '/en/dossiers/urban-revitalisation-zone' },
  { from: '/en/dossiers/zone-revitalisation-urbaine/scrolly', to: '/en/dossiers/urban-revitalisation-zone/scrolly' },
  { from: '/de/dossiers/zone-revitalisation-urbaine', to: '/de/dossiers/staedtische-revitalisierungszone' },
  { from: '/de/dossiers/zone-revitalisation-urbaine/scrolly', to: '/de/dossiers/staedtische-revitalisierungszone/scrolly' },
  // Consultation /refonte close (2026-09-29) : les quatre maquettes de la page
  // d'accueil soumises au vote sont retirées ; leurs adresses mènent à la note
  // de clôture, servie dans les quatre langues.
  { from: '/fr/refonte/preview/mosaique', to: '/fr/refonte' },
  { from: '/fr/refonte/preview/thermometre', to: '/fr/refonte' },
  { from: '/fr/refonte/preview/texte-fort', to: '/fr/refonte' },
  { from: '/fr/refonte/preview/multilingue', to: '/fr/refonte' },
  { from: '/nl/refonte/preview/mosaique', to: '/nl/refonte' },
  { from: '/nl/refonte/preview/thermometre', to: '/nl/refonte' },
  { from: '/nl/refonte/preview/texte-fort', to: '/nl/refonte' },
  { from: '/nl/refonte/preview/multilingue', to: '/nl/refonte' },
  { from: '/en/refonte/preview/mosaique', to: '/en/refonte' },
  { from: '/en/refonte/preview/thermometre', to: '/en/refonte' },
  { from: '/en/refonte/preview/texte-fort', to: '/en/refonte' },
  { from: '/en/refonte/preview/multilingue', to: '/en/refonte' },
  { from: '/de/refonte/preview/mosaique', to: '/de/refonte' },
  { from: '/de/refonte/preview/thermometre', to: '/de/refonte' },
  { from: '/de/refonte/preview/texte-fort', to: '/de/refonte' },
  { from: '/de/refonte/preview/multilingue', to: '/de/refonte' },
  // Sondage lecteurs (clos le 06/12/2026, page retirée après la restitution du
  // 14/12/2026) : le lien des digests de l'automne mène aux nouveautés du site (la racine
  // d'une langue n'est pas une cible admise par la garde). En et de
  // répondaient 404 (sondage jamais proposé), redirigés aussi pour la garde.
  { from: '/fr/sondage', to: '/fr/nouveautes' },
  { from: '/nl/enquete', to: '/nl/nieuw' },
  { from: '/en/sondage', to: '/en/whats-new' },
  { from: '/de/sondage', to: '/de/neuigkeiten' },
  // Communes sous leur nom néerlandais (2026-11-13) : les pages commune n'existent
  // que sous le slug français, et /nl/gemeenten/sint-joost-ten-node répondait 404.
  // Un lecteur ou un moteur qui tape le nom néerlandais, dans n'importe quelle
  // langue, arrive sur la fiche.
  ...redirectionsNomsNeerlandaisCommunes(),
];


/**
 * URL de pages retirées VOLONTAIREMENT, sans redirection (fiche supprimée sans
 * successeur), tous types confondus. Décision explicite exigée par le contrôle
 * CI : sans entrée ici ni redirection, la suppression d'une fiche publiée fait
 * échouer la PR. `raison` est obligatoire et non vide.
 */
export interface RetiredUrl {
  path: string;
  raison: string;
}

export const URLS_RETIREES: ReadonlyArray<RetiredUrl> = [
  // Aucune.
];

/**
 * Convertit la table en format attendu par Next.js `redirects()`.
 * Toutes les redirections sont marquées `permanent: true` (Next.js répond 308).
 */
export function getRedirectsConfig(): Array<{
  source: string;
  destination: string;
  permanent: true;
}> {
  return SLUG_REDIRECTS_301.map(({ from, to }) => ({
    source: from,
    destination: to,
    permanent: true,
  }));
}

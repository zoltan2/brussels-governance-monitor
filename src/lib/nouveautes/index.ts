// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Lecture des nouveautés : sélection, regroupement par mois, libellés par langue.
 * Les données vivent dans ./entrees.ts. Tout ici est pur ; seule `aujourdhuiBruxelles`
 * lit l'horloge, et chaque fonction accepte le jour en paramètre pour les tests.
 */

import {
  ENTREES,
  ETIQUETTES,
  type EntreeNouveaute,
  type Etiquette,
  type LangueNouveautes,
  type TypeNouveaute,
} from './entrees';

export * from './entrees';

/** Chemin interne next-intl de la page (voir src/i18n/routing.ts). */
export const CHEMIN_NOUVEAUTES = '/whats-new';

/** Segment de la page par langue, pour le fil RSS (qui échappe au routage next-intl). */
export const SEGMENT_NOUVEAUTES: Record<LangueNouveautes, string> = {
  fr: 'nouveautes',
  nl: 'nieuw',
  en: 'whats-new',
  de: 'neuigkeiten',
};

/** Adresse du fil RSS d'une langue, sans le domaine. */
export function cheminRss(langue: LangueNouveautes): string {
  return `/${langue}/${SEGMENT_NOUVEAUTES[langue]}/rss.xml`;
}

/** Jour courant à Bruxelles, AAAA-MM-JJ. */
export function aujourdhuiBruxelles(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Brussels',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(maintenant);
}

/** Les entrées déjà en ligne : une entrée datée dans le futur attend son jour. */
export function entreesPubliees(jour: string = aujourdhuiBruxelles()): EntreeNouveaute[] {
  return ENTREES.filter((entree) => entree.date <= jour);
}

/** Les entrées « Petits plus de <mois> » : `id` de la forme `petits-plus-AAAA-MM`. */
export function estPetitsPlus(entree: EntreeNouveaute): boolean {
  return /^petits-plus-\d{4}-\d{2}$/.test(entree.id);
}

/**
 * Les entrées du bandeau de l'accueil : les plus récentes, sans les « Petits plus »,
 * qui font un titre peu parlant hors de la page (choix du 08/12/2026).
 */
export function entreesDuBandeau(entrees: readonly EntreeNouveaute[], combien = 3): EntreeNouveaute[] {
  return entrees.filter((e) => !estPetitsPlus(e)).slice(0, combien);
}

export function estEtiquette(valeur: unknown): valeur is Etiquette {
  return typeof valeur === 'string' && (ETIQUETTES as readonly string[]).includes(valeur);
}

export function filtrerParEtiquette(
  entrees: readonly EntreeNouveaute[],
  etiquette: Etiquette | null,
): EntreeNouveaute[] {
  return etiquette ? entrees.filter((e) => e.etiquettes.includes(etiquette)) : [...entrees];
}

export interface MoisDeNouveautes {
  /** AAAA-MM */
  mois: string;
  entrees: EntreeNouveaute[];
}

/** Regroupe des entrées déjà triées, sans changer leur ordre. */
export function grouperParMois(entrees: readonly EntreeNouveaute[]): MoisDeNouveautes[] {
  const groupes: MoisDeNouveautes[] = [];
  for (const entree of entrees) {
    const mois = entree.date.slice(0, 7);
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.mois === mois) dernier.entrees.push(entree);
    else groupes.push({ mois, entrees: [entree] });
  }
  return groupes;
}

/** La vedette la plus récente parmi les entrées données. */
export function vedetteDuMoment(entrees: readonly EntreeNouveaute[]): EntreeNouveaute | null {
  return entrees.find((e) => e.vedette) ?? null;
}

const BALISES_DE_LANGUE: Record<LangueNouveautes, string> = {
  fr: 'fr-BE',
  nl: 'nl-BE',
  en: 'en-GB',
  de: 'de-DE',
};

export function baliseDeLangue(langue: LangueNouveautes): string {
  return BALISES_DE_LANGUE[langue];
}

/** « Décembre 2026 », « December 2026 », « Dezember 2026 ». */
export function libelleDuMois(mois: string, langue: LangueNouveautes): string {
  const texte = new Intl.DateTimeFormat(BALISES_DE_LANGUE[langue], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${mois}-01T12:00:00Z`));
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** « 7 décembre 2026 », « 7 December 2026 », « 7. Dezember 2026 ». */
export function libelleDuJour(date: string, langue: LangueNouveautes): string {
  return new Intl.DateTimeFormat(BALISES_DE_LANGUE[langue], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`));
}

export interface LibellesNouveautes {
  /** Titre de la page, lien du pied de page, titre du bandeau. */
  titre: string;
  chapeau: string;
  description: string;
  filAriane: string;
  rss: string;
  titreRss: string;
  filtrer: string;
  toutes: string;
  filtreActif: string;
  aLaUne: string;
  vedette: string;
  lienDirect: string;
  aucune: string;
  bandeauTitre: string;
  bandeauLien: string;
  types: Record<TypeNouveaute, string>;
  etiquettes: Record<Etiquette, string>;
}

export const LIBELLES: Record<LangueNouveautes, LibellesNouveautes> = {
  fr: {
    titre: 'Nouveautés',
    chapeau: 'Ce qui change sur Brussels Governance Monitor, en clair et depuis le début.',
    description:
      'Les nouveautés de Brussels Governance Monitor : nouvelles pages, outils, améliorations et corrections, mois par mois depuis le lancement.',
    filAriane: 'Nouveautés',
    rss: 'Fil RSS',
    titreRss: 'Nouveautés de Brussels Governance Monitor',
    filtrer: 'Filtrer par thème',
    toutes: 'Toutes',
    filtreActif: 'filtre actif',
    aLaUne: 'À la une',
    vedette: 'À la une ce mois-là',
    lienDirect: 'Lien direct vers',
    aucune: 'Aucune nouveauté pour ce thème.',
    bandeauTitre: 'Nouveautés du site',
    bandeauLien: 'Toutes les nouveautés',
    types: { nouveau: 'Nouveau', ameliore: 'Amélioré', corrige: 'Corrigé' },
    etiquettes: {
      'fiches-dossiers': 'Fiches et dossiers',
      communes: 'Communes',
      'digest-magazine': 'Digest et magazine',
      'jeux-quiz': 'Jeux et quiz',
      assistant: 'Assistant',
      accessibilite: 'Accessibilité',
      'navigation-recherche': 'Navigation et recherche',
      langues: 'Langues',
      transparence: 'Transparence',
      'vie-privee': 'Vie privée',
    },
  },
  nl: {
    titre: 'Nieuw',
    chapeau: 'Wat er verandert op Brussels Governance Monitor, in gewone taal en van bij het begin.',
    description:
      "Wat er nieuw is op Brussels Governance Monitor: nieuwe pagina's, hulpmiddelen, verbeteringen en correcties, maand per maand sinds de lancering.",
    filAriane: 'Nieuw',
    rss: 'RSS-feed',
    titreRss: 'Nieuw op Brussels Governance Monitor',
    filtrer: 'Filteren op thema',
    toutes: 'Alles',
    filtreActif: 'actieve filter',
    aLaUne: 'In de kijker',
    vedette: 'In de kijker die maand',
    lienDirect: 'Rechtstreekse link naar',
    aucune: 'Geen nieuwigheden voor dit thema.',
    bandeauTitre: 'Nieuw op de site',
    bandeauLien: 'Alle nieuwigheden',
    types: { nouveau: 'Nieuw', ameliore: 'Verbeterd', corrige: 'Opgelost' },
    etiquettes: {
      'fiches-dossiers': 'Fiches en dossiers',
      communes: 'Gemeenten',
      'digest-magazine': 'Digest en magazine',
      'jeux-quiz': 'Spellen en quiz',
      assistant: 'Assistent',
      accessibilite: 'Toegankelijkheid',
      'navigation-recherche': 'Navigatie en zoeken',
      langues: 'Talen',
      transparence: 'Transparantie',
      'vie-privee': 'Privacy',
    },
  },
  en: {
    titre: "What's new",
    chapeau: 'What is changing on Brussels Governance Monitor, in plain words and from the start.',
    description:
      "What's new on Brussels Governance Monitor: new pages, tools, improvements and fixes, month by month since launch.",
    filAriane: "What's new",
    rss: 'RSS feed',
    titreRss: "What's new on Brussels Governance Monitor",
    filtrer: 'Filter by topic',
    toutes: 'All',
    filtreActif: 'active filter',
    aLaUne: 'Featured',
    vedette: 'Featured that month',
    lienDirect: 'Direct link to',
    aucune: 'Nothing new for this topic.',
    bandeauTitre: "What's new on the site",
    bandeauLien: 'See everything new',
    types: { nouveau: 'New', ameliore: 'Improved', corrige: 'Fixed' },
    etiquettes: {
      'fiches-dossiers': 'Pages and dossiers',
      communes: 'Municipalities',
      'digest-magazine': 'Digest and magazine',
      'jeux-quiz': 'Games and quiz',
      assistant: 'Assistant',
      accessibilite: 'Accessibility',
      'navigation-recherche': 'Navigation and search',
      langues: 'Languages',
      transparence: 'Transparency',
      'vie-privee': 'Privacy',
    },
  },
  de: {
    titre: 'Neuigkeiten',
    chapeau: 'Was sich bei Brussels Governance Monitor ändert, verständlich erklärt und von Anfang an.',
    description:
      'Die Neuigkeiten von Brussels Governance Monitor: neue Seiten, Werkzeuge, Verbesserungen und Korrekturen, Monat für Monat seit dem Start.',
    filAriane: 'Neuigkeiten',
    rss: 'RSS-Feed',
    titreRss: 'Neuigkeiten von Brussels Governance Monitor',
    filtrer: 'Nach Thema filtern',
    toutes: 'Alle',
    filtreActif: 'aktiver Filter',
    aLaUne: 'Im Fokus',
    vedette: 'Im Fokus in diesem Monat',
    lienDirect: 'Direkter Link zu',
    aucune: 'Keine Neuigkeiten zu diesem Thema.',
    bandeauTitre: 'Neu auf der Website',
    bandeauLien: 'Alle Neuigkeiten',
    types: { nouveau: 'Neu', ameliore: 'Verbessert', corrige: 'Behoben' },
    etiquettes: {
      'fiches-dossiers': 'Themenseiten und Dossiers',
      communes: 'Gemeinden',
      'digest-magazine': 'Digest und Magazin',
      'jeux-quiz': 'Spiele und Quiz',
      assistant: 'Assistent',
      accessibilite: 'Barrierefreiheit',
      'navigation-recherche': 'Navigation und Suche',
      langues: 'Sprachen',
      transparence: 'Transparenz',
      'vie-privee': 'Datenschutz',
    },
  },
};

function echapperXml(texte: string): string {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Fil RSS 2.0 d'une langue. `adressePage` est l'adresse absolue de la page de
 * cette langue, `adresseFil` celle du fil lui-même.
 */
export function construireRss({
  langue,
  entrees,
  adressePage,
  adresseFil,
}: {
  langue: LangueNouveautes;
  entrees: readonly EntreeNouveaute[];
  adressePage: string;
  adresseFil: string;
}): string {
  const libelles = LIBELLES[langue];
  const derniere = entrees[0]?.date;
  const items = entrees
    .map((entree) => {
      const { titre, texte } = entree.textes[langue];
      return `
    <item>
      <title>${echapperXml(titre)}</title>
      <link>${echapperXml(`${adressePage}#${entree.id}`)}</link>
      <description>${echapperXml(texte)}</description>
      <pubDate>${new Date(`${entree.date}T08:00:00Z`).toUTCString()}</pubDate>
      <guid isPermaLink="false">governance.brussels:nouveautes:${echapperXml(entree.id)}</guid>${entree.etiquettes
        .map((e) => `\n      <category>${echapperXml(libelles.etiquettes[e])}</category>`)
        .join('')}
    </item>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${echapperXml(libelles.titreRss)}</title>
    <link>${echapperXml(adressePage)}</link>
    <description>${echapperXml(libelles.description)}</description>
    <language>${BALISES_DE_LANGUE[langue]}</language>${
      derniere
        ? `\n    <lastBuildDate>${new Date(`${derniere}T08:00:00Z`).toUTCString()}</lastBuildDate>`
        : ''
    }
    <atom:link href="${echapperXml(adresseFil)}" rel="self" type="application/rss+xml"/>${items}
  </channel>
</rss>
`;
}

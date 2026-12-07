// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bloc « À découvrir » du digest : chaque semaine, UN outil du site, à tour de
 * rôle. Il remplace l'encart fixe du quiz en bas du mail.
 *
 * Pourquoi : le sondage lecteurs de l'automne 2026 (question 5) montre que la
 * plupart des abonnés ne connaissent ni le radar, ni le quiz, ni le magazine,
 * ni le Stuut, ni Amai !, ni la question du jour, ni Le Signal.
 *
 * Module PUR : la semaine ISO du digest (`2026-w50`, celle de
 * data/pending-digest.json) décide de l'outil, sans horloge ni hasard. Le
 * digest du lundi porte la semaine qui vient de finir : prepare-digest tourne
 * le dimanche soir et calcule `isoWeekString(dimanche)`.
 *
 * Outils par langue, vérifiés dans le code le 07/12/2026 :
 *   - Le Signal : newsletter LinkedIn en français seulement (signal/page.tsx) ;
 *   - Le Stuut du jour : français seulement (src/lib/daily-game.ts) ;
 *   - le magazine : éditions fr, nl, en (MAGAZINE_LOCALES), pas de de ;
 *   - Amai !, le quiz, la question du jour, le radar : quatre langues.
 *
 * Règles de choix :
 *   1. l'outil du lien d'en-tête (Stuut en français, quiz ailleurs) n'entre
 *      jamais dans le cycle, pour ne pas le montrer deux fois ;
 *   2. le magazine n'est proposé que si le mail porte un lien vers l'édition
 *      DE SA LANGUE cette semaine ; sinon, l'outil suivant du cycle.
 */

import { AMAI_URLS, STUUT_URL } from './daily-game';
import { isoWeekString } from './digest-prepare-guard';
import { MAGAZINE_BASE } from './magazine/locales';

export const LANGUES_DIGEST = ['fr', 'nl', 'en', 'de'] as const;
export type LangueDigest = (typeof LANGUES_DIGEST)[number];

export type CleOutil = 'magazine' | 'signal' | 'stuut' | 'amai' | 'quiz' | 'question-du-jour' | 'radar';

/** Ordre de la question 5 du sondage (src/lib/sondage/questionnaire.ts). */
export const OUTILS_PAR_LANGUE: Record<LangueDigest, readonly CleOutil[]> = {
  fr: ['magazine', 'signal', 'stuut', 'amai', 'quiz', 'question-du-jour', 'radar'],
  nl: ['magazine', 'amai', 'quiz', 'question-du-jour', 'radar'],
  en: ['magazine', 'amai', 'quiz', 'question-du-jour', 'radar'],
  de: ['amai', 'quiz', 'question-du-jour', 'radar'],
};

interface TextesOutil {
  nom: string;
  description: string;
}

export interface TextesADecouvrir {
  intitule: string;
  outils: Partial<Record<CleOutil, TextesOutil>>;
}

/**
 * Descriptions tirées de ce que chaque outil est dans le code : quiz de dix
 * questions avec explication et fiche source (bgm-quiz.tsx), question du jour
 * dans l'onglet « Jouer » du bord gauche (games-panel.tsx), Amai ! à cinq
 * chiffres par jour (amai-game.tsx), radar avec source et niveau de confiance
 * (radar-content.tsx). Aucun tiret long.
 */
export const TEXTES_A_DECOUVRIR: Record<LangueDigest, TextesADecouvrir> = {
  fr: {
    intitule: 'À découvrir',
    outils: {
      magazine: {
        nom: 'Le Magazine',
        description: 'Les sujets de ce digest, présentés en version magazine.',
      },
      signal: {
        nom: 'Le Signal',
        description:
          'Une newsletter du BGM publiée sur LinkedIn : un résumé factuel de la semaine à Bruxelles, avec les sources.',
      },
      stuut: {
        nom: 'Le Stuut du jour',
        description: 'Un jeu de mots sur la gouvernance bruxelloise : un mot à trouver en six essais, un nouveau chaque jour.',
      },
      amai: {
        nom: 'Amai !',
        description:
          'Un jeu de chiffres sur la gouvernance bruxelloise : cinq chiffres par jour. Pour chacun, la valeur réelle est-elle plus haute ou plus basse que celle proposée ?',
      },
      quiz: {
        nom: 'Le Quiz',
        description:
          'Dix questions sur la gouvernance bruxelloise, avec pour chaque réponse une explication et un lien vers la fiche source.',
      },
      'question-du-jour': {
        nom: 'La question du jour',
        description:
          'Une question par jour, quatre réponses et une explication sourcée. Elle se trouve dans l\'onglet « Jouer », au bord gauche des pages du site.',
      },
      radar: {
        nom: 'Le Radar',
        description:
          'Les signaux repérés par le BGM et encore en cours de vérification, chacun avec sa source et son niveau de confiance.',
      },
    },
  },
  nl: {
    intitule: 'Te ontdekken',
    outils: {
      magazine: {
        nom: 'Het magazine',
        description: 'De onderwerpen van deze digest, in een magazineversie.',
      },
      amai: {
        nom: 'Amai !',
        description:
          'Een cijferspel over het Brusselse bestuur: vijf cijfers per dag. Ligt het echte cijfer telkens hoger of lager dan de voorgestelde waarde?',
      },
      quiz: {
        nom: 'De quiz',
        description:
          'Tien vragen over het Brusselse bestuur, met bij elk antwoord een uitleg en een link naar de bronfiche.',
      },
      'question-du-jour': {
        nom: 'De vraag van de dag',
        description:
          'Eén vraag per dag, vier antwoorden en een uitleg met bron. U vindt ze onder het tabblad ‘Spelen’, aan de linkerrand van de pagina’s van de site.',
      },
      radar: {
        nom: 'De radar',
        description:
          'Signalen die BGM heeft opgemerkt en die nog worden geverifieerd, elk met bron en betrouwbaarheidsniveau.',
      },
    },
  },
  en: {
    intitule: 'Discover',
    outils: {
      magazine: {
        nom: 'The magazine',
        description: 'The topics of this digest, presented as a magazine edition.',
      },
      amai: {
        nom: 'Amai !',
        description:
          'A numbers game on Brussels governance: five figures a day. Is the real figure higher or lower than the value shown?',
      },
      quiz: {
        nom: 'The quiz',
        description:
          'Ten questions on Brussels governance, each answer with an explanation and a link to the source page.',
      },
      'question-du-jour': {
        nom: 'Question of the day',
        description:
          'One question a day, four answers and a sourced explanation. You will find it under the ‘Play’ tab, on the left edge of the site’s pages.',
      },
      radar: {
        nom: 'The radar',
        description:
          'Signals spotted by BGM and still being verified, each with its source and confidence level.',
      },
    },
  },
  de: {
    intitule: 'Zum Entdecken',
    outils: {
      amai: {
        nom: 'Amai !',
        description:
          'Ein Zahlenspiel zur Brüsseler Governance: fünf Zahlen pro Tag. Liegt der echte Wert jeweils höher oder niedriger als der angezeigte?',
      },
      quiz: {
        nom: 'Das Quiz',
        description:
          'Zehn Fragen zur Brüsseler Governance, zu jeder Antwort eine Erklärung und ein Link zur Quellenseite.',
      },
      'question-du-jour': {
        nom: 'Die Frage des Tages',
        description:
          'Eine Frage pro Tag, vier Antworten und eine belegte Erklärung. Sie finden sie unter dem Reiter „Spielen“ am linken Rand der Seiten.',
      },
      radar: {
        nom: 'Der Radar',
        description:
          'Von BGM erfasste Signale, die noch überprüft werden, jeweils mit Quelle und Vertrauensstufe.',
      },
    },
  },
};

function langue(locale: string): LangueDigest {
  return (LANGUES_DIGEST as readonly string[]).includes(locale) ? (locale as LangueDigest) : 'fr';
}

/**
 * L'outil du lien d'en-tête du digest (src/emails/digest.tsx) : « Le Stuut du
 * jour vous attend » en français, le quiz dans les autres langues.
 */
export function outilEnTete(locale: string): CleOutil {
  return langue(locale) === 'fr' ? 'stuut' : 'quiz';
}

/**
 * Rang absolu de la semaine ISO, compté depuis le lundi 05/01/1970 : deux
 * semaines consécutives ont des rangs consécutifs, même d'une année à l'autre
 * (2026 a 53 semaines ISO, un simple numéro de semaine sauterait au 1er janvier).
 * `null` pour une semaine qui n'existe pas.
 */
function rangDeSemaine(semaineISO: string): number | null {
  const m = /^(\d{4})-[wW](\d{2})$/.exec(semaineISO);
  if (!m) return null;
  const annee = Number(m[1]);
  const numero = Number(m[2]);
  if (numero < 1) return null;
  // Le 4 janvier est toujours dans la semaine 1.
  const quatreJanvier = Date.UTC(annee, 0, 4);
  const jour = new Date(quatreJanvier).getUTCDay() || 7;
  const lundi = quatreJanvier - (jour - 1) * 86_400_000 + (numero - 1) * 7 * 86_400_000;
  // Semaine 53 d'une année qui n'en a que 52 : le lundi calculé tombe en 1re semaine suivante.
  if (isoWeekString(new Date(lundi)) !== `${annee}-w${m[2]}`) return null;
  const premierLundi = Date.UTC(1970, 0, 5);
  return Math.round((lundi - premierLundi) / (7 * 86_400_000));
}

/** Le lien magazine reçu est-il l'édition de la langue du mail ? */
function magazineDansLaLangue(magazineUrl: string | undefined, locale: LangueDigest): boolean {
  if (!magazineUrl || !OUTILS_PAR_LANGUE[locale].includes('magazine')) return false;
  if (!magazineUrl.startsWith(`${MAGAZINE_BASE}/`)) return false;
  const chemin = magazineUrl.slice(MAGAZINE_BASE.length);
  // Français, langue source : à la racine (`/s50/`). Autres : sous `/<langue>/`.
  return locale === 'fr' ? /^\/s\d{2}\/$/.test(chemin) : chemin.startsWith(`/${locale}/`);
}

function avecSuivi(url: string, cle: CleOutil): string {
  const separateur = url.includes('?') ? '&' : '?';
  return `${url}${separateur}utm_source=bgm-digest&utm_medium=email&utm_campaign=decouvrir&utm_content=${cle}`;
}

function adresse(cle: CleOutil, locale: LangueDigest, siteUrl: string, magazineUrl?: string): string {
  switch (cle) {
    case 'magazine':
      return magazineUrl!;
    case 'signal':
      return `${siteUrl}/${locale}/signal`;
    case 'stuut':
      return `${STUUT_URL}/`;
    // Page de la langue, jamais la racine : le redirecteur de langue d'Amai
    // perd la chaîne de requête (daily-game.ts).
    case 'amai':
      return AMAI_URLS[locale];
    case 'quiz':
      return `${siteUrl}/${locale}/quiz`;
    // Pas de page propre : la question vit dans le panneau de jeux, monté sur
    // toutes les pages. L'accueil de la langue sert de point d'entrée.
    case 'question-du-jour':
      return `${siteUrl}/${locale}`;
    case 'radar':
      return `${siteUrl}/${locale}/radar`;
  }
}

export interface ContexteADecouvrir {
  siteUrl: string;
  /** Lien magazine du mail cette semaine (magazineUrlForSubscriber), s'il y en a un. */
  magazineUrl?: string;
}

export interface OutilDecouverte {
  cle: CleOutil;
  intitule: string;
  nom: string;
  description: string;
  url: string;
}

/**
 * L'outil présenté dans le digest de la semaine `semaineISO`, pour un mail en
 * `locale`. `null` si la semaine est illisible (aperçu sans semaine, par ex.).
 */
export function outilDeLaSemaine(
  semaineISO: string,
  locale: string,
  contexte: ContexteADecouvrir,
): OutilDecouverte | null {
  const rang = rangDeSemaine(semaineISO);
  if (rang === null) return null;
  const l = langue(locale);
  const enTete = outilEnTete(l);
  const cycle = OUTILS_PAR_LANGUE[l].filter((c) => c !== enTete);
  const magazine = magazineDansLaLangue(contexte.magazineUrl, l);
  for (let pas = 0; pas < cycle.length; pas++) {
    const cle = cycle[(rang + pas) % cycle.length];
    if (cle === 'magazine' && !magazine) continue;
    const textes = TEXTES_A_DECOUVRIR[l];
    const outil = textes.outils[cle]!;
    return {
      cle,
      intitule: textes.intitule,
      nom: outil.nom,
      description: outil.description,
      url: avecSuivi(adresse(cle, l, contexte.siteUrl, contexte.magazineUrl), cle),
    };
  }
  return null;
}

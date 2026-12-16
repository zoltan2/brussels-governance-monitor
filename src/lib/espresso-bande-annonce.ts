// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bande-annonce de Bruxelles Espresso : adresse, durée et temps des phrases.
 *
 * Module sans dépendance, importable par un composant client (espresso.ts tire
 * zod). Les temps viennent du montage final ; seule la bande-annonce en a. Le
 * flux des épisodes n'en donne pas : on ne simule jamais une synchronisation.
 */
import type { Locale } from '@/i18n/routing';

/** Origine des fichiers audio, à garder dans `media-src` (next.config.ts). */
export const ORIGINE_AUDIO = 'https://podcast.governance.brussels';

/** Ce qu'une tasse sait jouer. */
export type Piste = { id: string; url: string; duree: number; titre: string };
/** La bande-annonce n'est pas mémorisée : la question d'ouverture doit revenir à chaque visite. */
export const ID_BANDE_ANNONCE = 'bande-annonce';

/** Phrase dite entre `a` et `b`, en secondes. */
export type Phrase = { a: number; b: number; texte: string };

export const BANDE_ANNONCE: { url: string; duree: number; phrases: Phrase[] } = {
  url: `${ORIGINE_AUDIO}/audio/@bxlespresso/bruxelles-espresso-arrive-le-11-janvier.mp3`,
  duree: 37.8,
  phrases: [
    { a: 2.85, b: 4.8, texte: 'Qui décide quoi à Bruxelles ?' },
    { a: 5.08, b: 5.78, texte: 'Région ?' },
    { a: 5.88, b: 6.5, texte: 'Commune ?' },
    { a: 6.6, b: 7.7, texte: 'Fédéral ?' },
    { a: 8.07, b: 9.1, texte: 'On s’y perd vite.' },
    { a: 9.34, b: 10.7, texte: 'Bruxelles Espresso.' },
    { a: 10.9, b: 14.95, texte: 'Je suis Zoltán Jánosi, fondateur de Brussels Governance Monitor.' },
    { a: 15.5, b: 19.5, texte: 'Et à partir du lundi 11 janvier 2027, du lundi au vendredi,' },
    { a: 19.74, b: 23.2, texte: 'je prends 90 secondes pour vous expliquer un sujet bruxellois.' },
    { a: 23.86, b: 25.95, texte: 'Un fait, ce qu’il change pour vous,' },
    { a: 26.1, b: 27.8, texte: 'et ce qu’il faut surveiller.' },
    { a: 28.03, b: 30.6, texte: 'Avec des sources, et sans prendre parti.' },
    { a: 31.04, b: 32.3, texte: 'Bruxelles Espresso.' },
    { a: 32.57, b: 37.7, texte: 'Abonnez-vous dès maintenant dans votre application de podcast préférée.' },
  ],
};

/** Une traduction par phrase, dans le même ordre. Le français est la voix elle-même. */
export const TRADUCTIONS_BANDE_ANNONCE: Record<Exclude<Locale, 'fr'>, string[]> = {
  nl: [
    'Wie beslist wat in Brussel?', 'Het gewest?', 'De gemeente?', 'De federale overheid?', 'U raakt snel de weg kwijt.', 'Bruxelles Espresso.',
    'Ik ben Zoltán Jánosi, oprichter van Brussels Governance Monitor.', 'En vanaf maandag 11 januari 2027, van maandag tot vrijdag,',
    'neem ik 90 seconden om u een Brussels onderwerp uit te leggen.', 'Een feit, wat het voor u verandert,', 'en wat u in het oog moet houden.',
    'Met bronnen, en zonder partij te kiezen.', 'Bruxelles Espresso.', 'Abonneer u nu in uw favoriete podcastapp.',
  ],
  en: [
    'Who decides what in Brussels?', 'The Region?', 'The municipality?', 'The federal government?', 'It is easy to get lost.', 'Bruxelles Espresso.',
    'I am Zoltán Jánosi, founder of Brussels Governance Monitor.', 'And from Monday 11 January 2027, Monday to Friday,',
    'I take 90 seconds to explain one Brussels issue to you.', 'One fact, what it changes for you,', 'and what to watch.',
    'With sources, and without taking sides.', 'Bruxelles Espresso.', 'Subscribe now in your favourite podcast app.',
  ],
  de: [
    'Wer entscheidet was in Brüssel?', 'Die Region?', 'Die Gemeinde?', 'Der Föderalstaat?', 'Da verliert man schnell den Überblick.', 'Bruxelles Espresso.',
    'Ich bin Zoltán Jánosi, Gründer von Brussels Governance Monitor.', 'Und ab Montag, dem 11. Januar 2027, von Montag bis Freitag,',
    'nehme ich mir 90 Sekunden, um Ihnen ein Brüsseler Thema zu erklären.', 'Eine Tatsache, was sie für Sie ändert,', 'und was zu beobachten ist.',
    'Mit Quellen, und ohne Partei zu ergreifen.', 'Bruxelles Espresso.', 'Abonnieren Sie jetzt in Ihrer bevorzugten Podcast-App.',
  ],
};

/**
 * Rang de la phrase à afficher à l'instant `t`. Avant la première, c'est elle
 * (la question se lit avant l'écoute) ; dans un silence, la dernière dite reste.
 */
export function rangPhrase(phrases: Phrase[], t: number): number {
  return Math.max(0, phrases.findLastIndex((p) => t >= p.a));
}

/** 24.2 → « 0:25 » : le temps restant n'affiche 0:00 qu'à la fin. */
export function minutes(secondes: number): string {
  const s = Math.max(0, Math.ceil(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

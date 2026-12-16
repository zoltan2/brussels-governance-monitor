// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bruxelles Espresso : lecture du flux public du studio (dépôt espresso).
 *
 * Le site n'héberge ni l'audio ni les textes : il affiche ce que le studio a
 * publié. Sans `ESPRESSO_FEED_URL`, la page répond 404 et n'est pas dans le plan
 * de site : fusionner ce code ne change rien tant que la variable est absente.
 */
import { z } from 'zod';
import type { Locale } from '@/i18n/routing';
import { ORIGINE_AUDIO } from './espresso-bande-annonce';

export { ORIGINE_AUDIO };

/** Adresses du podcast chez chaque diffuseur. Vide : le bouton n'est pas affiché. À remplir à mesure que les annuaires acceptent le podcast. */
export const PLATEFORMES: { nom: string; url: string }[] = [
  { nom: 'Apple Podcasts', url: 'https://podcasts.apple.com/be/podcast/bruxelles-espresso/id6848155162' },
  { nom: 'Spotify', url: 'https://open.spotify.com/show/5nXtXzVHS4i5ThtqIpRjbI' },
  { nom: 'Deezer', url: 'https://www.deezer.com/show/1003895042' },
  { nom: 'YouTube', url: '' },
  { nom: 'RSS', url: `${ORIGINE_AUDIO}/@bxlespresso/feed.xml` },
];
export const CONTACT = 'contact@brusselsgovernance.be';

const adresse = z.string().regex(/^https:\/\//);
const lien = z.object({ label: z.string(), url: adresse });
const episode = z.object({
  id: z.string(),
  slug: z.string(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string(),
  description: z.string().nullable(),
  transcript: z.string(),
  origin: z.enum(['speech', 'script', 'translation']),
  audioLang: z.string(),
  audioUrl: adresse.nullable(),
  episodeUrl: adresse.nullable(),
  seconds: z.number(),
  publishedAt: z.string(),
  sources: z.array(lien.extend({ date: z.string() })),
  links: z.array(lien),
});
export type EpisodeEspresso = z.infer<typeof episode>;

export function espressoActif(): boolean {
  return (process.env.ESPRESSO_FEED_URL ?? '').startsWith('https://');
}

/** Un épisode illisible est ignoré ; les autres restent affichés. */
export function lireEpisodes(donnees: unknown): EpisodeEspresso[] {
  const liste = z.object({ episodes: z.array(z.unknown()) }).safeParse(donnees);
  if (!liste.success) return [];
  return liste.data.episodes.flatMap((e) => {
    const r = episode.safeParse(e);
    return r.success ? [r.data] : [];
  });
}

/** `null` : studio injoignable. Tableau vide : aucun épisode publié. */
export async function chargerEpisodes(langue: Locale): Promise<EpisodeEspresso[] | null> {
  try {
    const url = new URL(process.env.ESPRESSO_FEED_URL ?? '');
    url.searchParams.set('lang', langue);
    const res = await fetch(url, { next: { revalidate: 120 }, signal: AbortSignal.timeout(5000) });
    return res.ok ? lireEpisodes(await res.json()) : null;
  } catch {
    return null;
  }
}

/** Le 11 janvier 2027, jour du premier épisode, à Bruxelles. */
const LANCEMENT = '2027-01-11';

/** Vrai jusqu'au jour du lancement compris : après, la date annoncée serait fausse. */
export function lancementAVenir(maintenant: Date): boolean {
  const jour = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(maintenant);
  return jour <= LANCEMENT;
}

/** Textes du lecteur (premier écran), passés tels quels au composant client. */
export type TextesLecteur = {
  question: string; ecouter: string; pause: string; reprendre: string; reecouter: string; attente: string; reculer: string;
  duree: string; reste: string; erreur: string; transcription: string; langue: string;
};

type Textes = {
  lancement: string; lecteur: TextesLecteur;
  titre: string; description: string; chapeau: string; ecouter: string; transcription: string;
  automatique: string; sources: string; savoirPlus: string; vide: string; panne: string; langueAudio: Record<string, string>;
  abonner: string; quiTitre: string; qui: string; methodeTitre: string; methode: string; question: string; proposer: string;
};
export const TEXTES: Record<Locale, Textes> = {
  fr: {
    lancement: 'Premier épisode le lundi 11\u00a0janvier 2027',
    lecteur: { question: 'Qui décide quoi à Bruxelles\u00a0?', ecouter: 'Écouter la bande-annonce', pause: 'Mettre en pause', reprendre: 'Reprendre', reecouter: 'Réécouter', attente: 'Un instant…', reculer: 'Reculer de 10\u00a0secondes', duree: '{s}\u00a0secondes', reste: 'Reste {t}', erreur: 'Le son ne se charge pas. Réessayez dans un instant, ou écoutez dans votre application.', transcription: 'Lire la transcription', langue: '' },
    titre: 'Bruxelles Espresso', description: 'Un podcast de 90 secondes pour comprendre un sujet bruxellois : le fait, le décryptage, les conséquences, et ce qu’il faut surveiller.', chapeau: '90 secondes pour comprendre Bruxelles. Du lundi au vendredi.',
    abonner: 'S’abonner, c’est gratuit', quiTitre: 'Qui parle ?', qui: 'Je suis Zoltán Jánosi, fondateur de Brussels Governance Monitor. Chaque matin, j’explique un sujet bruxellois, avec ses sources et sans prendre parti.', methodeTitre: 'Comment c’est fait', methode: 'Les sujets et les textes sont préparés avec l’aide d’une IA, à partir de sources citées. Je les relis, je les valide, et c’est ma voix que vous entendez.', question: 'Une question sur Bruxelles ?', proposer: 'Proposer un sujet',
    ecouter: 'Page de l’épisode', transcription: 'Lire la transcription', automatique: 'Traduction automatique de l’épisode original.', sources: 'Sources', savoirPlus: 'Sur BGM', vide: 'Le premier épisode arrive bientôt.', panne: 'Les épisodes ne peuvent pas s’afficher pour le moment.',
    langueAudio: { fr: 'audio en français', nl: 'audio en néerlandais', en: 'audio en anglais' },
  },
  nl: {
    lancement: 'Eerste aflevering op maandag 11\u00a0januari 2027',
    lecteur: { question: 'Wie beslist wat in Brussel?', ecouter: 'De trailer beluisteren', pause: 'Pauzeren', reprendre: 'Hervatten', reecouter: 'Opnieuw beluisteren', attente: 'Een ogenblik…', reculer: '10\u00a0seconden terug', duree: '{s}\u00a0seconden', reste: 'Nog {t}', erreur: 'Het geluid laadt niet. Probeer het zo meteen opnieuw, of luister in uw app.', transcription: 'Transcriptie lezen', langue: 'Audio in het Frans' },
    titre: 'Bruxelles Espresso', description: 'Een podcast van 90 seconden om een Brussels onderwerp te begrijpen: het feit, de uitleg, de gevolgen en wat u moet opvolgen.', chapeau: '90 seconden om Brussel te begrijpen. Van maandag tot vrijdag.',
    abonner: 'Abonneren is gratis', quiTitre: 'Wie spreekt er?', qui: 'Ik ben Zoltán Jánosi, oprichter van Brussels Governance Monitor. Elke ochtend leg ik een Brussels onderwerp uit, met bronnen en zonder partij te kiezen. De podcast is in het Frans; de vertaling staat onder elke aflevering.', methodeTitre: 'Hoe het gemaakt wordt', methode: 'De onderwerpen en teksten worden voorbereid met hulp van AI, op basis van vermelde bronnen. Ik lees ze na, ik keur ze goed, en het is mijn stem die u hoort.', question: 'Een vraag over Brussel?', proposer: 'Een onderwerp voorstellen',
    ecouter: 'Pagina van de aflevering', transcription: 'Transcriptie lezen', automatique: 'Automatische vertaling van de oorspronkelijke aflevering.', sources: 'Bronnen', savoirPlus: 'Op BGM', vide: 'De eerste aflevering komt eraan.', panne: 'De afleveringen kunnen momenteel niet worden getoond.',
    langueAudio: { fr: 'audio in het Frans', nl: 'audio in het Nederlands', en: 'audio in het Engels' },
  },
  en: {
    lancement: 'First episode on Monday 11\u00a0January 2027',
    lecteur: { question: 'Who decides what in Brussels?', ecouter: 'Play the trailer', pause: 'Pause', reprendre: 'Resume', reecouter: 'Play again', attente: 'One moment…', reculer: 'Back 10\u00a0seconds', duree: '{s}\u00a0seconds', reste: '{t} left', erreur: 'The audio is not loading. Try again in a moment, or listen in your app.', transcription: 'Read the transcript', langue: 'Audio in French' },
    titre: 'Bruxelles Espresso', description: 'A 90-second podcast to understand one Brussels issue: the fact, the explanation, the consequences and what to watch.', chapeau: '90 seconds to understand Brussels. Monday to Friday.',
    abonner: 'Subscribe, it’s free', quiTitre: 'Who is speaking?', qui: 'I am Zoltán Jánosi, founder of Brussels Governance Monitor. Every morning I explain one Brussels issue, with sources and without taking sides. The podcast is in French; a translation is available under each episode.', methodeTitre: 'How it is made', methode: 'Topics and scripts are prepared with the help of AI, from cited sources. I review them, I approve them, and the voice you hear is mine.', question: 'A question about Brussels?', proposer: 'Suggest a topic',
    ecouter: 'Episode page', transcription: 'Read the transcript', automatique: 'Automatic translation of the original episode.', sources: 'Sources', savoirPlus: 'On BGM', vide: 'The first episode is coming soon.', panne: 'Episodes cannot be displayed right now.',
    langueAudio: { fr: 'audio in French', nl: 'audio in Dutch', en: 'audio in English' },
  },
  de: {
    lancement: 'Erste Folge am Montag, dem 11.\u00a0Januar 2027',
    lecteur: { question: 'Wer entscheidet was in Brüssel?', ecouter: 'Trailer anhören', pause: 'Pausieren', reprendre: 'Fortsetzen', reecouter: 'Noch einmal anhören', attente: 'Einen Moment…', reculer: '10\u00a0Sekunden zurück', duree: '{s}\u00a0Sekunden', reste: 'Noch {t}', erreur: 'Der Ton wird nicht geladen. Versuchen Sie es gleich noch einmal, oder hören Sie in Ihrer App.', transcription: 'Transkript lesen', langue: 'Audio auf Französisch' },
    titre: 'Bruxelles Espresso', description: 'Ein Podcast von 90 Sekunden, um ein Brüsseler Thema zu verstehen: die Tatsache, die Erklärung, die Folgen und was zu beobachten ist.', chapeau: '90 Sekunden, um Brüssel zu verstehen. Von Montag bis Freitag.',
    abonner: 'Abonnieren ist kostenlos', quiTitre: 'Wer spricht?', qui: 'Ich bin Zoltán Jánosi, Gründer von Brussels Governance Monitor. Jeden Morgen erkläre ich ein Brüsseler Thema, mit Quellen und ohne Partei zu ergreifen. Der Podcast ist auf Französisch; die Übersetzung steht unter jeder Folge.', methodeTitre: 'Wie er entsteht', methode: 'Themen und Texte werden mithilfe von KI anhand genannter Quellen vorbereitet. Ich prüfe sie, ich gebe sie frei, und Sie hören meine eigene Stimme.', question: 'Eine Frage zu Brüssel?', proposer: 'Thema vorschlagen',
    ecouter: 'Seite der Folge', transcription: 'Transkript lesen', automatique: 'Automatische Übersetzung der Originalfolge.', sources: 'Quellen', savoirPlus: 'Auf BGM', vide: 'Die erste Folge erscheint in Kürze.', panne: 'Die Folgen können derzeit nicht angezeigt werden.',
    langueAudio: { fr: 'Audio auf Französisch', nl: 'Audio auf Niederländisch', en: 'Audio auf Englisch' },
  },
};

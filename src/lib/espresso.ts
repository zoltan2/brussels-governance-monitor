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

/** Origine des fichiers audio, à garder dans `media-src` (next.config.ts). */
export const ORIGINE_AUDIO = 'https://podcast.governance.brussels';

/** Adresses du podcast chez chaque diffuseur. Vide : le bouton n'est pas affiché. À remplir à mesure que les annuaires acceptent le podcast. */
export const PLATEFORMES: { nom: string; url: string }[] = [
  { nom: 'Apple Podcasts', url: 'https://podcasts.apple.com/be/podcast/bruxelles-espresso/id6848155162' },
  { nom: 'Spotify', url: '' },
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

type Textes = {
  titre: string; description: string; chapeau: string; ecouter: string; transcription: string;
  automatique: string; sources: string; savoirPlus: string; vide: string; panne: string; langueAudio: Record<string, string>;
  abonner: string; quiTitre: string; qui: string; methodeTitre: string; methode: string; question: string; proposer: string;
};
export const TEXTES: Record<Locale, Textes> = {
  fr: {
    titre: 'Bruxelles Espresso', description: 'Un podcast de 90 secondes pour comprendre un sujet bruxellois : le fait, le décryptage, les conséquences, et ce qu’il faut surveiller.', chapeau: '90 secondes pour comprendre Bruxelles. Du lundi au vendredi.',
    abonner: 'S’abonner au podcast', quiTitre: 'Qui parle ?', qui: 'Je suis Zoltán Jánosi, fondateur de Brussels Governance Monitor. Chaque matin, j’explique un sujet bruxellois, avec ses sources et sans prendre parti.', methodeTitre: 'Comment c’est fait', methode: 'Les sujets et les textes sont préparés avec l’aide d’une IA, à partir de sources citées. Je les relis, je les valide, et c’est ma voix que vous entendez.', question: 'Une question sur Bruxelles ?', proposer: 'Proposer un sujet',
    ecouter: 'Page de l’épisode', transcription: 'Lire la transcription', automatique: 'Traduction automatique de l’épisode original.', sources: 'Sources', savoirPlus: 'Sur BGM', vide: 'Le premier épisode arrive bientôt.', panne: 'Les épisodes ne peuvent pas s’afficher pour le moment.',
    langueAudio: { fr: 'audio en français', nl: 'audio en néerlandais', en: 'audio en anglais' },
  },
  nl: {
    titre: 'Bruxelles Espresso', description: 'Een podcast van 90 seconden om een Brussels onderwerp te begrijpen: het feit, de uitleg, de gevolgen en wat u moet opvolgen.', chapeau: '90 seconden om Brussel te begrijpen. Van maandag tot vrijdag.',
    abonner: 'Abonneren op de podcast', quiTitre: 'Wie spreekt er?', qui: 'Ik ben Zoltán Jánosi, oprichter van Brussels Governance Monitor. Elke ochtend leg ik een Brussels onderwerp uit, met bronnen en zonder partij te kiezen. De podcast is in het Frans; de vertaling staat onder elke aflevering.', methodeTitre: 'Hoe het gemaakt wordt', methode: 'De onderwerpen en teksten worden voorbereid met hulp van AI, op basis van vermelde bronnen. Ik lees ze na, ik keur ze goed, en het is mijn stem die u hoort.', question: 'Een vraag over Brussel?', proposer: 'Een onderwerp voorstellen',
    ecouter: 'Pagina van de aflevering', transcription: 'Transcriptie lezen', automatique: 'Automatische vertaling van de oorspronkelijke aflevering.', sources: 'Bronnen', savoirPlus: 'Op BGM', vide: 'De eerste aflevering komt eraan.', panne: 'De afleveringen kunnen momenteel niet worden getoond.',
    langueAudio: { fr: 'audio in het Frans', nl: 'audio in het Nederlands', en: 'audio in het Engels' },
  },
  en: {
    titre: 'Bruxelles Espresso', description: 'A 90-second podcast to understand one Brussels issue: the fact, the explanation, the consequences and what to watch.', chapeau: '90 seconds to understand Brussels. Monday to Friday.',
    abonner: 'Subscribe to the podcast', quiTitre: 'Who is speaking?', qui: 'I am Zoltán Jánosi, founder of Brussels Governance Monitor. Every morning I explain one Brussels issue, with sources and without taking sides. The podcast is in French; a translation is available under each episode.', methodeTitre: 'How it is made', methode: 'Topics and scripts are prepared with the help of AI, from cited sources. I review them, I approve them, and the voice you hear is mine.', question: 'A question about Brussels?', proposer: 'Suggest a topic',
    ecouter: 'Episode page', transcription: 'Read the transcript', automatique: 'Automatic translation of the original episode.', sources: 'Sources', savoirPlus: 'On BGM', vide: 'The first episode is coming soon.', panne: 'Episodes cannot be displayed right now.',
    langueAudio: { fr: 'audio in French', nl: 'audio in Dutch', en: 'audio in English' },
  },
  de: {
    titre: 'Bruxelles Espresso', description: 'Ein Podcast von 90 Sekunden, um ein Brüsseler Thema zu verstehen: die Tatsache, die Erklärung, die Folgen und was zu beobachten ist.', chapeau: '90 Sekunden, um Brüssel zu verstehen. Von Montag bis Freitag.',
    abonner: 'Podcast abonnieren', quiTitre: 'Wer spricht?', qui: 'Ich bin Zoltán Jánosi, Gründer von Brussels Governance Monitor. Jeden Morgen erkläre ich ein Brüsseler Thema, mit Quellen und ohne Partei zu ergreifen. Der Podcast ist auf Französisch; die Übersetzung steht unter jeder Folge.', methodeTitre: 'Wie er entsteht', methode: 'Themen und Texte werden mithilfe von KI anhand genannter Quellen vorbereitet. Ich prüfe sie, ich gebe sie frei, und Sie hören meine eigene Stimme.', question: 'Eine Frage zu Brüssel?', proposer: 'Thema vorschlagen',
    ecouter: 'Seite der Folge', transcription: 'Transkript lesen', automatique: 'Automatische Übersetzung der Originalfolge.', sources: 'Quellen', savoirPlus: 'Auf BGM', vide: 'Die erste Folge erscheint in Kürze.', panne: 'Die Folgen können derzeit nicht angezeigt werden.',
    langueAudio: { fr: 'Audio auf Französisch', nl: 'Audio auf Niederländisch', en: 'Audio auf Englisch' },
  },
};

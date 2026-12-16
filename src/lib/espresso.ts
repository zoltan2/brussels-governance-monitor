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
};
export const TEXTES: Record<Locale, Textes> = {
  fr: {
    titre: 'Bruxelles Espresso', description: 'Un podcast de 90 secondes pour comprendre un sujet bruxellois : le fait, le décryptage, les conséquences, et ce qu’il faut surveiller.', chapeau: '90 secondes pour comprendre Bruxelles.',
    ecouter: 'Page de l’épisode', transcription: 'Lire la transcription', automatique: 'Traduction automatique de l’épisode original.', sources: 'Sources', savoirPlus: 'Sur BGM', vide: 'Le premier épisode arrive bientôt.', panne: 'Les épisodes ne peuvent pas s’afficher pour le moment.',
    langueAudio: { fr: 'audio en français', nl: 'audio en néerlandais', en: 'audio en anglais' },
  },
  nl: {
    titre: 'Bruxelles Espresso', description: 'Een podcast van 90 seconden om een Brussels onderwerp te begrijpen: het feit, de uitleg, de gevolgen en wat u moet opvolgen.', chapeau: '90 seconden om Brussel te begrijpen.',
    ecouter: 'Pagina van de aflevering', transcription: 'Transcriptie lezen', automatique: 'Automatische vertaling van de oorspronkelijke aflevering.', sources: 'Bronnen', savoirPlus: 'Op BGM', vide: 'De eerste aflevering komt eraan.', panne: 'De afleveringen kunnen momenteel niet worden getoond.',
    langueAudio: { fr: 'audio in het Frans', nl: 'audio in het Nederlands', en: 'audio in het Engels' },
  },
  en: {
    titre: 'Bruxelles Espresso', description: 'A 90-second podcast to understand one Brussels issue: the fact, the explanation, the consequences and what to watch.', chapeau: '90 seconds to understand Brussels.',
    ecouter: 'Episode page', transcription: 'Read the transcript', automatique: 'Automatic translation of the original episode.', sources: 'Sources', savoirPlus: 'On BGM', vide: 'The first episode is coming soon.', panne: 'Episodes cannot be displayed right now.',
    langueAudio: { fr: 'audio in French', nl: 'audio in Dutch', en: 'audio in English' },
  },
  de: {
    titre: 'Bruxelles Espresso', description: 'Ein Podcast von 90 Sekunden, um ein Brüsseler Thema zu verstehen: die Tatsache, die Erklärung, die Folgen und was zu beobachten ist.', chapeau: '90 Sekunden, um Brüssel zu verstehen.',
    ecouter: 'Seite der Folge', transcription: 'Transkript lesen', automatique: 'Automatische Übersetzung der Originalfolge.', sources: 'Quellen', savoirPlus: 'Auf BGM', vide: 'Die erste Folge erscheint in Kürze.', panne: 'Die Folgen können derzeit nicht angezeigt werden.',
    langueAudio: { fr: 'Audio auf Französisch', nl: 'Audio auf Niederländisch', en: 'Audio auf Englisch' },
  },
};

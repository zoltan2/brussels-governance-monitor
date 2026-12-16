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

export const FLUX_RSS = `${ORIGINE_AUDIO}/@bxlespresso/feed.xml`;

/** Adresses du podcast chez chaque diffuseur. Vide : le bouton n'est pas affiché. À remplir à mesure que les annuaires acceptent le podcast. */
export const PLATEFORMES: { nom: string; url: string }[] = [
  { nom: 'Apple Podcasts', url: 'https://podcasts.apple.com/be/podcast/bruxelles-espresso/id6848155162' },
  { nom: 'Spotify', url: 'https://open.spotify.com/show/5nXtXzVHS4i5ThtqIpRjbI' },
  { nom: 'Deezer', url: 'https://www.deezer.com/show/1003895042' },
  { nom: 'YouTube', url: '' },
  { nom: 'RSS', url: FLUX_RSS },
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

/** Le jour à Bruxelles, au format AAAA-MM-JJ. */
export function jourABruxelles(maintenant: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(maintenant);
}

/** Vrai jusqu'au jour du lancement compris : après, la date annoncée serait fausse. */
export function lancementAVenir(maintenant: Date): boolean {
  return jourABruxelles(maintenant) <= LANCEMENT;
}

export type EtatPage = 'avant' | 'service' | 'panne';

/**
 * L'état de la page et sa tasse géante : le plus récent épisode écoutable, ou
 * `null` (la bande-annonce prend la place). Les autres vont au comptoir.
 */
export function dresser(episodes: EpisodeEspresso[] | null): {
  etat: EtatPage; vedette: EpisodeEspresso | null; comptoir: EpisodeEspresso[];
} {
  if (episodes === null) return { etat: 'panne', vedette: null, comptoir: [] };
  if (episodes.length === 0) return { etat: 'avant', vedette: null, comptoir: [] };
  const tries = episodes.toSorted((a, b) => b.day.localeCompare(a.day) || b.publishedAt.localeCompare(a.publishedAt));
  const vedette = tries.find((e) => e.audioUrl) ?? null;
  return { etat: 'service', vedette, comptoir: tries.filter((e) => e !== vedette) };
}

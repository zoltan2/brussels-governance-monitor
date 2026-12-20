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

/**
 * Dernière bonne réponse du studio, par adresse. Pas le cache de Next : il
 * ressert une copie périmée au visiteur suivant, quel que soit son âge, et un
 * épisode retiré resterait lisible. Ici, au plus une minute ; au-delà, la copie
 * ne sert que si le studio ne répond pas.
 */
const memoire = new Map<string, { le: number; donnees: unknown }>();
const FRAICHEUR = 60_000;
const PLACES = 300;

async function lire(adresse: string, langue: Locale, garder: (donnees: unknown) => boolean = () => true): Promise<unknown> {
  let cle = '';
  try {
    const url = new URL(adresse, process.env.ESPRESSO_FEED_URL ?? '');
    url.searchParams.set('lang', langue);
    cle = url.href;
    const connu = memoire.get(cle);
    if (connu && Date.now() - connu.le < FRAICHEUR) return connu.donnees;
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`studio HTTP ${res.status}`);
    const donnees: unknown = await res.json();
    memoire.delete(cle);
    if (garder(donnees)) {
      if (memoire.size >= PLACES) memoire.delete(memoire.keys().next().value!);
      memoire.set(cle, { le: Date.now(), donnees });
    }
    return donnees;
  } catch {
    const connu = memoire.get(cle);
    // Studio muet : on garde la copie, sans refaire attendre chaque visiteur.
    if (connu) connu.le = Date.now() - FRAICHEUR / 2;
    return connu?.donnees ?? null;
  }
}

/** Les 60 derniers, textes compris. `null` : studio injoignable. Tableau vide : aucun épisode publié. */
export async function chargerEpisodes(langue: Locale): Promise<EpisodeEspresso[] | null> {
  const donnees = await lire('episodes.json', langue);
  return donnees === null ? null : lireEpisodes(donnees);
}

const entree = z.object({ slug: z.string(), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), title: z.string(), audioLang: z.string(), publishedAt: z.string() });
export type EntreeEspresso = z.infer<typeof entree>;

/** Tous les épisodes, du plus récent au plus ancien, sans leurs textes. `null` : studio injoignable. */
export async function chargerIndex(langue: Locale): Promise<EntreeEspresso[] | null> {
  const liste = z.object({ episodes: z.array(z.unknown()) }).safeParse(await lire('index.json', langue));
  if (!liste.success) return null;
  return liste.data.episodes.flatMap((e) => {
    const r = entree.safeParse(e);
    return r.success ? [r.data] : [];
  });
}

/**
 * Un épisode. `null` : inconnu ou retiré, la page répond 404. `panne` : le studio
 * ne répond pas ; surtout pas 404, Google oublierait une page valable.
 */
export async function chargerEpisode(slug: string): Promise<EpisodeEspresso | null | 'panne'> {
  if (!/^[a-z0-9-]{1,110}$/.test(slug)) return null;
  const donnees = await lire(`episodes/${slug}.json`, 'fr', (d) => Boolean((d as { episode?: unknown } | null)?.episode));
  const r = z.object({ episode: z.unknown() }).safeParse(donnees);
  if (!r.success) return 'panne';
  const e = lireEpisodes({ episodes: [r.data.episode] })[0];
  return e && aSaPage(e) ? e : null;
}

/** Une page par épisode dit en français, et en français seulement : les traductions automatiques, non relues, restent sur /espresso. */
export const aSaPage = (e: { audioLang: string }): boolean => e.audioLang === 'fr';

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

export function dateLongue(jour: string, langue: Locale): string {
  return new Intl.DateTimeFormat(`${langue}-BE`, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${jour}T12:00:00Z`));
}

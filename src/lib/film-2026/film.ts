// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Film « 2026 en une minute » et question « Que faut-il suivre en 2027 ? ».
 * Module pur, partagé par le navigateur, la route de collecte et l'admin.
 */
import { z } from 'zod';
import reglage from '../../../data/film-2026.json';

export const THEMES_FLEUR = [
  'mobilite',
  'logement',
  'budget',
  'emploi',
  'climat',
  'securite',
  'autre',
] as const;
export type ThemeFleur = (typeof THEMES_FLEUR)[number];

export const LANGUES_FILM = ['fr', 'nl', 'en', 'de'] as const;
export type LangueFilm = (typeof LANGUES_FILM)[number];

export function estLangueFilm(v: string): v is LangueFilm {
  return (LANGUES_FILM as readonly string[]).includes(v);
}

const JOUR = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
// Validé au chargement : un réglage mal écrit fait échouer le build, pas la page.
export const REGLAGE_FILM = z
  .object({ actif: z.boolean(), debut: JOUR, fin: JOUR })
  .parse(reglage);

export function jourBruxelles(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(maintenant);
}

/** Vrai du premier au dernier jour inclus, si l'interrupteur est allumé. */
export function filmEnCours(
  maintenant: Date = new Date(),
  r: { actif: boolean; debut: string; fin: string } = REGLAGE_FILM,
): boolean {
  const jour = jourBruxelles(maintenant);
  return r.actif && jour >= r.debut && jour <= r.fin;
}

// Nouveau film, nouveau nom : l'ancien reste un jour en cache chez les visiteurs.
export const cheminVideo = (l: LangueFilm) => `/film/bilan-2026-v2-${l}.mp4`;
export const cheminAffiche = (l: LangueFilm) => `/film/bilan-2026-v2-${l}.webp`;

/** Durée de conservation des adresses laissées avec un mot, annoncée dans /privacy. */
export const CONSERVATION_EMAIL_JOURS = 180;
export const MESSAGE_MAX = 600;

/**
 * Un premier envoi (sans `id`) enregistre le pétale ; les suivants, avec l'`id`
 * rendu par le serveur, changent le pétale ou ajoutent le mot. `site` est un
 * champ piège : rempli, la réponse est ignorée sans le dire.
 */
export const reponseSchema = z.object({
  id: z.uuid().optional(),
  theme: z.enum(THEMES_FLEUR),
  message: z.string().trim().max(MESSAGE_MAX).optional().default(''),
  email: z.union([z.literal(''), z.email().max(200)]).optional().default(''),
  citable: z.boolean().optional().default(false),
  langue: z.enum(LANGUES_FILM),
  page: z.string().max(300).regex(/^\/[^?#]*$/).optional().default('/'),
  site: z.string().max(200).optional().default(''),
});
export type ReponseFleur = z.infer<typeof reponseSchema>;

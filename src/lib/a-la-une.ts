// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

// La mise en avant éditoriale est un réglage, pas du code : le dossier du moment et
// l'alerte du haut de page vivent dans data/a-la-une.json, comme homepage-cta.json.
// Trois endroits lisent ce même choix : le bandeau d'alerte (toutes les pages), la
// carte « À la une » de l'accueil et le mail de bienvenue. Décision du 13/12/2026 :
// alerte toujours visible (aucun bouton pour la masquer), éteinte à la main.

import { z } from 'zod';
import rawData from '../../data/a-la-une.json';
import { getDossierCards, getLocalizedSlug, type DossierCard } from '@/lib/content';
import type { Locale } from '@/i18n/routing';

const texteParLangue = z.object({
  fr: z.string().min(1),
  nl: z.string().min(1),
  en: z.string().min(1),
  de: z.string().min(1),
});

export const aLaUneSchema = z.object({
  dossier: z.string(),
  alerte: z.object({
    active: z.boolean(),
    depuis: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    libelle: texteParLangue,
    message: texteParLangue,
    lien: texteParLangue,
  }),
});

export type ALaUne = z.infer<typeof aLaUneSchema>;

// Validé au chargement du module : un réglage incomplet fait échouer le build,
// jamais la page en production.
const parsed = aLaUneSchema.parse(rawData);

/** Au-delà, le pré-vol rappelle qu'une alerte est toujours en ligne (sans bloquer). */
export const ALERTE_RAPPEL_JOURS = 28;

/**
 * Dossier du moment parmi des cartes déjà filtrées pour une langue (brouillons exclus).
 * Le slug choisi d'abord ; s'il est vide ou introuvable, le dossier le plus récemment
 * mis à jour, en préférant ceux qui existent vraiment dans la langue demandée.
 */
export function choisirDossierDuMoment(
  cards: readonly DossierCard[],
  slug: string,
  locale: Locale,
): DossierCard | null {
  if (slug) {
    const choisi = cards.find((c) => c.slug === slug);
    if (choisi) return choisi;
  }
  const dansLaLangue = cards.filter((c) => c.locale === locale);
  const candidats = dansLaLangue.length > 0 ? dansLaLangue : cards;
  if (candidats.length === 0) return null;
  return [...candidats].sort((a, b) => b.lastModified.localeCompare(a.lastModified))[0];
}

export function getDossierDuMoment(locale: Locale): DossierCard | null {
  return choisirDossierDuMoment(getDossierCards(locale), parsed.dossier, locale);
}

export interface AlerteSpeciale {
  libelle: string;
  message: string;
  lien: string;
  /** Slug du dossier dans la langue de la page, pour le lien. */
  slugLocalise: string;
  /** Slug interne du dossier, pour masquer l'alerte sur la page du dossier lui-même. */
  slug: string;
}

/**
 * Alerte du haut de page pour une langue, ou null si elle est éteinte ou si son
 * dossier n'existe pas (un lien mort ne s'affiche jamais).
 */
export function construireAlerte(
  donnees: ALaUne,
  cards: readonly DossierCard[],
  locale: Locale,
): AlerteSpeciale | null {
  if (!donnees.alerte.active || !donnees.dossier) return null;
  const dossier = cards.find((c) => c.slug === donnees.dossier);
  if (!dossier) return null;
  return {
    libelle: donnees.alerte.libelle[locale],
    message: donnees.alerte.message[locale],
    lien: donnees.alerte.lien[locale],
    slugLocalise: getLocalizedSlug(dossier, locale),
    slug: dossier.slug,
  };
}

export function getAlerteSpeciale(locale: Locale): AlerteSpeciale | null {
  return construireAlerte(parsed, getDossierCards(locale), locale);
}

/** Âge de l'alerte en jours au jour donné (AAAA-MM-JJ), pour le rappel du pré-vol. */
export function ageAlerteJours(depuis: string, aujourdHui: string): number {
  const ms = Date.parse(`${aujourdHui}T00:00:00Z`) - Date.parse(`${depuis}T00:00:00Z`);
  return Math.floor(ms / 86_400_000);
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

// Ce que le mail de bienvenue met en avant, calculé à l'envoi (src/app/api/confirm) :
// - le dossier du moment de data/a-la-une.json, le même que la carte « À la une »
//   de l'accueil (repli : le dossier le plus récemment mis à jour) ;
// - le dernier numéro du magazine, par son adresse permanente /latest/, sans
//   intervention éditoriale. Le magazine existe en fr, nl et en : un abonné
//   germanophone reçoit l'édition anglaise, signalée comme telle dans le mail.

import { getDossierDuMoment } from '@/lib/a-la-une';
import { getLocalizedSlug } from '@/lib/content';
import { localizedPath } from '@/lib/metadata';
import { MAGAZINE_BASE, isMagazineLocale } from '@/lib/magazine/locales';
import type { Locale } from '@/i18n/routing';

export interface DossierBienvenue {
  titre: string;
  description: string;
  url: string;
}

/** Adresse permanente du dernier numéro du magazine pour une langue d'abonné. */
export function lienDernierMagazine(locale: string): string {
  const edition = isMagazineLocale(locale) ? locale : 'en';
  return edition === 'fr' ? `${MAGAZINE_BASE}/latest/` : `${MAGAZINE_BASE}/${edition}/latest/`;
}

export function dossierPourBienvenue(locale: Locale, siteUrl: string): DossierBienvenue | null {
  const dossier = getDossierDuMoment(locale);
  if (!dossier) return null;
  return {
    titre: dossier.title,
    // La description courte prévue pour Google (≤ 155 caractères) ; sinon le chapeau.
    description: dossier.seoDescription ?? dossier.summary,
    url: `${siteUrl}${localizedPath(locale, `/dossiers/${getLocalizedSlug(dossier, locale)}`)}`,
  };
}

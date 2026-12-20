// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Plan des pages d'épisode (/espresso/sitemap.xml), à part : src/app/sitemap.ts est synchrone et compté par site-stats. */
import type { MetadataRoute } from 'next';
import { aSaPage, chargerIndex, espressoActif } from '@/lib/espresso';
import { canonicalUrl } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export default async function plan(): Promise<MetadataRoute.Sitemap> {
  if (!espressoActif()) return [];
  const index = await chargerIndex('fr');
  // Une erreur fait revenir Google ; un plan vide lui dirait que tout a disparu.
  if (!index) throw new Error('Studio injoignable : plan des épisodes indisponible');
  return index.filter(aSaPage).map((e) => ({ url: canonicalUrl('fr', `/espresso/${e.slug}`), lastModified: e.publishedAt }));
}

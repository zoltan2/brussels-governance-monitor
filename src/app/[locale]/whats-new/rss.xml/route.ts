// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Fil RSS des nouveautés, un par langue.
 *
 * Une adresse qui contient un point échappe au proxy next-intl (voir le `matcher`
 * de src/proxy.ts) : le segment traduit n'est donc pas réécrit pour nous. Les
 * adresses publiques (/fr/nouveautes/rss.xml, /nl/nieuw/rss.xml,
 * /de/neuigkeiten/rss.xml) sont réécrites vers cette route dans next.config.ts.
 */

import { routing, type Locale } from '@/i18n/routing';
import { localizedPath } from '@/lib/metadata';
import { CHEMIN_NOUVEAUTES, cheminRss, construireRss, entreesPubliees } from '@/lib/nouveautes';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

// Recalculé chaque heure : une entrée datée du jour apparaît sans redéploiement.
export const revalidate = 3600;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_requete: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) {
    return new Response('Not found', { status: 404 });
  }
  const langue = locale as Locale;
  const xml = construireRss({
    langue,
    entrees: entreesPubliees(),
    adressePage: `${siteUrl}${localizedPath(langue, CHEMIN_NOUVEAUTES)}`,
    adresseFil: `${siteUrl}${cheminRss(langue)}`,
  });
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

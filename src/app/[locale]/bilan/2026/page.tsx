// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { buildMetadata } from '@/lib/metadata';
import { donneesProvisoires, estLangue, getBilan } from '@/lib/bilan-2026';
import { BilanContenu, type Traduire } from '@/components/bilan/bilan-contenu';
import { SearchExclude } from '@/components/search-exclude';
import '@/components/bilan/bilan.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'bilan2026' });
  // Tant qu'une donnée reste provisoire, la page est servie pour la relecture
  // mais hors index (et hors sitemap, voir src/app/sitemap.ts).
  const provisoire = donneesProvisoires(getBilan()).length > 0;
  return buildMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/bilan/2026',
    ogParams: 'type=bilan',
    noindex: provisoire,
  });
}

export default async function Bilan2026Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!estLangue(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'bilan2026' });
  const traduire: Traduire = (cle, valeurs) => t(cle as never, valeurs as never);

  const bilan = getBilan();

  // Pagefind ne lit pas les meta robots : hors de la recherche du site tant
  // qu'un texte « à choisir » subsiste.
  return (
    <SearchExclude when={donneesProvisoires(bilan).length > 0}>
      <span hidden data-masque-bandeau-bilan="" />
      <BilanContenu bilan={bilan} locale={locale} t={traduire} />
    </SearchExclude>
  );
}

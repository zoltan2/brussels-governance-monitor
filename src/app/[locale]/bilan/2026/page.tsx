// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { buildMetadata } from '@/lib/metadata';
import { donneesProvisoires, getBilan } from '@/lib/bilan-2026';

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
    noindex: provisoire,
  });
}

export default async function Bilan2026Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'bilan2026' });

  return (
    <section className="py-12">
      <h1>{t('titre')}</h1>
      <p>{t('c1Titre')}</p>
    </section>
  );
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Données structurées du podcast (schema.org PodcastSeries et PodcastEpisode). */
import type { Locale } from '@/i18n/routing';
import { aSaPage, FLUX_RSS, PLATEFORMES, type EpisodeEspresso } from './espresso';
import type { TEXTES } from './espresso-textes';
import { canonicalUrl } from './metadata';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

/** La page de l'épisode, la même dans toutes les langues ; sinon sa place sur la page du podcast. */
const adresseEpisode = (page: string, e: EpisodeEspresso) => (aSaPage(e) ? canonicalUrl('fr', `/espresso/${e.slug}`) : `${page}#${e.slug}`);

export function donneesStructurees(langue: Locale, t: (typeof TEXTES)[Locale], episodes: EpisodeEspresso[]) {
  const page = canonicalUrl(langue, '/espresso');
  const serie = `${siteUrl}/#bruxelles-espresso`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'PodcastSeries',
        '@id': serie,
        name: t.titre,
        description: t.description,
        url: page,
        webFeed: FLUX_RSS,
        inLanguage: 'fr',
        author: { '@type': 'Person', name: 'Zoltán Jánosi' },
        publisher: { '@id': `${siteUrl}/#organization` },
        sameAs: PLATEFORMES.filter((p) => p.url && p.url !== FLUX_RSS).map((p) => p.url),
      },
      ...episodes.map((e) => ({
        '@type': 'PodcastEpisode',
        '@id': adresseEpisode(page, e),
        url: adresseEpisode(page, e),
        name: e.title,
        ...(e.description ? { description: e.description } : {}),
        datePublished: e.publishedAt,
        inLanguage: e.audioLang,
        partOfSeries: { '@id': serie },
        ...(e.audioUrl
          ? { associatedMedia: { '@type': 'AudioObject', contentUrl: e.audioUrl, duration: `PT${Math.round(e.seconds)}S`, inLanguage: e.audioLang } }
          : {}),
      })),
    ],
  };
}

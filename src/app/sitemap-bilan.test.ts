// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bilan 2026 (/bilan/2026) : présent au sitemap dans ses quatre chemins
 * localisés une fois publié, absent tant qu'une donnée reste provisoire (la
 * page est alors servie en noindex pour la relecture).
 *
 * Sur le modèle de `sitemap-draft.test.ts` : contenu Velite mocké, pour que le
 * test tourne aussi en CI (où `.velite/` manque et `sitemap.test.ts` est sauté).
 * `getPathname` rejoue `routing.pathnames`, la table réelle de next-intl.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { routing } from '@/i18n/routing';

const etat = vi.hoisted(() => ({ provisoires: [] as string[] }));

vi.mock('@/lib/bilan-2026', async (importOriginal) => {
  const vrai = await importOriginal<typeof import('@/lib/bilan-2026')>();
  return { ...vrai, donneesProvisoires: () => etat.provisoires };
});

vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ locale, href }: { locale: string; href: unknown }) => {
    const table = routing.pathnames as Record<string, string | Record<string, string>>;
    if (typeof href === 'string') {
      const entry = table[href];
      const local = typeof entry === 'string' ? entry : (entry?.[locale] ?? href);
      return local === '/' ? `/${locale}` : `/${locale}${local}`;
    }
    if (href && typeof href === 'object' && 'pathname' in href) {
      let pathname = (href as { pathname: string }).pathname;
      for (const [k, v] of Object.entries((href as { params?: Record<string, string> }).params ?? {})) {
        pathname = pathname.replace(`[${k}]`, v);
      }
      return `/${locale}${pathname}`;
    }
    throw new Error(`Href inattendu : ${JSON.stringify(href)}`);
  },
}));

vi.mock('@/lib/content', () => ({
  getVerification: () => null,
  getVerificationSlugs: () => [],
  getVerificationLocales: () => [],
  getAllDomainSlugs: () => [],
  getAllSectorSlugs: () => [],
  getAllComparisonSlugs: () => [],
  getAllCommuneSlugs: () => [],
  getAllDossierSlugs: () => [],
  getAllArchiveSlugs: () => [],
  getAllDigestWeeks: () => [],
  getAllDigestLangs: () => [],
  getDigestEntry: () => null,
  isIndexableDigestEdition: () => false,
  getDomainCard: () => null,
  getSectorCard: () => null,
  getComparisonCard: () => null,
  getCommuneCard: () => null,
  getDossierCard: () => null,
  getLocalizedSlug: (card: { slug: string }) => card.slug,
  getArchivePage: () => null,
}));

const CHEMINS = ['/fr/bilan/2026', '/nl/jaaroverzicht/2026', '/en/year-in-review/2026', '/de/jahresrueckblick/2026'];

async function urls(): Promise<string[]> {
  const { default: sitemap } = await import('./sitemap');
  return sitemap().map((e) => new URL(e.url).pathname);
}

describe('sitemap() : bilan 2026', () => {
  beforeEach(() => {
    etat.provisoires = [];
  });

  it('publié (aucune donnée provisoire) : les quatre chemins localisés y sont', async () => {
    const liste = await urls();
    for (const c of CHEMINS) expect(liste, c).toContain(c);
  });

  it('une donnée provisoire subsiste : aucun des quatre chemins', async () => {
    etat.provisoires = ['fait-2'];
    const liste = await urls();
    for (const c of CHEMINS) expect(liste, c).not.toContain(c);
  });
});

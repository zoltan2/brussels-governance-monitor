// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getPathname } from '@/i18n/navigation';
import {
  getVerification,
  getVerificationSlugs,
  getVerificationLocales,
  getAllDomainSlugs,
  getAllSectorSlugs,
  getAllComparisonSlugs,
  getAllCommuneSlugs,
  getAllDossierSlugs,
  getAllArchiveSlugs,
  getAllDigestWeeks,
  getAllDigestLangs,
  getDigestEntry,
  isIndexableDigestEdition,
  getDomainCard,
  getSectorCard,
  getComparisonCard,
  getCommuneCard,
  getDossierCard,
  getLocalizedSlug,
  getArchivePage,
} from '@/lib/content';
import type { Locale } from '@/i18n/routing';
import { getRadarLastModifiedDate } from '@/lib/radar';
import { getLatestChangelogDate } from '@/lib/changelog';
import { entreesPubliees } from '@/lib/nouveautes';
import { espressoActif } from '@/lib/espresso';
import { SITE_LAUNCH_DATE, getExplainerLastModified } from '@/lib/explainer-dates';
import { BILAN_2026_PUBLICATION, donneesProvisoires, getBilan } from '@/lib/bilan-2026';

/**
 * Relu au plus toutes les heures sur le serveur. Figé au build, il ignorait
 * `ESPRESSO_FEED_URL`, qui n'existe qu'à l'exécution : la page du podcast,
 * allumée, n'y entrait jamais (constaté le 17/12/2026).
 */
export const revalidate = 3600;

type Href = Parameters<typeof getPathname>[0]['href'];

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';
const locales = routing.locales;

function localizedUrl(locale: Locale, href: Href): string {
  const pathname = getPathname({ locale, href });
  return `${siteUrl}${pathname}`;
}

/**
 * Build hreflang alternates for a given href across all locales.
 * Includes x-default pointing to the French version (primary audience).
 */
function buildAlternates(href: Href): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = localizedUrl(locale, href);
  }
  // x-default → French version (primary Brussels audience)
  languages['x-default'] = localizedUrl('fr' as Locale, href);
  return languages;
}

/**
 * Create one sitemap entry per locale for a given href, each with
 * hreflang alternates pointing to all other language versions.
 */
/**
 * Site launch date — used as fallback for pages without a known
 * lastModified. Avoids signalling "modified today" on every build,
 * which wastes Google's crawl budget. Single source of truth shared with
 * src/lib/explainer-dates.ts (its own fallback for explainer pages).
 */
const SITE_LAUNCH = new Date(SITE_LAUNCH_DATE);

/**
 * Helper: get real lastModified date from a content card.
 * Falls back to site launch date (not build time) to avoid
 * polluting the sitemap lastmod signal.
 */
function contentDate(dateStr?: string): Date {
  return dateStr ? new Date(dateStr) : SITE_LAUNCH;
}

function addLocalizedEntries(
  entries: MetadataRoute.Sitemap,
  href: Href,
  options: { changeFrequency: 'daily' | 'weekly' | 'monthly'; priority: number },
  lastModified?: Date
) {
  const alternates = buildAlternates(href);
  const date = lastModified ?? new Date();
  for (const locale of locales) {
    entries.push({
      url: localizedUrl(locale, href),
      lastModified: date,
      changeFrequency: options.changeFrequency,
      priority: options.priority,
      alternates: { languages: alternates },
    });
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  // Real "last substantive update" signal for the homepage: the most recent
  // lastModified across all content, not a fake "now" (wastes crawl budget)
  // nor a permanently frozen launch date (homepage content actually changes).
  let latestContentUpdate = SITE_LAUNCH;
  function trackDate(date: Date) {
    if (date > latestContentUpdate) latestContentUpdate = date;
  }

  // ── Domains ───────────────────────────────────────────────────
  for (const slug of getAllDomainSlugs()) {
    const result = getDomainCard(slug, 'fr' as Locale);
    if (result?.card.draft) continue; // brouillon : hors sitemap, reste servi à son URL
    const lastModified = contentDate(result?.card.lastModified);
    trackDate(lastModified);
    addLocalizedEntries(
      entries,
      { pathname: '/domains/[slug]', params: { slug } },
      { changeFrequency: 'weekly', priority: 0.8 },
      lastModified
    );
  }

  // ── Sectors ───────────────────────────────────────────────────
  for (const slug of getAllSectorSlugs()) {
    const result = getSectorCard(slug, 'fr' as Locale);
    if (result?.card.draft) continue; // brouillon : hors sitemap, reste servi à son URL
    const lastModified = contentDate(result?.card.lastModified);
    trackDate(lastModified);
    addLocalizedEntries(
      entries,
      { pathname: '/sectors/[slug]', params: { slug } },
      { changeFrequency: 'weekly', priority: 0.7 },
      lastModified
    );
  }

  // ── Comparisons ───────────────────────────────────────────────
  for (const slug of getAllComparisonSlugs()) {
    const result = getComparisonCard(slug, 'fr' as Locale);
    if (result?.card.draft) continue; // brouillon : hors sitemap, reste servi à son URL
    const lastModified = contentDate(result?.card.lastModified);
    trackDate(lastModified);
    addLocalizedEntries(
      entries,
      { pathname: '/comparisons/[slug]', params: { slug } },
      { changeFrequency: 'weekly', priority: 0.7 },
      lastModified
    );
  }

  // ── Vérifications ─────────────────────────────────────────────
  // Collection PARTIELLEMENT traduite : deux fiches sur quatre n'existent qu'en
  // français et en néerlandais. `addLocalizedEntries` déclarerait les quatre
  // langues et leurs alternates, donc des URL qui répondent 404. On construit
  // donc les entrées locale par locale, avec les alternates réellement publiés.
  for (const locale of locales) {
    for (const slug of getVerificationSlugs(locale)) {
      const verification = getVerification(slug, locale);
      if (!verification) continue;
      const lastModified = contentDate(verification.lastModified);
      trackDate(lastModified);
      const publiees = getVerificationLocales(slug);
      const href = { pathname: '/verifications/[slug]', params: { slug } } as Href;
      entries.push({
        url: localizedUrl(locale, href),
        lastModified: lastModified ?? new Date(),
        changeFrequency: 'monthly',
        priority: 0.4,
        alternates: {
          languages: Object.fromEntries(
            publiees.map((l: Locale) => [l, localizedUrl(l, href)]),
          ),
        },
      });
    }
  }

  // ── Communes ──────────────────────────────────────────────────
  for (const slug of getAllCommuneSlugs()) {
    const result = getCommuneCard(slug, 'fr' as Locale);
    if (result?.card.draft) continue; // brouillon : hors sitemap, reste servi à son URL
    const lastModified = contentDate(result?.card.lastModified);
    trackDate(lastModified);
    addLocalizedEntries(
      entries,
      { pathname: '/communes/[slug]', params: { slug } },
      { changeFrequency: 'weekly', priority: 0.7 },
      lastModified
    );
  }

  // ── Dossiers ──────────────────────────────────────────────────
  // NOTE: Routes /dossiers/[slug]/scrolly (vue immersive, allowlist CPAS) sont
  // intentionnellement exclues du sitemap. Elles portent un canonical → page
  // structurée et un meta robots noindex (spec D §7.1).
  // Spec slugs localisés (2026-05-03) §3.6 : émet une entrée par locale avec
  // le slug localisé natif (ou fallback canonique), avec alternates languages
  // qui pointent vers les slugs localisés de chaque langue.
  for (const canonicalSlug of getAllDossierSlugs()) {
    const result = getDossierCard(canonicalSlug, 'fr' as Locale);
    if (!result) continue;
    const { card } = result;
    if (card.draft) continue; // brouillon : hors sitemap, reste servi à son URL
    const lastModified = contentDate(card.lastModified);
    trackDate(lastModified);

    // Construit la map localized slugs : chaque locale → URL absolue
    const alternates: Record<string, string> = {};
    for (const l of locales) {
      const slugForLocale = getLocalizedSlug(card, l);
      alternates[l] = `${siteUrl}/${l}/dossiers/${slugForLocale}`;
    }
    alternates['x-default'] = alternates['fr'];

    // Émet 1 entrée par locale avec son slug localisé
    for (const locale of locales) {
      const slugForLocale = getLocalizedSlug(card, locale);
      entries.push({
        url: `${siteUrl}/${locale}/dossiers/${slugForLocale}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: { languages: alternates },
      });
    }
  }

  // ── Archives ────────────────────────────────────────────────
  for (const slug of getAllArchiveSlugs()) {
    const result = getArchivePage(slug, 'fr' as Locale);
    const lastModified = contentDate(result?.page.lastModified);
    trackDate(lastModified);
    addLocalizedEntries(
      entries,
      { pathname: '/archives/[slug]', params: { slug } },
      { changeFrequency: 'monthly', priority: 0.5 },
      lastModified
    );
  }

  // ── Digest pages (outside locale routing) ─────────────────────
  // These don't use the i18n routing system, so no hreflang alternates here
  // (the pages declare their own). Fallback editions and editions outside the
  // four site languages are noindex: listing them would ask Google to crawl
  // pages it must drop.
  const digestWeeks = getAllDigestWeeks();
  const digestLangs = getAllDigestLangs();
  for (const week of digestWeeks) {
    const [year, w] = week.split('-');
    for (const lang of digestLangs) {
      const result = getDigestEntry(week, lang);
      if (!result || !isIndexableDigestEdition(result)) continue;
      const digestDate = result.entry.generated_at
        ? new Date(result.entry.generated_at)
        : SITE_LAUNCH;
      trackDate(digestDate);
      entries.push({
        url: `${siteUrl}/digest/${lang}/${year}/${w}`,
        lastModified: digestDate,
        changeFrequency: 'weekly',
        priority: 0.5,
      });
    }
  }

  // ── Static pages ──────────────────────────────────────────────
  // Homepage uses latestContentUpdate (computed above from real content
  // dates): it surfaces fresh veille/digest content, so a frozen launch
  // date would understate its actual freshness. /radar and /changelog
  // read their own real "last moved" date below: both change on every
  // veille/changelog entry, a frozen SITE_LAUNCH would tell Google they
  // were abandoned. /explainers/* read src/lib/explainer-dates.ts (not
  // Velite content, so no card.lastModified to fall back on). Everything
  // else here is genuinely static (legal, methodology...), so it keeps
  // SITE_LAUNCH.
  const staticPaths: { href: Href; priority?: number; changeFrequency?: 'daily' | 'weekly' }[] = [
    { href: '/', priority: 1.0, changeFrequency: 'daily' },
    { href: '/domains' },
    { href: '/sectors' },
    { href: '/comparisons' },
    { href: '/communes' },
    { href: '/dossiers' },
    { href: '/dashboard' },
    { href: '/understand' },
    { href: '/timeline' },
    { href: '/glossary' },
    { href: '/faq' },
    { href: '/explainers/brussels-overview' },
    { href: '/explainers/levels-of-power' },
    { href: '/explainers/government-formation' },
    { href: '/explainers/brussels-paradox' },
    { href: '/explainers/parliament-powers' },
    { href: '/explainers/brussels-cosmopolitan' },
    { href: '/explainers/brussels-region' },
    { href: '/explainers/cocom' },
    { href: '/explainers/cocof' },
    { href: '/explainers/vgc' },
    { href: '/explainers/communities-in-brussels' },
    { href: '/explainers/federal-and-brussels' },
    { href: '/explainers/who-decides-what' },
    { href: '/explainers/vice-gouverneur' },
    { href: '/data' },
    { href: '/editorial' },
    { href: '/methodology' },
    { href: '/how-to-read' },
    { href: '/changelog' },
    { href: '/whats-new' },
    { href: '/privacy' },
    { href: '/legal' },
    { href: '/terms' },
    { href: '/transparency' },
    { href: '/accessibility' },
    { href: '/about' },
    { href: '/radar' },
    { href: '/press' },
    { href: '/support' },
    // Ces trois routes repondent 200, portent un canonique auto-referent et ne
    // sont pas en noindex : elles etaient simplement absentes du plan de site,
    // donc decouvertes plus lentement. `/quiz` et `/signal` etaient deja
    // declarees dans routing.ts ; `/subscribe` y a ete ajoutee le 21/09 en meme
    // temps que la correction de son canonique (audit 21/09).
    { href: '/quiz' },
    { href: '/signal' },
    { href: '/subscribe' },
    // Absente tant que le podcast n'est pas branché (la page répond alors 404).
    ...(espressoActif() ? [{ href: '/espresso' as const }] : []),
  ];

  const EXPLAINERS_PREFIX = '/explainers/';

  /**
   * Real lastModified for a static route: the homepage surfaces content
   * freshness, /radar and /changelog track their own JSON source, each
   * explainer route tracks its seeded rewrite date, and every other static
   * page (legal, methodology, press...) is genuinely frozen since launch.
   */
  function staticLastModified(href: Href): Date {
    if (href === '/') return latestContentUpdate;
    if (href === '/radar') return getRadarLastModifiedDate();
    if (href === '/changelog') return getLatestChangelogDate();
    if (href === '/whats-new') {
      const derniere = entreesPubliees()[0]?.date;
      return derniere ? new Date(`${derniere}T08:00:00Z`) : SITE_LAUNCH;
    }
    if (typeof href === 'string' && href.startsWith(EXPLAINERS_PREFIX)) {
      const slug = href.slice(EXPLAINERS_PREFIX.length);
      return getExplainerLastModified(slug);
    }
    return SITE_LAUNCH;
  }

  for (const { href, priority, changeFrequency } of staticPaths) {
    addLocalizedEntries(entries, href, {
      changeFrequency: changeFrequency ?? 'weekly',
      priority: priority ?? 0.7,
    }, staticLastModified(href));
  }

  // ── Bilan 2026 ────────────────────────────────────────────────
  // Hors sitemap tant qu'une donnée reste provisoire : la page est alors servie
  // en noindex, pour la relecture (même règle que les brouillons).
  if (donneesProvisoires(getBilan()).length === 0) {
    addLocalizedEntries(
      entries,
      '/bilan/2026',
      { changeFrequency: 'monthly', priority: 0.6 },
      new Date(BILAN_2026_PUBLICATION),
    );
  }

  return entries;
}
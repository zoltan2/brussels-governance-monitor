// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { headers } from 'next/headers';
import type { MetadataRoute } from 'next';
import { espressoActif } from '@/lib/espresso';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

  // The staging subdomain runs the exact same self-hosted image as production
  // (same SELF_HOST=1 build) — checking SELF_HOST here can't tell them apart.
  // Only the staging *hostname* must never be indexed: same content as the
  // canonical domain would create duplicate-content competition.
  const host = (await headers()).get('host') ?? '';
  if (host.startsWith('staging.')) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    };
  }

  // A crawler named in its own group ignores the '*' group entirely, so every
  // group repeats the shared exclusions.
  // Les pages d'administration et de relecture sont deja en noindex et
  // redirigent vers la connexion sans session (#513). La ligne ci-dessous est
  // une ceinture en plus de la bretelle : elle evite qu'un robot depense son
  // budget de passage sur des redirections, sous n'importe quelle langue.
  // `/refonte` et `/refonte/preview` etaient ecrits SANS prefixe de langue, alors
  // que ces routes vivent sous [locale] : la regle ne couvrait pas /fr/refonte,
  // qui repond bien 200. `/*/refonte` couvre la page et ses apercus (audit 21/09).
  // `/*/og?*date=` : la route d'image sociale etait fermee en entier (`/*/og`,
  // 21/09). Google ne pouvait donc plus lire l'`og:image` des pages, et la Search
  // Console comptait une URL bloquee par page et par mise a jour. L'URL d'une
  // fiche est maintenant stable (src/lib/og-card.ts) et la route est ouverte ;
  // seules les anciennes URL, qui portaient la date et les chiffres, restent
  // fermees (07/10).
  // `/social/queue/` : images des cartes sociales, retirees du site le
  // 04/11/2026 (desormais sur zoltan2.github.io/bgm-social). La regle reste
  // pour les anciennes adresses deja connues des robots, qui rendent 404.
  const privatePaths = [
    '/api/',
    '/*/refonte',
    '/*/og?*date=',
    '/social/queue/',
    '/*/admin',
    '/*/review',
    '/*/login',
    // Tunnel d'abonnement : pages transactionnelles sans valeur de recherche, qui
    // portent en plus un jeton d'abonne en chaine de requete.
    '/*/subscribe/confirm',
    '/*/subscribe/confirmed',
    '/*/subscribe/preferences',
    '/*/subscribe/unsubscribed',
  ];

  // L'API publique est le format machine du site (cartes et metriques). Elle
  // tombait sous le `Disallow: /api/`. Une regle plus specifique l'emporte sur
  // une regle plus generale, quel que soit leur ordre.
  const publicApi = ['/api/v1/'];

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', ...publicApi],
        disallow: privatePaths,
      },
      // Search and agent crawlers fetch pages to cite them with a link: they bring
      // readers (ChatGPT, Perplexity, Claude, Gemini). Kept open on purpose.
      {
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'Claude-SearchBot',
          'Claude-User',
          'PerplexityBot',
          'Perplexity-User',
          'GoogleOther',
        ],
        allow: ['/', ...publicApi],
        disallow: privatePaths,
      },
      // Training crawlers feed model weights and send no reader back. Cloudflare
      // blocks them with a 403 (AI bot policies, "Training" preset, decision of
      // 19/09/2026); this group says the same thing instead of contradicting it.
      {
        userAgent: [
          'GPTBot',
          'ClaudeBot',
          'anthropic-ai',
          'CCBot',
          'Amazonbot',
          'Bytespider',
          'Applebot-Extended',
        ],
        disallow: '/',
      },
    ],
    // Les épisodes du podcast ont leur plan : le leur est lu dans le studio à chaque passage.
    sitemap: [`${siteUrl}/sitemap.xml`, ...(espressoActif() ? [`${siteUrl}/espresso/sitemap.xml`] : [])],
  };
}

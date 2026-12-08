// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/require-admin';
import { TileSkeleton } from '@/components/admin/tile';
import { TrafficTile, TITRE_TRAFIC } from '@/components/admin/traffic-tile';
import { InfraTile } from '@/components/admin/infra-tile';
import { SubscribersTile } from '@/components/admin/subscribers-tile';
import { ThemesMuetsTile } from '@/components/admin/themes-muets-tile';
import { DigestTile } from '@/components/admin/digest-tile';
import { ARelireTile } from '@/components/admin/a-relire-tile';
import { ContentTile } from '@/components/admin/content-tile';
import { ChatTile } from '@/components/admin/chat-tile';
import { RefonteTile } from '@/components/admin/refonte-tile';
import { GamesTile } from '@/components/admin/games-tile';
import { QuizTile } from '@/components/admin/quiz-tile';
import { SeoReportTile } from '@/components/admin/seo-report-tile';
import { TachesTile } from '@/components/admin/taches-tile';
import { TITRE_TACHES } from '@/components/admin/taches-vue';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Admin — Vue d'ensemble",
    robots: { index: false, follow: false },
  };
}

/**
 * Un <Suspense> par tuile, et non un seul autour de la grille : c'est ce
 * qui garantit qu'une source lente (Umami, Resend) ne retarde pas
 * l'affichage des autres.
 */
export default async function AdminHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireAdmin(locale);

  return (
    <div className="mx-auto max-w-6xl px-4">
      <h1 className="mb-8 text-3xl font-bold text-neutral-900">Vue d&apos;ensemble</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* En première rangée : c'est la tuile qui répond « dois-je agir
         * cette semaine, et sur quoi ? », pas une tuile parmi onze. */}
        <Suspense fallback={<TileSkeleton title="Audience et santé du site" />}>
          <SeoReportTile />
        </Suspense>
        <Suspense fallback={<TileSkeleton title={TITRE_TRAFIC} />}>
          <TrafficTile />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Santé infra" />}>
          <InfraTile />
        </Suspense>
        <Suspense fallback={<TileSkeleton title={TITRE_TACHES} />}>
          <TachesTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Abonnés" />}>
          <SubscribersTile />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Thèmes en silence" />}>
          <ThemesMuetsTile />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Digest en cours" />}>
          <DigestTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="À relire" />}>
          <ARelireTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Contenu à publier" />}>
          <ContentTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Chat" />}>
          <ChatTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Refonte" />}>
          <RefonteTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Quiz" />}>
          <QuizTile locale={locale} />
        </Suspense>
        <Suspense fallback={<TileSkeleton title="Jeux" />}>
          <GamesTile />
        </Suspense>
      </div>
    </div>
  );
}

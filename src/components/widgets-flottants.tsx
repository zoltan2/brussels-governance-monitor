// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

// Bulle du chat et panneau de jeux, montés sur toutes les pages. L'exception du
// sondage lecteurs (src/lib/pages-sans-widgets.ts) a disparu avec la page, après
// la clôture du 06/12/2026.

import { ChatWidget } from '@/components/chat-widget';
import { GamesPanel } from '@/components/games-panel';

export function WidgetsFlottants({ locale }: { locale: string }) {
  return (
    <>
      <ChatWidget />
      <GamesPanel locale={locale} />
    </>
  );
}

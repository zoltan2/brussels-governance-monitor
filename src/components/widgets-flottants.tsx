// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

// Panneau de jeux et film du bilan 2026, montés sur toutes les pages. La bulle
// du chat est retirée depuis le 22/12/2026 (décision de Zoltán : jamais utilisée,
// à revoir en janvier 2027), sauf pour qui a payé un accès de 90 jours encore
// valable, ou revient du paiement.

import { useEffect, useState } from 'react';
import { ChatWidget, aUnAccesPaye } from '@/components/chat-widget';
import { Film2026 } from '@/components/film-2026/film-2026';
import { GamesPanel } from '@/components/games-panel';

export function WidgetsFlottants({ locale }: { locale: string }) {
  const [chat, setChat] = useState(false);
  useEffect(() => {
    // Lu une seule fois : le chat retire lui-même `?chat_unlocked` de l'adresse.
    const id = window.setTimeout(() => setChat(aUnAccesPaye()), 0);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <>
      {chat && <ChatWidget />}
      <Film2026 auDessusDuChat={chat} />
      <GamesPanel locale={locale} />
    </>
  );
}

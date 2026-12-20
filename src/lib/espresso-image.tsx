// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Image de partage : la tasse et le titre du podcast, ou de l'épisode (route /[locale]/og?type=espresso, avec `slug` pour un épisode). */
import { Tasse } from '@/components/espresso/tasse';
import type { Locale } from '@/i18n/routing';
import { TEXTES } from './espresso-textes';

export function imageEspresso(langue: Locale, episode?: string) {
  const t = TEXTES[langue];
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 64, padding: '0 72px', backgroundColor: '#0d2234', color: '#fff', fontFamily: 'Inter' }}>
      <Tasse f={0.62} taille={430} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', fontSize: !episode ? 92 : episode.length > 70 ? 46 : 58, fontWeight: 700, lineHeight: episode ? 1.12 : 1.02, letterSpacing: '-0.035em' }}>{episode ?? t.titre}</div>
        <div style={{ display: 'flex', marginTop: 28, fontSize: 34, fontWeight: 600, lineHeight: 1.35, color: '#c5d9eb' }}>{episode ? t.titre : t.chapeau}</div>
        <div style={{ display: 'flex', marginTop: 40, fontSize: 26, fontWeight: 600, color: '#f2a93b' }}>governance.brussels</div>
      </div>
    </div>
  );
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Les boutons d'abonnement, sur la page du podcast et sur celle de chaque épisode. */
import type { Locale } from '@/i18n/routing';
import { TrackedAnchor } from '@/components/tracked-link';
import { PLATEFORMES } from '@/lib/espresso';
import { TEXTES } from '@/lib/espresso-textes';
import s from './espresso.module.css';

export function Abonnement({ langue }: { langue: Locale }) {
  const t = TEXTES[langue];
  return (
    <div className={s.abonnement}>
      <h2 className={s.abonnementTitre}>{t.abonner}</h2>
      <ul className={s.plateformes}>
        {PLATEFORMES.filter((p) => p.url).map((p) => (
          <li key={p.nom}>
            <TrackedAnchor
              href={p.url}
              rel="noopener"
              event="espresso-abonnement"
              eventData={{ plateforme: p.nom }}
              className={p.nom === 'RSS' ? s.rss : s.plateforme}
            >
              {p.nom}
            </TrackedAnchor>
          </li>
        ))}
      </ul>
    </div>
  );
}

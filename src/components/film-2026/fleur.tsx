// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { cn } from '@/lib/utils';
import type { ThemeFleur } from '@/lib/film-2026/film';
import styles from './film-2026.module.css';

/** Six pétales, dans l'ordre et les couleurs de la fleur du logo. */
export const PETALES: { theme: Exclude<ThemeFleur, 'autre'>; couleur: string; encre: string }[] = [
  { theme: 'mobilite', couleur: '#f97316', encre: '#0b1022' },
  { theme: 'logement', couleur: '#fde047', encre: '#0b1022' },
  { theme: 'budget', couleur: '#a3e635', encre: '#0b1022' },
  { theme: 'emploi', couleur: '#2dd4bf', encre: '#0b1022' },
  { theme: 'climat', couleur: '#38bdf8', encre: '#0b1022' },
  { theme: 'securite', couleur: '#1d4ed8', encre: '#ffffff' },
];

/** La petite fleur décorative. Un thème choisi garde son pétale allumé. */
export function Fleur({ theme, className }: { theme?: ThemeFleur; className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={cn(styles.fleur, className)}>
      {PETALES.map((p, i) => (
        <g key={p.theme} transform={`rotate(${i * 60})`}>
          <circle
            className={styles.petale}
            r="17"
            fill={p.couleur}
            opacity={!theme || theme === 'autre' || theme === p.theme ? 0.95 : 0.35}
          />
        </g>
      ))}
      <circle r="11" fill={theme === 'autre' ? '#fde047' : '#ffffff'} />
    </svg>
  );
}

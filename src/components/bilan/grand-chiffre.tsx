// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/** Nombre de caractères, « % » et « M » comptés une fois et demie : ils sont bien plus larges qu'un chiffre. */
export function largeurEnCaracteres(valeur: string): number {
  return Array.from(valeur).reduce((n, c) => n + (c === '%' || c === 'M' ? 1.5 : 1), 0);
}

/**
 * Un seul nombre, jamais coupé (`white-space: nowrap`, voir bilan.css). Le
 * nombre de caractères est passé au CSS (`--bilan-car`) pour que la taille ne
 * dépasse jamais la largeur de la tuile, quelle que soit la langue.
 */
export function GrandChiffre({
  valeur,
  taille,
  className,
}: {
  valeur: string;
  taille: 'xxl' | 'xl';
  className?: string;
}) {
  const style = { '--bilan-car': String(largeurEnCaracteres(valeur)) } as CSSProperties;
  return (
    <p className={cn('bilan-chiffre', taille === 'xxl' ? 'bilan-xxl' : 'bilan-xl', className)} style={style}>
      {valeur}
    </p>
  );
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { ReactNode } from 'react';
import type { Source } from '@/lib/bilan-2026';
import { cn } from '@/lib/utils';

export type VarianteTuile = 'nuit' | 'ambre' | 'clair';

// Classes écrites en entier : Tailwind ne génère jamais une classe construite.
const FOND: Record<VarianteTuile, string> = {
  nuit: 'bg-bilan-tuile border-bilan-trait text-bilan-texte',
  ambre: 'bg-bilan-ambre border-transparent text-bilan-sur-ambre',
  clair: 'bg-bilan-clair border-transparent text-bilan-sur-clair',
};
const SECONDAIRE: Record<VarianteTuile, string> = {
  nuit: 'text-bilan-attenue border-bilan-trait',
  ambre: 'text-bilan-sur-ambre border-bilan-sur-ambre/30',
  clair: 'text-bilan-sur-clair border-bilan-sur-clair/30',
};
const LIEN: Record<VarianteTuile, string> = {
  nuit: 'text-bilan-accent',
  ambre: 'text-bilan-sur-ambre',
  clair: 'text-bilan-sur-clair',
};

export interface LibellesTuile {
  /** « Source » */
  source: string;
  /** Niveau de confiance déjà traduit (« officiel »). */
  confiance?: string;
  /** Texte du lien interne par défaut (« Voir la page »). */
  lien: string;
}

/**
 * Tuile du bento : étiquette, contenu, puis le pied (lien interne, ligne de
 * source). La ligne de source est toujours visible quand une source est donnée.
 */
export function Tuile({
  variante,
  etiquette,
  source,
  sourceTexte,
  lien,
  lienTexte,
  lienPrecision,
  libelles,
  className,
  children,
}: {
  variante: VarianteTuile;
  etiquette?: string;
  source?: Source;
  /** Ligne de source libre (note de méthode, source sans URL). */
  sourceTexte?: string;
  /** Chemin interne déjà localisé (`/nl/gemeenten`). */
  lien?: string;
  lienTexte?: string;
  /** Complément lu par les lecteurs d'écran, pour un lien explicite hors contexte. Par défaut : l'étiquette. */
  lienPrecision?: string;
  libelles?: LibellesTuile;
  className?: string;
  children?: ReactNode;
}) {
  const precision = lienPrecision ?? etiquette;
  const pied = Boolean(lien || source || sourceTexte);
  return (
    <div className={cn('bilan-tuile', FOND[variante], className)}>
      {etiquette ? <p className="bilan-etiquette">{etiquette}</p> : null}
      {children}
      {pied ? (
        <div className="flex flex-col gap-2">
          {lien ? (
            <a href={lien} className={cn('bilan-lien', LIEN[variante])}>
              {lienTexte ?? libelles?.lien}
              {precision ? <span className="sr-only"> : {precision}</span> : null}
            </a>
          ) : null}
          {source ? (
            <p className={cn('bilan-src', SECONDAIRE[variante])}>
              {libelles?.source} :{' '}
              <a href={source.url} className={LIEN[variante]}>
                {source.libelle}
              </a>
              {libelles?.confiance ? ` · ${libelles.confiance}` : null}
            </p>
          ) : null}
          {sourceTexte ? <p className={cn('bilan-src', SECONDAIRE[variante])}>{sourceTexte}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Texte secondaire d'une tuile, dans la couleur atténuée de sa variante. */
export function texteSecondaire(variante: VarianteTuile): string {
  return SECONDAIRE[variante];
}

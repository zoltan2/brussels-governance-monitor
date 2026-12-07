// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { CSSProperties, ReactNode } from 'react';

// Largeur de la barre écrite en entier pour chaque chapitre (25 % à 100 %).
const REMPLISSAGE: Record<1 | 2 | 3 | 4, CSSProperties> = {
  1: { width: '25%' },
  2: { width: '50%' },
  3: { width: '75%' },
  4: { width: '100%' },
};

/**
 * Un chapitre : au moins un écran, un fil numéroté (01 à 04) et une grille.
 * Le titre du fil est le `<h2>` du chapitre, sauf si `titreExterne` désigne un
 * titre déjà présent dans la grille (le `<h1>` du chapitre 1).
 */
export function Chapitre({
  numero,
  titre,
  sousTitre,
  etape,
  titreExterne,
  children,
}: {
  numero: 1 | 2 | 3 | 4;
  titre: string;
  sousTitre: string;
  /** « Chapitre 1 sur 4 », lu à la place du numéro décoratif. */
  etape: string;
  titreExterne?: string;
  children: ReactNode;
}) {
  const idTitre = `bilan-chapitre-${numero}`;
  return (
    <section className="bilan-chapitre" aria-labelledby={titreExterne ?? idTitre}>
      <div className="bilan-fil text-bilan-attenue">
        <span className="bilan-fil-num text-bilan-accent" aria-hidden="true">
          {`0${numero}`}
        </span>
        <span className="sr-only">{etape}</span>
        {titreExterne ? (
          <p className="bilan-fil-titre">{titre}</p>
        ) : (
          <h2 id={idTitre} className="bilan-fil-titre">
            {titre}
          </h2>
        )}
        {/* Barre de progression : décorative, l'étape est dite en toutes lettres juste avant. */}
        <span className="bilan-barre" aria-hidden="true">
          <span className="bilan-barre-plein" style={REMPLISSAGE[numero]} />
        </span>
        <span>{sousTitre}</span>
      </div>
      <div className="bilan-grille">{children}</div>
    </section>
  );
}

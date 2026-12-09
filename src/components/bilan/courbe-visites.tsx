// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { formatNombre, nomDuMois, type Langue } from '@/lib/bilan-2026';

const LARGEUR = 600;
const GAUCHE = 20;
const DROITE = 580;
const BAS = 190;
const HAUT_UTILE = 165;

const arrondi = (n: number) => Math.round(n * 10) / 10;

/**
 * Courbe des visites mensuelles, dessinée à la main. L'image entière est un
 * `role="img"` dont l'alternative donne chaque mois et sa valeur, dans la
 * langue de la page. Le premier mois porte un astérisque : il est partiel
 * (compté dès le 8, voir la note de méthode).
 */
export function CourbeVisites({
  points,
  locale,
  depart,
  arrivee,
  alternative,
}: {
  points: { mois: string; visites: number }[];
  locale: Langue;
  depart: string;
  arrivee: string;
  /** Phrase complète de l'alternative, à partir de la liste « mois valeur, … ». */
  alternative: (liste: string) => string;
}) {
  const max = Math.max(...points.map((p) => p.visites));
  const pas = (DROITE - GAUCHE) / Math.max(points.length - 1, 1);
  const coords = points.map((p, i) => ({
    ...p,
    x: arrondi(GAUCHE + i * pas),
    y: arrondi(BAS - (p.visites / max) * HAUT_UTILE),
  }));
  const ligne = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const aire = `M${coords.map((c) => `${c.x},${c.y}`).join(' L')} L${DROITE},${BAS} L${GAUCHE},${BAS} Z`;
  const liste = points.map((p) => `${nomDuMois(p.mois, locale)} ${formatNombre(p.visites, locale)}`).join(', ');
  const bornes = coords.filter((c) => c.mois === depart || c.mois === arrivee);

  return (
    <svg className="bilan-courbe" viewBox={`0 0 ${LARGEUR} 215`} role="img" aria-label={alternative(liste)}>
      <path className="fill-bilan-accent/15" d={aire} />
      <polyline
        className="fill-none stroke-bilan-accent"
        points={ligne}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {bornes.map((c) => (
        <g key={c.mois}>
          <circle className="fill-bilan-accent" cx={c.x} cy={c.y} r={c.mois === arrivee ? 7 : 6} />
          <text
            className="fill-bilan-texte"
            x={c.mois === arrivee ? c.x : c.x + 10}
            y={c.y - 12}
            textAnchor={c.mois === arrivee ? 'end' : 'start'}
          >
            {formatNombre(c.visites, locale)}
          </text>
        </g>
      ))}
      {coords.map((c, i) => (
        <text key={c.mois} className="fill-bilan-attenue" x={c.x} y={210} textAnchor={i === 0 ? 'start' : i === coords.length - 1 ? 'end' : 'middle'}>
          {nomDuMois(c.mois, locale, 'short')}
          {i === 0 ? '*' : ''}
        </text>
      ))}
    </svg>
  );
}

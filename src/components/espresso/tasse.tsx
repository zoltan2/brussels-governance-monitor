// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Le signe de Bruxelles Espresso : une tasse vue d'en haut, remplie de `f` (0 à 1). Décorative. */
export function Tasse({ f, className }: { f: number; className?: string }) {
  const plein = Math.min(1, Math.max(0, f));
  const crema = 44 * Math.sqrt(plein);
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" focusable="false">
      <circle r="92" fill="none" stroke="#fff" strokeWidth="7" opacity="0.28" />
      {plein > 0 && (
        <circle
          r="92"
          fill="none"
          stroke="#f2a93b"
          strokeWidth="7"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray={`${plein} 1`}
          transform="rotate(-90)"
        />
      )}
      {/* L'anse part sous la tasse (x 40 au lieu de 50) : sinon son arrondi laisse une encoche visible en grand. */}
      <rect x="40" y="-9" width="42" height="18" rx="9" fill="#fff" transform="rotate(-38)" />
      <circle r="56" fill="#fff" />
      <circle r="46" fill="#132f48" />
      <circle r={crema} fill="#f2a93b" />
      <circle r={Math.max(0, crema - 5)} fill="#3a2416" />
    </svg>
  );
}

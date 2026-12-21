// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

import { useRef } from 'react';
import { track } from '@/lib/analytics';
import { cheminAffiche, cheminVideo, type LangueFilm } from '@/lib/film-2026/film';
import { TEXTES_FILM } from './textes';

/** Le film en tête de la page du bilan : lecteur natif, chargé au premier clic, texte intégral à côté. */
export function FilmBilan({ locale }: { locale: LangueFilm }) {
  const t = TEXTES_FILM[locale];
  const compte = useRef(false);
  return (
    <section className="bilan-film" aria-label={t.titre}>
      <video
        src={cheminVideo(locale)}
        poster={cheminAffiche(locale)}
        controls
        playsInline
        preload="none"
        aria-label={t.titre}
        onPlay={() => {
          if (compte.current) return;
          compte.current = true;
          track('film2026-ouvert', { origine: 'bilan', langue: locale });
        }}
        onEnded={() => track('film2026-fin', { langue: locale })}
      />
      <div>
        <p className="bilan-l">{t.titre}</p>
        <details className="bilan-film-texte">
          <summary>{t.lireTexte}</summary>
          <ol>
            {t.transcription.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}

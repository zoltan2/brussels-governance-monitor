// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Un épisode au comptoir, et le volet transcription + sources commun aux deux places. */
import type { Locale } from '@/i18n/routing';
import type { EpisodeEspresso } from '@/lib/espresso';
import { TEXTES } from '@/lib/espresso-textes';
import { PetiteTasse } from './lecteur-tasse';
import s from './espresso.module.css';

export function FicheEpisode({ episode: e, langue, date }: { episode: EpisodeEspresso; langue: Locale; date: string }) {
  const t = TEXTES[langue];
  return (
    <li id={e.slug} data-episode="" className={s.fiche}>
      {/* Sans son, la place reste vide : le trait du comptoir ne s'interrompt pas. */}
      <div className={s.poste}>
        {e.audioUrl && <PetiteTasse piste={{ id: e.id, url: e.audioUrl, duree: e.seconds, titre: e.title }} textes={t.lecteur} />}
      </div>
      <p className={s.ficheDate}>
        <time dateTime={e.day}>{date}</time>
      </p>
      <h3 className={s.ficheTitre}>{e.title}</h3>
      {e.audioLang !== langue && t.langueAudio[e.audioLang] && <p className={s.ficheLangue}>{t.langueAudio[e.audioLang]}</p>}
      {e.description && <p className={s.ficheTexte}>{e.description}</p>}
      {e.audioUrl && (
        <noscript>
          <audio controls preload="none" src={e.audioUrl} aria-label={e.title} className="w-full" />
        </noscript>
      )}
      <VoletEpisode episode={e} langue={langue} />
    </li>
  );
}

export function VoletEpisode({ episode: e, langue }: { episode: EpisodeEspresso; langue: Locale }) {
  const t = TEXTES[langue];
  return (
    <details className={s.volet}>
      <summary>{t.details}</summary>
      <div className={s.voletCorps}>
        <div lang={e.origin === 'translation' ? undefined : e.audioLang}>
          {e.origin === 'translation' && <p className={s.ficheLangue}>{t.automatique}</p>}
          {e.transcript.split(/\n\s*\n/).map((paragraphe, i) => (
            <p key={i}>{paragraphe}</p>
          ))}
        </div>
        <div>
          <Liens titre={t.sources} liens={e.sources.map((x) => ({ ...x, label: avecDate(x.label, x.date, langue) }))} />
          <Liens titre={t.savoirPlus} liens={e.links} />
          {e.episodeUrl && (
            <p>
              <a href={e.episodeUrl}>{t.pageEpisode}</a>
            </p>
          )}
        </div>
      </div>
    </details>
  );
}

/** La date suit le libellé, sauf si le studio l'y a déjà écrite. */
function avecDate(label: string, date: string, langue: Locale): string {
  if (!date || label.includes(date)) return label;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00Z`) : null;
  const lisible = iso && !Number.isNaN(iso.getTime())
    ? new Intl.DateTimeFormat(`${langue}-BE`, { dateStyle: 'long', timeZone: 'UTC' }).format(iso)
    : date;
  return `${label} (${lisible})`;
}

function Liens({ titre, liens }: { titre: string; liens: { label: string; url: string }[] }) {
  if (liens.length === 0) return null;
  return (
    <>
      <p className={s.liensTitre}>{titre}</p>
      <ul className={s.liens}>
        {liens.map((l) => (
          <li key={l.url + l.label}>
            <a href={l.url} rel="noopener">{l.label}</a>
          </li>
        ))}
      </ul>
    </>
  );
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Un épisode au comptoir, et le volet transcription + sources commun aux deux places. */
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { EpisodeEspresso } from '@/lib/espresso';
import { TEXTES } from '@/lib/espresso-textes';
import { PetiteTasse } from './lecteur-tasse';
import s from './espresso.module.css';

/** Lien vers la page de l'épisode, qui n'existe qu'en français. */
export function LienEpisode({ slug, langue, children }: { slug: string; langue: Locale; children: React.ReactNode }) {
  return (
    <Link href={{ pathname: '/espresso/[slug]', params: { slug } }} locale="fr" hrefLang={langue === 'fr' ? undefined : 'fr'}>
      {children}
    </Link>
  );
}

/** `page` : l'épisode a sa page sur ce site. Sinon, le lien va chez l'hébergeur du podcast. */
export function FicheEpisode({ episode: e, langue, date, page }: { episode: EpisodeEspresso; langue: Locale; date: string; page: boolean }) {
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
      <h3 className={s.ficheTitre}>{page && langue === 'fr' ? <LienEpisode slug={e.slug} langue={langue}>{e.title}</LienEpisode> : e.title}</h3>
      {e.audioLang !== langue && t.langueAudio[e.audioLang] && <p className={s.ficheLangue}>{t.langueAudio[e.audioLang]}</p>}
      {e.description && <p className={s.ficheTexte}>{e.description}</p>}
      {e.audioUrl && (
        <noscript>
          <audio controls preload="none" src={e.audioUrl} aria-label={e.title} className="w-full" />
        </noscript>
      )}
      <VoletEpisode episode={e} langue={langue} page={page} />
    </li>
  );
}

export function VoletEpisode({ episode: e, langue, page }: { episode: EpisodeEspresso; langue: Locale; page: boolean }) {
  const t = TEXTES[langue];
  return (
    <details className={s.volet}>
      <summary>{t.details}</summary>
      <CorpsEpisode episode={e} langue={langue}>
        {(page || e.episodeUrl) && (
          <p>{page ? <LienEpisode slug={e.slug} langue={langue}>{t.pageEpisode}</LienEpisode> : <a href={e.episodeUrl!}>{t.pageEpisode}</a>}</p>
        )}
      </CorpsEpisode>
    </details>
  );
}

/** Transcription, sources et fiches BGM : dans le volet, ou à plat sur la page de l'épisode. */
export function CorpsEpisode({ episode: e, langue, children }: { episode: EpisodeEspresso; langue: Locale; children?: React.ReactNode }) {
  const t = TEXTES[langue];
  return (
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
        {children}
      </div>
    </div>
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

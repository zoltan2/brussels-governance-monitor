// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bruxelles Espresso : /fr/espresso, /nl/espresso, /en/espresso, /de/espresso.
 * Données et activation : src/lib/espresso.ts.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { Breadcrumb } from '@/components/breadcrumb';
import { buildMetadata } from '@/lib/metadata';
import { TrackedAnchor } from '@/components/tracked-link';
import { chargerEpisodes, CONTACT, espressoActif, PLATEFORMES, TEXTES, type EpisodeEspresso } from '@/lib/espresso';

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) return {};
  const t = TEXTES[locale as Locale];
  return buildMetadata({ locale, title: t.titre, description: t.description, path: '/espresso' });
}

export default async function PageEspresso({ params }: Params) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  // Activation lue à chaque requête, pas figée au moment du build.
  await connection();
  if (!espressoActif()) notFound();

  const langue = locale as Locale;
  const t = TEXTES[langue];
  const tb = await getTranslations({ locale, namespace: 'breadcrumb' });
  const episodes = await chargerEpisodes(langue);

  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4">
        <Breadcrumb items={[{ label: tb('home'), href: '/' }, { label: t.titre }]} />
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">{t.titre}</h1>
        <p className="text-base text-neutral-700">{t.chapeau}</p>
        <ul aria-label={t.abonner} className="mb-10 mt-5 flex flex-wrap gap-2">
          {PLATEFORMES.filter((p) => p.url).map((p) => (
            <li key={p.nom}>
              <TrackedAnchor
                href={p.url}
                rel="noopener"
                event="espresso-abonnement"
                eventData={{ plateforme: p.nom }}
                className="inline-flex min-h-[44px] items-center rounded-md border border-neutral-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:border-brand-700"
              >
                {p.nom}
              </TrackedAnchor>
            </li>
          ))}
        </ul>
        {episodes === null && <p className="text-sm text-neutral-600">{t.panne}</p>}
        {episodes?.length === 0 && <p className="text-sm text-neutral-600">{t.vide}</p>}
        <ul className="space-y-12">
          {episodes?.map((e) => (
            <li key={e.id}>
              <Episode episode={e} langue={langue} />
            </li>
          ))}
        </ul>
        <div className="mt-14 space-y-8 border-t border-neutral-200 pt-10 text-base text-neutral-700">
          <div>
            <h2 className="mb-2 text-xl font-semibold text-neutral-900">{t.quiTitre}</h2>
            <p>{t.qui}</p>
          </div>
          <div>
            <h2 className="mb-2 text-xl font-semibold text-neutral-900">{t.methodeTitre}</h2>
            <p>{t.methode}</p>
          </div>
          <p>
            {t.question}{' '}
            <TrackedAnchor
              href={`mailto:${CONTACT}?subject=${encodeURIComponent(t.titre)}`}
              event="espresso-sujet"
              className="text-brand-700 underline underline-offset-2 hover:text-brand-800"
            >
              {t.proposer}
            </TrackedAnchor>
          </p>
        </div>
      </div>
    </section>
  );
}

function Episode({ episode: e, langue }: { episode: EpisodeEspresso; langue: Locale }) {
  const t = TEXTES[langue];
  const jour = new Intl.DateTimeFormat(`${langue}-BE`, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${e.day}T12:00:00Z`),
  );
  const classeLien = 'text-brand-700 underline underline-offset-2 hover:text-brand-800';
  return (
    <article id={e.slug} aria-labelledby={`titre-${e.id}`} className="scroll-mt-24">
      <h2 id={`titre-${e.id}`} className="text-xl font-semibold text-neutral-900">
        {e.title}
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        <time dateTime={e.day}>{jour}</time>
        {e.audioLang !== langue && t.langueAudio[e.audioLang] && ` · ${t.langueAudio[e.audioLang]}`}
      </p>
      {e.description && <p className="mt-3 text-base text-neutral-700">{e.description}</p>}
      {e.audioUrl && (
        <audio controls preload="none" src={e.audioUrl} aria-label={e.title} className="mt-4 w-full" />
      )}
      <details className="mt-3">
        <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-brand-700">
          {t.transcription}
        </summary>
        {e.origin === 'translation' && <p className="mb-2 text-sm text-neutral-600">{t.automatique}</p>}
        <div className="space-y-3 text-base text-neutral-800">
          {e.transcript.split(/\n\s*\n/).map((paragraphe, i) => (
            <p key={i}>{paragraphe}</p>
          ))}
        </div>
      </details>
      <ListeDeLiens titre={t.sources} liens={e.sources} classe={classeLien} />
      <ListeDeLiens titre={t.savoirPlus} liens={e.links} classe={classeLien} />
      {e.episodeUrl && (
        <p className="mt-3 text-sm">
          <a href={e.episodeUrl} className={classeLien}>
            {t.ecouter}
          </a>
        </p>
      )}
    </article>
  );
}

function ListeDeLiens({ titre, liens, classe }: { titre: string; liens: { label: string; url: string }[]; classe: string }) {
  if (liens.length === 0) return null;
  return (
    <div className="mt-3 text-sm">
      <h3 className="font-semibold text-neutral-900">{titre}</h3>
      <ul className="mt-1 space-y-1">
        {liens.map((l) => (
          <li key={l.url}>
            <a href={l.url} rel="noopener" className={classe}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

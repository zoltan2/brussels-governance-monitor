// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Page « Nouveautés » : /fr/nouveautes, /nl/nieuw, /en/whats-new, /de/neuigkeiten.
 *
 * Données : src/lib/nouveautes/entrees.ts (source unique, voir docs/nouveautes/AJOUTER.md).
 * Le filtre est un lien `?etiquette=…` : la page fonctionne sans JavaScript. Lire
 * `searchParams` rend la page dynamique ; l'adresse canonique reste sans paramètre.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Rss, Star } from 'lucide-react';
import { routing, type Locale } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { Breadcrumb } from '@/components/breadcrumb';
import { buildMetadata } from '@/lib/metadata';
import {
  CHEMIN_NOUVEAUTES,
  ETIQUETTES,
  LIBELLES,
  cheminRss,
  entreesPubliees,
  estEtiquette,
  filtrerParEtiquette,
  grouperParMois,
  libelleDuJour,
  libelleDuMois,
  vedetteDuMoment,
  type EntreeNouveaute,
  type Etiquette,
  type LibellesNouveautes,
  type TypeNouveaute,
} from '@/lib/nouveautes';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) return {};
  const libelles = LIBELLES[locale as Locale];
  const meta = buildMetadata({
    locale,
    title: libelles.titre,
    description: libelles.description,
    path: CHEMIN_NOUVEAUTES,
  });
  return {
    ...meta,
    alternates: {
      ...meta.alternates,
      // Annonce du fil RSS de cette langue dans le <head>.
      types: { 'application/rss+xml': `${siteUrl}${cheminRss(locale as Locale)}` },
    },
  };
}

// Le type n'est jamais porté par la couleur seule : le libellé est toujours écrit.
const classesDuType: Record<TypeNouveaute, string> = {
  nouveau: 'bg-brand-700/20 text-brand-800',
  ameliore: 'bg-neutral-100 text-neutral-700',
  corrige: 'bg-warning-bg text-warning-fg',
};

export default async function PageNouveautes({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [cle: string]: string | string[] | undefined }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const langue = locale as Locale;
  const libelles = LIBELLES[langue];
  const tb = await getTranslations({ locale, namespace: 'breadcrumb' });

  const demande = (await searchParams).etiquette;
  const etiquette: Etiquette | null = estEtiquette(demande) ? demande : null;

  const publiees = entreesPubliees();
  const visibles = filtrerParEtiquette(publiees, etiquette);
  const mois = grouperParMois(visibles);
  // L'encadré « À la une » n'apparaît que sur la vue complète.
  const vedette = etiquette ? null : vedetteDuMoment(publiees);

  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4">
        <Breadcrumb items={[{ label: tb('home'), href: '/' }, { label: libelles.filAriane }]} />

        <h1 className="mb-2 text-2xl font-bold text-neutral-900">{libelles.titre}</h1>
        <p className="mb-3 text-sm text-neutral-600">{libelles.chapeau}</p>
        <p className="mb-8 text-xs">
          <a
            href={cheminRss(langue)}
            className="inline-flex min-h-[24px] items-center gap-1.5 text-brand-700 underline underline-offset-2 hover:text-brand-800"
          >
            <Rss size={14} aria-hidden={true} />
            {libelles.rss}
          </a>
        </p>

        <nav aria-label={libelles.filtrer} className="mb-8">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            {libelles.filtrer}
          </h2>
          <ul className="flex flex-wrap gap-2">
            <li>
              <LienFiltre actif={etiquette === null} libelles={libelles} cible={null}>
                {libelles.toutes}
              </LienFiltre>
            </li>
            {ETIQUETTES.map((id) => (
              <li key={id}>
                <LienFiltre actif={etiquette === id} libelles={libelles} cible={id}>
                  {libelles.etiquettes[id]}
                </LienFiltre>
              </li>
            ))}
          </ul>
        </nav>

        {vedette && (
          <aside
            aria-labelledby="nouveautes-a-la-une"
            data-nouveautes-vedette=""
            className="mb-10 rounded-lg border border-brand-700 bg-neutral-50 px-5 py-5"
          >
            <h2
              id="nouveautes-a-la-une"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-800"
            >
              <Star size={14} aria-hidden={true} />
              {libelles.aLaUne}
            </h2>
            <p className="text-lg font-semibold text-neutral-900">
              <a href={`#${vedette.id}`} className="hover:underline">
                {vedette.textes[langue].titre}
              </a>
            </p>
            <p className="mt-1 text-xs text-neutral-600">
              <time dateTime={vedette.date}>{libelleDuJour(vedette.date, langue)}</time>
              {' · '}
              {libelles.types[vedette.type]}
            </p>
            <p className="mt-2 text-sm text-neutral-700">{vedette.textes[langue].texte}</p>
          </aside>
        )}

        {mois.length === 0 && <p className="text-sm text-neutral-600">{libelles.aucune}</p>}

        {mois.map((groupe) => (
          <section key={groupe.mois} aria-labelledby={`mois-${groupe.mois}`} className="mb-10">
            <h2
              id={`mois-${groupe.mois}`}
              className="mb-4 border-b border-neutral-200 pb-2 text-lg font-semibold text-neutral-900"
            >
              {libelleDuMois(groupe.mois, langue)}
            </h2>
            <ul className="space-y-6">
              {groupe.entrees.map((entree) => (
                <li key={entree.id}>
                  <Entree entree={entree} langue={langue} libelles={libelles} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

function LienFiltre({
  actif,
  cible,
  libelles,
  children,
}: {
  actif: boolean;
  cible: Etiquette | null;
  libelles: LibellesNouveautes;
  children: string;
}) {
  return (
    <Link
      href={cible ? { pathname: CHEMIN_NOUVEAUTES, query: { etiquette: cible } } : CHEMIN_NOUVEAUTES}
      aria-current={actif ? 'true' : undefined}
      data-nouveautes-filtre={cible ?? 'toutes'}
      className={
        actif
          ? 'inline-flex min-h-[32px] items-center rounded-full border border-brand-700 bg-brand-700 px-3 py-1 text-xs font-semibold text-neutral-50 underline underline-offset-2'
          : 'inline-flex min-h-[32px] items-center rounded-full border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700 hover:border-brand-700 hover:text-brand-800'
      }
    >
      {children}
      {actif && <span className="sr-only"> ({libelles.filtreActif})</span>}
    </Link>
  );
}

function Entree({
  entree,
  langue,
  libelles,
}: {
  entree: EntreeNouveaute;
  langue: Locale;
  libelles: LibellesNouveautes;
}) {
  const { titre, texte } = entree.textes[langue];
  return (
    <article id={entree.id} data-nouveaute="" className="scroll-mt-24">
      <h3 className="text-base font-semibold text-neutral-900">
        {titre}{' '}
        <a
          href={`#${entree.id}`}
          aria-label={`${libelles.lienDirect} « ${titre} »`}
          className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded text-neutral-500 hover:text-brand-800"
        >
          <span aria-hidden="true">#</span>
        </a>
      </h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600">
        <time dateTime={entree.date}>{libelleDuJour(entree.date, langue)}</time>
        <span className={`inline-block rounded-full px-2 py-0.5 font-medium ${classesDuType[entree.type]}`}>
          {libelles.types[entree.type]}
        </span>
        {entree.vedette && (
          <span className="inline-flex items-center gap-1 font-medium text-brand-800">
            <Star size={12} aria-hidden={true} />
            {libelles.vedette}
          </span>
        )}
        <span>{entree.etiquettes.map((e) => libelles.etiquettes[e]).join(' · ')}</span>
      </p>
      <p className="mt-2 text-sm text-neutral-700">{texte}</p>
    </article>
  );
}

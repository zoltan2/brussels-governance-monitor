// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import NextLink from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Locale } from '@/i18n/routing';
import { localizedPath } from '@/lib/metadata';
import {
  CHEMIN_NOUVEAUTES,
  LIBELLES,
  entreesDuBandeau,
  entreesPubliees,
  libelleDuJour,
  type EntreeNouveaute,
} from '@/lib/nouveautes';

/**
 * Bandeau de l'accueil : les trois dernières nouveautés du site, hors « Petits plus »,
 * et un lien vers la page complète. Placé entre « Secteurs clés » et le quiz.
 *
 * `entrees` est injectable pour les tests ; par défaut, les entrées en ligne du jour.
 * Les liens portent une ancre : on passe par le Link brut de Next avec le chemin
 * déjà traduit (`localizedPath`), comme le pied de page le fait pour `/livre`.
 */
export function BandeauNouveautes({
  locale,
  entrees = entreesPubliees(),
}: {
  locale: Locale;
  entrees?: readonly EntreeNouveaute[];
}) {
  const libelles = LIBELLES[locale];
  const page = localizedPath(locale, CHEMIN_NOUVEAUTES);
  const dernieres = entreesDuBandeau(entrees);
  if (dernieres.length === 0) return null;

  return (
    <section aria-labelledby="nouveautes-accueil" data-bandeau-nouveautes="" className="py-6 md:py-8">
      <div className="mx-auto max-w-5xl px-4">
        <div className="rounded-lg border border-neutral-200 px-6 py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="nouveautes-accueil" className="text-base font-semibold text-neutral-900">
              {libelles.bandeauTitre}
            </h2>
            <NextLink
              href={page}
              className="inline-flex min-h-[24px] items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              {libelles.bandeauLien}
              <ArrowRight size={14} aria-hidden={true} />
            </NextLink>
          </div>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {dernieres.map((entree) => (
              <li key={entree.id} className="text-sm">
                <p className="text-xs text-neutral-600">
                  <time dateTime={entree.date}>{libelleDuJour(entree.date, locale)}</time>
                  {' · '}
                  {libelles.types[entree.type]}
                </p>
                <NextLink
                  href={`${page}#${entree.id}`}
                  className="mt-1 inline-block font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-brand-700"
                >
                  {entree.textes[locale].titre}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

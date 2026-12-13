// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { ArrowRight } from 'lucide-react';
import { TrackedLink } from '@/components/tracked-link';
import { getLocalizedSlug, type DossierCard } from '@/lib/content';
import type { Locale } from '@/i18n/routing';

const LIBELLES: Record<Locale, { surtitre: string; lien: string }> = {
  fr: { surtitre: 'À la une', lien: 'Lire le dossier' },
  nl: { surtitre: 'In de kijker', lien: 'Lees het dossier' },
  en: { surtitre: 'Featured', lien: 'Read the dossier' },
  de: { surtitre: 'Im Fokus', lien: 'Zum Dossier' },
};

/**
 * Carte « À la une » de l'accueil : le dossier du moment de data/a-la-une.json
 * (le même que celui du mail de bienvenue), placée sous la barre des faits du jour.
 * Rien n'est rendu sans dossier.
 */
export function CarteALaUne({ dossier, locale }: { dossier: DossierCard | null; locale: Locale }) {
  if (!dossier) return null;
  const l = LIBELLES[locale] ?? LIBELLES.fr;
  return (
    <section aria-labelledby="a-la-une-titre" data-a-la-une="" className="pt-6 md:pt-8">
      <div className="mx-auto max-w-5xl px-4">
        <div className="rounded-lg border-2 border-brand-700 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{l.surtitre}</p>
          <h2 id="a-la-une-titre" className="mt-1 text-lg font-semibold leading-snug text-neutral-900">
            {dossier.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">{dossier.summary}</p>
          <TrackedLink
            href={{ pathname: '/dossiers/[slug]', params: { slug: getLocalizedSlug(dossier, locale) } }}
            event="accueil-a-la-une"
            eventData={{ slug: dossier.slug }}
            className="mt-3 inline-flex min-h-[24px] items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
          >
            {l.lien}
            <ArrowRight size={14} aria-hidden={true} />
          </TrackedLink>
        </div>
      </div>
    </section>
  );
}

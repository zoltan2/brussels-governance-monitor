// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { useParams } from 'next/navigation';
import { routing } from '@/i18n/routing';

/**
 * Choix de la langue : une liste de liens, pas un <select>.
 *
 * L'ancien <select> changeait de page dès que sa valeur changeait : sous
 * Windows ou Firefox, une flèche du clavier suffisait (WCAG 3.2.2, technique
 * d'échec F37, audit du 13/12/2026). Un lien ne part que sur activation.
 *
 * Texte visible : le code (FR, NL, EN, DE) ; le nom complet suit pour les
 * lecteurs d'écran, ce qui garde le code dans le nom accessible (2.5.3).
 * La langue courante n'est pas un lien : elle porte aria-current.
 */
export function LocaleSwitcher() {
  const t = useTranslations('locale');
  const locale = useLocale();
  // usePathname() rend le MOTIF interne de la route (ex. '/domains/[slug]') ;
  // useParams() rend les valeurs réelles (ex. { slug: 'mobility' }).
  const pathname = usePathname();
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : undefined;

  const href = (
    slug ? { pathname, params: { slug } } : pathname
  ) as Parameters<typeof Link>[0]['href'];

  return (
    <ul aria-label={t('switchTo')} className="flex items-center gap-1 text-sm">
      {routing.locales.map((l) => {
        const code = l.toUpperCase();
        const nom = <span className="sr-only">{t(l)}</span>;
        return (
          <li key={l}>
            {l === locale ? (
              <span
                aria-current="true"
                lang={l}
                className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-md bg-brand-900 px-2 py-1 font-semibold text-neutral-50"
              >
                <span>{code}</span>{' '}
                {nom}
              </span>
            ) : (
              <Link
                href={href}
                locale={l}
                lang={l}
                className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-md px-2 py-1 font-medium text-neutral-700 underline-offset-2 hover:bg-neutral-100 hover:text-brand-900 hover:underline focus-visible:ring-1 focus-visible:ring-brand-600"
              >
                <span>{code}</span>{' '}
                {nom}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

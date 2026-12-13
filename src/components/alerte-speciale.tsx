// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { ArrowRight } from 'lucide-react';
import { TrackedLink } from '@/components/tracked-link';
import type { AlerteSpeciale as Alerte } from '@/lib/a-la-une';

/**
 * Bandeau d'alerte sous l'en-tête, sur toutes les pages (data/a-la-une.json).
 *
 * - Toujours visible : aucun bouton pour le masquer (décision du 13/12/2026).
 * - La gravité ne repose pas sur la seule couleur (WCAG 1.4.1, EAA) : le libellé
 *   « Alerte » est écrit en toutes lettres devant le message.
 * - Couleurs de la famille adaptative « warning » (ambre, jamais rouge), dont le
 *   contraste est vérifié dans les deux modes par globals.contrast.test.ts.
 * - Masqué à l'impression, et sur la page du dossier lui-même : cette page pose
 *   un repère `data-masque-alerte` et une règle `:has()` de globals.css cache le
 *   bandeau, sans JavaScript ni lecture de l'URL côté client.
 */
export function AlerteSpeciale({ alerte, locale }: { alerte: Alerte | null; locale: string }) {
  if (!alerte) return null;
  // « Alerte : » (espace insécable) en français seulement, « Alert: » ailleurs.
  const separateur = locale === 'fr' ? '\u00a0:' : ':';
  return (
    <aside
      aria-label={alerte.libelle}
      data-alerte-speciale=""
      className="border-b border-warning-border bg-warning-bg print:hidden"
    >
      <p className="mx-auto max-w-5xl px-4 py-2 text-sm leading-snug text-warning-fg">
        <strong className="font-semibold">
          {alerte.libelle}
          {separateur}
        </strong>{' '}
        {alerte.message}{' '}
        <TrackedLink
          href={{ pathname: '/dossiers/[slug]', params: { slug: alerte.slugLocalise } }}
          event="alerte-speciale-clic"
          eventData={{ slug: alerte.slug }}
          className="inline-flex min-h-[24px] items-center gap-1 font-semibold underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning-strong"
        >
          {alerte.lien}
          <ArrowRight size={14} aria-hidden={true} />
        </TrackedLink>
      </p>
    </aside>
  );
}

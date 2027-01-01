// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { useTranslations } from 'next-intl';
import { TrackedAnchor } from '@/components/tracked-link';
import { AlerteSpeciale } from '@/components/alerte-speciale';
import { getAlerteSpeciale } from '@/lib/a-la-une';
import type { Locale } from '@/i18n/routing';
import {
  bandeauVisible,
  donneesProvisoires,
  estLangue,
  getBilan,
  jourABruxelles,
  lienLocalise,
  voeuxVisibles,
  type Langue,
} from '@/lib/bilan-2026';

/**
 * Bandeau du bilan, sans condition de date (testé seul). Ce n'est pas une
 * alerte : ni le mot « Alerte » ni l'ambre d'avertissement, mais les couleurs
 * du bilan, dont le contraste est vérifié par globals.contrast.test.ts.
 * Masqué à l'impression et sur la page du bilan elle-même, qui pose un repère
 * `data-masque-bandeau-bilan` (règle `:has()` de globals.css).
 * `voeux` : le texte s'ouvre sur le vœu de nouvel an.
 */
export function BandeauBilanContenu({ locale, voeux = false }: { locale: Langue; voeux?: boolean }) {
  const t = useTranslations('bilan2026');
  return (
    <aside
      aria-label={t('bandeauLien')}
      data-bandeau-bilan=""
      className="border-b border-bilan-trait bg-bilan-fond text-bilan-texte print:hidden"
    >
      <p className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm leading-snug">
        <span>{t(voeux ? 'bandeauTexteVoeux' : 'bandeauTexte')}</span>
        <TrackedAnchor
          event="bilan2026-bandeau"
          href={lienLocalise('/bilan/2026', locale)}
          className="inline-flex min-h-[24px] items-center font-semibold text-bilan-accent underline underline-offset-2 hover:no-underline"
        >
          {t('bandeauLien')}
        </TrackedAnchor>
      </p>
    </aside>
  );
}

/** Ce que montre le bandeau sous l'en-tête un jour donné. */
export function choixBandeauDuHaut(aujourdhui: string, provisoires: string[]): 'bilan' | 'alerte' {
  return bandeauVisible(aujourdhui, provisoires) ? 'bilan' : 'alerte';
}

/**
 * Bandeau sous l'en-tête, sur toutes les pages. Du 22 décembre 2026 au
 * 31 janvier 2027, et seulement quand plus aucune donnée du bilan n'est
 * provisoire, le bilan prend la place de l'alerte de data/a-la-une.json
 * (décision de Zoltán, 20/12/2026). Le reste du temps : l'alerte, si elle est
 * active. La date est lue au rendu : une page mise en cache garde le bandeau
 * de son dernier rendu, jusqu'à sa régénération ou au déploiement suivant.
 */
export function BandeauDuHaut({ locale }: { locale: string }) {
  const aujourdhui = jourABruxelles();
  if (estLangue(locale) && choixBandeauDuHaut(aujourdhui, donneesProvisoires(getBilan())) === 'bilan') {
    return <BandeauBilanContenu locale={locale} voeux={voeuxVisibles(aujourdhui)} />;
  }
  return <AlerteSpeciale alerte={getAlerteSpeciale(locale as Locale)} locale={locale} />;
}

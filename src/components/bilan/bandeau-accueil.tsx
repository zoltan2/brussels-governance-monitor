// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { useTranslations } from 'next-intl';
import {
  bandeauVisible,
  donneesProvisoires,
  estLangue,
  getBilan,
  jourABruxelles,
  lienLocalise,
  type Langue,
} from '@/lib/bilan-2026';

/** Le bandeau lui-même, sans condition de date (testé seul). */
export function BandeauBilanContenu({ locale }: { locale: Langue }) {
  const t = useTranslations('bilan2026');
  return (
    <div className="bg-bilan-fond text-bilan-texte">
      <p className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
        <span>{t('bandeauTexte')}</span>
        <a href={lienLocalise('/bilan/2026', locale)} className="font-semibold text-bilan-accent underline underline-offset-2">
          {t('bandeauLien')}
        </a>
      </p>
    </div>
  );
}

/**
 * Bandeau d'accueil du bilan 2026 : du 24 décembre 2026 au 31 janvier 2027,
 * seulement quand plus aucune donnée n'est provisoire. L'accueil se régénère
 * toutes les heures (`revalidate`), la date du jour suit donc à l'heure près.
 */
export function BandeauBilan({ locale }: { locale: string }) {
  if (!estLangue(locale)) return null;
  if (!bandeauVisible(jourABruxelles(), donneesProvisoires(getBilan()))) return null;
  return <BandeauBilanContenu locale={locale} />;
}

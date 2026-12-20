// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { chargerTaches } from '@/lib/taches-chargement';
import { TachesTuileVue } from './taches-vue';

/** Tuile « Tâches planifiées » de la vue d'ensemble : lit le relevé déposé
 * toutes les dix minutes par `bgm-taches-etat.py` (bgm-ops). */
export async function TachesTile({ locale }: { locale: string }) {
  return <TachesTuileVue lecture={await chargerTaches()} href={`/${locale}/admin/taches`} />;
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Assemble ce que la tuile et la page des tâches planifiées affichent : le
 * relevé du serveur, recoupé avec les fichiers d'état déjà lus par l'admin.
 * Séparé de taches-status.ts pour que celui-ci reste pur et testable sans
 * simuler trois lectures de fichiers.
 */
import { readInfraStatus } from '@/lib/infra-status';
import { readSeoReport } from '@/lib/seo-report';
import {
  evaluerTaches,
  lireTachesStatus,
  resumerTaches,
  RELEVE_PERIME_APRES_MS,
  type Recoupements,
  type ResumeTaches,
  type TacheEvaluee,
} from '@/lib/taches-status';

const NOMS_BLOCS = { gsc: 'Search Console', umami: 'Umami', crawl: 'Passage technique' } as const;

export type LectureTaches =
  | { etat: 'indisponible' }
  | {
      etat: 'frais' | 'perime';
      releveLe: string;
      maintenant: string;
      taches: TacheEvaluee[];
      resume: ResumeTaches;
      lignesEcartees: number;
    };

async function recoupements(): Promise<Recoupements> {
  const [seo, infra] = await Promise.all([readSeoReport().catch(() => null), readInfraStatus().catch(() => null)]);
  // Trois blocs « absent » = collecte SEO pas lisible du tout : on ne sait
  // pas, donc null, et non trois pannes affichées.
  const blocs = seo ? (Object.keys(NOMS_BLOCS) as (keyof typeof NOMS_BLOCS)[]) : [];
  const tousAbsents = seo !== null && blocs.every((b) => seo.blocs[b].status === 'absent');
  return {
    blocsSeoEnPanne:
      seo === null || tousAbsents ? null : blocs.filter((b) => seo.blocs[b].status !== 'ok').map((b) => NOMS_BLOCS[b]),
    dernierDeploiement: infra?.lastDeployStatus ?? null,
    derniereSauvegarde: infra?.lastBackupAt ?? null,
  };
}

export async function chargerTaches(maintenant: Date = new Date()): Promise<LectureTaches> {
  const releve = await lireTachesStatus();
  if (releve === null) return { etat: 'indisponible' };
  const taches = evaluerTaches(releve.taches, await recoupements(), maintenant);
  const age = maintenant.getTime() - Date.parse(releve.generatedAt);
  return {
    etat: age > RELEVE_PERIME_APRES_MS ? 'perime' : 'frais',
    releveLe: releve.generatedAt,
    maintenant: maintenant.toISOString(),
    taches,
    resume: resumerTaches(taches),
    lignesEcartees: releve.lignesEcartees,
  };
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/require-admin';
import { chargerTaches } from '@/lib/taches-chargement';
import { TachesTableau, instantLisible, phraseResume } from '@/components/admin/taches-vue';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Admin · Tâches planifiées',
    robots: { index: false, follow: false },
  };
}

/**
 * Tâches planifiées du serveur : ce que le dépôt attend, ce que le serveur
 * fait réellement. Née le 8 décembre 2026 de deux constats du même jour : un
 * rapport SEO « réussi » avec un bloc en erreur, et trois minuteries du
 * dépôt jamais installées.
 */
export default async function TachesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireAdmin(locale);
  const lecture = await chargerTaches();

  return (
    <div className="mx-auto max-w-4xl px-4">
      <h1 className="mb-2 text-3xl font-bold text-neutral-900">Tâches planifiées</h1>
      <p className="mb-6 text-sm text-neutral-700">
        Ce que le serveur lance tout seul, à heure fixe. Heures de Bruxelles.
      </p>

      {lecture.etat === 'indisponible' ? (
        <p className="rounded border border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-800">
          Indisponible : aucun relevé des tâches sur le volume de données. Le relevé s&apos;installe
          depuis <code>bgm-ops/deploy</code> (section « Relevé des tâches planifiées » du README).
        </p>
      ) : (
        <>
          <p className="mb-1 text-base font-medium text-neutral-900" data-testid="taches-resume">
            {phraseResume(lecture)}
          </p>
          <p
            className={`mb-6 text-sm ${lecture.etat === 'perime' ? 'font-medium text-amber-700' : 'text-neutral-600'}`}
            data-testid="taches-fraicheur"
          >
            {lecture.etat === 'perime'
              ? `Relevé en panne : son dernier passage date de ${instantLisible(lecture.releveLe, lecture.maintenant)}. Les états ci-dessous peuvent être dépassés.`
              : `Relevé de ${instantLisible(lecture.releveLe, lecture.maintenant)}, refait toutes les dix minutes.`}
          </p>

          <TachesTableau lecture={lecture} />

          {lecture.lignesEcartees > 0 && (
            <p className="mt-4 text-sm font-medium text-amber-700">
              {lecture.lignesEcartees} ligne(s) du relevé illisible(s), non affichée(s).
            </p>
          )}

          <details className="mt-6 text-sm text-neutral-700">
            <summary className="cursor-pointer text-neutral-800">Comment lire ce tableau</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong>À l&apos;heure</strong> : le dernier passage s&apos;est terminé sans erreur et le
                suivant est prévu.
              </li>
              <li>
                <strong>À regarder</strong> : la tâche a tourné mais son résultat est mauvais, ou sa
                minuterie est arrêtée ou n&apos;a pas tourné à l&apos;heure. Le motif est écrit sous le nom.
              </li>
              <li>
                <strong>En échec</strong> : le dernier passage a planté. Un email d&apos;alerte est parti.
              </li>
              <li>
                <strong>Absente</strong> : le dépôt l&apos;attend, le serveur ne l&apos;a pas.
              </li>
              <li>
                Le résultat réel n&apos;est recoupé que pour le rapport SEO, le déploiement et la
                sauvegarde. Pour les autres tâches, « à l&apos;heure » veut dire « terminée sans
                erreur », pas « résultat vérifié ».
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

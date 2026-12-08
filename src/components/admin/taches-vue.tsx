// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { LectureTaches } from '@/lib/taches-chargement';
import type { EtatTache, TacheEvaluee } from '@/lib/taches-status';
import { Tile, TileUnavailable } from './tile';

/**
 * Vues des tâches planifiées (8 décembre 2026) : la tuile de la vue
 * d'ensemble et le tableau de /admin/taches. Présentation pure, l'heure
 * courante vient de la lecture : aucun Date.now() pendant le rendu.
 *
 * L'état n'est jamais porté par la seule couleur : un mot l'écrit, et tout
 * état autre que « à l'heure » est suivi de son motif en toutes lettres.
 * Palette du site : ardoise et ambre, ni rouge ni vert.
 */

export const TITRE_TACHES = 'Tâches planifiées';

const MOTS: Record<EtatTache, string> = {
  ok: 'à l’heure',
  'a-regarder': 'à regarder',
  echec: 'en échec',
  absente: 'absente',
};

const STYLES: Record<EtatTache, string> = {
  ok: 'border-neutral-300 bg-white text-neutral-700',
  'a-regarder': 'border-amber-300 bg-amber-50 text-amber-900',
  echec: 'border-amber-600 bg-amber-100 font-semibold text-amber-950',
  absente: 'border-dashed border-neutral-400 bg-neutral-100 text-neutral-800',
};

const jourBruxelles = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' });
const heureBruxelles = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit' });
const semaineBruxelles = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', weekday: 'short' });
const dateBruxelles = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'short' });
const dateAnneeBruxelles = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'short', year: 'numeric' });

/** « auj. 08:00 », « hier 21:00 », « dem. 08:00 », « lun. 08:00 » dans la
 * semaine, puis « 3 déc. 09:00 ». Heure de Bruxelles, comme les minuteries. */
export function instantLisible(iso: string | null, maintenantIso: string): string {
  if (iso === null) return 'jamais';
  const d = new Date(iso);
  const m = new Date(maintenantIso);
  if (Number.isNaN(d.getTime()) || Number.isNaN(m.getTime())) return 'date illisible';
  const ecartJours = Math.round((Date.parse(jourBruxelles.format(d)) - Date.parse(jourBruxelles.format(m))) / 86_400_000);
  const heure = heureBruxelles.format(d);
  if (ecartJours === 0) return `auj. ${heure}`;
  if (ecartJours === -1) return `hier ${heure}`;
  if (ecartJours === 1) return `dem. ${heure}`;
  if (Math.abs(ecartJours) < 7) return `${semaineBruxelles.format(d)} ${heure}`;
  const memeAnnee = jourBruxelles.format(d).slice(0, 4) === jourBruxelles.format(m).slice(0, 4);
  return `${(memeAnnee ? dateBruxelles : dateAnneeBruxelles).format(d)} ${heure}`;
}

function ancienneteReleve(releveLe: string, maintenantIso: string): string {
  const minutes = Math.max(0, Math.round((Date.parse(maintenantIso) - Date.parse(releveLe)) / 60_000));
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  return heures < 48 ? `il y a ${heures} h` : `il y a ${Math.floor(heures / 24)} j`;
}

function pluriel(n: number, un: string, plusieurs: string): string {
  return `${n} ${n === 1 ? un : plusieurs}`;
}

function Etiquette({ etat }: { etat: EtatTache }) {
  return <span className={`inline-block rounded border px-2 py-0.5 text-xs whitespace-nowrap ${STYLES[etat]}`}>{MOTS[etat]}</span>;
}

/** « 20 tâches attendues · 16 à l'heure · 1 à regarder · 3 absentes » : les
 * états à zéro sont omis, sauf « à l'heure », toujours dit. */
export function phraseResume(l: Extract<LectureTaches, { etat: 'frais' | 'perime' }>): string {
  const r = l.resume;
  const morceaux = [pluriel(r.total, 'tâche suivie', 'tâches suivies'), `${r.ok} à l’heure`];
  if (r.echec > 0) morceaux.push(`${r.echec} en échec`);
  if (r.aRegarder > 0) morceaux.push(`${r.aRegarder} à regarder`);
  if (r.absente > 0) morceaux.push(pluriel(r.absente, 'absente', 'absentes'));
  return morceaux.join(' · ');
}

const MAX_TUILE = 3;
const MINUTERIE_DU_RELEVE = 'bgm-taches-etat.timer';

export function TachesTuileVue({ lecture, href }: { lecture: LectureTaches; href: string }) {
  if (lecture.etat === 'indisponible') {
    return (
      <Tile title={TITRE_TACHES} href={href} linkLabel="Détail">
        <TileUnavailable reason="Aucun relevé des tâches sur le volume de données." />
      </Tile>
    );
  }
  const { resume } = lecture;
  const reste = resume.aVoir.length - MAX_TUILE;
  return (
    <Tile title={TITRE_TACHES} href={href} linkLabel="Détail">
      <p className="text-sm font-medium text-neutral-900" data-testid="taches-resume">
        {phraseResume(lecture)}
      </p>
      {resume.aVoir.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-600">Rien à regarder.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm text-neutral-800">
          {resume.aVoir.slice(0, MAX_TUILE).map((t) => (
            <li key={t.timer}>
              <span className="font-medium">{t.libelle}</span> : {MOTS[t.etat]}
            </li>
          ))}
          {reste > 0 && <li className="text-neutral-600">et {pluriel(reste, 'autre', 'autres')}</li>}
        </ul>
      )}
      <p className={`mt-3 text-xs ${lecture.etat === 'perime' ? 'font-medium text-amber-700' : 'text-neutral-500'}`} data-testid="taches-fraicheur">
        {lecture.etat === 'perime'
          ? `Relevé en panne : dernier passage ${ancienneteReleve(lecture.releveLe, lecture.maintenant)}. Les états ci-dessus peuvent être dépassés.`
          : `Relevé ${ancienneteReleve(lecture.releveLe, lecture.maintenant)}.`}
      </p>
    </Tile>
  );
}

function prochain(t: TacheEvaluee, maintenant: string): string {
  if (!t.installee) return 'non installée';
  // Le relevé se lit lui-même pendant qu'il tourne : sa propre ligne dirait
  // « en cours » à chaque passage, pour toujours.
  if (t.enCours && t.timer !== MINUTERIE_DU_RELEVE) return 'en cours';
  if (t.prochainPassage !== null) return instantLisible(t.prochainPassage, maintenant);
  return t.minuterieActive === false ? 'aucun' : 'selon le rythme';
}

export function TachesTableau({ lecture }: { lecture: Extract<LectureTaches, { etat: 'frais' | 'perime' }> }) {
  // Les tâches à voir d'abord, puis les autres dans l'ordre du relevé.
  const lignes = [...lecture.resume.aVoir, ...lecture.taches.filter((t) => t.etat === 'ok')];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <caption className="sr-only">État de chaque tâche planifiée du serveur, heures de Bruxelles</caption>
        <thead>
          <tr className="border-b border-neutral-300 text-xs tracking-wide text-neutral-600 uppercase">
            <th scope="col" className="py-2 pr-4 font-semibold">Tâche</th>
            <th scope="col" className="py-2 pr-4 font-semibold">Dernier passage</th>
            <th scope="col" className="py-2 pr-4 font-semibold">État</th>
            <th scope="col" className="py-2 font-semibold">Prochain</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((t) => (
            <tr key={t.timer} className="border-b border-neutral-200 align-top">
              <th scope="row" className="py-3 pr-4 font-normal">
                <span className="font-medium text-neutral-900">{t.libelle}</span>
                <span className="block text-xs text-neutral-600">{t.rythme}</span>
                {t.motif !== null && <span className="mt-1 block text-xs text-neutral-800">{t.motif}</span>}
              </th>
              <td className="py-3 pr-4 whitespace-nowrap text-neutral-800">
                {instantLisible(t.finDernierPassage ?? t.dernierDeclenchement, lecture.maintenant)}
              </td>
              <td className="py-3 pr-4">
                <Etiquette etat={t.etat} />
              </td>
              <td className="py-3 whitespace-nowrap text-neutral-800">{prochain(t, lecture.maintenant)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

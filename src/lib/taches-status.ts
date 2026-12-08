// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * État des tâches planifiées du VPS, pour la tuile et la page /admin/taches.
 *
 * Même mécanisme que infra-status.ts : `bgm-taches-etat.py` (bgm-ops,
 * deploy/) dépose `taches-status.json` toutes les dix minutes sur le volume
 * de données ; ce module le lit sans rien supposer de sa forme. Aucun
 * secret, aucun appel réseau.
 *
 * Le relevé dit ce que systemd sait. Le 8 décembre 2026, le rapport SEO
 * s'est terminé en code 0 avec son bloc Search Console en erreur : pour
 * systemd, un succès. `evaluerTaches` recoupe donc le relevé avec les
 * fichiers d'état que l'admin lit déjà (rapport SEO, déploiement,
 * sauvegarde). Elle est pure : l'heure et les recoupements lui sont passés.
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export interface TacheRelevee {
  timer: string;
  libelle: string;
  rythme: string;
  attendue: boolean;
  installee: boolean;
  /** null quand la minuterie n'est pas installée : rien à dire. */
  minuterieActive: boolean | null;
  service: string | null;
  dernierDeclenchement: string | null;
  /** null pour une minuterie absente, arrêtée, ou à intervalle
   * (`OnUnitActiveSec=`), qui n'a pas d'heure d'horloge : afficher le rythme. */
  prochainPassage: string | null;
  finDernierPassage: string | null;
  /** `Result` de systemd (« success », « exit-code », « timeout »…), null
   * tant que la tâche n'a jamais tourné. */
  dernierResultat: string | null;
  codeSortie: number | null;
  enCours: boolean;
}

export interface ReleveTaches {
  generatedAt: string;
  taches: TacheRelevee[];
  /** Lignes du fichier écartées car illisibles : affiché, jamais tu. */
  lignesEcartees: number;
}

export type EtatTache = 'ok' | 'a-regarder' | 'echec' | 'absente';

export interface TacheEvaluee extends TacheRelevee {
  etat: EtatTache;
  /** Toujours écrit en toutes lettres quand l'état n'est pas « ok » : l'état
   * n'est jamais porté par la seule couleur. */
  motif: string | null;
}

/** Ce que les autres fichiers d'état savent du résultat réel. `null` =
 * source illisible ou absente : on ne sait pas, donc on n'accuse pas. */
export interface Recoupements {
  blocsSeoEnPanne: string[] | null;
  dernierDeploiement: 'ok' | 'rollback' | 'failed' | null;
  derniereSauvegarde: string | null;
}

/** Au-delà, le relevé lui-même est en panne (il passe toutes les dix minutes). */
export const RELEVE_PERIME_APRES_MS = 30 * 60_000;
/** Marge avant de dire qu'un passage prévu est dépassé : un relevé toutes
 * les dix minutes, plus une tâche qui démarre avec quelques secondes d'écart. */
const MARGE_RETARD_MS = 30 * 60_000;
/** La sauvegarde passe toutes les six heures : deux passages manqués. */
const SAUVEGARDE_MAX_MS = 13 * 3_600_000;

function texte(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}
function instant(v: unknown): string | null {
  const s = texte(v);
  return s !== null && !Number.isNaN(Date.parse(s)) ? s : null;
}
function entier(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) ? v : null;
}

function parseTache(raw: unknown): TacheRelevee | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const timer = texte(r.timer);
  if (timer === null) return null;
  return {
    timer,
    libelle: texte(r.libelle) ?? timer.replace(/\.timer$/, ''),
    rythme: texte(r.rythme) ?? 'inconnu',
    attendue: r.attendue === true,
    installee: r.installee === true,
    minuterieActive: typeof r.minuterieActive === 'boolean' ? r.minuterieActive : null,
    service: texte(r.service),
    dernierDeclenchement: instant(r.dernierDeclenchement),
    prochainPassage: instant(r.prochainPassage),
    finDernierPassage: instant(r.finDernierPassage),
    dernierResultat: texte(r.dernierResultat),
    codeSortie: entier(r.codeSortie),
    enCours: r.enCours === true,
  };
}

/** Lecture défensive. Un schéma inconnu ou une liste absente rend `null`
 * (indisponible) et jamais une liste vide, qui se lirait « aucune tâche ». */
export function parseTaches(raw: unknown): ReleveTaches | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.schemaVersion !== 1) return null;
  const generatedAt = instant(r.generatedAt);
  if (generatedAt === null || !Array.isArray(r.taches)) return null;
  const taches = r.taches.map(parseTache);
  const lues = taches.filter((t): t is TacheRelevee => t !== null);
  return { generatedAt, taches: lues, lignesEcartees: taches.length - lues.length };
}

function evaluer(t: TacheRelevee, r: Recoupements, maintenant: number): Pick<TacheEvaluee, 'etat' | 'motif'> {
  if (!t.installee) {
    return { etat: 'absente', motif: 'Attendue par le dépôt, pas installée sur le serveur.' };
  }
  if (t.dernierResultat !== null && t.dernierResultat !== 'success') {
    const code = t.codeSortie !== null ? `, code ${t.codeSortie}` : '';
    return { etat: 'echec', motif: `Dernier passage en échec (${t.dernierResultat}${code}).` };
  }
  if (t.timer === 'bgm-deploy.timer' && r.dernierDeploiement === 'failed') {
    return { etat: 'echec', motif: 'Dernier déploiement en échec.' };
  }
  if (t.minuterieActive === false) {
    return { etat: 'a-regarder', motif: 'Minuterie arrêtée : aucun passage prévu.' };
  }
  if (t.prochainPassage !== null && Date.parse(t.prochainPassage) < maintenant - MARGE_RETARD_MS) {
    return { etat: 'a-regarder', motif: 'Passage prévu dépassé : la minuterie n’a pas tourné à l’heure.' };
  }
  if (t.timer === 'bgm-seo-report.timer' && r.blocsSeoEnPanne !== null && r.blocsSeoEnPanne.length > 0) {
    return { etat: 'a-regarder', motif: `Terminée, mais un bloc du rapport est en panne : ${r.blocsSeoEnPanne.join(', ')}.` };
  }
  if (t.timer === 'bgm-deploy.timer' && r.dernierDeploiement === 'rollback') {
    return { etat: 'a-regarder', motif: 'Dernier déploiement annulé (rollback).' };
  }
  if (
    t.timer === 'bgm-backup.timer' &&
    r.derniereSauvegarde !== null &&
    !Number.isNaN(Date.parse(r.derniereSauvegarde)) &&
    Date.parse(r.derniereSauvegarde) < maintenant - SAUVEGARDE_MAX_MS
  ) {
    return { etat: 'a-regarder', motif: 'Dernière sauvegarde écrite il y a plus de 13 heures.' };
  }
  if (!t.attendue) {
    return { etat: 'a-regarder', motif: 'Installée sur le serveur, absente de la liste de référence.' };
  }
  if (t.dernierDeclenchement === null && t.finDernierPassage === null) {
    return { etat: 'ok', motif: 'Pas encore passée depuis son installation.' };
  }
  return { etat: 'ok', motif: null };
}

export function evaluerTaches(taches: TacheRelevee[], recoupements: Recoupements, maintenant: Date): TacheEvaluee[] {
  const t0 = maintenant.getTime();
  return taches.map((t) => ({ ...t, ...evaluer(t, recoupements, t0) }));
}

export interface ResumeTaches {
  total: number;
  ok: number;
  aRegarder: number;
  echec: number;
  absente: number;
  /** Tout ce qui n'est pas « ok », le plus grave d'abord. */
  aVoir: TacheEvaluee[];
}

const GRAVITE: Record<EtatTache, number> = { echec: 0, 'a-regarder': 1, absente: 2, ok: 3 };

export function resumerTaches(taches: TacheEvaluee[]): ResumeTaches {
  const compte = (e: EtatTache) => taches.filter((t) => t.etat === e).length;
  return {
    total: taches.length,
    ok: compte('ok'),
    aRegarder: compte('a-regarder'),
    echec: compte('echec'),
    absente: compte('absente'),
    aVoir: taches.filter((t) => t.etat !== 'ok').sort((a, b) => GRAVITE[a.etat] - GRAVITE[b.etat]),
  };
}

/** Lit le relevé sur le volume de données. `null` = indisponible (dev
 * local, fichier absent, relevé pas encore installé, JSON illisible). */
export async function lireTachesStatus(): Promise<ReleveTaches | null> {
  const dbPath = process.env.DB_PATH;
  if (!dbPath) return null;
  try {
    return parseTaches(JSON.parse(await readFile(join(dirname(dbPath), 'taches-status.json'), 'utf8')));
  } catch {
    return null;
  }
}

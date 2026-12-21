// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Réponses à « Que faut-il suivre en 2027 ? » (table `fleur_reponses`, src/lib/db.ts).
 * La base est passée en paramètre : les tests utilisent une base en mémoire.
 */
import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { celluleCsv } from '@/lib/sondage/admin';
import {
  CONSERVATION_EMAIL_JOURS,
  LANGUES_FILM,
  THEMES_FLEUR,
  type LangueFilm,
  type ReponseFleur,
  type ThemeFleur,
} from './film';

export const STATUTS_FLEUR = ['a_lire', 'lu', 'a_citer', 'masque'] as const;
export type StatutFleur = (typeof STATUTS_FLEUR)[number];

export interface LigneFleur {
  id: string;
  theme: ThemeFleur;
  message: string;
  email: string;
  citable: number;
  langue: LangueFilm;
  page: string;
  statut: StatutFleur;
  cree_le: number;
}

/** Au-delà, une réponse ne se modifie plus : l'identifiant vit dans le navigateur. */
const MODIFIABLE_MS = 24 * 60 * 60 * 1000;

/**
 * Enregistre ou complète une réponse. Un mot déjà envoyé n'est jamais remplacé.
 * `nouveauMessage` dit si un mot vient d'arriver (il déclenche l'e-mail d'alerte).
 */
export function enregistrer(
  db: DatabaseSync,
  r: ReponseFleur,
  maintenant = Date.now(),
): { id: string; nouveauMessage: boolean } {
  const existante = r.id
    ? (db.prepare('SELECT * FROM fleur_reponses WHERE id = ?').get(r.id) as LigneFleur | undefined)
    : undefined;
  // Sans mot, ni adresse ni accord de citation : on ne garde rien d'inutile.
  const email = r.message ? r.email : '';
  const citable = r.message && r.citable ? 1 : 0;

  if (existante && maintenant - existante.cree_le < MODIFIABLE_MS) {
    if (existante.message) return { id: existante.id, nouveauMessage: false };
    db.prepare('UPDATE fleur_reponses SET theme = ?, message = ?, email = ?, citable = ? WHERE id = ?').run(
      r.theme, r.message, email, citable, existante.id,
    );
    return { id: existante.id, nouveauMessage: Boolean(r.message) };
  }
  const id = randomUUID();
  db.prepare(
    `INSERT INTO fleur_reponses (id, theme, message, email, citable, langue, page, statut, cree_le)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'a_lire', ?)`,
  ).run(id, r.theme, r.message, email, citable, r.langue, r.page, maintenant);
  return { id, nouveauMessage: Boolean(r.message) };
}

export interface SyntheseFleur {
  total: number;
  messages: number;
  aLire: number;
  parTheme: Record<ThemeFleur, { total: number; parLangue: Record<LangueFilm, number> }>;
}

export function synthese(db: DatabaseSync): SyntheseFleur {
  const parTheme = Object.fromEntries(
    THEMES_FLEUR.map((t) => [t, { total: 0, parLangue: Object.fromEntries(LANGUES_FILM.map((l) => [l, 0])) }]),
  ) as SyntheseFleur['parTheme'];
  let total = 0;
  for (const l of db
    .prepare('SELECT theme, langue, COUNT(*) AS n FROM fleur_reponses GROUP BY theme, langue')
    .all() as { theme: ThemeFleur; langue: LangueFilm; n: number }[]) {
    total += l.n;
    if (!parTheme[l.theme]) continue;
    parTheme[l.theme].total += l.n;
    parTheme[l.theme].parLangue[l.langue] += l.n;
  }
  const m = db
    .prepare(
      `SELECT COUNT(*) AS n, COALESCE(SUM(statut = 'a_lire'), 0) AS a FROM fleur_reponses WHERE message <> ''`,
    )
    .get() as { n: number; a: number };
  return { total, messages: m.n, aLire: m.a, parTheme };
}

export interface FiltresFleur {
  theme?: ThemeFleur;
  langue?: LangueFilm;
  statut?: StatutFleur;
}

/** Les mots reçus, du plus récent au plus ancien. Les masqués seulement sur demande. */
export function messages(db: DatabaseSync, f: FiltresFleur = {}): LigneFleur[] {
  const ou = [`message <> ''`];
  const v: string[] = [];
  for (const cle of ['theme', 'langue', 'statut'] as const) {
    if (f[cle]) {
      ou.push(`${cle} = ?`);
      v.push(f[cle]);
    }
  }
  if (!f.statut) ou.push(`statut <> 'masque'`);
  return db
    .prepare(`SELECT * FROM fleur_reponses WHERE ${ou.join(' AND ')} ORDER BY cree_le DESC LIMIT 500`)
    .all(...v) as unknown as LigneFleur[];
}

export function changerStatut(db: DatabaseSync, id: string, statut: StatutFleur): boolean {
  return Number(db.prepare('UPDATE fleur_reponses SET statut = ? WHERE id = ?').run(statut, id).changes) > 0;
}

/** Efface pour de bon : sans VACUUM, le texte reste lisible dans le fichier (voir sondage/purge.ts). */
function compacter(db: DatabaseSync): void {
  db.exec('VACUUM');
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
}

export function supprimer(db: DatabaseSync, id: string): boolean {
  const n = Number(db.prepare('DELETE FROM fleur_reponses WHERE id = ?').run(id).changes);
  if (n) compacter(db);
  return n > 0;
}

/** Efface les adresses : toutes, ou celles qui ont dépassé la durée annoncée. */
export function purgerEmails(db: DatabaseSync, quoi: 'toutes' | 'echues', maintenant = Date.now()): number {
  const limite = quoi === 'toutes' ? Number.MAX_SAFE_INTEGER : maintenant - CONSERVATION_EMAIL_JOURS * 86_400_000;
  const n = Number(
    db.prepare(`UPDATE fleur_reponses SET email = '' WHERE email <> '' AND cree_le < ?`).run(limite).changes,
  );
  if (n) compacter(db);
  return n;
}

export function csv(db: DatabaseSync): string {
  const lignes = db.prepare('SELECT * FROM fleur_reponses ORDER BY cree_le').all() as unknown as LigneFleur[];
  const cols = ['date', 'theme', 'langue', 'page', 'message', 'email', 'citable', 'statut'];
  const corps = lignes.map((l) => [
    new Date(l.cree_le).toISOString(), l.theme, l.langue, l.page, l.message, l.email, l.citable, l.statut,
  ]);
  return [cols, ...corps].map((c) => c.map(celluleCsv).join(',')).join('\r\n') + '\r\n';
}

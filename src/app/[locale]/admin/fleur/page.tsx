// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Admin « Fleur 2027 » : réponses à la question posée après le film du bilan.
 * Effectifs par pétale et par langue, mots reçus à trier, export et purge.
 */
import type { Metadata } from 'next';
import { getDb } from '@/lib/db';
import { LANGUES_FILM, REGLAGE_FILM, THEMES_FLEUR, filmEnCours, type ThemeFleur } from '@/lib/film-2026/film';
import { STATUTS_FLEUR, messages, synthese, type StatutFleur } from '@/lib/film-2026/store';
import { requireAdmin } from '@/lib/require-admin';
import { CONFIRMATION_PURGE } from '@/lib/sondage/purge';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin · Fleur 2027',
  robots: { index: false, follow: false },
};

const THEMES: Record<ThemeFleur, string> = {
  mobilite: 'Mobilité',
  logement: 'Logement',
  budget: 'Budget',
  emploi: 'Emploi',
  climat: 'Climat',
  securite: 'Sécurité',
  autre: 'Autre',
};
const STATUTS: Record<StatutFleur, string> = {
  a_lire: 'À lire',
  lu: 'Lu',
  a_citer: 'À citer',
  masque: 'Masqué',
};
const H2 = 'mb-4 font-mono text-xs uppercase tracking-[0.22em] text-neutral-600';
const CARTE = 'rounded-lg border border-neutral-200 bg-neutral-50 p-4';
const BOUTON = 'rounded-md border border-neutral-500 px-3 py-1.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-100';

const choisi = <T extends string>(v: string | undefined, liste: readonly T[]): T | undefined =>
  liste.find((x) => x === v);

export default async function AdminFleurPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; langue?: string; statut?: string; purge?: string }>;
}) {
  await requireAdmin();
  const q = await searchParams;
  const db = getDb();
  if (!db) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="text-3xl tracking-tight text-neutral-900">Fleur 2027</h1>
        <p role="alert" className="mt-4 text-sm text-neutral-800">
          Base SQLite non configurée sur cet environnement (DB_PATH absent) : rien à afficher.
        </p>
      </div>
    );
  }

  const filtres = {
    theme: choisi(q.theme, THEMES_FLEUR),
    langue: choisi(q.langue, LANGUES_FILM),
    statut: choisi(q.statut, STATUTS_FLEUR),
  };
  const s = synthese(db);
  const liste = messages(db, filtres);
  const max = Math.max(1, ...THEMES_FLEUR.map((t) => s.parTheme[t].total));
  const date = new Intl.DateTimeFormat('fr-BE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Brussels' });

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-10 border-b border-neutral-200 pb-6">
        <h1 className="text-3xl tracking-tight text-neutral-900">Fleur 2027</h1>
        <p className="mt-2 text-sm text-neutral-700">
          « Que faut-il suivre en 2027 ? », la question posée après le film.{' '}
          {filmEnCours() ? 'En cours' : 'Fermée'} : du {REGLAGE_FILM.debut} au {REGLAGE_FILM.fin} inclus.
        </p>
        {q.purge !== undefined && (
          <p role="status" className="mt-4 rounded border border-neutral-300 px-4 py-3 text-sm text-neutral-900">
            Adresses effacées : {Number(q.purge) || 0}.
          </p>
        )}
      </header>

      <section className="mb-10 grid gap-4 md:grid-cols-3">
        {([['Réponses', s.total], ['Mots reçus', s.messages], ['Mots à lire', s.aLire]] as const).map(([l, n]) => (
          <div key={l} className={CARTE}>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-600">{l}</p>
            <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-neutral-900">{n}</p>
          </div>
        ))}
      </section>

      <section className="mb-12">
        <h2 className={H2}>Les pétales</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th scope="col" className="py-1 pr-4">Thème</th>
                <th scope="col" className="w-1/2 py-1 pr-4">Réponses</th>
                {LANGUES_FILM.map((l) => (
                  <th key={l} scope="col" className="py-1 pr-4 uppercase">{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {THEMES_FLEUR.map((t) => (
                <tr key={t} className="border-t border-neutral-200">
                  <th scope="row" className="py-2 pr-4 text-left font-normal">{THEMES[t]}</th>
                  <td className="py-2 pr-4">
                    <span className="flex items-center gap-2">
                      <span className="w-10 text-right font-mono tabular-nums">{s.parTheme[t].total}</span>
                      <span
                        aria-hidden="true"
                        className="h-3 rounded bg-brand-700"
                        style={{ width: `${(s.parTheme[t].total / max) * 80}%` }}
                      />
                    </span>
                  </td>
                  {LANGUES_FILM.map((l) => (
                    <td key={l} className="py-2 pr-4 font-mono tabular-nums">{s.parTheme[t].parLangue[l]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="messages" className="mb-12">
        <h2 className={H2}>Les mots</h2>
        <form method="get" className="mb-6 flex flex-wrap items-end gap-3 text-sm">
          {(
            [
              ['theme', 'Thème', THEMES_FLEUR.map((t) => [t, THEMES[t]])],
              ['langue', 'Langue', LANGUES_FILM.map((l) => [l, l.toUpperCase()])],
              ['statut', 'Statut', STATUTS_FLEUR.map((x) => [x, STATUTS[x]])],
            ] as [keyof typeof filtres, string, [string, string][]][]
          ).map(([nom, libelle, options]) => (
            <label key={nom}>
              {libelle}
              <select
                name={nom}
                defaultValue={filtres[nom] ?? ''}
                className="mt-1 block rounded-md border border-neutral-500 bg-neutral-50 px-3 py-2"
              >
                <option value="">{nom === 'statut' ? 'Tous sauf masqués' : 'Tous'}</option>
                {options.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className={BOUTON}>Filtrer</button>
        </form>
        {liste.length === 0 ? (
          <p className="text-sm italic text-neutral-600">Aucun mot pour ce choix.</p>
        ) : (
          <ul className="space-y-4">
            {liste.map((m) => (
              <li key={m.id} className={CARTE}>
                <p className="text-xs text-neutral-600">
                  {date.format(m.cree_le)} · {THEMES[m.theme]} · {m.langue.toUpperCase()} · {m.page} ·{' '}
                  <strong className="text-neutral-900">{STATUTS[m.statut]}</strong>
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-neutral-900">{m.message}</p>
                <p className="mt-2 text-xs text-neutral-700">
                  {m.citable ? 'Accepte d’être cité' : 'Ne pas citer'}
                  {m.email && (
                    <>
                      {' · '}
                      <a href={`mailto:${m.email}`} className="text-brand-700 underline">{m.email}</a>
                    </>
                  )}
                </p>
                <form method="post" action="/api/admin/fleur/statut" className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={m.id} />
                  {Object.entries(filtres).map(([k, v]) => v && <input key={k} type="hidden" name={`filtre_${k}`} value={v} />)}
                  {STATUTS_FLEUR.filter((x) => x !== m.statut && (x !== 'a_citer' || m.citable)).map((x) => (
                    <button key={x} type="submit" name="action" value={x} className={BOUTON}>{STATUTS[x]}</button>
                  ))}
                  <button type="submit" name="action" value="supprimer" className={BOUTON}>
                    Supprimer pour de bon
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-12">
        <h2 className={H2}>Export CSV</h2>
        <form method="post" action="/api/admin/fleur/export">
          <button type="submit" className={BOUTON}>Exporter toutes les réponses (adresses comprises)</button>
        </form>
      </section>

      <section>
        <h2 className={H2}>Effacer les adresses</h2>
        <p className="mb-3 max-w-3xl text-sm text-neutral-700">
          Efface toutes les adresses e-mail et garde les réponses. Sans ce geste, chaque adresse s’efface seule après
          six mois. Irréversible.
        </p>
        <form method="post" action="/api/admin/fleur/purge" className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-neutral-900">
            Tapez {CONFIRMATION_PURGE} pour confirmer
            <input name="confirmation" type="text" autoComplete="off" required
              className="mt-1 block rounded-md border border-neutral-500 px-3 py-2 text-sm" />
          </label>
          <button type="submit" className={BOUTON}>Effacer les adresses</button>
        </form>
      </section>
    </div>
  );
}

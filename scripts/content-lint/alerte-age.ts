/**
 * scripts/content-lint/alerte-age.ts
 *
 * Rappel de l'alerte du haut de page (data/a-la-une.json).
 *
 * L'alerte n'a pas de date de fin : on l'éteint à la main (décision du
 * 13/12/2026). Pour qu'elle ne reste pas en ligne par oubli, ce contrôle
 * rappelle, à partir du 28e jour, qu'elle est toujours active.
 *
 * ⚑ UN RAPPEL NE FAIT JAMAIS ÉCHOUER : l'âge vient du temps qui passe, pas de
 * la PR. Seule une date « depuis » illisible ou future fait échouer : elle est
 * introduite par la PR qui l'écrit.
 * ⚑ JAMAIS MUET : le OK dit l'état de l'alerte et son âge.
 *
 * Usage :
 *   npx tsx scripts/content-lint/alerte-age.ts [--aujourdhui AAAA-MM-JJ]
 */
import fs from 'node:fs';
import path from 'node:path';
import { aujourdhuiBruxelles } from '../../src/lib/verification-due';
import { annotate, annotateWarning } from './annotate';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const FICHIER = path.resolve(__dirname, '..', '..', 'data', 'a-la-une.json');
const RAPPEL_JOURS = 28; // même valeur que ALERTE_RAPPEL_JOURS (src/lib/a-la-une.ts)

function main(): number {
  const i = process.argv.indexOf('--aujourdhui');
  const aujourdhui = i >= 0 ? process.argv[i + 1] : aujourdhuiBruxelles();

  let donnees: { dossier?: string; alerte?: { active?: boolean; depuis?: string } };
  try {
    donnees = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
  } catch (e) {
    const msg = `data/a-la-une.json illisible : ${(e as Error).message}`;
    console.error(`ÉCHEC : ${msg}`);
    annotate('Alerte du haut de page', msg, 'data/a-la-une.json');
    return 1;
  }

  const alerte = donnees.alerte;
  if (!alerte?.active) {
    console.log('OK : alerte du haut de page éteinte.');
    return 0;
  }

  const depuis = alerte.depuis ?? '';
  const t = Date.parse(`${depuis}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(depuis) || Number.isNaN(t)) {
    const msg = `alerte.depuis illisible (« ${depuis} »), attendu AAAA-MM-JJ.`;
    console.error(`ÉCHEC : ${msg}`);
    annotate('Alerte du haut de page', msg, 'data/a-la-une.json');
    return 1;
  }
  const age = Math.floor((Date.parse(`${aujourdhui}T00:00:00Z`) - t) / 86_400_000);
  if (age < 0) {
    const msg = `alerte.depuis (${depuis}) est dans le futur au ${aujourdhui}.`;
    console.error(`ÉCHEC : ${msg}`);
    annotate('Alerte du haut de page', msg, 'data/a-la-une.json');
    return 1;
  }

  if (age >= RAPPEL_JOURS) {
    const msg =
      `l'alerte du haut de page (dossier « ${donnees.dossier} ») est en ligne depuis ${age} jours (${depuis}). ` +
      'Toujours d\'actualité ? Sinon, « active »: false dans data/a-la-une.json.';
    console.log(`Rappel (avertissement, ne bloque pas) : ${msg}`);
    annotateWarning('Alerte du haut de page', msg, 'data/a-la-une.json');
    return 0;
  }
  console.log(
    `OK : alerte du haut de page active depuis ${age} jour(s) (${depuis}), rappel au ${RAPPEL_JOURS}e jour.`,
  );
  return 0;
}

process.exit(main());

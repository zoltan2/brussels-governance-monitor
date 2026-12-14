/**
 * scripts/bilan-pret.ts
 *
 * Contrôle de publication du bilan 2026 (page /bilan/2026). Imprime chaque
 * identifiant encore marqué `provisoire` dans data/bilan-2026.json et sort en
 * code 1 s'il en reste, 0 sinon. À lancer avant la fusion de publication.
 *
 * Usage : npm run bilan:pret
 */

import { donneesProvisoires, getBilan } from '../src/lib/bilan-2026';

const provisoires = donneesProvisoires(getBilan());

if (provisoires.length > 0) {
  console.error(`Bilan 2026 : ${provisoires.length} donnée(s) encore provisoire(s) dans data/bilan-2026.json :`);
  for (const id of provisoires) console.error(`  - ${id}`);
  process.exit(1);
}

console.log('Bilan 2026 : aucune donnée provisoire, la page peut être publiée.');

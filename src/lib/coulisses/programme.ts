// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Envoi programmé des coulisses (Zoltán, 30 novembre 2026 : « j'aurais aimé ne
 * plus devoir m'en occuper »). Dans l'admin, Zoltán programme le rendez-vous
 * après un essai ; le jour venu, la tâche du serveur (/api/cron/coulisses-envoi)
 * l'envoie elle-même, avec les mêmes garde-fous que le bouton :
 * jour du rendez-vous, contenu complet, essai sur le contenu EXACT qui part.
 *
 * La programmation vaut pour un contenu précis (son empreinte) : modifier un
 * texte, la bienvenue, ou franchir la clôture du sondage la rend caduque. Le
 * jour venu, une programmation caduque n'envoie RIEN et alerte Zoltán.
 */
import type { Contenu } from './envoi';
import { contenuIncomplet } from './envoi';
import { estJourDEnvoi, premierJeudi } from './calendrier';
import { jourABruxelles } from '@/lib/jours-ecoules';
import type { Rapport } from './envoi';

/**
 * Heure du timer VPS bgm-cron-coulisses-envoi (bgm-ops/deploy/cron), heure de
 * Bruxelles. Les deux doivent rester d'accord : passé cette heure le jour même,
 * la tâche a déjà tourné et une programmation ne partirait plus.
 */
export const HEURE_ENVOI = 9;

function heureABruxelles(d: Date): number {
  return Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Brussels' }).format(d));
}

/** Null si le rendez-vous `mois` peut encore être programmé, sinon la raison. */
export function refusProgrammation(mois: string, maintenant: Date): string | null {
  const aujourdhui = jourABruxelles(maintenant);
  const jour = premierJeudi(mois);
  if (aujourdhui > jour) return 'Rendez-vous passé : rien à programmer.';
  if (aujourdhui === jour && heureABruxelles(maintenant) >= HEURE_ENVOI) {
    return `Trop tard pour programmer (envoi programmé à ${HEURE_ENVOI} h) : envoyer à la main.`;
  }
  return null;
}

export type Decision =
  | { action: 'rien'; raison: string }
  | { action: 'envoyer' }
  | { action: 'alerter'; raison: string };

/** Que faire, ce jour-là, du rendez-vous `c` ? Fonction pure, sans effet. */
export function decisionProgrammee(c: Contenu | null, maintenant: Date): Decision {
  if (!c) return { action: 'rien', raison: 'aucun rendez-vous ce mois-ci' };
  const n = c.numero;
  if (!n.programmeEmpreinte) return { action: 'rien', raison: 'non programmé' };
  if (!n.mois || !estJourDEnvoi(n.mois, maintenant)) return { action: 'rien', raison: 'pas le jour du rendez-vous' };
  if (n.etat !== 'brouillon') return { action: 'rien', raison: `déjà ${n.etat}` };
  if (n.programmeEmpreinte !== c.empreinte) {
    return {
      action: 'alerter',
      raison: 'Le contenu a changé depuis la programmation (édition, bienvenue ou clôture du sondage). Refaire un essai, puis programmer ou envoyer à la main.',
    };
  }
  if (n.essaiEmpreinte !== c.empreinte) {
    return { action: 'alerter', raison: 'L’essai ne porte plus sur le contenu actuel. Refaire un essai, puis envoyer à la main.' };
  }
  const raison = contenuIncomplet(c);
  if (raison) return { action: 'alerter', raison };
  return { action: 'envoyer' };
}

/** Texte du mail de compte rendu envoyé à Zoltán après un envoi programmé. */
export function texteCompteRendu(r: Rapport): string {
  const envoyes = Object.entries(r.envoyes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `  ${k} : ${v}`);
  const total = Object.values(r.envoyes).reduce((s, v) => s + v, 0);
  return [
    r.erreurs.length === 0 ? 'Envoi programmé terminé.' : 'Envoi programmé INTERROMPU : voir les erreurs ci-dessous.',
    '',
    `Mails partis : ${total}`,
    ...envoyes,
    r.incertains ? `Issue inconnue (à vérifier dans Resend, jamais renvoyés) : ${r.incertains}` : '',
    r.refusesParResend ? `Refusés par Resend : ${r.refusesParResend}` : '',
    ...(r.avertissements.length ? ['', 'Avertissements :', ...r.avertissements.map((a) => `- ${a}`)] : []),
    ...(r.erreurs.length ? ['', 'Erreurs :', ...r.erreurs.map((e) => `- ${e}`)] : []),
    '',
    'Rapport complet : /fr/admin/coulisses',
  ]
    .filter((l, i, t) => l !== '' || (i > 0 && t[i - 1] !== ''))
    .join('\n');
}

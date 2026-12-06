// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Garde contre le double envoi du digest.
 *
 * Incident du 06/12/2026 : le digest w49 a été programmé deux fois chez Resend,
 * à 21:22 puis à 21:24 (139 mails chacun). La première demande d'approbation a
 * duré environ 100 s, la limite de Cloudflare : l'écran a affiché une erreur
 * alors que les mails partaient, et une seconde demande est arrivée avant que
 * `sent: true` soit écrit dans le dépôt. Rien ne l'arrêtait.
 *
 * Deux protections, indépendantes :
 *
 *  1. Un verrou en mémoire, partagé par la route d'approbation et la route de
 *     secours du lundi. L'application tourne dans un seul conteneur : une
 *     seconde demande pendant que la première prépare ou remet les lots est
 *     refusée tout de suite. Il est pris AVANT de lire `pending-digest.json`,
 *     pour qu'une demande qui l'obtient lise l'état écrit par la précédente.
 *     Il ne survit pas à un redémarrage : c'est le rôle de la seconde
 *     protection.
 *  2. Une clé d'idempotence par lot, transmise à Resend. Resend la garde 24 h :
 *     un second envoi du même lot dans ce délai est refusé par Resend, même
 *     après un redémarrage, et même s'il vient de la route de secours du lundi
 *     (7 h UTC, moins de 24 h après une approbation du dimanche soir). La clé
 *     ne dépend donc pas de l'horaire : programmé ou immédiat, c'est le même
 *     lot.
 *     Les jetons de désinscription changent à chaque génération, donc le
 *     contenu diffère : Resend répond alors par une erreur au lieu d'envoyer.
 *
 * Le renvoi volontaire (`resend: true`) reçoit une clé unique, sinon Resend le
 * bloquerait pendant 24 h.
 */

/** Verrou commun aux deux routes qui remettent le digest à Resend. */
export const VERROU_DIGEST = 'digest';

const enCours = new Set<string>();

/** Prend le verrou. Rend `false` si un envoi le tient déjà. */
export function reserverEnvoi(cle: string): boolean {
  if (enCours.has(cle)) return false;
  enCours.add(cle);
  return true;
}

/** Rend le verrou, à appeler dans un `finally`. */
export function libererEnvoi(cle: string): void {
  enCours.delete(cle);
}

/**
 * Clé d'idempotence d'un lot : stable pour une même semaine et un même rang de
 * lot, quelle que soit la route qui l'envoie. `renvoi` porte un identifiant
 * unique pour un renvoi volontaire. Resend accepte 256 caractères au plus.
 */
export function cleIdempotenceLot(semaine: string, rang: number, renvoi?: string): string {
  const parties = ['digest', semaine, `lot${rang}`];
  if (renvoi) parties.push(`renvoi-${renvoi}`);
  return parties.join(':');
}

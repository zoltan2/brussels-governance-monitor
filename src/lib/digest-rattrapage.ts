// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Rattrapage du digest pour les abonnés arrivés entre l'approbation et l'envoi.
 *
 * Le digest est approuvé le dimanche soir. À cet instant, l'approbation lit la
 * liste des abonnés chez Resend et y programme un mail par personne pour le
 * lundi 8 h. Quelqu'un qui confirme son inscription dans la nuit n'est pas dans
 * ce lot, et Resend ne permet pas d'ajouter un destinataire à un lot programmé.
 * Cas réel le 21/12/2026 : inscription confirmée à 6 h 55, digest w51 approuvé
 * la veille à 21 h 35.
 *
 * L'approbation note donc dans `pending-digest.json` l'heure où elle a lu la
 * liste (`listeLueA`) et l'heure d'envoi (`envoiPrevuA`). Le lundi à 8 h, la
 * route `api/cron/digest` envoie le même digest aux contacts créés entre les
 * deux. Le contact n'est créé chez Resend qu'au clic de confirmation
 * (`api/confirm`) : sa date de création est bien celle de l'inscription
 * effective.
 *
 * Aucune adresse n'est écrite dans le fichier, qui est dans le dépôt public :
 * seules deux heures et un compte.
 */

/** Au-delà, le digest suivant est préparé : on ne rattrape plus l'ancien. */
const FENETRE_APRES_MS = 6 * 24 * 60 * 60 * 1000;

/**
 * Lit une date de Resend. La liste des contacts la rend sous la forme
 * `2026-12-21 05:55:46.809323+00`, que `Date.parse` ne garantit pas de lire.
 */
export function dateDeResend(valeur: string | undefined): number | null {
  if (!valeur) return null;
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/.exec(
    valeur.trim(),
  );
  if (!m) return null;
  const ms = (m[3] ?? '').padEnd(3, '0').slice(0, 3);
  let fuseau = m[4] ?? 'Z';
  if (fuseau !== 'Z') {
    const signeHeures = fuseau.slice(0, 3);
    const minutes = fuseau.slice(3).replace(':', '') || '00';
    fuseau = `${signeHeures}:${minutes}`;
  }
  const t = Date.parse(`${m[1]}T${m[2]}.${ms}${fuseau}`);
  return Number.isNaN(t) ? null : t;
}

/**
 * Les contacts confirmés strictement après la lecture de la liste et au plus
 * tard à l'heure d'envoi. Un contact sans date lisible est écarté : mieux vaut
 * un oubli signalé qu'un second exemplaire dans la boîte d'un abonné.
 */
export function contactsARattraper<T extends { createdAt?: string }>(
  contacts: T[],
  listeLueA: string,
  envoiA: string,
): T[] {
  const debut = Date.parse(listeLueA);
  const fin = Date.parse(envoiA);
  return contacts.filter((c) => {
    const t = dateDeResend(c.createdAt);
    return t !== null && t > debut && t <= fin;
  });
}

export interface EtatRattrapage {
  sent?: boolean;
  listeLueA?: string;
  envoiPrevuA?: string;
  rattrapage?: { jusqua: string; envoyes: number; faitA: string };
}

export type Decision =
  | { rattraper: true; depuis: string; jusqua: string }
  | { rattraper: false; raison: string };

/**
 * Quelle tranche de contacts rattraper maintenant.
 *
 * La tranche va du dernier instant déjà couvert (la lecture de la liste, puis
 * la fin du rattrapage précédent) jusqu'à maintenant, sans dépasser l'heure
 * d'envoi. Elle ne dépend donc pas de l'heure exacte du passage : l'été, le
 * timer (8 h à Bruxelles, 6 h UTC) passe une heure AVANT le lot programmé à
 * 7 h UTC par `getNextMonday8CET` ; la tranche s'arrête alors à 6 h UTC, et un
 * passage manuel plus tard couvre le reste sans doublon.
 */
export function decisionRattrapage(digest: EtatRattrapage, maintenant: Date): Decision {
  if (!digest.sent) return { rattraper: false, raison: 'Digest pas encore parti' };
  if (!digest.listeLueA || !digest.envoiPrevuA) {
    return { rattraper: false, raison: 'Heure de lecture de la liste non notée à l’approbation' };
  }
  const envoi = Date.parse(digest.envoiPrevuA);
  const depuisIso = digest.rattrapage?.jusqua ?? digest.listeLueA;
  const depuis = Date.parse(depuisIso);
  if (Number.isNaN(envoi) || Number.isNaN(depuis)) {
    return { rattraper: false, raison: 'Heures illisibles dans pending-digest.json' };
  }
  const t = maintenant.getTime();
  if (t > envoi + FENETRE_APRES_MS) return { rattraper: false, raison: 'Fenêtre de rattrapage passée' };
  const jusqua = Math.min(t, envoi);
  if (jusqua <= depuis) return { rattraper: false, raison: 'Rien de nouveau à couvrir' };
  return { rattraper: true, depuis: new Date(depuis).toISOString(), jusqua: new Date(jusqua).toISOString() };
}

/** Une clé par semaine et par contact : Resend refuse le second envoi pendant 24 h. */
export function cleIdempotenceRattrapage(semaine: string, contactId: string): string {
  return ['digest', semaine, 'rattrapage', contactId].join(':');
}

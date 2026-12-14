// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { clientIp } from '@/lib/client-ip';
import { getResend, EMAIL_FROM, resendCall } from '@/lib/resend';
import { adresseAlertes } from '@/lib/adresse-alertes';

// Simple in-memory rate limiter for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/** Plafond dur de la carte : au-dela, on evince les entrees les plus anciennes. */
const MAX_ENTREES = 10_000;

/**
 * Lecture SEULE de l'etat du limiteur : elle ne compte rien.
 *
 * L'ancienne version incrementait ici, donc AVANT toute verification de mot de
 * passe, et comptait donc aussi les connexions reussies : apres cinq connexions
 * legitimes en quinze minutes, l'administrateur se bloquait lui-meme.
 */
function isRateLimited(ip: string): boolean {
  const entry = loginAttempts.get(ip);
  if (!entry || Date.now() > entry.resetAt) return false;
  return entry.count >= MAX_ATTEMPTS;
}

/**
 * Compte un ECHEC, et seulement un echec.
 *
 * La carte n'etait jamais purgee : un `set` sans `delete` correspondant. Une
 * entree ne disparaissait que si la MEME adresse revenait apres expiration.
 * Avec des adresses distinctes — un prefixe IPv6 /64 en fournit autant qu'on
 * veut — chaque tentative laissait une centaine d'octets a jamais, jusqu'a
 * saturer le tas du conteneur : un deni de service a cout nul (audit 21/09).
 */
function compterEchec(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count++;
  }

  if (loginAttempts.size <= MAX_ENTREES) return;
  for (const [cle, valeur] of loginAttempts) {
    if (valeur.resetAt < now) loginAttempts.delete(cle);
  }
  // La purge ci-dessus ne libere que des entrees expirees : sous un flot
  // d'adresses neuves, elle peut ne rien liberer. D'ou un plafond dur.
  if (loginAttempts.size > MAX_ENTREES) {
    const parExpiration = [...loginAttempts.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt);
    for (const [cle] of parExpiration.slice(0, loginAttempts.size - MAX_ENTREES)) {
      loginAttempts.delete(cle);
    }
  }
}

/**
 * PLAFOND GLOBAL DES ÉCHECS, TOUTES ADRESSES CONFONDUES (check final du 13/12/2026).
 *
 * Le limiteur ci-dessus compte par adresse : un bloc IPv6 /64 en fournit
 * autant qu'on veut, et la règle Cloudflare de l'offre gratuite compte aussi
 * par adresse (10 s au plus). Ce plafond ne regarde pas l'adresse : au-delà de
 * GLOBAL_MAX échecs dans la fenêtre, TOUTE tentative est refusée jusqu'à la fin
 * de la fenêtre, bon mot de passe compris, et une alerte part une seule fois.
 *
 * Le prix assumé : un attaquant peut fermer l'admin pendant une heure. Avec un
 * seul administrateur, c'est préférable à des essais sans limite. Un redémarrage
 * du conteneur remet le compteur à zéro.
 */
export const GLOBAL_MAX = 30;
export const GLOBAL_WINDOW_MS = 60 * 60 * 1000; // 1 heure
let echecsGlobaux: number[] = [];
let alerteEnvoyeeJusqua = 0;

function echecsRecents(now: number): number {
  echecsGlobaux = echecsGlobaux.filter((t) => now - t < GLOBAL_WINDOW_MS);
  return echecsGlobaux.length;
}

function plafondGlobalAtteint(now: number): boolean {
  return echecsRecents(now) >= GLOBAL_MAX;
}

/** Remise à zéro, pour les tests seulement. */
export function _reinitialiserPlafondGlobal(): void {
  echecsGlobaux = [];
  alerteEnvoyeeJusqua = 0;
  loginAttempts.clear();
}

function compterEchecGlobal(now: number): void {
  echecsGlobaux.push(now);
  if (echecsRecents(now) < GLOBAL_MAX || now < alerteEnvoyeeJusqua) return;
  alerteEnvoyeeJusqua = now + GLOBAL_WINDOW_MS;
  console.error(`[auth] plafond global atteint : ${GLOBAL_MAX} échecs de connexion en une heure, admin fermée`);
  const destinataire = adresseAlertes();
  if (!destinataire || !process.env.RESEND_API_KEY) return;
  // Sans attendre : la réponse de connexion ne dépend pas de l'envoi.
  void resendCall(() =>
    getResend().emails.send({
      from: EMAIL_FROM,
      to: destinataire,
      subject: '[BGM] Connexion admin fermée : trop d\'échecs',
      text: [
        `${GLOBAL_MAX} échecs de connexion à l'admin en moins d'une heure, toutes adresses confondues.`,
        "Toute connexion est refusée jusqu'à la fin de la fenêtre d'une heure, y compris avec le bon mot de passe.",
        'Pour rouvrir plus tôt : redémarrer le conteneur bgm-app.',
        'Les adresses en cause sont dans les journaux du conteneur ([auth] échec de connexion).',
      ].join('\n'),
      tags: [{ name: 'type', value: 'alerte-connexion' }],
    }),
  ).catch((e) => console.error('[auth] alerte du plafond global non envoyée', e));
}

export interface AdminConnecte {
  id: string;
  email: string;
  name: string;
}

/** Durée plancher de toute tentative, succès comme échec. Choisie au-dessus du
 *  pire chemin réel — un `bcrypt.compare` au coût 10 — pour qu'aucune branche ne
 *  puisse être distinguée à la durée. */
const PLANCHER_MS = 600;

async function rendreAprèsPlancher<T>(valeur: T, depuis: number): Promise<T> {
  const reste = PLANCHER_MS - (Date.now() - depuis);
  if (reste > 0) await new Promise((r) => setTimeout(r, reste));
  return valeur;
}

/**
 * PAS DE LEURRE, PAS DE BRANCHE : on fait TOUJOURS le `bcrypt.compare`.
 *
 * La version précédente retournait avant toute vérification quand l'adresse ne
 * correspondait pas. Un leurre au mauvais algorithme n'aurait rien corrigé — le
 * hash de BGM est un bcrypt, dont le coût est inscrit dans le hash lui-même.
 * Comparer contre le hash RÉEL, quelle que soit l'adresse, égalise les durées
 * par construction et ne peut pas se désynchroniser d'un paramètre.
 */
export async function authorizeAdmin(
  email: string | undefined,
  password: string | undefined,
  ip: string,
): Promise<AdminConnecte | null> {
  const debut = Date.now();

  /* LE LIMITEUR EXISTANT NE CHANGE PAS — sa fenêtre de quinze minutes est
     correcte. Ce qui change, c'est l'IP qu'on lui donne.

     DÉFENSE EN PROFONDEUR, ET NON FERMETURE D'UNE FAILLE VIVANTE. La lecture
     précédente prenait la PREMIÈRE valeur de `x-forwarded-for`. Derrière notre
     Caddy, qui réécrit l'en-tête avec `{client_ip}` — une valeur unique — la
     première valait la dernière, et le comptage était déjà juste. Ce qui
     change : `clientIp` reste correct le jour où cette configuration bougerait,
     puisque le comportement par défaut de Caddy est d'AJOUTER au lieu de
     remplacer, et qu'alors la première valeur serait celle du client. */
  if (isRateLimited(ip) || plafondGlobalAtteint(Date.now())) return rendreAprèsPlancher(null, debut);

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminEmail || !adminHash) {
    console.error('[auth] ADMIN_EMAIL ou ADMIN_PASSWORD_HASH absente : connexion impossible');
    return rendreAprèsPlancher(null, debut);
  }

  const emailOk = email === adminEmail;
  const motDePasseOk = await bcrypt.compare(password ?? '', adminHash);

  if (!emailOk || !motDePasseOk) {
    compterEchec(ip);
    compterEchecGlobal(Date.now());
    console.warn(`[auth] échec de connexion depuis ${ip}`);
    return rendreAprèsPlancher(null, debut);
  }
  console.info(`[auth] connexion réussie depuis ${ip}`);
  return rendreAprèsPlancher({ id: '1', email: adminEmail, name: 'Admin' }, debut);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, request) {
        return authorizeAdmin(
          credentials?.email as string | undefined,
          credentials?.password as string | undefined,
          clientIp(request?.headers ?? new Headers()),
        );
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  trustHost: true,
});

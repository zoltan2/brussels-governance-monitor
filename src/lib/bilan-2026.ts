// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bilan 2026 (« Bruxelles, 2026 », page /bilan/2026).
 *
 * Les faits et chiffres sont FIGÉS dans `data/bilan-2026.json`, dans les quatre
 * langues : un bilan est daté, et des chiffres recalculés après coup
 * contrediraient la note de méthode. Les libellés fixes de l'interface sont dans
 * `messages/*.json`, clé `bilan2026`.
 *
 * Une donnée non vérifiée porte `provisoire: true` : la page reste alors hors
 * index et hors sitemap, le bandeau d'accueil ne s'affiche pas, et
 * `npm run bilan:pret` échoue (scripts/bilan-pret.ts).
 */

import donnees from '../../data/bilan-2026.json';
import { routing } from '../i18n/routing';

export type Langue = 'fr' | 'nl' | 'en' | 'de';
export type Texte = Record<Langue, string>;

export interface Source {
  libelle: string;
  url: string;
  confiance: 'official' | 'estimated' | 'unconfirmed';
}

export interface Fait {
  id: string;
  etiquette: Texte;
  valeur: Texte;
  phrase: Texte;
  /** Précision de méthode, sous la phrase (tuile « grand » seulement). */
  note?: Texte;
  source: Source;
  /** Chemin interne sans langue, sous sa forme de clé de `routing.pathnames` (`/communes`, `/domains/climate`). */
  lien?: string;
  grand?: boolean;
  provisoire?: boolean;
}

export interface Echeance {
  id: string;
  /** Date ISO (AAAA-MM-JJ) ; vide seulement tant que l'échéance est provisoire. */
  date: string;
  titre: Texte;
  source: Source;
  provisoire?: boolean;
}

export interface Bilan {
  ouverture: {
    serment: { date: string; source: Source; provisoire?: boolean };
    lancement: string;
    chiffres: Fait[];
  };
  faits: Fait[];
  projet: {
    visites: { mois: string; visites: number }[];
    depart: string;
    arrivee: string;
    chiffres: Fait[];
  };
  echeances: Echeance[];
}

export const LANGUES: readonly Langue[] = ['fr', 'nl', 'en', 'de'];

/** Date de publication (avancée du 24 au 22/12/2026 par Zoltán, avec le film) : `lastModified` du sitemap. */
export const BILAN_2026_PUBLICATION = '2026-12-22';

/** Dernier jour du bandeau d'accueil (inclus). */
export const BILAN_2026_FIN_BANDEAU = '2027-01-31';

/**
 * Le bandeau d'accueil s'affiche du jour de publication au 31 janvier 2027
 * inclus, et jamais tant qu'une donnée reste provisoire. `aujourdhui` en
 * AAAA-MM-JJ (comparaison de chaînes ISO).
 */
export function bandeauVisible(aujourdhui: string, provisoires: string[]): boolean {
  return provisoires.length === 0 && aujourdhui >= BILAN_2026_PUBLICATION && aujourdhui <= BILAN_2026_FIN_BANDEAU;
}

/** Période du vœu de nouvel an dans le bandeau (bornes incluses). */
export const VOEUX_2027_DEBUT = '2027-01-01';
export const VOEUX_2027_FIN = '2027-01-15';

/** Le bandeau s'ouvre sur « Bonne année 2027 ! » pendant la première quinzaine de janvier. */
export function voeuxVisibles(aujourdhui: string): boolean {
  return aujourdhui >= VOEUX_2027_DEBUT && aujourdhui <= VOEUX_2027_FIN;
}

/** Date du jour à Bruxelles, en AAAA-MM-JJ. */
export function jourABruxelles(maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(maintenant);
}

const LOCALES_NOMBRES: Record<Langue, string> = {
  fr: 'fr-BE',
  nl: 'nl-BE',
  en: 'en-GB',
  de: 'de-BE',
};

export function localeIntl(langue: Langue): string {
  return LOCALES_NOMBRES[langue];
}

export function estLangue(v: string): v is Langue {
  return (LANGUES as readonly string[]).includes(v);
}

/** Hausse en pourcentage, arrondie à l'unité. */
export function hausseEnPourcent(depart: number, arrivee: number): number {
  return Math.round(((arrivee - depart) / depart) * 100);
}

/** Hausse signée à la manière de la langue : `+158 %` (fr, de), `+158%` (nl, en). */
export function formatHausse(pourcent: number, locale: Langue): string {
  return new Intl.NumberFormat(LOCALES_NOMBRES[locale], {
    style: 'percent',
    signDisplay: 'always',
    maximumFractionDigits: 0,
  }).format(pourcent / 100);
}

/** Mois `AAAA-MM` en toutes lettres (`février`, `Februar`) ou abrégé. */
export function nomDuMois(mois: string, locale: Langue, format: 'long' | 'short' = 'long'): string {
  const [a, m] = mois.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALES_NOMBRES[locale], { month: format, timeZone: 'UTC' }).format(
    new Date(Date.UTC(a, m - 1, 15)),
  );
}

/** En français, le premier du mois s'écrit « 1er » ; `Intl` rend « 1 ». */
function premierDuMois(texte: string, locale: Langue): string {
  return locale === 'fr' ? texte.replace(/^1(?=\s)/, '1er') : texte;
}

/** Jour `AAAA-MM-JJ` sans l'année : `14 février`, `14. Februar`. */
export function jourEtMois(jour: string, locale: Langue): string {
  const [a, m, j] = jour.split('-').map(Number);
  return premierDuMois(
    new Intl.DateTimeFormat(LOCALES_NOMBRES[locale], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(a, m - 1, j)),
    ),
    locale,
  );
}

/** Jour `AAAA-MM-JJ` complet : `14 février 2027`. */
export function dateComplete(jour: string, locale: Langue): string {
  const [a, m, j] = jour.split('-').map(Number);
  const texte = new Intl.DateTimeFormat(LOCALES_NOMBRES[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(a, m - 1, j)));
  return premierDuMois(texte, locale);
}

/** Nombre à la manière de la langue (fr-BE : espace insécable fine). */
export function formatNombre(n: number, locale: Langue): string {
  return n.toLocaleString(LOCALES_NOMBRES[locale]);
}

// ---------------------------------------------------------------- validation --

const ISO_JOUR = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MOIS = /^\d{4}-\d{2}$/;
const CONFIANCES = ['official', 'estimated', 'unconfirmed'];

class BilanInvalide extends Error {
  constructor(chemin: string, raison: string) {
    super(`data/bilan-2026.json : ${chemin} ${raison}`);
    this.name = 'BilanInvalide';
  }
}

function objet(v: unknown, chemin: string): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new BilanInvalide(chemin, 'doit être un objet');
  return v as Record<string, unknown>;
}

function liste(v: unknown, chemin: string): unknown[] {
  if (!Array.isArray(v)) throw new BilanInvalide(chemin, 'doit être une liste');
  return v;
}

function chaine(v: unknown, chemin: string): string {
  if (typeof v !== 'string') throw new BilanInvalide(chemin, 'doit être une chaîne');
  if (v.includes('—')) throw new BilanInvalide(chemin, 'contient un tiret long (—)');
  return v;
}

function texte(v: unknown, chemin: string): void {
  const o = objet(v, chemin);
  for (const l of LANGUES) {
    const s = chaine(o[l], `${chemin}.${l}`);
    if (!s.trim()) throw new BilanInvalide(`${chemin}.${l}`, 'est vide');
  }
}

function source(v: unknown, chemin: string): void {
  const o = objet(v, chemin);
  if (!chaine(o.libelle, `${chemin}.libelle`).trim()) throw new BilanInvalide(`${chemin}.libelle`, 'est vide');
  if (!/^https:\/\/\S+$/.test(chaine(o.url, `${chemin}.url`))) {
    throw new BilanInvalide(`${chemin}.url`, 'doit commencer par https://');
  }
  if (!CONFIANCES.includes(o.confiance as string)) {
    throw new BilanInvalide(`${chemin}.confiance`, `doit valoir ${CONFIANCES.join(', ')}`);
  }
}

function fait(v: unknown, chemin: string): void {
  const o = objet(v, chemin);
  if (!chaine(o.id, `${chemin}.id`).trim()) throw new BilanInvalide(`${chemin}.id`, 'est vide');
  texte(o.etiquette, `${chemin}.etiquette`);
  texte(o.valeur, `${chemin}.valeur`);
  texte(o.phrase, `${chemin}.phrase`);
  source(o.source, `${chemin}.source`);
  if (o.lien !== undefined) lienLocalise(chaine(o.lien, `${chemin}.lien`), 'fr');
}

/** Valide la forme du bilan ; lève une erreur qui nomme le champ fautif. */
export function validerBilan(v: unknown): Bilan {
  const racine = objet(v, '(racine)');

  const ouverture = objet(racine.ouverture, 'ouverture');
  const serment = objet(ouverture.serment, 'ouverture.serment');
  if (!ISO_JOUR.test(chaine(serment.date, 'ouverture.serment.date'))) {
    throw new BilanInvalide('ouverture.serment.date', 'doit être une date AAAA-MM-JJ');
  }
  source(serment.source, 'ouverture.serment.source');
  if (!ISO_JOUR.test(chaine(ouverture.lancement, 'ouverture.lancement'))) {
    throw new BilanInvalide('ouverture.lancement', 'doit être une date AAAA-MM-JJ');
  }
  liste(ouverture.chiffres, 'ouverture.chiffres').forEach((f, i) => fait(f, `ouverture.chiffres[${i}]`));

  const faits = liste(racine.faits, 'faits');
  faits.forEach((f, i) => fait(f, `faits[${i}]`));

  const projet = objet(racine.projet, 'projet');
  const visites = liste(projet.visites, 'projet.visites');
  const mois = visites.map((p, i) => {
    const o = objet(p, `projet.visites[${i}]`);
    const m = chaine(o.mois, `projet.visites[${i}].mois`);
    if (!ISO_MOIS.test(m)) throw new BilanInvalide(`projet.visites[${i}].mois`, 'doit être un mois AAAA-MM');
    if (typeof o.visites !== 'number' || !Number.isInteger(o.visites) || o.visites < 0) {
      throw new BilanInvalide(`projet.visites[${i}].visites`, 'doit être un entier positif');
    }
    return m;
  });
  for (const borne of ['depart', 'arrivee'] as const) {
    if (!mois.includes(chaine(projet[borne], `projet.${borne}`))) {
      throw new BilanInvalide(`projet.${borne}`, 'doit être un mois de projet.visites');
    }
  }
  liste(projet.chiffres, 'projet.chiffres').forEach((f, i) => fait(f, `projet.chiffres[${i}]`));

  liste(racine.echeances, 'echeances').forEach((e, i) => {
    const o = objet(e, `echeances[${i}]`);
    chaine(o.id, `echeances[${i}].id`);
    const date = chaine(o.date, `echeances[${i}].date`);
    if (!o.provisoire && !ISO_JOUR.test(date)) {
      throw new BilanInvalide(`echeances[${i}].date`, 'doit être une date AAAA-MM-JJ (vide admis seulement si provisoire)');
    }
    texte(o.titre, `echeances[${i}].titre`);
    source(o.source, `echeances[${i}].source`);
  });

  return v as Bilan;
}

let cache: Bilan | null = null;

/** Le bilan, lu et validé une fois. */
export function getBilan(): Bilan {
  if (!cache) cache = validerBilan(donnees as unknown);
  return cache;
}

/** Identifiants encore marqués `provisoire` (le serment compte sous l'identifiant `serment`). */
export function donneesProvisoires(b: Bilan): string[] {
  const ids: string[] = [];
  if (b.ouverture.serment.provisoire) ids.push('serment');
  for (const f of [...b.ouverture.chiffres, ...b.faits, ...b.projet.chiffres]) {
    if (f.provisoire) ids.push(f.id);
  }
  for (const e of b.echeances) if (e.provisoire) ids.push(e.id);
  return ids;
}

// ------------------------------------------------------------------- liens --

/**
 * Chemin interne localisé : `/communes` → `/nl/gemeenten`, `/domains/climate` →
 * `/fr/domaines/climate`. Lit `routing.pathnames`, comme next-intl. Les slugs
 * localisés des dossiers (`localizedSlugs`) ne sont pas traduits ici : un lien
 * de dossier garde son slug canonique, que la page de dossier sert dans les
 * quatre langues.
 */
export function lienLocalise(lien: string, locale: Langue): string {
  const table = routing.pathnames as Record<string, string | Record<string, string>>;
  const local = (cle: string) => {
    const e = table[cle];
    return typeof e === 'string' ? e : e[locale];
  };
  if (table[lien]) {
    const p = local(lien);
    return p === '/' ? `/${locale}` : `/${locale}${p}`;
  }
  const m = lien.match(/^(\/[^/]+)\/([^/]+)$/);
  if (m && table[`${m[1]}/[slug]`]) {
    return `/${locale}${local(`${m[1]}/[slug]`).replace('[slug]', m[2])}`;
  }
  throw new Error(`Bilan 2026 : chemin inconnu du routage : ${lien}`);
}

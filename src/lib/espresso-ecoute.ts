// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * L'écoute de la page Bruxelles Espresso : UN seul son, partagé par la tasse
 * géante, les petites tasses du comptoir et le petit lecteur du bas.
 *
 * L'élément audio est créé au premier clic, jamais avant : aucune requête ne
 * part sans geste du lecteur. La mémoire des écoutes reste dans ce navigateur
 * (`localStorage`), rien n'est envoyé.
 */
import { useSyncExternalStore } from 'react';
import { track } from './analytics';
import { ID_BANDE_ANNONCE, type Piste } from './espresso-bande-annonce';

export type Etat = 'repos' | 'attente' | 'lecture' | 'pause' | 'fini' | 'erreur';
export type Instant = { etat: Etat; temps: number; duree: number };

// --- Mémoire des écoutes ---------------------------------------------------

export const CLE_MEMOIRE = 'bgm-espresso';
const MEMOIRE_MAX = 100;
/** `t` : secondes entendues. `fini` : écouté jusqu'au bout au moins une fois. */
export type Memoire = Record<string, { t: number; fini: boolean }>;

/** Une mémoire abîmée ou d'un autre format vaut une mémoire vide, entrée par entrée. */
export function lireMemoire(brut: string | null): Memoire {
  try {
    const lu: unknown = JSON.parse(brut ?? '{}');
    if (typeof lu !== 'object' || lu === null || Array.isArray(lu)) return {};
    return Object.fromEntries(
      Object.entries(lu).filter(([, v]) => Number.isFinite(v?.t) && v.t >= 0 && typeof v.fini === 'boolean'),
    );
  } catch {
    return {};
  }
}

/** Une tasse vidée une fois reste « écoutée », même si on la reprend. Les plus anciennes notes s'effacent. */
export function noter(memoire: Memoire, id: string, t: number, fini: boolean): Memoire {
  const { [id]: avant, ...reste } = memoire;
  const entrees = Object.entries({ ...reste, [id]: { t: Math.round(t), fini: fini || (avant?.fini ?? false) } });
  return Object.fromEntries(entrees.slice(-MEMOIRE_MAX));
}

/** Ce qu'une tasse au repos affiche, d'après la mémoire. */
export function instantMemorise(memoire: Memoire, id: string, duree: number): Instant {
  const note = memoire[id];
  if (note?.fini) return { etat: 'fini', temps: duree, duree };
  if (note && note.t > 0) return { etat: 'pause', temps: Math.min(note.t, duree), duree };
  return { etat: 'repos', temps: 0, duree };
}

// --- Lecture ----------------------------------------------------------------

type Courant = { piste: Piste; instant: Instant; visible: boolean };
let courant: Courant | null = null;
let audio: HTMLAudioElement | null = null;
let memoire: Memoire | null = null;
let image = 0;
let debutCompte = false;
let noteA = 0;
const abonnes = new Set<() => void>();
/** Instants au repos, gardés par référence : useSyncExternalStore l'exige. */
const repos = new Map<string, Instant>();

function lue(): Memoire {
  if (memoire) return memoire;
  try {
    memoire = lireMemoire(window.localStorage.getItem(CLE_MEMOIRE));
  } catch {
    memoire = {};
  }
  return memoire;
}

function publier(c: Courant | null) {
  courant = c;
  for (const f of abonnes) f();
}

function changer(etat: Etat, temps = audio?.currentTime ?? 0) {
  if (!courant) return;
  const duree = audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : courant.piste.duree;
  publier({ ...courant, instant: { etat, temps: etat === 'fini' ? duree : temps, duree } });
}

function sauver(fini = false) {
  if (!courant || !audio || courant.piste.id === ID_BANDE_ANNONCE) return;
  noteA = audio.currentTime;
  if (!fini && noteA < 1) return;
  memoire = noter(lue(), courant.piste.id, noteA, fini);
  repos.delete(courant.piste.id);
  try {
    window.localStorage.setItem(CLE_MEMOIRE, JSON.stringify(memoire));
  } catch {
    // Stockage plein ou bloqué : la mémoire vaut pour cette visite seulement.
  }
}

/** Relit le temps à chaque image : `timeupdate` (4 fois par seconde) ferait avancer le café par à-coups. */
function suivre() {
  cancelAnimationFrame(image);
  image = requestAnimationFrame(() => {
    if (courant?.instant.etat !== 'lecture' || !audio) return;
    changer('lecture');
    if (Math.abs(audio.currentTime - noteA) >= 5) sauver();
    suivre();
  });
}

function creer(): HTMLAudioElement {
  const a = new Audio();
  a.preload = 'none';
  a.addEventListener('playing', () => {
    if (!courant) return;
    if (!debutCompte) track('espresso-ecoute-debut', { episode: courant.piste.id });
    debutCompte = true;
    changer('lecture');
    suivre();
  });
  a.addEventListener('waiting', () => changer('attente'));
  a.addEventListener('pause', () => {
    // `pause` arrive en différé : s'il vient de la piste précédente, le son a déjà repris.
    if (!a.paused || a.ended || courant?.instant.etat === 'erreur') return;
    sauver();
    changer('pause');
  });
  a.addEventListener('ended', () => {
    if (!courant) return;
    track('espresso-ecoute-fin', { episode: courant.piste.id });
    debutCompte = false;
    sauver(true);
    changer('fini');
  });
  a.addEventListener('error', () => changer('erreur', 0));
  return a;
}

/** Lecture ou pause de cette piste. Toute autre piste s'arrête. */
export function basculer(piste: Piste) {
  audio ??= creer();
  const a = audio;
  if (courant?.piste.id !== piste.id) {
    const depart = instantMemorise(piste.id === ID_BANDE_ANNONCE ? {} : lue(), piste.id, piste.duree);
    if (courant && !a.paused) {
      sauver();
      a.pause();
    }
    a.src = piste.url;
    debutCompte = false;
    noteA = 0;
    const t = depart.etat === 'pause' ? depart.temps : 0;
    a.onloadedmetadata = () => {
      if (t > 0 && t < a.duration - 1) a.currentTime = t;
    };
    courant = { piste, instant: { etat: 'pause', temps: t, duree: piste.duree }, visible: true };
  } else if (courant.instant.etat === 'lecture' || courant.instant.etat === 'attente') {
    a.pause();
    changer('pause');
    return;
  } else if (courant.instant.etat === 'erreur') {
    a.load();
  }
  changer('attente', courant?.instant.etat === 'fini' ? 0 : courant?.instant.temps);
  // Pause pendant le chargement, ou refus du navigateur : la promesse est rejetée.
  // Une vraie panne du fichier passe, elle, par l'événement `error`.
  a.play().catch(() => {
    if (courant?.piste.id === piste.id && courant.instant.etat === 'attente' && a.paused) changer('pause');
  });
}

export function reculer() {
  if (!audio || !courant) return;
  audio.currentTime = Math.max(0, audio.currentTime - 10);
  changer(courant.instant.etat === 'fini' ? 'pause' : courant.instant.etat);
}

/** La tasse qui joue est-elle à l'écran ? Sinon, le petit lecteur prend le relais. */
export function signalerVisible(id: string, visible: boolean) {
  if (courant?.piste.id === id && courant.visible !== visible) publier({ ...courant, visible });
}

/** En quittant la page : plus aucune commande à l'écran, donc plus de son. */
export function arreter() {
  if (!courant) return;
  sauver();
  audio?.pause();
  cancelAnimationFrame(image);
  publier(null);
}

// --- Hooks ------------------------------------------------------------------

function abonner(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}
const REPOS: Instant = { etat: 'repos', temps: 0, duree: 0 };

export function useInstant(piste: Piste): Instant {
  return useSyncExternalStore(
    abonner,
    () => {
      if (courant?.piste.id === piste.id) return courant.instant;
      let i = repos.get(piste.id);
      if (!i) repos.set(piste.id, (i = instantMemorise(piste.id === ID_BANDE_ANNONCE ? {} : lue(), piste.id, piste.duree)));
      return i;
    },
    () => REPOS,
  );
}

export function useCourant(): Courant | null {
  return useSyncExternalStore(abonner, () => courant, () => null);
}

const REQUETE = '(prefers-reduced-motion: reduce)';
export function useMouvementReduit(): boolean {
  return useSyncExternalStore(
    (f) => {
      const m = window.matchMedia(REQUETE);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    () => window.matchMedia(REQUETE).matches,
    () => false,
  );
}

/** Remplissage de la tasse. Mouvement réduit : un cran par seconde, sans glisser. */
export function remplissage({ etat, temps, duree }: Instant, reduit: boolean): number {
  if (etat === 'fini') return 1;
  return duree > 0 ? Math.min(1, (reduit ? Math.floor(temps) : temps) / duree) : 0;
}

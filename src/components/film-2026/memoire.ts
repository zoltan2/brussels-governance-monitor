// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Mémoire du film dans le navigateur de la personne : rien ne part au serveur. */
import { CLE_FILM as CLE } from '@/lib/film-2026/avant-affichage';
import type { ThemeFleur } from '@/lib/film-2026/film';

export interface MemoireFilm {
  /** Le film s'est déjà ouvert : plus d'ouverture automatique. */
  vu?: boolean;
  /** Seconde où reprendre. */
  t?: number;
  fini?: boolean;
  theme?: ThemeFleur;
  /** Identifiant rendu par le serveur, pour ajouter un mot à la même réponse. */
  id?: string;
  mot?: boolean;
  /** Fleur retirée par la personne. */
  retiree?: boolean;
}

export function lireMemoire(): MemoireFilm {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(CLE) ?? '{}');
    return v && typeof v === 'object' ? (v as MemoireFilm) : {};
  } catch {
    return {};
  }
}

/** Faux si le navigateur refuse le stockage (navigation privée, réglage strict). */
export function noter(ajout: MemoireFilm): boolean {
  try {
    window.localStorage.setItem(CLE, JSON.stringify({ ...lireMemoire(), ...ajout }));
    return true;
  } catch {
    return false;
  }
}

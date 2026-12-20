// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import { instantMemorise, lireMemoire, noter, remplissage } from './espresso-ecoute';

describe('mémoire des écoutes', () => {
  it('une mémoire abîmée vaut une mémoire vide, sans perdre les bonnes notes', () => {
    for (const brut of [null, '', 'pas du json', '[]', 'null', '3']) expect(lireMemoire(brut)).toEqual({});
    const brut = JSON.stringify({ a: { t: 12, fini: false }, b: { t: 'x', fini: true }, c: null, d: { t: -1, fini: false } });
    expect(lireMemoire(brut)).toEqual({ a: { t: 12, fini: false } });
  });
  it('à écouter, en cours, écouté', () => {
    const m = noter(noter({}, 'a', 30.4, false), 'b', 88, true);
    expect(instantMemorise(m, 'x', 88)).toEqual({ etat: 'repos', temps: 0, duree: 88 });
    expect(instantMemorise(m, 'a', 88)).toEqual({ etat: 'pause', temps: 30, duree: 88 });
    expect(instantMemorise(m, 'b', 88).etat).toBe('fini');
  });
  it('un épisode écouté le reste, même repris au début', () => {
    expect(instantMemorise(noter({ a: { t: 88, fini: true } }, 'a', 5, false), 'a', 88).etat).toBe('fini');
  });
  it('garde les cent dernières notes, la plus récente comprise', () => {
    let m = {};
    for (let i = 0; i < 130; i++) m = noter(m, `e${i}`, 10, false);
    expect(Object.keys(m)).toHaveLength(100);
    expect(m).toHaveProperty('e129');
    expect(m).not.toHaveProperty('e0');
  });
});

describe('remplissage de la tasse', () => {
  it('suit le temps, par crans d’une seconde en mouvement réduit, et finit pleine', () => {
    const i = { etat: 'lecture' as const, temps: 44.9, duree: 88 };
    expect(remplissage(i, false)).toBeCloseTo(44.9 / 88);
    expect(remplissage(i, true)).toBe(0.5);
    expect(remplissage({ ...i, etat: 'fini' }, false)).toBe(1);
    expect(remplissage({ etat: 'repos', temps: 0, duree: 0 }, false)).toBe(0);
  });
});

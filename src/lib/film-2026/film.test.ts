// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TEXTES_FILM } from '@/components/film-2026/textes';
import { LANGUES_FILM, THEMES_FLEUR, cheminAffiche, cheminVideo, filmEnCours, reponseSchema } from './film';

const R = { actif: true, debut: '2026-12-22', fin: '2027-01-10' };

describe('filmEnCours : du 22 décembre au 10 janvier inclus, heure de Bruxelles', () => {
  it.each([
    ['2026-12-21T22:59:00Z', false],
    ['2026-12-21T23:01:00Z', true],
    ['2027-01-10T22:59:00Z', true],
    ['2027-01-10T23:01:00Z', false],
  ])('%s → %s', (d, attendu) => expect(filmEnCours(new Date(d), R)).toBe(attendu));
  it("l'interrupteur éteint tout", () => {
    expect(filmEnCours(new Date('2026-12-25T12:00:00Z'), { ...R, actif: false })).toBe(false);
  });
});

describe('fichiers et textes des quatre langues', () => {
  it.each(LANGUES_FILM)('%s : vidéo, affiche, tous les thèmes, quinze écrans, aucun tiret long', (l) => {
    for (const c of [cheminVideo(l), cheminAffiche(l)]) expect(existsSync(resolve('public', `.${c}`)), c).toBe(true);
    const t = TEXTES_FILM[l];
    expect(Object.keys(t).sort()).toEqual(Object.keys(TEXTES_FILM.fr).sort());
    expect(Object.keys(t.themes)).toEqual([...THEMES_FLEUR]);
    expect(t.transcription).toHaveLength(15);
    expect(JSON.stringify(t)).not.toMatch(/—|""/);
  });
});

describe('reponseSchema', () => {
  const ok = { theme: 'budget', langue: 'fr' };
  it('accepte un pétale seul', () => expect(reponseSchema.safeParse(ok).success).toBe(true));
  it.each([
    { ...ok, theme: 'x' },
    { ...ok, langue: 'es' },
    { ...ok, email: 'pas-une-adresse' },
    { ...ok, message: 'a'.repeat(601) },
    { ...ok, page: '/fr?jeton=1' },
    { ...ok, id: "' OR 1=1" },
  ])('refuse %j', (v) => expect(reponseSchema.safeParse(v).success).toBe(false));
});

// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDb } from '@/lib/db';
import { enregistrer } from '@/lib/film-2026/store';

const etat = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/require-admin', () => ({ requireAdmin: async () => {} }));
vi.mock('@/lib/db', async (o) => ({ ...(await o<typeof import('@/lib/db')>()), getDb: () => etat.db }));

import AdminFleurPage from './page';

const base = { page: '/fr', email: '', citable: false, site: '' } as const;
beforeEach(() => {
  const db = createDb(':memory:');
  etat.db = db;
  enregistrer(db, { ...base, theme: 'climat', langue: 'fr', message: '<img src=x onerror=1>', email: 'a@b.be', citable: true });
  enregistrer(db, { ...base, theme: 'budget', langue: 'nl', message: 'Begroting' });
  enregistrer(db, { ...base, theme: 'budget', langue: 'nl', message: '' });
});
afterEach(() => cleanup());

const afficher = async (q = {}) => render(await AdminFleurPage({ searchParams: Promise.resolve(q) }));

it('compte les pétales et montre les mots, échappés', async () => {
  const { container } = await afficher();
  expect(screen.getByRole('row', { name: /Budget/ }).textContent).toMatch(/Budget2.*2/);
  expect(screen.getByText('<img src=x onerror=1>')).toBeTruthy();
  expect(container.querySelector('img')).toBeNull();
  // « À citer » seulement avec l'accord de la personne.
  expect(screen.getAllByRole('button', { name: 'À citer' })).toHaveLength(1);
});

it('filtre par langue, ignore un filtre inventé, et le dit sans base', async () => {
  await afficher({ langue: 'nl' });
  expect(screen.queryByText('<img src=x onerror=1>')).toBeNull();
  cleanup();
  await afficher({ langue: "' OR 1" });
  expect(screen.getByText('Begroting')).toBeTruthy();
  cleanup();
  etat.db = null;
  await afficher();
  expect(screen.getByRole('alert').textContent).toMatch(/non configurée/);
});

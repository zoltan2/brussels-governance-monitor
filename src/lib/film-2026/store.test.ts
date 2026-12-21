// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// La vraie base du site, dans un dossier jetable : le schéma testé est celui de db.ts.
const envoi = vi.fn<(mail: { subject: string; text: string; replyTo?: string }) => Promise<{ error: null }>>(async () => ({ error: null }));
vi.mock('@/lib/resend', () => ({
  EMAIL_FROM: 'test',
  getResend: () => ({ emails: { send: envoi } }),
  resendCall: (f: () => unknown) => f(),
}));

beforeEach(() => {
  vi.resetModules();
  vi.useRealTimers();
  envoi.mockClear();
  vi.stubEnv('DB_PATH', join(mkdtempSync(join(tmpdir(), 'fleur-')), 'test.db'));
  vi.stubEnv('RESEND_API_KEY', 'test');
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00Z') });
});

async function charger() {
  const { getDb } = await import('@/lib/db');
  const store = await import('./store');
  const { POST } = await import('@/app/api/film-2026/route');
  const poster = (corps: unknown, ip = '1.2.3.4') =>
    POST(new Request('http://t/api/film-2026', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip, 'x-real-ip': ip }, body: JSON.stringify(corps) }));
  return { db: getDb()!, store, poster };
}

describe('POST /api/film-2026', () => {
  it('un pétale, un changement, puis un mot : une seule ligne, un seul e-mail', async () => {
    const { db, store, poster } = await charger();
    const { id } = await (await poster({ theme: 'budget', langue: 'fr', page: '/fr/dossiers/x' })).json();
    await poster({ id, theme: 'climat', langue: 'fr' });
    expect(envoi).not.toHaveBeenCalled();
    await poster({ id, theme: 'climat', langue: 'fr', message: 'Le canal', email: 'a@b.be', citable: true });
    expect(envoi).toHaveBeenCalledTimes(1);
    expect(envoi.mock.calls[0][0]).toMatchObject({ replyTo: 'a@b.be', text: expect.stringContaining('Le canal') });
    // Le mot reçu n'est plus remplaçable.
    await poster({ id, theme: 'budget', langue: 'fr', message: 'autre' });
    expect(envoi).toHaveBeenCalledTimes(1);
    const s = store.synthese(db);
    expect(s).toMatchObject({ total: 1, messages: 1, aLire: 1 });
    expect(s.parTheme.climat.parLangue.fr).toBe(1);
    expect(store.messages(db)[0]).toMatchObject({ message: 'Le canal', email: 'a@b.be', citable: 1, page: '/fr/dossiers/x' });
  });
  it('sans mot, ni adresse ni accord de citation ne sont gardés', async () => {
    const { db, poster } = await charger();
    await poster({ theme: 'budget', langue: 'nl', email: 'a@b.be', citable: true });
    expect(db.prepare('SELECT email, citable FROM fleur_reponses').get()).toMatchObject({ email: '', citable: 0 });
  });
  it('un robot reçoit une réponse ordinaire, rien n’est gardé', async () => {
    const { db, store, poster } = await charger();
    expect((await poster({ theme: 'budget', langue: 'fr', message: 'spam', site: 'http://x' })).status).toBe(200);
    expect(store.synthese(db).total).toBe(0);
    expect(envoi).not.toHaveBeenCalled();
  });
  it('un e-mail d’alerte en échec ne perd pas la réponse', async () => {
    const { db, store, poster } = await charger();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    envoi.mockRejectedValueOnce(new Error('panne'));
    expect((await poster({ theme: 'autre', langue: 'de', message: 'Hallo' })).status).toBe(200);
    expect(store.synthese(db).messages).toBe(1);
  });
  it('refuse après la date de fin, une demande invalide et l’abus', async () => {
    const { poster } = await charger();
    expect((await poster({ theme: 'x', langue: 'fr' })).status).toBe(400);
    let dernier = 0;
    for (let i = 0; i < 31; i++) dernier = (await poster({ theme: 'budget', langue: 'fr' }, '9.9.9.9')).status;
    expect(dernier).toBe(429);
    vi.setSystemTime(new Date('2027-01-11T10:00:00Z'));
    expect((await poster({ theme: 'budget', langue: 'fr' })).status).toBe(410);
  });
});

describe('tri, purge et export', () => {
  it('classe, masque, supprime, efface les adresses échues puis toutes, exporte sans formule', async () => {
    const { db, store } = await charger();
    const base = { langue: 'fr', page: '/fr', citable: false, site: '', theme: 'budget' } as const;
    const jour = 86_400_000;
    const t = Date.now();
    const vieux = store.enregistrer(db, { ...base, message: '=CMD()', email: 'v@b.be' }, t - 181 * jour).id;
    const neuf = store.enregistrer(db, { ...base, message: 'neuf', email: 'n@b.be' }, t).id;
    expect(store.changerStatut(db, vieux, 'masque')).toBe(true);
    expect(store.messages(db).map((m) => m.id)).toEqual([neuf]);
    expect(store.messages(db, { statut: 'masque' }).map((m) => m.id)).toEqual([vieux]);
    expect(store.csv(db)).toContain("'=CMD()");
    expect(store.purgerEmails(db, 'echues', t)).toBe(1);
    expect(store.messages(db)[0].email).toBe('n@b.be');
    expect(store.purgerEmails(db, 'toutes')).toBe(1);
    expect(store.supprimer(db, neuf)).toBe(true);
    expect(store.supprimer(db, neuf)).toBe(false);
    expect(store.synthese(db).total).toBe(1);
  });
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Route du lundi, partie rattrapage : le digest est déjà parti (approuvé le
 * dimanche soir), et quelqu'un a confirmé son inscription dans la nuit. Cas
 * réel du 21/12/2026.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.CRON_SECRET = 'secret-cron';
process.env.RESEND_API_KEY = 'cle-de-test';
process.env.AUTH_SECRET = 'secret-de-test';

const readGitHubFile = vi.fn();
const writeGitHubFile = vi.fn();
vi.mock('@/lib/github', () => ({
  readGitHubFile: (...a: unknown[]) => readGitHubFile(...a),
  writeGitHubFile: (...a: unknown[]) => writeGitHubFile(...a),
}));

const send = vi.fn();
const batchSend = vi.fn();
const listActiveContacts = vi.fn();
vi.mock('@/lib/resend', () => ({
  getResend: () => ({ emails: { send }, batch: { send: batchSend } }),
  EMAIL_FROM: 'BGM <noreply@mail.example.org>',
  listActiveContacts: (...a: unknown[]) => listActiveContacts(...a),
  resendCall: (fn: () => unknown) => fn(),
}));

const updateLogement = { section: 'domains', topic: 'housing', title: 'Logement', url: 'https://x/fr/logement' };
vi.mock('@/lib/digest-updates', () => ({
  collectDigestUpdates: () => ({ byLocale: { fr: [updateLogement] }, updatedTopics: ['housing'], counts: {} }),
  filterUpdatesForSubscriber: (u: { topic: string }[], topics: string[]) =>
    topics.length === 0 ? u : u.filter((x) => topics.includes(x.topic)),
}));
vi.mock('@/lib/content', () => ({ getDigestEntries: () => [] }));
vi.mock('@/emails/digest', () => ({
  default: (p: unknown) => ({ mail: p }),
  generateDigestPlainText: () => 'texte',
}));

const { GET } = await import('./route');

const requete = (jeton = 'secret-cron') =>
  new Request('https://governance.brussels/api/cron/digest', {
    headers: { authorization: `Bearer ${jeton}` },
  });

const digestParti = (extra: Record<string, unknown> = {}) => ({
  week: '2026-w51',
  weekStart: '2026-12-14',
  created_at: '2026-12-20T20:00:06.500Z',
  approved: true,
  sent: true,
  sent_at: '2026-12-20T20:35:44.000Z',
  listeLueA: '2026-12-20T20:35:00.000Z',
  envoiPrevuA: '2026-12-21T07:00:00.000Z',
  summary: { fr: 'Résumé.' },
  weeklyNumber: { value: '1', label: { fr: 'l' }, source: { fr: 's' } },
  closingNote: { fr: 'Bonne semaine.' },
  commitmentCount: 16,
  ...extra,
});

const contact = (id: string, createdAt: string, topics = ['housing']) => ({
  id,
  email: `${id}@example.org`,
  locale: 'fr',
  topics,
  sources: [],
  createdAt,
});

const fichier = (d: unknown) => ({ content: JSON.stringify(d), sha: 'sha1' });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-21T07:00:10Z'));
  readGitHubFile.mockReset();
  writeGitHubFile.mockReset().mockResolvedValue(undefined);
  send.mockReset().mockResolvedValue({ data: { id: 'e1' }, error: null });
  batchSend.mockReset();
  listActiveContacts.mockReset().mockResolvedValue([
    contact('ancien', '2026-11-02 10:00:00+00'),
    contact('nuit', '2026-12-21 05:55:46.809323+00'),
    contact('apres-8h', '2026-12-21 07:00:05+00'),
  ]);
});

describe('GET /api/cron/digest — rattrapage', () => {
  it('sans le secret : 401, rien n’est lu ni envoyé', async () => {
    const res = await GET(requete('faux'));
    expect(res.status).toBe(401);
    expect(readGitHubFile).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('envoie le digest au seul abonné confirmé dans la nuit, puis note le repère', async () => {
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    const res = await GET(requete());
    const corps = await res.json();

    expect(corps).toMatchObject({ success: true, action: 'rattrapage', sent: 1, jusqua: '2026-12-21T07:00:00.000Z' });
    expect(listActiveContacts).toHaveBeenCalledWith({ strict: true });
    expect(batchSend).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(1);
    const [payload, options] = send.mock.calls[0];
    expect(payload.to).toBe('nuit@example.org');
    expect(payload.subject).toMatch(/^BGM Digest #51 — /);
    expect(payload.scheduledAt).toBeUndefined();
    expect(payload.headers['List-Unsubscribe']).toContain('/api/unsubscribe/one-click?token=');
    expect(options).toEqual({ idempotencyKey: 'digest:2026-w51:rattrapage:nuit' });

    expect(writeGitHubFile).toHaveBeenCalledTimes(1);
    const ecrit = JSON.parse(writeGitHubFile.mock.calls[0][1]);
    expect(ecrit.rattrapage).toMatchObject({ jusqua: '2026-12-21T07:00:00.000Z', envoyes: 1 });
    // Aucune adresse dans le fichier, qui est dans le dépôt public.
    expect(writeGitHubFile.mock.calls[0][1]).not.toContain('@example.org');
  });

  it('second passage après un rattrapage complet : aucun envoi', async () => {
    readGitHubFile.mockResolvedValue(
      fichier(digestParti({ rattrapage: { jusqua: '2026-12-21T07:00:00.000Z', envoyes: 1, faitA: '2026-12-21T07:00:09Z' } })),
    );
    const corps = await (await GET(requete())).json();
    expect(corps).toMatchObject({ action: 'none', reason: 'Digest already sent' });
    expect(send).not.toHaveBeenCalled();
    expect(listActiveContacts).not.toHaveBeenCalled();
  });

  it('un envoi échoue : le repère n’avance pas, pour qu’un passage suivant réessaie', async () => {
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    send.mockResolvedValue({ data: null, error: { name: 'rate_limit_exceeded' } });
    const corps = await (await GET(requete())).json();
    expect(corps).toMatchObject({ success: false, sent: 0 });
    expect(writeGitHubFile).not.toHaveBeenCalled();
  });

  it('relance après un échec partiel : celui déjà servi n’est pas renvoyé, le repère avance', async () => {
    // Scénario de la relecture du 21/12 : A reçu au 1er passage, B en échec.
    listActiveContacts.mockResolvedValue([
      contact('a', '2026-12-21 05:00:00+00'),
      contact('b', '2026-12-21 05:30:00+00'),
    ]);
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    send
      .mockResolvedValueOnce({ data: { id: 'e1' }, error: null })
      .mockResolvedValueOnce({ data: null, error: { name: 'rate_limit_exceeded' } });
    const premier = await (await GET(requete())).json();
    expect(premier).toMatchObject({ success: false, sent: 1 });
    expect(writeGitHubFile).not.toHaveBeenCalled();

    // Second passage : Resend refuse la clé de A (déjà parti), B part.
    vi.setSystemTime(new Date('2026-12-21T09:00:00Z'));
    send
      .mockResolvedValueOnce({ data: null, error: { name: 'invalid_idempotent_request' } })
      .mockResolvedValueOnce({ data: { id: 'e2' }, error: null });
    const second = await (await GET(requete())).json();
    expect(second).toMatchObject({ success: true, sent: 1, dejaPartis: 1 });
    const ecrit = JSON.parse(writeGitHubFile.mock.calls[0][1]);
    expect(ecrit.rattrapage).toMatchObject({ jusqua: '2026-12-21T07:00:00.000Z', envoyes: 1 });
  });

  it('plus de 18 h après l’envoi : plus aucun envoi, même si le repère n’a pas avancé', async () => {
    vi.setSystemTime(new Date('2026-12-22T09:30:00Z'));
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    const corps = await (await GET(requete())).json();
    expect(corps).toMatchObject({ action: 'none' });
    expect(send).not.toHaveBeenCalled();
  });

  it('liste des contacts illisible : 500, rien n’est envoyé ni écrit', async () => {
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    listActiveContacts.mockRejectedValue(new Error('contacts.list: rate_limit_exceeded'));
    const res = await GET(requete());
    expect(res.status).toBe(500);
    expect(send).not.toHaveBeenCalled();
    expect(writeGitHubFile).not.toHaveBeenCalled();
  });

  it('nouveau venu sans nouveauté dans ses thèmes : rien ne part, comme pour le lot principal', async () => {
    readGitHubFile.mockResolvedValue(fichier(digestParti()));
    listActiveContacts.mockResolvedValue([contact('nuit', '2026-12-21 05:55:46+00', ['mobility'])]);
    const corps = await (await GET(requete())).json();
    expect(corps).toMatchObject({ sent: 0, skipped: 1 });
    expect(send).not.toHaveBeenCalled();
  });

  it('digest approuvé avant cette version (heures non notées) : aucun envoi', async () => {
    readGitHubFile.mockResolvedValue(fichier(digestParti({ listeLueA: undefined, envoiPrevuA: undefined })));
    const corps = await (await GET(requete())).json();
    expect(corps).toMatchObject({ action: 'none' });
    expect(send).not.toHaveBeenCalled();
  });
});

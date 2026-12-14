// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Confirmation d'inscription : réabonnement d'une personne désabonnée
 * (registre RGPD, décision du 29/09/2026). Si l'empreinte de l'adresse figure
 * au registre, le contact reçoit la source `retour` et la ligne est effacée.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

process.env.DB_PATH = ':memory:';
process.env.RESEND_API_KEY = 'test-key';
process.env.AUTH_SECRET = 'secret-auth';

const getContact = vi.fn();
const addContact = vi.fn();
const updateContactPreferences = vi.fn();
const estDesinscrit = vi.fn();
const reactiverContact = vi.fn();
const send = vi.fn();
vi.mock('@/lib/resend', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/resend')>()),
  getContact: (...a: unknown[]) => getContact(...a),
  addContact: (...a: unknown[]) => addContact(...a),
  updateContactPreferences: (...a: unknown[]) => updateContactPreferences(...a),
  estDesinscrit: (...a: unknown[]) => estDesinscrit(...a),
  reactiverContact: (...a: unknown[]) => reactiverContact(...a),
  getResend: () => ({ emails: { send } }),
  resendCall: (fn: () => unknown) => fn(),
}));
vi.mock('@/lib/rate-limit', () => ({ rateLimit: () => ({ allowed: true, remaining: 9 }) }));
// Le dossier du moment passe par la navigation next-intl, que vitest ne charge pas
// ici : il est simulé, et testé à part dans src/lib/bienvenue.test.ts.
vi.mock('@/lib/bienvenue', () => ({
  dossierPourBienvenue: () => ({
    titre: 'Chute du gouvernement fédéral',
    description: 'Ce qui change pour Bruxelles.',
    url: 'https://governance.brussels/fr/dossiers/chute-gouvernement-federal',
  }),
  lienDernierMagazine: () => 'https://magazine.governance.brussels/latest/',
}));

const { POST } = await import('./route');
const { generateConfirmToken } = await import('@/lib/token');
const { getDb } = await import('@/lib/db');
const { fingerprintEmail, noterDesabonnement, lireDesabonnement } = await import(
  '@/lib/desabonnements'
);

const db = getDb()!;
const EMAIL = 'revenant@example.org';

function requete(email = EMAIL): Request {
  const token = generateConfirmToken({ email, locale: 'fr', topics: ['budget'], source: 'website' });
  return new Request('https://governance.brussels/api/confirm', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token }),
  });
}

beforeEach(() => {
  db.exec('DELETE FROM desabonnements');
  getContact.mockReset().mockResolvedValue(null);
  addContact.mockReset().mockResolvedValue(undefined);
  updateContactPreferences.mockReset().mockResolvedValue(undefined);
  estDesinscrit.mockReset().mockResolvedValue(false);
  reactiverContact.mockReset().mockResolvedValue(undefined);
  send.mockReset().mockResolvedValue({ data: { id: 'e1' }, error: null });
});

describe('POST /api/confirm : réabonnement', () => {
  it('ajoute la source « retour » et efface la ligne du registre', async () => {
    noterDesabonnement(db, fingerprintEmail(EMAIL), Date.now() - 40 * 86_400_000);
    const res = await POST(requete());

    expect(res.status).toBe(200);
    expect(addContact).toHaveBeenCalledWith(EMAIL, 'fr', ['budget'], ['website', 'retour']);
    expect(lireDesabonnement(db, fingerprintEmail(EMAIL))).toBeNull();
  });

  it('reconnaît le retour quelle que soit la casse de l’adresse', async () => {
    noterDesabonnement(db, fingerprintEmail(EMAIL), 1000);
    await POST(requete('Revenant@Example.ORG'));
    expect(addContact.mock.calls[0][3]).toContain('retour');
  });

  it('une première inscription ne reçoit pas « retour »', async () => {
    await POST(requete());
    expect(addContact).toHaveBeenCalledWith(EMAIL, 'fr', ['budget'], ['website']);
  });

  it('garde la ligne si le contact n’a pas pu être enregistré', async () => {
    noterDesabonnement(db, fingerprintEmail(EMAIL), 1000);
    addContact.mockRejectedValue(new Error('refus Resend'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await POST(requete());
    expect(lireDesabonnement(db, fingerprintEmail(EMAIL))).not.toBeNull();
  });

  it('contact déjà actif : fusionne « retour » dans ses sources et efface la ligne', async () => {
    noterDesabonnement(db, fingerprintEmail(EMAIL), 1000);
    getContact.mockResolvedValue({ locale: 'nl', topics: ['budget'], sources: ['chat'] });
    await POST(requete());

    expect(updateContactPreferences).toHaveBeenCalledWith(EMAIL, 'nl', ['budget'], [
      'chat',
      'website',
      'retour',
    ]);
    expect(lireDesabonnement(db, fingerprintEmail(EMAIL))).toBeNull();
  });

  it('contact encore désinscrit dans Resend : le réactive au lieu de le recréer', async () => {
    // Avant le 29/09 : `contacts.create` refusait l'adresse déjà au carnet, la
    // personne recevait la bienvenue sans être abonnée.
    noterDesabonnement(db, fingerprintEmail(EMAIL), Date.now() - 3 * 86_400_000);
    estDesinscrit.mockResolvedValue(true);
    const res = await POST(requete());

    expect(res.status).toBe(200);
    expect(addContact).not.toHaveBeenCalled();
    expect(reactiverContact).toHaveBeenCalledWith(EMAIL, 'fr', ['budget'], ['website', 'retour']);
    expect(lireDesabonnement(db, fingerprintEmail(EMAIL))).toBeNull();
  });

  it('garde la ligne si la réactivation échoue', async () => {
    noterDesabonnement(db, fingerprintEmail(EMAIL), 1000);
    estDesinscrit.mockResolvedValue(true);
    reactiverContact.mockRejectedValue(new Error('refus Resend'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await POST(requete());
    expect(lireDesabonnement(db, fingerprintEmail(EMAIL))).not.toBeNull();
  });

  describe('compteur mensuel', () => {
    function totaux() {
      return db
        .prepare(
          'SELECT COALESCE(SUM(nouveaux), 0) AS nouveaux, COALESCE(SUM(retours), 0) AS retours FROM abonnes_mois',
        )
        .get() as { nouveaux: number; retours: number };
    }

    beforeEach(() => {
      db.exec('DELETE FROM abonnes_mois');
    });

    it('une première inscription compte comme nouvel abonné', async () => {
      await POST(requete());
      expect(totaux()).toEqual({ nouveaux: 1, retours: 0 });
    });

    it('un retour ne compte pas comme nouvel abonné', async () => {
      noterDesabonnement(db, fingerprintEmail(EMAIL), 1000);
      await POST(requete());
      expect(totaux()).toEqual({ nouveaux: 0, retours: 1 });
    });

    it('un abonné qui reconfirme ne compte pas', async () => {
      getContact.mockResolvedValue({ locale: 'fr', topics: ['budget'], sources: ['website'] });
      await POST(requete());
      expect(totaux()).toEqual({ nouveaux: 0, retours: 0 });
    });

    it('un contact refusé par Resend ne compte pas', async () => {
      addContact.mockRejectedValue(new Error('refus Resend'));
      vi.spyOn(console, 'error').mockImplementation(() => {});
      await POST(requete());
      expect(totaux()).toEqual({ nouveaux: 0, retours: 0 });
    });
  });
});

describe('POST /api/confirm : abonné existant', () => {
  it('garde « aucun thème » (tout le digest) au lieu de le restreindre au thème ajouté', async () => {
    getContact.mockResolvedValue({ locale: 'fr', topics: [], sources: ['website'], motMensuel: true });
    const res = await POST(requete());
    expect(res.status).toBe(200);
    expect(updateContactPreferences).not.toHaveBeenCalled();
    expect((await res.json()).topics).toEqual([]);
  });

  it('ajoute le thème à un abonné qui en suit déjà', async () => {
    getContact.mockResolvedValue({ locale: 'fr', topics: ['mobility'], sources: ['website'], motMensuel: true });
    await POST(requete());
    expect(updateContactPreferences).toHaveBeenCalledWith(EMAIL, 'fr', ['mobility', 'budget'], ['website']);
  });
});

describe('POST /api/confirm : mail de bienvenue', () => {
  it('répond à contact@, jamais à noreply@, avec le nouvel objet', async () => {
    await POST(requete());
    const envoi = send.mock.calls[0][0];
    expect(envoi.replyTo).toBe('contact@brusselsgovernance.be');
    expect(envoi.subject).toBe('Bienvenue sur BGM, Bruxelles à suivre de près');
  });

  it('passe au gabarit le dossier du moment et le dernier magazine', async () => {
    await POST(requete());
    // La route appelle le gabarit comme une fonction : on lit le HTML produit.
    const { renderToStaticMarkup } = await import('react-dom/server');
    const html = renderToStaticMarkup(send.mock.calls[0][0].react);
    expect(html).toContain('Chute du gouvernement fédéral');
    expect(html).toContain('href="https://governance.brussels/fr/dossiers/chute-gouvernement-federal?utm_source=bgm-email&amp;utm_medium=email&amp;utm_campaign=bienvenue&amp;utm_content=dossier"');
    expect(html).toContain('href="https://magazine.governance.brussels/latest/?utm_source=bgm-email&amp;utm_medium=email&amp;utm_campaign=bienvenue&amp;utm_content=magazine"');
  });
});

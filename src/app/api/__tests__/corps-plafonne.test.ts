// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Audit de sécurité du 13/12/2026 : neuf routes publiques lisaient leur corps
 * par `request.json()`, sans plafond. Quelques dizaines d'IP envoyant chacune
 * un corps de près de 100 Mo (plafond Cloudflare) pouvaient faire tomber le
 * processus. Chaque route refuse désormais en 413 un corps en flux, sans
 * Content-Length, au-delà de 64 Kio, avant tout traitement.
 */
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/rate-limit', () => ({
  rateLimit: () => ({ allowed: true, remaining: 4 }),
}));
vi.mock('@/lib/resend', () => ({
  getResend: vi.fn(),
  EMAIL_FROM: 'test@governance.brussels',
  getContact: vi.fn(),
  estDesinscrit: vi.fn(),
  getTopics: () => ['mobility'],
  resendCall: vi.fn(),
  removeContact: vi.fn(),
  updateContact: vi.fn(),
  upsertContact: vi.fn(),
}));

// La navigation next-intl ne se charge pas sous vitest (voir confirm/route.test.ts).
vi.mock('@/lib/bienvenue', () => ({ dossierPourBienvenue: () => null, lienDernierMagazine: () => null }));
vi.mock('@/i18n/navigation', () => ({ getPathname: () => '/' }));

process.env.STRIPE_SECRET_KEY ??= 'sk_test_x';
process.env.STRIPE_PRICE_ID ??= 'price_x';
process.env.AUTH_SECRET ??= 'secret-auth';

function requeteEnFlux(chemin: string): Request {
  const octets = new TextEncoder().encode(JSON.stringify({ x: 'x'.repeat(1024 * 1024) }));
  const TAILLE = 16 * 1024;
  let pos = 0;
  const flux = new ReadableStream<Uint8Array>({
    pull(c) {
      if (pos >= octets.length) return c.close();
      c.enqueue(octets.slice(pos, pos + TAILLE));
      pos += TAILLE;
    },
  });
  return new Request(`https://governance.brussels${chemin}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://governance.brussels',
      'sec-fetch-site': 'same-origin',
    },
    body: flux,
    // @ts-expect-error `duplex` est exigé par undici pour un corps en flux
    duplex: 'half',
  });
}

const ROUTES = [
  ['contact', () => import('../contact/route')],
  ['feedback', () => import('../feedback/route')],
  ['chat/feedback', () => import('../chat/feedback/route')],
  ['chat/email-gate', () => import('../chat/email-gate/route')],
  ['chat/checkout', () => import('../chat/checkout/route')],
  ['donate/checkout', () => import('../donate/checkout/route')],
  ['livre/precommande', () => import('../livre/precommande/route')],
  ['confirm', () => import('../confirm/route')],
  ['preferences', () => import('../preferences/route')],
] as const;

describe('corps plafonné sur les routes publiques', () => {
  it.each(ROUTES)('/api/%s refuse en 413 un corps en flux de plus de 64 Kio', async (chemin, charger) => {
    const { POST } = (await charger()) as unknown as { POST: (r: Request) => Promise<Response> };
    const res = await POST(requeteEnFlux(`/api/${chemin}`));
    expect(res.status).toBe(413);
  });
});

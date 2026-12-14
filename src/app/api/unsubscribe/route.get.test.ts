// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it, vi } from 'vitest';

const removeContact = vi.fn();
const send = vi.fn();
vi.mock('@/lib/resend', () => ({
  removeContact,
  getResend: () => ({ emails: { send } }),
  resendCall: (f: () => unknown) => f(),
  EMAIL_FROM: 'x@example.org',
}));

const { GET } = await import('./route');

describe('GET /api/unsubscribe', () => {
  it('ne désabonne pas et ne prévient personne : redirige vers les préférences avec le jeton', () => {
    const rep = GET(new Request('https://governance.brussels/api/unsubscribe?token=abc%2Bdef&locale=nl'));
    expect(rep.status).toBe(307);
    expect(rep.headers.get('location')).toMatch(/\/nl\/subscribe\/preferences\?token=abc%2Bdef$/);
    expect(removeContact).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('refuse une langue inconnue et retombe sur la langue par défaut', () => {
    const rep = GET(new Request('https://governance.brussels/api/unsubscribe?token=t&locale=/example.com'));
    expect(rep.headers.get('location')).toMatch(/\/fr\/subscribe\/preferences\?token=t$/);
  });
});

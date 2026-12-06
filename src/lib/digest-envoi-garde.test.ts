// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import { cleIdempotenceLot, libererEnvoi, reserverEnvoi } from './digest-envoi-garde';

describe('reserverEnvoi', () => {
  it('refuse une seconde demande tant que la première tient le verrou', () => {
    expect(reserverEnvoi('2099-w01')).toBe(true);
    expect(reserverEnvoi('2099-w01')).toBe(false);
    libererEnvoi('2099-w01');
    expect(reserverEnvoi('2099-w01')).toBe(true);
    libererEnvoi('2099-w01');
  });

  it('ne bloque pas une autre clé', () => {
    expect(reserverEnvoi('2099-w02')).toBe(true);
    expect(reserverEnvoi('2099-w03')).toBe(true);
    libererEnvoi('2099-w02');
    libererEnvoi('2099-w03');
  });
});

describe('cleIdempotenceLot', () => {
  it('est identique pour deux demandes du même lot (incident du 06/12)', () => {
    expect(cleIdempotenceLot('2026-w49', 0)).toBe(cleIdempotenceLot('2026-w49', 0));
  });

  it('distingue les lots et les semaines', () => {
    const base = cleIdempotenceLot('2026-w49', 0);
    expect(cleIdempotenceLot('2026-w49', 1)).not.toBe(base);
    expect(cleIdempotenceLot('2026-w50', 0)).not.toBe(base);
  });

  it('donne au renvoi volontaire une clé à part', () => {
    expect(cleIdempotenceLot('2026-w49', 0, 'abc')).not.toBe(cleIdempotenceLot('2026-w49', 0));
  });

  it('reste sous la limite de 256 caractères de Resend', () => {
    expect(cleIdempotenceLot('2026-w49', 99, 'x'.repeat(36)).length).toBeLessThanOrEqual(256);
  });
});

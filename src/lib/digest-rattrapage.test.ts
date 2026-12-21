// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import { contactsARattraper, dateDeResend, decisionRattrapage, dejaParti } from './digest-rattrapage';

describe('dateDeResend', () => {
  it('lit le format renvoyé par Resend (espace, microsecondes, +00)', () => {
    expect(dateDeResend('2026-12-21 05:55:46.809323+00')).toBe(Date.parse('2026-12-21T05:55:46.809Z'));
  });

  it('lit aussi un ISO ordinaire et un décalage complet', () => {
    expect(dateDeResend('2026-12-21T05:55:46Z')).toBe(Date.parse('2026-12-21T05:55:46Z'));
    expect(dateDeResend('2026-12-21 06:55:46+01:00')).toBe(Date.parse('2026-12-21T05:55:46Z'));
    expect(dateDeResend('2026-12-21 06:55:46+0100')).toBe(Date.parse('2026-12-21T05:55:46Z'));
  });

  it('rend null pour une date illisible ou absente', () => {
    expect(dateDeResend('hier')).toBeNull();
    expect(dateDeResend('')).toBeNull();
    expect(dateDeResend(undefined)).toBeNull();
  });
});

describe('contactsARattraper', () => {
  const listeLueA = '2026-12-20T20:35:00.000Z';
  const envoiA = '2026-12-21T07:00:00.000Z';
  const c = (id: string, createdAt?: string) => ({ id, createdAt });

  it('garde ceux qui ont confirmé après la lecture de la liste et avant l’envoi', () => {
    const r = contactsARattraper(
      [
        c('avant', '2026-12-20 20:34:59.999+00'),
        c('pile-lecture', '2026-12-20 20:35:00+00'),
        c('nuit', '2026-12-21 05:55:46.809323+00'),
        c('pile-envoi', '2026-12-21 07:00:00+00'),
        c('apres', '2026-12-21 07:00:01+00'),
      ],
      listeLueA,
      envoiA,
    );
    // Pile à la lecture : déjà dans le lot (la liste est lue après cet instant).
    expect(r.cibles.map((x) => x.id)).toEqual(['nuit', 'pile-envoi']);
    expect(r.illisibles).toBe(0);
  });

  it('écarte un contact sans date lisible et le compte', () => {
    expect(contactsARattraper([c('sans'), c('mauvaise', 'demain')], listeLueA, envoiA)).toEqual({ cibles: [], illisibles: 2 });
  });
});

describe('decisionRattrapage', () => {
  const base = {
    sent: true,
    listeLueA: '2026-12-20T20:35:00.000Z',
    envoiPrevuA: '2026-12-21T07:00:00.000Z',
  };
  const a = (iso: string) => new Date(iso);

  it('lundi 8 h en hiver, digest parti : de la lecture de la liste à l’envoi', () => {
    expect(decisionRattrapage(base, a('2026-12-21T07:00:05Z'))).toEqual({
      rattraper: true,
      depuis: '2026-12-20T20:35:00.000Z',
      jusqua: '2026-12-21T07:00:00.000Z',
    });
  });

  it('passage avant l’envoi (8 h en été = 6 h UTC) : la tranche s’arrête à maintenant', () => {
    expect(decisionRattrapage(base, a('2026-12-21T06:00:00Z'))).toEqual({
      rattraper: true,
      depuis: '2026-12-20T20:35:00.000Z',
      jusqua: '2026-12-21T06:00:00.000Z',
    });
  });

  it('un second passage reprend où le premier s’est arrêté', () => {
    const apres = { ...base, rattrapage: { jusqua: '2026-12-21T06:00:00.000Z', envoyes: 1, faitA: '2026-12-21T06:00:09Z' } };
    expect(decisionRattrapage(apres, a('2026-12-21T09:00:00Z'))).toEqual({
      rattraper: true,
      depuis: '2026-12-21T06:00:00.000Z',
      jusqua: '2026-12-21T07:00:00.000Z',
    });
  });

  it('tranche déjà couverte jusqu’à l’envoi : rien', () => {
    const fait = { ...base, rattrapage: { jusqua: '2026-12-21T07:00:00.000Z', envoyes: 1, faitA: '2026-12-21T07:00:09Z' } };
    expect(decisionRattrapage(fait, a('2026-12-21T09:00:00Z'))).toMatchObject({ rattraper: false });
  });

  it('digest non parti, ou approuvé avant que l’heure de lecture soit notée : rien', () => {
    expect(decisionRattrapage({ ...base, sent: false }, a('2026-12-21T07:00:05Z'))).toMatchObject({ rattraper: false });
    expect(decisionRattrapage({ ...base, listeLueA: undefined }, a('2026-12-21T07:00:05Z'))).toMatchObject({ rattraper: false });
    expect(decisionRattrapage({ ...base, envoiPrevuA: 'n’importe quoi' }, a('2026-12-21T07:00:05Z'))).toMatchObject({ rattraper: false });
  });

  it('plus de 18 h après l’envoi : rien, la clé d’idempotence ne protégerait plus d’un doublon', () => {
    expect(decisionRattrapage(base, a('2026-12-22T01:00:01Z'))).toMatchObject({ rattraper: false });
    expect(decisionRattrapage(base, a('2026-12-22T01:00:00Z')).rattraper).toBe(true);
  });
});

describe('dejaParti', () => {
  it('reconnaît la réponse de Resend à une clé déjà utilisée, et rien d’autre', () => {
    expect(dejaParti({ name: 'invalid_idempotent_request' })).toBe(true);
    expect(dejaParti({ name: 'concurrent_idempotent_requests' })).toBe(false);
    expect(dejaParti({ name: 'rate_limit_exceeded' })).toBe(false);
    expect(dejaParti(null)).toBe(false);
  });
});

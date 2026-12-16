// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routing } from '@/i18n/routing';
import { chargerEpisodes, espressoActif, lireEpisodes, ORIGINE_AUDIO, PLATEFORMES, TEXTES } from './espresso';

const bon = {
  id: 'a', slug: '2026-12-16-sujet', day: '2026-12-16', title: 'Sujet', description: 'Texte', transcript: 'Un.\n\nDeux.', origin: 'speech', audioLang: 'fr',
  audioUrl: `${ORIGINE_AUDIO}/a.mp3`, episodeUrl: null, seconds: 88, publishedAt: '2026-12-16T07:00:00Z', sources: [{ label: 'S', url: 'https://example.org', date: '2026-12-16', id: 'x' }], links: [],
};
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('Bruxelles Espresso', () => {
  it('reste éteint sans adresse https', () => {
    vi.stubEnv('ESPRESSO_FEED_URL', '');
    expect(espressoActif()).toBe(false);
    vi.stubEnv('ESPRESSO_FEED_URL', 'http://exemple');
    expect(espressoActif()).toBe(false);
  });
  it('ignore un épisode malformé ou un lien piégé, garde les autres', () => {
    const piege = { ...bon, id: 'b', sources: [{ label: 'x', url: 'javascript:alert(1)', date: '' }] };
    expect(lireEpisodes({ episodes: [piege, { id: 'c' }, bon] }).map((e) => e.id)).toEqual(['a']);
    expect(lireEpisodes('rien')).toEqual([]);
  });
  it('studio injoignable : null, jamais une exception', async () => {
    vi.stubEnv('ESPRESSO_FEED_URL', 'https://studio.example/episodes.json');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('coupé')));
    expect(await chargerEpisodes('fr')).toBeNull();
  });
  it('existe dans toutes les langues du site', () => {
    for (const l of routing.locales) expect(TEXTES[l].titre).toBe('Bruxelles Espresso');
  });
  it('chaque langue dit qui parle et la part de l’IA ; les plateformes sont en https ou absentes', () => {
    for (const l of routing.locales) { expect(TEXTES[l].qui).toContain('Zoltán Jánosi'); expect(TEXTES[l].methode).toMatch(/\b(IA|AI|KI)\b/); }
    for (const p of PLATEFORMES) expect(p.url).toMatch(/^(https:\/\/.+)?$/);
  });
  it('la CSP autorise la lecture de l’audio', () => {
    const config = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf-8');
    expect(config.match(/"media-src[^"]*"/)?.[0] ?? '').toContain(ORIGINE_AUDIO);
  });
});

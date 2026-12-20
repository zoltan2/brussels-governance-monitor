// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routing } from '@/i18n/routing';
import { BANDE_ANNONCE, minutes, rangPhrase, TRADUCTIONS_BANDE_ANNONCE } from './espresso-bande-annonce';
import { aSaPage, chargerEpisode, chargerEpisodes, chargerIndex, espressoActif, dresser, lancementAVenir, lireEpisodes, ORIGINE_AUDIO, PLATEFORMES } from './espresso';
import { donneesStructurees } from './espresso-jsonld';
import { TEXTES } from './espresso-textes';

vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ locale, href }: { locale: string; href: string | { pathname: string; params: { slug: string } } }) =>
    `/${locale}${typeof href === 'string' ? href : href.pathname.replace('[slug]', href.params.slug)}`,
}));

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
    for (const l of routing.locales) { expect(TEXTES[l].qui).toContain('Zoltán Jánosi'); expect(TEXTES[l].recette.join(' ')).toMatch(/\b(IA|AI|KI)\b/); }
    for (const p of PLATEFORMES) expect(p.url).toMatch(/^(https:\/\/.+)?$/);
  });
  it('hors du français, la page dit d’emblée que le podcast est en français', () => {
    expect(TEXTES.fr.avisLangue).toBe('');
    expect(TEXTES.nl.avisLangue).toContain('Frans');
    expect(TEXTES.en.avisLangue).toContain('French');
    expect(TEXTES.de.avisLangue).toContain('Französisch');
  });
  it('la CSP autorise la lecture de l’audio', () => {
    const config = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf-8');
    expect(config.match(/"media-src[^"]*"/)?.[0] ?? '').toContain(ORIGINE_AUDIO);
  });
  it('la date du premier épisode disparaît après le 11 janvier 2027, heure de Bruxelles', () => {
    expect(lancementAVenir(new Date('2026-12-16T12:00:00Z'))).toBe(true);
    expect(lancementAVenir(new Date('2027-01-11T22:59:00Z'))).toBe(true);
    expect(lancementAVenir(new Date('2027-01-11T23:00:00Z'))).toBe(false);
  });
});

describe('état de la page', () => {
  const ep = (id: string, day: string, x = {}) => lireEpisodes({ episodes: [{ ...bon, id, slug: id, day, ...x }] })[0];
  it('flux muet : panne ; flux vide : avant le lancement', () => {
    expect(dresser(null)).toEqual({ etat: 'panne', vedette: null, comptoir: [] });
    expect(dresser([])).toEqual({ etat: 'avant', vedette: null, comptoir: [] });
  });
  it('le plus récent dans la tasse, les autres au comptoir, quel que soit l’ordre du flux', () => {
    const r = dresser([ep('lundi', '2027-01-11'), ep('mercredi', '2027-01-13'), ep('mardi', '2027-01-12')]);
    expect(r.etat).toBe('service');
    expect(r.vedette?.id).toBe('mercredi');
    expect(r.comptoir.map((e) => e.id)).toEqual(['mardi', 'lundi']);
  });
  it('un épisode sans son ne prend pas la tasse, mais reste lisible au comptoir', () => {
    const r = dresser([ep('a', '2027-01-11'), ep('b', '2027-01-12', { audioUrl: null })]);
    expect(r.vedette?.id).toBe('a');
    expect(r.comptoir.map((e) => e.id)).toEqual(['b']);
  });
  it('données structurées : une série, un épisode rattaché, son adresse directe', () => {
    const [serie, e] = donneesStructurees('fr', TEXTES.fr, [ep('a', '2027-01-11')])['@graph'] as Record<string, unknown>[];
    expect(serie['@type']).toBe('PodcastSeries');
    expect(e).toMatchObject({ '@type': 'PodcastEpisode', partOfSeries: { '@id': serie['@id'] }, associatedMedia: { duration: 'PT88S' } });
    expect(e.url).toMatch(/\/fr\/espresso\/a$/);
    const adresse = (x: object) => (donneesStructurees('nl', TEXTES.nl, [ep('a', '2027-01-11', x)])['@graph'][1] as { url: string }).url;
    expect(adresse({})).toMatch(/\/fr\/espresso\/a$/);
    expect(adresse({ audioLang: 'nl' })).toMatch(/\/nl\/espresso#a$/);
  });
});

describe('page d’un épisode', () => {
  const studio = (reponse: () => Promise<Response>) => {
    vi.stubEnv('ESPRESSO_FEED_URL', 'https://studio.example/public/v1/episodes.json');
    const f = vi.fn<(url: URL) => Promise<Response>>(() => reponse());
    vi.stubGlobal('fetch', f);
    return f;
  };
  afterEach(() => { vi.useRealTimers(); });

  it('lit l’épisode à son adresse ; inconnu ou mal écrit : null, donc 404', async () => {
    const f = studio(async () => Response.json({ episode: { ...bon, slug: 'lu' } }));
    expect(await chargerEpisode('lu')).toMatchObject({ slug: 'lu' });
    expect(String(f.mock.calls[0][0])).toBe('https://studio.example/public/v1/episodes/lu.json?lang=fr');
    expect(await chargerEpisode('../index')).toBeNull();
    studio(async () => Response.json({ episode: null }));
    expect(await chargerEpisode('inconnu')).toBeNull();
  });
  it('studio en panne : jamais 404, et la dernière copie sert encore', async () => {
    vi.useFakeTimers();
    studio(async () => new Response('', { status: 502 }));
    expect(await chargerEpisode('jamais-vu')).toBe('panne');
    expect(await chargerIndex('en')).toBeNull();
    studio(async () => Response.json({ episode: { ...bon, slug: 'vu' } }));
    expect(await chargerEpisode('vu')).toMatchObject({ slug: 'vu' });
    vi.advanceTimersByTime(3_600_000);
    studio(async () => { throw new Error('coupé'); });
    expect(await chargerEpisode('vu')).toMatchObject({ slug: 'vu' });
  });
  it('épisode retiré : disparu en une minute, sans copie périmée, et il ne revient pas en cas de panne', async () => {
    vi.useFakeTimers();
    studio(async () => Response.json({ episode: { ...bon, slug: 'retire' } }));
    expect(await chargerEpisode('retire')).toMatchObject({ slug: 'retire' });
    vi.advanceTimersByTime(61_000);
    studio(async () => Response.json({ episode: null }));
    expect(await chargerEpisode('retire')).toBeNull();
    studio(async () => { throw new Error('coupé'); });
    expect(await chargerEpisode('retire')).toBe('panne');
  });
  it('seul un épisode dit en français a sa page', async () => {
    expect(aSaPage({ audioLang: 'fr' })).toBe(true);
    studio(async () => Response.json({ episode: { ...bon, slug: 'nl-1', audioLang: 'nl' } }));
    expect(await chargerEpisode('nl-1')).toBeNull();
  });
});

describe('paroles de la bande-annonce', () => {
  const { phrases, duree } = BANDE_ANNONCE;
  const a = (t: number) => phrases[rangPhrase(phrases, t)].texte;
  it('la bonne phrase au bon moment', () => {
    expect(a(0)).toContain('Qui décide quoi');
    expect(a(5.07)).toContain('Qui décide quoi'); // silence : la dernière dite reste
    expect(a(5.08)).toContain('Région');
    expect(a(5.88)).toContain('Commune');
    expect(a(20)).toContain('90');
    expect(a(duree)).toContain('Abonnez-vous');
  });
  it('des temps qui se suivent, dans la durée du son, et une traduction par phrase', () => {
    phrases.forEach((p, i) => {
      expect(p.b).toBeGreaterThan(p.a);
      if (i) expect(p.a).toBeGreaterThanOrEqual(phrases[i - 1].b);
    });
    expect(phrases.at(-1)!.b).toBeLessThanOrEqual(duree);
    for (const t of Object.values(TRADUCTIONS_BANDE_ANNONCE)) expect(t).toHaveLength(phrases.length);
  });
  it('le temps restant se lit en minutes', () => {
    expect([minutes(37.8), minutes(60), minutes(0.2), minutes(-1)]).toEqual(['0:38', '1:00', '0:01', '0:00']);
  });
});

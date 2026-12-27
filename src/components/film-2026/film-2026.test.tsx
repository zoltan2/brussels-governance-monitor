// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({ chemin: '/', push: vi.fn() }));
const track = vi.hoisted(() => vi.fn());
vi.mock('@/i18n/navigation', () => ({
  usePathname: () => nav.chemin,
  useRouter: () => ({ push: nav.push }),
  Link: ({ href, children, ...p }: { href: unknown; children: React.ReactNode }) => (
    <a href={typeof href === 'string' ? href : '#'} {...p}>{children}</a>
  ),
}));
vi.mock('@/lib/analytics', () => ({ track }));
vi.mock('next/dynamic', async () => {
  const { Cinema } = await import('./cinema');
  return { default: () => Cinema };
});

import { WidgetsFlottants } from '@/components/widgets-flottants';
import { routing } from '@/i18n/routing';
import { ATTENTE_MAX_MS, PAGES_CALMES, scriptAvantAffichage } from '@/lib/film-2026/avant-affichage';
import { estPageCalme, Film2026 } from './film-2026';

vi.mock('@/components/games-panel', () => ({ GamesPanel: () => null }));
vi.mock('@/components/chat-widget', async (original) => ({
  aUnAccesPaye: (await original<typeof import('@/components/chat-widget')>()).aUnAccesPaye,
  ChatWidget: () => <div data-testid="chat" />,
}));

const CLE = 'bgm-film-2026';
const memoire = () => JSON.parse(localStorage.getItem(CLE) ?? '{}');
const evenements = () => track.mock.calls.map((c) => c[0]);
const monter = (el: React.ReactNode = <Film2026 />) =>
  render(<NextIntlClientProvider locale="fr" messages={{}}>{el}</NextIntlClientProvider>);
const attendre = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.film;
  track.mockClear();
  nav.chemin = '/';
  nav.push.mockClear();
  window.history.replaceState(null, '', '/fr');
  vi.useFakeTimers({ now: new Date('2026-12-23T10:00:00Z'), shouldAdvanceTime: true });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLMediaElement.prototype.play = vi.fn(async () => {});
  HTMLMediaElement.prototype.pause = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id: 'abc' }))));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ouverture automatique', () => {
  it('une fois par visiteur, muette, puis la fleur', async () => {
    const { unmount } = monter();
    await attendre(500);
    expect(screen.queryByRole('dialog')).toBeNull();
    await attendre(700);
    expect(screen.getByRole('dialog', { name: '2026 en une minute' })).toBeTruthy();
    expect(document.querySelector('video')!.muted).toBe(true);
    expect(document.querySelector('video')!.getAttribute('src')).toBe('/film/bilan-2026-v2-fr.mp4');
    fireEvent.click(screen.getByRole('button', { name: /Retour au site/ }));
    await attendre(500);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Revoir 2026' })).toBeTruthy();
    unmount();
    monter();
    await attendre(5000);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(evenements()).toEqual(['film2026-ouvert', 'film2026-ferme']);
  });
  it.each(['/support', '/privacy', '/login', '/admin/fleur', '/subscribe/preferences'])('rien sur %s', async (c) => {
    nav.chemin = c;
    expect(estPageCalme(c)).toBe(true);
    monter();
    await attendre(5000);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(memoire().vu).toBeUndefined();
  });
  it('rien après le 10 janvier, ni film ni fleur', async () => {
    vi.setSystemTime(new Date('2027-01-11T10:00:00Z'));
    localStorage.setItem(CLE, '{"vu":true}');
    const { container } = monter();
    await attendre(5000);
    expect(container.innerHTML).toBe('');
  });
  it('attend la fin d’une saisie', async () => {
    monter(<><input aria-label="champ" /><Film2026 /></>);
    screen.getByLabelText('champ').focus();
    await attendre(3000);
    expect(screen.queryByRole('dialog')).toBeNull();
    (document.activeElement as HTMLElement).blur();
    await attendre(2100);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
  it('?film=1 rouvre le film déjà vu et nettoie l’adresse', async () => {
    localStorage.setItem(CLE, '{"vu":true,"retiree":true}');
    window.history.replaceState(null, '', '/fr?film=1');
    monter();
    await attendre(50);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(window.location.search).toBe('');
  });
  it('mouvement réduit : le film attend un geste', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    monter();
    await attendre(1200);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Lire le film/ })).toBeTruthy();
  });
});

describe('écran de nuit avant le premier affichage', () => {
  const poser = (locale = 'fr') => {
    (0, eval)(scriptAvantAffichage(locale));
    return document.documentElement.dataset.film;
  };
  it('couvre la page, ouvre sans délai, puis se lève après l’éclosion', async () => {
    expect(poser()).toBe('attendu');
    monter();
    await attendre(100);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.documentElement.dataset.film).toBe('ouvre');
    await attendre(800);
    expect(document.documentElement.dataset.film).toBeUndefined();
  });
  it('le minuteur ne lève pas l’écran pendant que le film s’ouvre', async () => {
    poser();
    await attendre(ATTENTE_MAX_MS - 200);
    monter();
    await attendre(100);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await attendre(300);
    expect(document.documentElement.dataset.film).toBe('ouvre');
    await attendre(600);
    expect(document.documentElement.dataset.film).toBeUndefined();
  });
  it('fermer tout de suite rend la page', async () => {
    poser();
    monter();
    await attendre(100);
    fireEvent.click(screen.getByRole('button', { name: /Retour au site/ }));
    expect(document.documentElement.dataset.film).toBeUndefined();
  });
  it('code du film en retard : la page n’est plus recouverte, la fleur propose', async () => {
    poser();
    await attendre(ATTENTE_MAX_MS + 10);
    expect(document.documentElement.dataset.film).toBe('tard');
    monter();
    await attendre(5000);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Revoir 2026' })).toBeTruthy();
  });
  it('en retard mais demandé par ?film=1 : le film s’ouvre', async () => {
    window.history.replaceState(null, '', '/fr?film=1');
    poser();
    await attendre(ATTENTE_MAX_MS + 10);
    monter();
    await attendre(100);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
  it('pas d’écran si le film est déjà vu, hors dates, ou onglet caché', () => {
    localStorage.setItem(CLE, '{"vu":true}');
    expect(poser()).toBeUndefined();
    localStorage.clear();
    vi.setSystemTime(new Date('2027-01-11T10:00:00Z'));
    expect(poser()).toBeUndefined();
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
    const cache = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    expect(poser()).toBeUndefined();
    cache.mockRestore();
    expect(poser()).toBe('attendu');
  });
  it.each(routing.locales)('pages calmes, adresses traduites : %s', (l) => {
    const chemins = routing.pathnames as Record<string, string | Record<string, string>>;
    for (const p of PAGES_CALMES) {
      const v = chemins[p] ?? p;
      window.history.replaceState(null, '', `/${l}${typeof v === 'string' ? v : v[l]}`);
      expect(poser(l), window.location.pathname).toBeUndefined();
    }
    window.history.replaceState(null, '', `/${l}`);
    expect(poser(l)).toBe('attendu');
  });
});

describe('de la fin du film au soutien', () => {
  it('pétale, mot, merci ; Umami ne reçoit ni le mot ni l’adresse', async () => {
    monter();
    await attendre(1200);
    fireEvent.ended(document.querySelector('video')!);
    fireEvent.click(screen.getByRole('radio', { name: 'Climat' }));
    fireEvent.change(screen.getByLabelText('Un message à ajouter ?'), { target: { value: 'secret-mot' } });
    fireEvent.change(screen.getByLabelText('Votre e-mail (facultatif)'), { target: { value: 'moi@exemple.be' } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }));
    await waitFor(() => expect(screen.getByText('Merci. C’est noté.')).toBeTruthy());
    const corps = vi.mocked(fetch).mock.calls.map((c) => JSON.parse(String(c[1]!.body)));
    expect(corps).toHaveLength(2);
    expect(corps[1]).toMatchObject({ id: 'abc', theme: 'climat', message: 'secret-mot', email: 'moi@exemple.be', citable: false });
    expect(JSON.stringify(track.mock.calls)).not.toMatch(/secret-mot|exemple/);
    expect(evenements()).toEqual(expect.arrayContaining(['film2026-fin', 'fleur2027-petale', 'fleur2027-message']));
    expect(memoire()).toMatchObject({ vu: true, fini: true, theme: 'climat', id: 'abc', mot: true });
    expect(screen.getByRole('link', { name: 'Explorer les dossiers' }).getAttribute('href')).toBe('/dossiers');
    expect(screen.getByRole('link', { name: /Soutenir une fois/ }).getAttribute('href')).toContain('client_reference_id=film2026');
  });
  it('« Choisir un sujet » mène à la question, « Retour au site » ferme', async () => {
    monter();
    await attendre(1200);
    fireEvent.click(screen.getByRole('button', { name: 'Choisir un sujet pour 2027' }));
    expect(screen.getAllByRole('radio')).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: /Retour au site/ }));
    await attendre(500);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('un seul bouton : sans message, le sujet choisi suffit', async () => {
    localStorage.setItem(CLE, '{"vu":true,"fini":true}');
    monter();
    await attendre(50);
    fireEvent.click(screen.getByRole('button', { name: 'Choisir un sujet pour 2027' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Budget' }));
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }));
    await waitFor(() => expect(screen.getByText('Merci. C’est noté.')).toBeTruthy());
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(evenements()).not.toContain('fleur2027-message');
  });
  it('sans message, un sujet non enregistré ne donne pas un faux merci', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    localStorage.setItem(CLE, '{"vu":true,"fini":true}');
    monter();
    await attendre(50);
    fireEvent.click(screen.getByRole('button', { name: 'Choisir un sujet pour 2027' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Budget' }));
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }));
    await waitFor(() => expect(screen.getByText(/n’a pas abouti/)).toBeTruthy());
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('un envoi en échec garde le texte et le dit', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    localStorage.setItem(CLE, '{"vu":true,"fini":true}');
    monter();
    await attendre(50);
    fireEvent.click(screen.getByRole('button', { name: 'Choisir un sujet pour 2027' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Autre' }));
    fireEvent.change(screen.getByLabelText('Un message à ajouter ?'), { target: { value: 'mot' } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma réponse' }));
    await waitFor(() => expect(screen.getByText(/n’a pas abouti/)).toBeTruthy());
    expect((screen.getByLabelText('Un message à ajouter ?') as HTMLTextAreaElement).value).toBe('mot');
  });
});

describe('la fleur et le chat', () => {
  it('mène au bilan une fois la réponse donnée ; la croix la retire pour de bon', async () => {
    localStorage.setItem(CLE, '{"vu":true,"fini":true,"theme":"budget"}');
    monter();
    await attendre(50);
    fireEvent.click(screen.getByRole('button', { name: 'Voir le bilan 2026' }));
    expect(nav.push).toHaveBeenCalledWith('/bilan/2026');
    fireEvent.click(screen.getByRole('button', { name: 'Retirer la fleur' }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(memoire().retiree).toBe(true);
  });
  it('absente de la page du bilan', async () => {
    localStorage.setItem(CLE, '{"vu":true}');
    nav.chemin = '/bilan/2026';
    monter();
    await attendre(50);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it.each([
    ['personne sans accès', '', '/fr', false],
    ['accès payé valable', '{"unlocked":true,"expires":1893456000000}', '/fr', true],
    ['accès expiré', '{"unlocked":true,"expires":1}', '/fr', false],
    ['retour du paiement', '', '/fr?chat_unlocked=1', true],
  ])('bulle du chat, %s', async (_, acces, url, visible) => {
    localStorage.setItem(CLE, '{"vu":true}');
    if (acces) localStorage.setItem('bgm_chat_access', acces);
    window.history.replaceState(null, '', url);
    monter(<WidgetsFlottants locale="fr" />);
    await attendre(50);
    expect(Boolean(screen.queryByTestId('chat'))).toBe(visible);
  });
});

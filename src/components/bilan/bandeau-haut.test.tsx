// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../../messages/fr.json';
import nl from '../../../messages/nl.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';
import { bandeauVisible, voeuxVisibles } from '@/lib/bilan-2026';
import { BandeauBilanContenu, choixBandeauDuHaut } from './bandeau-haut';

// Le bandeau importe aussi l'alerte, dont le lien passe par la navigation de
// next-intl : sans objet ici, où seul le bandeau du bilan est rendu.
vi.mock('@/components/alerte-speciale', () => ({ AlerteSpeciale: () => null }));
vi.mock('@/i18n/navigation', () => ({ Link: 'a' }));

afterEach(() => cleanup());

const MESSAGES = { fr, nl, en, de } as const;

describe('bandeauVisible : du 22 décembre 2026 au 31 janvier 2027 inclus, et seulement sans donnée provisoire', () => {
  it.each([
    ['2026-12-21', [], false],
    ['2026-12-22', [], true],
    ['2027-01-31', [], true],
    ['2027-02-01', [], false],
    ['2026-12-22', ['f2'], false],
  ] as const)('%s, provisoires %j → %s', (jour, provisoires, attendu) => {
    expect(bandeauVisible(jour, [...provisoires])).toBe(attendu);
  });
});

describe('BandeauBilanContenu', () => {
  it.each([
    ['fr', 'Voir le bilan 2026', '/fr/bilan/2026'],
    ['nl', 'Bekijk het jaaroverzicht 2026', '/nl/jaaroverzicht/2026'],
    ['en', 'See the 2026 year in review', '/en/year-in-review/2026'],
    ['de', 'Den Jahresrückblick 2026 ansehen', '/de/jahresrueckblick/2026'],
  ] as const)('%s : un lien au nom explicite hors contexte, vers le chemin localisé', (locale, nom, href) => {
    const { getByRole } = render(
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Europe/Brussels">
        <BandeauBilanContenu locale={locale} />
      </NextIntlClientProvider>,
    );
    const lien = getByRole('link', { name: nom });
    expect(lien.getAttribute('href')).toBe(href);
  });
});

describe('voeuxVisibles : du 1er au 15 janvier 2027 inclus', () => {
  it.each([
    ['2026-12-31', false],
    ['2027-01-01', true],
    ['2027-01-15', true],
    ['2027-01-16', false],
  ] as const)('%s → %s', (jour, attendu) => {
    expect(voeuxVisibles(jour)).toBe(attendu);
  });
});

describe('BandeauBilanContenu : le vœu ouvre le bandeau, le texte du bilan revient ensuite', () => {
  it.each([
    ['fr', 'Bonne année 2027 !', 'Voir le bilan 2026'],
    ['nl', 'Gelukkig Nieuwjaar 2027!', 'Bekijk het jaaroverzicht 2026'],
    ['en', 'Happy New Year 2027!', 'See the 2026 year in review'],
    ['de', 'Frohes neues Jahr 2027!', 'Den Jahresrückblick 2026 ansehen'],
  ] as const)('%s', (locale, voeu, lien) => {
    const rendre = (voeux: boolean) => (
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Europe/Brussels">
        <BandeauBilanContenu locale={locale} voeux={voeux} />
      </NextIntlClientProvider>
    );
    const { container, getByRole, rerender } = render(rendre(true));
    expect(container.textContent!.startsWith(voeu)).toBe(true);
    expect(getByRole('link', { name: lien })).toBeTruthy();
    rerender(rendre(false));
    expect(container.textContent).not.toContain(voeu);
    expect(container.textContent).toContain(MESSAGES[locale].bilan2026.bandeauTexte);
  });
});

describe('choixBandeauDuHaut : le bilan remplace l\'alerte pendant sa période, l\'alerte revient après', () => {
  it.each([
    ['2026-12-21', [], 'alerte'],
    ['2026-12-22', [], 'bilan'],
    ['2027-01-31', [], 'bilan'],
    ['2027-02-01', [], 'alerte'],
    ['2026-12-22', ['f2'], 'alerte'],
  ] as const)('%s, provisoires %j → %s', (jour, provisoires, attendu) => {
    expect(choixBandeauDuHaut(jour, [...provisoires])).toBe(attendu);
  });
});

describe('BandeauBilanContenu : pas une alerte', () => {
  it('ni le mot « Alerte » ni les couleurs d\'avertissement, masqué à l\'impression', () => {
    const { container } = render(
      <NextIntlClientProvider locale="fr" messages={MESSAGES.fr} timeZone="Europe/Brussels">
        <BandeauBilanContenu locale="fr" />
      </NextIntlClientProvider>,
    );
    const aside = container.querySelector('aside[data-bandeau-bilan]');
    expect(aside).not.toBeNull();
    expect(aside!.textContent).not.toMatch(/Alerte/);
    expect(aside!.className).not.toMatch(/warning/);
    expect(aside!.className).toMatch(/print:hidden/);
  });
});

describe('pose du bandeau : layout, accueil, page du bilan', () => {
  const lire = (p: string) => readFileSync(resolve(__dirname, '../../app/[locale]', p), 'utf8');
  it('le layout rend <BandeauDuHaut locale={locale} /> et plus <AlerteSpeciale> directement', () => {
    const layout = lire('layout.tsx');
    expect(layout).toMatch(/<BandeauDuHaut locale=\{locale\} \/>/);
    expect(layout).not.toMatch(/<AlerteSpeciale/);
  });
  it("l'accueil ne pose plus de second bandeau du bilan", () => {
    expect(lire('page.tsx')).not.toMatch(/BandeauBilan/);
  });
  it('la page du bilan masque le bandeau qui renvoie vers elle', () => {
    expect(lire('bilan/2026/page.tsx')).toMatch(/data-masque-bandeau-bilan/);
    expect(readFileSync(resolve(__dirname, '../../app/globals.css'), 'utf8')).toMatch(
      /body:has\(\[data-masque-bandeau-bilan\]\) \[data-bandeau-bilan\] \{ display: none; \}/,
    );
  });
  it('la page du bilan passe ogParams « type=bilan »', () => {
    const page = readFileSync(resolve(__dirname, '../../app/[locale]/bilan/2026/page.tsx'), 'utf8');
    expect(page).toMatch(/ogParams:\s*'type=bilan'/);
  });
});

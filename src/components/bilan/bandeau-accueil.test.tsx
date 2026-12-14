// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import fr from '../../../messages/fr.json';
import nl from '../../../messages/nl.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';
import { bandeauVisible } from '@/lib/bilan-2026';
import { BandeauBilanContenu } from './bandeau-accueil';

afterEach(() => cleanup());

const MESSAGES = { fr, nl, en, de } as const;

describe('bandeauVisible : du 24 décembre 2026 au 31 janvier 2027 inclus, et seulement sans donnée provisoire', () => {
  it.each([
    ['2026-12-23', [], false],
    ['2026-12-24', [], true],
    ['2027-01-31', [], true],
    ['2027-02-01', [], false],
    ['2026-12-24', ['f2'], false],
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

describe('accueil : le bandeau est posé, et la page du bilan déclare sa carte de partage', () => {
  it('src/app/[locale]/page.tsx rend <BandeauBilan locale={locale} />', () => {
    const page = readFileSync(resolve(__dirname, '../../app/[locale]/page.tsx'), 'utf8');
    expect(page).toMatch(/<BandeauBilan locale=\{locale\} \/>/);
  });
  it('la page du bilan passe ogParams « type=bilan »', () => {
    const page = readFileSync(resolve(__dirname, '../../app/[locale]/bilan/2026/page.tsx'), 'utf8');
    expect(page).toMatch(/ogParams:\s*'type=bilan'/);
  });
});

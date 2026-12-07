// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Pagefind indexe le HTML statique sans lire les meta robots : tant qu'une
 * donnée du bilan reste provisoire (textes « à choisir »), la page doit porter
 * `data-pagefind-ignore` en plus de son noindex. Une fois tout publié, elle
 * entre dans la recherche du site.
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async () => (cle: string) => cle),
}));

vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('@/components/bilan/bilan-contenu', () => ({
  BilanContenu: () => <div data-testid="bilan-stub">bilan</div>,
}));

vi.mock('@/components/bilan/bilan.css', () => ({}));

vi.mock('@/lib/metadata', () => ({ buildMetadata: vi.fn(() => ({})) }));

vi.mock('@/lib/bilan-2026', async (original) => {
  const vrai = await original<typeof import('@/lib/bilan-2026')>();
  return {
    ...vrai,
    donneesProvisoires: vi.fn(
      () => (globalThis as { __provisoires?: string[] }).__provisoires ?? [],
    ),
  };
});

import Bilan2026Page from './page';

afterEach(() => {
  cleanup();
  delete (globalThis as { __provisoires?: string[] }).__provisoires;
});

async function rendre() {
  const jsx = await Bilan2026Page({ params: Promise.resolve({ locale: 'fr' }) });
  return render(jsx);
}

describe('bilan 2026 et recherche du site', () => {
  it('exclut la page de Pagefind tant qu’une donnée est provisoire', async () => {
    (globalThis as { __provisoires?: string[] }).__provisoires = ['fait-2'];
    const { container } = await rendre();
    expect(container.querySelector('[data-pagefind-ignore="all"]')).not.toBeNull();
  });

  it('laisse la page dans la recherche une fois tout publié', async () => {
    (globalThis as { __provisoires?: string[] }).__provisoires = [];
    const { container } = await rendre();
    expect(container.querySelector('[data-pagefind-ignore]')).toBeNull();
    expect(container.querySelector('[data-testid="bilan-stub"]')).not.toBeNull();
  });
});

// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import type { ReactNode } from 'react';
import { render, cleanup, screen } from '@testing-library/react';
import * as matchers from 'vitest-axe/matchers';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxeMatchers } from 'vitest-axe/matchers';

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  interface Assertion<T = any> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
expect.extend(matchers);

vi.mock('@/lib/analytics', () => ({ track: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: { pathname: string; params: { slug: string } };
    children: ReactNode;
  }) => (
    <a href={href.pathname.replace('[slug]', href.params.slug)} {...rest}>
      {children}
    </a>
  ),
}));

const { AlerteSpeciale } = await import('./alerte-speciale');

const ALERTE = {
  libelle: 'Alerte',
  message: 'Le gouvernement fédéral est en affaires courantes depuis le 12 décembre 2026.',
  lien: 'Ce qui change pour Bruxelles',
  slugLocalise: 'chute-gouvernement-federal',
  slug: 'chute-gouvernement-federal',
};

afterEach(() => cleanup());

describe('AlerteSpeciale', () => {
  it('écrit la gravité en toutes lettres, pas seulement en couleur (WCAG 1.4.1)', () => {
    const { container } = render(<AlerteSpeciale alerte={ALERTE} locale="fr" />);
    expect(container.querySelector('strong')?.textContent).toBe('Alerte :');
  });

  it('sépare par « : » sans espace hors du français', () => {
    const { container } = render(<AlerteSpeciale alerte={{ ...ALERTE, libelle: 'Alert' }} locale="en" />);
    expect(container.querySelector('strong')?.textContent).toBe('Alert:');
  });

  it('renvoie vers le dossier dans la langue de la page', () => {
    render(<AlerteSpeciale alerte={{ ...ALERTE, slugLocalise: 'val-federale-regering' }} locale="nl" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/dossiers/val-federale-regering');
  });

  it('porte le repère que globals.css masque sur la page du dossier, et se cache à l’impression', () => {
    const { container } = render(<AlerteSpeciale alerte={ALERTE} locale="fr" />);
    const aside = container.querySelector('aside');
    expect(aside?.hasAttribute('data-alerte-speciale')).toBe(true);
    expect(aside?.className).toContain('print:hidden');
  });

  it("n'offre aucun bouton pour la masquer (toujours visible, décision du 13/12/2026)", () => {
    render(<AlerteSpeciale alerte={ALERTE} locale="fr" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ne rend rien quand l’alerte est éteinte', () => {
    const { container } = render(<AlerteSpeciale alerte={null} locale="fr" />);
    expect(container.innerHTML).toBe('');
  });

  it('passe axe', async () => {
    const { container } = render(<AlerteSpeciale alerte={ALERTE} locale="fr" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

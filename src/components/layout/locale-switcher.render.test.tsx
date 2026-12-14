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

const NOMS: Record<string, string> = {
  switchTo: 'Changer de langue',
  fr: 'Français',
  nl: 'Nederlands',
  en: 'English',
  de: 'Deutsch',
};

const etat = vi.hoisted(() => ({
  pathname: '/domains/[slug]' as string,
  params: { slug: 'mobility' } as Record<string, string>,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'fr',
  useTranslations: () => (k: string) => NOMS[k],
}));
vi.mock('next/navigation', () => ({ useParams: () => etat.params }));
vi.mock('@/i18n/navigation', () => ({
  usePathname: () => etat.pathname,
  // Rend la cible telle que la reçoit Link : locale + motif + slug.
  Link: ({
    href,
    locale,
    children,
    ...rest
  }: {
    href: string | { pathname: string; params: { slug: string } };
    locale: string;
    children: ReactNode;
  }) => {
    const chemin =
      typeof href === 'string' ? href : href.pathname.replace('[slug]', href.params.slug);
    return (
      <a href={`/${locale}${chemin}`} hrefLang={locale} {...rest}>
        {children}
      </a>
    );
  },
}));

const { LocaleSwitcher } = await import('./locale-switcher');

afterEach(() => {
  cleanup();
  etat.pathname = '/domains/[slug]';
  etat.params = { slug: 'mobility' };
});

describe('LocaleSwitcher', () => {
  it("n'est plus un <select> : changer de langue demande d'activer un lien (WCAG 3.2.2)", () => {
    const { container } = render(<LocaleSwitcher />);
    expect(container.querySelector('select')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('marque la langue courante sans en faire un lien', () => {
    render(<LocaleSwitcher />);
    const courante = screen.getByText('FR').parentElement!;
    expect(courante.tagName).toBe('SPAN');
    expect(courante.getAttribute('aria-current')).toBe('true');
  });

  it('garde la page courante et son slug dans les autres langues', () => {
    render(<LocaleSwitcher />);
    const nl = screen.getByRole('link', { name: /Nederlands/ });
    expect(nl.getAttribute('href')).toBe('/nl/domains/mobility');
    expect(nl.getAttribute('lang')).toBe('nl');
  });

  it('suit une route statique sans slug', () => {
    etat.pathname = '/glossary';
    etat.params = {};
    render(<LocaleSwitcher />);
    expect(screen.getByRole('link', { name: /Deutsch/ }).getAttribute('href')).toBe('/de/glossary');
  });

  it('garde le code visible dans le nom accessible (WCAG 2.5.3)', () => {
    render(<LocaleSwitcher />);
    expect(screen.getByRole('link', { name: 'EN English' })).toBeTruthy();
  });

  it("nomme la liste et passe axe", async () => {
    const { container } = render(<LocaleSwitcher />);
    expect(screen.getByRole('list', { name: 'Changer de langue' })).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });
});

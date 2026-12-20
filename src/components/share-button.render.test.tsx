// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { render, cleanup, screen, fireEvent, act } from '@testing-library/react';
import * as matchers from 'vitest-axe/matchers';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxeMatchers } from 'vitest-axe/matchers';
import fr from '../../messages/fr.json';
import nl from '../../messages/nl.json';
import en from '../../messages/en.json';
import de from '../../messages/de.json';
import { ShareButton } from './share-button';

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  interface Assertion<T = any> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
expect.extend(matchers);

const M = fr.share;
const LABELS = {
  share: M.share,
  copyLink: M.copyLink,
  copied: M.copied,
  shareVia: M.shareVia,
  email: M.email,
  newWindow: M.newWindow,
};

function ouvrir() {
  render(<ShareButton url="https://governance.brussels/fr/x" title="Titre" labels={LABELS} />);
  fireEvent.click(screen.getByRole('button', { name: M.share }));
}

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});
afterEach(() => cleanup());

describe('ShareButton : accessibilité du panneau', () => {
  it('le panneau a un nom accessible', async () => {
    ouvrir();
    expect(await screen.findByRole('dialog', { name: M.shareVia })).toBeTruthy();
  });

  it('« Lien copié » est annoncé par une région live', async () => {
    ouvrir();
    const statut = screen.getByRole('status');
    expect(statut.textContent).toBe('');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: M.copyLink }));
    });
    expect(statut.textContent).toBe(M.copied);
  });

  it('chaque lien ou bouton qui ouvre une fenêtre le dit dans son nom', () => {
    ouvrir();
    for (const nom of ['LinkedIn', 'X', 'Facebook']) {
      expect(screen.getByRole('button', { name: `${nom} ${M.newWindow}` })).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: `WhatsApp ${M.newWindow}` })).toBeTruthy();
    // L'email ouvre le logiciel de messagerie, pas une fenêtre du navigateur.
    expect(screen.getByRole('link', { name: M.email })).toBeTruthy();
  });

  it('le survol change le fond : jamais hover:bg-neutral-50 sur un fond neutral-50', () => {
    ouvrir();
    const elements = [
      screen.getByRole('button', { name: M.share }),
      ...screen.getByRole('dialog').querySelectorAll('button, a'),
    ];
    for (const el of elements) {
      expect(el.className, el.textContent ?? '').not.toMatch(/(^|\s)hover:bg-neutral-50(\s|$)/);
      expect(el.className, el.textContent ?? '').toMatch(/(^|\s)hover:bg-neutral-100(\s|$)/);
    }
  });

  it('aucun texte sous 12 px', () => {
    ouvrir();
    const html = document.body.innerHTML;
    expect(html).not.toMatch(/text-\[(\d|1[01])(\.\d+)?px\]/);
  });

  it('aucune violation axe, panneau ouvert', async () => {
    ouvrir();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it('le libellé « nouvelle fenêtre » existe dans les quatre langues', () => {
    for (const m of [fr, nl, en, de]) expect(m.share.newWindow).toBeTruthy();
  });
});

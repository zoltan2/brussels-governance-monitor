// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import fr from '../../../../../messages/fr.json';
import nl from '../../../../../messages/nl.json';
import en from '../../../../../messages/en.json';
import de from '../../../../../messages/de.json';

/**
 * Le lien vers la vue immersive d'un dossier était écrit en français en dur
 * (texte visible et aria-label) dans les quatre langues du site.
 */
const page = readFileSync(join(__dirname, 'page.tsx'), 'utf8');

describe('lien « vue immersive » des dossiers', () => {
  it('ne contient plus de texte français en dur', () => {
    expect(page).not.toMatch(/>\s*Vue immersive\s*</);
    expect(page).not.toContain('aria-label="Ouvrir la vue immersive');
  });

  it('lit son libellé dans les messages', () => {
    expect(page).toContain("t('scrollyLink')");
  });

  it.each([
    ['fr', fr],
    ['nl', nl],
    ['en', en],
    ['de', de],
  ] as const)('%s : libellé présent et non vide', (_l, m) => {
    const v = (m.dossiers as Record<string, unknown>).scrollyLink;
    expect(typeof v).toBe('string');
    expect((v as string).trim().length).toBeGreaterThan(0);
  });
});

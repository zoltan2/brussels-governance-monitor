// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Textes sous 12 px relevés en ligne (partage, bandeau « ce qui a changé »,
 * table des matières, badge BÊTA des dossiers) : 12 px minimum (`text-xs`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FICHIERS = [
  'src/components/share-button.tsx',
  'src/components/what-changed-banner.tsx',
  'src/components/table-of-contents.tsx',
  'src/app/[locale]/dossiers/[slug]/page.tsx',
];

describe('aucun texte sous 12 px', () => {
  for (const f of FICHIERS) {
    it(f, () => {
      const source = readFileSync(join(process.cwd(), f), 'utf8');
      expect(source).not.toMatch(/text-\[(\d|1[01])(\.\d+)?px\]/);
    });
  }
});

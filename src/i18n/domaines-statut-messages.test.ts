// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * `domains.statusCitizen` s'affiche sous le titre d'une fiche DOMAINE
 * (`domains/[slug]/page.tsx`). La phrase parle donc du domaine : « Ce dossier
 * avance normalement » y désignait un autre type de page du site.
 */
import { describe, expect, it } from 'vitest';
import fr from '../../messages/fr.json';
import nl from '../../messages/nl.json';
import en from '../../messages/en.json';
import de from '../../messages/de.json';

const LANGUES = { fr, nl, en, de } as const;
const MOT_DOMAINE = { fr: /domaine/i, nl: /domein/i, en: /domain/i, de: /Bereich/ } as const;
const STATUTS = ['blocked', 'delayed', 'ongoing', 'resolved'] as const;

describe('phrase de statut sous le titre d’une fiche domaine', () => {
  for (const [langue, messages] of Object.entries(LANGUES) as [keyof typeof LANGUES, typeof fr][]) {
    it(`${langue} : parle du domaine, jamais d’un dossier`, () => {
      const phrases = messages.domains.statusCitizen as Record<string, string>;
      for (const statut of STATUTS) {
        expect(phrases[statut], statut).toMatch(MOT_DOMAINE[langue]);
        expect(phrases[statut], statut).not.toMatch(/dossier|issue/i);
        expect(phrases[statut], statut).not.toContain('—');
      }
    });
  }
});

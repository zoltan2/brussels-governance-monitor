// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { texteDePartageCommune } from './commune-partage';

describe('texte envoyé au partage d’une fiche commune', () => {
  it('reprend le titre, qui commence par le nom de la commune', () => {
    expect(texteDePartageCommune({ title: 'Ville-Test : transparence en progrès', commune: 'ville-test' })).toBe(
      'Ville-Test : transparence en progrès',
    );
  });

  it('garde un titre dont le préfixe est le nom traduit de la commune', () => {
    expect(texteDePartageCommune({ title: 'Teststad: pionier van transparantie', commune: 'ville-test' })).toBe(
      'Teststad: pionier van transparantie',
    );
  });

  it('ajoute le nom de la commune si le titre ne le porte pas', () => {
    expect(texteDePartageCommune({ title: 'Transparence en progrès', commune: 'ville-test' })).toBe(
      'Ville-Test : Transparence en progrès',
    );
  });

  it('la page commune passe ce texte au bouton, jamais le bourgmestre ni son parti', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/[locale]/communes/[slug]/page.tsx'), 'utf8');
    const bouton = page.slice(page.indexOf('<ShareButton'), page.indexOf('/>', page.indexOf('<ShareButton')));
    expect(bouton).toContain('description={texteDePartageCommune(card)}');
    expect(bouton).not.toMatch(/mayor/i);
  });
});

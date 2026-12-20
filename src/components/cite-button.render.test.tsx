// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import fr from '../../messages/fr.json';
import nl from '../../messages/nl.json';
import en from '../../messages/en.json';
import de from '../../messages/de.json';
import { CiteButton } from './cite-button';

afterEach(() => cleanup());

type Langue = 'fr' | 'nl' | 'en' | 'de';

function messages(l: Langue): Record<string, string> {
  return { fr, nl, en, de }[l].share as Record<string, string>;
}

/** Les libellés tels que les pages les passent, lus dans `messages/`. */
function labels(l: Langue) {
  const m = messages(l);
  return {
    cite: m.cite,
    standard: m.standard,
    academic: m.academic,
    copy: m.copy,
    copied: m.citationCopied,
    exportBibtex: m.exportBibtex,
    close: m.close,
    standardCitation: m.citeStandardTemplate,
    apaCitation: m.citeApaTemplate,
  };
}

function citation(l: Langue, onglet: 'standard' | 'academic'): string {
  const lab = labels(l);
  render(
    <CiteButton
      url="https://governance.brussels/x"
      title="Titre de test"
      date="2026-11-12"
      locale={l}
      labels={lab}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: lab.cite }));
  if (onglet === 'academic') fireEvent.click(screen.getByRole('tab', { name: lab.academic }));
  return screen.getByRole('tabpanel').textContent ?? '';
}

describe('CiteButton : citation dans la langue de la page', () => {
  it.each(['nl', 'en', 'de'] as const)('%s : aucune formule française', (l) => {
    for (const onglet of ['standard', 'academic'] as const) {
      const texte = citation(l, onglet);
      cleanup();
      expect(texte).not.toMatch(/Mis à jour|Récupéré|«|»/);
      expect(texte).toContain('Titre de test');
      expect(texte).toContain('https://governance.brussels/x');
    }
  });

  it('nl : formules néerlandaises', () => {
    expect(citation('nl', 'standard')).toContain('Bijgewerkt op 12 november 2026.');
    cleanup();
    expect(citation('nl', 'academic')).toMatch(/Geraadpleegd op .+, van https:\/\/governance\.brussels\/x/);
  });

  it('fr : le texte en ligne reste celui de la page française', () => {
    expect(citation('fr', 'standard')).toBe(
      'Brussels Governance Monitor, « Titre de test ». Mis à jour le 12 novembre 2026. https://governance.brussels/x',
    );
  });

  it('les deux modèles existent dans les quatre langues, avec leurs variables', () => {
    for (const l of ['fr', 'nl', 'en', 'de'] as const) {
      const m = messages(l);
      for (const v of ['{title}', '{date}', '{url}']) expect(m.citeStandardTemplate).toContain(v);
      for (const v of ['{title}', '{year}', '{date}', '{today}', '{url}']) expect(m.citeApaTemplate).toContain(v);
    }
  });
});

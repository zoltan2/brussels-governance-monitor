// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it, vi } from 'vitest';
import type { DossierCard } from '@/lib/content';

let dossierCourant: Partial<DossierCard> | null = null;

vi.mock('@/lib/a-la-une', () => ({ getDossierDuMoment: () => dossierCourant }));
vi.mock('@/lib/content', () => ({
  getLocalizedSlug: (card: DossierCard, locale: 'fr' | 'nl' | 'en' | 'de') =>
    card.localizedSlugs?.[locale] ?? card.slug,
}));
// localizedPath passe par la navigation next-intl, non chargée par vitest ici.
vi.mock('@/lib/metadata', () => ({
  localizedPath: (locale: string, path: string) => `/${locale}${path}`,
}));

const { lienDernierMagazine, dossierPourBienvenue } = await import('./bienvenue');

describe('lienDernierMagazine', () => {
  it('adresse permanente /latest/ du magazine, avec la barre finale', () => {
    expect(lienDernierMagazine('fr')).toBe('https://magazine.governance.brussels/latest/');
    expect(lienDernierMagazine('nl')).toBe('https://magazine.governance.brussels/nl/latest/');
    expect(lienDernierMagazine('en')).toBe('https://magazine.governance.brussels/en/latest/');
  });

  it("l'allemand, sans édition (/de/latest = 404 le 13/12/2026), reçoit l'édition anglaise", () => {
    expect(lienDernierMagazine('de')).toBe('https://magazine.governance.brussels/en/latest/');
  });
});

describe('dossierPourBienvenue', () => {
  it('préfère la description courte (seoDescription) et le slug de la langue', () => {
    dossierCourant = {
      slug: 'chute-gouvernement-federal',
      title: 'Val van de federale regering',
      summary: 'Chapeau long.',
      seoDescription: 'Description courte.',
      localizedSlugs: { nl: 'val-federale-regering' },
    };
    expect(dossierPourBienvenue('nl', 'https://governance.brussels')).toEqual({
      titre: 'Val van de federale regering',
      description: 'Description courte.',
      url: 'https://governance.brussels/nl/dossiers/val-federale-regering',
    });
  });

  it('sans description courte, reprend le chapeau', () => {
    dossierCourant = { slug: 'x', title: 'X', summary: 'Chapeau.' };
    expect(dossierPourBienvenue('fr', 'https://governance.brussels')?.description).toBe('Chapeau.');
  });

  it('sans aucun dossier, rend null (le mail omet le bloc)', () => {
    dossierCourant = null;
    expect(dossierPourBienvenue('fr', 'https://governance.brussels')).toBeNull();
  });
});

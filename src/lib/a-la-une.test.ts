// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it, vi } from 'vitest';
import type { DossierCard } from '@/lib/content';
import raw from '../../data/a-la-une.json';

// Les collections Velite ne sont pas chargées en test : seules les fonctions pures
// sont exercées, avec des cartes fabriquées.
vi.mock('@/lib/content', () => ({
  getDossierCards: () => [],
  getLocalizedSlug: (card: DossierCard, locale: 'fr' | 'nl' | 'en' | 'de') =>
    card.localizedSlugs?.[locale] ?? card.slug,
}));

const { aLaUneSchema, choisirDossierDuMoment, construireAlerte, ageAlerteJours, ALERTE_RAPPEL_JOURS } =
  await import('./a-la-une');

function carte(slug: string, lastModified: string, extra: Partial<DossierCard> = {}): DossierCard {
  return { slug, lastModified, locale: 'fr', title: slug, summary: '', ...extra } as DossierCard;
}

const donnees = aLaUneSchema.parse(raw);

describe('data/a-la-une.json', () => {
  it('respecte le schéma (le build échouerait sinon)', () => {
    expect(() => aLaUneSchema.parse(raw)).not.toThrow();
  });

  it('refuse une langue manquante', () => {
    const casse = structuredClone(raw) as { alerte: { message: Record<string, string> } };
    delete casse.alerte.message.de;
    expect(() => aLaUneSchema.parse(casse)).toThrow();
  });

  it("n'utilise aucun tiret long (règle éditoriale du site)", () => {
    expect(JSON.stringify(raw.alerte)).not.toMatch(/—/);
  });
});

describe('choisirDossierDuMoment', () => {
  const cartes = [
    carte('ancien', '2026-10-01'),
    carte('choisi', '2026-11-01'),
    carte('recent', '2026-12-10'),
  ];

  it('prend le dossier choisi', () => {
    expect(choisirDossierDuMoment(cartes, 'choisi', 'fr')?.slug).toBe('choisi');
  });

  it('sans choix, prend le dossier le plus récemment mis à jour', () => {
    expect(choisirDossierDuMoment(cartes, '', 'fr')?.slug).toBe('recent');
  });

  it('un choix introuvable (dossier retiré) retombe sur le plus récent', () => {
    expect(choisirDossierDuMoment(cartes, 'disparu', 'fr')?.slug).toBe('recent');
  });

  it('préfère un dossier qui existe dans la langue demandée', () => {
    const nl = [carte('repli-fr', '2026-12-12'), carte('vrai-nl', '2026-12-01', { locale: 'nl' })];
    expect(choisirDossierDuMoment(nl, '', 'nl')?.slug).toBe('vrai-nl');
  });

  it('rend null sans aucun dossier', () => {
    expect(choisirDossierDuMoment([], '', 'fr')).toBeNull();
  });
});

describe('construireAlerte', () => {
  const cartes = [carte('chute-gouvernement-federal', '2026-12-12', { localizedSlugs: { nl: 'val-federale-regering' } })];

  it('donne les textes de la langue et le slug localisé', () => {
    const a = construireAlerte(donnees, cartes, 'nl');
    expect(a?.message).toBe(raw.alerte.message.nl);
    expect(a?.slugLocalise).toBe('val-federale-regering');
    expect(a?.slug).toBe('chute-gouvernement-federal');
  });

  it("s'éteint quand active vaut false", () => {
    const eteinte = { ...donnees, alerte: { ...donnees.alerte, active: false } };
    expect(construireAlerte(eteinte, cartes, 'fr')).toBeNull();
  });

  it("ne s'affiche jamais vers un dossier qui n'existe pas (lien mort)", () => {
    expect(construireAlerte(donnees, [], 'fr')).toBeNull();
  });
});

describe('ageAlerteJours', () => {
  it('compte les jours depuis la mise en ligne', () => {
    expect(ageAlerteJours('2026-12-13', '2026-12-13')).toBe(0);
    expect(ageAlerteJours('2026-12-13', '2027-01-10')).toBe(ALERTE_RAPPEL_JOURS);
  });
});

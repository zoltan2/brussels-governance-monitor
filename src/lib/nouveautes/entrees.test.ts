// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import {
  ENTREES,
  ETIQUETTES,
  LANGUES_NOUVEAUTES,
  LIBELLES,
  TYPES_NOUVEAUTE,
  cheminRss,
  construireRss,
  entreesDuBandeau,
  entreesPubliees,
  filtrerParEtiquette,
  grouperParMois,
  vedetteDuMoment,
} from './index';
import { routing } from '@/i18n/routing';

describe('nouveautés : garde des données', () => {
  it('trie les entrées de la plus récente à la plus ancienne', () => {
    const dates = ENTREES.map((e) => e.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('écrit chaque date au format AAAA-MM-JJ, sur un jour qui existe', () => {
    for (const { id, date } of ENTREES) {
      expect(date, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), id).toBe(date);
    }
  });

  it('donne à chaque entrée un id unique, utilisable comme ancre', () => {
    const ids = ENTREES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  it('remplit le titre et le texte dans les quatre langues', () => {
    for (const entree of ENTREES) {
      expect(Object.keys(entree.textes).sort(), entree.id).toEqual([...LANGUES_NOUVEAUTES].sort());
      for (const langue of LANGUES_NOUVEAUTES) {
        const { titre, texte } = entree.textes[langue];
        expect(titre.trim().length, `${entree.id} ${langue} titre`).toBeGreaterThan(5);
        expect(texte.trim().length, `${entree.id} ${langue} texte`).toBeGreaterThan(20);
        expect(titre, `${entree.id} ${langue} titre sans point final`).not.toMatch(/\.$/);
      }
    }
  });

  it("n'utilise que des types et des étiquettes connus, une ou deux étiquettes par entrée", () => {
    for (const entree of ENTREES) {
      expect(TYPES_NOUVEAUTE, entree.id).toContain(entree.type);
      expect(entree.etiquettes.length, entree.id).toBeGreaterThanOrEqual(1);
      expect(entree.etiquettes.length, entree.id).toBeLessThanOrEqual(2);
      expect(new Set(entree.etiquettes).size, entree.id).toBe(entree.etiquettes.length);
      for (const etiquette of entree.etiquettes) expect(ETIQUETTES, entree.id).toContain(etiquette);
    }
  });

  it('utilise chaque étiquette au moins une fois (pas de filtre vide)', () => {
    for (const etiquette of ETIQUETTES) {
      expect(filtrerParEtiquette(ENTREES, etiquette).length, etiquette).toBeGreaterThan(0);
    }
  });

  it('désigne une vedette par mois au plus', () => {
    for (const { mois, entrees } of grouperParMois(ENTREES)) {
      expect(entrees.filter((e) => e.vedette).length, mois).toBeLessThanOrEqual(1);
    }
  });

  // Les textes sont publics : rien de ce qui trahit l'atelier ne doit y figurer.
  const MOTIFS_INTERNES: [string, RegExp][] = [
    ['empreinte hexadécimale', /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/],
    ['« PR »', /\bPRs?\b/],
    ['numéro de demande de fusion', /#\d+/],
    ['« lot »', /\blots?\b/i],
    ['« refactor »', /refactor/i],
    ['« commit »', /\bcommits?\b/i],
    ['extension de fichier', /\.(tsx?|jsx?|mjs|json|mdx?|css|ya?ml|sh|py|sql|html?)\b/i],
    ['chemin de fichier', /\b(src|scripts|content|node_modules)\//],
    ['tiret cadratin', /—/],
  ];

  it('ne laisse passer aucun texte interne', () => {
    for (const entree of ENTREES) {
      for (const langue of LANGUES_NOUVEAUTES) {
        const { titre, texte } = entree.textes[langue];
        for (const [nom, motif] of MOTIFS_INTERNES) {
          expect(`${titre}\n${texte}`, `${entree.id} ${langue} : ${nom}`).not.toMatch(motif);
        }
      }
    }
  });

  it('les motifs internes attrapent bien ce qu’ils visent', () => {
    const fautifs = ['voir cf060fedc', 'la PR est fusionnée', 'ticket #964', 'le lot 2', 'page.tsx', 'src/lib/x'];
    for (const texte of fautifs) {
      expect(MOTIFS_INTERNES.some(([, motif]) => motif.test(texte)), texte).toBe(true);
    }
  });
});

describe('nouveautés : sélection', () => {
  it("cache une entrée datée dans le futur jusqu'à son jour", () => {
    const [premiere] = ENTREES;
    const veille = new Date(`${premiere.date}T00:00:00Z`);
    veille.setUTCDate(veille.getUTCDate() - 1);
    const jourAvant = veille.toISOString().slice(0, 10);
    expect(entreesPubliees(jourAvant).map((e) => e.id)).not.toContain(premiere.id);
    expect(entreesPubliees(premiere.date).map((e) => e.id)).toContain(premiere.id);
  });

  it('réserve le bandeau de l’accueil aux trois plus récentes, sans les « Petits plus »', () => {
    const bandeau = entreesDuBandeau(entreesPubliees('2026-12-08'));
    expect(bandeau.map((e) => e.id)).toEqual([
      'fiche-culture-niveaux-de-pouvoir',
      'magazine-neerlandais-anglais',
      'magazine-sur-telephone',
    ]);
  });

  it('nomme toutes les entrées « Petits plus » selon la même forme', () => {
    const petitsPlus = ENTREES.filter((e) => e.id.startsWith('petits-plus'));
    expect(petitsPlus.length).toBeGreaterThan(0);
    for (const e of petitsPlus) expect(e.id).toMatch(/^petits-plus-\d{4}-\d{2}$/);
  });

  it('regroupe par mois sans changer l’ordre', () => {
    const groupes = grouperParMois(ENTREES);
    expect(groupes.flatMap((g) => g.entrees)).toEqual([...ENTREES]);
    const mois = groupes.map((g) => g.mois);
    expect(new Set(mois).size).toBe(mois.length);
  });

  it('prend pour vedette du moment la plus récente', () => {
    const publiees = entreesPubliees('2026-12-08');
    expect(vedetteDuMoment(publiees)?.id).toBe('magazine-neerlandais-anglais');
  });
});

describe('nouveautés : libellés et adresses', () => {
  it('couvre exactement les langues du site', () => {
    expect([...LANGUES_NOUVEAUTES].sort()).toEqual([...routing.locales].sort());
    expect(Object.keys(LIBELLES).sort()).toEqual([...routing.locales].sort());
  });

  it('nomme chaque type et chaque étiquette dans chaque langue', () => {
    for (const langue of LANGUES_NOUVEAUTES) {
      for (const type of TYPES_NOUVEAUTE) expect(LIBELLES[langue].types[type], `${langue} ${type}`).toBeTruthy();
      for (const etiquette of ETIQUETTES) {
        expect(LIBELLES[langue].etiquettes[etiquette], `${langue} ${etiquette}`).toBeTruthy();
      }
    }
  });

  it('aligne les adresses du fil RSS sur le routage de la page', () => {
    const chemins = routing.pathnames['/whats-new'];
    for (const langue of LANGUES_NOUVEAUTES) {
      expect(cheminRss(langue)).toBe(`/${langue}${chemins[langue]}/rss.xml`);
    }
  });
});

describe('nouveautés : fil RSS', () => {
  const xml = construireRss({
    langue: 'fr',
    entrees: ENTREES,
    adressePage: 'https://governance.brussels/fr/nouveautes',
    adresseFil: 'https://governance.brussels/fr/nouveautes/rss.xml',
  });

  it('produit un document XML bien formé, avec un élément par entrée', () => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelectorAll('channel > item').length).toBe(ENTREES.length);
    expect(doc.querySelector('channel > language')?.textContent).toBe('fr-BE');
  });

  it("donne à chaque élément l'identifiant stable et l'ancre de l'entrée", () => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const premier = doc.querySelector('channel > item')!;
    const entree = ENTREES[0];
    expect(premier.querySelector('guid')?.textContent).toBe(`governance.brussels:nouveautes:${entree.id}`);
    expect(premier.querySelector('link')?.textContent).toBe(
      `https://governance.brussels/fr/nouveautes#${entree.id}`,
    );
    expect(Number.isNaN(Date.parse(premier.querySelector('pubDate')?.textContent ?? ''))).toBe(false);
  });
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import {
  LANGUES_DIGEST,
  OUTILS_PAR_LANGUE,
  TEXTES_A_DECOUVRIR,
  outilDeLaSemaine,
  outilEnTete,
  type CleOutil,
} from './digest-a-decouvrir';

const SITE = 'https://governance.brussels';
const MAG_FR = 'https://magazine.governance.brussels/s50/';
const MAG_NL = 'https://magazine.governance.brussels/nl/s50/';
const MAG_EN = 'https://magazine.governance.brussels/en/s50/';

/** Les semaines 2026-w01 à 2026-w53, puis 2027-w01 à 2027-w10. */
const SEMAINES = [
  ...Array.from({ length: 53 }, (_, i) => `2026-w${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 10 }, (_, i) => `2027-w${String(i + 1).padStart(2, '0')}`),
];

function magazinePour(locale: string): string | undefined {
  return { fr: MAG_FR, nl: MAG_NL, en: MAG_EN }[locale];
}

describe('outils proposés par langue', () => {
  it('seuls les outils qui existent dans la langue du mail', () => {
    expect(OUTILS_PAR_LANGUE.fr).toEqual(['magazine', 'signal', 'stuut', 'amai', 'quiz', 'question-du-jour', 'radar']);
    // Le Signal ne paraît qu'en français ; le Stuut n'existe qu'en français ;
    // le magazine n'a pas d'édition allemande (MAGAZINE_LOCALES).
    expect(OUTILS_PAR_LANGUE.nl).toEqual(['magazine', 'amai', 'quiz', 'question-du-jour', 'radar']);
    expect(OUTILS_PAR_LANGUE.en).toEqual(['magazine', 'amai', 'quiz', 'question-du-jour', 'radar']);
    expect(OUTILS_PAR_LANGUE.de).toEqual(['amai', 'quiz', 'question-du-jour', 'radar']);
  });

  it('chaque outil proposé a un nom et une description dans sa langue, sans tiret long', () => {
    for (const locale of LANGUES_DIGEST) {
      const textes = TEXTES_A_DECOUVRIR[locale];
      expect(textes.intitule.length).toBeGreaterThan(0);
      for (const cle of OUTILS_PAR_LANGUE[locale]) {
        const outil = textes.outils[cle];
        expect(outil, `${locale}/${cle}`).toBeDefined();
        expect(outil!.nom.length).toBeGreaterThan(0);
        expect(outil!.description.length).toBeGreaterThan(20);
        expect(outil!.nom + outil!.description + textes.intitule).not.toContain('—');
      }
    }
  });
});

describe('outilDeLaSemaine', () => {
  it('est déterministe : même semaine, même langue, même outil', () => {
    for (const locale of LANGUES_DIGEST) {
      const a = outilDeLaSemaine('2026-w50', locale, { siteUrl: SITE, magazineUrl: magazinePour(locale) });
      const b = outilDeLaSemaine('2026-w50', locale, { siteUrl: SITE, magazineUrl: magazinePour(locale) });
      expect(a).toEqual(b);
    }
  });

  it('change d’une semaine à l’autre et passe par tous les outils de la langue', () => {
    for (const locale of LANGUES_DIGEST) {
      const vus = new Set<CleOutil>();
      let precedent: CleOutil | null = null;
      for (const semaine of SEMAINES) {
        const o = outilDeLaSemaine(semaine, locale, { siteUrl: SITE, magazineUrl: magazinePour(locale) })!;
        expect(o.cle, `${locale} ${semaine}`).not.toBe(precedent);
        precedent = o.cle;
        vus.add(o.cle);
      }
      const attendus = OUTILS_PAR_LANGUE[locale].filter((c) => c !== outilEnTete(locale));
      expect([...vus].sort()).toEqual([...attendus].sort());
    }
  });

  it('la rotation continue sans à-coup au changement d’année (2026-w53 → 2027-w01)', () => {
    const ordre = OUTILS_PAR_LANGUE.de.filter((c) => c !== outilEnTete('de'));
    const a = outilDeLaSemaine('2026-w53', 'de', { siteUrl: SITE })!.cle;
    const b = outilDeLaSemaine('2027-w01', 'de', { siteUrl: SITE })!.cle;
    expect(ordre.indexOf(b)).toBe((ordre.indexOf(a) + 1) % ordre.length);
  });

  it('ne reprend jamais l’outil du lien d’en-tête (fr : Stuut, sinon : quiz)', () => {
    expect(outilEnTete('fr')).toBe('stuut');
    expect(outilEnTete('nl')).toBe('quiz');
    expect(outilEnTete('en')).toBe('quiz');
    expect(outilEnTete('de')).toBe('quiz');
    for (const locale of LANGUES_DIGEST) {
      for (const semaine of SEMAINES) {
        const o = outilDeLaSemaine(semaine, locale, { siteUrl: SITE, magazineUrl: magazinePour(locale) })!;
        expect(o.cle).not.toBe(outilEnTete(locale));
      }
    }
  });

  it('sans magazine cette semaine, prend l’outil suivant', () => {
    // Trouver la semaine où la rotation française tombe sur le magazine.
    const semaine = SEMAINES.find(
      (s) => outilDeLaSemaine(s, 'fr', { siteUrl: SITE, magazineUrl: MAG_FR })!.cle === 'magazine',
    )!;
    expect(semaine).toBeDefined();
    expect(outilDeLaSemaine(semaine, 'fr', { siteUrl: SITE })!.cle).toBe('signal');
    for (const locale of LANGUES_DIGEST) {
      for (const s of SEMAINES) {
        expect(outilDeLaSemaine(s, locale, { siteUrl: SITE })!.cle).not.toBe('magazine');
      }
    }
  });

  it('écarte un lien magazine qui n’est pas l’édition de la langue du mail', () => {
    const semaine = SEMAINES.find(
      (s) => outilDeLaSemaine(s, 'nl', { siteUrl: SITE, magazineUrl: MAG_NL })!.cle === 'magazine',
    )!;
    // Pas d'édition néerlandaise cette semaine : magazineUrlForSubscriber rend l'édition française.
    expect(outilDeLaSemaine(semaine, 'nl', { siteUrl: SITE, magazineUrl: MAG_FR })!.cle).not.toBe('magazine');
    // Allemand : aucune édition, le lien reçu est toujours l'édition française.
    for (const s of SEMAINES) {
      expect(outilDeLaSemaine(s, 'de', { siteUrl: SITE, magazineUrl: MAG_FR })!.cle).not.toBe('magazine');
    }
  });

  it('toutes les adresses sont en https, avec les paramètres de suivi de la campagne', () => {
    for (const locale of LANGUES_DIGEST) {
      for (const semaine of SEMAINES) {
        const o = outilDeLaSemaine(semaine, locale, { siteUrl: SITE, magazineUrl: magazinePour(locale) })!;
        const url = new URL(o.url);
        expect(url.protocol).toBe('https:');
        expect(url.searchParams.get('utm_source')).toBe('bgm-digest');
        expect(url.searchParams.get('utm_medium')).toBe('email');
        expect(url.searchParams.get('utm_campaign')).toBe('decouvrir');
        expect(url.searchParams.get('utm_content')).toBe(o.cle);
      }
    }
  });

  it('chaque outil vise sa page réelle', () => {
    const urls: Partial<Record<CleOutil, string>> = {};
    for (const semaine of SEMAINES) {
      const o = outilDeLaSemaine(semaine, 'fr', { siteUrl: SITE, magazineUrl: MAG_FR })!;
      urls[o.cle] = o.url.split('?')[0];
    }
    expect(urls).toEqual({
      magazine: MAG_FR,
      signal: `${SITE}/fr/signal`,
      amai: 'https://amai.governance.brussels/fr.html',
      quiz: `${SITE}/fr/quiz`,
      'question-du-jour': `${SITE}/fr`,
      radar: `${SITE}/fr/radar`,
    });
    const urlsDe: Partial<Record<CleOutil, string>> = {};
    for (const semaine of SEMAINES) {
      const o = outilDeLaSemaine(semaine, 'de', { siteUrl: SITE })!;
      urlsDe[o.cle] = o.url.split('?')[0];
    }
    expect(urlsDe).toEqual({
      amai: 'https://amai.governance.brussels/de.html',
      'question-du-jour': `${SITE}/de`,
      radar: `${SITE}/de/radar`,
    });
    const nl = SEMAINES.map((s) => outilDeLaSemaine(s, 'nl', { siteUrl: SITE, magazineUrl: MAG_NL })!).find(
      (o) => o.cle === 'magazine',
    )!;
    expect(nl.url.split('?')[0]).toBe(MAG_NL);
  });

  it('langue inconnue : retombe sur le français, comme le gabarit', () => {
    expect(outilDeLaSemaine('2026-w50', 'xx', { siteUrl: SITE })).toEqual(
      outilDeLaSemaine('2026-w50', 'fr', { siteUrl: SITE }),
    );
  });

  it('semaine illisible : aucun bloc plutôt qu’un outil au hasard', () => {
    expect(outilDeLaSemaine('preview', 'fr', { siteUrl: SITE })).toBeNull();
    expect(outilDeLaSemaine('2026-w5', 'fr', { siteUrl: SITE })).toBeNull();
    expect(outilDeLaSemaine('2026-w54', 'fr', { siteUrl: SITE })).toBeNull();
    expect(outilDeLaSemaine('2025-w53', 'fr', { siteUrl: SITE })).toBeNull(); // 2025 n'a que 52 semaines ISO
  });

  it('accepte aussi la casse ISO « 2026-W50 »', () => {
    expect(outilDeLaSemaine('2026-W50', 'fr', { siteUrl: SITE })).toEqual(
      outilDeLaSemaine('2026-w50', 'fr', { siteUrl: SITE }),
    );
  });

  it('semaines ancrées : le calendrier ne bouge pas sans qu’on le veuille', () => {
    // Verrou : si l'ordre ou l'ancrage change, ce test le signale.
    const fr = (s: string) => outilDeLaSemaine(s, 'fr', { siteUrl: SITE, magazineUrl: MAG_FR })!.cle;
    expect(['2026-w50', '2026-w51', '2026-w52', '2026-w53', '2027-w01', '2027-w02'].map(fr)).toEqual([
      'magazine',
      'signal',
      'amai',
      'quiz',
      'question-du-jour',
      'radar',
    ]);
    // Digest du lundi 14/12/2026 : préparé le dimanche 13/12, semaine 2026-w50.
    const w50 = (locale: string, magazineUrl?: string) =>
      outilDeLaSemaine('2026-w50', locale, { siteUrl: SITE, magazineUrl })!.cle;
    expect([w50('fr', MAG_FR), w50('nl', MAG_NL), w50('en', MAG_EN), w50('de')]).toEqual([
      'magazine',
      'question-du-jour',
      'question-du-jour',
      'amai',
    ]);
    expect([w50('fr'), w50('nl'), w50('en'), w50('de')]).toEqual(['signal', 'question-du-jour', 'question-du-jour', 'amai']);
    // Semaine 2026-w51, pour mémoire.
    const w51 = (locale: string) => outilDeLaSemaine('2026-w51', locale, { siteUrl: SITE })!.cle;
    expect([w51('fr'), w51('nl'), w51('en'), w51('de')]).toEqual(['signal', 'radar', 'radar', 'question-du-jour']);
  });
});

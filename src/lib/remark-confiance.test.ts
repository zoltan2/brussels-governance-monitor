/**
 * Le greffon est exécuté dans la vraie chaîne MDX (`@mdx-js/mdx`, celle de
 * Velite), sur des phrases recopiées des fiches, puis rendu en HTML.
 */
import { describe, it, expect } from 'vitest';
import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import remarkConfiance, { LIBELLE, VALEURS, langueDuFichier } from './remark-confiance';

async function rendre(source: string, chemin: string): Promise<string> {
  const { default: Contenu } = await evaluate(
    { value: source, path: chemin },
    { ...runtime, remarkPlugins: [remarkConfiance] },
  );
  return renderToStaticMarkup(createElement(Contenu));
}

describe('niveaux de confiance dans le corps des fiches', () => {
  it('traduit la valeur en italique et garde le libellé, en français', async () => {
    const html = await rendre('Source : [BX1](https://bx1.be/x). Confiance : *estimated*.', 'commune-cards/jette.fr.mdx');
    expect(html).toContain('Confiance : <em>estimation BGM</em>.');
    expect(html).not.toContain('estimated');
  });

  it('unifie le libellé néerlandais et traduit la valeur sans mise en forme', async () => {
    const html = await rendre('Bron: [BRUZZ](https://bruzz.be/x). Vertrouwen: official.', 'domain-cards/x.nl.mdx');
    expect(html).toContain('Betrouwbaarheid: officiële bron.');
    expect(html).not.toContain('Vertrouwen');
  });

  it('unifie les variantes allemandes', async () => {
    const html = await rendre(
      'Quelle: [A](https://a.be). Zuverlässigkeit: *unconfirmed*. Vertrauensniveau: offiziell.',
      'dossiers/x.de.mdx',
    );
    expect(html).toContain('Vertrauen: <em>unbestätigt</em>.');
    expect(html).toContain('Vertrauen: offiziell.');
    expect(html).not.toMatch(/Zuverlässigkeit|Vertrauensniveau/);
  });

  it('traduit en anglais aussi', async () => {
    const html = await rendre('Source: [A](https://a.be). Confidence: *official*.', 'commune-cards/x.en.mdx');
    expect(html).toContain('Confidence: <em>official source</em>.');
  });

  it('traduit les valeurs suivantes de la même phrase, en gras', async () => {
    const html = await rendre(
      'Confiance : **official** (cadre juridique) ; **unconfirmed** (nombre de participants). Le texte continue.',
      'domain-cards/digital.fr.mdx',
    );
    expect(html).toContain('Confiance : <strong>source officielle</strong> (cadre juridique) ; <strong>non confirmé</strong>');
  });

  it('garde une précision qui suit la valeur', async () => {
    const html = await rendre('Confiance : official pour les chiffres, unconfirmed pour le calendrier.', 'x.fr.mdx');
    expect(html).toContain('Confiance : source officielle pour les chiffres, non confirmé pour le calendrier.');
  });

  it('traduit une valeur écrite en code en ligne, et la rend en texte', async () => {
    const html = await rendre('Konfidenz: `official` für die Gerichtsentscheidung.', 'dossiers/x.de.mdx');
    expect(html).toContain('Vertrauen: offizielle Quelle für die Gerichtsentscheidung.');
    expect(html).not.toContain('<code>');
  });

  it("traduit l'autre borne d'une fourchette", async () => {
    const html = await rendre('Confiance : non confirmé à estimated (position de la commune).', 'x.fr.mdx');
    expect(html).toContain('Confiance : non confirmé à estimation BGM (position de la commune).');
  });

  it("ne touche pas un mot anglais hors du motif, ni un libellé sans valeur", async () => {
    const html = await rendre(
      'The official figures are estimated. Confidence: the press reports differ.',
      'x.en.mdx',
    );
    expect(html).toContain('The official figures are estimated. Confidence: the press reports differ.');
  });

  it("n'agit pas sans langue dans le nom du fichier", async () => {
    const html = await rendre('Confiance : *estimated*.', 'digest/2026-w49.mdx');
    expect(html).toContain('Confiance : <em>estimated</em>.');
  });

  it('a un libellé et trois valeurs dans chacune des quatre langues', () => {
    for (const l of ['fr', 'nl', 'en', 'de'] as const) {
      expect(LIBELLE[l]).toBeTruthy();
      expect(Object.keys(VALEURS[l]).sort()).toEqual(['estimated', 'official', 'unconfirmed']);
    }
    expect(langueDuFichier('/a/b/c.nl.mdx')).toBe('nl');
  });
});

describe('branchement dans Velite', () => {
  it('velite.config.ts déclare le greffon pour toutes les collections MDX', async () => {
    const { readFileSync } = await import('node:fs');
    const config = readFileSync(new URL('../../velite.config.ts', import.meta.url), 'utf8');
    expect(config).toMatch(/import remarkConfiance from '\.\/src\/lib\/remark-confiance'/);
    expect(config).toMatch(/mdx:\s*\{[^}]*remarkPlugins:\s*\[[^\]]*remarkConfiance/);
  });
});

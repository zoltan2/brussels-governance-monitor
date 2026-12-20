// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, within } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import fr from '../../../messages/fr.json';
import nl from '../../../messages/nl.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';
import { getBilan, type Bilan, type Langue } from '@/lib/bilan-2026';
import { BilanContenu, type Traduire } from './bilan-contenu';
import { CourbeVisites } from './courbe-visites';
import { GrandChiffre } from './grand-chiffre';
import { Tuile } from './tuile';

afterEach(() => cleanup());

const MESSAGES = { fr, nl, en, de } as const;
const css = readFileSync(resolve(__dirname, 'bilan.css'), 'utf8');
const cssSansCommentaires = css.replace(/\/\*[\s\S]*?\*\//g, '');

function traducteur(locale: Langue): Traduire {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: 'bilan2026' });
  return (cle, valeurs) => t(cle as never, valeurs as never);
}

/** Corps de la PREMIÈRE règle dont le sélecteur est exactement `selecteur` (hors @media). */
function regle(selecteur: string): string {
  const re = new RegExp(`(^|})\\s*${selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm');
  const m = cssSansCommentaires.match(re);
  if (!m) throw new Error(`Règle introuvable dans bilan.css : ${selecteur}`);
  return m[2];
}

/** Toutes les déclarations qui s'appliquent à une classe (règles où elle figure, @media compris). */
function declarationsDe(classe: string): string {
  const out: string[] = [];
  for (const m of cssSansCommentaires.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selecteurs = m[1].split(',').map((s) => s.trim());
    if (selecteurs.some((s) => new RegExp(`\\.${classe}(?![\\w-])`).test(s))) out.push(m[2]);
  }
  return out.join(';');
}

/** Classes portées par un élément ET leurs ancêtres jusqu'à la tuile. */
function hautNowrap(el: Element): boolean {
  for (let e: Element | null = el; e && !e.classList.contains('bilan-tuile'); e = e.parentElement) {
    for (const c of Array.from(e.classList)) {
      if (/white-space:\s*nowrap/.test(declarationsDe(c))) return true;
    }
  }
  return false;
}

describe('bilan.css : les règles qui tiennent la mise en page', () => {
  it('le grand chiffre ne passe jamais à la ligne (règle réelle, pas seulement le nom de classe)', () => {
    expect(regle('.bilan-chiffre')).toMatch(/white-space:\s*nowrap/);
  });

  it('la taille du grand chiffre est bornée par la largeur de la tuile (cqi) et la tuile est un conteneur', () => {
    for (const taille of ['.bilan-xxl', '.bilan-xl']) {
      expect(regle(taille), taille).toMatch(/font-size:\s*min\([^;]*cqi/);
    }
    expect(regle('.bilan-tuile')).toMatch(/container-type:\s*inline-size/);
  });

  it('un chapitre fait AU MOINS la hauteur de l\'écran, jamais une hauteur bloquée', () => {
    const chap = regle('.bilan-chapitre');
    expect(chap).toMatch(/min-height:\s*100svh/);
    expect(chap).not.toMatch(/(^|[;\s])height\s*:/);
    expect(cssSansCommentaires).not.toMatch(/(?<!min-)height:\s*100s?vh/);
    expect(cssSansCommentaires).not.toMatch(/(^|[^-])max-height:/);
  });

  it('arrêt doux au défilement, coupé sous prefers-reduced-motion', () => {
    expect(cssSansCommentaires).toMatch(/scroll-snap-type:\s*y proximity/);
    const reduit = cssSansCommentaires.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?\})\s*\}/);
    expect(reduit, 'bloc prefers-reduced-motion introuvable').not.toBeNull();
    expect(reduit![1]).toMatch(/scroll-snap-type:\s*none/);
  });

  it('les arrêts tiennent compte de l\'en-tête du site (scroll-padding-top)', () => {
    expect(cssSansCommentaires).toMatch(/scroll-padding-top:/);
  });

  it('grille de six colonnes, deux sous 760 px', () => {
    expect(regle('.bilan-grille')).toMatch(/grid-template-columns:\s*repeat\(6,/);
    const mobile = cssSansCommentaires.match(/@media\s*\(max-width:\s*760px\)\s*\{([\s\S]*?)\n\}/);
    expect(mobile).not.toBeNull();
    expect(mobile![1]).toMatch(/grid-template-columns:\s*repeat\(2,/);
  });

  it('aucune couleur écrite en dur : seulement des tokens bilan', () => {
    expect(cssSansCommentaires).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|oklch\(|hsl\(/i);
    for (const m of cssSansCommentaires.matchAll(/var\(--color-([a-z0-9-]+)/g)) {
      expect(m[1]).toMatch(/^bilan-/);
    }
  });
});

describe('GrandChiffre', () => {
  it('porte la classe dont la règle impose nowrap, et le nombre de caractères pour borner la taille', () => {
    const { container } = render(<GrandChiffre valeur="+158 %" taille="xxl" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.classList.contains('bilan-chiffre')).toBe(true);
    expect(el.classList.contains('bilan-xxl')).toBe(true);
    expect(el.textContent).toBe('+158 %');
    expect(el.style.getPropertyValue('--bilan-car')).toBe('6.5'); // six caractères, « % » compté 1,5
  });
});

describe('CourbeVisites', () => {
  const { projet } = getBilan();

  it('en allemand : role="img" et une alternative qui donne les dix valeurs et les mois en allemand', () => {
    const { container } = render(
      <CourbeVisites
        points={projet.visites}
        locale="de"
        depart={projet.depart}
        arrivee={projet.arrivee}
        alternative={(liste) => traducteur('de')('courbeAlt', { liste })}
      />,
    );
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    const alt = svg.getAttribute('aria-label')!;
    for (const v of ['2.546', '2.434', '1.697', '1.848', '3.831', '3.848', '4.349', '5.807', '6.282', '7.168']) {
      expect(alt).toContain(v);
    }
    for (const mois of ['Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November']) {
      expect(alt).toContain(mois);
    }
    expect(alt).toMatch(/^Monatliche Besuche 2026/);
  });

  it('en français : espaces insécables fines et mois français', () => {
    const { container } = render(
      <CourbeVisites
        points={projet.visites}
        locale="fr"
        depart={projet.depart}
        arrivee={projet.arrivee}
        alternative={(liste) => traducteur('fr')('courbeAlt', { liste })}
      />,
    );
    const alt = container.querySelector('svg')!.getAttribute('aria-label')!;
    expect(alt).toContain('février 2 546');
    expect(alt).toContain('octobre 6 282');
  });

  it('les points sont calculés depuis les données (le plus haut en haut)', () => {
    const { container } = render(
      <CourbeVisites points={projet.visites} locale="fr" depart="2026-03" arrivee="2026-11" alternative={(l) => l} />,
    );
    const pts = container.querySelector('polyline')!.getAttribute('points')!.trim().split(/\s+/);
    expect(pts).toHaveLength(10);
    const ys = pts.map((p) => Number(p.split(',')[1]));
    expect(Math.min(...ys)).toBe(ys[9]); // novembre, le maximum
    expect(Math.max(...ys)).toBe(ys[2]); // avril, le creux
  });
});

describe('Tuile', () => {
  const libelles = { source: 'Source', confiance: 'officiel', lien: 'Voir la page' };

  it('affiche le libellé de la source, un lien vers elle et sa confiance', () => {
    const { container } = render(
      <Tuile
        variante="nuit"
        etiquette="Climat"
        source={{ libelle: 'Bruxelles Environnement', url: 'https://environnement.brussels/x', confiance: 'official' }}
        libelles={libelles}
      >
        <p>contenu</p>
      </Tuile>,
    );
    const src = container.querySelector('.bilan-src')!;
    expect(src.textContent).toContain('Bruxelles Environnement');
    expect(src.textContent).toContain('officiel');
    expect(within(src as HTMLElement).getByRole('link').getAttribute('href')).toBe('https://environnement.brussels/x');
  });

  it('un lien interne rend un <a> vers le chemin localisé, avec un nom explicite', () => {
    const { getByRole } = render(
      <Tuile variante="ambre" etiquette="Communes" lien="/nl/gemeenten" libelles={libelles}>
        <p>x</p>
      </Tuile>,
    );
    const a = getByRole('link');
    expect(a.getAttribute('href')).toBe('/nl/gemeenten');
    expect(a.textContent).toContain('Voir la page');
    expect(a.textContent).toContain('Communes');
  });
});

describe('BilanContenu (page complète)', () => {
  function rendre(locale: Langue, bilan: Bilan = getBilan()) {
    return render(<BilanContenu bilan={bilan} locale={locale} t={traducteur(locale)} />);
  }

  it('quatre chapitres, chacun étiqueté par un titre', () => {
    const { container } = rendre('fr');
    const chapitres = container.querySelectorAll('section.bilan-chapitre');
    expect(chapitres).toHaveLength(4);
    for (const c of Array.from(chapitres)) {
      const id = c.getAttribute('aria-labelledby')!;
      const titre = document.getElementById(id);
      expect(titre && c.contains(titre), id).toBe(true);
      expect(titre!.textContent?.trim()).toBeTruthy();
    }
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('h1')!.textContent).toContain('Bruxelles');
  });

  it('la hausse d\'audience est calculée depuis les données, pas écrite en dur', () => {
    const b = structuredClone(getBilan());
    expect(rendre('fr', b).container.textContent).toContain('+194 %');
    cleanup();
    b.projet.arrivee = '2026-09';
    expect(rendre('fr', b).container.textContent).toContain('+139 %');
  });

  it('la mosaïque des communes est décorative, et la tuile mène à la page des communes', () => {
    const { container } = rendre('nl');
    const mosaique = container.querySelector('.bilan-mosaique')!;
    expect(mosaique.getAttribute('aria-hidden')).toBe('true');
    const tuile = mosaique.closest('.bilan-tuile') as HTMLElement;
    const lien = within(tuile).getByRole('link');
    expect(lien.getAttribute('href')).toBe('/nl/gemeenten');
  });

  it('chaque valeur affichée porte sa source : une ligne de source dans chaque tuile de fait et de chiffre', () => {
    const { container } = rendre('fr');
    const tuilesAvecChiffre = Array.from(container.querySelectorAll('.bilan-tuile')).filter((t) =>
      t.querySelector('.bilan-chiffre'),
    );
    expect(tuilesAvecChiffre.length).toBeGreaterThan(8);
    for (const t of tuilesAvecChiffre) expect(t.querySelector('.bilan-src'), t.textContent ?? '').not.toBeNull();
  });

  it('un dernier fait resté seul sur sa rangée la remplit', () => {
    const b = structuredClone(getBilan());
    expect(b.faits).toHaveLength(7);
    const classe = (bilan: Bilan) => {
      const { getByText } = rendre('fr', bilan);
      return getByText('12 décembre').closest('.bilan-tuile')!.className;
    };
    expect(classe(b)).toContain('bilan-col-6');
    cleanup();
    b.faits.push({ ...b.faits[1], id: 'huitieme' });
    expect(classe(b)).toContain('bilan-col-3');
  });

  it('une donnée provisoire est signalée comme telle', () => {
    const b = structuredClone(getBilan());
    b.faits[1].provisoire = true;
    const { container } = rendre('fr', b);
    expect(container.textContent).toContain('donnée provisoire, à vérifier');
    cleanup();
    expect(rendre('fr').container.textContent).not.toContain('donnée provisoire');
  });

  it('allemand long dans une petite tuile : le titre passe à la ligne, le chiffre jamais', () => {
    const b = structuredClone(getBilan());
    const long = 'Mietpreisentwicklung in den Brüsseler Gemeinden seit Jahresanfang';
    expect(long.length).toBeGreaterThanOrEqual(60);
    b.faits[2].etiquette.de = long;
    b.faits[2].phrase.de = long;
    b.faits[2].valeur.de = '12,4 %';
    const { getAllByText } = rendre('de', b);
    const titres = getAllByText(long);
    expect(titres.length).toBeGreaterThan(0);
    for (const el of titres) expect(hautNowrap(el), el.outerHTML).toBe(false);
    const chiffre = getAllByText('12,4 %')[0];
    expect(chiffre.classList.contains('bilan-chiffre')).toBe(true);
    expect(hautNowrap(chiffre)).toBe(true);
  });

  it.each(['fr', 'de'] as const)('%s : aucune violation axe (jsdom : le contraste est couvert par globals.contrast.test.ts)', async (l) => {
    const { container } = rendre(l);
    const resultat = await axe(container);
    expect(resultat.violations.map((v) => `${v.id} : ${v.nodes.length}`)).toEqual([]);
  });

  it('le bouton d\'abonnement mène à la page d\'abonnement localisée', () => {
    const { getByText } = rendre('de');
    expect(getByText('Den Digest abonnieren').closest('a')!.getAttribute('href')).toBe('/de/subscribe');
  });

  it('aucun tiret long ni chaîne de clé non traduite dans le rendu, dans les quatre langues', () => {
    for (const l of ['fr', 'nl', 'en', 'de'] as const) {
      const { container } = rendre(l);
      expect(container.textContent).not.toContain('—');
      expect(container.textContent).not.toMatch(/bilan2026\./);
      cleanup();
    }
  });
});

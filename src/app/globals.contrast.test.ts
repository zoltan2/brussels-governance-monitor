// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, it, expect } from 'vitest';

/**
 * Garde-fou WCAG sur la palette de `globals.css`.
 *
 * Le mode sombre du projet marche par swap de variables CSS : un même token
 * (`text-neutral-500`, `bg-status-delayed`, …) sert dans les deux modes. Un
 * réglage qui passe en clair peut donc échouer en sombre sans que personne le
 * voie. Ce test recalcule les ratios depuis le CSS lui-même : si quelqu'un
 * retouche une valeur oklch, il échoue.
 *
 * Références : WCAG 2.2 SC 1.4.3 (texte, 4.5:1), 1.4.6 (AAA, 7:1),
 * 1.4.11 (composants d'interface et objets graphiques porteurs de sens, 3:1).
 */

const css = readFileSync(resolve(__dirname, 'globals.css'), 'utf8');

// ---------------------------------------------------------------- couleurs --

/** oklch → sRGB linéaire (gamut clampé, comme le fait le navigateur). */
function oklchToLinearRgb(L: number, C: number, H: number): [number, number, number] {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb: [number, number, number] = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return rgb.map((v) => Math.min(1, Math.max(0, v))) as [number, number, number];
}

/** Luminance relative WCAG. */
function luminance(token: string): number {
  const [r, g, b] = oklchToLinearRgb(...parseOklch(token));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [ya, yb] = [luminance(a), luminance(b)];
  const [hi, lo] = ya > yb ? [ya, yb] : [yb, ya];
  return (hi + 0.05) / (lo + 0.05);
}

// -------------------------------------------------------------- extraction --

/** Isole le texte brut d'un bloc CSS (accolades comprises), délimité par comptage de profondeur. */
function blockBody(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`Bloc CSS introuvable : ${selector}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) {
      end = i;
      break;
    }
  }
  return css.slice(open, end);
}

/**
 * Chaîne des @-règles qui enveloppent la première occurrence de `needle` dans
 * `source`, de la plus extérieure à la plus intérieure (les blocs de règle
 * ordinaires, non `@`, sont ignorés mais comptent pour la profondeur). Sert à
 * prouver qu'une règle est structurellement À L'INTÉRIEUR d'un `@media`
 * donné — pas seulement que les deux chaînes de caractères coexistent dans le
 * fichier, ce qu'un simple `includes()` ne distinguerait pas.
 */
function enclosingAtRules(source: string, needle: string): string[] {
  // Commentaires retirés d'abord : un commentaire qui précède une @-règle
  // (documentation courante dans ce fichier) fait sinon échouer
  // `prelude.startsWith('@')`, puisque le prélude capturé commence par `/*`.
  // On opère ensuite entièrement sur le texte nettoyé, y compris pour
  // localiser `needle`, afin que les indices restent cohérents entre eux.
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const idx = clean.indexOf(needle);
  if (idx === -1) throw new Error(`Introuvable : ${needle}`);
  const stack: (string | null)[] = [];
  let preludeStart = 0;
  for (let i = 0; i < idx; i++) {
    if (clean[i] === '{') {
      const prelude = clean.slice(preludeStart, i).trim();
      stack.push(prelude.startsWith('@') ? prelude : null);
      preludeStart = i + 1;
    } else if (clean[i] === '}') {
      stack.pop();
      preludeStart = i + 1;
    }
  }
  return stack.filter((x): x is string => x !== null);
}

/**
 * Lit un bloc CSS et renvoie les tokens `--color-*` qu'il déclare, en héritant
 * du bloc de base (`@theme`) pour ce qu'il ne redéfinit pas.
 */
function readBlock(selector: string, inherit: Record<string, string> = {}): Record<string, string> {
  const body = blockBody(selector);
  const out: Record<string, string> = { ...inherit };
  for (const m of body.matchAll(/--color-([a-z0-9-]+):\s*(oklch\([^)]*\))/g)) {
    out[m[1]] = m[2];
  }
  return out;
}

/** Lit un jeton `--color-*` dans le bloc clair / sombre / impression. */
function jeton(mode: 'clair' | 'sombre' | 'print', nom: string): string {
  const cle = nom.replace(/^--color-/, '');
  const bloc = mode === 'clair' ? LIGHT : mode === 'sombre' ? DARK : PRINT;
  const val = bloc[cle];
  if (!val) throw new Error(`Jeton introuvable : ${nom} (${mode})`);
  return val;
}

function parseOklch(value: string): [number, number, number] {
  const m = value.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  if (!m) throw new Error(`Valeur oklch illisible : ${value}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

const LIGHT = readBlock('@theme');
const DARK = readBlock('.dark {', LIGHT);
const MEDIA_DARK = readBlock(':root:not(.light-forced)', LIGHT);
const PRINT = readBlock('@media print {');
const HC_LIGHT = readBlock('.high-contrast {', LIGHT);
// Cascade réelle en sombre + contraste élevé : `.dark`, puis `.high-contrast`
// (même spécificité, déclaré plus bas, donc il l'emporte), puis
// `.dark.high-contrast`. Modéliser `.dark` + `.dark.high-contrast` seuls, comme
// le faisait ce test, masquait les tokens que `.high-contrast` fonce et que
// `.dark.high-contrast` oublie de rééclaircir : brand-900 tombait à ~1:1.
const HC_DARK = readBlock(':root.dark.high-contrast', readBlock('.high-contrast {', DARK));

// Trois façons d'être en clair ou en sombre : le défaut clair, la classe
// `.dark` posée par la barre d'accessibilité, et la préférence du système
// (`@media`), qui est le cas par défaut d'un visiteur en sombre. Ce dernier
// n'était pas testé : les pastilles feasibility-* y retombaient sur les valeurs
// claires, sous 4.5:1, sans qu'aucun test ne le voie (audit du 23/09/2026).
const MODES: [string, Record<string, string>][] = [
  ['clair', LIGHT],
  ['sombre', DARK],
  ['sombre (système)', MEDIA_DARK],
];

/** Les trois fonds sur lesquels du texte est réellement posé dans le projet. */
const SURFACES = ['neutral-50', 'neutral-100', 'neutral-200'] as const;

// ------------------------------------------------------------------ tests ---

describe('palette : le bloc @media doit rester aligné sur .dark', () => {
  it('déclare exactement les mêmes tokens, avec les mêmes valeurs, que .dark', () => {
    // Deux blocs distincts (classe + préférence OS) : ils divergent en silence
    // si on n'en modifie qu'un. L'ancienne version ne comparait que les tokens
    // présents dans les deux, et laissait donc passer un token oublié.
    const own = (selector: string) => readBlock(selector);
    const dark = own('.dark {');
    const media = own(':root:not(.light-forced)');
    expect(Object.keys(media).sort()).toEqual(Object.keys(dark).sort());
    for (const token of Object.keys(dark)) {
      expect(media[token], `--color-${token} désaligné entre .dark et @media`).toBe(dark[token]);
    }
  });
});

describe('cascade : le contraste élevé l\'emporte sur le sombre système', () => {
  // `:root:not(.light-forced)` a une spécificité (0,2,0) : déclaré après les
  // blocs de contraste élevé, il écrasait leurs tokens dès que le système était
  // en sombre, et le mode « contraste élevé » ne faisait plus rien.
  const media = css.indexOf('@media (prefers-color-scheme: dark)');
  it('les blocs de contraste élevé sont déclarés après le @media sombre', () => {
    expect(media).toBeGreaterThan(-1);
    expect(css.indexOf('.high-contrast {')).toBeGreaterThan(media);
    expect(css.indexOf(':root.dark.high-contrast')).toBeGreaterThan(media);
  });
  it('le surlignage de recherche suit aussi le sombre système', () => {
    expect(css).toMatch(/:root:not\(\.light-forced\) mark/);
  });
});

describe.each(MODES)('mode %s — SC 1.4.3 : texte ≥ 4.5:1', (mode, palette) => {
  // Tokens effectivement utilisés comme couleur de texte dans src/.
  const TEXT_TOKENS = [
    'neutral-500',
    'neutral-600',
    'neutral-700',
    'neutral-800',
    'neutral-900',
    'brand-600',
    'brand-700',
    'brand-800',
    'brand-900',
    'status-blocked',
    'status-delayed',
    'status-ongoing',
    'status-resolved',
  ];

  it.each(TEXT_TOKENS)(`%s sur ${SURFACES.join(' / ')}`, (token) => {
    for (const surface of SURFACES) {
      const ratio = contrast(palette[token], palette[surface]);
      expect(
        ratio,
        `${mode} : text-${token} sur bg-${surface} = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe.each(MODES)('mode %s — SC 1.4.11 : éléments non textuels ≥ 3:1', (mode, palette) => {
  // neutral-500 sert à la fois de bordure de champ de saisie et de pastille
  // « statut inconnu » : c'est le plancher 3:1 des objets porteurs de sens.
  // (neutral-400 n'est plus utilisé que pour des états de survol, non soumis
  // au critère.)
  it('neutral-500 (bordures de contrôles, pastilles) reste lisible', () => {
    for (const surface of SURFACES) {
      const ratio = contrast(palette['neutral-500'], palette[surface]);
      expect(
        ratio,
        `${mode} : neutral-500 sur bg-${surface} = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('les fonds feasibility-* se détachent du fond de page', () => {
    const tokens = Object.keys(palette).filter((k) => k.startsWith('feasibility-'));
    expect(tokens.length).toBeGreaterThan(0);
    for (const token of tokens) {
      const ratio = contrast(palette[token], palette['neutral-50']);
      expect(ratio, `${mode} : bg-${token} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe.each(MODES)('mode %s — pastilles pleines : texte neutral-50 sur fond coloré', (mode, palette) => {
  // Les badges de statut et de faisabilité posent `text-neutral-50` sur un fond
  // `bg-status-*` / `bg-feasibility-*` / `bg-brand-900`. Les deux couleurs
  // s'inversent en sombre : il faut que la paire tienne dans les deux sens.
  const BADGE_BACKGROUNDS = [
    'brand-900',
    'status-blocked',
    'status-delayed',
    'status-ongoing',
    'status-resolved',
    'feasibility-high',
    'feasibility-medium',
    // `feasibility-low` MANQUAIT a cette liste, et c'etait le seul des cinq a
    // echouer : 3,80:1 en mode clair, sous le seuil AA de 4,5:1, rendu sur
    // /fr/solutions. Le test passait donc au vert sur une non-conformite
    // visible en production. Une liste d'exclusions qu'on ecrit a la main finit
    // toujours par oublier exactement le cas qui compte (audit 21/09).
    'feasibility-low',
    'feasibility-very-low',
    'feasibility-near-zero',
  ];

  it.each(BADGE_BACKGROUNDS)('neutral-50 sur %s', (token) => {
    const ratio = contrast(palette['neutral-50'], palette[token]);
    expect(ratio, `${mode} : bg-${token} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });
});

// Familles sémantiques adaptatives : vigilance (warning), information (info),
// confirmé (confirmed). Elles remplacent les couleurs brutes de Tailwind
// (bg-amber-50, text-teal-700…), qui ne changent pas en sombre : une alerte en
// bg-amber-50 avec un texte en token tombait à 1,9:1 en sombre (23/09/2026).
const FAMILIES = ['warning', 'info', 'confirmed'] as const;
const HC_MODES: [string, Record<string, string>][] = [
  ['contraste élevé clair', HC_LIGHT],
  ['contraste élevé sombre', HC_DARK],
];

describe.each([...MODES.map(([m, p]) => [m, p, 4.5] as const), ...HC_MODES.map(([m, p]) => [m, p, 7] as const)])(
  'mode %s — familles sémantiques',
  (mode, palette, seuil) => {
    it.each(FAMILIES)('%s : texte et bordures lisibles', (f) => {
      const bg = palette[`${f}-bg`];
      expect(bg, `${mode} : --color-${f}-bg manquant`).toBeDefined();
      for (const [fg, surface, min] of [
        [`${f}-fg`, `${f}-bg`, seuil],
        [`${f}-fg`, 'neutral-50', seuil],
        ['neutral-500', `${f}-bg`, seuil],
        ['neutral-700', `${f}-bg`, seuil],
        [`${f}-border`, `${f}-bg`, 3],
        [`${f}-border`, 'neutral-50', 3],
      ] as const) {
        const ratio = contrast(palette[fg], palette[surface]);
        expect(ratio, `${mode} : ${fg} sur ${surface} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
      }
    });
    it('warning-strong (alerte critique) se détache', () => {
      for (const surface of ['warning-bg', 'neutral-50']) {
        const ratio = contrast(palette['warning-strong'], palette[surface]);
        expect(ratio, `${mode} : warning-strong sur ${surface} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      }
    });
  },
);

describe('mode contraste élevé — promesse AAA (7:1)', () => {
  it.each([
    ['clair', HC_LIGHT],
    ['sombre', HC_DARK],
  ] as [string, Record<string, string>][])('%s : le texte secondaire et la couleur de marque atteignent 7:1', (_mode, palette) => {
    for (const token of ['neutral-500', 'neutral-600', 'neutral-700', 'neutral-900', 'brand-800', 'brand-900']) {
      const ratio = contrast(palette[token], palette['neutral-50']);
      expect(ratio, `${token} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('rampe de choroplèthe', () => {
  for (const mode of ['clair', 'sombre'] as const) {
    it(`${mode} : cinq paliers, écart de luminance ≥ 1,4:1 entre voisins`, () => {
      const vals = [1, 2, 3, 4, 5].map((i) => jeton(mode, `--color-choro-${i}`));
      for (let i = 0; i < 4; i++) expect(contrast(vals[i], vals[i + 1])).toBeGreaterThanOrEqual(1.4);
    });
  }
  it('le contour ambre sur halo neutre atteint 3:1', () => {
    expect(contrast(jeton('clair', '--color-status-delayed'), jeton('clair', '--color-neutral-50'))).toBeGreaterThanOrEqual(3);
  });
  it('impression : paliers en valeurs claires', () => {
    expect(jeton('print', '--color-choro-1')).toBe(jeton('clair', '--color-choro-1'));
  });
  it('impression : les paliers portent !important (sinon le sombre système gagne, spécificité 0,2,0)', () => {
    const printBody = blockBody('@media print {');
    for (let i = 1; i <= 5; i++) {
      const re = new RegExp(`--color-choro-${i}:\\s*oklch\\([^)]*\\)\\s*!important`);
      expect(printBody, `--color-choro-${i} sans !important dans @media print`).toMatch(re);
    }
  });
});

// Motif « sans donnée » de src/components/dossiers/zru/carte-quartiers.tsx : un objet
// graphique porteur de sens (SC 1.4.11, ≥ 3:1), pas du texte. neutral-400 sur fond neutre
// et sur choro-1 tombait à 2,3-2,5:1 (audit fix round 1, 24/09/2026) : le motif porte
// maintenant un fond explicite (neutral-100) et un trait neutral-600.
describe('ZRU : motif « sans donnée » (contour hachuré)', () => {
  for (const mode of ['clair', 'sombre'] as const) {
    it(`${mode} : le trait (neutral-600) atteint 3:1 sur le fond du motif (neutral-100)`, () => {
      const ratio = contrast(jeton(mode, '--color-neutral-600'), jeton(mode, '--color-neutral-100'));
      expect(ratio, `${mode} : neutral-600 sur neutral-100 = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    });
    it(`${mode} : le trait (neutral-600) atteint 3:1 sur le palier 1 (choro-1), le voisin le plus clair`, () => {
      const ratio = contrast(jeton(mode, '--color-neutral-600'), jeton(mode, '--color-choro-1'));
      expect(ratio, `${mode} : neutral-600 sur choro-1 = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    });
  }
});

// Impression depuis le mode sombre (audit visuel 24/09/2026, /fr/dossiers/bien-etre) :
// le h1 (`text-neutral-900`) et le bandeau WhatChangedBanner (`text-status-delayed`,
// `text-neutral-900`) sont posés directement sur l'élément via une classe utilitaire.
// `body{color:black}` dans `@media print` ne les touche pas : une couleur déclarée sur
// l'élément l'emporte sur celle héritée du body, quelle que soit la spécificité de
// `body`. Sans forcer les tokens eux-mêmes, ces éléments restent sur les valeurs
// sombres (claires) du mode sombre système et deviennent quasi invisibles sur papier
// blanc. Même piège de spécificité que le choroplèthe : voir le commentaire au-dessus
// du bloc `:root, .dark { … !important }` dans `@media print`.
describe('impression depuis le mode sombre : palette entière reforcée en clair', () => {
  const PRINT_TOKENS = [
    'brand-900', 'brand-800', 'brand-700', 'brand-600', 'brand-200', 'brand-50', 'stuut',
    'neutral-50', 'neutral-100', 'neutral-200', 'neutral-300', 'neutral-400', 'neutral-500',
    'neutral-600', 'neutral-700', 'neutral-800', 'neutral-900',
    'status-blocked', 'status-delayed', 'status-ongoing', 'status-resolved',
    'feasibility-high', 'feasibility-medium', 'feasibility-low', 'feasibility-very-low', 'feasibility-near-zero',
    'warning-bg', 'warning-border', 'warning-strong', 'warning-fg',
    'info-bg', 'info-border', 'info-fg',
    'confirmed-bg', 'confirmed-border', 'confirmed-fg',
  ];

  it.each(PRINT_TOKENS)('%s : la valeur imprimée est celle du mode clair', (token) => {
    expect(jeton('print', `--color-${token}`)).toBe(jeton('clair', `--color-${token}`));
  });

  it.each(PRINT_TOKENS)('%s : porte !important dans @media print (sinon le sombre système gagne, spécificité 0,2,0)', (token) => {
    const printBody = blockBody('@media print {');
    const re = new RegExp(`--color-${token}:\\s*oklch\\([^)]*\\)\\s*!important`);
    expect(printBody, `--color-${token} sans !important dans @media print`).toMatch(re);
  });

  it('h1 (text-neutral-900) reste lisible sur le fond de page (neutral-50) à l\'impression', () => {
    const ratio = contrast(jeton('print', '--color-neutral-900'), jeton('print', '--color-neutral-50'));
    expect(ratio, `print : neutral-900 sur neutral-50 = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it('bandeau WhatChangedBanner : pill (text-status-delayed) reste lisible à l\'impression', () => {
    const ratio = contrast(jeton('print', '--color-status-delayed'), jeton('print', '--color-neutral-50'));
    expect(ratio, `print : status-delayed sur neutral-50 = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it('bandeau WhatChangedBanner : texte (text-neutral-900) reste lisible à l\'impression', () => {
    const ratio = contrast(jeton('print', '--color-neutral-900'), jeton('print', '--color-neutral-50'));
    expect(ratio, `print : neutral-900 sur neutral-50 = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });
});

// Round 2 de l'incident ci-dessus (revue PR #602) : reforcer les tokens ne
// suffit pas. `.dark mark` et `.dark section[class*="from-slate"]` (fond de
// secours de CrisisCounter / Hero d'accueil / LegislatureCountdown) posent
// une couleur LITTÉRALE (pas `var(--color-*)`) qui suppose que `.dark`
// signifie « valeurs réellement sombres ». `.dark` reste sur `<html>` pendant
// l'impression, alors que `--color-neutral-200`/`--color-neutral-900` sont
// reforcés en clair juste au-dessus : ces deux règles gagnaient quand même la
// cascade (plus spécifiques que les classes Tailwind de la section, et
// `!important` pour la première) et remettaient un fond quasi blanc sous un
// texte `text-white` resté blanc — blanc sur quasi-blanc. Fix : les limiter à
// `@media screen`.
describe('garde-fous .dark écran-seulement (impression depuis le mode sombre, PR #602)', () => {
  const SCREEN_ONLY_DARK_RULES: [string, string, string][] = [
    ['.dark mark (surlignage de recherche)', '.dark mark {', '@media screen'],
    [
      '.dark section[class*="from-slate"] (fond CrisisCounter / Hero / LegislatureCountdown)',
      '.dark section[class*="from-slate"] {',
      '@media screen',
    ],
    [
      ':root:not(.light-forced) mark (pendant « préférence système sombre »)',
      ':root:not(.light-forced) mark {',
      '@media screen and (prefers-color-scheme: dark)',
    ],
  ];

  it.each(SCREEN_ONLY_DARK_RULES)('%s est structurellement à l\'intérieur de « %s », pas de @media print', (_label, needle, expectedAtRule) => {
    const chain = enclosingAtRules(css, needle);
    expect(chain[chain.length - 1], `chaîne d'enveloppement : ${chain.join(' > ') || '(aucune, règle inconditionnelle)'}`).toBe(
      expectedAtRule
    );
  });

  it('preuve par mutation : sans le bloc @media screen, le garde ci-dessus échouerait', () => {
    // Simule la régression exacte que ce garde doit attraper : le wrapper
    // `@media screen { … }` disparaît (ex. un refactor qui le retire par
    // inadvertance), les deux règles qu'il contient redeviennent
    // inconditionnelles — donc actives aussi à l'impression. Un garde qui ne
    // détecterait pas cette mutation serait un placebo (cf.
    // feedback_test_placebo_preuve_par_mutation).
    const marker = '@media screen {';
    const start = css.indexOf(marker);
    expect(start, 'bloc "@media screen {" introuvable').toBeGreaterThan(-1);
    const open = start + marker.length - 1;
    let depth = 0;
    let end = open;
    for (let i = open; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}' && --depth === 0) {
        end = i;
        break;
      }
    }
    expect(end, 'accolade fermante du bloc "@media screen {" introuvable').toBeGreaterThan(open);

    // Retire uniquement l'enveloppe (la ligne d'ouverture et l'accolade
    // fermante correspondante), garde le contenu intact : les deux règles
    // `.dark` deviennent donc inconditionnelles, exactement la régression visée.
    const mutated = css.slice(0, start) + css.slice(open + 1, end) + css.slice(end + 1);

    const chainAvant = enclosingAtRules(css, '.dark section[class*="from-slate"] {');
    const chainApres = enclosingAtRules(mutated, '.dark section[class*="from-slate"] {');
    expect(chainAvant[chainAvant.length - 1], 'avant mutation : doit être gardée').toBe('@media screen');
    expect(chainApres.includes('@media screen'), 'après mutation : le garde doit avoir disparu').toBe(false);
  });
});

// Anneau de focus dans les sections à fond slate figé (héros d'accueil,
// CrisisCounter, LegislatureCountdown). Le contour global brand-700 y tombait à
// 1,19:1 mesuré (revue de l'accueil du 28/09/2026), sur le premier arrêt de
// tabulation de la page. Les fonds slate viennent du thème Tailwind : on les lit
// dans `tailwindcss/theme.css` plutôt que de les recopier.
describe('focus sur fond slate figé — SC 1.4.11 : anneau ≥ 3:1', () => {
  const theme = readFileSync(resolve(__dirname, '../../node_modules/tailwindcss/theme.css'), 'utf8');
  /** `oklch(27.9% 0.041 260.031)` → `oklch(0.279 0.041 260.031)`. */
  const slate = (n: number): string => {
    const m = theme.match(new RegExp(`--color-slate-${n}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`));
    if (!m) throw new Error(`slate-${n} introuvable dans tailwindcss/theme.css`);
    return `oklch(${Number(m[1]) / 100} ${m[2]} ${m[3]})`;
  };
  const SELECTEUR = 'section[class*="from-slate"] :is(a, button, input, select, textarea, [tabindex]):focus-visible {';
  const anneau = (): string => {
    const m = blockBody(SELECTEUR).match(/outline-color:\s*(oklch\([^)]*\))/);
    if (!m) throw new Error('outline-color oklch introuvable dans la règle de focus slate');
    return m[1];
  };

  it('la règle est inconditionnelle (ni @media print, ni @media screen seul)', () => {
    expect(enclosingAtRules(css, SELECTEUR)).toEqual([]);
  });

  // Les fonds possibles sous l'anneau : les deux bouts du dégradé (clair, sombre
  // système et contraste élevé : la section ne change pas) et le fond de secours
  // `.dark section[class*="from-slate"]` (neutral-200 sombre).
  const FONDS: [string, () => string][] = [
    ['slate-800 (haut du dégradé)', () => slate(800)],
    ['slate-700 (bas du dégradé)', () => slate(700)],
    ['neutral-200 sombre (fond de secours .dark)', () => jeton('sombre', 'neutral-200')],
    ['neutral-200 sombre + contraste élevé', () => HC_DARK['neutral-200']],
  ];

  it.each(FONDS)('anneau ≥ 3:1 sur %s', (_label, fond) => {
    expect(contrast(anneau(), fond())).toBeGreaterThanOrEqual(3);
  });

  it('témoin : le contour global brand-700 échoue sur ce fond en clair (le défaut corrigé)', () => {
    expect(contrast(jeton('clair', 'brand-700'), slate(800))).toBeLessThan(3);
    expect(contrast(jeton('clair', 'brand-700'), slate(700))).toBeLessThan(3);
  });
});

// Bilan 2026 (« Bruxelles, 2026 ») : page événement en bleu nuit par défaut et
// sous `.dark`, avec une variante claire quand le lecteur a CHOISI le mode
// clair dans la barre d'accessibilité (`.clair-choisi`), et une variante
// renforcée sous `.high-contrast`.
//
// Pourquoi pas `.light-forced` : la barre pose cette classe chez tout lecteur
// qui n'est pas en sombre, choix explicite ou non. La variante claire y aurait
// remplacé le bleu nuit pour la plupart des visiteurs. `.clair-choisi` n'est
// posée que si le lecteur a quitté le mode sombre par le bouton.
describe('bilan 2026 : tokens de couleur, quatre thèmes', () => {
  const BILAN_DEFAUT = readBlock('@theme');
  const BILAN_SOMBRE = readBlock('.dark {', BILAN_DEFAUT);
  const BILAN_SOMBRE_SYSTEME = readBlock(':root:not(.light-forced)', BILAN_DEFAUT);
  const BILAN_CLAIR = readBlock('.clair-choisi {', BILAN_DEFAUT);
  const BILAN_HC = readBlock('.high-contrast {', BILAN_DEFAUT);
  const BILAN_HC_CLAIR = readBlock(':root.clair-choisi.high-contrast {', BILAN_CLAIR);

  const THEMES: [string, Record<string, string>, number][] = [
    ['défaut (bleu nuit)', BILAN_DEFAUT, 4.5],
    ['.dark', BILAN_SOMBRE, 4.5],
    ['sombre système', BILAN_SOMBRE_SYSTEME, 4.5],
    ['clair choisi', BILAN_CLAIR, 4.5],
    ['contraste élevé', BILAN_HC, 7],
    ['contraste élevé + clair choisi', BILAN_HC_CLAIR, 7],
  ];

  // `accent` : couleur des grands chiffres et des liens posés sur une tuile
  // ordinaire. L'ambre plein y suffit en bleu nuit, pas sur fond clair.
  const PAIRES: [string, string][] = [
    ['bilan-texte', 'bilan-fond'],
    ['bilan-texte', 'bilan-tuile'],
    ['bilan-attenue', 'bilan-fond'],
    ['bilan-attenue', 'bilan-tuile'],
    ['bilan-accent', 'bilan-fond'],
    ['bilan-accent', 'bilan-tuile'],
    ['bilan-sur-ambre', 'bilan-ambre'],
    ['bilan-sur-clair', 'bilan-clair'],
  ];

  describe.each(THEMES)('%s', (theme, palette, seuil) => {
    it.each(PAIRES)(`%s sur %s ≥ seuil`, (fg, bg) => {
      expect(palette[fg], `${theme} : --color-${fg} manquant`).toBeDefined();
      expect(palette[bg], `${theme} : --color-${bg} manquant`).toBeDefined();
      const ratio = contrast(palette[fg], palette[bg]);
      expect(ratio, `${theme} : ${fg} sur ${bg} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(seuil);
    });

    it('le trait des tuiles se distingue du fond', () => {
      // Sur la variante claire, tuile et fond sont presque identiques : seule la
      // bordure dessine la tuile. En contraste élevé, plancher SC 1.4.11 (3:1).
      const ratio = contrast(palette['bilan-trait'], palette['bilan-fond']);
      expect(ratio, `${theme} : trait sur fond = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(seuil === 7 ? 3 : 1.5);
    });
  });

  it('le bleu nuit est le défaut : fond sombre (luminance OKLCH < 0.3), identique sous .dark', () => {
    expect(parseOklch(BILAN_DEFAUT['bilan-fond'])[0]).toBeLessThan(0.3);
    expect(BILAN_SOMBRE['bilan-fond']).toBe(BILAN_DEFAUT['bilan-fond']);
    expect(BILAN_SOMBRE_SYSTEME['bilan-fond']).toBe(BILAN_DEFAUT['bilan-fond']);
  });

  it('la variante claire est réellement claire (luminance OKLCH > 0.9)', () => {
    expect(parseOklch(BILAN_CLAIR['bilan-fond'])[0]).toBeGreaterThan(0.9);
    expect(parseOklch(BILAN_HC_CLAIR['bilan-fond'])[0]).toBeGreaterThan(0.9);
  });

  it('le contraste élevé remplace le texte atténué par le texte plein', () => {
    expect(BILAN_HC['bilan-attenue']).toBe(BILAN_HC['bilan-texte']);
    expect(BILAN_HC_CLAIR['bilan-attenue']).toBe(BILAN_HC_CLAIR['bilan-texte']);
  });

  it('cascade : variante claire, puis paire clair + contraste élevé, déclarées après le contraste élevé', () => {
    const hc = css.indexOf('.high-contrast {');
    const clair = css.indexOf('.clair-choisi {');
    const paire = css.indexOf(':root.clair-choisi.high-contrast {');
    expect(hc).toBeGreaterThan(-1);
    expect(clair).toBeGreaterThan(hc);
    expect(paire).toBeGreaterThan(clair);
  });

  it('impression : les tokens bilan prennent les valeurs claires, avec !important', () => {
    const printBody = blockBody('@media print {');
    for (const token of ['bilan-fond', 'bilan-tuile', 'bilan-trait', 'bilan-texte', 'bilan-attenue', 'bilan-accent', 'bilan-clair', 'bilan-sur-clair']) {
      const re = new RegExp(`--color-${token}:\\s*(oklch\\([^)]*\\))\\s*!important`);
      const m = printBody.match(re);
      expect(m, `--color-${token} absent de @media print`).not.toBeNull();
      expect(m![1]).toBe(BILAN_CLAIR[token]);
    }
  });

  it('la barre d\'accessibilité et le script de démarrage posent `clair-choisi`', () => {
    const toolbar = readFileSync(resolve(__dirname, '../components/accessibility-toolbar.tsx'), 'utf8');
    const layout = readFileSync(resolve(__dirname, '[locale]/layout.tsx'), 'utf8');
    expect(toolbar).toMatch(/classList\.toggle\('clair-choisi', !prefs\.dark && Boolean\(prefs\.clairChoisi\)\)/);
    expect(toolbar).toMatch(/update\(\{ dark: !prefs\.dark, clairChoisi: prefs\.dark \}\)/);
    expect(layout).toContain("if(!p.dark&&p.clairChoisi)document.documentElement.classList.add('clair-choisi');");
  });
});

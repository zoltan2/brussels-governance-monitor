// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dateComplete,
  donneesProvisoires,
  formatNombre,
  getBilan,
  hausseEnPourcent,
  lienLocalise,
  validerBilan,
  type Bilan,
  type Texte,
} from './bilan-2026';

const LANGUES = ['fr', 'nl', 'en', 'de'] as const;

/** Tous les `Texte` (objets à quatre langues) d'une valeur, à toute profondeur. */
function textes(v: unknown, out: Texte[] = []): Texte[] {
  if (Array.isArray(v)) v.forEach((x) => textes(x, out));
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('fr' in o && 'nl' in o && 'en' in o && 'de' in o) out.push(o as unknown as Texte);
    else Object.values(o).forEach((x) => textes(x, out));
  }
  return out;
}

/** Toutes les chaînes d'une valeur, à toute profondeur. */
function chaines(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => chaines(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => chaines(x, out));
  return out;
}

describe('hausseEnPourcent', () => {
  it('mars → novembre : +194 % (bornes du bilan)', () => {
    expect(hausseEnPourcent(2434, 7168)).toBe(194);
  });
  it('avril → octobre : +270 % (le creux, jamais utilisé comme base)', () => {
    expect(hausseEnPourcent(1697, 6282)).toBe(270);
  });
});

describe('formatNombre', () => {
  it('français de Belgique : espace insécable fine (U+202F)', () => {
    expect(formatNombre(6282, 'fr')).toBe('6 282');
    expect(formatNombre(6282, 'fr')).toBe((6282).toLocaleString('fr-BE'));
  });
  it('néerlandais et allemand : point de groupement ; anglais : virgule', () => {
    expect(formatNombre(6282, 'nl')).toBe('6.282');
    expect(formatNombre(6282, 'de')).toBe('6.282');
    expect(formatNombre(6282, 'en')).toBe('6,282');
  });
});

describe('dateComplete', () => {
  it('français : « 1er » pour le premier du mois seulement', () => {
    expect(dateComplete('2027-07-01', 'fr')).toBe('1er juillet 2027');
    expect(dateComplete('2027-07-11', 'fr')).toBe('11 juillet 2027');
    expect(dateComplete('2027-07-01', 'nl')).toBe('1 juli 2027');
  });
});

describe('getBilan : le fichier data/bilan-2026.json', () => {
  const bilan = getBilan();

  it('quatre à huit faits au chapitre 2', () => {
    expect(bilan.faits.length).toBeGreaterThanOrEqual(4);
    expect(bilan.faits.length).toBeLessThanOrEqual(8);
  });

  it('chaque texte a ses quatre langues, non vides', () => {
    const tous = textes(bilan);
    expect(tous.length).toBeGreaterThan(10);
    for (const t of tous) {
      for (const l of LANGUES) expect(t[l]?.trim(), JSON.stringify(t)).toBeTruthy();
    }
  });

  it('chaque source a une URL en https://', () => {
    const sources = [
      bilan.ouverture.serment.source,
      ...bilan.ouverture.chiffres.map((f) => f.source),
      ...bilan.faits.map((f) => f.source),
      ...bilan.projet.chiffres.map((f) => f.source),
      ...bilan.echeances.map((e) => e.source),
    ];
    for (const s of sources) expect(s.url, s.libelle).toMatch(/^https:\/\//);
  });

  it('aucun tiret long dans les textes', () => {
    for (const s of chaines(bilan)) expect(s, s).not.toContain('—');
  });

  it('visites : février à novembre 2026, relevé Umami, bornes mars → novembre', () => {
    expect(bilan.projet.visites).toEqual([
      { mois: '2026-02', visites: 2546 },
      { mois: '2026-03', visites: 2434 },
      { mois: '2026-04', visites: 1697 },
      { mois: '2026-05', visites: 1848 },
      { mois: '2026-06', visites: 3831 },
      { mois: '2026-07', visites: 3848 },
      { mois: '2026-08', visites: 4349 },
      { mois: '2026-09', visites: 5807 },
      { mois: '2026-10', visites: 6282 },
      { mois: '2026-11', visites: 7168 },
    ]);
    expect(bilan.projet.depart).toBe('2026-03');
    expect(bilan.projet.arrivee).toBe('2026-11');
  });

  it('repères de la spec : serment le 14 février, lancement le 6 février', () => {
    expect(bilan.ouverture.serment.date).toBe('2026-02-14');
    expect(bilan.ouverture.lancement).toBe('2026-02-06');
  });

  it('chiffres du projet : 13 domaines, 36 dossiers, 19 communes, 11 langues', () => {
    expect(bilan.projet.chiffres.map((f) => [f.id, f.valeur.fr])).toEqual([
      ['domaines', '13'],
      ['dossiers', '36'],
      ['communes', '19'],
      ['langues-digest', '11'],
    ]);
  });

  it('un seul fait « grand » au chapitre 2', () => {
    expect(bilan.faits.filter((f) => f.grand)).toHaveLength(1);
  });

  it('une donnée provisoire garde la valeur « à choisir »', () => {
    for (const f of [...bilan.ouverture.chiffres, ...bilan.faits]) {
      if (f.provisoire) expect(f.valeur.fr).toBe('à choisir');
    }
  });
});

describe('validerBilan : erreurs explicites', () => {
  const base = (): Bilan => structuredClone(getBilan());

  it('rejette une langue manquante, en nommant le champ', () => {
    const b = base() as unknown as { faits: { etiquette: Record<string, string> }[] };
    delete b.faits[0].etiquette.de;
    expect(() => validerBilan(b)).toThrow(/faits\[0\]\.etiquette\.de/);
  });

  it('rejette une source en http://', () => {
    const b = base();
    b.faits[0].source.url = 'http://example.org';
    expect(() => validerBilan(b)).toThrow(/https/);
  });

  it('rejette un mois de visites mal formé', () => {
    const b = base();
    b.projet.visites[0].mois = '2026-2';
    expect(() => validerBilan(b)).toThrow(/mois/);
  });

  it('rejette une borne absente de la série', () => {
    const b = base();
    b.projet.depart = '2026-01';
    expect(() => validerBilan(b)).toThrow(/depart/);
  });

  it('rejette une échéance publiée sans date ISO', () => {
    const b = base();
    b.echeances[0].provisoire = false;
    b.echeances[0].date = '';
    expect(() => validerBilan(b)).toThrow(/date/);
  });
});

describe('donneesProvisoires', () => {
  it('liste les identifiants marqués provisoire', () => {
    const b = structuredClone(getBilan());
    b.ouverture.serment.provisoire = true;
    b.faits[1].provisoire = true;
    b.echeances[0].provisoire = true;
    expect(donneesProvisoires(b)).toEqual(['serment', b.faits[1].id, b.echeances[0].id]);
  });

  it('le fichier publié ne contient plus aucune donnée provisoire', () => {
    expect(donneesProvisoires(getBilan())).toEqual([]);
  });
});

describe('lienLocalise', () => {
  it('suit les chemins localisés de routing.ts', () => {
    expect(lienLocalise('/communes', 'nl')).toBe('/nl/gemeenten');
    expect(lienLocalise('/communes', 'de')).toBe('/de/gemeinden');
    expect(lienLocalise('/domains/climate', 'fr')).toBe('/fr/domaines/climate');
    expect(lienLocalise('/dossiers/rechauffement-bruxelles', 'de')).toBe('/de/dossiers/rechauffement-bruxelles');
    expect(lienLocalise('/subscribe', 'en')).toBe('/en/subscribe');
  });
  it('rejette un chemin inconnu du routage', () => {
    expect(() => lienLocalise('/nulle-part', 'fr')).toThrow(/inconnu/);
  });
});

describe('scripts/bilan-pret.ts', () => {
  it('sort en code 0 : la page peut être publiée', () => {
    const racine = resolve(__dirname, '../..');
    const r = spawnSync('npx', ['tsx', 'scripts/bilan-pret.ts'], { cwd: racine, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('peut être publiée');
  }, 30_000);
});

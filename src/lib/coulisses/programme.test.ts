// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, it, expect, beforeEach } from 'vitest';

process.env.DB_PATH = ':memory:';
process.env.SONDAGE_OUVERTURE = '2026-10-12';
process.env.SONDAGE_CLOTURE = '2026-12-06';
const { getDb, migrerCoulissesProgramme } = await import('@/lib/db');
const J = await import('./journal');
const { contenuDuRendezVous } = await import('./envoi');
const { decisionProgrammee, refusProgrammation, texteCompteRendu } = await import('./programme');
const db = getDb()!;

const T = (l: string) => ({ objet: `Objet ${l}`, corps: `<p>Texte ${l}</p>`, apercu: '' });
const EDITION = { fr: T('fr'), nl: T('nl'), en: T('en') };
const BIENVENUE = { fr: { ...T('fr'), sondage: '' }, nl: { ...T('nl'), sondage: '' }, en: { ...T('en'), sondage: '' } };

// Jeudi 7 janvier 2027, premier jeudi du mois ; 9 h à Bruxelles = 8 h UTC en hiver.
const VEILLE = Date.parse('2027-01-05T10:00:00Z');
const JEUDI_9H = new Date('2027-01-07T08:00:30Z');

function preparer(): number {
  const n = J.numeroDuMois(db, '2027-01', true)!;
  J.enregistrerBienvenue(db, BIENVENUE);
  J.enregistrerTextes(db, n, EDITION);
  J.noterEssai(db, n, contenuDuRendezVous(db, n, VEILLE)!.empreinte);
  return n;
}

beforeEach(() => {
  db.exec('DELETE FROM coulisses_numeros; DELETE FROM coulisses_envois; DELETE FROM coulisses_bienvenue;');
});

describe('envoi programmé des coulisses', () => {
  it('la migration est rejouable', () => {
    expect(() => migrerCoulissesProgramme(db)).not.toThrow();
  });

  it("programmer exige un essai sur le contenu actuel ; l'annulation remet à zéro", () => {
    const n = J.numeroDuMois(db, '2027-01', true)!;
    J.enregistrerBienvenue(db, BIENVENUE);
    J.enregistrerTextes(db, n, EDITION);
    const e = contenuDuRendezVous(db, n, VEILLE)!.empreinte;
    expect(J.programmer(db, n, e)).toBe(false);
    J.noterEssai(db, n, e);
    expect(J.programmer(db, n, e)).toBe(true);
    expect(J.lireNumero(db, n)!.programmeEmpreinte).toBe(e);
    expect(J.deprogrammer(db, n)).toBe(true);
    expect(J.lireNumero(db, n)!.programmeEmpreinte).toBeNull();
  });

  it("le jour venu, à l'heure : envoyer", () => {
    const n = preparer();
    J.programmer(db, n, contenuDuRendezVous(db, n, VEILLE)!.empreinte);
    expect(decisionProgrammee(contenuDuRendezVous(db, n, JEUDI_9H.getTime()), JEUDI_9H)).toEqual({ action: 'envoyer' });
  });

  it('non programmé, ou pas le jour : rien', () => {
    const n = preparer();
    expect(decisionProgrammee(contenuDuRendezVous(db, n, JEUDI_9H.getTime()), JEUDI_9H).action).toBe('rien');
    J.programmer(db, n, contenuDuRendezVous(db, n, VEILLE)!.empreinte);
    expect(decisionProgrammee(contenuDuRendezVous(db, n, VEILLE), new Date(VEILLE)).action).toBe('rien');
    expect(decisionProgrammee(null, JEUDI_9H).action).toBe('rien');
  });

  it("édition modifiée après la programmation : la programmation saute, rien ne part", () => {
    const n = preparer();
    J.programmer(db, n, contenuDuRendezVous(db, n, VEILLE)!.empreinte);
    J.enregistrerTextes(db, n, { ...EDITION, fr: T('fr modifié') });
    expect(J.lireNumero(db, n)!.programmeEmpreinte).toBeNull();
    expect(decisionProgrammee(contenuDuRendezVous(db, n, JEUDI_9H.getTime()), JEUDI_9H).action).toBe('rien');
  });

  it('bienvenue modifiée après la programmation : alerte, rien ne part', () => {
    const n = preparer();
    J.programmer(db, n, contenuDuRendezVous(db, n, VEILLE)!.empreinte);
    J.enregistrerBienvenue(db, { ...BIENVENUE, fr: { ...BIENVENUE.fr, objet: 'Autre' } });
    const d = decisionProgrammee(contenuDuRendezVous(db, n, JEUDI_9H.getTime()), JEUDI_9H);
    expect(d.action).toBe('alerter');
  });

  it('clôture du sondage entre la programmation et le jour : alerte', () => {
    const n = J.numeroDuMois(db, '2026-12', true)!;
    J.enregistrerBienvenue(db, BIENVENUE);
    J.enregistrerTextes(db, n, EDITION);
    const avant = Date.parse('2026-11-30T10:00:00Z');
    const e = contenuDuRendezVous(db, n, avant)!.empreinte;
    J.noterEssai(db, n, e);
    J.programmer(db, n, e);
    process.env.SONDAGE_CLOTURE = '2026-12-02';
    try {
      const jeudi = new Date('2026-12-03T08:00:30Z');
      expect(decisionProgrammee(contenuDuRendezVous(db, n, jeudi.getTime()), jeudi).action).toBe('alerter');
    } finally {
      process.env.SONDAGE_CLOTURE = '2026-12-06';
    }
  });

  it("déjà verrouillé (envoi à la main fait) : rien, pas d'alerte", () => {
    const n = preparer();
    const e = contenuDuRendezVous(db, n, VEILLE)!.empreinte;
    J.programmer(db, n, e);
    J.prendreVerrou(db, n, e);
    expect(decisionProgrammee(contenuDuRendezVous(db, n, JEUDI_9H.getTime()), JEUDI_9H).action).toBe('rien');
  });

  it("heure limite : programmable jusqu'à 9 h le jour même, jamais après", () => {
    expect(refusProgrammation('2027-01', new Date(VEILLE))).toBeNull();
    expect(refusProgrammation('2027-01', new Date('2027-01-07T07:59:00Z'))).toBeNull();
    expect(refusProgrammation('2027-01', new Date('2027-01-07T08:00:00Z'))).toMatch(/Trop tard/);
    expect(refusProgrammation('2027-01', new Date('2027-01-08T07:00:00Z'))).toMatch(/passé/);
  });

  it('compte rendu : total, détail, erreurs', () => {
    const t = texteCompteRendu({
      numero: 3, mois: '2027-01', versionBienvenue: 2, sondageOuvert: false, debut: '', fin: '',
      envoyes: { 'fr-edition': 80, 'nl-premier': 3 }, exclus: { desinscrit: 0, refus: 0, langue: 0, date: 0, recent: 0, interne: 0, deja_envoye: 0 },
      sansEdition: 0, refusesParResend: 0, incertains: 2, purges: 0, avertissements: [], erreurs: ['Lot 2 : 500'],
    });
    expect(t).toMatch(/INTERROMPU/);
    expect(t).toMatch(/Mails partis : 83/);
    expect(t).toMatch(/Issue inconnue.*: 2/);
    expect(t).toMatch(/- Lot 2 : 500/);
  });
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, it, expect } from 'vitest';
import { parseTaches, evaluerTaches, resumerTaches, type TacheRelevee, type Recoupements } from './taches-status';

const MAINTENANT = new Date('2026-12-08T15:00:00.000Z');
const AUCUN: Recoupements = { blocsSeoEnPanne: null, dernierDeploiement: null, derniereSauvegarde: null };

function tache(sur: Partial<TacheRelevee> = {}): TacheRelevee {
  return {
    timer: 'bgm-veille-autonome.timer',
    libelle: 'Veille autonome',
    rythme: 'chaque jour à 8 h',
    attendue: true,
    installee: true,
    minuterieActive: true,
    service: 'bgm-veille-autonome.service',
    dernierDeclenchement: '2026-12-08T07:00:05.000Z',
    prochainPassage: '2026-12-09T07:00:00.000Z',
    finDernierPassage: '2026-12-08T07:26:00.000Z',
    dernierResultat: 'success',
    codeSortie: 0,
    enCours: false,
    ...sur,
  };
}
const releve = (taches: unknown[], generatedAt = '2026-12-08T14:55:00.000Z') => ({ schemaVersion: 1, generatedAt, taches });

describe('parseTaches', () => {
  it('lit un relevé bien formé', () => {
    const lu = parseTaches(releve([tache()]));
    expect(lu?.generatedAt).toBe('2026-12-08T14:55:00.000Z');
    expect(lu?.taches).toEqual([tache()]);
  });

  it('refuse un fichier absent, un schéma inconnu ou une liste absente', () => {
    expect(parseTaches(null)).toBeNull();
    expect(parseTaches({ ...releve([tache()]), schemaVersion: 2 })).toBeNull();
    expect(parseTaches({ schemaVersion: 1, generatedAt: '2026-12-08T14:55:00.000Z' })).toBeNull();
    expect(parseTaches({ schemaVersion: 1, generatedAt: 'pas une date', taches: [] })).toBeNull();
  });

  it("écarte une ligne illisible sans jeter le relevé, et n'invente aucune valeur", () => {
    const lu = parseTaches(releve([tache(), { libelle: 'sans minuterie' }, tache({ timer: 'x.timer', codeSortie: 'zéro' as unknown as number, prochainPassage: 'bientôt' })]));
    expect(lu?.taches.map((t) => t.timer)).toEqual(['bgm-veille-autonome.timer', 'x.timer']);
    expect(lu?.taches[1]).toMatchObject({ codeSortie: null, prochainPassage: null });
    expect(lu?.lignesEcartees).toBe(1);
  });
});

describe('evaluerTaches', () => {
  const etat = (t: TacheRelevee, r: Recoupements = AUCUN) => evaluerTaches([t], r, MAINTENANT)[0];

  it('une tâche passée, réussie et replanifiée est à l’heure', () => {
    expect(etat(tache())).toMatchObject({ etat: 'ok', motif: null });
  });

  it('une tâche attendue et non installée est absente', () => {
    expect(etat(tache({ installee: false, minuterieActive: null, service: null, dernierResultat: null, prochainPassage: null }))).toMatchObject({
      etat: 'absente',
      motif: 'Attendue par le dépôt, pas installée sur le serveur.',
    });
  });

  it('un dernier passage en échec est en échec, avec le code', () => {
    expect(etat(tache({ dernierResultat: 'exit-code', codeSortie: 1 }))).toMatchObject({
      etat: 'echec',
      motif: 'Dernier passage en échec (exit-code, code 1).',
    });
    expect(etat(tache({ dernierResultat: 'timeout', codeSortie: null }))).toMatchObject({ etat: 'echec', motif: 'Dernier passage en échec (timeout).' });
  });

  it('une minuterie installée mais arrêtée est à regarder', () => {
    expect(etat(tache({ minuterieActive: false, prochainPassage: null }))).toMatchObject({ etat: 'a-regarder', motif: 'Minuterie arrêtée : aucun passage prévu.' });
  });

  it('un passage prévu dépassé de plus de trente minutes est à regarder', () => {
    expect(etat(tache({ prochainPassage: '2026-12-08T14:00:00.000Z' }))).toMatchObject({ etat: 'a-regarder', motif: 'Passage prévu dépassé : la minuterie n’a pas tourné à l’heure.' });
    // Dans la marge (relevé toutes les dix minutes, tâche en cours) : pas d'alarme.
    expect(etat(tache({ prochainPassage: '2026-12-08T14:45:00.000Z' })).etat).toBe('ok');
  });

  it('une tâche installée qui n’a jamais tourné est à l’heure, et le dit', () => {
    expect(etat(tache({ dernierDeclenchement: null, finDernierPassage: null, dernierResultat: null, codeSortie: null }))).toMatchObject({
      etat: 'ok',
      motif: 'Pas encore passée depuis son installation.',
    });
  });

  it('une minuterie installée hors de la liste de référence est à regarder', () => {
    expect(etat(tache({ attendue: false }))).toMatchObject({ etat: 'a-regarder', motif: 'Installée sur le serveur, absente de la liste de référence.' });
  });

  // 8 décembre 2026 : le rapport SEO s'est terminé en code 0 avec son bloc
  // Search Console en erreur. systemd disait « success ».
  it('le rapport SEO terminé avec un bloc en panne est à regarder', () => {
    const seo = tache({ timer: 'bgm-seo-report.timer', libelle: 'Rapport SEO' });
    expect(etat(seo, { ...AUCUN, blocsSeoEnPanne: ['Search Console'] })).toMatchObject({
      etat: 'a-regarder',
      motif: 'Terminée, mais un bloc du rapport est en panne : Search Console.',
    });
    expect(etat(seo, { ...AUCUN, blocsSeoEnPanne: [] }).etat).toBe('ok');
    // Rapport illisible (null) : on ne sait pas, donc on n'accuse pas.
    expect(etat(seo, AUCUN).etat).toBe('ok');
    // Le recoupement ne déborde pas sur une autre tâche.
    expect(etat(tache(), { ...AUCUN, blocsSeoEnPanne: ['Search Console'] }).etat).toBe('ok');
  });

  it('le déploiement dit rollback ou échec même quand systemd dit succès', () => {
    const d = tache({ timer: 'bgm-deploy.timer', libelle: 'Déploiement du site' });
    expect(etat(d, { ...AUCUN, dernierDeploiement: 'rollback' })).toMatchObject({ etat: 'a-regarder', motif: 'Dernier déploiement annulé (rollback).' });
    expect(etat(d, { ...AUCUN, dernierDeploiement: 'failed' })).toMatchObject({ etat: 'echec', motif: 'Dernier déploiement en échec.' });
    expect(etat(d, { ...AUCUN, dernierDeploiement: 'ok' }).etat).toBe('ok');
  });

  it('une sauvegarde de plus de treize heures est à regarder', () => {
    const s = tache({ timer: 'bgm-backup.timer', libelle: 'Sauvegarde' });
    expect(etat(s, { ...AUCUN, derniereSauvegarde: '2026-12-08T01:00:00.000Z' })).toMatchObject({ etat: 'a-regarder', motif: 'Dernière sauvegarde écrite il y a plus de 13 heures.' });
    expect(etat(s, { ...AUCUN, derniereSauvegarde: '2026-12-08T10:56:00.000Z' }).etat).toBe('ok');
  });

  it('l’échec vu par systemd l’emporte sur tout recoupement', () => {
    const seo = tache({ timer: 'bgm-seo-report.timer', dernierResultat: 'exit-code', codeSortie: 1 });
    expect(etat(seo, { ...AUCUN, blocsSeoEnPanne: ['Search Console'] }).etat).toBe('echec');
  });
});

describe('resumerTaches', () => {
  it('compte par état et classe les tâches à voir en premier', () => {
    const evaluees = evaluerTaches(
      [
        tache(),
        tache({ timer: 'b.timer', libelle: 'Absente', installee: false }),
        tache({ timer: 'c.timer', libelle: 'Cassée', dernierResultat: 'exit-code', codeSortie: 2 }),
        tache({ timer: 'd.timer', libelle: 'Arrêtée', minuterieActive: false }),
      ],
      AUCUN,
      MAINTENANT,
    );
    const r = resumerTaches(evaluees);
    expect(r).toMatchObject({ total: 4, ok: 1, aRegarder: 1, echec: 1, absente: 1 });
    expect(r.aVoir.map((t) => t.libelle)).toEqual(['Cassée', 'Arrêtée', 'Absente']);
  });
});

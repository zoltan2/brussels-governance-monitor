// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { TachesTuileVue, TachesTableau, instantLisible, phraseResume } from './taches-vue';
import { evaluerTaches, resumerTaches, type TacheRelevee } from '@/lib/taches-status';
import type { LectureTaches } from '@/lib/taches-chargement';

afterEach(() => cleanup());

const MAINTENANT = '2026-12-08T15:00:00.000Z';

function tache(sur: Partial<TacheRelevee>): TacheRelevee {
  return {
    timer: 'bgm-veille-autonome.timer',
    libelle: 'Veille autonome',
    rythme: 'chaque jour à 8 h',
    attendue: true,
    installee: true,
    minuterieActive: true,
    service: 'x.service',
    dernierDeclenchement: '2026-12-08T07:00:05.000Z',
    prochainPassage: '2026-12-09T07:00:00.000Z',
    finDernierPassage: '2026-12-08T07:26:00.000Z',
    dernierResultat: 'success',
    codeSortie: 0,
    enCours: false,
    ...sur,
  };
}

function lecture(taches: TacheRelevee[], etat: 'frais' | 'perime' = 'frais', seo: string[] = []): Extract<LectureTaches, { etat: 'frais' | 'perime' }> {
  const evaluees = evaluerTaches(taches, { blocsSeoEnPanne: seo, dernierDeploiement: null, derniereSauvegarde: null }, new Date(MAINTENANT));
  return {
    etat,
    releveLe: etat === 'frais' ? '2026-12-08T14:48:00.000Z' : '2026-12-08T09:00:00.000Z',
    maintenant: MAINTENANT,
    taches: evaluees,
    resume: resumerTaches(evaluees),
    lignesEcartees: 0,
  };
}

// La situation réelle du 8 décembre 2026, en réduction.
const DU_JOUR = [
  tache({}),
  tache({ timer: 'bgm-seo-report.timer', libelle: 'Rapport SEO', rythme: 'chaque jour à 6 h 30 UTC', finDernierPassage: '2026-12-08T06:30:59.000Z' }),
  tache({ timer: 'bgm-deploy.timer', libelle: 'Déploiement du site', rythme: 'toutes les 5 minutes', prochainPassage: null }),
  tache({ timer: 'bgm-social-publish.timer', libelle: 'Publication sociale', rythme: 'aux heures impaires', installee: false, minuterieActive: null, service: null, dernierDeclenchement: null, prochainPassage: null, finDernierPassage: null, dernierResultat: null, codeSortie: null }),
];

describe('instantLisible', () => {
  it('parle en heure de Bruxelles et en jours relatifs au relevé', () => {
    expect(instantLisible('2026-12-08T07:00:05.000Z', MAINTENANT)).toBe('auj. 08:00');
    expect(instantLisible('2026-12-09T07:00:00.000Z', MAINTENANT)).toBe('dem. 08:00');
    expect(instantLisible('2026-12-07T20:00:00.000Z', MAINTENANT)).toBe('hier 21:00');
    expect(instantLisible('2026-12-14T07:00:00.000Z', MAINTENANT)).toBe('lun. 08:00');
    expect(instantLisible('2027-01-07T08:00:00.000Z', MAINTENANT)).toBe('7 janv. 2027 09:00');
    // 23:30 UTC est déjà le lendemain à Bruxelles.
    expect(instantLisible('2026-12-08T23:30:00.000Z', MAINTENANT)).toBe('dem. 00:30');
  });

  it('ne fabrique pas de date', () => {
    expect(instantLisible(null, MAINTENANT)).toBe('jamais');
    expect(instantLisible('n/a', MAINTENANT)).toBe('date illisible');
  });
});

describe('TachesTuileVue', () => {
  it('résume en une phrase et nomme ce qui est à voir', () => {
    render(<TachesTuileVue lecture={lecture(DU_JOUR, 'frais', ['Search Console'])} href="/fr/admin/taches" />);
    expect(screen.getByTestId('taches-resume').textContent).toBe('4 tâches suivies · 2 à l’heure · 1 à regarder · 1 absente');
    const lignes = [...document.querySelectorAll('li')].map((li) => li.textContent);
    expect(lignes).toEqual(['Rapport SEO : à regarder', 'Publication sociale : absente']);
    expect(screen.getByTestId('taches-fraicheur').textContent).toBe('Relevé il y a 12 min.');
    expect(screen.getByRole('link', { name: 'Détail' }).getAttribute('href')).toBe('/fr/admin/taches');
  });

  it('tout va bien : le dit, sans liste', () => {
    render(<TachesTuileVue lecture={lecture([tache({})])} href="/fr/admin/taches" />);
    expect(screen.getByTestId('taches-resume').textContent).toBe('1 tâche suivie · 1 à l’heure');
    expect(screen.getByText('Rien à regarder.')).toBeDefined();
    expect(document.querySelectorAll('li')).toHaveLength(0);
  });

  it('un relevé arrêté est dit en panne au lieu d’afficher des états périmés sans réserve', () => {
    render(<TachesTuileVue lecture={lecture([tache({})], 'perime')} href="/fr/admin/taches" />);
    expect(screen.getByTestId('taches-fraicheur').textContent).toMatch(/^Relevé en panne : dernier passage il y a 6 h\./);
  });

  it('sans relevé : indisponible, jamais « 0 tâche »', () => {
    render(<TachesTuileVue lecture={{ etat: 'indisponible' }} href="/fr/admin/taches" />);
    expect(screen.getByText(/Indisponible\. Aucun relevé des tâches/)).toBeDefined();
    expect(screen.queryByTestId('taches-resume')).toBeNull();
  });

  it('au-delà de trois tâches à voir, compte les autres', () => {
    const absentes = ['a', 'b', 'c', 'd', 'e'].map((n) => tache({ timer: `${n}.timer`, libelle: `Tâche ${n}`, installee: false }));
    render(<TachesTuileVue lecture={lecture(absentes)} href="/x" />);
    const lignes = [...document.querySelectorAll('li')].map((li) => li.textContent);
    expect(lignes).toHaveLength(4);
    expect(lignes[3]).toBe('et 2 autres');
  });
});

describe('TachesTableau', () => {
  it('met les tâches à voir en tête, avec leur motif écrit', () => {
    render(<TachesTableau lecture={lecture(DU_JOUR, 'frais', ['Search Console'])} />);
    const lignes = [...document.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent));
    expect(lignes.map((l) => l[2])).toEqual(['à regarder', 'absente', 'à l’heure', 'à l’heure']);
    expect(lignes[0][0]).toBe('Rapport SEOchaque jour à 6 h 30 UTCTerminée, mais un bloc du rapport est en panne : Search Console.');
    expect(lignes[0][1]).toBe('auj. 07:30');
    expect(lignes[1]).toEqual(['Publication socialeaux heures impairesAttendue par le dépôt, pas installée sur le serveur.', 'jamais', 'absente', 'non installée']);
  });

  it('une minuterie à intervalle affiche « selon le rythme » plutôt qu’une heure inventée', () => {
    render(<TachesTableau lecture={lecture(DU_JOUR)} />);
    const deploiement = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent?.startsWith('Déploiement'));
    expect(deploiement?.children[3].textContent).toBe('selon le rythme');
  });

  it('une tâche en cours le dit, sauf le relevé, qui se lit toujours pendant qu’il tourne', () => {
    const enCours = { enCours: true, prochainPassage: null };
    render(
      <TachesTableau
        lecture={lecture([
          tache({ ...enCours, timer: 'bgm-backup.timer', libelle: 'Sauvegarde' }),
          tache({ ...enCours, timer: 'bgm-taches-etat.timer', libelle: 'Relevé des tâches planifiées' }),
        ])}
      />,
    );
    const prochains = [...document.querySelectorAll('tbody tr')].map((tr) => tr.children[3].textContent);
    expect(prochains).toEqual(['en cours', 'selon le rythme']);
  });

  it('a un titre de tableau et des en-têtes de ligne pour un lecteur d’écran', () => {
    render(<TachesTableau lecture={lecture(DU_JOUR)} />);
    expect(document.querySelector('caption')?.textContent).toMatch(/heures de Bruxelles/);
    expect(document.querySelectorAll('tbody th[scope="row"]')).toHaveLength(4);
  });
});

describe('phraseResume', () => {
  it('accorde au singulier et tait les états à zéro', () => {
    expect(phraseResume(lecture([tache({ dernierResultat: 'exit-code', codeSortie: 1 })]))).toBe('1 tâche suivie · 0 à l’heure · 1 en échec');
  });
});

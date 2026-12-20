// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import { render } from '@react-email/components';
import DigestEmail, { generateDigestPlainText, type DigestEmailProps } from '@/emails/digest';
import { LANGUES_DIGEST, outilDeLaSemaine } from '@/lib/digest-a-decouvrir';

const SITE = 'https://governance.brussels';

function props(locale: string, extra: Partial<DigestEmailProps> = {}): DigestEmailProps {
  return {
    locale,
    week: '2026-w50',
    updates: [],
    weekOf: '7 — 13 décembre 2026',
    unsubscribeUrl: `${SITE}/${locale}/subscribe/preferences?token=x`,
    summaryLine: 'RESUME',
    weeklyNumber: { value: '1', label: 'l', source: 's' },
    closingNote: 'MOT_DE_LA_FIN',
    commitmentCount: 16,
    siteUrl: SITE,
    feedbackYesUrl: `${SITE}/digest/feedback?week=2026-w50&vote=yes&lang=${locale}`,
    feedbackNoUrl: `${SITE}/digest/feedback?week=2026-w50&vote=no&lang=${locale}`,
    ...extra,
  };
}

const enHtml = (url: string) => url.replace(/&/g, '&amp;');

describe('bloc « À découvrir » dans le mail', () => {
  it.each(LANGUES_DIGEST)('%s : le HTML porte le bloc de la semaine, sous le mot de la fin', async (locale) => {
    const outil = outilDeLaSemaine('2026-w50', locale, { siteUrl: SITE })!;
    const html = await render(DigestEmail(props(locale)));
    const iBloc = html.indexOf(outil.intitule);
    expect(iBloc).toBeGreaterThan(-1);
    expect(html).toContain(outil.nom.replace(/'/g, '&#x27;'));
    expect(html).toContain(outil.description.replace(/'/g, '&#x27;').replace(/"/g, '&quot;'));
    expect(html).toContain(`href="${enHtml(outil.url)}"`);
    // Même place que l'ancien encart du quiz : après le mot de la fin, avant l'avis.
    expect(iBloc).toBeGreaterThan(html.indexOf('MOT_DE_LA_FIN'));
    expect(iBloc).toBeLessThan(html.indexOf('/digest/feedback?'));
  });

  it.each(LANGUES_DIGEST)('%s : plus d’encart quiz fixe', async (locale) => {
    const html = await render(DigestEmail(props(locale)));
    expect(html).not.toContain('utm_content=bottom-cta');
    expect(html).not.toMatch(/un nouveau quiz chaque semaine|elke week een nieuwe quiz|a new quiz every week|jede Woche ein neues Quiz/);
  });

  it.each(LANGUES_DIGEST)('%s : la version texte porte le même bloc', (locale) => {
    const outil = outilDeLaSemaine('2026-w50', locale, { siteUrl: SITE })!;
    const texte = generateDigestPlainText(props(locale));
    const i = texte.indexOf(outil.intitule.toUpperCase());
    expect(i).toBeGreaterThan(texte.indexOf('MOT_DE_LA_FIN'));
    const bloc = texte.slice(i);
    expect(bloc).toContain(outil.nom);
    expect(bloc).toContain(outil.description);
    expect(bloc).toContain(outil.url);
  });

  it('le magazine de la semaine entre dans la rotation quand le lien est là', async () => {
    const magazineUrl = 'https://magazine.governance.brussels/s50/';
    const html = await render(DigestEmail(props('fr', { magazineUrl })));
    expect(html).toContain('Le Magazine');
    expect(html).toContain(enHtml(`${magazineUrl}?utm_source=bgm-digest&utm_medium=email&utm_campaign=decouvrir&utm_content=magazine`));
    const sans = await render(DigestEmail(props('fr')));
    expect(sans).not.toContain('utm_content=magazine');
    expect(sans).toContain('utm_content=signal');
  });

  it('semaine illisible (aperçu) : ni bloc ni plantage', async () => {
    const html = await render(DigestEmail(props('fr', { week: 'preview' })));
    expect(html).not.toContain('À découvrir');
    expect(generateDigestPlainText(props('fr', { week: 'preview' }))).not.toContain('À DÉCOUVRIR');
  });
});

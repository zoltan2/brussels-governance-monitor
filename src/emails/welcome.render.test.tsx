// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import WelcomeEmail, { WELCOME_TRANSLATIONS, welcomeTranslation } from './welcome';

const DOSSIER = {
  titre: 'Chute du gouvernement fédéral : ce qui change pour Bruxelles',
  description: 'Ce qui continue, ralentit ou attend pour les Bruxellois.',
  url: 'https://governance.brussels/fr/dossiers/chute-gouvernement-federal',
};

function rendu(locale: string, dossier: typeof DOSSIER | null = DOSSIER): string {
  return renderToStaticMarkup(
    WelcomeEmail({
      locale,
      topics: ['institutional', 'budget'],
      unsubscribeUrl: 'https://governance.brussels/fr/subscribe/preferences?token=t',
      dossier,
      magazineUrl: 'https://magazine.governance.brussels/latest/',
    }),
  );
}

describe('mail de bienvenue', () => {
  it.each(['fr', 'nl', 'en', 'de'])('%s : dossier, magazine, signature, désabonnement', (locale) => {
    const html = rendu(locale);
    const t = welcomeTranslation(locale);
    expect(html).toContain(DOSSIER.titre);
    expect(html).toContain(`href="${DOSSIER.url}?utm_source=bgm-email&amp;utm_medium=email&amp;utm_campaign=bienvenue&amp;utm_content=dossier"`);
    expect(html).toContain('href="https://magazine.governance.brussels/latest/?utm_source=bgm-email&amp;utm_medium=email&amp;utm_campaign=bienvenue&amp;utm_content=magazine"');
    expect(html).toContain('subscribe/preferences?token=t&amp;utm_source=bgm-email');
    expect(html).toContain('Zoltán Jánosi');
    expect(html).toContain('subscribe/preferences?token=t');
    expect(html).toContain(t.question.replace(/'/g, '&#x27;'));
  });

  it('sans dossier, le bloc disparaît mais le magazine reste', () => {
    const html = rendu('fr', null);
    expect(html).not.toContain('data-bloc="dossier"');
    expect(html).toContain('data-bloc="magazine"');
  });

  it('reste en mode clair (règle des mails BGM)', () => {
    const html = rendu('fr');
    expect(html).toContain('content="only light"');
    expect(html).not.toMatch(/prefers-color-scheme/);
  });

  it("aucun tiret long dans les textes (règle éditoriale)", () => {
    expect(JSON.stringify(WELCOME_TRANSLATIONS)).not.toMatch(/—/);
  });

  it("l'allemand signale le magazine et le mot mensuel en anglais", () => {
    expect(WELCOME_TRANSLATIONS.de.magazineCta).toContain('auf Englisch');
    expect(WELCOME_TRANSLATIONS.de.monthly).toContain('auf Englisch');
  });

  it('une langue inconnue retombe sur le français', () => {
    expect(welcomeTranslation('it').subject).toBe(WELCOME_TRANSLATIONS.fr.subject);
  });

  it("l'objet reste court (moins de 60 caractères) dans chaque langue", () => {
    for (const t of Object.values(WELCOME_TRANSLATIONS)) expect(t.subject.length).toBeLessThan(60);
  });
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

// Mail de bienvenue, envoyé à la confirmation de l'inscription (src/app/api/confirm).
// Refonte du 13/12/2026 sur le texte de Zoltán : une question d'accroche, le digest
// du lundi, puis « en attendant lundi » le dossier du moment (mis en avant, sans
// image : plus léger et lisible quand la messagerie bloque les images) et le
// magazine, plus discret. Une réponse à ce mail arrive à contact@ (replyTo de la
// route). Light-only, couleurs en ligne sur chaque élément (voir digest.tsx).

import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import { getTopicLabels } from './topic-labels';
import type { DossierBienvenue } from '@/lib/bienvenue';
import { avecUtm } from '@/lib/utm';

interface WelcomeEmailProps {
  locale: string;
  topics: string[];
  unsubscribeUrl: string;
  /** Dossier du moment ; sans dossier, le bloc n'est pas rendu. */
  dossier: DossierBienvenue | null;
  /** Adresse permanente du dernier magazine (/latest/). */
  magazineUrl: string;
}

export interface WelcomeTranslation {
  subject: string;
  preview: string;
  title: string;
  question: string;
  intro: string;
  digestTitle: string;
  digestText: string;
  topicsTitle: string;
  waitTitle: string;
  dossierKicker: string;
  dossierCta: string;
  magazineTitle: string;
  magazineText: string;
  magazineCta: string;
  monthly: string;
  reply: string;
  thanks: string;
  role: string;
  unsubscribe: string;
  footer: string;
}

export const WELCOME_TRANSLATIONS: Record<'fr' | 'nl' | 'en' | 'de', WelcomeTranslation> = {
  fr: {
    subject: 'Bienvenue sur BGM, Bruxelles à suivre de près',
    preview: 'Votre inscription est confirmée. Votre premier digest arrive lundi.',
    title: 'Bienvenue sur BGM !',
    question: 'Que deviennent les promesses politiques une fois les élections passées ?',
    intro:
      "C'est pour répondre à cette question que j'ai créé le Brussels Governance Monitor, une initiative citoyenne indépendante et multilingue pour suivre, comprendre et vérifier l'action du gouvernement bruxellois.",
    digestTitle: 'Votre digest du lundi',
    digestText:
      "Votre inscription est confirmée. Chaque lundi matin, vous recevrez les dernières évolutions concernant les thèmes que vous avez sélectionnés. Rien de neuf ? Pas d'e-mail !",
    topicsTitle: 'Vos thèmes suivis',
    waitTitle: 'En attendant lundi…',
    dossierKicker: 'Le dossier du moment',
    dossierCta: 'Découvrir le dossier →',
    magazineTitle: 'Le magazine de la semaine',
    magazineText:
      "Chaque semaine, le magazine BGM vous propose un regard sur l'essentiel de l'actualité politique bruxelloise.",
    magazineCta: 'Lire le dernier magazine →',
    monthly: 'Une fois par mois, je vous emmènerai également dans les coulisses du projet.',
    reply: 'Une suggestion, une question, une erreur repérée ? Répondez simplement à cet e-mail.',
    thanks: 'Merci pour votre confiance et votre curiosité !',
    role: 'Fondateur du Brussels Governance Monitor',
    unsubscribe: 'Gérer mes préférences ou me désabonner',
    footer:
      "Brussels Governance Monitor, un projet d'intérêt général hébergé par Advice That SRL. Non affilié à un parti politique.",
  },
  nl: {
    subject: 'Welkom bij BGM, Brussel van dichtbij volgen',
    preview: 'Uw inschrijving is bevestigd. Uw eerste digest komt maandag.',
    title: 'Welkom bij BGM!',
    question: 'Wat gebeurt er met politieke beloften zodra de verkiezingen voorbij zijn?',
    intro:
      'Om die vraag te beantwoorden heb ik de Brussels Governance Monitor opgericht, een onafhankelijk en meertalig burgerinitiatief om het beleid van de Brusselse regering te volgen, te begrijpen en te controleren.',
    digestTitle: 'Uw digest van maandag',
    digestText:
      "Uw inschrijving is bevestigd. Elke maandagochtend ontvangt u de jongste ontwikkelingen over de thema's die u hebt gekozen. Niets nieuws? Dan geen e-mail!",
    topicsTitle: "Uw gevolgde thema's",
    waitTitle: 'Alvast om te lezen…',
    dossierKicker: 'Het dossier van het moment',
    dossierCta: 'Ontdek het dossier →',
    magazineTitle: 'Het magazine van de week',
    magazineText:
      'Elke week biedt het BGM-magazine een blik op het belangrijkste uit de Brusselse politieke actualiteit.',
    magazineCta: 'Lees het jongste magazine →',
    monthly: 'Eén keer per maand neem ik u ook mee achter de schermen van het project.',
    reply: 'Een suggestie, een vraag, een fout opgemerkt? Beantwoord gewoon deze e-mail.',
    thanks: 'Bedankt voor uw vertrouwen en uw nieuwsgierigheid!',
    role: 'Oprichter van de Brussels Governance Monitor',
    unsubscribe: 'Mijn voorkeuren beheren of uitschrijven',
    footer:
      'Brussels Governance Monitor, een project van algemeen belang gehost door Advice That SRL. Niet verbonden aan een politieke partij.',
  },
  en: {
    subject: 'Welcome to BGM: keeping a close eye on Brussels',
    preview: 'Your subscription is confirmed. Your first digest arrives on Monday.',
    title: 'Welcome to BGM!',
    question: 'What happens to political promises once the elections are over?',
    intro:
      'That is the question I created the Brussels Governance Monitor to answer: an independent, multilingual citizen initiative to follow, understand and check the work of the Brussels government.',
    digestTitle: 'Your Monday digest',
    digestText:
      'Your subscription is confirmed. Every Monday morning, you will receive the latest developments on the topics you selected. Nothing new? No email!',
    topicsTitle: 'Your followed topics',
    waitTitle: 'Before Monday…',
    dossierKicker: 'The dossier of the moment',
    dossierCta: 'Discover the dossier →',
    magazineTitle: "This week's magazine",
    magazineText: 'Every week, the BGM magazine offers a look at the essentials of Brussels political news.',
    magazineCta: 'Read the latest magazine →',
    monthly: 'Once a month, I will also take you behind the scenes of the project.',
    reply: 'A suggestion, a question, a mistake you spotted? Just reply to this email.',
    thanks: 'Thank you for your trust and your curiosity!',
    role: 'Founder of the Brussels Governance Monitor',
    unsubscribe: 'Manage my preferences or unsubscribe',
    footer:
      'Brussels Governance Monitor, a public interest project hosted by Advice That SRL. Not affiliated with any political party.',
  },
  de: {
    subject: 'Willkommen bei BGM: Brüssel aus der Nähe verfolgen',
    preview: 'Ihre Anmeldung ist bestätigt. Ihr erster Digest kommt am Montag.',
    title: 'Willkommen bei BGM!',
    question: 'Was wird aus politischen Versprechen, wenn die Wahlen vorbei sind?',
    intro:
      'Um diese Frage zu beantworten, habe ich den Brussels Governance Monitor gegründet: eine unabhängige, mehrsprachige Bürgerinitiative, um die Arbeit der Brüsseler Regierung zu verfolgen, zu verstehen und zu überprüfen.',
    digestTitle: 'Ihr Digest am Montag',
    digestText:
      'Ihre Anmeldung ist bestätigt. Jeden Montagmorgen erhalten Sie die neuesten Entwicklungen zu den Themen, die Sie ausgewählt haben. Nichts Neues? Keine E-Mail!',
    topicsTitle: 'Ihre verfolgten Themen',
    waitTitle: 'Bis Montag…',
    dossierKicker: 'Das Dossier des Moments',
    dossierCta: 'Zum Dossier →',
    magazineTitle: 'Das Magazin der Woche',
    magazineText: 'Jede Woche bietet das BGM-Magazin einen Blick auf das Wesentliche der Brüsseler Politik.',
    magazineCta: 'Das neueste Magazin lesen (auf Englisch) →',
    monthly:
      'Einmal im Monat nehme ich Sie außerdem mit hinter die Kulissen des Projekts, auf Englisch: Ich kann diese Zeilen leider nicht auf Deutsch schreiben.',
    reply: 'Ein Vorschlag, eine Frage, ein entdeckter Fehler? Antworten Sie einfach auf diese E-Mail.',
    thanks: 'Danke für Ihr Vertrauen und Ihre Neugier!',
    role: 'Gründer des Brussels Governance Monitor',
    unsubscribe: 'Meine Einstellungen verwalten oder abmelden',
    footer:
      'Brussels Governance Monitor, ein Projekt im öffentlichen Interesse, gehostet von Advice That SRL. Keiner politischen Partei angeschlossen.',
  },
};

export function welcomeTranslation(locale: string): WelcomeTranslation {
  return WELCOME_TRANSLATIONS[locale as keyof typeof WELCOME_TRANSLATIONS] ?? WELCOME_TRANSLATIONS.fr;
}

export default function WelcomeEmail({
  locale,
  topics,
  unsubscribeUrl,
  dossier,
  magazineUrl,
}: WelcomeEmailProps) {
  const t = welcomeTranslation(locale);
  const labels = getTopicLabels(locale);

  return (
    <Html lang={locale}>
      <Head>
        <meta name="color-scheme" content="only light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{t.preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>{t.title}</Heading>
          <Text style={styles.question}>{t.question}</Text>
          <Text style={styles.text}>{t.intro}</Text>

          <Heading as="h2" style={styles.h2}>
            {t.digestTitle}
          </Heading>
          <Text style={styles.text}>{t.digestText}</Text>
          <Section style={styles.topicsSection}>
            <Text style={styles.topicsTitle}>{t.topicsTitle}</Text>
            {topics.map((topic) => (
              <Text key={topic} style={styles.topicItem}>
                • {labels[topic] || topic}
              </Text>
            ))}
          </Section>

          <Heading as="h2" style={styles.h2}>
            {t.waitTitle}
          </Heading>
          {dossier && (
            <Section style={styles.dossier} data-bloc="dossier">
              <Text style={styles.kicker}>{t.dossierKicker}</Text>
              <Text style={styles.dossierTitle}>{dossier.titre}</Text>
              <Text style={styles.dossierText}>{dossier.description}</Text>
              <Link href={avecUtm(dossier.url, { source: 'bgm-email', campagne: 'bienvenue', contenu: 'dossier' })} style={styles.button}>
                {t.dossierCta}
              </Link>
            </Section>
          )}
          <Section style={styles.magazine} data-bloc="magazine">
            <Text style={styles.magazineTitle}>{t.magazineTitle}</Text>
            <Text style={styles.small}>{t.magazineText}</Text>
            <Link href={avecUtm(magazineUrl, { source: 'bgm-email', campagne: 'bienvenue', contenu: 'magazine' })} style={styles.textLink}>
              {t.magazineCta}
            </Link>
          </Section>

          <Text style={styles.text}>{t.monthly}</Text>
          <Text style={styles.text}>{t.reply}</Text>
          <Text style={styles.text}>{t.thanks}</Text>
          <Text style={styles.signature}>Zoltán Jánosi</Text>
          <Text style={styles.role}>{t.role}</Text>

          <Hr style={styles.hr} />
          <Link href={avecUtm(unsubscribeUrl, { source: 'bgm-email', campagne: 'bienvenue', contenu: 'preferences' })} style={styles.unsubscribeLink}>
            {t.unsubscribe}
          </Link>
          <Text style={styles.footer}>{t.footer}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: '#f9fafb',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    margin: '0',
    padding: '0',
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: '8px',
    margin: '40px auto',
    maxWidth: '520px',
    padding: '40px 32px',
  },
  heading: {
    color: '#1a1f35',
    fontSize: '24px',
    fontWeight: '700' as const,
    lineHeight: '1.3',
    margin: '0 0 16px',
  },
  question: {
    color: '#1a1f35',
    fontSize: '17px',
    fontWeight: '600' as const,
    lineHeight: '1.45',
    margin: '0 0 12px',
  },
  h2: {
    color: '#1a1f35',
    fontSize: '16px',
    fontWeight: '700' as const,
    lineHeight: '1.4',
    margin: '28px 0 8px',
  },
  text: {
    color: '#374151',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '0 0 12px',
  },
  topicsSection: {
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    margin: '12px 0 0',
    padding: '16px',
  },
  topicsTitle: {
    color: '#4b5563',
    fontSize: '12px',
    fontWeight: '600' as const,
    letterSpacing: '0.05em',
    margin: '0 0 8px',
    textTransform: 'uppercase' as const,
  },
  topicItem: {
    color: '#1a1f35',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '0 0 4px',
  },
  dossier: {
    border: '2px solid #1e3a5f',
    borderRadius: '8px',
    margin: '8px 0 16px',
    padding: '20px',
  },
  kicker: {
    color: '#1e3a5f',
    fontSize: '12px',
    fontWeight: '700' as const,
    letterSpacing: '0.05em',
    margin: '0 0 6px',
    textTransform: 'uppercase' as const,
  },
  dossierTitle: {
    color: '#1a1f35',
    fontSize: '18px',
    fontWeight: '700' as const,
    lineHeight: '1.35',
    margin: '0 0 8px',
  },
  dossierText: {
    color: '#374151',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '0 0 16px',
  },
  button: {
    backgroundColor: '#1e3a5f',
    borderRadius: '6px',
    color: '#ffffff',
    display: 'inline-block' as const,
    fontSize: '14px',
    fontWeight: '600' as const,
    padding: '10px 18px',
    textDecoration: 'none',
  },
  magazine: {
    borderLeft: '3px solid #e5e7eb',
    margin: '0 0 24px',
    padding: '4px 0 4px 14px',
  },
  magazineTitle: {
    color: '#1a1f35',
    fontSize: '14px',
    fontWeight: '600' as const,
    margin: '0 0 4px',
  },
  small: {
    color: '#4b5563',
    fontSize: '13px',
    lineHeight: '1.5',
    margin: '0 0 6px',
  },
  textLink: {
    color: '#1e3a5f',
    fontSize: '13px',
    fontWeight: '600' as const,
    textDecoration: 'underline',
  },
  signature: {
    color: '#1a1f35',
    fontSize: '14px',
    fontWeight: '600' as const,
    margin: '20px 0 0',
  },
  role: {
    color: '#4b5563',
    fontSize: '13px',
    margin: '0',
  },
  hr: {
    borderColor: '#e5e7eb',
    margin: '24px 0',
  },
  unsubscribeLink: {
    color: '#4b5563',
    display: 'block' as const,
    fontSize: '12px',
    margin: '0 0 16px',
    textDecoration: 'underline',
  },
  footer: {
    color: '#6b7280',
    fontSize: '11px',
    lineHeight: '1.5',
    margin: '0',
  },
};

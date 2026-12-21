// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Construction du mail du digest pour chaque abonné.
 *
 * Partagée par l'approbation (`api/digest/approve-from-review`) et par la route
 * du lundi (`api/cron/digest`, envoi de secours et rattrapage). Avant le
 * 21/12/2026, chaque route avait sa copie, et elles avaient divergé : l'envoi
 * de secours partait avec le sujet « Digest hebdomadaire — … », l'approbation
 * avec « BGM Digest #51 — … ». Le sujet retenu est celui de l'approbation, le
 * seul réellement utilisé chaque semaine.
 */

import { EMAIL_FROM, type ActiveContact } from '@/lib/resend';
import { generateUnsubscribeToken } from '@/lib/token';
import { listUnsubscribeHeaders } from '@/lib/list-unsubscribe';
import { filterUpdatesForSubscriber } from '@/lib/digest-updates';
import DigestEmail, { generateDigestPlainText, type DigestUpdate } from '@/emails/digest';
import type { Locale } from '@/i18n/routing';
import { magazineUrlForSubscriber } from '@/lib/magazine/email-link';

const SUPPORTED_LOCALES: Locale[] = ['fr', 'nl', 'en', 'de'];

/** Les champs de `data/pending-digest.json` que le mail lit. */
export interface DigestAEnvoyer {
  week: string;
  created_at: string;
  summary: Record<string, string>;
  weeklyNumber: {
    value: string;
    label: Record<string, string>;
    source: Record<string, string>;
  };
  closingNote: Record<string, string>;
  commitmentCount: number;
}

export interface MailDigest {
  contact: ActiveContact;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any;
}

function formatWeekRange(date: Date, locale: string): string {
  const localeMap: Record<string, string> = {
    fr: 'fr-BE',
    nl: 'nl-BE',
    en: 'en-GB',
    de: 'de-DE',
  };
  const end = new Date(date);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);

  const fmt = new Intl.DateTimeFormat(localeMap[locale] || 'fr-BE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return `${start.getDate()} — ${fmt.format(end)}`;
}

/**
 * Un mail par abonné qui a au moins une nouveauté dans ses thèmes. Les autres
 * sont comptés dans `skipped` : ils ne reçoivent rien cette semaine.
 */
export function construireMailsDigest(options: {
  digest: DigestAEnvoyer;
  contacts: ActiveContact[];
  byLocale: Record<string, DigestUpdate[]>;
  siteUrl: string;
  hasMagazineBlock: (lang: string) => boolean;
  scheduledAt?: string;
}): { mails: MailDigest[]; skipped: number } {
  const { digest, contacts, byLocale, siteUrl, hasMagazineBlock, scheduledAt } = options;
  const mails: MailDigest[] = [];
  let skipped = 0;

  const createdAt = new Date(digest.created_at);
  const weekNum = parseInt(digest.week.split('-w')[1], 10);

  for (const contact of contacts) {
    const locale = SUPPORTED_LOCALES.includes(contact.locale as Locale)
      ? (contact.locale as Locale)
      : 'fr';

    const updates = filterUpdatesForSubscriber(byLocale[locale] || [], contact.topics);
    if (updates.length === 0) {
      skipped++;
      continue;
    }

    const weekOf = formatWeekRange(createdAt, locale);
    const unsubToken = generateUnsubscribeToken(contact.email);
    const unsubscribeUrl = `${siteUrl}/${locale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;
    const magazineUrl = magazineUrlForSubscriber(digest.week, locale, hasMagazineBlock);

    const emailProps = {
      locale,
      week: digest.week,
      updates,
      weekOf,
      unsubscribeUrl,
      summaryLine: digest.summary[locale] || digest.summary.fr,
      weeklyNumber: {
        value: digest.weeklyNumber.value,
        label: digest.weeklyNumber.label[locale] || digest.weeklyNumber.label.fr,
        source: digest.weeklyNumber.source[locale] || digest.weeklyNumber.source.fr,
      },
      closingNote: digest.closingNote[locale] || digest.closingNote.fr,
      commitmentCount: digest.commitmentCount,
      siteUrl,
      feedbackYesUrl: `${siteUrl}/digest/feedback?week=${digest.week}&vote=yes&lang=${locale}`,
      feedbackNoUrl: `${siteUrl}/digest/feedback?week=${digest.week}&vote=no&lang=${locale}`,
      magazineUrl,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      from: EMAIL_FROM,
      to: contact.email,
      replyTo: process.env.ADMIN_EMAIL,
      subject: `BGM Digest #${weekNum} — ${weekOf}`,
      react: DigestEmail(emailProps),
      text: generateDigestPlainText(emailProps),
      headers: listUnsubscribeHeaders(siteUrl, unsubToken, locale),
      tags: [
        { name: 'type', value: 'digest' },
        { name: 'locale', value: locale },
        { name: 'week', value: digest.week },
      ],
    };
    if (scheduledAt) payload.scheduledAt = scheduledAt;

    mails.push({ contact, payload });
  }

  return { mails, skipped };
}

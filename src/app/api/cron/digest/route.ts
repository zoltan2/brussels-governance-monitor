// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readGitHubFile, writeGitHubFile } from '@/lib/github';
import { getResend, EMAIL_FROM, listActiveContacts, resendCall } from '@/lib/resend';
import { generateUnsubscribeToken } from '@/lib/token';
import { listUnsubscribeHeaders } from '@/lib/list-unsubscribe';
import { collectDigestUpdates, filterUpdatesForSubscriber } from '@/lib/digest-updates';
import DigestEmail, { generateDigestPlainText } from '@/emails/digest';
import { encartSondageDigest } from '@/lib/sondage/encart-digest';
import type { Locale } from '@/i18n/routing';
import { getDigestEntries } from '@/lib/content';
import { magazineUrlForSubscriber } from '@/lib/magazine/email-link';
import { isValidCronAuth } from '@/lib/cron-auth';
import {
  VERROU_DIGEST,
  cleIdempotenceLot,
  libererEnvoi,
  reserverEnvoi,
} from '@/lib/digest-envoi-garde';

const SUPPORTED_DIGEST_LOCALES: Locale[] = ['fr', 'nl', 'en', 'de'];
const BATCH_SIZE = 50;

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

  const startDay = start.getDate();
  const endFormatted = fmt.format(end);
  return `${startDay} — ${endFormatted}`;
}

/**
 * Weekly digest cron — Monday 08:00 CET (safety net).
 *
 * New behavior (v2):
 * - If pending-digest.json exists with approved=true and sent=true → nothing to do
 * - If approved=true and sent=false → send now (scheduledAt may have failed)
 * - If approved=false → do not send, log "Digest not approved"
 * - If no pending-digest.json → nothing to do
 */
export async function GET(request: Request) {
  if (!isValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'RESEND_API_KEY is required' }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

  // Verrou commun avec l'approbation : voir src/lib/digest-envoi-garde.ts.
  if (!reserverEnvoi(VERROU_DIGEST)) {
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'A digest send is already in progress',
    });
  }
  try {
    return await envoiDeSecours(siteUrl);
  } finally {
    libererEnvoi(VERROU_DIGEST);
  }
}

async function envoiDeSecours(siteUrl: string) {
  // 1. Check pending digest
  let file;
  try {
    file = await readGitHubFile('data/pending-digest.json');
  } catch {
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'Could not read pending-digest.json',
    });
  }

  if (!file) {
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'No pending-digest.json found',
    });
  }

  const digest = JSON.parse(file.content);

  // Already sent — nothing to do
  if (digest.sent) {
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'Digest already sent',
      week: digest.week,
    });
  }

  // Not approved — do not send
  if (!digest.approved) {
    console.log(`Digest ${digest.week} not approved, skipping safety-net send`);
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'Digest not approved',
      week: digest.week,
    });
  }

  // Approved but not sent — send now (safety net)
  console.log(`Safety-net send for digest ${digest.week} (approved but not sent)`);

  // Calculate cutoff — use weekStart if available, fallback to 7-day
  const cutoff = digest.weekStart || (() => {
    const createdAt = new Date(digest.created_at);
    const sevenDaysAgo = new Date(createdAt);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return sevenDaysAgo.toISOString().split('T')[0];
  })();

  const { byLocale } = collectDigestUpdates(cutoff, siteUrl, digest.week);

  let contacts;
  try {
    contacts = await listActiveContacts();
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to fetch contacts', detail: String(err) },
      { status: 500 },
    );
  }

  const resend = getResend();
  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const emailPayloads: any[] = [];
  const createdAt = new Date(digest.created_at);

  // Éditions du magazine parues cette semaine : lues dans les digests publiés.
  const hasMagazineBlock = (lang: string) =>
    Boolean(getDigestEntries(lang).find((e) => e.week === digest.week)?.magazine);

  for (const contact of contacts) {
    const locale = SUPPORTED_DIGEST_LOCALES.includes(contact.locale as Locale)
      ? (contact.locale as Locale)
      : 'fr';

    const allUpdates = byLocale[locale] || [];
    const updates = filterUpdatesForSubscriber(allUpdates, contact.topics);

    if (updates.length === 0) {
      skipped++;
      continue;
    }

    const weekOf = formatWeekRange(createdAt, locale);
    const unsubToken = generateUnsubscribeToken(contact.email);
    const unsubscribeUrl = `${siteUrl}/${locale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;

    const subjectMap: Record<string, string> = {
      fr: `Digest hebdomadaire — ${weekOf}`,
      nl: `Wekelijkse samenvatting — ${weekOf}`,
      en: `Weekly digest — ${weekOf}`,
      de: `Wöchentliche Zusammenfassung — ${weekOf}`,
    };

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
      sondage: encartSondageDigest(locale, siteUrl),
    };

    emailPayloads.push({
      from: EMAIL_FROM,
      to: contact.email,
      replyTo: process.env.ADMIN_EMAIL,
      subject: subjectMap[locale] || subjectMap.fr,
      react: DigestEmail(emailProps),
      text: generateDigestPlainText(emailProps),
      headers: listUnsubscribeHeaders(siteUrl, unsubToken, locale),
      tags: [
        { name: 'type', value: 'digest' },
        { name: 'locale', value: locale },
        { name: 'week', value: digest.week },
      ],
    });
  }

  for (let i = 0; i < emailPayloads.length; i += BATCH_SIZE) {
    const batch = emailPayloads.slice(i, i + BATCH_SIZE);
    try {
      const idempotencyKey = cleIdempotenceLot(digest.week, i / BATCH_SIZE);
      const { error } = await resendCall(() => resend.batch.send(batch, { idempotencyKey }));
      if (error) {
        errors.push(`Batch ${Math.floor(i / BATCH_SIZE)}: ${JSON.stringify(error)}`);
      } else {
        sent += batch.length;
      }
    } catch (err) {
      errors.push(`Batch ${Math.floor(i / BATCH_SIZE)}: ${String(err)}`);
    }
  }

  // Mark as sent
  digest.sent = true;
  digest.sent_at = new Date().toISOString();

  try {
    await writeGitHubFile(
      'data/pending-digest.json',
      JSON.stringify(digest, null, 2) + '\n',
      file.sha,
      `chore: digest ${digest.week} sent via safety-net cron`,
    );
  } catch (err) {
    errors.push(`GitHub update failed: ${String(err)}`);
  }

  return NextResponse.json({
    success: true,
    action: 'safety-net-send',
    week: digest.week,
    sent,
    skipped,
    errors: errors.length > 0 ? errors : undefined,
  });
}

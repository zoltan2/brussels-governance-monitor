// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { auth } from '@/auth';
import { sameOriginRefusal } from '@/lib/same-origin';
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
import { randomUUID } from 'node:crypto';
import {
  VERROU_DIGEST,
  cleIdempotenceLot,
  libererEnvoi,
  reserverEnvoi,
} from '@/lib/digest-envoi-garde';

const SUPPORTED_LOCALES: Locale[] = ['fr', 'nl', 'en', 'de'];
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

function getNextMonday8CET(now: Date): Date {
  const target = new Date(now);
  const day = target.getUTCDay();
  const daysUntilMonday = day === 0 ? 1 : day === 1 ? 7 : 8 - day;
  target.setUTCDate(target.getUTCDate() + daysUntilMonday);
  target.setUTCHours(7, 0, 0, 0);
  return target;
}

/**
 * POST /api/digest/approve-from-review
 * Auth-protected — approve and send the digest (same logic as /api/digest/approve
 * but uses session auth instead of token auth).
 *
 * Body (optional JSON):
 *   schedule: 'now' | 'monday' — default 'now' (send immediately)
 *   resend: boolean — allow re-sending even if already marked sent
 */
export const POST = auth(async function POST(req) {
  if (!req.auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Le cookie de session est SameSite=Lax : il ecarte un site tiers, PAS un
  // sous-domaine. Le projet en declare cinq, dont magazine.governance.brussels
  // qui est sur GitHub Pages, hors Cloudflare et sans politique de securite.
  // Sans cette garde, un formulaire en text/plain publie sur l'un d'eux faisait
  // reexpedier le digest a toute la liste, ou supprimer un fichier de contenu,
  // depuis la session ouverte de l'administrateur (audit 21/09).
  const refusOrigine = sameOriginRefusal(req.headers);
  if (refusOrigine) {
    return NextResponse.json({ error: refusOrigine }, { status: 403 });
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 503 });
  }

  let body: { schedule?: string; resend?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    // No body or invalid JSON — use defaults
  }

  const sendNow = body.schedule !== 'monday';
  const allowResend = body.resend === true;

  // Verrou pris avant la lecture du fichier : voir src/lib/digest-envoi-garde.ts
  // (double programmation du 06/12/2026).
  if (!reserverEnvoi(VERROU_DIGEST)) {
    return NextResponse.json(
      { error: "Un envoi du digest est déjà en cours. Attendez la fin avant de réessayer." },
      { status: 409 },
    );
  }

  try {

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

  const filePath = 'data/pending-digest.json';
  const file = await readGitHubFile(filePath);
  if (!file) {
    return NextResponse.json({ error: 'No pending digest found' }, { status: 404 });
  }

  const digest = JSON.parse(file.content);

  if (digest.sent && !allowResend) {
    return NextResponse.json({ error: 'Digest already sent' }, { status: 409 });
  }

  digest.approved = true;

  const now = new Date();
  let scheduledAt: string | undefined;
  if (!sendNow) {
    const nextMonday8CET = getNextMonday8CET(now);
    if (now < nextMonday8CET) {
      scheduledAt = nextMonday8CET.toISOString();
    }
  }

  // Calculate cutoff — use weekStart if available, fallback to 7-day
  const cutoff = digest.weekStart || (() => {
    const createdAt = new Date(digest.created_at);
    const sevenDaysAgo = new Date(createdAt);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return sevenDaysAgo.toISOString().split('T')[0];
  })();

  const { byLocale } = collectDigestUpdates(cutoff, siteUrl, digest.week);

  const contacts = await listActiveContacts();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const emailPayloads: any[] = [];
  let skipped = 0;

  // Éditions du magazine parues cette semaine : lues dans les digests publiés.
  const hasMagazineBlock = (lang: string) =>
    Boolean(getDigestEntries(lang).find((e) => e.week === digest.week)?.magazine);

  for (const contact of contacts) {
    const locale = SUPPORTED_LOCALES.includes(contact.locale as Locale)
      ? (contact.locale as Locale)
      : 'fr';

    const allUpdates = byLocale[locale] || [];
    const updates = filterUpdatesForSubscriber(allUpdates, contact.topics);

    if (updates.length === 0) {
      skipped++;
      continue;
    }

    const createdAt = new Date(digest.created_at);
    const weekOf = formatWeekRange(createdAt, locale);
    const weekNum = parseInt(digest.week.split('-w')[1], 10);
    const unsubToken = generateUnsubscribeToken(contact.email);
    const unsubscribeUrl = `${siteUrl}/${locale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;

    const subjectMap: Record<string, string> = {
      fr: `BGM Digest #${weekNum} — ${weekOf}`,
      nl: `BGM Digest #${weekNum} — ${weekOf}`,
      en: `BGM Digest #${weekNum} — ${weekOf}`,
      de: `BGM Digest #${weekNum} — ${weekOf}`,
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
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
    };

    if (scheduledAt) {
      payload.scheduledAt = scheduledAt;
    }

    emailPayloads.push(payload);
  }

  const resend = getResend();
  const renvoi = allowResend ? randomUUID() : undefined;
  let sent = 0;
  const errors: string[] = [];

  for (let i = 0; i < emailPayloads.length; i += BATCH_SIZE) {
    const batch = emailPayloads.slice(i, i + BATCH_SIZE);
    try {
      const idempotencyKey = cleIdempotenceLot(digest.week, i / BATCH_SIZE, renvoi);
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

  digest.sent = true;
  digest.sent_at = now.toISOString();

  await writeGitHubFile(
    filePath,
    JSON.stringify(digest, null, 2) + '\n',
    file.sha,
    `chore: digest ${digest.week} ${allowResend ? 're-' : ''}sent via review${scheduledAt ? ' (scheduled)' : ''}`,
  );

  return NextResponse.json({
    success: true,
    week: digest.week,
    sent,
    skipped,
    scheduledAt: scheduledAt || 'immediate',
    errors: errors.length > 0 ? errors : undefined,
  });

  } catch (err) {
    console.error('digest/approve-from-review: error:', err);
    return NextResponse.json({ error: 'Failed to approve digest' }, { status: 500 });
  } finally {
    libererEnvoi(VERROU_DIGEST);
  }
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { auth } from '@/auth';
import { sameOriginRefusal } from '@/lib/same-origin';
import { NextResponse } from 'next/server';
import { readGitHubFile } from '@/lib/github';
import { getResend, EMAIL_FROM, resendCall } from '@/lib/resend';
import { generateUnsubscribeToken } from '@/lib/token';
import { listUnsubscribeHeaders } from '@/lib/list-unsubscribe';
import { collectDigestUpdates } from '@/lib/digest-updates';
import DigestEmail, { generateDigestPlainText } from '@/emails/digest';
import { encartSondageDigest } from '@/lib/sondage/encart-digest';
import { getDigestEntries } from '@/lib/content';
import { magazineUrlForSubscriber } from '@/lib/magazine/email-link';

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
 * POST /api/digest/test-send
 * Auth-protected — sends a test digest email to ADMIN_EMAIL
 * using the current pending-digest.json data.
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

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    return NextResponse.json({ error: 'ADMIN_EMAIL not configured' }, { status: 500 });
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 503 });
  }

  try {

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';

  // Read pending digest
  const file = await readGitHubFile('data/pending-digest.json');
  if (!file) {
    return NextResponse.json({ error: 'No pending digest found' }, { status: 404 });
  }

  const digest = JSON.parse(file.content);
  const locale = 'fr';

  // Calculate cutoff — use weekStart if available, fallback to 7-day
  const cutoff = digest.weekStart || (() => {
    const createdAt = new Date(digest.created_at);
    const sevenDaysAgo = new Date(createdAt);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return sevenDaysAgo.toISOString().split('T')[0];
  })();

  // Collect all updated content
  const { byLocale } = collectDigestUpdates(cutoff, siteUrl, digest.week);
  const updates = byLocale[locale] || [];

  const createdAt = new Date(digest.created_at);
  const weekOf = formatWeekRange(createdAt, locale);
  const weekNum = parseInt(digest.week.split('-w')[1], 10);
  const unsubToken = generateUnsubscribeToken(adminEmail);
  const unsubscribeUrl = `${siteUrl}/${locale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;

  const magazineUrl = magazineUrlForSubscriber(digest.week, locale, (lang) =>
    Boolean(getDigestEntries(lang).find((e) => e.week === digest.week)?.magazine),
  );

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
    // Le test doit montrer ce que les abonnés recevront : encart du sondage compris
    // (oubli du 30/09, constaté par Zoltán le 04/10 : « j'ai perdu le sondage »).
    sondage: encartSondageDigest(locale, siteUrl),
  };

  const resend = getResend();
  const { error } = await resendCall(() =>
    resend.emails.send({
      from: EMAIL_FROM,
      to: adminEmail,
      replyTo: adminEmail,
      subject: `[TEST] BGM Digest #${weekNum} — ${weekOf}`,
      react: DigestEmail(emailProps),
      text: generateDigestPlainText(emailProps),
      headers: listUnsubscribeHeaders(siteUrl, unsubToken, locale),
      tags: [{ name: 'type', value: 'digest-test' }],
    }),
  );

  if (error) {
    return NextResponse.json({ error: 'Failed to send test email', detail: JSON.stringify(error) }, { status: 500 });
  }

  return NextResponse.json({ success: true, sentTo: adminEmail });

  } catch (err) {
    console.error('digest/test-send: error:', err);
    return NextResponse.json({ error: 'Failed to send test digest' }, { status: 500 });
  }
});

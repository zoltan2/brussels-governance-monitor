// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { auth } from '@/auth';
import { sameOriginRefusal } from '@/lib/same-origin';
import { NextResponse } from 'next/server';
import { readGitHubFile, writeGitHubFile } from '@/lib/github';
import { getResend, listActiveContacts, resendCall } from '@/lib/resend';
import { collectDigestUpdates } from '@/lib/digest-updates';
import { construireMailsDigest } from '@/lib/digest-mail';
import { getDigestEntries } from '@/lib/content';
import { randomUUID } from 'node:crypto';
import {
  VERROU_DIGEST,
  cleIdempotenceLot,
  libererEnvoi,
  reserverEnvoi,
} from '@/lib/digest-envoi-garde';

const BATCH_SIZE = 50;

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

  // Noté AVANT de lire la liste : un abonné qui confirme pendant la lecture
  // sera rattrapé le lundi plutôt qu'oublié, quitte à un rare doublon dans
  // cette bande de moins d'une seconde (voir src/lib/digest-rattrapage.ts).
  const listeLueA = new Date().toISOString();
  const contacts = await listActiveContacts();

  // Éditions du magazine parues cette semaine : lues dans les digests publiés.
  const hasMagazineBlock = (lang: string) =>
    Boolean(getDigestEntries(lang).find((e) => e.week === digest.week)?.magazine);

  const { mails, skipped } = construireMailsDigest({
    digest,
    contacts,
    byLocale,
    siteUrl,
    hasMagazineBlock,
    scheduledAt,
  });
  const emailPayloads = mails.map((m) => m.payload);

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
  digest.listeLueA = listeLueA;
  digest.envoiPrevuA = scheduledAt || now.toISOString();
  // Un renvoi complet repart d'une liste neuve : l'ancien rattrapage ne compte plus.
  delete digest.rattrapage;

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

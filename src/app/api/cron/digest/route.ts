// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readGitHubFile, writeGitHubFile } from '@/lib/github';
import { getResend, listActiveContacts, resendCall } from '@/lib/resend';
import { collectDigestUpdates } from '@/lib/digest-updates';
import { getDigestEntries } from '@/lib/content';
import { construireMailsDigest, type DigestAEnvoyer } from '@/lib/digest-mail';
import { isValidCronAuth } from '@/lib/cron-auth';
import {
  VERROU_DIGEST,
  cleIdempotenceLot,
  libererEnvoi,
  reserverEnvoi,
} from '@/lib/digest-envoi-garde';
import {
  cleIdempotenceRattrapage,
  contactsARattraper,
  decisionRattrapage,
  dejaParti,
  type EtatRattrapage,
} from '@/lib/digest-rattrapage';

const BATCH_SIZE = 50;

/**
 * Weekly digest cron — Monday 08:00 CET (safety net).
 *
 * New behavior (v2):
 * - If pending-digest.json exists with approved=true and sent=true → rattrapage :
 *   send the same digest to subscribers who confirmed between the approval and
 *   the send (see src/lib/digest-rattrapage.ts)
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

  const digest: DigestEnAttente = JSON.parse(file.content);

  // Already sent — catch up subscribers who confirmed after the list was read
  if (digest.sent) {
    return rattrapage(digest, file.sha, siteUrl);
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

  const byLocale = collecterNouveautes(digest, siteUrl);

  const listeLueA = new Date().toISOString();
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
  const errors: string[] = [];

  const { mails, skipped } = construireMailsDigest({
    digest,
    contacts,
    byLocale,
    siteUrl,
    hasMagazineBlock: magazineDeLaSemaine(digest.week),
  });
  const emailPayloads = mails.map((m) => m.payload);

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
  const envoyeA = new Date().toISOString();
  digest.sent = true;
  digest.sent_at = envoyeA;
  digest.listeLueA = listeLueA;
  digest.envoiPrevuA = envoyeA;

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

type DigestEnAttente = DigestAEnvoyer &
  EtatRattrapage & { approved?: boolean; weekStart?: string; sent_at?: string };

function collecterNouveautes(digest: DigestEnAttente, siteUrl: string) {
  // Cutoff — weekStart if available, fallback to 7 days before creation
  const cutoff = digest.weekStart || (() => {
    const createdAt = new Date(digest.created_at);
    createdAt.setDate(createdAt.getDate() - 7);
    return createdAt.toISOString().split('T')[0];
  })();
  return collectDigestUpdates(cutoff, siteUrl, digest.week).byLocale;
}

/** Éditions du magazine parues cette semaine : lues dans les digests publiés. */
function magazineDeLaSemaine(week: string) {
  return (lang: string) => Boolean(getDigestEntries(lang).find((e) => e.week === week)?.magazine);
}

/**
 * Envoie le digest déjà parti aux abonnés confirmés entre la lecture de la
 * liste à l'approbation et l'envoi. Un mail par contact, chacun avec sa clé
 * d'idempotence. Le repère `rattrapage.jusqua` n'avance que si tout est parti.
 * Un passage suivant réessaie : Resend répond alors `invalid_idempotent_request`
 * pour ceux qui l'ont déjà reçu, compté comme déjà parti. La fenêtre de 18 h
 * (digest-rattrapage.ts) garantit que ces clés sont encore valables.
 */
async function rattrapage(digest: DigestEnAttente, sha: string, siteUrl: string) {
  const decision = decisionRattrapage(digest, new Date());
  if (!decision.rattraper) {
    return NextResponse.json({
      success: true,
      action: 'none',
      reason: 'Digest already sent',
      rattrapage: decision.raison,
      week: digest.week,
    });
  }

  let contacts;
  try {
    // Stricte : une liste tronquée ferait avancer le repère sans le contact manquant.
    contacts = await listActiveContacts({ strict: true });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to fetch contacts', detail: String(err) },
      { status: 500 },
    );
  }

  const { cibles, illisibles } = contactsARattraper(contacts, decision.depuis, decision.jusqua);
  if (illisibles > 0) {
    console.warn(`digest rattrapage: ${illisibles} contact(s) sans date de création lisible, écartés`);
  }
  if (cibles.length === 0) {
    // Rien à écrire : un passage suivant refera le même constat, sans envoi.
    return NextResponse.json({
      success: true,
      action: 'rattrapage',
      week: digest.week,
      depuis: decision.depuis,
      jusqua: decision.jusqua,
      sent: 0,
      skipped: 0,
      illisibles: illisibles || undefined,
    });
  }

  const { mails, skipped } = construireMailsDigest({
    digest,
    contacts: cibles,
    byLocale: collecterNouveautes(digest, siteUrl),
    siteUrl,
    hasMagazineBlock: magazineDeLaSemaine(digest.week),
  });

  const resend = getResend();
  let sent = 0;
  let dejaPartis = 0;
  const errors: string[] = [];
  for (const { contact, payload } of mails) {
    try {
      const idempotencyKey = cleIdempotenceRattrapage(digest.week, contact.id);
      const { error } = await resendCall(() => resend.emails.send(payload, { idempotencyKey }));
      // Clé déjà utilisée (passage précédent dans les 24 h) : ce contact l'a déjà reçu.
      if (dejaParti(error)) dejaPartis++;
      else if (error) errors.push(`${contact.id}: ${JSON.stringify(error)}`);
      else sent++;
    } catch (err) {
      errors.push(`${contact.id}: ${String(err)}`);
    }
  }

  if (errors.length === 0) {
    digest.rattrapage = {
      jusqua: decision.jusqua,
      envoyes: (digest.rattrapage?.envoyes ?? 0) + sent,
      faitA: new Date().toISOString(),
    };
    try {
      await writeGitHubFile(
        'data/pending-digest.json',
        JSON.stringify(digest, null, 2) + '\n',
        sha,
        `chore: digest ${digest.week} rattrapage (${sent} new subscriber${sent === 1 ? '' : 's'})`,
      );
    } catch (err) {
      errors.push(`GitHub update failed: ${String(err)}`);
    }
  }

  return NextResponse.json({
    success: errors.length === 0,
    action: 'rattrapage',
    week: digest.week,
    depuis: decision.depuis,
    jusqua: decision.jusqua,
    sent,
    dejaPartis: dejaPartis || undefined,
    skipped,
    illisibles: illisibles || undefined,
    errors: errors.length > 0 ? errors : undefined,
  });
}

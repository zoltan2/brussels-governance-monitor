// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** POST /api/admin/fleur/purge : efface toutes les adresses e-mail, garde les réponses. */
import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { purgerEmails } from '@/lib/film-2026/store';
import { sameOriginRefusal } from '@/lib/same-origin';
import { CONFIRMATION_PURGE } from '@/lib/sondage/purge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = auth(async function POST(req) {
  if (!req.auth) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  const refus = sameOriginRefusal(req.headers);
  if (refus) return NextResponse.json({ error: refus }, { status: 403 });
  const form = await req.formData().catch(() => null);
  if (form?.get('confirmation') !== CONFIRMATION_PURGE) {
    return NextResponse.json({ error: `Confirmation absente : tapez ${CONFIRMATION_PURGE}` }, { status: 400 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 });
  const cible = new URL('/fr/admin/fleur', process.env.NEXT_PUBLIC_SITE_URL || req.url);
  cible.searchParams.set('purge', String(purgerEmails(db, 'toutes')));
  return NextResponse.redirect(cible, 303);
});

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** POST /api/admin/fleur/export : CSV de toutes les réponses, adresses comprises. */
import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { csv } from '@/lib/film-2026/store';
import { sameOriginRefusal } from '@/lib/same-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = auth(async function POST(req) {
  if (!req.auth) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  const refus = sameOriginRefusal(req.headers);
  if (refus) return NextResponse.json({ error: refus }, { status: 403 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 });
  return new NextResponse(csv(db), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="fleur-2027.csv"',
      'Cache-Control': 'private, no-store',
    },
  });
});

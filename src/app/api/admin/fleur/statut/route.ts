// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** POST /api/admin/fleur/statut : classe un mot, ou le supprime (action « supprimer »). */
import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { STATUTS_FLEUR, changerStatut, supprimer, type StatutFleur } from '@/lib/film-2026/store';
import { sameOriginRefusal } from '@/lib/same-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = auth(async function POST(req) {
  if (!req.auth) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  const refus = sameOriginRefusal(req.headers);
  if (refus) return NextResponse.json({ error: refus }, { status: 403 });
  const form = await req.formData().catch(() => null);
  const id = String(form?.get('id') ?? '');
  const action = String(form?.get('action') ?? '');
  if (!id || (action !== 'supprimer' && !(STATUTS_FLEUR as readonly string[]).includes(action))) {
    return NextResponse.json({ error: 'Demande incomplète' }, { status: 400 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 });
  const fait = action === 'supprimer' ? supprimer(db, id) : changerStatut(db, id, action as StatutFleur);
  if (!fait) return NextResponse.json({ error: 'Réponse introuvable' }, { status: 404 });

  // L'adresse publique du site, pas `req.url` : derrière Caddy, celle-ci désigne le conteneur.
  const cible = new URL('/fr/admin/fleur', process.env.NEXT_PUBLIC_SITE_URL || req.url);
  for (const cle of ['theme', 'langue', 'statut']) {
    const v = form?.get(`filtre_${cle}`);
    if (typeof v === 'string' && v) cible.searchParams.set(cle, v);
  }
  cible.hash = 'messages';
  return NextResponse.redirect(cible, 303);
});

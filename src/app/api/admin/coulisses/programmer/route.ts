// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * POST : programme (ou déprogramme) l'envoi d'un rendez-vous. Le jour venu, la
 * tâche du serveur l'envoie (src/lib/coulisses/programme.ts).
 * Corps : { numero, confirmation (le mois retapé), programmer: boolean }.
 * Programmer exige un contenu complet, un essai sur le contenu actuel, et un
 * rendez-vous pas encore passé. Tout changement ultérieur la rend caduque.
 */
import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { sameOriginRefusal } from '@/lib/same-origin';
import { getDb } from '@/lib/db';
import { deprogrammer, programmer } from '@/lib/coulisses/journal';
import { contenuDuRendezVous, contenuIncomplet } from '@/lib/coulisses/envoi';
import { refusProgrammation } from '@/lib/coulisses/programme';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = auth(async function POST(req) {
  if (!req.auth) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  const refus = sameOriginRefusal(req.headers);
  if (refus) return NextResponse.json({ error: refus }, { status: 403 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 });

  let body: { numero?: unknown; confirmation?: unknown; programmer?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* corps invalide */
  }
  const numero = Number(body.numero);
  if (!Number.isInteger(numero) || numero < 1) return NextResponse.json({ error: 'Numéro invalide' }, { status: 400 });
  const c = contenuDuRendezVous(db, numero);
  if (!c || !c.numero.mois) return NextResponse.json({ error: 'Rendez-vous inconnu' }, { status: 404 });

  if (body.programmer === false) {
    return NextResponse.json({ programme: false, change: deprogrammer(db, numero) });
  }
  if (String(body.confirmation ?? '').trim() !== c.numero.mois) {
    return NextResponse.json({ error: `Retaper le mois (${c.numero.mois}) pour confirmer` }, { status: 400 });
  }
  const tard = refusProgrammation(c.numero.mois, new Date());
  if (tard) return NextResponse.json({ error: tard }, { status: 409 });
  const raison = contenuIncomplet(c);
  if (raison) return NextResponse.json({ error: raison }, { status: 409 });
  if (!programmer(db, numero, c.empreinte)) {
    return NextResponse.json({ error: 'Programmation refusée : essai absent ou périmé, ou envoi déjà commencé' }, { status: 409 });
  }
  return NextResponse.json({ programme: true });
});

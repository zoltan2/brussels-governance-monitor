// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * POST /api/film-2026 : un pétale choisi après le film, puis, si la personne le
 * veut, un mot. Tout va dans la base du site ; un e-mail d'alerte ne part que
 * pour un mot, et son échec ne fait pas perdre la réponse, déjà enregistrée.
 */
import { NextResponse } from 'next/server';
import { clientIp } from '@/lib/client-ip';
import { getDb } from '@/lib/db';
import { filmEnCours, reponseSchema } from '@/lib/film-2026/film';
import { enregistrer } from '@/lib/film-2026/store';
import { rateLimit } from '@/lib/rate-limit';
import { readJsonCapped } from '@/lib/request-guards';
import { EMAIL_FROM, getResend, resendCall } from '@/lib/resend';

export const runtime = 'nodejs';

const DESTINATAIRE = 'contact@brusselsgovernance.be';
const JOUR_MS = 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!filmEnCours()) return NextResponse.json({ error: 'closed' }, { status: 410 });

  // Large : des bureaux entiers partagent une même adresse.
  const ip = clientIp(request.headers);
  if (
    !rateLimit(ip, { bucket: 'film-2026', max: 30 }).allowed ||
    !rateLimit(ip, { bucket: 'film-2026-jour', max: 300, windowMs: JOUR_MS }).allowed
  ) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const lu = await readJsonCapped(request, 8 * 1024);
  if (!lu.ok) return NextResponse.json({ error: lu.error }, { status: lu.status });
  const r = reponseSchema.safeParse(lu.value);
  if (!r.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  // Champ piège rempli : un robot. On répond comme d'habitude, sans rien garder.
  if (r.data.site) return NextResponse.json({ id: crypto.randomUUID() });

  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Storage not configured' }, { status: 503 });
  const { id, nouveauMessage } = enregistrer(db, r.data);

  if (nouveauMessage && process.env.RESEND_API_KEY) {
    const { theme, langue, page, message, email, citable } = r.data;
    try {
      const { error } = await resendCall(() =>
        getResend().emails.send({
          from: EMAIL_FROM,
          to: DESTINATAIRE,
          subject: `[BGM Fleur 2027] ${theme} (${langue})`,
          text: [
            `Thème : ${theme}`,
            `Langue : ${langue}`,
            `Page : ${page}`,
            `E-mail : ${email || 'aucun'}`,
            `Peut être cité : ${citable ? 'oui' : 'non'}`,
            '',
            message,
            '',
            'Toutes les réponses : https://governance.brussels/fr/admin/fleur',
          ].join('\n'),
          replyTo: email || undefined,
          tags: [{ name: 'type', value: 'fleur-2027' }],
        }),
      );
      if (error) console.error('[film-2026] alerte non envoyée :', error.name);
    } catch (e) {
      console.error('[film-2026] alerte non envoyée :', e instanceof Error ? e.name : 'erreur');
    }
  }
  return NextResponse.json({ id });
}

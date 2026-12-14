// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readJsonCapped } from '@/lib/request-guards';
import Stripe from 'stripe';
import { rateLimit } from '@/lib/rate-limit';
import { clientIp } from '@/lib/client-ip';

export const runtime = 'nodejs';

const LANGUES_PAIEMENT = ['fr', 'nl', 'en', 'de'] as const;
type LanguePaiement = (typeof LANGUES_PAIEMENT)[number];

/** Langue du visiteur pour les pages Stripe et le retour ; français par défaut. */
export function languePaiement(v: unknown): LanguePaiement {
  return (LANGUES_PAIEMENT as readonly unknown[]).includes(v) ? (v as LanguePaiement) : 'fr';
}

export async function POST(request: Request) {
  // Cap checkout-session creation per IP. Prevents bots from spamming the
  // Stripe dashboard with aborted sessions. 5/min is well above any legit
  // user's pace and under Stripe's own per-account rate limits.
  const ip = clientIp(request.headers);
  const { allowed } = rateLimit(ip, { max: 5, bucket: 'chat-checkout' });
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const secret = process.env.STRIPE_SECRET_KEY;
  const priceId = process.env.STRIPE_PRICE_ID;

  if (!secret || !priceId) {
    return NextResponse.json(
      { error: 'Stripe not configured' },
      { status: 500 },
    );
  }

  // Renonciation expresse au droit de rétractation, exigée AVANT le paiement
  // (revue white du 29/09/2026 : l'accès est une vente de service numérique,
  // directive 2011/83/UE art. 16 m). Le widget ne l'envoie que case cochée.
  let corps: { locale?: unknown; renonciation?: unknown } = {};
  // Lecture plafonnée (64 Kio, audit du 13/12/2026) ; corps absent ou
  // illisible : refusé ci-dessous, comme avant.
  const lu = await readJsonCapped(request);
  if (!lu.ok && lu.status === 413) {
    return NextResponse.json({ error: lu.error }, { status: 413 });
  }
  if (lu.ok && lu.value && typeof lu.value === 'object') {
    corps = lu.value as typeof corps;
  }
  if (corps.renonciation !== true) {
    return NextResponse.json({ error: 'Waiver required' }, { status: 400 });
  }
  const locale = languePaiement(corps.locale);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const stripe = new Stripe(secret);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: priceId, quantity: 1 }],
      // L'URL de retour portait `?chat_unlocked=1`, et le widget accordait
      // 90 jours d'acces a quiconque arrivait avec ce parametre. Le lien etait
      // partageable tel quel sur un forum et deverrouillait tout le monde : le
      // revenu du chatbot etait nul par construction (audit 21/09).
      // On renvoie maintenant vers une route qui INTERROGE Stripe avec
      // l'identifiant de session, verifie que le paiement a bien eu lieu, et ne
      // pose qu'alors un cookie signe. Le parametre d'URL n'accorde plus rien.
      success_url: `${siteUrl}/api/chat/unlock?session_id={CHECKOUT_SESSION_ID}&l=${locale}`,
      cancel_url: `${siteUrl}/${locale}`,
      locale,
      // Trace de la renonciation, consultable dans Stripe pour chaque paiement.
      metadata: {
        renonciation_retractation: 'oui',
        renonciation_le: new Date().toISOString(),
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    return NextResponse.json(
      { error: 'Checkout session creation failed' },
      { status: 500 },
    );
  }
}

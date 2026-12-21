// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readJsonCapped } from '@/lib/request-guards';
import Stripe from 'stripe';
import { rateLimit } from '@/lib/rate-limit';
import { routing } from '@/i18n/routing';
import { getPathname } from '@/i18n/navigation';
import { clientIp } from '@/lib/client-ip';

export const runtime = 'nodejs';

const PRICE_IDS: Record<string, string | undefined> = {
  '500': process.env.STRIPE_PRICE_ID_DONATE_5,
  '1000': process.env.STRIPE_PRICE_ID_DONATE_10,
  '2500': process.env.STRIPE_PRICE_ID_DONATE_25,
};

export async function POST(request: Request) {
  // Cap checkout-session creation per IP. Mirrors /api/chat/checkout.
  const ip = clientIp(request.headers);
  const { allowed } = rateLimit(ip, { max: 5, bucket: 'donate-checkout' });
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json(
      { error: 'Stripe not configured' },
      { status: 500 },
    );
  }

  // Lecture plafonnée (64 Kio, audit du 13/12/2026).
  const lu = await readJsonCapped(request);
  if (!lu.ok && lu.status === 413) {
    return NextResponse.json({ error: lu.error }, { status: 413 });
  }
  const body = (lu.ok ? lu.value : null) as { cents?: unknown; locale?: unknown; source?: unknown } | null;
  const cents = String(body?.cents ?? '');
  const priceId = PRICE_IDS[cents];
  if (!priceId) {
    return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
  }

  const demandee = typeof body?.locale === 'string' ? body.locale : '';
  const locale = (routing.locales as readonly string[]).includes(demandee)
    ? demandee
    : routing.defaultLocale;

  // Origine du don, lisible dans Stripe. Liste fermée : rien de libre venu du navigateur.
  const source = body?.source === 'film2026' ? 'film2026' : undefined;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const stripe = new Stripe(secret);
  // Chemin localisé (`/fr/soutenir`) : le retour de Stripe n'emprunte plus de redirection.
  const supportPath = getPathname({ locale, href: '/support' });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${siteUrl}${supportPath}?donated=1`,
      cancel_url: `${siteUrl}${supportPath}`,
      ...(source && { client_reference_id: source, metadata: { source } }),
      locale: locale as Stripe.Checkout.SessionCreateParams['locale'],
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Stripe donate checkout error:', err);
    return NextResponse.json(
      { error: 'Checkout session creation failed' },
      { status: 500 },
    );
  }
}

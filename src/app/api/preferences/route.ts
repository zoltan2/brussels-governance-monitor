// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readJsonCapped } from '@/lib/request-guards';
import { verifyUnsubscribeToken } from '@/lib/token';
import {
  getResend,
  EMAIL_FROM,
  getContact,
  updateContactPreferences,
  getTopics,
  resendCall,
} from '@/lib/resend';
import { generateUnsubscribeToken } from '@/lib/token';
import PreferencesUpdatedEmail from '@/emails/preferences-updated';
import { rateLimit } from '@/lib/rate-limit';
import { clientIp } from '@/lib/client-ip';
import { noterChoixCoulisses } from '@/lib/coulisses/refus';

const VALID_LOCALES = ['fr', 'nl', 'en', 'de'];

export async function GET(request: Request) {
  // Le jeton est la seule barrière : sans limitation, il est éprouvable en masse.
  const { allowed } = rateLimit(clientIp(request.headers));
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json(
      { error: 'Missing token' },
      { status: 400 },
    );
  }

  const payload = verifyUnsubscribeToken(token);
  if (!payload) {
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 401 },
    );
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json(
      { error: 'Service unavailable' },
      { status: 503 },
    );
  }

  try {
    const contact = await getContact(payload.email);
    if (!contact) {
      return NextResponse.json(
        { error: 'Contact not found' },
        { status: 404 },
      );
    }

    return NextResponse.json({
      email: payload.email,
      locale: contact.locale,
      topics: contact.topics,
      motMensuel: contact.motMensuel,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch preferences' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { allowed } = rateLimit(clientIp(request.headers));
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  // Lecture plafonnée (64 Kio, audit du 13/12/2026).
  const lu = await readJsonCapped(request);
  if (!lu.ok) {
    return NextResponse.json({ error: lu.error }, { status: lu.status });
  }
  const body = (lu.value ?? {}) as { token?: string; topics?: unknown; locale?: string; motMensuel?: unknown };

  const { token, topics, locale, motMensuel } = body;

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const payload = verifyUnsubscribeToken(token);
  if (!payload) {
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 401 },
    );
  }

  // Aucun thème est un choix valide : l'abonné reçoit tout.
  if (!Array.isArray(topics)) {
    return NextResponse.json({ error: 'Invalid topics' }, { status: 400 });
  }
  if (motMensuel !== undefined && typeof motMensuel !== 'boolean') {
    return NextResponse.json({ error: 'Invalid motMensuel' }, { status: 400 });
  }

  const allTopics = getTopics();
  const validTopics = topics.filter(
    (t): t is string => typeof t === 'string' && allTopics.includes(t),
  );
  // Des thèmes envoyés mais tous inconnus : refuser plutôt que d'enregistrer
  // « aucun thème », qui changerait le sens du choix.
  if (topics.length > 0 && validTopics.length === 0) {
    return NextResponse.json(
      { error: 'No valid topics provided' },
      { status: 400 },
    );
  }

  const selectedLocale =
    locale && VALID_LOCALES.includes(locale) ? locale : 'fr';

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json(
      { error: 'Service unavailable' },
      { status: 503 },
    );
  }

  try {
    await updateContactPreferences(
      payload.email,
      selectedLocale,
      validTopics,
      undefined,
      motMensuel,
    );
    if (motMensuel !== undefined) noterChoixCoulisses(payload.email, motMensuel, 'preferences');

    // Send confirmation email
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const unsubToken = generateUnsubscribeToken(payload.email);
    const preferencesUrl = `${siteUrl}/${selectedLocale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;

    const prefSubjects: Record<string, string> = {
      fr: 'Vos préférences ont été mises à jour',
      nl: 'Uw voorkeuren zijn bijgewerkt',
      en: 'Your preferences have been updated',
      de: 'Ihre Einstellungen wurden aktualisiert',
    };

    const resend = getResend();
    await resendCall(() =>
      resend.emails.send({
        from: EMAIL_FROM,
        to: payload.email,
        subject: prefSubjects[selectedLocale] || prefSubjects.fr,
        react: PreferencesUpdatedEmail({
          locale: selectedLocale,
          topics: validTopics,
          preferencesUrl,
          motMensuel,
        }),
        tags: [
          { name: 'type', value: 'preferences-updated' },
          { name: 'locale', value: selectedLocale },
        ],
      }),
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update preferences' },
      { status: 500 },
    );
  }
}

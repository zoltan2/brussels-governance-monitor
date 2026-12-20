// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { NextResponse } from 'next/server';
import { readJsonCapped } from '@/lib/request-guards';
import { verifyConfirmToken, generateUnsubscribeToken } from '@/lib/token';
import {
  getResend,
  EMAIL_FROM,
  addContact,
  getContact,
  estDesinscrit,
  reactiverContact,
  resendCall,
} from '@/lib/resend';
import { rateLimit } from '@/lib/rate-limit';
import { pseudonymeEmail } from '@/lib/log-safe';
import { estUnRetour, oublierDesabonnement } from '@/lib/desabonnements';
import { enregistrerNouvelAbonne } from '@/lib/suivi-abonnes';
import WelcomeEmail, { welcomeTranslation } from '@/emails/welcome';
import { dossierPourBienvenue, lienDernierMagazine } from '@/lib/bienvenue';
import type { Locale } from '@/i18n/routing';
import { clientIp } from '@/lib/client-ip';

// Réponses au mail de bienvenue : le texte invite à répondre, elles arrivent à
// contact@ (même adresse que le mot mensuel des coulisses), jamais à noreply@.
// Littéral plutôt qu'import : COULISSES_REPLY_TO vit dans coulisses/envoi.ts, qui
// tirerait node:sqlite et tout l'envoi mensuel dans cette route.
const WELCOME_REPLY_TO = 'contact@brusselsgovernance.be';

export async function POST(request: Request) {
  try {
    const ip = clientIp(request.headers);
    const { allowed } = rateLimit(ip, { bucket: 'confirm' });
    if (!allowed) {
      return NextResponse.json({ error: 'too_many_requests' }, { status: 429 });
    }

    // Lecture plafonnée (64 Kio) : `request.json()` mettait en mémoire un corps
    // de taille quelconque, y compris envoyé en morceaux (audit du 13/12/2026).
    const lu = await readJsonCapped(request);
    if (!lu.ok) {
      return NextResponse.json({ error: lu.error }, { status: lu.status });
    }
    const body = (lu.value ?? {}) as { token?: unknown };
    const token = body.token;

    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'missing_token' }, { status: 400 });
    }

    const payload = verifyConfirmToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'expired' }, { status: 410 });
    }

    const { email, locale, topics, source } = payload;
    // Réabonnement : l'empreinte de l'adresse figure au registre des
    // désabonnements (24 mois). Le contact reçoit la source `retour`, puis la
    // ligne est effacée, une fois l'abonnement réellement enregistré.
    const retour = estUnRetour(email);
    const nouvellesSources = [source, retour ? 'retour' : undefined].filter(
      (s): s is string => Boolean(s),
    );

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: 'service_unavailable' }, { status: 503 });
    }

    // If contact already exists, merge topics AND sources instead of ignoring.
    const existing = await getContact(email);
    if (existing) {
      // Aucun thème = tout le digest : ajouter un thème le restreindrait.
      const mergedTopics =
        existing.topics.length === 0
          ? []
          : [...new Set([...existing.topics, ...topics])];
      const mergedSources = [...new Set([...existing.sources, ...nouvellesSources])];
      const topicsChanged = mergedTopics.length !== existing.topics.length;
      const sourcesChanged = mergedSources.length !== existing.sources.length;
      if (topicsChanged || sourcesChanged) {
        const { updateContactPreferences } = await import('@/lib/resend');
        await updateContactPreferences(
          email,
          existing.locale,
          mergedTopics,
          mergedSources,
        );
      }
      if (retour) oublierDesabonnement(email);
      return NextResponse.json({ success: true, topics: mergedTopics, alreadyConfirmed: true });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';
    const unsubToken = generateUnsubscribeToken(email);
    const unsubscribeUrl = `${siteUrl}/${locale}/subscribe/preferences?token=${encodeURIComponent(unsubToken)}`;
    const resend = getResend();

    await resendCall(() =>
      resend.emails.send({
        from: EMAIL_FROM,
        to: email,
        replyTo: WELCOME_REPLY_TO,
        subject: welcomeTranslation(locale).subject,
        react: WelcomeEmail({
          locale,
          topics,
          unsubscribeUrl,
          dossier: dossierPourBienvenue(locale as Locale, siteUrl),
          magazineUrl: lienDernierMagazine(locale),
        }),
        tags: [
          { name: 'type', value: 'welcome' },
          { name: 'locale', value: locale },
          { name: 'topics', value: topics.join('-') },
        ],
      }),
    );

    // Persist subscriber in Resend Contacts with their origin tag.
    // Une personne désinscrite est encore au carnet jusqu'à la purge (30 jours) :
    // `contacts.create` la refuserait, on réactive donc son contact existant.
    try {
      if (await estDesinscrit(email)) {
        await reactiverContact(email, locale, topics, nouvellesSources);
      } else {
        await addContact(email, locale, topics, nouvellesSources);
        if (!retour) enregistrerNouvelAbonne();
      }
      if (retour) oublierDesabonnement(email);
    } catch (err) {
      console.error('Confirm: addContact failed — subscriber received welcome email but was NOT persisted:', pseudonymeEmail(email), err);
    }

    return NextResponse.json({ success: true, topics });
  } catch {
    return NextResponse.json({ error: 'internal_error' }, { status: 500 });
  }
}

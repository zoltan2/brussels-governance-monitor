// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Envoi programmé des coulisses, à faire tourner le premier jeudi du mois
 * (timer VPS bgm-cron-coulisses-envoi, voir bgm-ops/deploy/cron). Ne fait rien
 * si le rendez-vous du jour n'a pas été programmé dans l'admin. Programmé mais
 * caduc (contenu changé depuis) : RIEN ne part, une alerte part à l'adresse des
 * alertes techniques. Sinon : verrou, puis envoi APRÈS la réponse (`after`,
 * comme le bouton : la lecture des contacts Resend peut être longue), et un
 * compte rendu par mail à la fin, réussi ou non.
 */
import { NextResponse, after } from 'next/server';
import { isValidCronAuth } from '@/lib/cron-auth';
import { getDb } from '@/lib/db';
import { getResend, EMAIL_FROM, resendCall } from '@/lib/resend';
import { adresseAlertes } from '@/lib/adresse-alertes';
import { jourABruxelles } from '@/lib/jours-ecoules';
import { numeroDuMois, prendreVerrou } from '@/lib/coulisses/journal';
import { contenuDuRendezVous, envoyerNumero } from '@/lib/coulisses/envoi';
import { jourEnClair, premierJeudi } from '@/lib/coulisses/calendrier';
import { decisionProgrammee, texteCompteRendu } from '@/lib/coulisses/programme';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function prevenir(a: string, sujet: string, texte: string): Promise<string | null> {
  const { error } = await resendCall(() =>
    getResend().emails.send({
      from: EMAIL_FROM,
      to: a,
      subject: sujet,
      text: texte,
      tags: [{ name: 'type', value: 'coulisses-envoi-programme' }],
    }),
  );
  return error ? String(error.message ?? 'Resend') : null;
}

export async function GET(request: Request) {
  if (!isValidCronAuth(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: 'Base non configurée' }, { status: 503 });

  const maintenant = new Date();
  const mois = jourABruxelles(maintenant).slice(0, 7);
  const numero = numeroDuMois(db, mois);
  const c = numero !== null ? contenuDuRendezVous(db, numero, maintenant.getTime()) : null;
  const d = decisionProgrammee(c, maintenant);
  if (d.action === 'rien') return NextResponse.json({ ok: true, envoi: false, mois, raison: d.raison });

  const a = adresseAlertes();
  if (!a) return NextResponse.json({ error: 'alert recipient is not configured' }, { status: 500 });
  const jour = jourEnClair(premierJeudi(mois));

  if (d.action === 'alerter') {
    const err = await prevenir(
      a,
      `[BGM Coulisses] Envoi programmé du ${jour} NON parti`,
      [`L'envoi programmé n'est pas parti.`, '', d.raison, '', 'Admin : /fr/admin/coulisses (envoi à la main possible aujourd’hui seulement).'].join('\n'),
    );
    // Statut d'échec : le service systemd échoue aussi et alerte par son propre
    // canal (OnFailure), au cas où ce mail-ci ne partirait pas.
    return NextResponse.json({ ok: false, envoi: false, mois, raison: d.raison, alerte: err ?? 'envoyée' }, { status: err ? 502 : 500 });
  }

  if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY absente' }, { status: 503 });
  // `d.action === 'envoyer'` garantit c et numero.
  if (!prendreVerrou(db, numero!, c!.empreinte)) {
    const raison = 'Verrou refusé : envoi déjà en cours ou fait, ou essai périmé.';
    await prevenir(a, `[BGM Coulisses] Envoi programmé du ${jour} NON parti`, raison);
    return NextResponse.json({ ok: false, envoi: false, mois, raison }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://governance.brussels';
  after(async () => {
    try {
      const r = await envoyerNumero(db, numero!, siteUrl);
      await prevenir(
        a,
        r.erreurs.length === 0
          ? `[BGM Coulisses] Rendez-vous du ${jour} envoyé`
          : `[BGM Coulisses] Rendez-vous du ${jour} INTERROMPU`,
        texteCompteRendu(r),
      );
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      console.error('[coulisses-envoi-programme] arrêt inattendu', m);
      await prevenir(a, `[BGM Coulisses] Envoi programmé du ${jour} : arrêt inattendu`, `${m}\n\nAdmin : /fr/admin/coulisses`).catch(() => {});
    }
  });
  return NextResponse.json({ ok: true, envoi: true, mois, numero }, { status: 202 });
}

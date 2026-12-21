// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import { setRequestLocale } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import { routing } from '@/i18n/routing';
import { buildMetadata } from '@/lib/metadata';
import { Link } from '@/i18n/navigation';
import type { Metadata } from 'next';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const titles: Record<string, string> = { fr: 'Politique de confidentialité', nl: 'Privacybeleid', en: 'Privacy Policy', de: 'Datenschutzrichtlinie' };
  const descriptions: Record<string, string> = {
    fr: 'Comment nous protégeons vos données personnelles sur le Brussels Governance Monitor.',
    nl: 'Hoe wij uw persoonlijke gegevens beschermen op de Brussels Governance Monitor.',
    en: 'How we protect your personal data on the Brussels Governance Monitor.',
    de: 'Wie wir Ihre persönlichen Daten auf dem Brussels Governance Monitor schützen.',
  };
  return buildMetadata({ locale, title: titles[locale] || titles.en, description: descriptions[locale] || descriptions.en, path: '/privacy' });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PrivacyView />;
}

function PrivacyView() {
  const t = useTranslations('privacy');
  const td = useTranslations('domains');

  return (
    <section className="py-12">
      <div className="mx-auto max-w-5xl px-4">
        <Link
          href="/"
          className="mb-6 inline-flex items-center text-sm text-neutral-500 hover:text-neutral-700"
        >
          <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {td('backToHome')}
        </Link>

        <h1 className="mb-8 text-2xl font-bold text-neutral-900">{t('title')}</h1>

        <div className="space-y-6 text-sm leading-relaxed text-neutral-700">
          <h2 className="text-lg font-semibold text-neutral-900">{t('controller.title')}</h2>
          <p>{t('controller.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('dataCollected.title')}</h2>
          <p>{t('dataCollected.description')}</p>
          <ul className="ml-4 list-disc space-y-1">
            <li>{t('dataCollected.email')}</li>
            <li>{t('dataCollected.topics')}</li>
            <li>{t('dataCollected.locale')}</li>
            <li>{t('dataCollected.sources')}</li>
          </ul>

          <h2 className="text-lg font-semibold text-neutral-900">{t('basis.title')}</h2>
          <p>{t('basis.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('retention.title')}</h2>
          <p>{t('retention.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('rights.title')}</h2>
          <p>{t('rights.description')}</p>
          <ul className="ml-4 list-disc space-y-1">
            <li>{t('rights.access')}</li>
            <li>{t('rights.rectification')}</li>
            <li>{t('rights.deletion')}</li>
            <li>{t('rights.portability')}</li>
            <li>{t('rights.opposition')}</li>
            <li>{t('rights.limitation')}</li>
            <li>{t('rights.withdraw')}</li>
          </ul>
          <p className="text-xs text-neutral-500">{t('rights.complaint')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('thirdParties.title')}</h2>
          <p>{t('thirdParties.description')}</p>
          <ul className="ml-4 list-disc space-y-2">
            <li>{t('thirdParties.hosting')}</li>
            <li>{t('thirdParties.cloudflare')}</li>
            <li>{t('thirdParties.umami')}</li>
            <li>{t('thirdParties.resend')}</li>
            {/*
              Stripe, Anthropic et la base de donnees traitent des donnees
              personnelles et n'etaient pas declares : Stripe les paiements,
              Anthropic CHAQUE question posee au chatbot, la base les prenoms et
              adresses du registre de precommande (src/lib/preorder-log.ts). La
              liste se presente comme « complete » : elle ne l'etait pas (audit
              21/09). La base est SQLite sur le serveur Hetzner des que DB_PATH
              est pose (src/lib/db.ts, chat-logs.ts, preorder-log.ts,
              refonte-votes.ts), ce qui est le cas en production depuis le
              19/07/2026 ; Upstash n'est que le repli sans DB_PATH (28/09).

              29/09/2026 (prealables du sondage lecteurs) : « Hetzner : aucune
              donnee personnelle » etait faux, le serveur porte la base SQLite
              (tables de src/lib/db.ts), Umami et le service du Stuut. Dropbox
              etait absent : bgm-ops deploy/bgm-backup.sh y copie la base
              toutes les 6 h (remote rclone « bgm-dropbox », de type dropbox,
              SANS couche crypt : verifie par `rclone listremotes --long`).
              Aucun contrat de sous-traitance Dropbox n'a ete verifie : ne pas
              en affirmer un ici tant qu'il n'est pas constate.
            */}
            <li>{t('thirdParties.stripe')}</li>
            <li>{t('thirdParties.anthropic')}</li>
            <li>{t('thirdParties.database')}</li>
            <li>{t('thirdParties.dropbox')}</li>
            {/*
              OP3 : préfixe posé par Castopod sur les fichiers audio des trois
              flux RSS (constaté le 17/12/2026). Les lecteurs du site lisent
              podcast.governance.brussels en direct, et media-src
              (next.config.ts) n'autorise pas op3.dev. Contenu repris de
              op3.dev/privacy ; aucun contrat de sous-traitance constaté.
            */}
            <li>{t('thirdParties.op3')}</li>
          </ul>
          <p className="text-xs text-neutral-500">{t('thirdParties.legalBasis')}</p>
          <p className="text-xs text-neutral-500">{t('thirdParties.transfers')}</p>
          <p className="text-xs text-neutral-500">{t('thirdParties.statusPage')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('games.title')}</h2>
          <p>{t('games.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('stuutEmail.title')}</h2>
          <p>{t('stuutEmail.description')}</p>

          <h2 id="coulisses" className="scroll-mt-24 text-lg font-semibold text-neutral-900">{t('coulisses.title')}</h2>
          <p>{t('coulisses.description')}</p>

          {/* Film du bilan 2026 : src/lib/film-2026/ (réponses, purge à 180 jours) et src/components/film-2026/. */}
          <h2 id="film-2026" className="scroll-mt-24 text-lg font-semibold text-neutral-900">{t('film2026.title')}</h2>
          <p>{t('film2026.description')}</p>

          {/*
            Sondage lecteurs (src/lib/sondage/, spec bgm-ops
            2026-09-25-sondage-lecteurs-design.md, § 13). Ancre #sondage : le
            lien « Comment vos réponses sont traitées » de l'accueil du
            questionnaire y mène. Chaque phrase correspond au code : cookie de
            session (src/lib/sondage/cookie.ts), dates au jour près et aucune
            IP en base (src/lib/db.ts), limite en mémoire d'une heure au plus
            (traitement.ts, LIMITE_CREATION_IP), e-mail et/ou téléphone seulement si Q9 « oui »,
            purge (purge.ts), événements Umami sans contenu (sondage.tsx).
          */}
          <h2 id="sondage" className="scroll-mt-24 text-lg font-semibold text-neutral-900">
            {t('survey.title')}
          </h2>
          <p>{t('survey.purpose')}</p>
          <p>{t('survey.anonymity')}</p>
          <p>{t('survey.volunteers')}</p>
          <p>{t('survey.retention')}</p>
          <p>{t('survey.measurement')}</p>
          <p>{t('survey.basis')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('cookies.title')}</h2>
          <p>{t('cookies.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('contact.title')}</h2>
          <p>{t('contact.description')}</p>

          <h2 className="text-lg font-semibold text-neutral-900">{t('chatbot.title')}</h2>
          <p>{t('chatbot.paragraph1')}</p>
          {/* Deblocage par email : src/app/api/chat/email-gate/route.ts. */}
          <p>{t('chatbot.emailGate')}</p>
          <p>{t('chatbot.paragraph2')}</p>

          <p className="mt-8 text-xs text-neutral-500">
            {t('lastUpdated', { date: '2026-12-22' })}
          </p>
        </div>
      </div>
    </section>
  );
}

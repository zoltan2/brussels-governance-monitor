// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import {
  Body,
  Button,
  Head,
  Html,
  Img,
  Link,
  Preview,
} from '@react-email/components';
import type { EncartSondage } from '@/lib/sondage/encart-digest';
import { outilDeLaSemaine } from '@/lib/digest-a-decouvrir';

export interface DigestUpdate {
  title: string;
  domain: string;
  section: 'domains' | 'dossiers' | 'sectors' | 'communes';
  status?: 'blocked' | 'delayed' | 'ongoing' | 'resolved';
  phase?: 'announced' | 'planned' | 'in-progress' | 'stalled' | 'completed' | 'cancelled';
  /** Fresh, week-specific lead headline (digestHeadline override, or first sentence of changeSummary). Falls back to title. */
  headline?: string;
  /** Localized eyebrow label (e.g. "INSTITUTIONNEL", "COMMUNE · Saint-Josse-ten-Noode"). */
  category?: string;
  summary: string;
  url: string;
  /** Date de dernière modification de la fiche. Non affichée : sert à la mesure des thèmes en silence. */
  lastModified?: string;
}

export interface DigestEmailProps {
  locale: string;
  /** Semaine ISO du digest (`2026-w50`, celle de pending-digest.json) : choisit l'outil du bloc « À découvrir ». */
  week: string;
  updates: DigestUpdate[];
  weekOf: string;
  unsubscribeUrl: string;
  summaryLine: string;
  weeklyNumber: { value: string; label: string; source: string };
  closingNote: string;
  commitmentCount: number;
  siteUrl: string;
  feedbackYesUrl?: string;
  feedbackNoUrl?: string;
  magazineUrl?: string;
  /** Encart du sondage lecteurs, en tête (fr et nl, campagne ouverte). */
  sondage?: EncartSondage | null;
}

const STATUS_STYLES = {
  blocked: { badgeBg: '#f1f5f9', badgeText: '#334155', badgeBorder: '#94a3b8', cardBorder: '#64748b' },
  delayed: { badgeBg: '#fef3c7', badgeText: '#92400e', badgeBorder: '#fbbf24', cardBorder: '#e67e22' },
  ongoing: { badgeBg: '#eff6ff', badgeText: '#1e40af', badgeBorder: '#93c5fd', cardBorder: '#2563eb' },
  resolved: { badgeBg: '#f0fdfa', badgeText: '#115e59', badgeBorder: '#14b8a6', cardBorder: '#0d9488' },
} as const;

const PHASE_STYLES: Record<string, { badgeBg: string; badgeText: string; badgeBorder: string; cardBorder: string }> = {
  announced: { badgeBg: '#eff6ff', badgeText: '#1e40af', badgeBorder: '#93c5fd', cardBorder: '#2563eb' },
  planned: { badgeBg: '#eff6ff', badgeText: '#1e40af', badgeBorder: '#93c5fd', cardBorder: '#2563eb' },
  'in-progress': { badgeBg: '#eff6ff', badgeText: '#1e40af', badgeBorder: '#93c5fd', cardBorder: '#2563eb' },
  stalled: { badgeBg: '#fef3c7', badgeText: '#92400e', badgeBorder: '#fbbf24', cardBorder: '#e67e22' },
  completed: { badgeBg: '#f0fdfa', badgeText: '#115e59', badgeBorder: '#14b8a6', cardBorder: '#0d9488' },
  cancelled: { badgeBg: '#f1f5f9', badgeText: '#334155', badgeBorder: '#94a3b8', cardBorder: '#64748b' },
};

const NEUTRAL_STYLE = { badgeBg: '#f1f5f9', badgeText: '#334155', badgeBorder: '#94a3b8', cardBorder: '#64748b' };

const T: Record<string, {
  preview: string;
  title: string;
  welcome: string;
  briefLabel: string;
  weeklyNumberTitle: string;
  commitmentsTitle: string;
  commitmentsDesc: string;
  commitmentsLink: string;
  seeButton: string;
  domainsTitle: string;
  dossiersTitle: string;
  sectorsTitle: string;
  communesTitle: string;
  readMore: string;
  founderTitle: string;
  founderDesc: string;
  quizTeaser: string;
  magazineLabel: string;
  feedbackQuestion: string;
  feedbackYes: string;
  feedbackNo: string;
  feedbackMissing: string;
  managePrefs: string;
  unsubscribe: string;
  brand: string;
  entity: string;
  disclaimer: string;
  statusLabels: Record<string, string>;
  phaseLabels: Record<string, string>;
}> = {
  fr: {
    preview: 'Digest hebdomadaire — Brussels Governance Monitor',
    title: 'Digest de la semaine',
    welcome: 'Bienvenue dans le digest BGM',
    briefLabel: 'EN BREF',
    weeklyNumberTitle: 'LE CHIFFRE DE LA SEMAINE',
    commitmentsTitle: 'Suivi des engagements',
    commitmentsDesc: 'promesses chiffrées de la DPR',
    commitmentsLink: 'engagements',
    seeButton: 'Voir →',
    domainsTitle: 'Domaines mis à jour',
    dossiersTitle: 'Dossiers mis à jour',
    sectorsTitle: 'Secteurs mis à jour',
    communesTitle: 'Communes mises à jour',
    readMore: 'Lire la fiche →',
    founderTitle: 'Fondateur Brussels Governance Monitor',
    founderDesc: 'Brussels-based business developer & Digital Strategy Advisor',
    quizTeaser: 'Connaissez-vous vraiment Bruxelles ?',
    magazineLabel: 'Lire en version magazine \u2192',
    feedbackQuestion: 'Ce digest vous a été utile ?',
    feedbackYes: '👍 Oui',
    feedbackNo: '👎 Non',
    feedbackMissing: 'Un sujet manque ? Répondez à cet email.',
    managePrefs: 'Gérer mes préférences',
    unsubscribe: 'Se désabonner',
    brand: 'Brussels Governance Monitor',
    entity: 'Advice That SRL — Bruxelles, Belgique',
    disclaimer: 'Non affilié à aucun parti politique',
    statusLabels: { blocked: 'Bloqué', delayed: 'Retardé', ongoing: 'En cours', resolved: 'Résolu' },
    phaseLabels: { announced: 'Annoncé', planned: 'Planifié', 'in-progress': 'En cours', stalled: 'Bloqué', completed: 'Terminé', cancelled: 'Annulé' },
  },
  nl: {
    preview: 'Wekelijkse samenvatting — Brussels Governance Monitor',
    title: 'Samenvatting van de week',
    welcome: 'Welkom bij de BGM-digest',
    briefLabel: 'IN HET KORT',
    weeklyNumberTitle: 'HET CIJFER VAN DE WEEK',
    commitmentsTitle: 'Opvolging engagementen',
    commitmentsDesc: 'becijferde beloften van het regeerakkoord',
    commitmentsLink: 'engagementen',
    seeButton: 'Bekijken →',
    domainsTitle: 'Bijgewerkte domeinen',
    dossiersTitle: 'Bijgewerkte dossiers',
    sectorsTitle: 'Bijgewerkte sectoren',
    communesTitle: 'Bijgewerkte gemeenten',
    readMore: 'Lees de fiche →',
    founderTitle: 'Oprichter Brussels Governance Monitor',
    founderDesc: 'Brussels-based business developer & Digital Strategy Advisor',
    quizTeaser: 'Kent u Brussel echt?',
    magazineLabel: 'Lees de magazine-versie \u2192',
    feedbackQuestion: 'Was deze digest nuttig voor u?',
    feedbackYes: '👍 Ja',
    feedbackNo: '👎 Nee',
    feedbackMissing: 'Ontbreekt er een onderwerp? Beantwoord deze email.',
    managePrefs: 'Mijn voorkeuren beheren',
    unsubscribe: 'Uitschrijven',
    brand: 'Brussels Governance Monitor',
    entity: 'Advice That SRL — Brussel, België',
    disclaimer: 'Niet gelieerd aan enige politieke partij',
    statusLabels: { blocked: 'Geblokkeerd', delayed: 'Vertraagd', ongoing: 'Lopend', resolved: 'Opgelost' },
    phaseLabels: { announced: 'Aangekondigd', planned: 'Gepland', 'in-progress': 'Lopend', stalled: 'Geblokkeerd', completed: 'Voltooid', cancelled: 'Geannuleerd' },
  },
  en: {
    preview: 'Weekly digest — Brussels Governance Monitor',
    title: 'Weekly digest',
    welcome: 'Welcome to the BGM digest',
    briefLabel: 'AT A GLANCE',
    weeklyNumberTitle: 'NUMBER OF THE WEEK',
    commitmentsTitle: 'Commitment tracker',
    commitmentsDesc: 'quantified pledges from the DPR',
    commitmentsLink: 'commitments',
    seeButton: 'View →',
    domainsTitle: 'Updated domains',
    dossiersTitle: 'Updated dossiers',
    sectorsTitle: 'Updated sectors',
    communesTitle: 'Updated communes',
    readMore: 'Read more →',
    founderTitle: 'Founder, Brussels Governance Monitor',
    founderDesc: 'Brussels-based business developer & Digital Strategy Advisor',
    quizTeaser: 'How well do you know Brussels?',
    magazineLabel: 'Read the magazine edition \u2192',
    feedbackQuestion: 'Was this digest useful?',
    feedbackYes: '👍 Yes',
    feedbackNo: '👎 No',
    feedbackMissing: 'Missing a topic? Reply to this email.',
    managePrefs: 'Manage preferences',
    unsubscribe: 'Unsubscribe',
    brand: 'Brussels Governance Monitor',
    entity: 'Advice That SRL — Brussels, Belgium',
    disclaimer: 'Not affiliated with any political party',
    statusLabels: { blocked: 'Blocked', delayed: 'Delayed', ongoing: 'Ongoing', resolved: 'Resolved' },
    phaseLabels: { announced: 'Announced', planned: 'Planned', 'in-progress': 'In progress', stalled: 'Stalled', completed: 'Completed', cancelled: 'Cancelled' },
  },
  de: {
    preview: 'Wöchentliche Zusammenfassung — Brussels Governance Monitor',
    title: 'Wöchentliche Zusammenfassung',
    welcome: 'Willkommen beim BGM-Digest',
    briefLabel: 'AUF EINEN BLICK',
    weeklyNumberTitle: 'DIE ZAHL DER WOCHE',
    commitmentsTitle: 'Verfolgung der Verpflichtungen',
    commitmentsDesc: 'bezifferte Versprechen des Regierungsabkommens',
    commitmentsLink: 'verpflichtungen',
    seeButton: 'Ansehen →',
    domainsTitle: 'Aktualisierte Bereiche',
    dossiersTitle: 'Aktualisierte Dossiers',
    sectorsTitle: 'Aktualisierte Sektoren',
    communesTitle: 'Aktualisierte Gemeinden',
    readMore: 'Weiterlesen →',
    founderTitle: 'Gründer, Brussels Governance Monitor',
    founderDesc: 'Brussels-based business developer & Digital Strategy Advisor',
    quizTeaser: 'Kennen Sie Brüssel wirklich?',
    magazineLabel: 'Magazine-Version lesen \u2192',
    feedbackQuestion: 'War dieser Digest nützlich?',
    feedbackYes: '👍 Ja',
    feedbackNo: '👎 Nein',
    feedbackMissing: 'Fehlt ein Thema? Antworten Sie auf diese E-Mail.',
    managePrefs: 'Einstellungen verwalten',
    unsubscribe: 'Abmelden',
    brand: 'Brussels Governance Monitor',
    entity: 'Advice That SRL — Brüssel, Belgien',
    disclaimer: 'Keiner politischen Partei angeschlossen',
    statusLabels: { blocked: 'Blockiert', delayed: 'Verzögert', ongoing: 'Laufend', resolved: 'Gelöst' },
    phaseLabels: { announced: 'Angekündigt', planned: 'Geplant', 'in-progress': 'Laufend', stalled: 'Blockiert', completed: 'Abgeschlossen', cancelled: 'Abgesagt' },
  },
};

/** Generate a plain text version of the digest for multipart emails. */
export function generateDigestPlainText({
  locale,
  updates,
  weekOf,
  unsubscribeUrl,
  summaryLine,
  weeklyNumber,
  closingNote,
  commitmentCount,
  siteUrl,
  magazineUrl,
  sondage,
  week,
}: DigestEmailProps): string {
  const t = T[locale] || T.fr;
  const decouverte = outilDeLaSemaine(week, locale, { siteUrl, magazineUrl });

  // Strip markdown markers for plain text
  const plainNote = closingNote
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');

  const lines: string[] = [
    `${t.title} — ${weekOf}`,
    t.welcome,
    '',
    ...(sondage ? [sondage.titre.toUpperCase(), sondage.texte, `${sondage.bouton} : ${sondage.url}`, ''] : []),
    `${t.briefLabel}: ${summaryLine}`,
    '',
    t.weeklyNumberTitle,
    weeklyNumber.value,
    weeklyNumber.label,
    weeklyNumber.source,
    '',
    ...(magazineUrl ? [`${t.magazineLabel} ${magazineUrl}`, ''] : []),
    `${t.commitmentsTitle}: ${commitmentCount} ${t.commitmentsDesc}`,
    `${siteUrl}/${locale}/${t.commitmentsLink}?utm_source=bgm-digest&utm_medium=email&utm_campaign=weekly&utm_content=commitments`,
    '',
    '---',
    '',
    '',
  ];

  const sectionOrder: Array<{ key: DigestUpdate['section']; title: string }> = [
    { key: 'domains', title: t.domainsTitle },
    { key: 'dossiers', title: t.dossiersTitle },
    { key: 'sectors', title: t.sectorsTitle },
    { key: 'communes', title: t.communesTitle },
  ];

  for (const { key, title } of sectionOrder) {
    const sectionUpdates = updates.filter((u) => u.section === key);
    if (sectionUpdates.length === 0) continue;

    lines.push(title);
    lines.push('');

    for (const update of sectionUpdates) {
      const badgeLabel = update.status
        ? (t.statusLabels[update.status] || update.status)
        : update.phase
          ? (t.phaseLabels[update.phase] || update.phase)
          : '';
      const eyebrow = [update.category, badgeLabel].filter(Boolean).join(' · ');
      if (eyebrow) lines.push(eyebrow);
      lines.push(update.headline || update.title);
      if (update.summary) lines.push(update.summary);
      lines.push(`${t.readMore} ${update.url}`);
      lines.push('');
    }
  }

  if (plainNote) {
    lines.push('---', '', plainNote, '');
    lines.push('Zoltán Jánosi');
    lines.push(t.founderTitle);
    lines.push(t.founderDesc);
    // La version texte doit porter le même lien que le HTML : un client qui
    // n'affiche que le texte ne doit pas perdre la signature.
    lines.push('https://www.linkedin.com/in/zoltan');
    lines.push('');
  }

  if (decouverte) {
    lines.push('---', '');
    lines.push(decouverte.intitule.toUpperCase());
    lines.push(decouverte.nom);
    lines.push(decouverte.description);
    lines.push(`${t.seeButton} ${decouverte.url}`);
    lines.push('');
  }

  lines.push('---', '');
  lines.push(`${t.managePrefs}: ${unsubscribeUrl}`);
  lines.push('');
  lines.push(`${t.brand} — governance.brussels`);
  lines.push(t.entity);
  lines.push(t.disclaimer);

  return lines.join('\n');
}

/** Parse simple markdown (line breaks, **bold**, *italic*) into React nodes. */
function renderFormattedText(
  text: string,
  baseStyle: React.CSSProperties,
): React.ReactNode[] {
  const lines = text.split('\n');
  const result: React.ReactNode[] = [];
  // Light-only email: every inline node carries an explicit colour so legibility never
  // depends on a stylesheet or on client dark-mode handling (see <meta color-scheme: only light>).

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) result.push(<br key={`br-${lineIdx}`} />);

    // Split on **bold**, *italic*, and bare https?:// URLs
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s]+)/);
    parts.forEach((part, partIdx) => {
      const key = `${lineIdx}-${partIdx}`;
      if (part.startsWith('**') && part.endsWith('**')) {
        result.push(
          <strong key={key} style={{ ...baseStyle, fontWeight: 700 }}>
            {part.slice(2, -2)}
          </strong>,
        );
      } else if (part.startsWith('*') && part.endsWith('*')) {
        result.push(
          <em key={key} style={{ ...baseStyle, fontStyle: 'italic' }}>
            {part.slice(1, -1)}
          </em>,
        );
      } else if (part.startsWith('http://') || part.startsWith('https://')) {
        result.push(
          <a key={key} href={part} style={{ ...baseStyle, color: '#d97706', textDecoration: 'underline' }}>
            {part}
          </a>,
        );
      } else if (part) {
        result.push(<span key={key} style={baseStyle}>{part}</span>);
      }
    });
  });

  return result;
}

/**
 * Inner content component — renders the main white container without Html/Head/Body.
 * Exported for reuse in digest-preview.tsx.
 */
export function DigestContent({
  locale,
  updates,
  weekOf,
  unsubscribeUrl,
  summaryLine,
  weeklyNumber,
  closingNote,
  commitmentCount,
  siteUrl,
  feedbackYesUrl,
  feedbackNoUrl,
  magazineUrl,
  sondage,
  week,
}: DigestEmailProps) {
  const t = T[locale] || T.fr;
  const decouverte = outilDeLaSemaine(week, locale, { siteUrl, magazineUrl });

  return (
    <table
      align="center"
      role="presentation"
      width="640"
      cellPadding={0}
      cellSpacing={0}
      style={{
        maxWidth: '640px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        overflow: 'hidden' as const,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      }}
    >
      <tbody>
        {/* ===== HEADER ===== */}
        <tr>
          <td
            style={{
              backgroundImage: 'linear-gradient(135deg, #1a2744 0%, #1e3a5f 100%)',
              backgroundColor: '#1a2744',
              padding: '32px 40px 28px',
            }}
          >
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td>
                    <Img
                      src={`${siteUrl}/logo.png`}
                      width="32"
                      height="32"
                      alt="BGM"
                      style={{
                        display: 'inline-block',
                        verticalAlign: 'middle',
                        marginRight: '10px',
                        borderRadius: '6px',
                      }}
                    />
                    <span
                      style={{
                        color: '#94a3c3',
                        fontSize: '14px',
                        fontWeight: 500,
                        verticalAlign: 'middle',
                        letterSpacing: '0.02em',
                      }}
                    >
                      Brussels Governance Monitor
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingTop: '20px' }}>
                    <p style={{ margin: '0 0 6px', color: '#ffffff', fontSize: '26px', fontWeight: 700, lineHeight: '1.2' }}>
                      {t.title}
                    </p>
                    <p style={{ margin: '0 0 12px', color: '#94a3c3', fontSize: '14px' }}>
                      {weekOf}
                    </p>
                    <p style={{ margin: 0, color: '#cbd5e1', fontSize: '15px' }}>
                      {t.welcome}
                    </p>
                    <p style={{ margin: '12px 0 0' }}>
                      <Link
                        href={
                          locale === 'fr'
                            ? 'https://stuut.governance.brussels/?utm_source=bgm-digest&utm_medium=email&utm_campaign=stuut&utm_content=header-teaser'
                            : `${siteUrl}/${locale}/quiz?utm_source=bgm-digest&utm_medium=email&utm_campaign=quiz&utm_content=header-teaser`
                        }
                        style={{
                          color: '#93c5fd',
                          fontSize: '13px',
                          textDecoration: 'none',
                          fontWeight: 500,
                        }}
                      >
                        {locale === 'fr'
                          ? 'Le Stuut du jour vous attend'
                          : t.quizTeaser}{' '}
                        →
                      </Link>
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>

        {/* ===== SONDAGE LECTEURS (conditionnel, en tête) ===== */}
        {sondage ? (
          <tr>
            <td style={{ padding: '28px 40px 0' }}>
              <table
                role="presentation"
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{ backgroundColor: '#fffbeb', borderRadius: '8px', borderLeft: '4px solid #f59e0b' }}
              >
                <tbody>
                  <tr>
                    <td style={{ padding: '18px 20px' }}>
                      <p style={{ margin: '0 0 6px', color: '#1a2744', fontSize: '17px', fontWeight: 700, lineHeight: '1.3' }}>
                        {sondage.titre}
                      </p>
                      <p style={{ margin: '0 0 14px', color: '#334155', fontSize: '14px', lineHeight: '1.5' }}>
                        {sondage.texte}
                      </p>
                      <Button
                        href={sondage.url}
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#1a2744',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 600,
                          textDecoration: 'none',
                          padding: '10px 20px',
                          borderRadius: '6px',
                        }}
                      >
                        {sondage.bouton} →
                      </Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        ) : null}

        {/* ===== EN BREF BAR ===== */}
        <tr>
          <td style={{ padding: '0 40px' }}>
            <table
              role="presentation"
              width="100%"
              cellPadding={0}
              cellSpacing={0}
              style={{
                marginTop: '28px',
                backgroundColor: '#f0f4f8',
                borderRadius: '8px',
                borderLeft: '4px solid #2563eb',
              }}
            >
              <tbody>
                <tr>
                  <td style={{ padding: '14px 18px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase' as const,
                        padding: '3px 8px',
                        borderRadius: '4px',
                        marginRight: '10px',
                        verticalAlign: 'middle',
                      }}
                    >
                      {t.briefLabel}
                    </span>
                    <span
                      style={{
                        color: '#334155',
                        fontSize: '14px',
                        fontWeight: 500,
                        verticalAlign: 'middle',
                      }}
                    >
                      {summaryLine}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>

        {/* ===== WEEKLY NUMBER ===== */}
        <tr>
          <td style={{ padding: '24px 40px 0' }}>
            <table
              role="presentation"
              width="100%"
              cellPadding={0}
              cellSpacing={0}
              style={{
                backgroundImage: 'linear-gradient(135deg, #f0f4f8 0%, #e8eef6 100%)',
                backgroundColor: '#f0f4f8',
                borderRadius: '10px',
                borderLeft: '5px solid #2563eb',
                overflow: 'hidden' as const,
              }}
            >
              <tbody>
                <tr>
                  <td style={{ padding: '24px 28px' }}>
                    <p
                      style={{
                        margin: '0 0 10px',
                        color: '#64748b',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase' as const,
                      }}
                    >
                      {t.weeklyNumberTitle}
                    </p>
                    <p
                      style={{
                        margin: '0 0 6px',
                        color: '#1a2744',
                        fontSize: '40px',
                        fontWeight: 800,
                        lineHeight: '1.1',
                      }}
                    >
                      {weeklyNumber.value}
                    </p>
                    <p style={{ margin: '0 0 8px', color: '#334155', fontSize: '15px', fontWeight: 500 }}>
                      {weeklyNumber.label}
                    </p>
                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' as const }}>
                      {weeklyNumber.source}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>

        {/* ===== MAGAZINE BUTTON (conditional) ===== */}
        {magazineUrl ? (
          <tr>
            <td style={{ padding: '16px 40px 0', textAlign: 'center' as const }}>
              <Button
                href={magazineUrl}
                style={{
                  display: 'inline-block',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 500,
                  textDecoration: 'none',
                  padding: '10px 20px',
                  borderRadius: '4px',
                }}
              >
                {t.magazineLabel}
              </Button>
            </td>
          </tr>
        ) : null}

        {/* ===== COMMITMENTS ===== */}
        <tr>
          <td style={{ padding: '20px 40px 0' }}>
            <table
              role="presentation"
              width="100%"
              cellPadding={0}
              cellSpacing={0}
              style={{ backgroundColor: '#eff6ff', borderRadius: '8px' }}
            >
              <tbody>
                <tr>
                  <td style={{ padding: '16px 20px' }}>
                    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
                      <tbody>
                        <tr>
                          <td>
                            <p style={{ margin: '0 0 2px', color: '#1e40af', fontSize: '15px', fontWeight: 600 }}>
                              {t.commitmentsTitle}
                            </p>
                            <p style={{ margin: 0, color: '#475569', fontSize: '13px' }}>
                              {commitmentCount} {t.commitmentsDesc}
                            </p>
                          </td>
                          <td style={{ textAlign: 'right' as const, verticalAlign: 'middle' as const }}>
                            <Button
                              href={`${siteUrl}/${locale}/${t.commitmentsLink}?utm_source=bgm-digest&utm_medium=email&utm_campaign=weekly&utm_content=commitments`}
                              style={{
                                display: 'inline-block',
                                backgroundColor: '#2563eb',
                                color: '#ffffff',
                                fontSize: '13px',
                                fontWeight: 600,
                                textDecoration: 'none',
                                padding: '8px 16px',
                                borderRadius: '6px',
                              }}
                            >
                              {t.seeButton}
                            </Button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>

        {/* ===== DIVIDER ===== */}
        <tr>
          <td style={{ padding: '28px 40px 0' }}>
            <div style={{ borderTop: '1px solid #e2e8f0', height: 0 }} />
          </td>
        </tr>

        {/* ===== CONTENT SECTIONS ===== */}
        {(['domains', 'dossiers', 'sectors', 'communes'] as const).map((sectionKey) => {
          const sectionUpdates = updates.filter((u) => u.section === sectionKey);
          if (sectionUpdates.length === 0) return null;

          const sectionTitleMap = {
            domains: t.domainsTitle,
            dossiers: t.dossiersTitle,
            sectors: t.sectorsTitle,
            communes: t.communesTitle,
          };

          return [
            <tr key={`title-${sectionKey}`}>
              <td style={{ padding: '24px 40px 20px' }}>
                <p style={{ margin: 0, color: '#1a2744', fontSize: '18px', fontWeight: 700 }}>
                  {sectionTitleMap[sectionKey]}
                </p>
              </td>
            </tr>,
            ...sectionUpdates.map((update, i) => {
              const colors = update.status
                ? (STATUS_STYLES[update.status] || STATUS_STYLES.ongoing)
                : update.phase
                  ? (PHASE_STYLES[update.phase] || NEUTRAL_STYLE)
                  : NEUTRAL_STYLE;

              const badgeLabel = update.status
                ? (t.statusLabels[update.status] || update.status)
                : update.phase
                  ? (t.phaseLabels[update.phase] || update.phase)
                  : null;

              const isEven = i % 2 === 0;

              return (
                <tr key={update.url}>
                  <td style={{ padding: '0 40px 20px' }}>
                    <table
                      role="presentation"
                      width="100%"
                      cellPadding={0}
                      cellSpacing={0}
                      style={{
                        backgroundColor: isEven ? '#f8fafc' : '#ffffff',
                        borderRadius: '10px',
                        overflow: 'hidden' as const,
                        ...(isEven
                          ? { borderLeft: `4px solid ${colors.cardBorder}` }
                          : {
                              border: '1px solid #e2e8f0',
                              borderLeft: `4px solid ${colors.cardBorder}`,
                            }),
                      }}
                    >
                      <tbody>
                        <tr>
                          <td style={{ padding: '20px 22px' }}>
                            <p
                              style={{
                                margin: '0 0 8px',
                                color: colors.badgeText,
                                fontSize: '11px',
                                fontWeight: 700,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase' as const,
                              }}
                            >
                              {update.category || sectionTitleMap[sectionKey]}
                              {badgeLabel ? ` · ${badgeLabel}` : ''}
                            </p>
                            <p
                              style={{
                                margin: '0 0 8px',
                                color: '#1a2744',
                                fontSize: '17px',
                                fontWeight: 700,
                                lineHeight: '1.35',
                              }}
                            >
                              {update.headline || update.title}
                            </p>
                            {update.summary ? (
                              <p
                                style={{
                                  margin: '0 0 12px',
                                  color: '#475569',
                                  fontSize: '14px',
                                  lineHeight: '1.55',
                                }}
                              >
                                {update.summary}
                              </p>
                            ) : null}
                            <Link
                              href={update.url}
                              style={{
                                color: '#2563eb',
                                fontSize: '14px',
                                fontWeight: 600,
                                textDecoration: 'none',
                              }}
                            >
                              {t.readMore}
                            </Link>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              );
            }),
          ];
        })}

        {/* ===== DIVIDER ===== */}
        <tr>
          <td style={{ padding: '8px 40px 0' }}>
            <div style={{ borderTop: '1px solid #e2e8f0', height: 0 }} />
          </td>
        </tr>

        {/* ===== CLOSING NOTE / MOT DU FONDATEUR ===== */}
        {closingNote && (
          <tr>
            <td style={{ padding: '24px 40px 0' }}>
              <table
                role="presentation"
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{
                  backgroundColor: '#fffbeb',
                  borderRadius: '10px',
                  borderLeft: '4px solid #d97706',
                  overflow: 'hidden' as const,
                }}
              >
                <tbody>
                  <tr>
                    <td style={{ padding: '22px 24px' }}>
                      <p
                        style={{
                          margin: '0 0 16px',
                          color: '#78350f',
                          fontSize: '14px',
                          lineHeight: '1.6',
                        }}
                      >
                        {renderFormattedText(closingNote, {
                          color: '#78350f',
                          fontSize: '14px',
                          lineHeight: '1.6',
                        })}
                      </p>
                      <p style={{ margin: '0 0 2px', color: '#92400e', fontSize: '13px', fontWeight: 600 }}>
                        Zoltán Jánosi
                      </p>
                      <p style={{ margin: '0 0 1px', color: '#a16207', fontSize: '12px' }}>
                        {t.founderTitle}
                      </p>
                      <p style={{ margin: '0 0 6px', color: '#a16207', fontSize: '11px', fontStyle: 'italic' as const }}>
                        {t.founderDesc}
                      </p>
                      {/* Profil personnel, donc sous la signature et non dans le pied
                          institutionnel. Couleur ambre de l'encadré : la palette du
                          projet n'admet ni rouge ni vert, et le bleu des liens du corps
                          jurerait ici. */}
                      <p style={{ margin: 0 }}>
                        <Link
                          href="https://www.linkedin.com/in/zoltan"
                          style={{ color: '#92400e', fontSize: '11px', textDecoration: 'underline' }}
                        >
                          linkedin.com/in/zoltan
                        </Link>
                      </p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        )}

        {/* ===== À DÉCOUVRIR : un outil du site par semaine (src/lib/digest-a-decouvrir.ts) =====
            Remplace l'encart fixe du quiz, à la même place et dans le même style. */}
        {decouverte ? (
          <tr>
            <td style={{ padding: '28px 40px 0' }}>
              <table
                role="presentation"
                width="100%"
                cellPadding={0}
                cellSpacing={0}
                style={{
                  backgroundColor: '#f0f4f8',
                  borderRadius: '10px',
                  overflow: 'hidden' as const,
                }}
              >
                <tbody>
                  <tr>
                    <td style={{ padding: '20px 24px', textAlign: 'center' as const }}>
                      <p
                        style={{
                          margin: '0 0 8px',
                          color: '#64748b',
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase' as const,
                        }}
                      >
                        {decouverte.intitule}
                      </p>
                      <p style={{ margin: '0 0 6px', color: '#1e293b', fontSize: '15px', fontWeight: 600 }}>
                        {decouverte.nom}
                      </p>
                      <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '13px', lineHeight: '1.5' }}>
                        {decouverte.description}
                      </p>
                      <Link
                        href={decouverte.url}
                        style={{
                          display: 'inline-block',
                          padding: '10px 24px',
                          backgroundColor: '#1e3a5f',
                          borderRadius: '8px',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        {t.seeButton}
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        ) : null}

        {/* ===== FEEDBACK ===== */}
        {feedbackYesUrl && feedbackNoUrl && (
          <tr>
            <td style={{ padding: '32px 40px 0' }}>
              <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
                <tbody>
                  <tr>
                    <td
                      style={{
                        borderTop: '1px solid #e2e8f0',
                        paddingTop: '24px',
                        textAlign: 'center' as const,
                      }}
                    >
                      <p style={{ margin: '0 0 14px', color: '#475569', fontSize: '14px', fontWeight: 500 }}>
                        {t.feedbackQuestion}
                      </p>
                      <table
                        role="presentation"
                        cellPadding={0}
                        cellSpacing={0}
                        style={{ margin: '0 auto' }}
                      >
                        <tbody>
                          <tr>
                            <td style={{ paddingRight: '10px' }}>
                              <Link
                                href={feedbackYesUrl}
                                style={{
                                  display: 'inline-block',
                                  padding: '8px 20px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '20px',
                                  color: '#334155',
                                  fontSize: '14px',
                                  textDecoration: 'none',
                                  fontWeight: 500,
                                }}
                              >
                                {t.feedbackYes}
                              </Link>
                            </td>
                            <td>
                              <Link
                                href={feedbackNoUrl}
                                style={{
                                  display: 'inline-block',
                                  padding: '8px 20px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '20px',
                                  color: '#334155',
                                  fontSize: '14px',
                                  textDecoration: 'none',
                                  fontWeight: 500,
                                }}
                              >
                                {t.feedbackNo}
                              </Link>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <p style={{ margin: '14px 0 0', color: '#94a3b8', fontSize: '13px' }}>
                        {t.feedbackMissing}
                      </p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        )}

        {/* ===== FOOTER ===== */}
        <tr>
          <td style={{ padding: '32px 40px 36px' }}>
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td
                    style={{
                      borderTop: '1px solid #e2e8f0',
                      paddingTop: '20px',
                      textAlign: 'center' as const,
                    }}
                  >
                    <p style={{ margin: '0 0 8px' }}>
                      <Link
                        href={unsubscribeUrl}
                        style={{ color: '#64748b', fontSize: '12px', textDecoration: 'underline' }}
                      >
                        {t.managePrefs}
                      </Link>
                      <span style={{ color: '#cbd5e1', padding: '0 8px' }}>|</span>
                      <Link
                        href={unsubscribeUrl}
                        style={{ color: '#64748b', fontSize: '12px', textDecoration: 'underline' }}
                      >
                        {t.unsubscribe}
                      </Link>
                    </p>
                    <p style={{ margin: '0 0 4px', color: '#94a3b8', fontSize: '11px' }}>
                      {t.brand} —{' '}
                      <Link href={siteUrl} style={{ color: '#94a3b8', textDecoration: 'none' }}>
                        governance.brussels
                      </Link>
                    </p>
                    <p style={{ margin: '0 0 4px', color: '#cbd5e1', fontSize: '11px' }}>
                      {t.entity}
                    </p>
                    <p style={{ margin: 0, color: '#cbd5e1', fontSize: '11px' }}>
                      {t.disclaimer}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/**
 * Full digest email — wraps DigestContent in Html/Head/Body.
 * Used directly by sending routes (approve, test-send, etc.).
 */
export default function DigestEmail(props: DigestEmailProps) {
  const t = T[props.locale] || T.fr;
  return (
    <Html lang={props.locale}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="only light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{t.preview}</Preview>
      <Body
        style={{
          margin: '0',
          padding: '0',
          backgroundColor: '#eef1f6',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          WebkitTextSizeAdjust: '100%',
        }}
      >
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ backgroundColor: '#eef1f6' }}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: '32px 16px' }}>
                <DigestContent {...props} />
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * UTM des liens envoyés par mail (demande de Zoltán, 15/12/2026 : « dans les
 * mails Resend, de confirmation et autres, et partout »).
 *
 * Seuls les liens vers un site BGM (governance.brussels et ses sous-domaines :
 * magazine, stuut…) sont marqués : sur un autre site, nos UTM ne nous
 * apprennent rien. Un lien qui porte déjà un `utm_` est laissé tel quel, pour
 * ne pas écraser un marquage plus précis posé en amont.
 *
 * Les jetons d'abonné (`?token=`) restent dans l'URL du mail, mais ne partent
 * jamais vers Umami : `umami-before-send.ts` ne garde que les `utm_*`.
 */
export interface UtmMail {
  /** utm_source : `bgm-email` pour les mails de service, `bgm-digest`, `bgm-coulisses`. */
  source: string;
  campagne: string;
  contenu: string;
}

const DOMAINE_BGM = 'governance.brussels';

function estSiteBgm(hote: string): boolean {
  const h = hote.toLowerCase().replace(/^www\./, '');
  return h === DOMAINE_BGM || h.endsWith(`.${DOMAINE_BGM}`);
}

export function avecUtm(lien: string, utm: UtmMail): string {
  let url: URL;
  try {
    url = new URL(lien);
  } catch {
    return lien;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return lien;
  // En local et en préproduction, siteUrl n'est pas sur le domaine : on
  // marque aussi les liens de localhost pour que les tests et aperçus le montrent.
  if (!estSiteBgm(url.hostname) && url.hostname !== 'localhost') return lien;
  if ([...url.searchParams.keys()].some((k) => k.startsWith('utm_'))) return lien;
  url.searchParams.set('utm_source', utm.source);
  url.searchParams.set('utm_medium', 'email');
  url.searchParams.set('utm_campaign', utm.campagne);
  url.searchParams.set('utm_content', utm.contenu);
  return url.toString();
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Texte joint au lien quand un lecteur partage une fiche commune (partage
 * natif du téléphone). Avant le 07/12/2026, il valait « Bourgmestre (parti) » :
 * hors sujet pour qui reçoit le lien, et d'apparence partisane.
 *
 * Le texte nomme la commune et reprend le titre de la page. Les titres des
 * fiches sont écrits « Nom de la commune : … » dans la langue de la page
 * (« Brussel-Stad: … », « City of Brussels: … ») : le titre suffit alors.
 * Un titre sans ce préfixe reçoit le nom déduit du slug.
 */
export function texteDePartageCommune(card: { title: string; commune: string }): string {
  const titre = card.title.trim();
  // « Nom : suite » ou « Nom: suite » : le préfixe nomme déjà la commune.
  if (/^[^:]+\S\s?:\s+\S/.test(titre)) return titre;
  const nom = card.commune
    .split('-')
    .map((m) => (m ? m[0].toUpperCase() + m.slice(1) : m))
    .join('-');
  return `${nom} : ${titre}`;
}

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Écran de nuit posé AVANT le premier affichage quand le film va s'ouvrir tout
 * seul : sans lui, la page paraît, puis le film la recouvre. L'état vit dans
 * `<html data-film>` ; le style est dans globals.css.
 *
 * - `attendu` : l'écran couvre la page, le film arrive ;
 * - `ouvre` : le film s'ouvre, le minuteur ne peut plus lever l'écran ;
 * - `tard` : le code du film n'est pas venu à temps, la page est rendue. Le film
 *   ne la recouvre plus, la fleur le propose.
 */
import { routing } from '@/i18n/routing';
import { REGLAGE_FILM, estLangueFilm } from './film';

export const CLE_FILM = 'bgm-film-2026';

/** Au-delà, on rend la page : un écran vide ne doit jamais retenir quelqu'un. */
export const ATTENTE_MAX_MS = 2500;

/**
 * Pages où rien ne s'ouvre et où la fleur ne paraît pas : on n'interrompt pas
 * quelqu'un qui paie, s'inscrit, se connecte ou lit ses droits. Chemins de
 * `routing.pathnames`, sans langue.
 */
export const PAGES_CALMES = ['/support', '/login', '/admin', '/review', '/privacy', '/terms', '/legal', '/accessibility', '/subscribe'];

/** Les mêmes pages, telles qu'elles s'écrivent dans l'adresse d'une langue. */
export function adressesCalmes(locale: string): string[] {
  const traduits = routing.pathnames as Record<string, string | Record<string, string>>;
  return PAGES_CALMES.map((p) => {
    const v = traduits[p] ?? p;
    return `/${locale}${typeof v === 'string' ? v : (v[locale] ?? p)}`;
  });
}

/** Script en ligne pour l'en-tête ; vide si le film est éteint. */
export function scriptAvantAffichage(locale: string): string {
  if (!REGLAGE_FILM.actif || !estLangueFilm(locale)) return '';
  const { debut, fin } = REGLAGE_FILM;
  // Onglet en arrière-plan : pas d'écran, le film attendra le retour de la personne.
  return `(function(){try{var d=document.documentElement,c=location.pathname,s=localStorage,k='${CLE_FILM}';if(document.visibilityState==='hidden')return;var j=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Brussels'}).format(new Date());if(j<'${debut}'||j>'${fin}')return;if(${JSON.stringify(adressesCalmes(locale))}.some(function(p){return c===p||c.indexOf(p+'/')===0}))return;if(new URLSearchParams(location.search).get('film')!=='1'&&(JSON.parse(s.getItem(k)||'{}')||{}).vu)return;s.setItem(k+'-essai','1');s.removeItem(k+'-essai');d.dataset.film='attendu';setTimeout(function(){if(d.dataset.film==='attendu')d.dataset.film='tard'},${ATTENTE_MAX_MS})}catch(e){}})()`;
}

export const etatEcran = () => document.documentElement.dataset.film;
/** Le film s'ouvre : l'écran tient jusqu'à lui. Filet de 3 s s'il ne se montait pas. */
export function tenirEcran(): void {
  const racine = document.documentElement;
  if (racine.dataset.film !== 'attendu') return;
  racine.dataset.film = 'ouvre';
  window.setTimeout(leverEcran, 3000);
}
export function leverEcran(): void {
  delete document.documentElement.dataset.film;
}

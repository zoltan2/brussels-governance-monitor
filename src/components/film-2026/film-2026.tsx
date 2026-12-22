// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { HIDDEN_UNTIL_SCROLL, useRevealOnScroll } from '@/components/use-reveal-on-scroll';
import { track } from '@/lib/analytics';
import { PAGES_CALMES, etatEcran, leverEcran, tenirEcran } from '@/lib/film-2026/avant-affichage';
import { estLangueFilm, filmEnCours, type LangueFilm } from '@/lib/film-2026/film';
import { cn } from '@/lib/utils';
import { Fleur } from './fleur';
import { lireMemoire, noter, type MemoireFilm } from './memoire';
import { TEXTES_FILM } from './textes';
import styles from './film-2026.module.css';

// Le cinéma et sa question ne sont chargés qu'à l'ouverture.
const Cinema = dynamic(() => import('./cinema').then((m) => m.Cinema), { ssr: false });

type Phase = 'film' | 'question';

export function estPageCalme(chemin: string): boolean {
  return PAGES_CALMES.some((p) => chemin === p || chemin.startsWith(`${p}/`));
}

/** Délai avant l'ouverture quand la page est déjà visible (sans écran de nuit). */
const DELAI_MS = 1000;

/**
 * Film « 2026 en une minute » : ouverture automatique, une seule fois par
 * visiteur, sur toute page sauf les pages calmes (décision de Zoltán,
 * 21/12/2026), puis une fleur en bas à gauche pour y revenir. Dates et
 * interrupteur : data/film-2026.json. `?film=1` rouvre le film à la demande
 * (lien du post LinkedIn et du digest).
 */
export function Film2026({ auDessusDuChat = false }: { auDessusDuChat?: boolean }) {
  const locale = useLocale();
  return estLangueFilm(locale) ? <Declencheur locale={locale} auDessusDuChat={auDessusDuChat} /> : null;
}

function Declencheur({ locale, auDessusDuChat }: { locale: LangueFilm; auDessusDuChat: boolean }) {
  const chemin = usePathname();
  const router = useRouter();
  const t = TEXTES_FILM[locale];
  const revele = useRevealOnScroll();
  const [memoire, setMemoire] = useState<MemoireFilm | null>(null);
  const [ouvert, setOuvert] = useState<{ phase: Phase; reprise: number } | null>(null);
  const [vientDeFermer, setVientDeFermer] = useState(false);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const calme = estPageCalme(chemin);

  useEffect(() => {
    if (calme || !filmEnCours()) return;
    const m = lireMemoire();
    const url = new URL(window.location.href);
    const demande = url.searchParams.get('film') === '1';
    if (demande) {
      url.searchParams.delete('film');
      window.history.replaceState(window.history.state, '', url);
    }

    let minuteur = 0;
    let parti = false;
    const ecran = etatEcran();
    const essayer = () => {
      const actif = document.activeElement;
      // Onglet en arrière-plan, saisie en cours ou autre fenêtre ouverte : on attend.
      if (
        document.visibilityState === 'hidden' ||
        (actif instanceof HTMLElement && actif.matches('input, textarea, select')) ||
        document.querySelector('[role="dialog"], dialog[open]')
      ) {
        leverEcran();
        minuteur = window.setTimeout(essayer, 2000);
        return;
      }
      // Sans mémoire possible, le film reviendrait à chaque page : on renonce.
      if (!noter({ vu: true }) && !demande) return leverEcran();
      tenirEcran();
      track('film2026-ouvert', { origine: demande ? 'lien' : 'auto', langue: locale });
      setOuvert({ phase: 'film', reprise: 0 });
    };
    // La page a fini par paraître avant le film : on ne la recouvre pas.
    const renoncer = () => {
      leverEcran();
      noter({ vu: true });
      setMemoire(lireMemoire());
    };
    // Écran de nuit posé : on ouvre dès que le cinéma est chargé.
    const ouvrirSousEcran = () =>
      import('./cinema').then(
        () => {
          if (parti) return;
          if (demande || etatEcran() === 'attendu') essayer();
          else renoncer();
        },
        () => leverEcran(),
      );
    // Différé : pas de setState synchrone dans l'effet.
    const premier = window.setTimeout(() => {
      setMemoire(m);
      if (!demande && m.vu) return leverEcran();
      if (ecran === 'attendu') void ouvrirSousEcran();
      else if (ecran === 'tard' && !demande) renoncer();
      else minuteur = window.setTimeout(essayer, demande ? 0 : DELAI_MS);
    }, 0);
    return () => {
      parti = true;
      window.clearTimeout(premier);
      window.clearTimeout(minuteur);
    };
  }, [calme, locale, chemin]);

  if (calme || !memoire) return null;

  const etape = !memoire.fini ? 'reprendre' : memoire.theme ? 'bilan' : 'repondre';
  const libelle = {
    reprendre: memoire.t ? t.fleurReprendre : t.fleurRevoir,
    repondre: t.fleurRepondre,
    bilan: t.bilan,
  }[etape];

  function cliquer() {
    track('fleur2027-clic', { etape });
    if (etape === 'bilan') {
      router.push('/bilan/2026');
      return;
    }
    if (etape === 'reprendre') track('film2026-ouvert', { origine: 'fleur', langue: locale });
    setOuvert({ phase: etape === 'reprendre' ? 'film' : 'question', reprise: memoire?.t ?? 0 });
  }

  function retirer() {
    track('fleur2027-retiree');
    noter({ retiree: true });
    setMemoire({ ...memoire, retiree: true });
  }

  return (
    <>
      {ouvert && (
        <Cinema
          locale={locale}
          phaseInitiale={ouvert.phase}
          reprise={ouvert.reprise}
          page={window.location.pathname}
          surFermeture={() => {
            setOuvert(null);
            setMemoire(lireMemoire());
            setVientDeFermer(true);
            requestAnimationFrame(() => boutonRef.current?.focus({ preventScroll: true }));
          }}
        />
      )}
      {memoire.vu && !memoire.retiree && !ouvert && chemin !== '/bilan/2026' && (
        <div
          data-fleur-2027=""
          className={cn(
            'fixed left-4 z-50 print:hidden',
            auDessusDuChat ? 'bottom-24' : 'bottom-4',
            vientDeFermer && styles.pose,
            revele || vientDeFermer ? '' : HIDDEN_UNTIL_SCROLL,
          )}
        >
          <button ref={boutonRef} type="button" onClick={cliquer} aria-label={libelle} className={styles.bouton}>
            <Fleur theme={memoire.theme} className="h-10 w-10 shrink-0" />
            <span aria-hidden="true" className={styles.etiquette}>{libelle}</span>
          </button>
          <button type="button" onClick={retirer} aria-label={t.fleurRetirer} className={styles.retirer}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
    </>
  );
}

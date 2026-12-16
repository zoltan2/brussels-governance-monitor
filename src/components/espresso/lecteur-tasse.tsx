// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

/**
 * La tasse géante : elle EST le lecteur. Le café et l'anneau suivent le vrai
 * temps de lecture, les paroles s'affichent au rythme de la voix.
 *
 * Aucun son ne se charge avant le clic (`preload="none"`) : l'hébergeur répond
 * 429 aux visites rapprochées. Les paroles sont masquées aux lecteurs d'écran
 * dès que la lecture commence ; la transcription complète est juste à côté.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { track } from '@/lib/analytics';
import { BANDE_ANNONCE, minutes, rangPhrase } from '@/lib/espresso-bande-annonce';
import type { TextesLecteur } from '@/lib/espresso';
import { Tasse } from './tasse';
import s from './espresso.module.css';

type Etat = 'repos' | 'attente' | 'lecture' | 'pause' | 'fini' | 'erreur';

const REQUETE = '(prefers-reduced-motion: reduce)';
function useMouvementReduit(): boolean {
  return useSyncExternalStore(
    (f) => {
      const m = window.matchMedia(REQUETE);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    () => window.matchMedia(REQUETE).matches,
    () => false,
  );
}

/** Une phrase courte s'affiche plus grand : « Région ? » remplit l'écran. */
function taille(texte: string): string {
  return texte.length <= 10 ? s.courte : texte.length <= 42 ? s.moyenne : s.longue;
}

export function LecteurTasse({
  textes: t,
  traductions,
  entete,
  children,
}: {
  textes: TextesLecteur;
  /** Une par phrase, si la page n'est pas en français. */
  traductions?: string[];
  /** Titre, sous-titre et date, rendus par le serveur. */
  entete: React.ReactNode;
  /** Transcription et abonnement, rendus par le serveur. */
  children: React.ReactNode;
}) {
  const { url, duree, phrases } = BANDE_ANNONCE;
  const audio = useRef<HTMLAudioElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const paroles = useRef<HTMLDivElement>(null);
  const debutCompte = useRef(false);
  const [etat, setEtat] = useState<Etat>('repos');
  const [temps, setTemps] = useState(0);
  const [horsEcran, setHorsEcran] = useState(false);
  const reduit = useMouvementReduit();

  // Pendant la lecture, le temps est relu à chaque image : `timeupdate` (4 fois
  // par seconde) ferait avancer le café par à-coups.
  useEffect(() => {
    if (etat !== 'lecture') return;
    let image = requestAnimationFrame(function suivre() {
      if (audio.current) setTemps(audio.current.currentTime);
      image = requestAnimationFrame(suivre);
    });
    return () => cancelAnimationFrame(image);
  }, [etat]);

  useEffect(() => {
    if (!bouton.current) return;
    const o = new IntersectionObserver(([e]) => setHorsEcran(!e.isIntersecting));
    o.observe(bouton.current);
    return () => o.disconnect();
  }, []);

  const enCours = etat === 'lecture' || etat === 'attente';

  function basculer() {
    const a = audio.current;
    if (!a) return;
    if (enCours) {
      a.pause();
      setEtat('pause');
      return;
    }
    if (etat === 'erreur') a.load();
    setEtat('attente');
    // Sur téléphone, les paroles peuvent être sous le bord de l'écran : on les
    // amène juste en vue. `nearest` ne bouge rien si elles y sont déjà.
    if (etat === 'repos') paroles.current?.scrollIntoView({ block: 'nearest', behavior: reduit ? 'auto' : 'smooth' });
    // Un refus du navigateur ou un clic sur pause pendant le chargement rejette
    // la promesse : seule une vraie erreur du fichier (onError) est annoncée.
    a.play().catch(() => setEtat((e) => (e === 'attente' ? 'pause' : e)));
  }

  function reculer() {
    const a = audio.current;
    if (!a) return;
    a.currentTime = Math.max(0, a.currentTime - 10);
    setTemps(a.currentTime);
    if (etat === 'fini') setEtat('pause');
  }

  const commence = etat !== 'repos' && etat !== 'erreur';
  const rang = rangPhrase(phrases, temps);
  // Mouvement réduit : le café monte d'un cran par seconde, sans glisser.
  const f = etat === 'fini' ? 1 : (reduit ? Math.floor(temps) : temps) / duree;
  const reste = t.reste.replace('{t}', minutes(etat === 'fini' ? 0 : duree - temps));
  const action = {
    repos: t.ecouter, erreur: t.ecouter, attente: t.attente, lecture: t.pause, pause: t.reprendre, fini: t.reecouter,
  }[etat];
  const Icone = enCours ? Pause : Play;
  const question = !commence || (rang === 0 && temps < phrases[0].a);
  const texte = question ? t.question : phrases[rang].texte;

  return (
    <div className={s.lecteur}>
      <audio
        ref={audio}
        src={url}
        preload="none"
        onPlaying={() => {
          setEtat('lecture');
          if (!debutCompte.current) track('espresso-ecoute-debut', { episode: 'bande-annonce' });
          debutCompte.current = true;
        }}
        onWaiting={() => setEtat('attente')}
        onPause={(e) => {
          if (!e.currentTarget.ended) setEtat((x) => (x === 'erreur' ? x : 'pause'));
        }}
        onEnded={() => {
          setEtat('fini');
          track('espresso-ecoute-fin', { episode: 'bande-annonce' });
          debutCompte.current = false;
        }}
        onError={() => setEtat('erreur')}
      />

      <div className={s.entete}>{entete}</div>

      <div className={s.colonneTasse}>
        <button ref={bouton} type="button" onClick={basculer} aria-describedby="espresso-temps" className={s.tasse}>
          <span className={s.dessin}>
            <Tasse f={f} />
            <Icone className={`${s.icone} ${enCours ? s.iconeDiscrete : ''}`} aria-hidden="true" fill="currentColor" strokeWidth={1} />
          </span>
          <span className={s.action}>{action}</span>
        </button>
        <div className={s.commandes}>
          {commence && (
            <button type="button" onClick={reculer} aria-label={t.reculer} className={s.reculer}>
              <RotateCcw size={20} aria-hidden="true" />
              <span aria-hidden="true">10</span>
            </button>
          )}
          <span id="espresso-temps" className={s.temps}>
            {commence ? reste : t.duree.replace('{s}', String(Math.round(duree)))}
            {!commence && t.langue && ` · ${t.langue}`}
          </span>
        </div>
        <p role="status" className={s.erreur}>{etat === 'erreur' ? t.erreur : ''}</p>
      </div>

      <div className={s.colonneTexte}>
        <div ref={paroles} className={`${s.paroles} ${traductions ? s.bilingue : ''}`} aria-hidden={commence || undefined}>
          <p key={texte + rang} lang={question ? undefined : 'fr'} className={`${s.phrase} ${taille(texte)}`}>
            {texte}
          </p>
          {!question && traductions && phrases[rang].texte !== traductions[rang] && (
            <p className={s.traduction}>{traductions[rang]}</p>
          )}
        </div>
        {children}
      </div>

      {enCours && horsEcran && (
        <div className={s.mini}>
          <button type="button" onClick={basculer} aria-label={t.pause} className={s.miniBouton}>
            <Tasse f={f} className={s.miniTasse} />
            <Pause size={14} className={s.miniIcone} aria-hidden="true" fill="currentColor" strokeWidth={1} />
          </button>
          <span className={s.miniTitre}>Bruxelles Espresso</span>
          <span className={s.temps}>{reste}</span>
        </div>
      )}
    </div>
  );
}

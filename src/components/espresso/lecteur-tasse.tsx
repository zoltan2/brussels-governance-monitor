// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

/**
 * Les trois visages du lecteur : la tasse géante, les petites tasses du
 * comptoir et le petit lecteur du bas. Le son lui-même vit dans
 * src/lib/espresso-ecoute.ts.
 *
 * Les paroles sont masquées aux lecteurs d'écran dès que la lecture commence ;
 * la transcription complète est juste à côté.
 */
import { useEffect, useRef, type RefObject } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { BANDE_ANNONCE, minutes, rangPhrase, type Piste } from '@/lib/espresso-bande-annonce';
import {
  arreter, basculer, reculer, remplissage, signalerVisible, useCourant, useInstant, useMouvementReduit,
  type Etat,
} from '@/lib/espresso-ecoute';
import type { TextesLecteur } from '@/lib/espresso-textes';
import { Tasse } from './tasse';
import s from './espresso.module.css';

const actif = (e: Etat) => e === 'lecture' || e === 'attente';

/** Ce que fait le bouton maintenant, en toutes lettres. */
function libelle(etat: Etat, t: TextesLecteur, ecouter: string): string {
  return { repos: ecouter, erreur: ecouter, attente: t.attente, lecture: t.pause, pause: t.reprendre, fini: t.reecouter }[etat];
}

/** Tant que cette piste est la piste en cours, dit si son bouton est à l'écran. */
function useVisible(bouton: RefObject<HTMLButtonElement | null>, id: string) {
  const estCourante = useCourant()?.piste.id === id;
  useEffect(() => {
    if (!bouton.current || !estCourante) return;
    const o = new IntersectionObserver(([e]) => signalerVisible(id, e.isIntersecting));
    o.observe(bouton.current);
    return () => o.disconnect();
  }, [bouton, id, estCourante]);
}

/** Une phrase courte s'affiche plus grand : « Région ? » remplit l'écran. */
function taille(texte: string): string {
  return texte.length <= 10 ? s.courte : texte.length <= 42 ? s.moyenne : s.longue;
}

export function LecteurTasse({
  piste,
  ecouter,
  textes: t,
  paroles,
  entete,
  children,
}: {
  piste: Piste;
  /** Libellé du bouton avant l'écoute. */
  ecouter: string;
  textes: TextesLecteur;
  /**
   * Bande-annonce : paroles synchronisées, avec une traduction par phrase hors du
   * français. Épisode : son titre et sa description, car le flux n'a pas de temps.
   * Titre `null` : il est déjà dans l'en-tête (page de l'épisode).
   */
  paroles: { traductions?: string[] } | { titre: string | null; description: string | null };
  /** Titre, sous-titre et date, rendus par le serveur. */
  entete: React.ReactNode;
  /** Transcription et abonnement, rendus par le serveur. */
  children: React.ReactNode;
}) {
  const bouton = useRef<HTMLButtonElement>(null);
  const texte = useRef<HTMLDivElement>(null);
  const reduit = useMouvementReduit();
  const instant = useInstant(piste);
  const { etat, temps, duree } = instant;
  useVisible(bouton, piste.id);
  useEffect(() => arreter, []);

  const commence = etat !== 'repos' && etat !== 'erreur';
  const Icone = actif(etat) ? Pause : Play;

  function clic() {
    basculer(piste);
    // Sur téléphone, les paroles peuvent être sous le bord de l'écran : on les
    // amène juste en vue. `nearest` ne bouge rien si elles y sont déjà.
    if (!commence) texte.current?.scrollIntoView({ block: 'nearest', behavior: reduit ? 'auto' : 'smooth' });
  }

  return (
    <div className={s.lecteur}>
      <div className={s.entete}>{entete}</div>

      <div className={s.colonneTasse}>
        <button ref={bouton} type="button" onClick={clic} aria-describedby="espresso-temps" className={s.tasse}>
          <span className={s.dessin}>
            <Tasse f={remplissage(instant, reduit)} />
            <Icone className={`${s.icone} ${actif(etat) ? s.iconeDiscrete : ''}`} aria-hidden="true" fill="currentColor" strokeWidth={1} />
          </span>
          <span className={s.action}>{libelle(etat, t, ecouter)}</span>
        </button>
        <div className={s.commandes}>
          {commence && (
            <button type="button" onClick={() => reculer()} aria-label={t.reculer} className={s.reculer}>
              <RotateCcw size={20} aria-hidden="true" />
              <span aria-hidden="true">10</span>
            </button>
          )}
          <span id="espresso-temps" className={s.temps}>
            {commence ? t.reste.replace('{t}', minutes(duree - temps)) : t.duree.replace('{s}', String(Math.round(piste.duree)))}
            {!commence && t.langue && ` · ${t.langue}`}
          </span>
        </div>
        <p role="status" className={s.erreur}>{etat === 'erreur' ? t.erreur : ''}</p>
      </div>

      <div className={s.colonneTexte}>
        {'titre' in paroles ? (
          <div ref={texte} className={`${s.paroles} ${paroles.titre ? '' : s.sansTitre}`}>
            {paroles.titre && <h2 className={`${s.phrase} ${s.longue}`}>{paroles.titre}</h2>}
            {paroles.description && <p className={s.traduction}>{paroles.description}</p>}
          </div>
        ) : (
          <div ref={texte} className={`${s.paroles} ${paroles.traductions ? s.bilingue : ''}`} aria-hidden={commence || undefined}>
            <Paroles question={t.question} commence={commence} temps={temps} traductions={paroles.traductions} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function Paroles({ question, commence, temps, traductions }: { question: string; commence: boolean; temps: number; traductions?: string[] }) {
  const { phrases } = BANDE_ANNONCE;
  const rang = rangPhrase(phrases, temps);
  const avant = !commence || temps < phrases[0].a;
  const texte = avant ? question : phrases[rang].texte;
  return (
    <>
      <p key={texte + rang} lang={avant ? undefined : 'fr'} className={`${s.phrase} ${taille(texte)}`}>
        {texte}
      </p>
      {!avant && traductions && phrases[rang].texte !== traductions[rang] && <p className={s.traduction}>{traductions[rang]}</p>}
    </>
  );
}

/** Une tasse du comptoir : le bouton, puis l'état en toutes lettres. */
export function PetiteTasse({ piste, textes: t }: { piste: Piste; textes: TextesLecteur }) {
  const bouton = useRef<HTMLButtonElement>(null);
  const reduit = useMouvementReduit();
  const instant = useInstant(piste);
  const { etat, temps, duree } = instant;
  useVisible(bouton, piste.id);
  const Icone = actif(etat) ? Pause : Play;
  const statut = actif(etat)
    ? t.reste.replace('{t}', minutes(duree - temps))
    : { repos: t.aEcouter, pause: t.enCours, fini: t.ecoute, erreur: t.erreur }[etat as 'repos' | 'pause' | 'fini' | 'erreur'];
  return (
    <>
      <button
        ref={bouton}
        type="button"
        onClick={() => basculer(piste)}
        aria-label={`${libelle(etat, t, t.ecouterCourt)} : ${piste.titre}`}
        className={s.petiteTasse}
      >
        <Tasse f={remplissage(instant, reduit)} />
        <Icone className={s.icone} aria-hidden="true" fill="currentColor" strokeWidth={1} />
      </button>
      <span role={etat === 'erreur' ? 'status' : undefined} className={s.statut}>{statut}</span>
    </>
  );
}

/** Reste en bas de l'écran quand la tasse qui joue n'est plus visible. */
export function MiniLecteur({ textes: t }: { textes: TextesLecteur }) {
  const c = useCourant();
  const reduit = useMouvementReduit();
  if (!c || c.visible || !(actif(c.instant.etat) || c.instant.etat === 'pause')) return null;
  const { instant, piste } = c;
  const Icone = actif(instant.etat) ? Pause : Play;
  return (
    <div className={s.mini} data-hide-print="">
      <button type="button" onClick={() => basculer(piste)} aria-label={`${libelle(instant.etat, t, t.ecouterCourt)} : ${piste.titre}`} className={s.miniBouton}>
        <Tasse f={remplissage(instant, reduit)} className={s.miniTasse} />
        <Icone size={14} className={s.miniIcone} aria-hidden="true" fill="currentColor" strokeWidth={1} />
      </button>
      <span className={s.miniTitre}>{piste.titre}</span>
      <span className={s.temps}>{t.reste.replace('{t}', minutes(instant.duree - instant.temps))}</span>
    </div>
  );
}

/** Une adresse directe (`#slug`) ouvre les volets de l'épisode visé, et ceux qui le contiennent. */
export function OuvreAncre() {
  useEffect(() => {
    const ouvrir = () => {
      let id = '';
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const cible = id ? document.getElementById(id) : null;
      if (!cible?.hasAttribute('data-episode')) return;
      const volet = cible.querySelector('details');
      if (volet) volet.open = true;
      for (let p = cible.closest('details'); p; p = p.parentElement?.closest('details') ?? null) p.open = true;
      cible.scrollIntoView();
    };
    ouvrir();
    window.addEventListener('hashchange', ouvrir);
    return () => window.removeEventListener('hashchange', ouvrir);
  }, []);
  return null;
}

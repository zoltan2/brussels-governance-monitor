// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { MESSAGE_MAX, cheminAffiche, cheminVideo, type LangueFilm, type ThemeFleur } from '@/lib/film-2026/film';
import { leverEcran } from '@/lib/film-2026/avant-affichage';
import { cn } from '@/lib/utils';
import { PETALES } from './fleur';
import { lireMemoire, noter } from './memoire';
import { TEXTES_FILM } from './textes';
import styles from './film-2026.module.css';

type Phase = 'film' | 'question' | 'merci';

const DON_UNIQUE = 'https://donate.stripe.com/3cI6oG72qdqma76dWe3wQ01';
const DONS_MENSUELS = [500, 1000, 2500];

const mediaVrai = (q: string) => window.matchMedia?.(q).matches ?? false;

/** Mouvement réduit ou économie de données : le film attend un geste. */
function lectureSurDemande(): boolean {
  const reseau = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return mediaVrai('(prefers-reduced-motion: reduce)') || reseau?.saveData === true;
}

/**
 * La fenêtre du film. `<dialog>` natif en mode modal : focus retenu, page
 * inerte derrière, touche Échap, et au-dessus de tout sans z-index.
 */
export function Cinema({
  locale,
  phaseInitiale,
  reprise,
  page,
  surFermeture,
}: {
  locale: LangueFilm;
  phaseInitiale: 'film' | 'question';
  reprise: number;
  page: string;
  surFermeture: () => void;
}) {
  const t = TEXTES_FILM[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const paliers = useRef(new Set<number>());
  const ferme = useRef(false);
  const [phase, setPhase] = useState<Phase>(phaseInitiale);
  const [surDemande] = useState(lectureSurDemande);
  const [dejaRepondu] = useState(() => Boolean(lireMemoire().theme));
  const [enLecture, setEnLecture] = useState(false);
  const [muet, setMuet] = useState(true);
  const [progres, setProgres] = useState(0);
  const [texteVisible, setTexteVisible] = useState(false);
  const [replie, setReplie] = useState(false);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    const racine = document.documentElement;
    const avant = racine.style.overflow;
    racine.style.overflow = 'hidden';
    // L'écran de nuit reste le temps de l'éclosion (700 ms), sinon la page se voit autour du cercle.
    const ecran = window.setTimeout(leverEcran, 800);
    return () => {
      window.clearTimeout(ecran);
      leverEcran();
      racine.style.overflow = avant;
    };
  }, []);

  // Départ du film. Un refus du navigateur laisse l'affiche et le bouton Lire.
  useEffect(() => {
    const v = videoRef.current;
    if (phase !== 'film' || !v) return;
    if (reprise > 0) v.currentTime = reprise;
    if (!surDemande) void Promise.resolve(v.play()).catch(() => {});
  }, [phase, reprise, surDemande]);

  // À chaque nouvelle étape, le lecteur d'écran repart du titre.
  useEffect(() => {
    if (phase === 'film') return;
    titreRef.current?.focus();
    if (dialogRef.current) dialogRef.current.scrollTop = 0;
  }, [phase]);

  function fermer() {
    if (ferme.current) return;
    ferme.current = true;
    leverEcran();
    const s = videoRef.current?.currentTime ?? 0;
    if (phase === 'film') noter({ t: s });
    track('film2026-ferme', { etape: phase, seconde: Math.round(s) });
    videoRef.current?.pause();
    if (mediaVrai('(prefers-reduced-motion: reduce)')) return surFermeture();
    setReplie(true);
    window.setTimeout(surFermeture, 420);
  }

  function basculer() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void Promise.resolve(v.play()).catch(() => {});
    else v.pause();
  }

  function basculerSon() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuet(v.muted);
    if (!v.muted) track('film2026-son');
    if (v.paused) void Promise.resolve(v.play()).catch(() => {});
  }

  function avancer() {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const part = v.currentTime / v.duration;
    setProgres(part);
    for (const p of [25, 50, 75]) {
      if (part * 100 >= p && !paliers.current.has(p)) {
        paliers.current.add(p);
        track('film2026-progression', { palier: p });
      }
    }
  }

  function terminer() {
    track('film2026-fin', { langue: locale });
    noter({ fini: true, t: 0 });
    setPhase(lireMemoire().theme ? 'merci' : 'question');
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={t.titre}
      className={cn(styles.cinema, replie && styles.replie)}
      onCancel={(e) => {
        e.preventDefault();
        fermer();
      }}
      // Chromium ferme sans `cancel` à un second Échap : même sortie.
      onClose={fermer}
    >
      <div className={styles.eclosion} aria-hidden="true">
        {PETALES.map((p, i) => (
          <span key={p.theme} style={{ backgroundColor: p.couleur, rotate: `${i * 60}deg` }} />
        ))}
      </div>

      <button type="button" onClick={fermer} className={styles.fermer}>
        {t.fermer} <span aria-hidden="true">×</span>
      </button>

      {phase === 'film' && (
        <div className={styles.salle}>
          <h2 className="sr-only">{t.titre}</h2>
          <div className={styles.ecran}>
            <video
              ref={videoRef}
              src={cheminVideo(locale)}
              poster={cheminAffiche(locale)}
              muted
              playsInline
              preload={surDemande ? 'none' : 'auto'}
              aria-label={t.titre}
              onClick={basculer}
              onPlay={() => setEnLecture(true)}
              onPause={() => setEnLecture(false)}
              onTimeUpdate={avancer}
              onEnded={terminer}
            />
            {!enLecture && (
              <button type="button" onClick={basculer} className={styles.grandLire}>
                <span aria-hidden="true">▶</span> {t.lire}
              </button>
            )}
            {texteVisible && (
              <ol className={styles.texte} tabIndex={0} aria-label={t.lireTexte}>
                {t.transcription.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>
            )}
          </div>
          <div className={styles.barre} aria-hidden="true">
            <span style={{ width: `${progres * 100}%` }} />
          </div>
          <div className={styles.commandes}>
            <button type="button" onClick={basculerSon} className={cn(styles.pilule, muet && styles.pleine)}>
              {muet ? t.activerSon : t.couperSon}
            </button>
            {enLecture && (
              <button type="button" onClick={basculer} className={styles.pilule}>{t.pause}</button>
            )}
            <button type="button" aria-expanded={texteVisible} onClick={() => setTexteVisible((x) => !x)} className={styles.pilule}>
              {texteVisible ? t.masquerTexte : t.lireTexte}
            </button>
            <button
              type="button"
              className={styles.pilule}
              onClick={() => {
                track('film2026-passe', { seconde: Math.round(videoRef.current?.currentTime ?? 0) });
                noter({ fini: true, t: 0 });
                setPhase(lireMemoire().theme ? 'merci' : 'question');
              }}
            >
              {dejaRepondu ? t.continuer : t.passer}
            </button>
          </div>
        </div>
      )}

      {phase === 'question' && (
        <Question locale={locale} page={page} titreRef={titreRef} surSuite={() => setPhase('merci')} />
      )}
      {phase === 'merci' && <Merci locale={locale} titreRef={titreRef} surDepart={fermer} />}
    </dialog>
  );
}

type RefTitre = React.RefObject<HTMLHeadingElement | null>;

function Question({
  locale,
  page,
  titreRef,
  surSuite,
}: {
  locale: LangueFilm;
  page: string;
  titreRef: RefTitre;
  surSuite: () => void;
}) {
  const t = TEXTES_FILM[locale];
  const uid = useId();
  const [theme, setTheme] = useState<ThemeFleur | null>(null);
  const [etat, setEtat] = useState<'libre' | 'envoi' | 'erreur'>('libre');
  // Les envois se suivent : le second a besoin de l'identifiant rendu au premier.
  const file = useRef<Promise<boolean>>(Promise.resolve(true));
  const idReponse = useRef<string | undefined>(undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const repondu = theme !== null;

  // Premier pétale choisi : le formulaire apparaît dessous, on l'amène à l'écran.
  useEffect(() => {
    if (!repondu) return;
    formRef.current?.scrollIntoView?.({
      block: 'nearest',
      behavior: mediaVrai('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth',
    });
  }, [repondu]);

  function envoyer(corps: Record<string, unknown>): Promise<boolean> {
    file.current = file.current.then(async () => {
      try {
        const res = await fetch('/api/film-2026', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...corps, id: idReponse.current, langue: locale, page }),
        });
        if (!res.ok) return false;
        idReponse.current = ((await res.json()) as { id: string }).id;
        noter({ id: idReponse.current });
        return true;
      } catch {
        return false;
      }
    });
    return file.current;
  }

  function choisir(choix: ThemeFleur) {
    if (choix === theme) return;
    setTheme(choix);
    noter({ theme: choix });
    track('fleur2027-petale', { theme: choix, langue: locale });
    void envoyer({ theme: choix });
  }

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const message = String(f.get('message') ?? '').trim();
    setEtat('envoi');
    if (!message) {
      // Le sujet est parti au clic : on attend sa réponse, et on réessaie s'il s'est perdu.
      await file.current;
      if (!idReponse.current && !(await envoyer({ theme }))) return setEtat('erreur');
      return surSuite();
    }
    const ok = await envoyer({
      theme,
      message,
      email: String(f.get('email') ?? '').trim(),
      citable: f.get('citable') === 'on',
      site: String(f.get('site') ?? ''),
    });
    if (!ok) return setEtat('erreur');
    // Jamais le texte ni l'adresse : seulement qu'un mot est parti.
    track('fleur2027-message', { theme: theme ?? 'autre', langue: locale });
    noter({ mot: true });
    surSuite();
  }

  return (
    <div className={styles.scene}>
      <h2 ref={titreRef} tabIndex={-1} className={styles.grandTitre}>{t.question}</h2>
      <fieldset className={styles.corolle}>
        <legend>{t.consigne}</legend>
        <div className={cn(styles.rosace, theme && styles.repondu)}>
          {PETALES.map((p, i) => (
            <label
              key={p.theme}
              className={styles.choix}
              style={{ '--angle': `${i * 60 - 90}deg`, backgroundColor: p.couleur, color: p.encre } as React.CSSProperties}
            >
              <input type="radio" name={`${uid}-theme`} checked={theme === p.theme} onChange={() => choisir(p.theme)} />
              <span>{t.themes[p.theme]}</span>
            </label>
          ))}
          <label className={cn(styles.choix, styles.coeur)}>
            <input type="radio" name={`${uid}-theme`} checked={theme === 'autre'} onChange={() => choisir('autre')} />
            <span>{t.themes.autre}</span>
          </label>
        </div>
      </fieldset>

      {theme && (
        <form ref={formRef} onSubmit={soumettre} className={styles.mot}>
          <label htmlFor={`${uid}-mot`} className={styles.motTitre}>{t.motTitre}</label>
          <p id={`${uid}-aide`}>{t.motAide}</p>
          <textarea id={`${uid}-mot`} name="message" rows={3} maxLength={MESSAGE_MAX} aria-describedby={`${uid}-aide`} />
          <label htmlFor={`${uid}-email`}>{t.email}</label>
          <input id={`${uid}-email`} name="email" type="email" autoComplete="email" maxLength={200} aria-describedby={`${uid}-email-aide`} />
          <p id={`${uid}-email-aide`}>{t.emailAide}</p>
          <label className={styles.case}>
            <input type="checkbox" name="citable" /> <span>{t.citer}</span>
          </label>
          {/* Champ piège pour les robots, hors de portée du clavier et des lecteurs d'écran. */}
          <div hidden>
            <input name="site" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <p>
            {t.confidentialite}{' '}
            <Link href={{ pathname: '/privacy', hash: 'film-2026' }} target="_blank">
              {t.confidentialiteLien} <span className="sr-only">{t.nouvelOnglet}</span>
            </Link>
          </p>
          <p role="alert" className={styles.erreur}>{etat === 'erreur' ? t.erreur : ''}</p>
          <div className={styles.commandes}>
            <button type="submit" disabled={etat === 'envoi'} className={cn(styles.pilule, styles.pleine)}>
              {etat === 'envoi' ? t.envoi : t.envoyer}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Merci({ locale, titreRef, surDepart }: { locale: LangueFilm; titreRef: RefTitre; surDepart: () => void }) {
  const t = TEXTES_FILM[locale];
  const [enCours, setEnCours] = useState<number | null>(null);
  const [erreur, setErreur] = useState(false);
  const [copie, setCopie] = useState(false);

  async function donMensuel(cents: number) {
    track('soutien-clic', { position: 'film2026', type: `mensuel-${cents / 100}` });
    setErreur(false);
    setEnCours(cents);
    try {
      const res = await fetch('/api/donate/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cents, locale, source: 'film2026' }),
      });
      const data = (await res.json()) as { url?: string };
      if (!res.ok || !data.url) throw new Error('checkout');
      window.location.assign(data.url);
    } catch {
      setErreur(true);
      setEnCours(null);
    }
  }

  async function partager() {
    track('film2026-suite', { choix: 'partage' });
    const url = `${window.location.origin}/${locale}?film=1`;
    try {
      if (navigator.share) await navigator.share({ title: t.titre, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopie(true);
      }
    } catch {
      // Partage annulé par la personne, ou presse-papiers refusé.
    }
  }

  const suite = (choix: string) => () => {
    track('film2026-suite', { choix });
    surDepart();
  };

  return (
    <div className={styles.scene}>
      <h2 ref={titreRef} tabIndex={-1} className={styles.grandTitre}>{t.merci}</h2>
      <p className={styles.soutien}>{t.soutien}</p>
      <div className={styles.commandes}>
        <a
          href={`${DON_UNIQUE}?locale=${locale}&client_reference_id=film2026`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('soutien-clic', { position: 'film2026', type: 'unique' })}
          className={cn(styles.pilule, styles.pleine)}
        >
          {t.donUnique} <span className="sr-only">{t.nouvelOnglet}</span>
        </a>
      </div>
      <div className={styles.commandes} role="group" aria-label={t.donMensuel}>
        <span aria-hidden="true">{t.donMensuel}</span>
        {DONS_MENSUELS.map((c) => (
          <button key={c} type="button" disabled={enCours !== null} onClick={() => donMensuel(c)} className={styles.pilule}>
            {enCours === c ? '…' : t.parMois.replace('{n}', String(c / 100))}
          </button>
        ))}
      </div>
      <p role="alert" className={styles.erreur}>{erreur ? t.erreur : ''}</p>
      <hr />
      <div className={styles.commandes}>
        <Link href="/bilan/2026" onClick={suite('bilan')} className={cn(styles.pilule, styles.claire)}>{t.bilan}</Link>
        <Link href="/dossiers" onClick={suite('dossiers')} className={styles.pilule}>{t.dossiers}</Link>
        <Link href="/subscribe" onClick={suite('digest')} className={styles.pilule}>{t.digest}</Link>
        <button type="button" onClick={partager} className={styles.pilule}>{t.partager}</button>
      </div>
      <p role="status" className={styles.copie}>{copie ? t.copie : ''}</p>
    </div>
  );
}

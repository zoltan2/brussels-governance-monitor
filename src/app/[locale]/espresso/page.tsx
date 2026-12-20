// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Bruxelles Espresso : /fr/espresso, /nl/espresso, /en/espresso, /de/espresso.
 * Données, activation et état de la page : src/lib/espresso.ts.
 * Textes : src/lib/espresso-textes.ts. Lecture : src/lib/espresso-ecoute.ts.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { Breadcrumb } from '@/components/breadcrumb';
import { Abonnement } from '@/components/espresso/abonnement';
import { FicheEpisode, LienEpisode, VoletEpisode } from '@/components/espresso/episode';
import { LecteurTasse, MiniLecteur, OuvreAncre, PetiteTasse } from '@/components/espresso/lecteur-tasse';
import { Tasse } from '@/components/espresso/tasse';
import s from '@/components/espresso/espresso.module.css';
import { TrackedAnchor } from '@/components/tracked-link';
import { BANDE_ANNONCE, ID_BANDE_ANNONCE, type Piste, TRADUCTIONS_BANDE_ANNONCE } from '@/lib/espresso-bande-annonce';
import { aSaPage, chargerEpisodes, chargerIndex, CONTACT, dateLongue, dresser, espressoActif, FLUX_RSS, jourABruxelles, lancementAVenir } from '@/lib/espresso';
import { donneesStructurees } from '@/lib/espresso-jsonld';
import { TEXTES } from '@/lib/espresso-textes';
import { buildMetadata } from '@/lib/metadata';

type Params = { params: Promise<{ locale: string }> };

/** Au-delà, les épisodes plus anciens se rangent dans un volet. */
const AU_COMPTOIR = 7;
/** Pleine, à moitié, presque vide : les trois gorgées d'un épisode. */
const NIVEAUX = [1, 0.5, 0.1];

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) return {};
  const t = TEXTES[locale as Locale];
  const base = buildMetadata({
    locale, title: t.titreSeo, description: t.description, path: '/espresso', absoluteTitle: true, ogParams: 'type=espresso',
  });
  return {
    ...base,
    alternates: { ...base.alternates, types: { 'application/rss+xml': [{ url: FLUX_RSS, title: t.titre }] } },
  };
}

export default async function PageEspresso({ params }: Params) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  // Activation lue à chaque requête, pas figée au moment du build.
  await connection();
  if (!espressoActif()) notFound();

  const langue = locale as Locale;
  const t = TEXTES[langue];
  const tb = await getTranslations({ locale, namespace: 'breadcrumb' });
  const [episodes, index] = await Promise.all([chargerEpisodes(langue), chargerIndex(langue)]);
  const avecPage = (index ?? []).filter(aSaPage);
  const pages = new Set(avecPage.map((e) => e.slug));
  // Le studio n'envoie les textes que des 60 derniers ; les autres gardent leur page.
  const archives = episodes ? avecPage.filter((a) => !episodes.some((e) => e.slug === a.slug)) : [];
  const { etat, vedette, comptoir } = dresser(episodes);
  const maintenant = new Date();

  const traductions = langue === 'fr' ? undefined : TRADUCTIONS_BANDE_ANNONCE[langue];
  const bande: Piste = { id: ID_BANDE_ANNONCE, url: BANDE_ANNONCE.url, duree: BANDE_ANNONCE.duree, titre: t.bandeAnnonce };
  const piste: Piste = vedette?.audioUrl
    ? { id: vedette.id, url: vedette.audioUrl, duree: vedette.seconds, titre: vedette.title }
    : bande;
  const ecouter = !vedette
    ? t.ecouterBande
    : vedette.day === jourABruxelles(maintenant) ? t.ecouterJour : t.ecouterDernier;
  const langueVoix = vedette && vedette.audioLang === langue ? '' : vedette ? (t.langueAudio[vedette.audioLang] ?? '') : t.lecteur.langue;
  const annonce = { avant: lancementAVenir(maintenant) ? t.lancement : t.bientot, panne: t.panne, service: null }[etat];

  const transcriptionBande = (
    <details className={s.volet}>
      <summary>{t.transcription}</summary>
      <p lang="fr">{BANDE_ANNONCE.phrases.map((p) => p.texte).join(' ')}</p>
      {traductions && <p>{traductions.join(' ')}</p>}
    </details>
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(donneesStructurees(langue, t, episodes ?? [])).replace(/</g, '\\u003c') }}
      />
      <section
        className={s.scene}
        aria-labelledby="espresso-titre"
        {...(vedette ? { id: vedette.slug, 'data-episode': '' } : {})}
      >
        <div className={s.cadre}>
          <Breadcrumb items={[{ label: tb('home'), href: '/' }, { label: t.titre }]} />
          <LecteurTasse
            piste={piste}
            ecouter={ecouter}
            textes={{ ...t.lecteur, langue: langueVoix }}
            paroles={vedette ? { titre: vedette.title, description: vedette.description } : { traductions }}
            entete={
              <>
                <h1 id="espresso-titre" className={s.titre}>
                  {t.titre}
                </h1>
                <p className={s.chapeau}>{t.chapeau}</p>
                {t.avisLangue && vedette?.audioLang !== langue && <p className={s.avis}>{t.avisLangue}</p>}
                {annonce && <p className={s.date}>{annonce}</p>}
                {vedette && (
                  <p className={s.date}>
                    <time dateTime={vedette.day}>{dateLongue(vedette.day, langue)}</time>
                  </p>
                )}
              </>
            }
          >
            <noscript>
              <audio controls preload="none" src={piste.url} aria-label={ecouter} className="w-full" />
            </noscript>
            <Abonnement langue={langue} />
            {vedette ? <VoletEpisode episode={vedette} langue={langue} page={pages.has(vedette.slug)} /> : transcriptionBande}
          </LecteurTasse>
        </div>
      </section>

      <section className={s.clair} aria-labelledby="gorgees">
        <div className={s.cadreSection}>
          <h2 id="gorgees" className={s.titreSection}>{t.gorgeesTitre}</h2>
          <ol className={s.gorgees}>
            {t.gorgees.map((g, i) => (
              <li key={g.titre} className={s.gorgee}>
                <Tasse f={NIVEAUX[i]} fond className={s.gorgeeTasse} />
                <div>
                  <h3 className={s.gorgeeTitre}>{g.titre}</h3>
                  <p className={s.gorgeeTexte}>{g.texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {etat === 'service' && (
        <section className={s.scene} aria-labelledby="comptoir">
          <div className={s.cadreSection}>
            <h2 id="comptoir" className={s.titreSection}>{t.comptoirTitre}</h2>
            <p className={s.intro}>{t.comptoirIntro}</p>
            <ul className={s.comptoir}>
              {comptoir.slice(0, AU_COMPTOIR).map((e) => (
                <FicheEpisode key={e.id} episode={e} langue={langue} date={dateLongue(e.day, langue)} page={pages.has(e.slug)} />
              ))}
              {vedette && (
                <li className={s.fiche}>
                  <div className={s.poste}>
                    <PetiteTasse piste={bande} textes={t.lecteur} />
                  </div>
                  <h3 className={s.ficheTitre}>{t.bandeAnnonce}</h3>
                  <noscript>
                    <audio controls preload="none" src={bande.url} aria-label={t.ecouterBande} className="w-full" />
                  </noscript>
                  {transcriptionBande}
                </li>
              )}
            </ul>
            {(comptoir.length > AU_COMPTOIR || archives.length > 0) && (
              <details className={s.volet}>
                <summary>{t.plusAnciens}</summary>
                <ul className={s.comptoir}>
                  {comptoir.slice(AU_COMPTOIR).map((e) => (
                    <FicheEpisode key={e.id} episode={e} langue={langue} date={dateLongue(e.day, langue)} page={pages.has(e.slug)} />
                  ))}
                </ul>
                {archives.length > 0 && (
                  <ul className={s.archives}>
                    {archives.map((e) => (
                      <li key={e.slug}>
                        <time dateTime={e.day}>{dateLongue(e.day, langue)}</time>
                        <LienEpisode slug={e.slug} langue={langue}>{e.title}</LienEpisode>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            )}
          </div>
        </section>
      )}

      <section className={s.page}>
        <div className={`${s.cadreSection} ${s.coulisses}`}>
          <div>
            <h2 className={s.titreSection}>{t.quiTitre}</h2>
            <p className={s.qui}>{t.qui}</p>
          </div>
          <div>
            <h2 className={s.titreSection}>{t.recetteTitre}</h2>
            <ol className={s.recette}>
              {t.recette.map((etape) => (
                <li key={etape}>{etape}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={s.scene} aria-labelledby="commande">
        <div className={`${s.cadreSection} ${s.commande}`}>
          <h2 id="commande" className={s.commandeTitre}>{t.commandeTitre}</h2>
          <div>
            <p className={s.commandeTexte}>{t.commande}</p>
            <TrackedAnchor
              href={`mailto:${CONTACT}?subject=${encodeURIComponent(t.titre)}`}
              event="espresso-sujet"
              className={s.action}
            >
              {t.proposer}
            </TrackedAnchor>
          </div>
        </div>
      </section>

      <section className={s.page} aria-labelledby="faq">
        <div className={`${s.cadreSection} ${s.faq}`}>
          <h2 id="faq" className={s.titreSection}>{t.faqTitre}</h2>
          <div>
            {t.faq.map(({ q, r }) => (
              <details key={q} className={s.question}>
                <summary>{q}</summary>
                <p>
                  <AvecCourriel texte={r} />
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <MiniLecteur textes={t.lecteur} />
      <OuvreAncre />
    </>
  );
}

/** L'adresse de contact, écrite dans une réponse, devient un lien. */
function AvecCourriel({ texte }: { texte: string }) {
  const [avant, apres] = texte.split(CONTACT);
  if (apres === undefined) return texte;
  return (
    <>
      {avant}
      <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      {apres}
    </>
  );
}

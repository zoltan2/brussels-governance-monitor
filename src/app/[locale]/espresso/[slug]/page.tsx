// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Un épisode de Bruxelles Espresso : /fr/espresso/{slug}, en français seulement.
 * Les traductions automatiques, non relues, restent sur /{langue}/espresso : une
 * autre langue y est renvoyée, à la place de l'épisode.
 */
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { Breadcrumb } from '@/components/breadcrumb';
import { Abonnement } from '@/components/espresso/abonnement';
import { CorpsEpisode, LienEpisode } from '@/components/espresso/episode';
import { LecteurTasse, MiniLecteur } from '@/components/espresso/lecteur-tasse';
import s from '@/components/espresso/espresso.module.css';
import { chargerEpisode, chargerIndex, aSaPage, CONTACT, dateLongue, espressoActif } from '@/lib/espresso';
import { donneesStructurees } from '@/lib/espresso-jsonld';
import { TEXTES, TEXTES_EPISODE as te } from '@/lib/espresso-textes';
import { buildMetadata, localizedPath } from '@/lib/metadata';

type Params = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  await connection();
  if (locale !== 'fr' || !espressoActif()) return {};
  const e = await chargerEpisode(slug);
  if (!e || e === 'panne') return {};
  return buildMetadata({
    locale, title: e.title, description: e.description ?? TEXTES.fr.description, path: `/espresso/${slug}`,
    ogParams: `type=espresso&slug=${slug}`, availableLocales: ['fr'],
  });
}

export default async function PageEpisode({ params }: Params) {
  const { locale, slug } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  await connection();
  if (!espressoActif()) notFound();
  const e = await chargerEpisode(slug);
  // Jamais 404 quand le studio est en panne : l'erreur dit aux moteurs de revenir.
  if (e === 'panne') throw new Error('Studio injoignable : épisode indisponible');
  if (!e) notFound();
  if (locale !== 'fr') redirect(`${localizedPath(locale, '/espresso')}#${e.slug}`);

  const t = TEXTES.fr;
  const tb = await getTranslations({ locale, namespace: 'breadcrumb' });
  const index = ((await chargerIndex('fr')) ?? []).filter(aSaPage);
  const rang = index.findIndex((x) => x.slug === e.slug);
  const suivant = rang > 0 ? index[rang - 1] : undefined;
  const precedent = rang >= 0 ? index[rang + 1] : undefined;

  const entete = (
    <>
      <h1 id="episode-titre" className={`${s.titre} ${s.episodeTitre}`}>{e.title}</h1>
      <p className={s.date}>
        <time dateTime={e.day}>{dateLongue(e.day, 'fr')}</time>
      </p>
    </>
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(donneesStructurees('fr', t, [e])).replace(/</g, '\\u003c') }}
      />
      <article className={s.scene} aria-labelledby="episode-titre">
        <div className={s.cadre}>
          <Breadcrumb items={[{ label: tb('home'), href: '/' }, { label: t.titre, href: '/espresso' }, { label: e.title }]} />
          {e.audioUrl ? (
            <LecteurTasse
              piste={{ id: e.id, url: e.audioUrl, duree: e.seconds, titre: e.title }}
              ecouter={te.ecouter}
              textes={t.lecteur}
              paroles={{ titre: null, description: e.description }}
              entete={entete}
            >
              <noscript>
                <audio controls preload="none" src={e.audioUrl} aria-label={te.ecouter} className="w-full" />
              </noscript>
              <Abonnement langue="fr" />
            </LecteurTasse>
          ) : (
            <>
              {entete}
              {e.description && <p className={s.traduction}>{e.description}</p>}
              <Abonnement langue="fr" />
            </>
          )}
          <section className={s.episodeCorps} aria-labelledby="transcription">
            <h2 id="transcription" className={s.titreSection}>{te.transcription}</h2>
            {e.origin === 'script' && <p className={s.ficheLangue}>{te.script}</p>}
            <div className={s.volet}>
              <CorpsEpisode episode={e} langue="fr">
                <p>
                  {te.erreur} <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(e.title)}`}>{CONTACT}</a>
                </p>
              </CorpsEpisode>
              <nav className={s.voisins} aria-label={t.titre}>
                {precedent && <LienEpisode slug={precedent.slug} langue="fr">{te.precedent}{'\u00a0: '}{precedent.title}</LienEpisode>}
                {suivant && <LienEpisode slug={suivant.slug} langue="fr">{te.suivant}{'\u00a0: '}{suivant.title}</LienEpisode>}
                <Link href="/espresso">{te.tous}</Link>
              </nav>
            </div>
          </section>
        </div>
      </article>
      <MiniLecteur textes={t.lecteur} />
    </>
  );
}

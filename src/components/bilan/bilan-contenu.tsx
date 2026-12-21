// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

import {
  dateComplete,
  formatHausse,
  formatNombre,
  hausseEnPourcent,
  jourEtMois,
  lienLocalise,
  nomDuMois,
  type Bilan,
  type Fait,
  type Langue,
  type Source,
} from '@/lib/bilan-2026';
import { FilmBilan } from '@/components/film-2026/film-bilan';
import { cn } from '@/lib/utils';
import { Chapitre } from './chapitre';
import { CourbeVisites } from './courbe-visites';
import { GrandChiffre } from './grand-chiffre';
import { Tuile, texteSecondaire, type LibellesTuile, type VarianteTuile } from './tuile';

/** Traduction de l'espace `bilan2026` (getTranslations côté page, createTranslator en test). */
export type Traduire = (cle: string, valeurs?: Record<string, string | number>) => string;

const ID_TITRE = 'bilan-titre';

// Emplacements du chapitre 2 (d'après la maquette validée), écrits en entier.
// Le fait « grand » occupe la moitié gauche sur trois rangées ; les suivants
// remplissent la moitié droite, puis une rangée par paire au-delà de six.
const FAITS_PLACES: { classe: string; variante: VarianteTuile }[] = [
  { classe: 'bilan-col-3', variante: 'nuit' },
  { classe: 'bilan-col-2 bilan-demi', variante: 'nuit' },
  { classe: 'bilan-col-1 bilan-demi', variante: 'clair' },
  { classe: 'bilan-col-1 bilan-demi', variante: 'nuit' },
  { classe: 'bilan-col-2 bilan-demi', variante: 'nuit' },
  { classe: 'bilan-col-3', variante: 'nuit' },
  { classe: 'bilan-col-3', variante: 'nuit' },
];

// Motif décoratif de la mosaïque des 19 communes (repris de la maquette).
const MOSAIQUE = [1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0];

export function BilanContenu({ bilan, locale, t }: { bilan: Bilan; locale: Langue; t: Traduire }) {
  const libelles = (source?: Source): LibellesTuile => ({
    source: t('source'),
    confiance: source ? t(`confiance.${source.confiance}`) : undefined,
    lien: t('lien'),
  });
  const lien = (f: Fait) => (f.lien ? lienLocalise(f.lien, locale) : undefined);
  const provisoire = (variante: VarianteTuile) => (
    <p>
      <span className={cn('bilan-provisoire', texteSecondaire(variante))}>{t('provisoire')}</span>
    </p>
  );

  const { ouverture, projet } = bilan;
  const visites = (mois: string) => projet.visites.find((p) => p.mois === mois)!.visites;
  const hausse = hausseEnPourcent(visites(projet.depart), visites(projet.arrivee));
  const premier = projet.visites[0].mois;
  const dernier = projet.visites[projet.visites.length - 1].mois;
  const grand = bilan.faits.find((f) => f.grand);
  const autres = bilan.faits.filter((f) => !f.grand);

  return (
    <div className="bilan-page bg-bilan-fond text-bilan-texte">
      <FilmBilan locale={locale} />

      {/* 01 Ouverture */}
      <Chapitre
        numero={1}
        titre={t('c1Titre')}
        sousTitre={t('c1SousTitre')}
        etape={t('chapitre', { numero: 1 })}
        titreExterne={ID_TITRE}
      >
        <Tuile variante="ambre" etiquette={t('eyebrow')} className="bilan-col-4 bilan-lig-3">
          <h1 id={ID_TITRE} className="bilan-titre">
            {t('titre')
              .split(/(?<=,)\s+/)
              .map((morceau) => (
                <span key={morceau}>{morceau}</span>
              ))}
          </h1>
          <p className="bilan-p bilan-p-grand">{t('fil')}</p>
        </Tuile>

        <Tuile
          variante="nuit"
          etiquette={jourEtMois(ouverture.serment.date, locale)}
          source={ouverture.serment.source}
          libelles={libelles(ouverture.serment.source)}
          className="bilan-col-2 bilan-lig-2"
        >
          <p className="bilan-l">{t('serment')}</p>
          {ouverture.serment.provisoire ? provisoire('nuit') : null}
        </Tuile>

        <Tuile variante="clair" etiquette={jourEtMois(ouverture.lancement, locale)} className="bilan-col-2">
          <p className="bilan-l">{t('lancement')}</p>
        </Tuile>

        {ouverture.chiffres.map((f, i) => (
          <Tuile
            key={f.id}
            variante="nuit"
            source={f.source}
            libelles={libelles(f.source)}
            lien={lien(f)}
            lienPrecision={f.etiquette[locale]}
            className={i < 2 ? 'bilan-col-2 bilan-demi' : 'bilan-col-2'}
          >
            <GrandChiffre valeur={f.valeur[locale]} taille="xl" />
            <p className={cn('bilan-p', texteSecondaire('nuit'))}>{f.phrase[locale]}</p>
            {f.provisoire ? provisoire('nuit') : null}
          </Tuile>
        ))}
      </Chapitre>

      {/* 02 L'année à Bruxelles */}
      <Chapitre numero={2} titre={t('c2Titre')} sousTitre={t('c2SousTitre')} etape={t('chapitre', { numero: 2 })}>
        {grand ? (
          <Tuile
            variante="nuit"
            etiquette={grand.etiquette[locale]}
            source={grand.source}
            libelles={libelles(grand.source)}
            lien={lien(grand)}
            className="bilan-col-3 bilan-lig-3"
          >
            <div>
              <GrandChiffre valeur={grand.valeur[locale]} taille="xxl" className="text-bilan-accent" />
              <p className="bilan-l mt-3">{grand.phrase[locale]}</p>
              {grand.note ? <p className={cn('bilan-p mt-3', texteSecondaire('nuit'))}>{grand.note[locale]}</p> : null}
            </div>
            {grand.provisoire ? provisoire('nuit') : null}
          </Tuile>
        ) : null}

        {autres.map((f, i) => {
          const place = FAITS_PLACES[i] ?? FAITS_PLACES[FAITS_PLACES.length - 1];
          // Sous la grande tuile, les faits vont par paires : le dernier resté seul prend la rangée.
          const seul = i >= 5 && i === autres.length - 1 && i % 2 === 1;
          return (
            <Tuile
              key={f.id}
              variante={place.variante}
              etiquette={f.etiquette[locale]}
              source={f.source}
              libelles={libelles(f.source)}
              lien={lien(f)}
              className={seul ? 'bilan-col-6' : place.classe}
            >
              <GrandChiffre
                valeur={f.valeur[locale]}
                taille="xl"
                className={place.variante === 'nuit' ? 'text-bilan-accent' : undefined}
              />
              <p className="bilan-p">{f.phrase[locale]}</p>
              {f.provisoire ? provisoire(place.variante) : null}
            </Tuile>
          );
        })}

        <Tuile
          variante="ambre"
          lien={lienLocalise('/communes', locale)}
          lienTexte={t('communesLien')}
          lienPrecision=""
          className="bilan-col-6 bilan-tuile-ligne"
        >
          <div>
            <p className="bilan-etiquette">{t('communesEtiquette')}</p>
            <p className="bilan-l">{t('communesTexte')}</p>
          </div>
          <div className="bilan-mosaique" aria-hidden="true">
            {MOSAIQUE.map((allume, i) => (
              <span key={i} className={allume ? 'bg-bilan-sur-ambre' : 'bg-bilan-sur-ambre/20'} />
            ))}
          </div>
        </Tuile>
      </Chapitre>

      {/* 03 BGM, l'année du projet */}
      <Chapitre numero={3} titre={t('c3Titre')} sousTitre={t('c3SousTitre')} etape={t('chapitre', { numero: 3 })}>
        <Tuile
          variante="ambre"
          etiquette={t('audienceEtiquette')}
          sourceTexte={t('audienceSource', {
            departValeur: formatNombre(visites(projet.depart), locale),
            depart: nomDuMois(projet.depart, locale),
            arriveeValeur: formatNombre(visites(projet.arrivee), locale),
            arrivee: nomDuMois(projet.arrivee, locale),
          })}
          className="bilan-col-2 bilan-lig-3"
        >
          <GrandChiffre valeur={formatHausse(hausse, locale)} taille="xxl" />
          <p className="bilan-p bilan-p-grand">
            {t('audiencePhrase', {
              depart: nomDuMois(projet.depart, locale),
              arrivee: nomDuMois(projet.arrivee, locale),
            })}
          </p>
        </Tuile>

        <Tuile
          variante="nuit"
          etiquette={t('courbeTitre', { debut: nomDuMois(premier, locale), fin: nomDuMois(dernier, locale) })}
          sourceTexte={t('methode', { premier: nomDuMois(premier, locale) })}
          className="bilan-col-4 bilan-lig-2"
        >
          <CourbeVisites
            points={projet.visites}
            locale={locale}
            depart={projet.depart}
            arrivee={projet.arrivee}
            alternative={(liste) => t('courbeAlt', { liste })}
          />
        </Tuile>

        {projet.chiffres.map((f, i) => {
          const variante: VarianteTuile = i === projet.chiffres.length - 1 ? 'clair' : 'nuit';
          return (
            <Tuile
              key={f.id}
              variante={variante}
              source={f.source}
              libelles={libelles(f.source)}
              lien={lien(f)}
              lienPrecision={f.etiquette[locale]}
              className="bilan-col-1 bilan-demi"
            >
              <GrandChiffre valeur={f.valeur[locale]} taille="xl" />
              <p className={cn('bilan-p', texteSecondaire(variante))}>{f.phrase[locale]}</p>
              {f.provisoire ? provisoire(variante) : null}
            </Tuile>
          );
        })}
      </Chapitre>

      {/* 04 2027 */}
      <Chapitre numero={4} titre={t('c4Titre')} sousTitre={t('c4SousTitre')} etape={t('chapitre', { numero: 4 })}>
        {bilan.echeances.map((e) => (
          <Tuile
            key={e.id}
            variante="nuit"
            etiquette={`${t('echeance')} · ${e.date ? dateComplete(e.date, locale) : t('dateAChoisir')}`}
            source={e.source}
            libelles={libelles(e.source)}
            className="bilan-col-2 bilan-lig-2"
          >
            <p className="bilan-l">{e.titre[locale]}</p>
            {e.provisoire ? provisoire('nuit') : null}
          </Tuile>
        ))}

        <Tuile variante="ambre" className="bilan-col-6 bilan-lig-2 bilan-tuile-ligne">
          <div>
            <p className="bilan-l">{t('appelTitre')}</p>
            <p className="bilan-p bilan-p-grand mt-2">{t('appelTexte')}</p>
          </div>
          <a href={lienLocalise('/subscribe', locale)} className="bilan-bouton bg-bilan-fond text-bilan-accent">
            {t('appelBouton')}
          </a>
        </Tuile>
      </Chapitre>
    </div>
  );
}

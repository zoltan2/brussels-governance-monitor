// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Source unique de la page « Nouveautés » (fr, nl, en, de), de ses fils RSS et
 * du bandeau de l'accueil. Module pur : ni base, ni réseau, ni lecture de fichier.
 *
 * Pour ajouter une nouveauté : une entrée EN TÊTE du tableau, dans les quatre
 * langues. Mode d'emploi : docs/nouveautes/AJOUTER.md.
 *
 * `id` est l'ancre publique (`#id`) et l'identifiant RSS : il ne change JAMAIS,
 * même si le titre est réécrit.
 *
 * Une entrée datée dans le futur n'est pas affichée avant ce jour-là
 * (voir `entreesPubliees` dans ./index.ts).
 *
 * Les textes sont publics et écrits pour le grand public : pas de nom de
 * fichier, d'empreinte de version ni de jargon interne. Le test
 * entrees.test.ts le vérifie.
 */

export const LANGUES_NOUVEAUTES = ['fr', 'nl', 'en', 'de'] as const;
export type LangueNouveautes = (typeof LANGUES_NOUVEAUTES)[number];

export const TYPES_NOUVEAUTE = ['nouveau', 'ameliore', 'corrige'] as const;
export type TypeNouveaute = (typeof TYPES_NOUVEAUTE)[number];

/** Identifiants des étiquettes : ils servent dans l'adresse (`?etiquette=`), donc stables. */
export const ETIQUETTES = [
  'fiches-dossiers',
  'communes',
  'digest-magazine',
  'jeux-quiz',
  'assistant',
  'accessibilite',
  'navigation-recherche',
  'langues',
  'transparence',
  'vie-privee',
] as const;
export type Etiquette = (typeof ETIQUETTES)[number];

export interface TexteNouveaute {
  titre: string;
  texte: string;
}

export interface EntreeNouveaute {
  /** Ancre publique et identifiant RSS. Ne jamais le changer. */
  id: string;
  /** Jour de mise en ligne, AAAA-MM-JJ. */
  date: string;
  type: TypeNouveaute;
  /** Une ou deux étiquettes. */
  etiquettes: readonly Etiquette[];
  /** Une vedette par mois au plus. */
  vedette?: true;
  textes: Record<LangueNouveautes, TexteNouveaute>;
}

/** De la plus récente à la plus ancienne. */
export const ENTREES: readonly EntreeNouveaute[] = [
  // ── Décembre 2026 ─────────────────────────────────────────────
  {
    id: 'film-et-bilan-2026',
    date: '2026-12-22',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "L'année 2026 à Bruxelles, en un film d'une minute",
        texte:
          "Un film sans paroles retrace l'année bruxelloise, puis vous demande ce qu'il faut suivre en 2027. Le bilan complet de l'année est aussi en ligne, dans les quatre langues.",
      },
      nl: {
        titre: "Het jaar 2026 in Brussel, in een film van één minuut",
        texte:
          "Een film zonder woorden vat het Brusselse jaar samen en vraagt u daarna wat we in 2027 moeten volgen. Het volledige jaaroverzicht staat ook online, in de vier talen.",
      },
      en: {
        titre: "The year 2026 in Brussels, in a one-minute film",
        texte:
          "A film without speech looks back on the year in Brussels, then asks you what we should follow in 2027. The full year in review is also online, in all four languages.",
      },
      de: {
        titre: "Das Jahr 2026 in Brüssel, in einem Film von einer Minute",
        texte:
          "Ein Film ohne Sprecher blickt auf das Brüsseler Jahr zurück und fragt Sie danach, was wir 2027 verfolgen sollen. Der vollständige Jahresrückblick ist ebenfalls online, in allen vier Sprachen.",
      },
    },
  },
  {
    id: 'film-2026-textes-et-boutons-revus',
    date: '2026-12-22',
    type: 'ameliore',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Le film 2026 est plus clair, de la question aux boutons",
        texte:
          "Le premier carton, la fin du film et les boutons sont revus, et la question sur 2027 est mieux formulée. Un seul bouton d'envoi sert avec ou sans message, et la page signale si le sujet n'a pas pu être enregistré.",
      },
      nl: {
        titre: "De film van 2026 is duidelijker, van de vraag tot de knoppen",
        texte:
          "De eerste tekstkaart, het einde van de film en de knoppen zijn herzien, en de vraag over 2027 is beter geformuleerd. Eén enkele verzendknop volstaat, met of zonder bericht, en de pagina meldt het wanneer het onderwerp niet kon worden opgeslagen.",
      },
      en: {
        titre: "The 2026 film is clearer, from the question to the buttons",
        texte:
          "The first caption, the ending and the buttons have been revised, and the question about 2027 is better worded. A single send button works with or without a message, and the page tells you if your topic could not be saved.",
      },
      de: {
        titre: "Der Film 2026 ist klarer, von der Frage bis zu den Schaltflächen",
        texte:
          "Die erste Texttafel, das Ende des Films und die Schaltflächen wurden überarbeitet, und die Frage zu 2027 ist besser formuliert. Eine einzige Schaltfläche zum Absenden genügt, mit oder ohne Nachricht, und die Seite meldet es, wenn das Thema nicht gespeichert werden konnte.",
      },
    },
  },
  {
    id: 'film-2026-accueil-plus-visible-avant-le-film',
    date: '2026-12-22',
    type: 'corrige',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "L'accueil n'apparaît plus un instant avant le film",
        texte:
          "À la première visite, un écran de nuit remplace l'accueil jusqu'à l'ouverture du film. Si le film n'est pas prêt à temps, la page s'affiche normalement.",
      },
      nl: {
        titre: "De startpagina verschijnt niet meer even vóór de film",
        texte:
          "Bij het eerste bezoek vervangt een nachtscherm de startpagina tot de film opent. Is de film niet op tijd klaar, dan verschijnt de pagina gewoon.",
      },
      en: {
        titre: "The home page no longer flashes up before the film",
        texte:
          "On your first visit, a night screen now covers the home page until the film opens. If the film is not ready in time, the page simply displays as usual.",
      },
      de: {
        titre: "Die Startseite erscheint nicht mehr kurz vor dem Film",
        texte:
          "Beim ersten Besuch deckt ein Nachtbildschirm die Startseite ab, bis sich der Film öffnet. Ist der Film nicht rechtzeitig bereit, wird die Seite ganz normal angezeigt.",
      },
    },
  },
  {
    id: 'podcast-bruxelles-espresso',
    date: '2026-12-17',
    type: 'nouveau',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Bruxelles Espresso, un podcast de 90 secondes sur Bruxelles",
        texte:
          "La page du podcast est en ligne, avec la bande-annonce et les liens pour s'abonner. Le premier épisode sort le lundi 11 janvier 2027, puis du lundi au vendredi, en français.",
      },
      nl: {
        titre: "Bruxelles Espresso, een podcast van 90 seconden over Brussel",
        texte:
          "De pagina van de podcast staat online, met de trailer en de links om u te abonneren. De eerste aflevering verschijnt op maandag 11 januari 2027, daarna van maandag tot vrijdag, in het Frans.",
      },
      en: {
        titre: "Bruxelles Espresso, a 90-second podcast about Brussels",
        texte:
          "The podcast page is online, with the trailer and the links to subscribe. The first episode comes out on Monday 11 January 2027, then Monday to Friday, in French.",
      },
      de: {
        titre: "Bruxelles Espresso, ein Podcast von 90 Sekunden über Brüssel",
        texte:
          "Die Seite des Podcasts ist online, mit dem Trailer und den Links zum Abonnieren. Die erste Folge erscheint am Montag, dem 11. Januar 2027, danach von Montag bis Freitag, auf Französisch.",
      },
    },
  },
  {
    id: 'confidentialite-mesure-audience-podcasts',
    date: '2026-12-17',
    type: 'ameliore',
    etiquettes: ['vie-privee', 'transparence'],
    textes: {
      fr: {
        titre: "La politique de confidentialité couvre la mesure d'audience des podcasts",
        texte:
          "Vous y trouvez maintenant comment sont mesurés les téléchargements de nos trois podcasts, avec la base légale et les transferts de données. Le texte précise aussi que les lecteurs audio du site lisent les fichiers sans cette mesure.",
      },
      nl: {
        titre: "Het privacybeleid behandelt de luisteraarsmeting van de podcasts",
        texte:
          "U vindt er nu hoe de downloads van onze drie podcasts worden gemeten, met de rechtsgrond en de doorgiften van gegevens. De tekst vermeldt ook dat de audiospelers van de site de bestanden zonder die meting afspelen.",
      },
      en: {
        titre: "The privacy policy now covers audience measurement for the podcasts",
        texte:
          "It now explains how downloads of our three podcasts are measured, with the legal basis and data transfers. It also states that the site's audio players play the files without this measurement.",
      },
      de: {
        titre: "Die Datenschutzerklärung behandelt jetzt die Reichweitenmessung der Podcasts",
        texte:
          "Sie erfahren dort, wie die Downloads unserer drei Podcasts gemessen werden, mit Rechtsgrundlage und Datenübermittlungen. Der Text hält auch fest, dass die Audioplayer der Website die Dateien ohne diese Messung abspielen.",
      },
    },
  },
  {
    id: 'selecteur-de-langue-par-liens',
    date: '2026-12-15',
    type: 'ameliore',
    etiquettes: ['langues', 'accessibilite'],
    textes: {
      fr: {
        titre: "La langue se choisit directement dans l'en-tête",
        texte:
          "Vous changez de langue en activant DE, EN, FR ou NL dans l'en-tête. La page ne change plus par accident au clavier, et la langue en cours est signalée.",
      },
      nl: {
        titre: "U kiest de taal rechtstreeks in de koptekst",
        texte:
          "U wisselt van taal door DE, EN, FR of NL in de koptekst te activeren. De pagina wisselt niet meer per ongeluk met het toetsenbord en de huidige taal wordt aangeduid.",
      },
      en: {
        titre: "Choose your language directly in the header",
        texte:
          "You change language by activating DE, EN, FR or NL in the header. The page no longer changes by accident from the keyboard, and the current language is marked.",
      },
      de: {
        titre: "Die Sprache wählen Sie direkt im Kopfbereich",
        texte:
          "Sie wechseln die Sprache, indem Sie im Kopfbereich DE, EN, FR oder NL aktivieren. Die Seite wechselt nicht mehr versehentlich per Tastatur, und die aktuelle Sprache ist gekennzeichnet.",
      },
    },
  },
  {
    id: 'digest-a-decouvrir',
    date: '2026-12-14',
    type: 'nouveau',
    etiquettes: ['digest-magazine'],
    vedette: true,
    textes: {
      fr: {
        titre: "Le digest vous présente un outil du site chaque semaine",
        texte:
          "Chaque lundi, le digest met en avant une page ou un outil du site que vous ne connaissez peut-être pas encore. Une façon simple de découvrir BGM petit à petit.",
      },
      nl: {
        titre: "De digest stelt u elke week een onderdeel van de site voor",
        texte:
          "Elke maandag zet de digest een pagina of een hulpmiddel van de site in de kijker dat u misschien nog niet kent. Zo ontdekt u BGM stap voor stap.",
      },
      en: {
        titre: "The digest introduces one tool from the site each week",
        texte:
          "Every Monday, the digest highlights a page or a tool on the site that you may not know yet. A simple way to discover BGM bit by bit.",
      },
      de: {
        titre: "Der Digest stellt Ihnen jede Woche ein Werkzeug der Website vor",
        texte:
          "Jeden Montag hebt der Digest eine Seite oder ein Werkzeug der Website hervor, das Sie vielleicht noch nicht kennen. So entdecken Sie BGM Schritt für Schritt.",
      },
    },
  },
  {
    id: 'accessibilite-clavier-lecteurs-ecran',
    date: '2026-12-14',
    type: 'ameliore',
    etiquettes: ['accessibilite'],
    textes: {
      fr: {
        titre: "Le site est plus facile à utiliser au clavier et avec un lecteur d'écran",
        texte:
          "Le menu mobile se parcourt entièrement au clavier et l'accueil en allemand ne déborde plus sur petit écran. Les lecteurs d'écran annoncent les libellés du menu et des sources dans la bonne langue.",
      },
      nl: {
        titre: "De site is gemakkelijker te gebruiken met het toetsenbord en een schermlezer",
        texte:
          "Het mobiele menu is volledig met het toetsenbord te doorlopen en de Duitse startpagina loopt op een klein scherm niet meer over. Schermlezers kondigen de labels van het menu en van de bronnen in de juiste taal aan.",
      },
      en: {
        titre: "The site is easier to use with a keyboard and a screen reader",
        texte:
          "The mobile menu can now be navigated fully by keyboard, and the German home page no longer overflows on a small screen. Screen readers announce the menu and source labels in the right language.",
      },
      de: {
        titre: "Die Website lässt sich besser mit Tastatur und Screenreader bedienen",
        texte:
          "Das mobile Menü lässt sich vollständig mit der Tastatur durchlaufen, und die deutsche Startseite läuft auf kleinen Bildschirmen nicht mehr über. Screenreader sagen die Beschriftungen von Menü und Quellen in der richtigen Sprache an.",
      },
    },
  },
  {
    id: 'dossier-chute-gouvernement-federal',
    date: '2026-12-12',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Nouveau dossier : la chute du gouvernement fédéral, ce qui change pour Bruxelles",
        texte:
          "Le Roi a accepté le 12 décembre 2026 la démission du gouvernement fédéral. Un dossier explique, dans les quatre langues, ce que cela change et ne change pas pour Bruxelles : institutions régionales, financement de la Région, lois déjà votées, projets en cours. Pendant la crise, une alerte en haut de chaque page y mène.",
      },
      nl: {
        titre: "Nieuw dossier: de val van de federale regering, wat er verandert voor Brussel",
        texte:
          "De Koning heeft op 12 december 2026 het ontslag van de federale regering aanvaard. Een dossier legt in de vier talen uit wat dat wel en niet verandert voor Brussel: gewestelijke instellingen, financiering van het Gewest, reeds gestemde wetten, lopende projecten. Tijdens de crisis leidt een melding bovenaan elke pagina ernaartoe.",
      },
      en: {
        titre: "New dossier: the fall of the federal government, what changes for Brussels",
        texte:
          "On 12 December 2026 the King accepted the resignation of the federal government. A dossier explains, in all four languages, what this does and does not change for Brussels: regional institutions, the Region's funding, laws already passed, ongoing projects. During the crisis, an alert at the top of every page leads to it.",
      },
      de: {
        titre: "Neues Dossier: der Sturz der Föderalregierung, was sich für Brüssel ändert",
        texte:
          "Der König hat am 12. Dezember 2026 den Rücktritt der Föderalregierung angenommen. Ein Dossier erklärt in allen vier Sprachen, was sich für Brüssel ändert und was nicht: regionale Institutionen, Finanzierung der Region, bereits verabschiedete Gesetze, laufende Projekte. Während der Krise führt ein Hinweis oben auf jeder Seite dorthin.",
      },
    },
  },
  {
    id: 'dossier-egalite-des-chances',
    date: '2026-12-10',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Nouveau dossier : l'égalité des chances à Bruxelles",
        texte:
          "Un dossier fait le point sur le plan régional unique d'égalité des chances en préparation, sur les six plans qui l'ont précédé et sur leurs évaluations, dans les quatre langues.",
      },
      nl: {
        titre: "Nieuw dossier: gelijke kansen in Brussel",
        texte:
          "Een dossier geeft in de vier talen een overzicht van het ene gewestelijke plan voor gelijke kansen dat in voorbereiding is, van de zes plannen die eraan voorafgingen en van hun evaluaties.",
      },
      en: {
        titre: "New dossier: equal opportunities in Brussels",
        texte:
          "A dossier takes stock of the single regional equal opportunities plan now in preparation, the six plans that came before it and their evaluations, in all four languages.",
      },
      de: {
        titre: "Neues Dossier: Chancengleichheit in Brüssel",
        texte:
          "Ein Dossier gibt in allen vier Sprachen einen Überblick über den geplanten einheitlichen regionalen Plan für Chancengleichheit, die sechs vorangegangenen Pläne und ihre Evaluationen.",
      },
    },
  },
  {
    id: 'petits-plus-2026-12',
    date: '2026-12-07',
    type: 'ameliore',
    etiquettes: ['langues', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Petits plus de décembre",
        texte:
          "Plusieurs libellés sont maintenant traduits dans les quatre langues, dont la citation d'une fiche et les niveaux de confiance. Les liens très longs ne débordent plus sur les petits écrans, et l'adresse de la page reste propre après votre arrivée depuis un e-mail.",
      },
      nl: {
        titre: "Kleine verbeteringen van december",
        texte:
          "Verschillende labels zijn nu in de vier talen vertaald, waaronder de bronvermelding van een fiche en de betrouwbaarheidsniveaus. Zeer lange links lopen niet meer buiten het scherm op kleine toestellen, en het adres van de pagina blijft netjes wanneer u vanuit een e-mail komt.",
      },
      en: {
        titre: "Small improvements in December",
        texte:
          "Several labels are now translated into all four languages, including the citation of a page and the confidence levels. Very long links no longer overflow on small screens, and the page address stays clean when you arrive from an email.",
      },
      de: {
        titre: "Kleine Verbesserungen im Dezember",
        texte:
          "Mehrere Beschriftungen sind jetzt in alle vier Sprachen übersetzt, darunter die Zitierangabe einer Seite und die Vertrauensstufen. Sehr lange Links ragen auf kleinen Bildschirmen nicht mehr über den Rand, und die Adresse der Seite bleibt sauber, wenn Sie aus einer E-Mail kommen.",
      },
    },
  },

  // ── Novembre 2026 ─────────────────────────────────────────────
  {
    id: 'petits-plus-2026-11',
    date: '2026-11-27',
    type: 'ameliore',
    etiquettes: ['jeux-quiz', 'langues'],
    textes: {
      fr: {
        titre: "Petits plus de novembre",
        texte:
          "Le jeu du jour porte un nom dans chaque langue, et la page du Signal existe maintenant en néerlandais, en anglais et en allemand.",
      },
      nl: {
        titre: "Kleine verbeteringen van november",
        texte:
          "Het spel van de dag heeft een naam in elke taal, en de pagina van Le Signal bestaat nu ook in het Nederlands, het Engels en het Duits.",
      },
      en: {
        titre: "Small improvements in November",
        texte:
          "The daily game has a name in each language, and the page about Le Signal now exists in Dutch, English and German.",
      },
      de: {
        titre: "Kleine Verbesserungen im November",
        texte:
          "Das Spiel des Tages hat in jeder Sprache einen Namen, und die Seite zu Le Signal gibt es jetzt auch auf Niederländisch, Englisch und Deutsch.",
      },
    },
  },
  {
    id: 'fiche-culture-niveaux-de-pouvoir',
    date: '2026-11-26',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "La fiche Culture est rangée par niveau de pouvoir",
        texte:
          "La fiche Culture distingue maintenant ce qui relève de chaque niveau de pouvoir. Vous voyez plus vite qui décide quoi.",
      },
      nl: {
        titre: "De fiche Cultuur is geordend per bestuursniveau",
        texte:
          "De fiche Cultuur maakt nu duidelijk wat onder elk bestuursniveau valt. U ziet sneller wie waarover beslist.",
      },
      en: {
        titre: "The Culture page is organised by level of government",
        texte:
          "The Culture page now separates what falls under each level of government. You see more quickly who decides what.",
      },
      de: {
        titre: "Die Seite Kultur ist nach Regierungsebene geordnet",
        texte:
          "Die Seite Kultur trennt jetzt, was zu welcher Regierungsebene gehört. Sie sehen schneller, wer worüber entscheidet.",
      },
    },
  },
  {
    id: 'magazine-neerlandais-anglais',
    date: '2026-11-15',
    type: 'nouveau',
    etiquettes: ['digest-magazine', 'langues'],
    vedette: true,
    textes: {
      fr: {
        titre: "Le magazine se lit aussi en néerlandais et en anglais",
        texte:
          "Le magazine hebdomadaire paraît maintenant en trois langues : français, néerlandais et anglais. Depuis l'accueil, vous arrivez sur l'édition dans la langue de la page, quand elle existe.",
      },
      nl: {
        titre: "Het magazine is nu ook in het Nederlands en het Engels te lezen",
        texte:
          "Het wekelijkse magazine verschijnt nu in drie talen: Frans, Nederlands en Engels. Vanaf de startpagina komt u bij de editie in de taal van de pagina, wanneer die bestaat.",
      },
      en: {
        titre: "The magazine is now available in Dutch and English too",
        texte:
          "The weekly magazine now comes out in three languages: French, Dutch and English. From the home page, you reach the edition in the language of the page, when it exists.",
      },
      de: {
        titre: "Das Magazin gibt es jetzt auch auf Niederländisch und Englisch",
        texte:
          "Das wöchentliche Magazin erscheint jetzt in drei Sprachen: Französisch, Niederländisch und Englisch. Von der Startseite gelangen Sie zur Ausgabe in der Sprache der Seite, sofern es sie gibt.",
      },
    },
  },
  {
    id: 'magazine-sur-telephone',
    date: '2026-11-15',
    type: 'ameliore',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Le magazine se lit mieux sur téléphone",
        texte: "L'en-tête, la couverture et le sommaire du magazine s'adaptent aux petits écrans.",
      },
      nl: {
        titre: "Het magazine leest vlotter op de smartphone",
        texte:
          "De koptekst, de cover en de inhoudstafel van het magazine passen zich aan kleine schermen aan.",
      },
      en: {
        titre: "The magazine reads better on a phone",
        texte: "The header, the cover and the table of contents of the magazine adapt to small screens.",
      },
      de: {
        titre: "Das Magazin lässt sich auf dem Smartphone besser lesen",
        texte:
          "Kopfzeile, Titelseite und Inhaltsverzeichnis des Magazins passen sich kleinen Bildschirmen an.",
      },
    },
  },
  {
    id: 'communes-noms-neerlandais',
    date: '2026-11-13',
    type: 'corrige',
    etiquettes: ['communes', 'langues'],
    textes: {
      fr: {
        titre: "Les noms néerlandais des communes mènent à la bonne page",
        texte:
          "Une adresse écrite avec le nom néerlandais d'une commune arrive maintenant sur la fiche de cette commune, au lieu d'une page introuvable.",
      },
      nl: {
        titre: "De Nederlandse namen van de gemeenten leiden naar de juiste pagina",
        texte:
          "Een adres met de Nederlandse naam van een gemeente komt nu uit op de fiche van die gemeente, en niet meer op een pagina die niet bestaat.",
      },
      en: {
        titre: "The Dutch names of the municipalities lead to the right page",
        texte:
          "An address written with the Dutch name of a municipality now opens the page of that municipality, instead of a page that cannot be found.",
      },
      de: {
        titre: "Die niederländischen Namen der Gemeinden führen zur richtigen Seite",
        texte:
          "Eine Adresse mit dem niederländischen Namen einer Gemeinde führt jetzt zur Seite dieser Gemeinde und nicht mehr zu einer Fehlerseite.",
      },
    },
  },
  {
    id: 'sources-parlement-bruxellois',
    date: '2026-11-11',
    type: 'ameliore',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Nous suivons de plus près les travaux du Parlement bruxellois",
        texte:
          "De nouvelles sources parlementaires et des médias bruxellois ont rejoint la liste des sources que BGM consulte. La liste complète reste publique sur la page Données.",
      },
      nl: {
        titre: "We volgen de werkzaamheden van het Brussels Parlement van dichterbij",
        texte:
          "Nieuwe parlementaire bronnen en Brusselse media zijn toegevoegd aan de lijst van bronnen die BGM raadpleegt. De volledige lijst blijft openbaar op de pagina Gegevens.",
      },
      en: {
        titre: "We follow the work of the Brussels Parliament more closely",
        texte:
          "New parliamentary sources and Brussels media have joined the list of sources that BGM consults. The full list remains public on the Data page.",
      },
      de: {
        titre: "Wir verfolgen die Arbeit des Brüsseler Parlaments genauer",
        texte:
          "Neue parlamentarische Quellen und Brüsseler Medien wurden in die Liste der Quellen aufgenommen, die BGM auswertet. Die vollständige Liste bleibt auf der Seite Daten öffentlich.",
      },
    },
  },
  {
    id: 'coulisses-de-bgm',
    date: '2026-11-05',
    type: 'nouveau',
    etiquettes: ['digest-magazine', 'transparence'],
    textes: {
      fr: {
        titre: "Les coulisses de BGM : un rendez-vous mensuel pour les personnes abonnées",
        texte:
          "Une fois par mois, vous recevez un message qui raconte comment le projet avance et ce qui se prépare. Vous le recevez automatiquement si vous êtes abonné·e au digest.",
      },
      nl: {
        titre: "Achter de schermen van BGM: een maandelijkse afspraak voor abonnees",
        texte:
          "Eén keer per maand krijgt u een bericht dat vertelt hoe het project vordert en wat er op komst is. U ontvangt het automatisch als u op de digest geabonneerd bent.",
      },
      en: {
        titre: "Behind the scenes at BGM: a monthly message for subscribers",
        texte:
          "Once a month, you receive a message about how the project is progressing and what is coming next. You receive it automatically if you subscribe to the digest.",
      },
      de: {
        titre: "Hinter den Kulissen von BGM: eine monatliche Nachricht für Abonnentinnen und Abonnenten",
        texte:
          "Einmal im Monat erhalten Sie eine Nachricht darüber, wie das Projekt vorankommt und was als Nächstes geplant ist. Sie erhalten sie automatisch, wenn Sie den Digest abonniert haben.",
      },
    },
  },

  // ── Octobre 2026 ──────────────────────────────────────────────
  {
    id: 'petits-plus-2026-10',
    date: '2026-10-16',
    type: 'corrige',
    etiquettes: ['jeux-quiz', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Petits plus d'octobre",
        texte:
          "Votre partie du jeu du jour reste en place si la page se recharge. Les liens partagés sur les réseaux affichent une image d'aperçu fiable.",
      },
      nl: {
        titre: "Kleine verbeteringen van oktober",
        texte:
          "Uw spel van de dag blijft bewaard wanneer de pagina opnieuw laadt. Links die op sociale media worden gedeeld, tonen een betrouwbare voorbeeldafbeelding.",
      },
      en: {
        titre: "Small improvements in October",
        texte:
          "Your daily game stays in place if the page reloads. Links shared on social media show a reliable preview image.",
      },
      de: {
        titre: "Kleine Verbesserungen im Oktober",
        texte:
          "Ihr Spiel des Tages bleibt erhalten, wenn die Seite neu lädt. In sozialen Netzwerken geteilte Links zeigen ein zuverlässiges Vorschaubild.",
      },
    },
  },
  {
    id: 'domaines-statut-explique',
    date: '2026-10-05',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers', 'transparence'],
    textes: {
      fr: {
        titre: "Chaque domaine explique son statut dans sa fiche",
        texte:
          "Les encadrés « Pourquoi ce statut » et « Ce que ça signifie » sont maintenant relus et mis à jour en même temps que la fiche. Vous lisez l'explication la plus récente.",
      },
      nl: {
        titre: "Elk domein legt zijn status uit in zijn fiche",
        texte:
          "De kaders die uitleggen waarom een domein een bepaalde status heeft en wat dat betekent, worden nu samen met de fiche nagelezen en bijgewerkt. U leest altijd de recentste uitleg.",
      },
      en: {
        titre: "Each domain explains its status on its page",
        texte:
          "The boxes that explain why a domain has its status and what that means are now reviewed and updated together with the page. You read the most recent explanation.",
      },
      de: {
        titre: "Jeder Bereich erklärt seinen Status auf seiner Seite",
        texte:
          "Die Kästen, die erklären, warum ein Bereich seinen Status hat und was das bedeutet, werden jetzt zusammen mit der Seite geprüft und aktualisiert. Sie lesen die aktuellste Erklärung.",
      },
    },
  },
  {
    id: 'magazine-couverture-sommaire-sources',
    date: '2026-10-04',
    type: 'ameliore',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Un magazine repensé : couverture, sommaire et sources pour chaque sujet",
        texte:
          "Chaque numéro s'ouvre sur une couverture et un sommaire. Chaque sujet cite ses sources et renvoie vers la fiche du site qui le suit.",
      },
      nl: {
        titre: "Een vernieuwd magazine: cover, inhoudstafel en bronnen bij elk onderwerp",
        texte:
          "Elk nummer begint met een cover en een inhoudstafel. Elk onderwerp vermeldt zijn bronnen en verwijst naar de fiche op de site die het opvolgt.",
      },
      en: {
        titre: "A redesigned magazine: cover, contents and sources for each story",
        texte:
          "Each issue opens with a cover and a table of contents. Each story cites its sources and links to the page on the site that follows the topic.",
      },
      de: {
        titre: "Ein neu gestaltetes Magazin: Titelseite, Inhaltsverzeichnis und Quellen zu jedem Thema",
        texte:
          "Jede Ausgabe beginnt mit einer Titelseite und einem Inhaltsverzeichnis. Jedes Thema nennt seine Quellen und verweist auf die Seite der Website, die es verfolgt.",
      },
    },
  },
  {
    id: 'chaine-whatsapp',
    date: '2026-10-03',
    type: 'nouveau',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Suivez BGM sur sa chaîne WhatsApp",
        texte:
          "Vous pouvez suivre les mises à jour de BGM sur sa chaîne WhatsApp, en français, en néerlandais et en anglais.",
      },
      nl: {
        titre: "Volg BGM op zijn WhatsApp-kanaal",
        texte:
          "U kunt de updates van BGM volgen op zijn WhatsApp-kanaal, in het Frans, het Nederlands en het Engels.",
      },
      en: {
        titre: "Follow BGM on its WhatsApp channel",
        texte: "You can follow BGM updates on its WhatsApp channel, in French, Dutch and English.",
      },
      de: {
        titre: "Folgen Sie BGM auf seinem WhatsApp-Kanal",
        texte:
          "Sie können die Neuigkeiten von BGM auf seinem WhatsApp-Kanal verfolgen, auf Französisch, Niederländisch und Englisch.",
      },
    },
  },
  {
    id: 'abonnement-formulaire-en-haut',
    date: '2026-10-02',
    type: 'ameliore',
    etiquettes: ['digest-magazine'],
    vedette: true,
    textes: {
      fr: {
        titre: "S'abonner est plus simple : le formulaire est en haut de chaque fiche",
        texte:
          "Vous pouvez maintenant vous inscrire au digest depuis le haut de n'importe quelle fiche, avec le thème de la page déjà choisi. L'inscription reconnaît aussi les personnes déjà abonnées.",
      },
      nl: {
        titre: "Inschrijven is eenvoudiger: het formulier staat bovenaan elke fiche",
        texte:
          "U kunt zich nu bovenaan elke fiche inschrijven op de digest, met het thema van de pagina al aangevinkt. De inschrijving herkent ook wie al geabonneerd is.",
      },
      en: {
        titre: "Subscribing is simpler: the form is at the top of every page",
        texte:
          "You can now sign up for the digest from the top of any page, with the topic of that page already selected. The form also recognises people who already subscribe.",
      },
      de: {
        titre: "Abonnieren ist einfacher: Das Formular steht oben auf jeder Seite",
        texte:
          "Sie können den Digest jetzt oben auf jeder Themenseite abonnieren, das Thema der Seite ist bereits ausgewählt. Die Anmeldung erkennt auch, wer schon abonniert ist.",
      },
    },
  },

  // ── Septembre 2026 ────────────────────────────────────────────
  {
    id: 'recherche-sur-telephone',
    date: '2026-09-29',
    type: 'ameliore',
    etiquettes: ['navigation-recherche'],
    textes: {
      fr: {
        titre: "La recherche est visible sur téléphone",
        texte:
          "Une loupe dans l'en-tête ouvre la recherche sur mobile. BGM mesure si la recherche est utilisée, sans jamais enregistrer ce que vous tapez.",
      },
      nl: {
        titre: "De zoekfunctie is zichtbaar op de smartphone",
        texte:
          "Een vergrootglas in de koptekst opent de zoekfunctie op mobiel. BGM meet of de zoekfunctie gebruikt wordt, maar slaat nooit op wat u intikt.",
      },
      en: {
        titre: "Search is visible on a phone",
        texte:
          "A magnifying glass in the header opens the search on mobile. BGM measures whether search is used, without ever recording what you type.",
      },
      de: {
        titre: "Die Suche ist auf dem Smartphone sichtbar",
        texte:
          "Eine Lupe in der Kopfzeile öffnet die Suche auf dem Mobilgerät. BGM misst, ob die Suche genutzt wird, speichert aber nie, was Sie eingeben.",
      },
    },
  },
  {
    id: 'assistant-cinq-questions-gratuites',
    date: '2026-09-29',
    type: 'ameliore',
    etiquettes: ['assistant'],
    textes: {
      fr: {
        titre: "L'assistant : cinq questions gratuites et des conditions claires",
        texte:
          "Vous pouvez poser cinq questions gratuitement à l'assistant. Les conditions de l'accès payant sont publiées dans les quatre langues.",
      },
      nl: {
        titre: "De assistent: vijf gratis vragen en duidelijke voorwaarden",
        texte:
          "U kunt de assistent vijf vragen gratis stellen. De voorwaarden van de betaalde toegang zijn in de vier talen gepubliceerd.",
      },
      en: {
        titre: "The assistant: five free questions and clear terms",
        texte:
          "You can ask the assistant five questions free of charge. The terms of paid access are published in all four languages.",
      },
      de: {
        titre: "Der Assistent: fünf kostenlose Fragen und klare Bedingungen",
        texte:
          "Sie können dem Assistenten fünf Fragen kostenlos stellen. Die Bedingungen für den kostenpflichtigen Zugang sind in allen vier Sprachen veröffentlicht.",
      },
    },
  },
  {
    id: 'coordonnees-supprimees-apres-desabonnement',
    date: '2026-09-29',
    type: 'ameliore',
    etiquettes: ['vie-privee'],
    textes: {
      fr: {
        titre: "Après un désabonnement, vos coordonnées sont supprimées",
        texte:
          "Si vous vous désabonnez, BGM supprime vos coordonnées après 30 jours. La politique de confidentialité décrit ce qui est conservé et pourquoi.",
      },
      nl: {
        titre: "Na een uitschrijving worden uw gegevens verwijderd",
        texte:
          "Als u zich uitschrijft, verwijdert BGM uw gegevens na 30 dagen. Het privacybeleid beschrijft wat bewaard blijft en waarom.",
      },
      en: {
        titre: "After you unsubscribe, your details are deleted",
        texte:
          "If you unsubscribe, BGM deletes your details after 30 days. The privacy policy describes what is kept and why.",
      },
      de: {
        titre: "Nach einer Abmeldung werden Ihre Daten gelöscht",
        texte:
          "Wenn Sie sich abmelden, löscht BGM Ihre Daten nach 30 Tagen. Die Datenschutzrichtlinie beschreibt, was aufbewahrt wird und warum.",
      },
    },
  },
  {
    id: 'desabonnement-en-un-clic',
    date: '2026-09-27',
    type: 'corrige',
    etiquettes: ['digest-magazine', 'vie-privee'],
    textes: {
      fr: {
        titre: "Vous vous désabonnez en un clic depuis votre messagerie",
        texte:
          "Le bouton de désabonnement proposé par votre messagerie fonctionne maintenant directement, sans étape supplémentaire.",
      },
      nl: {
        titre: "U schrijft zich met één klik uit vanuit uw mailprogramma",
        texte:
          "De uitschrijfknop die uw mailprogramma toont, werkt nu rechtstreeks, zonder extra stap.",
      },
      en: {
        titre: "You can unsubscribe in one click from your mailbox",
        texte:
          "The unsubscribe button offered by your email service now works directly, with no extra step.",
      },
      de: {
        titre: "Sie melden sich mit einem Klick aus Ihrem Postfach ab",
        texte:
          "Die Abmeldeschaltfläche, die Ihr E-Mail-Programm anbietet, funktioniert jetzt direkt, ohne weiteren Schritt.",
      },
    },
  },
  {
    id: 'dossier-zones-de-revitalisation-urbaine',
    date: '2026-09-24',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Nouveau dossier : les zones de revitalisation urbaine en 2026",
        texte:
          "Un dossier avec cartes et données explique le nouveau périmètre et ce qu'il change, dans les quatre langues.",
      },
      nl: {
        titre: "Nieuw dossier: de zones voor stedelijke herwaardering in 2026",
        texte:
          "Een dossier met kaarten en gegevens legt de nieuwe perimeter uit en wat die verandert, in de vier talen.",
      },
      en: {
        titre: "New dossier: the urban revitalisation zones in 2026",
        texte:
          "A dossier with maps and data explains the new perimeter and what it changes, in all four languages.",
      },
      de: {
        titre: "Neues Dossier: die Zonen für städtische Wiederbelebung 2026",
        texte:
          "Ein Dossier mit Karten und Daten erklärt den neuen Perimeter und was er ändert, in allen vier Sprachen.",
      },
    },
  },
  {
    id: 'dossiers-date-de-verification',
    date: '2026-09-24',
    type: 'nouveau',
    etiquettes: ['transparence', 'fiches-dossiers'],
    textes: {
      fr: {
        titre: "Chaque dossier affiche sa date de dernière vérification",
        texte:
          "Vous voyez quand un dossier a été vérifié pour la dernière fois. Une vérification en retard est signalée comme telle.",
      },
      nl: {
        titre: "Elk dossier toont de datum van de laatste controle",
        texte:
          "U ziet wanneer een dossier voor het laatst gecontroleerd is. Een controle die te laat is, wordt ook zo aangeduid.",
      },
      en: {
        titre: "Each dossier shows the date it was last checked",
        texte:
          "You can see when a dossier was last checked. A check that is overdue is flagged as such.",
      },
      de: {
        titre: "Jedes Dossier zeigt das Datum der letzten Überprüfung",
        texte:
          "Sie sehen, wann ein Dossier zuletzt überprüft wurde. Eine überfällige Überprüfung wird als solche gekennzeichnet.",
      },
    },
  },
  {
    id: 'page-presse-quatre-langues',
    date: '2026-09-24',
    type: 'ameliore',
    etiquettes: ['transparence', 'langues'],
    textes: {
      fr: {
        titre: "Une page presse plus complète, en quatre langues",
        texte:
          "Journalistes, chercheuses et chercheurs y trouvent des chiffres prêts à citer, des textes de présentation du projet et la manière de citer BGM.",
      },
      nl: {
        titre: "Een vollediger perspagina, in vier talen",
        texte:
          "Journalisten en onderzoekers vinden er cijfers die klaar zijn om te citeren, voorstellingsteksten van het project en de manier om BGM te vermelden.",
      },
      en: {
        titre: "A fuller press page, in four languages",
        texte:
          "Journalists and researchers will find figures ready to quote, texts presenting the project and the way to cite BGM.",
      },
      de: {
        titre: "Eine ausführlichere Presseseite, in vier Sprachen",
        texte:
          "Journalistinnen, Journalisten und Forschende finden dort zitierfertige Zahlen, Texte zur Vorstellung des Projekts und die Angaben, wie BGM zu zitieren ist.",
      },
    },
  },
  {
    id: 'mode-sombre-et-alertes-lisibles',
    date: '2026-09-24',
    type: 'ameliore',
    etiquettes: ['accessibilite'],
    textes: {
      fr: {
        titre: "Le mode sombre et les alertes sont plus lisibles",
        texte:
          "Plus aucun texte illisible en mode sombre. La gravité d'une alerte est écrite en toutes lettres, et plus seulement indiquée par une couleur.",
      },
      nl: {
        titre: "De donkere modus en de waarschuwingen zijn beter leesbaar",
        texte:
          "Geen onleesbare tekst meer in de donkere modus. De ernst van een waarschuwing staat voluit geschreven en wordt niet meer alleen met een kleur aangegeven.",
      },
      en: {
        titre: "Dark mode and alerts are easier to read",
        texte:
          "No more unreadable text in dark mode. The severity of an alert is written out in words, and no longer shown by colour alone.",
      },
      de: {
        titre: "Der dunkle Modus und die Warnhinweise sind besser lesbar",
        texte:
          "Kein unlesbarer Text mehr im dunklen Modus. Der Schweregrad eines Warnhinweises steht in Worten da und wird nicht mehr nur durch eine Farbe angezeigt.",
      },
    },
  },
  {
    id: 'petits-plus-2026-09',
    date: '2026-09-24',
    type: 'ameliore',
    etiquettes: ['navigation-recherche', 'fiches-dossiers'],
    textes: {
      fr: {
        titre: "Petits plus de septembre",
        texte:
          "Les pages se chargent plus vite, surtout sur téléphone. Une page introuvable affiche un message clair. L'explication du « paradoxe bruxellois » a été réécrite.",
      },
      nl: {
        titre: "Kleine verbeteringen van september",
        texte:
          "De pagina's laden sneller, vooral op de smartphone. Een pagina die niet bestaat, toont een duidelijke melding. De uitleg over de ‘Brusselse paradox’ is herschreven.",
      },
      en: {
        titre: "Small improvements in September",
        texte:
          "Pages load faster, especially on a phone. A page that cannot be found shows a clear message. The explanation of the ‘Brussels paradox’ has been rewritten.",
      },
      de: {
        titre: "Kleine Verbesserungen im September",
        texte:
          "Die Seiten laden schneller, vor allem auf dem Smartphone. Eine nicht gefundene Seite zeigt eine klare Meldung. Die Erklärung des „Brüsseler Paradoxons“ wurde neu geschrieben.",
      },
    },
  },
  {
    id: 'fiches-de-verification',
    date: '2026-09-21',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Les fiches de vérification sont consultables",
        texte:
          "Vous pouvez lire comment BGM a vérifié certaines affirmations : la question posée, les sources consultées et la conclusion.",
      },
      nl: {
        titre: "De verificatiefiches zijn raadpleegbaar",
        texte:
          "U kunt lezen hoe BGM bepaalde beweringen heeft gecontroleerd: de gestelde vraag, de geraadpleegde bronnen en de conclusie.",
      },
      en: {
        titre: "The verification pages can now be read",
        texte:
          "You can read how BGM checked certain claims: the question asked, the sources consulted and the conclusion.",
      },
      de: {
        titre: "Die Überprüfungen sind einsehbar",
        texte:
          "Sie können nachlesen, wie BGM bestimmte Aussagen überprüft hat: die gestellte Frage, die herangezogenen Quellen und das Ergebnis.",
      },
    },
  },
  {
    id: 'dossiers-sommaire-et-dossiers-lies',
    date: '2026-09-19',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Les dossiers ont un sommaire et des dossiers liés",
        texte:
          "Vous naviguez plus vite dans un long dossier grâce au sommaire, et vous trouvez en bas de page les dossiers qui traitent de sujets proches.",
      },
      nl: {
        titre: "De dossiers hebben een inhoudstafel en verwante dossiers",
        texte:
          "Dankzij de inhoudstafel vindt u sneller uw weg in een lang dossier, en onderaan de pagina staan de dossiers over verwante onderwerpen.",
      },
      en: {
        titre: "Dossiers have a table of contents and related dossiers",
        texte:
          "The table of contents helps you move faster through a long dossier, and at the bottom of the page you find the dossiers on related topics.",
      },
      de: {
        titre: "Die Dossiers haben ein Inhaltsverzeichnis und verwandte Dossiers",
        texte:
          "Dank des Inhaltsverzeichnisses finden Sie sich in einem langen Dossier schneller zurecht, und am Seitenende stehen die Dossiers zu verwandten Themen.",
      },
    },
  },
  {
    id: 'nouvelle-page-d-accueil',
    date: '2026-09-18',
    type: 'ameliore',
    etiquettes: ['navigation-recherche'],
    vedette: true,
    textes: {
      fr: {
        titre: "Une nouvelle page d'accueil",
        texte:
          "L'accueil a été entièrement revu. Vous voyez d'abord ce qui a changé récemment, puis les dossiers, les domaines et les formats à lire.",
      },
      nl: {
        titre: "Een nieuwe startpagina",
        texte:
          "De startpagina is volledig herwerkt. U ziet eerst wat er recent veranderd is, daarna de dossiers, de domeinen en de formats om te lezen.",
      },
      en: {
        titre: "A new home page",
        texte:
          "The home page has been completely reworked. You first see what has changed recently, then the dossiers, the domains and the formats to read.",
      },
      de: {
        titre: "Eine neue Startseite",
        texte:
          "Die Startseite wurde vollständig überarbeitet. Sie sehen zuerst, was sich zuletzt geändert hat, dann die Dossiers, die Bereiche und die Formate zum Lesen.",
      },
    },
  },
  {
    id: 'jeux-quotidiens-sur-le-site',
    date: '2026-09-18',
    type: 'nouveau',
    etiquettes: ['jeux-quiz'],
    textes: {
      fr: {
        titre: "Deux jeux quotidiens se jouent directement sur le site",
        texte:
          "Le Stuut et Amai s'ouvrent dans la page, sans vous envoyer ailleurs. Vous pouvez aussi recevoir le Stuut par e-mail.",
      },
      nl: {
        titre: "Twee dagelijkse spellen speelt u rechtstreeks op de site",
        texte:
          "Het Stuutje en Amai openen in de pagina zelf, zonder u naar een andere site te sturen. U kunt het Stuutje ook per e-mail ontvangen.",
      },
      en: {
        titre: "Two daily games can be played directly on the site",
        texte:
          "Stuut and Amai open within the page, without sending you elsewhere. You can also receive Stuut by email.",
      },
      de: {
        titre: "Zwei tägliche Spiele lassen sich direkt auf der Website spielen",
        texte:
          "Stuut und Amai öffnen sich auf der Seite selbst, ohne Sie woandershin zu schicken. Sie können Stuut auch per E-Mail erhalten.",
      },
    },
  },
  {
    id: 'barometre-des-engagements',
    date: '2026-09-18',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "La page des engagements s'appelle « Baromètre des engagements »",
        texte:
          "Un nom plus clair pour la page qui suit, engagement par engagement, ce que prévoit l'accord de gouvernement et où en est chaque point.",
      },
      nl: {
        titre: "De pagina van de engagementen heet nu ‘Barometer van de engagementen’",
        texte:
          "Een duidelijkere naam voor de pagina die engagement per engagement opvolgt wat het regeerakkoord voorziet en hoe ver elk punt staat.",
      },
      en: {
        titre: "The commitments page is now called ‘Commitments barometer’",
        texte:
          "A clearer name for the page that follows, commitment by commitment, what the government agreement provides for and where each point stands.",
      },
      de: {
        titre: "Die Seite der Verpflichtungen heißt jetzt „Barometer der Verpflichtungen“",
        texte:
          "Ein klarerer Name für die Seite, die Verpflichtung für Verpflichtung verfolgt, was das Regierungsabkommen vorsieht und wie weit jeder Punkt ist.",
      },
    },
  },

  // ── Août 2026 ─────────────────────────────────────────────────
  {
    id: 'budgets-des-dossiers-en-tableau',
    date: '2026-08-27',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers'],
    vedette: true,
    textes: {
      fr: {
        titre: "Les budgets des dossiers se lisent dans un tableau",
        texte:
          "Les montants d'un dossier sont présentés dans un tableau clair, ligne par ligne, au lieu d'un long paragraphe.",
      },
      nl: {
        titre: "De budgetten van de dossiers leest u in een tabel",
        texte:
          "De bedragen van een dossier staan in een duidelijke tabel, lijn per lijn, in plaats van in een lange alinea.",
      },
      en: {
        titre: "Dossier budgets are now shown in a table",
        texte:
          "The amounts in a dossier are presented in a clear table, line by line, instead of a long paragraph.",
      },
      de: {
        titre: "Die Budgets der Dossiers stehen jetzt in einer Tabelle",
        texte:
          "Die Beträge eines Dossiers werden in einer übersichtlichen Tabelle dargestellt, Zeile für Zeile, statt in einem langen Absatz.",
      },
    },
  },
  {
    id: 'menu-et-recherche-sur-tous-les-telephones',
    date: '2026-08-07',
    type: 'corrige',
    etiquettes: ['navigation-recherche'],
    textes: {
      fr: {
        titre: "Le menu et la recherche fonctionnent sur tous les téléphones",
        texte:
          "Sur certains navigateurs mobiles, le menu et la recherche ne s'ouvraient pas. C'est réparé.",
      },
      nl: {
        titre: "Het menu en de zoekfunctie werken op alle smartphones",
        texte:
          "In sommige mobiele browsers gingen het menu en de zoekfunctie niet open. Dat is hersteld.",
      },
      en: {
        titre: "The menu and search work on all phones",
        texte: "In some mobile browsers, the menu and search would not open. This is fixed.",
      },
      de: {
        titre: "Menü und Suche funktionieren auf allen Smartphones",
        texte:
          "In einigen mobilen Browsern ließen sich Menü und Suche nicht öffnen. Das ist behoben.",
      },
    },
  },
  {
    id: 'contrastes-clair-et-sombre',
    date: '2026-08-07',
    type: 'ameliore',
    etiquettes: ['accessibilite'],
    textes: {
      fr: {
        titre: "Des contrastes conformes en mode clair comme en mode sombre",
        texte:
          "Les couleurs du texte et des fonds ont été revues pour rester lisibles dans les deux modes.",
      },
      nl: {
        titre: "Voldoende contrast in de lichte en in de donkere modus",
        texte:
          "De kleuren van tekst en achtergronden zijn herzien, zodat alles in beide modi leesbaar blijft.",
      },
      en: {
        titre: "Compliant contrast in both light and dark mode",
        texte:
          "The colours of text and backgrounds have been reviewed so that everything stays readable in both modes.",
      },
      de: {
        titre: "Ausreichende Kontraste im hellen und im dunklen Modus",
        texte:
          "Die Farben von Text und Hintergründen wurden überarbeitet, damit alles in beiden Modi lesbar bleibt.",
      },
    },
  },
  {
    id: 'quiz-suit-les-mises-a-jour',
    date: '2026-08-05',
    type: 'ameliore',
    etiquettes: ['jeux-quiz'],
    textes: {
      fr: {
        titre: "Le quiz suit les mises à jour des fiches",
        texte:
          "Quand une fiche change, les questions du quiz qui en dépendent sont revues. Vous ne jouez pas avec des informations dépassées.",
      },
      nl: {
        titre: "De quiz volgt de updates van de fiches",
        texte:
          "Wanneer een fiche verandert, worden de quizvragen die ervan afhangen herzien. U speelt niet met verouderde informatie.",
      },
      en: {
        titre: "The quiz keeps up with page updates",
        texte:
          "When a page changes, the quiz questions that depend on it are reviewed. You do not play with outdated information.",
      },
      de: {
        titre: "Das Quiz folgt den Aktualisierungen der Seiten",
        texte:
          "Wenn sich eine Seite ändert, werden die davon abhängigen Quizfragen überarbeitet. Sie spielen nicht mit veralteten Informationen.",
      },
    },
  },
  {
    id: 'petits-plus-2026-08',
    date: '2026-08-05',
    type: 'ameliore',
    etiquettes: ['digest-magazine', 'vie-privee'],
    textes: {
      fr: {
        titre: "Petits plus d'août",
        texte:
          "Le digest indique dans votre langue quand un texte a été traduit automatiquement. Les mentions légales décrivent l'hébergement, les jeux et le rôle de l'intelligence artificielle.",
      },
      nl: {
        titre: "Kleine verbeteringen van augustus",
        texte:
          "De digest vermeldt in uw taal wanneer een tekst automatisch vertaald is. De juridische vermeldingen beschrijven de hosting, de spellen en de rol van artificiële intelligentie.",
      },
      en: {
        titre: "Small improvements in August",
        texte:
          "The digest tells you in your language when a text has been translated automatically. The legal notice describes the hosting, the games and the role of artificial intelligence.",
      },
      de: {
        titre: "Kleine Verbesserungen im August",
        texte:
          "Der Digest weist in Ihrer Sprache darauf hin, wenn ein Text automatisch übersetzt wurde. Das Impressum beschreibt das Hosting, die Spiele und die Rolle der künstlichen Intelligenz.",
      },
    },
  },

  // ── Juillet 2026 ──────────────────────────────────────────────
  {
    id: 'bandeau-mis-a-jour',
    date: '2026-07-24',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers', 'transparence'],
    vedette: true,
    textes: {
      fr: {
        titre: "Un bandeau « mis à jour » sur toutes les fiches",
        texte:
          "Quand une fiche vient de changer, un bandeau vous dit ce qui a changé et quand. Un lien mène à l'historique complet de la fiche.",
      },
      nl: {
        titre: "Een banner ‘bijgewerkt’ op alle fiches",
        texte:
          "Wanneer een fiche pas veranderd is, vertelt een banner u wat er veranderd is en wanneer. Een link leidt naar de volledige geschiedenis van de fiche.",
      },
      en: {
        titre: "An ‘updated’ banner on every page",
        texte:
          "When a page has just changed, a banner tells you what changed and when. A link leads to the full history of the page.",
      },
      de: {
        titre: "Ein Hinweis „aktualisiert“ auf allen Seiten",
        texte:
          "Wenn sich eine Seite gerade geändert hat, zeigt Ihnen ein Hinweis, was sich geändert hat und wann. Ein Link führt zum vollständigen Verlauf der Seite.",
      },
    },
  },
  {
    id: 'petits-plus-2026-07',
    date: '2026-07-20',
    type: 'corrige',
    etiquettes: ['assistant', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Petits plus de juillet",
        texte:
          "L'assistant se rouvre tout seul après un paiement. Les boutons de don mensuel mènent au bon montant. Le filtre de l'historique des mises à jour se réinitialise d'un clic.",
      },
      nl: {
        titre: "Kleine verbeteringen van juli",
        texte:
          "De assistent gaat vanzelf weer open na een betaling. De knoppen voor een maandelijkse gift leiden naar het juiste bedrag. De filter van de wijzigingsgeschiedenis zet u met één klik terug.",
      },
      en: {
        titre: "Small improvements in July",
        texte:
          "The assistant reopens by itself after a payment. The monthly donation buttons lead to the right amount. The filter on the update history resets in one click.",
      },
      de: {
        titre: "Kleine Verbesserungen im Juli",
        texte:
          "Der Assistent öffnet sich nach einer Zahlung von selbst wieder. Die Schaltflächen für die monatliche Spende führen zum richtigen Betrag. Der Filter des Änderungsverlaufs lässt sich mit einem Klick zurücksetzen.",
      },
    },
  },
  {
    id: 'propre-serveur-en-allemagne',
    date: '2026-07-19',
    type: 'ameliore',
    etiquettes: ['vie-privee', 'transparence'],
    textes: {
      fr: {
        titre: "BGM tourne sur son propre serveur, en Allemagne",
        texte:
          "Le site est maintenant hébergé sur un serveur géré par BGM, situé en Allemagne. La politique de confidentialité décrit qui traite quoi.",
      },
      nl: {
        titre: "BGM draait op een eigen server, in Duitsland",
        texte:
          "De site wordt nu gehost op een server die BGM zelf beheert en die in Duitsland staat. Het privacybeleid beschrijft wie wat verwerkt.",
      },
      en: {
        titre: "BGM runs on its own server, in Germany",
        texte:
          "The site is now hosted on a server managed by BGM and located in Germany. The privacy policy describes who processes what.",
      },
      de: {
        titre: "BGM läuft auf einem eigenen Server in Deutschland",
        texte:
          "Die Website wird jetzt auf einem von BGM verwalteten Server in Deutschland gehostet. Die Datenschutzrichtlinie beschreibt, wer was verarbeitet.",
      },
    },
  },

  // ── Juin 2026 ─────────────────────────────────────────────────
  {
    id: 'digest-et-magazine-sur-l-accueil',
    date: '2026-06-29',
    type: 'nouveau',
    etiquettes: ['digest-magazine', 'langues'],
    vedette: true,
    textes: {
      fr: {
        titre: "Le digest et le magazine sont mis en avant sur l'accueil",
        texte:
          "Depuis l'accueil, vous ouvrez le dernier digest dans chacune des langues disponibles, ainsi que le dernier magazine.",
      },
      nl: {
        titre: "De digest en het magazine staan in de kijker op de startpagina",
        texte:
          "Vanaf de startpagina opent u de laatste digest in elk van de beschikbare talen, en ook het laatste magazine.",
      },
      en: {
        titre: "The digest and the magazine are featured on the home page",
        texte:
          "From the home page, you can open the latest digest in each of the available languages, as well as the latest magazine.",
      },
      de: {
        titre: "Der Digest und das Magazin stehen auf der Startseite im Vordergrund",
        texte:
          "Von der Startseite aus öffnen Sie den neuesten Digest in jeder verfügbaren Sprache sowie das neueste Magazin.",
      },
    },
  },
  {
    id: 'digest-redessine',
    date: '2026-06-29',
    type: 'ameliore',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Un digest redessiné",
        texte:
          "Le digest du lundi a une nouvelle présentation : un sujet en tête, puis les autres mises à jour à égalité, et le chiffre de la semaine.",
      },
      nl: {
        titre: "Een hertekende digest",
        texte:
          "De digest van maandag heeft een nieuwe opmaak: één onderwerp bovenaan, daarna de andere updates op gelijke voet, en het cijfer van de week.",
      },
      en: {
        titre: "A redesigned digest",
        texte:
          "The Monday digest has a new layout: one story at the top, then the other updates on an equal footing, and the figure of the week.",
      },
      de: {
        titre: "Ein neu gestalteter Digest",
        texte:
          "Der Digest am Montag hat ein neues Erscheinungsbild: ein Thema an der Spitze, danach die übrigen Aktualisierungen gleichrangig, dazu die Zahl der Woche.",
      },
    },
  },
  {
    id: 'questions-reponses-dans-les-dossiers',
    date: '2026-06-17',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Des questions-réponses dans les dossiers",
        texte:
          "Les dossiers se terminent par une série de questions courantes avec des réponses courtes et sourcées.",
      },
      nl: {
        titre: "Vragen en antwoorden in de dossiers",
        texte:
          "De dossiers eindigen met een reeks veelgestelde vragen, met korte antwoorden en hun bronnen.",
      },
      en: {
        titre: "Questions and answers in the dossiers",
        texte:
          "Dossiers end with a series of common questions, with short answers and their sources.",
      },
      de: {
        titre: "Fragen und Antworten in den Dossiers",
        texte:
          "Die Dossiers enden mit einer Reihe häufiger Fragen, mit kurzen Antworten und ihren Quellen.",
      },
    },
  },

  // ── Mai 2026 ──────────────────────────────────────────────────
  {
    id: 'e-mails-lisibles-sur-telephone',
    date: '2026-05-26',
    type: 'corrige',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Les e-mails s'affichent correctement sur téléphone",
        texte:
          "Le digest s'affichait mal sur certains téléphones. Les couleurs et la mise en page sont corrigées.",
      },
      nl: {
        titre: "De e-mails worden correct weergegeven op de smartphone",
        texte:
          "De digest werd op sommige smartphones slecht weergegeven. De kleuren en de opmaak zijn gecorrigeerd.",
      },
      en: {
        titre: "Emails display correctly on a phone",
        texte:
          "The digest did not display well on some phones. The colours and the layout have been corrected.",
      },
      de: {
        titre: "Die E-Mails werden auf dem Smartphone korrekt angezeigt",
        texte:
          "Der Digest wurde auf einigen Smartphones fehlerhaft dargestellt. Farben und Layout sind korrigiert.",
      },
    },
  },
  {
    id: 'nouveaux-sujets-urbanisme-mobilite',
    date: '2026-05-07',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "De nouveaux sujets en urbanisme et en mobilité",
        texte: "Les fiches Urbanisme et Mobilité suivent maintenant plusieurs projets de quartier.",
      },
      nl: {
        titre: "Nieuwe onderwerpen in stedenbouw en mobiliteit",
        texte: "De fiches Stedenbouw en Mobiliteit volgen nu verschillende wijkprojecten op.",
      },
      en: {
        titre: "New topics in urban planning and mobility",
        texte: "The Urban planning and Mobility pages now follow several neighbourhood projects.",
      },
      de: {
        titre: "Neue Themen in Stadtplanung und Mobilität",
        texte: "Die Seiten Stadtplanung und Mobilität verfolgen jetzt mehrere Projekte in den Vierteln.",
      },
    },
  },

  // ── Avril 2026 ────────────────────────────────────────────────
  {
    id: 'dossiers-culture-et-statut-bim',
    date: '2026-04-29',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Deux nouveaux dossiers : où loge la culture bruxelloise, et le statut BIM",
        texte:
          "Un dossier sur les lieux qui accueillent la culture à Bruxelles, et un dossier sur le statut qui ouvre droit à des soins moins chers.",
      },
      nl: {
        titre: "Twee nieuwe dossiers: waar de Brusselse cultuur onderdak vindt, en het statuut van de verhoogde tegemoetkoming",
        texte:
          "Een dossier over de plaatsen waar cultuur in Brussel onderdak vindt, en een dossier over het statuut dat recht geeft op goedkopere zorg.",
      },
      en: {
        titre: "Two new dossiers: where Brussels culture is housed, and the increased reimbursement status",
        texte:
          "One dossier on the venues that host culture in Brussels, and one on the status that gives access to cheaper healthcare.",
      },
      de: {
        titre: "Zwei neue Dossiers: wo die Brüsseler Kultur unterkommt, und der Status der erhöhten Kostenerstattung",
        texte:
          "Ein Dossier über die Orte, an denen Kultur in Brüssel stattfindet, und ein Dossier über den Status, der Anspruch auf günstigere Gesundheitsversorgung gibt.",
      },
    },
  },
  {
    id: 'premier-numero-du-magazine',
    date: '2026-04-27',
    type: 'nouveau',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Le premier numéro du magazine",
        texte:
          "Chaque semaine, un magazine reprend les sujets marquants sous une forme plus visuelle que le digest.",
      },
      nl: {
        titre: "Het eerste nummer van het magazine",
        texte:
          "Elke week brengt een magazine de belangrijkste onderwerpen in een visuelere vorm dan de digest.",
      },
      en: {
        titre: "The first issue of the magazine",
        texte:
          "Each week, a magazine presents the main stories in a more visual form than the digest.",
      },
      de: {
        titre: "Die erste Ausgabe des Magazins",
        texte:
          "Jede Woche greift ein Magazin die wichtigsten Themen in einer visuelleren Form auf als der Digest.",
      },
    },
  },
  {
    id: 'assistant-repond-a-vos-questions',
    date: '2026-04-22',
    type: 'nouveau',
    etiquettes: ['assistant'],
    textes: {
      fr: {
        titre: "Un assistant répond à vos questions",
        texte:
          "Vous pouvez poser une question en langage courant. L'assistant répond à partir des contenus du site et vous indique les pages à lire.",
      },
      nl: {
        titre: "Een assistent beantwoordt uw vragen",
        texte:
          "U kunt een vraag stellen in gewone taal. De assistent antwoordt op basis van de inhoud van de site en wijst u de pagina's aan om te lezen.",
      },
      en: {
        titre: "An assistant answers your questions",
        texte:
          "You can ask a question in everyday language. The assistant answers from the content of the site and points you to the pages to read.",
      },
      de: {
        titre: "Ein Assistent beantwortet Ihre Fragen",
        texte:
          "Sie können eine Frage in Alltagssprache stellen. Der Assistent antwortet auf Grundlage der Inhalte der Website und nennt Ihnen die Seiten zum Weiterlesen.",
      },
    },
  },
  {
    id: 'petits-plus-2026-04',
    date: '2026-04-12',
    type: 'ameliore',
    etiquettes: ['jeux-quiz'],
    textes: {
      fr: {
        titre: "Petits plus d'avril",
        texte:
          "Dans le quiz, les réponses changent de place à chaque partie, la progression est plus visible et vous pouvez partager votre score.",
      },
      nl: {
        titre: "Kleine verbeteringen van april",
        texte:
          "In de quiz wisselen de antwoorden bij elke ronde van plaats, is de voortgang beter zichtbaar en kunt u uw score delen.",
      },
      en: {
        titre: "Small improvements in April",
        texte:
          "In the quiz, the answers change position in each game, progress is more visible and you can share your score.",
      },
      de: {
        titre: "Kleine Verbesserungen im April",
        texte:
          "Im Quiz wechseln die Antworten bei jeder Runde ihren Platz, der Fortschritt ist besser sichtbar und Sie können Ihr Ergebnis teilen.",
      },
    },
  },
  {
    id: 'quiz-sur-bruxelles',
    date: '2026-04-11',
    type: 'nouveau',
    etiquettes: ['jeux-quiz', 'langues'],
    vedette: true,
    textes: {
      fr: {
        titre: "Un quiz pour tester vos connaissances sur Bruxelles",
        texte:
          "Vous pouvez maintenant jouer à un quiz sur la gouvernance bruxelloise, dans les quatre langues. Chaque réponse est expliquée.",
      },
      nl: {
        titre: "Een quiz om uw kennis over Brussel te testen",
        texte:
          "U kunt nu een quiz spelen over het Brusselse bestuur, in de vier talen. Elk antwoord wordt uitgelegd.",
      },
      en: {
        titre: "A quiz to test your knowledge of Brussels",
        texte:
          "You can now play a quiz on Brussels governance, in all four languages. Every answer is explained.",
      },
      de: {
        titre: "Ein Quiz, um Ihr Wissen über Brüssel zu testen",
        texte:
          "Sie können jetzt ein Quiz über die Brüsseler Regierungsführung spielen, in allen vier Sprachen. Jede Antwort wird erklärt.",
      },
    },
  },

  // ── Mars 2026 ─────────────────────────────────────────────────
  {
    id: 'petits-plus-2026-03',
    date: '2026-03-27',
    type: 'corrige',
    etiquettes: ['navigation-recherche', 'accessibilite'],
    textes: {
      fr: {
        titre: "Petits plus de mars",
        texte:
          "La recherche couvre à nouveau tout le site. Plusieurs obstacles à la navigation au clavier et à la lecture d'écran ont été levés.",
      },
      nl: {
        titre: "Kleine verbeteringen van maart",
        texte:
          "De zoekfunctie doorzoekt opnieuw de hele site. Verschillende hindernissen voor wie met het toetsenbord of een schermlezer navigeert, zijn weggewerkt.",
      },
      en: {
        titre: "Small improvements in March",
        texte:
          "Search covers the whole site again. Several obstacles to keyboard navigation and screen readers have been removed.",
      },
      de: {
        titre: "Kleine Verbesserungen im März",
        texte:
          "Die Suche erfasst wieder die gesamte Website. Mehrere Hürden für die Bedienung mit der Tastatur und mit Screenreadern wurden beseitigt.",
      },
    },
  },
  {
    id: 'precommande-du-livre',
    date: '2026-03-26',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Une page pour précommander le livre « La Lasagne »",
        texte:
          "Vous pouvez précommander le livre qui prolonge le travail de BGM sur les institutions bruxelloises.",
      },
      nl: {
        titre: "Een pagina om het boek ‘La Lasagne’ vooraf te bestellen",
        texte:
          "U kunt het boek dat het werk van BGM over de Brusselse instellingen voortzet, vooraf bestellen.",
      },
      en: {
        titre: "A page to pre-order the book ‘La Lasagne’",
        texte:
          "You can pre-order the book that extends the work of BGM on the Brussels institutions.",
      },
      de: {
        titre: "Eine Seite zur Vorbestellung des Buches „La Lasagne“",
        texte:
          "Sie können das Buch vorbestellen, das die Arbeit von BGM zu den Brüsseler Institutionen fortführt.",
      },
    },
  },
  {
    id: 'barre-d-accessibilite',
    date: '2026-03-24',
    type: 'nouveau',
    etiquettes: ['accessibilite'],
    vedette: true,
    textes: {
      fr: {
        titre: "Mode sombre, taille du texte, lecture à voix haute",
        texte:
          "Une barre d'accessibilité vous permet de passer en mode sombre, d'agrandir le texte, de renforcer les contrastes et de faire lire la page à voix haute.",
      },
      nl: {
        titre: "Donkere modus, tekstgrootte, voorlezen",
        texte:
          "Met een toegankelijkheidsbalk schakelt u over naar de donkere modus, vergroot u de tekst, versterkt u het contrast en laat u de pagina voorlezen.",
      },
      en: {
        titre: "Dark mode, text size, read aloud",
        texte:
          "An accessibility bar lets you switch to dark mode, enlarge the text, increase the contrast and have the page read aloud.",
      },
      de: {
        titre: "Dunkler Modus, Schriftgröße, Vorlesen",
        texte:
          "Über eine Leiste für Barrierefreiheit wechseln Sie in den dunklen Modus, vergrößern den Text, verstärken die Kontraste und lassen sich die Seite vorlesen.",
      },
    },
  },
  {
    id: 'soutenir-bgm',
    date: '2026-03-16',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Vous pouvez soutenir BGM",
        texte:
          "Une page explique comment le projet est financé et vous permet de faire un don, une fois ou chaque mois.",
      },
      nl: {
        titre: "U kunt BGM steunen",
        texte:
          "Een pagina legt uit hoe het project gefinancierd wordt en laat u een gift doen, eenmalig of elke maand.",
      },
      en: {
        titre: "You can support BGM",
        texte:
          "A page explains how the project is funded and lets you make a donation, once or every month.",
      },
      de: {
        titre: "Sie können BGM unterstützen",
        texte:
          "Eine Seite erklärt, wie das Projekt finanziert wird, und ermöglicht Ihnen eine Spende, einmalig oder jeden Monat.",
      },
    },
  },
  {
    id: 'engagements-historique-des-statuts',
    date: '2026-03-13',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Le suivi des engagements montre leur évolution",
        texte:
          "Pour chaque engagement de l'accord de gouvernement, vous voyez l'historique des changements de statut et une ligne du temps.",
      },
      nl: {
        titre: "De opvolging van de engagementen toont hun evolutie",
        texte:
          "Voor elk engagement uit het regeerakkoord ziet u de geschiedenis van de statuswijzigingen en een tijdlijn.",
      },
      en: {
        titre: "The commitments tracker shows how they evolve",
        texte:
          "For each commitment in the government agreement, you see the history of status changes and a timeline.",
      },
      de: {
        titre: "Die Verfolgung der Verpflichtungen zeigt ihre Entwicklung",
        texte:
          "Für jede Verpflichtung des Regierungsabkommens sehen Sie den Verlauf der Statusänderungen und eine Zeitleiste.",
      },
    },
  },
  {
    id: 'langue-du-navigateur',
    date: '2026-03-08',
    type: 'ameliore',
    etiquettes: ['langues'],
    textes: {
      fr: {
        titre: "Le site s'ouvre dans la langue de votre navigateur",
        texte:
          "À votre première visite, BGM choisit le français, le néerlandais, l'anglais ou l'allemand selon les réglages de votre navigateur.",
      },
      nl: {
        titre: "De site opent in de taal van uw browser",
        texte:
          "Bij uw eerste bezoek kiest BGM Frans, Nederlands, Engels of Duits volgens de instellingen van uw browser.",
      },
      en: {
        titre: "The site opens in the language of your browser",
        texte:
          "On your first visit, BGM chooses French, Dutch, English or German according to your browser settings.",
      },
      de: {
        titre: "Die Website öffnet sich in der Sprache Ihres Browsers",
        texte:
          "Bei Ihrem ersten Besuch wählt BGM Französisch, Niederländisch, Englisch oder Deutsch entsprechend den Einstellungen Ihres Browsers.",
      },
    },
  },
  {
    id: 'dossiers-transition-economique-et-plan-securite',
    date: '2026-03-03',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Deux nouveaux dossiers : transition économique et plan sécurité",
        texte: "Deux sujets s'ajoutent aux dossiers, dans les quatre langues.",
      },
      nl: {
        titre: "Twee nieuwe dossiers: economische transitie en veiligheidsplan",
        texte: "Twee onderwerpen komen bij de dossiers, in de vier talen.",
      },
      en: {
        titre: "Two new dossiers: economic transition and the security plan",
        texte: "Two topics join the dossiers, in all four languages.",
      },
      de: {
        titre: "Zwei neue Dossiers: wirtschaftlicher Wandel und Sicherheitsplan",
        texte: "Zwei Themen kommen zu den Dossiers hinzu, in allen vier Sprachen.",
      },
    },
  },

  // ── Février 2026 ──────────────────────────────────────────────
  {
    id: 'petits-plus-2026-02',
    date: '2026-02-28',
    type: 'ameliore',
    etiquettes: ['accessibilite', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Petits plus de février",
        texte:
          "Un menu plus clair sur téléphone, des pages qui s'impriment proprement, et une première série de corrections d'accessibilité : contrastes, navigation au clavier, titres.",
      },
      nl: {
        titre: "Kleine verbeteringen van februari",
        texte:
          "Een duidelijker menu op de smartphone, pagina's die netjes afgedrukt worden, en een eerste reeks verbeteringen voor de toegankelijkheid: contrast, toetsenbordnavigatie, titels.",
      },
      en: {
        titre: "Small improvements in February",
        texte:
          "A clearer menu on a phone, pages that print cleanly, and a first series of accessibility fixes: contrast, keyboard navigation, headings.",
      },
      de: {
        titre: "Kleine Verbesserungen im Februar",
        texte:
          "Ein klareres Menü auf dem Smartphone, Seiten, die sich sauber drucken lassen, und eine erste Reihe von Korrekturen für die Barrierefreiheit: Kontraste, Tastaturbedienung, Überschriften.",
      },
    },
  },
  {
    id: 'page-presse',
    date: '2026-02-27',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Une page presse",
        texte: "Vous y trouvez les articles et les médias qui citent BGM.",
      },
      nl: {
        titre: "Een perspagina",
        texte: "U vindt er de artikels en de media die BGM vermelden.",
      },
      en: {
        titre: "A press page",
        texte: "There you will find the articles and media that cite BGM.",
      },
      de: {
        titre: "Eine Presseseite",
        texte: "Dort finden Sie die Artikel und Medien, die BGM zitieren.",
      },
    },
  },
  {
    id: 'fiches-plus-faciles-a-parcourir',
    date: '2026-02-26',
    type: 'ameliore',
    etiquettes: ['fiches-dossiers', 'navigation-recherche'],
    textes: {
      fr: {
        titre: "Des fiches plus faciles à parcourir",
        texte:
          "Les fiches commencent par l'essentiel et proposent un sommaire. Le contexte plus ancien est rangé dans des pages d'archives.",
      },
      nl: {
        titre: "Fiches die vlotter te doorlopen zijn",
        texte:
          "De fiches beginnen met de kern en bieden een inhoudstafel. De oudere context staat in archiefpagina's.",
      },
      en: {
        titre: "Pages that are easier to browse",
        texte:
          "Pages start with the essentials and offer a table of contents. Older context is kept in archive pages.",
      },
      de: {
        titre: "Seiten, die sich leichter überblicken lassen",
        texte:
          "Die Seiten beginnen mit dem Wesentlichen und bieten ein Inhaltsverzeichnis. Älterer Kontext ist in Archivseiten abgelegt.",
      },
    },
  },
  {
    id: 'partager-et-citer-une-fiche',
    date: '2026-02-23',
    type: 'ameliore',
    etiquettes: ['navigation-recherche'],
    textes: {
      fr: {
        titre: "Partager et citer une fiche",
        texte:
          "Vous pouvez partager une fiche en deux clics et copier une citation prête à l'emploi pour un article ou un travail de recherche.",
      },
      nl: {
        titre: "Een fiche delen en citeren",
        texte:
          "U kunt een fiche in twee klikken delen en een kant-en-klare bronvermelding kopiëren voor een artikel of een onderzoekswerk.",
      },
      en: {
        titre: "Share and cite a page",
        texte:
          "You can share a page in two clicks and copy a ready-made citation for an article or a piece of research.",
      },
      de: {
        titre: "Eine Seite teilen und zitieren",
        texte:
          "Sie können eine Seite mit zwei Klicks teilen und eine fertige Zitierangabe für einen Artikel oder eine Forschungsarbeit kopieren.",
      },
    },
  },
  {
    id: 'domaines-urbanisme-numerique-enseignement',
    date: '2026-02-22',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Trois nouveaux domaines : urbanisme, numérique et enseignement",
        texte:
          "BGM suit trois domaines de plus. Des étiquettes vous aident à repérer les thèmes de chaque fiche.",
      },
      nl: {
        titre: "Drie nieuwe domeinen: stedenbouw, digitalisering en onderwijs",
        texte:
          "BGM volgt drie domeinen meer. Labels helpen u om de thema's van elke fiche te herkennen.",
      },
      en: {
        titre: "Three new domains: urban planning, digital and education",
        texte:
          "BGM follows three more domains. Tags help you spot the topics of each page.",
      },
      de: {
        titre: "Drei neue Bereiche: Stadtplanung, Digitales und Bildung",
        texte:
          "BGM verfolgt drei weitere Bereiche. Schlagwörter helfen Ihnen, die Themen jeder Seite zu erkennen.",
      },
    },
  },
  {
    id: 'radar-signaux-a-suivre',
    date: '2026-02-19',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Le Radar : les signaux à suivre",
        texte:
          "Une page liste les sujets que BGM surveille et qui pourraient bientôt faire bouger une fiche.",
      },
      nl: {
        titre: "De Radar: de signalen om te volgen",
        texte:
          "Een pagina toont de onderwerpen die BGM in het oog houdt en die binnenkort een fiche kunnen doen bewegen.",
      },
      en: {
        titre: "The Radar: signals to watch",
        texte:
          "A page lists the topics that BGM is watching and that could soon lead to a change on a page.",
      },
      de: {
        titre: "Das Radar: Signale im Blick",
        texte:
          "Eine Seite listet die Themen auf, die BGM beobachtet und die bald zu einer Änderung auf einer Seite führen könnten.",
      },
    },
  },
  {
    id: 'comprendre-les-institutions',
    date: '2026-02-16',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Comprendre les institutions bruxelloises",
        texte:
          "Une série de pages explique qui décide quoi à Bruxelles : la Région, les commissions communautaires, les Communautés et le niveau fédéral.",
      },
      nl: {
        titre: "De Brusselse instellingen begrijpen",
        texte:
          "Een reeks pagina's legt uit wie waarover beslist in Brussel: het Gewest, de gemeenschapscommissies, de Gemeenschappen en het federale niveau.",
      },
      en: {
        titre: "Understanding the Brussels institutions",
        texte:
          "A series of pages explains who decides what in Brussels: the Region, the community commissions, the Communities and the federal level.",
      },
      de: {
        titre: "Die Brüsseler Institutionen verstehen",
        texte:
          "Eine Reihe von Seiten erklärt, wer in Brüssel worüber entscheidet: die Region, die Gemeinschaftskommissionen, die Gemeinschaften und die föderale Ebene.",
      },
    },
  },
  {
    id: 'digest-sur-le-web-en-douze-langues',
    date: '2026-02-15',
    type: 'nouveau',
    etiquettes: ['digest-magazine', 'langues'],
    textes: {
      fr: {
        titre: "Le digest se lit aussi sur le web, en plusieurs langues",
        texte:
          "Chaque digest a sa page web. Il part par e-mail dans les quatre langues du site et se lit en ligne dans douze langues.",
      },
      nl: {
        titre: "De digest is ook op het web te lezen, in verschillende talen",
        texte:
          "Elke digest heeft zijn eigen webpagina. Hij wordt per e-mail verstuurd in de vier talen van de site en is online te lezen in twaalf talen.",
      },
      en: {
        titre: "The digest can also be read on the web, in several languages",
        texte:
          "Each digest has its own web page. It is sent by email in the four languages of the site and can be read online in twelve languages.",
      },
      de: {
        titre: "Der Digest lässt sich auch im Web lesen, in mehreren Sprachen",
        texte:
          "Jeder Digest hat seine eigene Webseite. Er wird per E-Mail in den vier Sprachen der Website verschickt und ist online in zwölf Sprachen zu lesen.",
      },
    },
  },
  {
    id: 'tableau-de-bord-des-engagements',
    date: '2026-02-14',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Un tableau de bord des engagements de l'accord de gouvernement",
        texte:
          "Vous pouvez suivre, engagement par engagement, ce que prévoit l'accord de gouvernement bruxellois et où en est chaque point.",
      },
      nl: {
        titre: "Een dashboard van de engagementen uit het regeerakkoord",
        texte:
          "U kunt engagement per engagement volgen wat het Brusselse regeerakkoord voorziet en hoe ver elk punt staat.",
      },
      en: {
        titre: "A dashboard of the commitments in the government agreement",
        texte:
          "You can follow, commitment by commitment, what the Brussels government agreement provides for and where each point stands.",
      },
      de: {
        titre: "Eine Übersicht der Verpflichtungen des Regierungsabkommens",
        texte:
          "Sie können Verpflichtung für Verpflichtung verfolgen, was das Brüsseler Regierungsabkommen vorsieht und wie weit jeder Punkt ist.",
      },
    },
  },
  {
    id: 'fiches-des-19-communes',
    date: '2026-02-12',
    type: 'nouveau',
    etiquettes: ['communes'],
    textes: {
      fr: {
        titre: "Les 19 communes ont leur fiche",
        texte:
          "Chaque commune bruxelloise a maintenant sa page, dans les quatre langues. Vous pouvez vous abonner aux mises à jour de la vôtre.",
      },
      nl: {
        titre: "De 19 gemeenten hebben hun fiche",
        texte:
          "Elke Brusselse gemeente heeft nu haar eigen pagina, in de vier talen. U kunt zich abonneren op de updates van uw gemeente.",
      },
      en: {
        titre: "All 19 municipalities have their own page",
        texte:
          "Each Brussels municipality now has its own page, in all four languages. You can subscribe to updates for yours.",
      },
      de: {
        titre: "Die 19 Gemeinden haben ihre eigene Seite",
        texte:
          "Jede Brüsseler Gemeinde hat jetzt ihre eigene Seite, in allen vier Sprachen. Sie können die Aktualisierungen Ihrer Gemeinde abonnieren.",
      },
    },
  },
  {
    id: 'dossiers-transversaux',
    date: '2026-02-12',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Des dossiers pour les sujets qui traversent plusieurs domaines",
        texte:
          "Les dossiers rassemblent, sur un sujet précis, les faits, les chiffres et les sources dispersés entre plusieurs domaines.",
      },
      nl: {
        titre: "Dossiers voor onderwerpen die meerdere domeinen raken",
        texte:
          "De dossiers brengen over één welbepaald onderwerp de feiten, de cijfers en de bronnen samen die over verschillende domeinen verspreid zijn.",
      },
      en: {
        titre: "Dossiers for topics that cut across several domains",
        texte:
          "Dossiers bring together, on one specific topic, the facts, figures and sources that are spread across several domains.",
      },
      de: {
        titre: "Dossiers für Themen, die mehrere Bereiche betreffen",
        texte:
          "Die Dossiers bündeln zu einem bestimmten Thema die Fakten, Zahlen und Quellen, die über mehrere Bereiche verteilt sind.",
      },
    },
  },
  {
    id: 'digest-hebdomadaire-par-e-mail',
    date: '2026-02-10',
    type: 'nouveau',
    etiquettes: ['digest-magazine'],
    textes: {
      fr: {
        titre: "Un digest par e-mail chaque semaine, sur les thèmes que vous choisissez",
        texte:
          "Vous pouvez vous abonner, choisir vos thèmes et modifier vos préférences à tout moment. Vous recevez un résumé de ce qui a changé.",
      },
      nl: {
        titre: "Elke week een digest per e-mail, over de thema's die u kiest",
        texte:
          "U kunt zich abonneren, uw thema's kiezen en uw voorkeuren op elk moment aanpassen. U krijgt een samenvatting van wat er veranderd is.",
      },
      en: {
        titre: "A weekly digest by email, on the topics you choose",
        texte:
          "You can subscribe, choose your topics and change your preferences at any time. You receive a summary of what has changed.",
      },
      de: {
        titre: "Jede Woche ein Digest per E-Mail, zu den Themen Ihrer Wahl",
        texte:
          "Sie können abonnieren, Ihre Themen auswählen und Ihre Einstellungen jederzeit ändern. Sie erhalten eine Zusammenfassung dessen, was sich geändert hat.",
      },
    },
  },
  {
    id: 'historique-public-des-mises-a-jour',
    date: '2026-02-10',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "L'historique des mises à jour est public",
        texte:
          "Chaque modification d'une fiche est notée sur une page que tout le monde peut consulter.",
      },
      nl: {
        titre: "De geschiedenis van de wijzigingen is openbaar",
        texte: "Elke wijziging aan een fiche wordt genoteerd op een pagina die iedereen kan raadplegen.",
      },
      en: {
        titre: "The update history is public",
        texte: "Every change to a page is recorded on a page that anyone can consult.",
      },
      de: {
        titre: "Der Änderungsverlauf ist öffentlich",
        texte:
          "Jede Änderung an einer Seite wird auf einer Seite festgehalten, die alle einsehen können.",
      },
    },
  },
  {
    id: 'lancement-en-quatre-langues',
    date: '2026-02-08',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers', 'langues'],
    vedette: true,
    textes: {
      fr: {
        titre: "Brussels Governance Monitor est en ligne, en quatre langues",
        texte:
          "BGM ouvre avec des fiches par domaine, en français, néerlandais, anglais et allemand. Chaque fait renvoie à sa source.",
      },
      nl: {
        titre: "Brussels Governance Monitor staat online, in vier talen",
        texte:
          "BGM gaat van start met fiches per domein, in het Frans, het Nederlands, het Engels en het Duits. Elk feit verwijst naar zijn bron.",
      },
      en: {
        titre: "Brussels Governance Monitor is online, in four languages",
        texte:
          "BGM opens with pages by domain, in French, Dutch, English and German. Every fact links to its source.",
      },
      de: {
        titre: "Brussels Governance Monitor ist online, in vier Sprachen",
        texte:
          "BGM startet mit Seiten zu jedem Bereich, auf Französisch, Niederländisch, Englisch und Deutsch. Jede Tatsache verweist auf ihre Quelle.",
      },
    },
  },
  {
    id: 'page-donnees',
    date: '2026-02-08',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "Les chiffres de chaque fiche sont réunis sur une page Données",
        texte:
          "Vous retrouvez tous les indicateurs dans un tableau, avec leur source, et vous pouvez les télécharger. La liste des sources consultées par BGM y est publique.",
      },
      nl: {
        titre: "De cijfers van elke fiche staan samen op een pagina Gegevens",
        texte:
          "U vindt alle indicatoren in een tabel, met hun bron, en u kunt ze downloaden. De lijst van de bronnen die BGM raadpleegt, is er openbaar.",
      },
      en: {
        titre: "The figures from every page are gathered on a Data page",
        texte:
          "You find all the indicators in one table, with their source, and you can download them. The list of sources consulted by BGM is public there.",
      },
      de: {
        titre: "Die Zahlen aller Seiten sind auf einer Seite Daten versammelt",
        texte:
          "Sie finden alle Indikatoren in einer Tabelle, mit ihrer Quelle, und können sie herunterladen. Die Liste der von BGM ausgewerteten Quellen ist dort öffentlich.",
      },
    },
  },
  {
    id: 'chronologie-glossaire-faq-recherche',
    date: '2026-02-08',
    type: 'nouveau',
    etiquettes: ['navigation-recherche'],
    textes: {
      fr: {
        titre: "Chronologie, glossaire, questions fréquentes et recherche",
        texte:
          "Quatre outils pour vous repérer : une ligne du temps, un lexique des termes institutionnels, des réponses aux questions courantes et une recherche sur tout le site.",
      },
      nl: {
        titre: "Chronologie, woordenlijst, veelgestelde vragen en zoekfunctie",
        texte:
          "Vier hulpmiddelen om uw weg te vinden: een tijdlijn, een woordenlijst met institutionele termen, antwoorden op veelgestelde vragen en een zoekfunctie voor de hele site.",
      },
      en: {
        titre: "Timeline, glossary, frequently asked questions and search",
        texte:
          "Four tools to help you find your way: a timeline, a glossary of institutional terms, answers to common questions and a search across the whole site.",
      },
      de: {
        titre: "Chronologie, Glossar, häufige Fragen und Suche",
        texte:
          "Vier Hilfsmittel zur Orientierung: eine Zeitleiste, ein Glossar der institutionellen Begriffe, Antworten auf häufige Fragen und eine Suche über die gesamte Website.",
      },
    },
  },
  {
    id: 'secteurs-et-comparaisons',
    date: '2026-02-08',
    type: 'nouveau',
    etiquettes: ['fiches-dossiers'],
    textes: {
      fr: {
        titre: "Fiches par secteur et comparaisons avec d'autres villes",
        texte:
          "Vous pouvez lire la situation secteur par secteur, et comparer Bruxelles à d'autres régions et capitales à partir de données publiques.",
      },
      nl: {
        titre: "Fiches per sector en vergelijkingen met andere steden",
        texte:
          "U kunt de situatie sector per sector lezen, en Brussel vergelijken met andere gewesten en hoofdsteden op basis van openbare gegevens.",
      },
      en: {
        titre: "Pages by sector and comparisons with other cities",
        texte:
          "You can read the situation sector by sector, and compare Brussels with other regions and capitals using public data.",
      },
      de: {
        titre: "Seiten nach Sektor und Vergleiche mit anderen Städten",
        texte:
          "Sie können die Lage Sektor für Sektor nachlesen und Brüssel anhand öffentlicher Daten mit anderen Regionen und Hauptstädten vergleichen.",
      },
    },
  },
  {
    id: 'methode-publique',
    date: '2026-02-08',
    type: 'nouveau',
    etiquettes: ['transparence'],
    textes: {
      fr: {
        titre: "La méthode de BGM est publique",
        texte:
          "Des pages expliquent comment les informations sont vérifiées, comment lire une fiche et quelles règles éditoriales s'appliquent.",
      },
      nl: {
        titre: "De methode van BGM is openbaar",
        texte:
          "Pagina's leggen uit hoe de informatie gecontroleerd wordt, hoe u een fiche leest en welke redactionele regels gelden.",
      },
      en: {
        titre: "The BGM method is public",
        texte:
          "Pages explain how information is checked, how to read a page and which editorial rules apply.",
      },
      de: {
        titre: "Die Methode von BGM ist öffentlich",
        texte:
          "Seiten erklären, wie die Informationen überprüft werden, wie eine Seite zu lesen ist und welche redaktionellen Regeln gelten.",
      },
    },
  },
];

// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/** Textes de la page Bruxelles Espresso, dans les quatre langues du site. */
import type { Locale } from '@/i18n/routing';

/** Textes du lecteur, passés tels quels aux composants clients. */
export type TextesLecteur = {
  question: string; ecouterCourt: string; pause: string; reprendre: string; reecouter: string; attente: string; reculer: string;
  duree: string; reste: string; erreur: string; aEcouter: string; enCours: string; ecoute: string;
  /** Langue de la voix, si ce n'est pas celle de la page. */
  langue: string;
};

type Textes = {
  titre: string; titreSeo: string; description: string; chapeau: string;
  /** Langue du podcast, dite d'emblée hors du français. L'allemand ne laisse attendre aucune version allemande (Zoltán, 17/12/2026). */
  avisLangue: string;
  lancement: string; bientot: string; panne: string;
  ecouterBande: string; ecouterJour: string; ecouterDernier: string; bandeAnnonce: string; abonner: string; lecteur: TextesLecteur;
  gorgeesTitre: string; gorgees: { titre: string; texte: string }[];
  comptoirTitre: string; comptoirIntro: string; plusAnciens: string; details: string;
  transcription: string; automatique: string; sources: string; savoirPlus: string; pageEpisode: string; langueAudio: Record<string, string>;
  quiTitre: string; qui: string; recetteTitre: string; recette: string[];
  commandeTitre: string; commande: string; proposer: string;
  faqTitre: string; faq: { q: string; r: string }[];
};

export const TEXTES: Record<Locale, Textes> = {
  fr: {
    titre: 'Bruxelles Espresso',
    titreSeo: 'Bruxelles Espresso, le podcast de 90\u00a0secondes sur Bruxelles',
    description: 'Du lundi au vendredi, un sujet bruxellois expliqué en 90\u00a0secondes\u00a0: un fait, ce qu’il change pour vous, et ce qu’il faut surveiller. Avec ses sources.',
    chapeau: '90\u00a0secondes pour comprendre Bruxelles. Du lundi au vendredi.',
    avisLangue: '',
    lancement: 'Premier épisode le lundi 11\u00a0janvier 2027',
    bientot: 'Le premier épisode arrive bientôt.',
    panne: 'Les épisodes ne peuvent pas s’afficher pour le moment.',
    ecouterBande: 'Écouter la bande-annonce',
    ecouterJour: 'Écouter l’épisode du jour',
    ecouterDernier: 'Écouter le dernier épisode',
    bandeAnnonce: 'La bande-annonce',
    abonner: 'S’abonner, c’est gratuit',
    lecteur: {
      question: 'Qui décide quoi à Bruxelles\u00a0?', ecouterCourt: 'Écouter', pause: 'Mettre en pause', reprendre: 'Reprendre', reecouter: 'Réécouter',
      attente: 'Un instant…', reculer: 'Reculer de 10\u00a0secondes', duree: '{s}\u00a0secondes', reste: 'Reste {t}',
      erreur: 'Le son ne se charge pas. Réessayez dans un instant, ou écoutez dans votre application.',
      aEcouter: 'À écouter', enCours: 'En cours', ecoute: 'Écouté', langue: '',
    },
    gorgeesTitre: 'Un sujet. Trois gorgées.',
    gorgees: [
      { titre: 'Un fait.', texte: 'Ce qui s’est passé ou ce qui a été décidé, avec la date et la source.' },
      { titre: 'Ce qu’il change pour vous.', texte: 'Les conséquences concrètes, quand on habite, travaille ou étudie à Bruxelles.' },
      { titre: 'Ce qu’il faut surveiller.', texte: 'La prochaine étape, et qui doit la franchir.' },
    ],
    comptoirTitre: 'Au comptoir',
    comptoirIntro: 'Les derniers épisodes, avec leur transcription et leurs sources.',
    plusAnciens: 'Voir les épisodes plus anciens',
    details: 'Transcription et sources',
    transcription: 'Lire la transcription', automatique: 'Traduction automatique de l’épisode original.', sources: 'Sources', savoirPlus: 'Sur BGM', pageEpisode: 'Page de l’épisode',
    langueAudio: { fr: 'audio en français', nl: 'audio en néerlandais', en: 'audio en anglais' },
    quiTitre: 'Qui parle\u00a0?',
    qui: 'Je suis Zoltán Jánosi, fondateur de Brussels Governance Monitor. J’explique un sujet bruxellois à la fois, avec ses sources et sans prendre parti.',
    recetteTitre: 'La recette',
    recette: [
      'Chaque matin, une IA parcourt des sources publiques et les contenus de BGM, puis propose trois sujets.',
      'J’en choisis un et je relis, adapte et corrige le texte.',
      'J’enregistre. C’est ma voix, jamais une voix de synthèse.',
      'Rien n’est publié sans ma validation. Les sources accompagnent chaque épisode.',
    ],
    commandeTitre: 'Qu’est-ce qu’on vous sert\u00a0?',
    commande: 'Un sujet bruxellois que vous aimeriez enfin comprendre\u00a0? Écrivez-moi. Je lis tout.',
    proposer: 'Proposer un sujet',
    faqTitre: 'Questions fréquentes',
    faq: [
      { q: 'C’est vraiment 90\u00a0secondes\u00a0?', r: 'À peu près. Comptez une à deux minutes, générique compris.' },
      { q: 'Dans quelle langue\u00a0?', r: 'Le podcast est en français. Une transcription traduite automatiquement est proposée en néerlandais, en anglais et en allemand quand elle est disponible.' },
      { q: 'Je ne peux pas écouter le son.', r: 'Chaque épisode a sa page, avec sa transcription complète.' },
      { q: 'J’ai repéré une erreur.', r: 'Écrivez à contact@brusselsgovernance.be. Le son d’un épisode publié ne change plus.' },
    ],
  },
  nl: {
    titre: 'Bruxelles Espresso',
    titreSeo: 'Bruxelles Espresso, de podcast van 90\u00a0seconden over Brussel',
    description: 'Van maandag tot vrijdag een Brussels onderwerp in 90\u00a0seconden: een feit, wat het voor u verandert en wat u in het oog moet houden. Met bronnen.',
    chapeau: '90\u00a0seconden om Brussel te begrijpen. Van maandag tot vrijdag.',
    avisLangue: 'De podcast start in het Frans.',
    lancement: 'Eerste aflevering op maandag 11\u00a0januari 2027',
    bientot: 'De eerste aflevering komt eraan.',
    panne: 'De afleveringen kunnen momenteel niet worden getoond.',
    ecouterBande: 'De trailer beluisteren',
    ecouterJour: 'De aflevering van vandaag beluisteren',
    ecouterDernier: 'De laatste aflevering beluisteren',
    bandeAnnonce: 'De trailer',
    abonner: 'Abonneren is gratis',
    lecteur: {
      question: 'Wie beslist wat in Brussel?', ecouterCourt: 'Beluisteren', pause: 'Pauzeren', reprendre: 'Hervatten', reecouter: 'Opnieuw beluisteren',
      attente: 'Een ogenblik…', reculer: '10\u00a0seconden terug', duree: '{s}\u00a0seconden', reste: 'Nog {t}',
      erreur: 'Het geluid laadt niet. Probeer het zo meteen opnieuw, of luister in uw app.',
      aEcouter: 'Te beluisteren', enCours: 'Bezig', ecoute: 'Beluisterd', langue: 'audio in het Frans',
    },
    gorgeesTitre: 'Eén onderwerp. Drie slokken.',
    gorgees: [
      { titre: 'Een feit.', texte: 'Wat er gebeurd of beslist is, met de datum en de bron.' },
      { titre: 'Wat het voor u verandert.', texte: 'De concrete gevolgen als u in Brussel woont, werkt of studeert.' },
      { titre: 'Wat u in het oog moet houden.', texte: 'De volgende stap, en wie die moet zetten.' },
    ],
    comptoirTitre: 'Aan de toog',
    comptoirIntro: 'De laatste afleveringen, met hun transcriptie en hun bronnen.',
    plusAnciens: 'Oudere afleveringen tonen',
    details: 'Transcriptie en bronnen',
    transcription: 'Transcriptie lezen', automatique: 'Automatische vertaling van de oorspronkelijke aflevering.', sources: 'Bronnen', savoirPlus: 'Op BGM', pageEpisode: 'Pagina van de aflevering (in het Frans)',
    langueAudio: { fr: 'audio in het Frans', nl: 'audio in het Nederlands', en: 'audio in het Engels' },
    quiTitre: 'Wie spreekt er?',
    qui: 'Ik ben Zoltán Jánosi, oprichter van Brussels Governance Monitor. Ik leg telkens één Brussels onderwerp uit, met bronnen en zonder partij te kiezen.',
    recetteTitre: 'Het recept',
    recette: [
      'Elke ochtend doorzoekt een AI openbare bronnen en de inhoud van BGM, en stelt dan drie onderwerpen voor.',
      'Ik kies er één, lees de tekst na, pas hem aan en verbeter hem.',
      'Ik neem op. Het is mijn stem, nooit een synthetische stem.',
      'Niets wordt gepubliceerd zonder mijn goedkeuring. Bij elke aflevering staan de bronnen.',
    ],
    commandeTitre: 'Wat mag het zijn?',
    commande: 'Een Brussels onderwerp dat u eindelijk wilt begrijpen? Schrijf mij. Ik lees alles.',
    proposer: 'Een onderwerp voorstellen',
    faqTitre: 'Veelgestelde vragen',
    faq: [
      { q: 'Duurt het echt 90\u00a0seconden?', r: 'Ongeveer. Reken op één tot twee minuten, begin- en eindtune inbegrepen.' },
      { q: 'In welke taal?', r: 'De podcast start in het Frans. Een automatisch vertaalde transcriptie is er in het Nederlands, het Engels en het Duits wanneer ze beschikbaar is.' },
      { q: 'Ik kan het geluid niet beluisteren.', r: 'Elke recente aflevering heeft haar volledige transcriptie op deze pagina. Voor oudere afleveringen staat de Franse transcriptie op de pagina van de aflevering.' },
      { q: 'Ik heb een fout gezien.', r: 'Schrijf naar contact@brusselsgovernance.be. Het geluid van een gepubliceerde aflevering verandert niet meer.' },
    ],
  },
  en: {
    titre: 'Bruxelles Espresso',
    titreSeo: 'Bruxelles Espresso, the 90-second podcast about Brussels',
    description: 'Monday to Friday, one Brussels issue explained in 90\u00a0seconds: a fact, what it changes for you, and what to watch. With its sources.',
    chapeau: '90\u00a0seconds to understand Brussels. Monday to Friday.',
    avisLangue: 'The podcast is launching in French.',
    lancement: 'First episode on Monday 11\u00a0January 2027',
    bientot: 'The first episode is coming soon.',
    panne: 'Episodes cannot be displayed right now.',
    ecouterBande: 'Play the trailer',
    ecouterJour: 'Play today’s episode',
    ecouterDernier: 'Play the latest episode',
    bandeAnnonce: 'The trailer',
    abonner: 'Subscribe, it’s free',
    lecteur: {
      question: 'Who decides what in Brussels?', ecouterCourt: 'Play', pause: 'Pause', reprendre: 'Resume', reecouter: 'Play again',
      attente: 'One moment…', reculer: 'Back 10\u00a0seconds', duree: '{s}\u00a0seconds', reste: '{t} left',
      erreur: 'The audio is not loading. Try again in a moment, or listen in your app.',
      aEcouter: 'Not played yet', enCours: 'In progress', ecoute: 'Played', langue: 'audio in French',
    },
    gorgeesTitre: 'One issue. Three sips.',
    gorgees: [
      { titre: 'A fact.', texte: 'What happened or what was decided, with the date and the source.' },
      { titre: 'What it changes for you.', texte: 'The practical consequences if you live, work or study in Brussels.' },
      { titre: 'What to watch.', texte: 'The next step, and who has to take it.' },
    ],
    comptoirTitre: 'At the counter',
    comptoirIntro: 'The latest episodes, with their transcript and their sources.',
    plusAnciens: 'Show older episodes',
    details: 'Transcript and sources',
    transcription: 'Read the transcript', automatique: 'Automatic translation of the original episode.', sources: 'Sources', savoirPlus: 'On BGM', pageEpisode: 'Episode page (in French)',
    langueAudio: { fr: 'audio in French', nl: 'audio in Dutch', en: 'audio in English' },
    quiTitre: 'Who is speaking?',
    qui: 'I am Zoltán Jánosi, founder of Brussels Governance Monitor. I explain one Brussels issue at a time, with sources and without taking sides.',
    recetteTitre: 'The recipe',
    recette: [
      'Every morning, an AI goes through public sources and BGM content, then suggests three topics.',
      'I choose one, then review, adapt and correct the text.',
      'I record it. It is my voice, never a synthetic one.',
      'Nothing is published without my approval. Every episode comes with its sources.',
    ],
    commandeTitre: 'What can we get you?',
    commande: 'A Brussels issue you would finally like to understand? Write to me. I read everything.',
    proposer: 'Suggest a topic',
    faqTitre: 'Frequently asked questions',
    faq: [
      { q: 'Is it really 90\u00a0seconds?', r: 'More or less. Allow one to two minutes, including the intro and outro.' },
      { q: 'In which language?', r: 'The podcast is launching in French. An automatically translated transcript is offered in Dutch, English and German when it is available.' },
      { q: 'I cannot listen to the audio.', r: 'Every recent episode has its full transcript on this page. For older ones, the French transcript is on the episode page.' },
      { q: 'I have spotted an error.', r: 'Write to contact@brusselsgovernance.be. The audio of a published episode no longer changes.' },
    ],
  },
  de: {
    titre: 'Bruxelles Espresso',
    titreSeo: 'Bruxelles Espresso, der 90-Sekunden-Podcast über Brüssel',
    description: 'Von Montag bis Freitag ein Brüsseler Thema in 90\u00a0Sekunden: eine Tatsache, was sie für Sie ändert und was zu beobachten ist. Mit Quellen.',
    chapeau: '90\u00a0Sekunden, um Brüssel zu verstehen. Von Montag bis Freitag.',
    avisLangue: 'Der Podcast ist auf Französisch.',
    lancement: 'Erste Folge am Montag, dem 11.\u00a0Januar 2027',
    bientot: 'Die erste Folge erscheint in Kürze.',
    panne: 'Die Folgen können derzeit nicht angezeigt werden.',
    ecouterBande: 'Trailer anhören',
    ecouterJour: 'Folge des Tages anhören',
    ecouterDernier: 'Neueste Folge anhören',
    bandeAnnonce: 'Der Trailer',
    abonner: 'Abonnieren ist kostenlos',
    lecteur: {
      question: 'Wer entscheidet was in Brüssel?', ecouterCourt: 'Anhören', pause: 'Pausieren', reprendre: 'Fortsetzen', reecouter: 'Noch einmal anhören',
      attente: 'Einen Moment…', reculer: '10\u00a0Sekunden zurück', duree: '{s}\u00a0Sekunden', reste: 'Noch {t}',
      erreur: 'Der Ton wird nicht geladen. Versuchen Sie es gleich noch einmal, oder hören Sie in Ihrer App.',
      aEcouter: 'Noch nicht gehört', enCours: 'Angefangen', ecoute: 'Gehört', langue: 'Audio auf Französisch',
    },
    gorgeesTitre: 'Ein Thema. Drei Schlucke.',
    gorgees: [
      { titre: 'Eine Tatsache.', texte: 'Was geschehen ist oder entschieden wurde, mit Datum und Quelle.' },
      { titre: 'Was sie für Sie ändert.', texte: 'Die konkreten Folgen, wenn Sie in Brüssel wohnen, arbeiten oder studieren.' },
      { titre: 'Was zu beobachten ist.', texte: 'Der nächste Schritt, und wer ihn gehen muss.' },
    ],
    comptoirTitre: 'An der Theke',
    comptoirIntro: 'Die neuesten Folgen, mit Transkript und Quellen.',
    plusAnciens: 'Ältere Folgen anzeigen',
    details: 'Transkript und Quellen',
    transcription: 'Transkript lesen', automatique: 'Automatische Übersetzung der Originalfolge.', sources: 'Quellen', savoirPlus: 'Auf BGM', pageEpisode: 'Seite der Folge (auf Französisch)',
    langueAudio: { fr: 'Audio auf Französisch', nl: 'Audio auf Niederländisch', en: 'Audio auf Englisch' },
    quiTitre: 'Wer spricht?',
    qui: 'Ich bin Zoltán Jánosi, Gründer von Brussels Governance Monitor. Ich erkläre jeweils ein Brüsseler Thema, mit Quellen und ohne Partei zu ergreifen.',
    recetteTitre: 'Das Rezept',
    recette: [
      'Jeden Morgen durchsucht eine KI öffentliche Quellen und die Inhalte von BGM und schlägt dann drei Themen vor.',
      'Ich wähle eines aus und prüfe, überarbeite und korrigiere den Text.',
      'Ich nehme auf. Es ist meine Stimme, nie eine synthetische.',
      'Nichts wird ohne meine Freigabe veröffentlicht. Zu jeder Folge gehören die Quellen.',
    ],
    commandeTitre: 'Was darf es sein?',
    commande: 'Ein Brüsseler Thema, das Sie endlich verstehen möchten? Schreiben Sie mir. Ich lese alles.',
    proposer: 'Thema vorschlagen',
    faqTitre: 'Häufige Fragen',
    faq: [
      { q: 'Sind es wirklich 90\u00a0Sekunden?', r: 'Ungefähr. Rechnen Sie mit ein bis zwei Minuten, einschließlich Vor- und Abspann.' },
      { q: 'In welcher Sprache?', r: 'Der Podcast ist auf Französisch. Ein automatisch übersetztes Transkript gibt es auf Niederländisch, Englisch und Deutsch, wenn es verfügbar ist.' },
      { q: 'Ich kann den Ton nicht hören.', r: 'Jede neuere Folge hat ihr vollständiges Transkript auf dieser Seite. Bei älteren steht das französische Transkript auf der Seite der Folge.' },
      { q: 'Ich habe einen Fehler entdeckt.', r: 'Schreiben Sie an contact@brusselsgovernance.be. Der Ton einer veröffentlichten Folge ändert sich nicht mehr.' },
    ],
  },
};

/** Textes de la page d'un épisode : elle n'existe qu'en français. */
export const TEXTES_EPISODE = {
  ecouter: 'Écouter l’épisode', transcription: 'La transcription', precedent: 'Épisode précédent', suivant: 'Épisode suivant', tous: 'Tous les épisodes',
  script: 'Texte préparé pour l’épisode : il peut différer un peu de ce qui est dit.',
  erreur: `Une erreur\u00a0? Écrivez à`,
} as const;

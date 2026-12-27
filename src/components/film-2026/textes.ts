// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Textes du film et de la fleur, dans les quatre langues. Hors de messages/*.json
 * pour ne pas alourdir la charge de chaque page : le navigateur ne les reçoit
 * qu'avec le composant. `transcription` reprend, écran par écran, ce que le film
 * affiche (dépôt bgm-2026, src/i18n.ts) : c'est son équivalent texte (WCAG 1.2.1).
 */
import type { LangueFilm, ThemeFleur } from '@/lib/film-2026/film';

export interface TextesFilm {
  titre: string;
  fermer: string;
  lire: string;
  pause: string;
  activerSon: string;
  couperSon: string;
  /** Va à la question, sans attendre la fin du film. */
  passer: string;
  /** Même bouton, quand la personne a déjà répondu. */
  continuer: string;
  lireTexte: string;
  masquerTexte: string;
  transcription: string[];
  question: string;
  consigne: string;
  themes: Record<ThemeFleur, string>;
  motTitre: string;
  motAide: string;
  email: string;
  emailAide: string;
  citer: string;
  confidentialite: string;
  confidentialiteLien: string;
  envoyer: string;
  envoi: string;
  erreur: string;
  merci: string;
  soutien: string;
  donUnique: string;
  donMensuel: string;
  parMois: string;
  nouvelOnglet: string;
  dossiers: string;
  digest: string;
  partager: string;
  copie: string;
  bilan: string;
  fleurRevoir: string;
  fleurReprendre: string;
  fleurRepondre: string;
  fleurRetirer: string;
}

export const TEXTES_FILM: Record<LangueFilm, TextesFilm> = {
  fr: {
    titre: '2026 en une minute',
    fermer: 'Retour au site',
    lire: 'Lire le film',
    pause: 'Mettre en pause',
    activerSon: 'Activer le son',
    couperSon: 'Couper le son',
    passer: 'Choisir un sujet pour 2027',
    continuer: 'Continuer',
    lireTexte: 'Lire le texte du film',
    masquerTexte: 'Masquer le texte',
    transcription: [
      'Depuis les élections du 9 juin 2024, Bruxelles attend un nouveau gouvernement. 613 jours.',
      '12 février : un accord de gouvernement.',
      '14 février 2026 : un gouvernement prête serment.',
      'Février, mobilité : le métro 3 est gelé pour dix ans.',
      'Mars, budget : 957 millions d’euros de déficit au budget 2026.',
      'Juin, canicule : 38 °C au pic de la vague de chaleur.',
      'Juillet, pompiers : cinq jours de grève au service d’incendie, du 21 au 25.',
      'Octobre, population : 39 habitants de plus en un an.',
      'Octobre, emploi : 100 198 chercheurs d’emploi inscrits.',
      '28 novembre, culture : Kanal ouvre au public.',
      'Décembre, déchets : 34,13 % des déchets municipaux recyclés en 2024. Objectif européen : 55 %.',
      '12 décembre 2026 : le gouvernement fédéral démissionne. Les institutions bruxelloises restent.',
      'En 2026, BGM a publié 45 digests et 36 dossiers, en 4 langues.',
      'Merci aux milliers de visiteurs.',
      'Promis, annoncé, fait : on vérifie ce qui change pour Bruxelles.',
      'On continue en 2027.',
    ],
    question: 'Selon vous, que devons‑nous suivre en 2027 ?',
    consigne: 'Choisissez un sujet.',
    themes: { mobilite: 'Mobilité', logement: 'Logement', budget: 'Budget', emploi: 'Emploi', climat: 'Climat', securite: 'Sécurité', autre: 'Autre' },
    motTitre: 'Un message à ajouter ?',
    motAide: 'Un dossier, une question, un encouragement. Facultatif.',
    email: 'Votre e-mail (facultatif)',
    emailAide: 'Seulement si vous souhaitez une réponse. Il sera effacé après six mois.',
    citer: 'Vous pouvez citer mon message, jamais mon e‑mail',
    confidentialite: 'Votre réponse est gardée sur notre serveur. Rien n’est publié sans votre accord.',
    confidentialiteLien: 'Confidentialité',
    envoyer: 'Envoyer ma réponse',
    envoi: 'Envoi…',
    erreur: 'L’envoi n’a pas abouti. Vous pouvez réessayer.',
    merci: 'Merci. C’est noté.',
    soutien: 'BGM est un projet citoyen bénévole, sans publicité ni subvention. Si vous le trouvez utile, vous pouvez l’aider à continuer.',
    donUnique: 'Soutenir une fois',
    donMensuel: 'Ou chaque mois :',
    parMois: '{n} € par mois',
    nouvelOnglet: '(s’ouvre dans un nouvel onglet)',
    dossiers: 'Explorer les dossiers',
    digest: 'Recevoir le digest',
    partager: 'Partager le film',
    copie: 'Lien copié',
    bilan: 'Voir le bilan 2026',
    fleurRevoir: 'Revoir 2026',
    fleurReprendre: 'Reprendre le film',
    fleurRepondre: 'Choisir un sujet pour 2027',
    fleurRetirer: 'Retirer la fleur',
  },
  nl: {
    titre: '2026 in één minuut',
    fermer: 'Terug naar de site',
    lire: 'Film afspelen',
    pause: 'Pauzeren',
    activerSon: 'Geluid aanzetten',
    couperSon: 'Geluid uitzetten',
    passer: 'Een onderwerp kiezen voor 2027',
    continuer: 'Doorgaan',
    lireTexte: 'Lees de tekst van de film',
    masquerTexte: 'Tekst verbergen',
    transcription: [
      'Sinds de verkiezingen van 9 juni 2024 wacht Brussel op een nieuwe regering. 613 dagen.',
      '12 februari: een regeerakkoord.',
      '14 februari 2026: een regering legt de eed af.',
      'Februari, mobiliteit: metro 3 is voor tien jaar bevroren.',
      'Maart, begroting: 957 miljoen euro tekort op de begroting 2026.',
      'Juni, hittegolf: 38 °C op de piek van de hittegolf.',
      'Juli, brandweer: vijf dagen staking bij de brandweer, van 21 tot 25 juli.',
      'Oktober, bevolking: 39 inwoners meer in één jaar.',
      'Oktober, werk: 100.198 ingeschreven werkzoekenden.',
      '28 november, cultuur: Kanal opent voor het publiek.',
      'December, afval: 34,13 % van het gemeentelijk afval gerecycleerd in 2024. Europees doel: 55 %.',
      '12 december 2026: de federale regering neemt ontslag. De Brusselse instellingen blijven.',
      'In 2026 publiceerde BGM 45 digests en 36 dossiers, in 4 talen.',
      'Dank aan de duizenden bezoekers.',
      'Beloofd, aangekondigd, gedaan: we gaan na wat er verandert voor Brussel.',
      'We gaan door in 2027.',
    ],
    question: 'Wat moeten wij volgens u in 2027 opvolgen?',
    consigne: 'Kies een onderwerp.',
    themes: { mobilite: 'Mobiliteit', logement: 'Wonen', budget: 'Begroting', emploi: 'Werk', climat: 'Klimaat', securite: 'Veiligheid', autre: 'Anders' },
    motTitre: 'Wilt u een bericht toevoegen?',
    motAide: 'Een dossier, een vraag, een aanmoediging. Niet verplicht.',
    email: 'Uw e-mailadres (niet verplicht)',
    emailAide: 'Alleen als u een antwoord wenst. Het wordt na zes maanden gewist.',
    citer: 'U mag mijn bericht citeren, nooit mijn e‑mailadres',
    confidentialite: 'Uw antwoord wordt op onze server bewaard. Er wordt niets gepubliceerd zonder uw toestemming.',
    confidentialiteLien: 'Privacy',
    envoyer: 'Mijn antwoord versturen',
    envoi: 'Versturen…',
    erreur: 'Het versturen is niet gelukt. U kunt het opnieuw proberen.',
    merci: 'Bedankt. Het is genoteerd.',
    soutien: 'BGM is een vrijwillig burgerproject, zonder reclame of subsidies. Vindt u het nuttig, dan kunt u het helpen om door te gaan.',
    donUnique: 'Eenmalig steunen',
    donMensuel: 'Of elke maand:',
    parMois: '€ {n} per maand',
    nouvelOnglet: '(opent in een nieuw tabblad)',
    dossiers: 'De dossiers verkennen',
    digest: 'De digest ontvangen',
    partager: 'De film delen',
    copie: 'Link gekopieerd',
    bilan: 'Bekijk het jaaroverzicht 2026',
    fleurRevoir: '2026 opnieuw bekijken',
    fleurReprendre: 'Film hervatten',
    fleurRepondre: 'Een onderwerp kiezen voor 2027',
    fleurRetirer: 'Bloem verwijderen',
  },
  en: {
    titre: '2026 in one minute',
    fermer: 'Back to the site',
    lire: 'Play the film',
    pause: 'Pause',
    activerSon: 'Turn sound on',
    couperSon: 'Turn sound off',
    passer: 'Choose a topic for 2027',
    continuer: 'Continue',
    lireTexte: 'Read the text of the film',
    masquerTexte: 'Hide the text',
    transcription: [
      'Since the elections of 9 June 2024, Brussels has been waiting for a new government. 613 days.',
      '12 February: a government agreement.',
      '14 February 2026: a government is sworn in.',
      'February, mobility: metro 3 is frozen for ten years.',
      'March, budget: a deficit of 957 million euros in the 2026 budget.',
      'June, heatwave: 38 °C at the peak of the heatwave.',
      'July, fire service: firefighters strike for five days, from 21 to 25 July.',
      'October, population: 39 more residents in one year.',
      'October, employment: 100,198 registered jobseekers.',
      '28 November, culture: Kanal opens to the public.',
      'December, waste: 34.13% of municipal waste recycled in 2024. European target: 55%.',
      '12 December 2026: the federal government resigns. The Brussels institutions remain.',
      'In 2026, BGM published 45 digests and 36 dossiers, in 4 languages.',
      'Thank you to our thousands of visitors.',
      'Promised, announced, done: we check what changes for Brussels.',
      'We carry on in 2027.',
    ],
    question: 'What do you think we should follow in 2027?',
    consigne: 'Choose a topic.',
    themes: { mobilite: 'Mobility', logement: 'Housing', budget: 'Budget', emploi: 'Jobs', climat: 'Climate', securite: 'Security', autre: 'Other' },
    motTitre: 'Would you like to add a message?',
    motAide: 'A topic, a question, a word of encouragement. Optional.',
    email: 'Your email (optional)',
    emailAide: 'Only if you would like a reply. It will be deleted after six months.',
    citer: 'You may quote my message, never my email',
    confidentialite: 'Your answer is kept on our server. Nothing is published without your consent.',
    confidentialiteLien: 'Privacy',
    envoyer: 'Send my answer',
    envoi: 'Sending…',
    erreur: 'Your answer could not be sent. You can try again.',
    merci: 'Thank you. Noted.',
    soutien: 'BGM is a volunteer citizen project, with no advertising and no subsidies. If you find it useful, you can help it carry on.',
    donUnique: 'Support once',
    donMensuel: 'Or every month:',
    parMois: '€{n} per month',
    nouvelOnglet: '(opens in a new tab)',
    dossiers: 'Explore the dossiers',
    digest: 'Get the digest',
    partager: 'Share the film',
    copie: 'Link copied',
    bilan: 'See the 2026 year in review',
    fleurRevoir: 'Watch 2026 again',
    fleurReprendre: 'Resume the film',
    fleurRepondre: 'Choose a topic for 2027',
    fleurRetirer: 'Remove the flower',
  },
  de: {
    titre: '2026 in einer Minute',
    fermer: 'Zurück zur Website',
    lire: 'Film abspielen',
    pause: 'Pause',
    activerSon: 'Ton einschalten',
    couperSon: 'Ton ausschalten',
    passer: 'Ein Thema für 2027 wählen',
    continuer: 'Weiter',
    lireTexte: 'Text des Films lesen',
    masquerTexte: 'Text ausblenden',
    transcription: [
      'Seit den Wahlen vom 9. Juni 2024 wartet Brüssel auf eine neue Regierung. 613 Tage.',
      '12. Februar: ein Regierungsabkommen.',
      '14. Februar 2026: Eine Regierung legt den Eid ab.',
      'Februar, Mobilität: Metro 3 ist für zehn Jahre eingefroren.',
      'März, Haushalt: 957 Millionen Euro Defizit im Haushalt 2026.',
      'Juni, Hitzewelle: 38 °C auf dem Höhepunkt der Hitzewelle.',
      'Juli, Feuerwehr: fünf Tage Streik bei der Feuerwehr, vom 21. bis 25. Juli.',
      'Oktober, Bevölkerung: 39 Einwohner mehr in einem Jahr.',
      'Oktober, Beschäftigung: 100.198 gemeldete Arbeitsuchende.',
      '28. November, Kultur: Kanal öffnet für das Publikum.',
      'Dezember, Abfall: 34,13 % der Siedlungsabfälle 2024 recycelt. Europäisches Ziel: 55 %.',
      '12. Dezember 2026: Die föderale Regierung tritt zurück. Die Brüsseler Institutionen bleiben.',
      '2026 veröffentlichte BGM 45 Digests und 36 Dossiers, in 4 Sprachen.',
      'Danke für Tausende Besuche.',
      'Versprochen, angekündigt, umgesetzt: Wir prüfen, was sich für Brüssel ändert.',
      'Wir machen 2027 weiter.',
    ],
    question: 'Was sollten wir Ihrer Meinung nach 2027 verfolgen?',
    consigne: 'Wählen Sie ein Thema.',
    themes: { mobilite: 'Mobilität', logement: 'Wohnen', budget: 'Haushalt', emploi: 'Arbeit', climat: 'Klima', securite: 'Sicherheit', autre: 'Anderes' },
    motTitre: 'Möchten Sie eine Nachricht hinzufügen?',
    motAide: 'Ein Thema, eine Frage, eine Ermutigung. Freiwillig.',
    email: 'Ihre E-Mail-Adresse (freiwillig)',
    emailAide: 'Nur, wenn Sie eine Antwort wünschen. Sie wird nach sechs Monaten gelöscht.',
    citer: 'Sie dürfen meine Nachricht zitieren, niemals meine E‑Mail-Adresse',
    confidentialite: 'Ihre Antwort wird auf unserem Server gespeichert. Ohne Ihre Zustimmung wird nichts veröffentlicht.',
    confidentialiteLien: 'Datenschutz',
    envoyer: 'Meine Antwort senden',
    envoi: 'Wird gesendet…',
    erreur: 'Das Senden hat nicht geklappt. Sie können es erneut versuchen.',
    merci: 'Danke. Ist notiert.',
    soutien: 'BGM ist ein ehrenamtliches Bürgerprojekt, ohne Werbung und ohne Subventionen. Wenn Sie es nützlich finden, können Sie helfen, dass es weitergeht.',
    donUnique: 'Einmalig unterstützen',
    donMensuel: 'Oder jeden Monat:',
    parMois: '{n} € pro Monat',
    nouvelOnglet: '(öffnet in einem neuen Tab)',
    dossiers: 'Dossiers erkunden',
    digest: 'Den Digest erhalten',
    partager: 'Den Film teilen',
    copie: 'Link kopiert',
    bilan: 'Den Jahresrückblick 2026 ansehen',
    fleurRevoir: '2026 noch einmal ansehen',
    fleurReprendre: 'Film fortsetzen',
    fleurRepondre: 'Ein Thema für 2027 wählen',
    fleurRetirer: 'Blume entfernen',
  },
};

# Ajouter une nouveauté

La page « Nouveautés » (`/fr/nouveautes`, `/nl/nieuw`, `/en/whats-new`, `/de/neuigkeiten`), ses
quatre fils RSS et le bandeau de l'accueil lisent une seule source :
`src/lib/nouveautes/entrees.ts`.

## Quand

À chaque livraison qui change quelque chose pour la personne qui visite le site : une nouvelle
page, un nouvel outil, une amélioration qu'elle peut voir, une panne réparée. Le rappel figure
dans `CONTRIBUTING.md`.

On n'ajoute rien pour l'outillage interne (administration, contrôles, surveillance), ni pour les
mises à jour de contenu au quotidien, qui ont leur page « Mises à jour ». Un ajout de contenu
marquant (nouveau dossier, nouveau domaine) a sa place.

## Proposition automatique

Chaque samedi, le serveur (dépôt privé bgm-ops, workflow « Nouveautés, proposition hebdomadaire »)
relève les PR fusionnées de la semaine, fait rédiger les entrées en quatre langues selon ce
document et ouvre une PR `content/nouveautes-AAAA-MM-JJ`. Rien n'est publié avant la fusion :
relire chaque entrée, choisir la vedette du mois s'il y a lieu, compléter les « Petits plus »
signalés dans la description de la PR. Une PR fermée sans fusion vaut refus.

On peut toujours ajouter une entrée à la main dans sa propre PR : le serveur écarte alors cette
PR de sa proposition.

## Comment

1. Ouvrir `src/lib/nouveautes/entrees.ts`.
2. Ajouter une entrée **en tête** du tableau `ENTREES` :

   ```ts
   {
     id: 'recherche-par-commune',        // ancre publique et identifiant RSS
     date: '2027-01-12',                 // jour de mise en ligne
     type: 'nouveau',                    // nouveau | ameliore | corrige
     etiquettes: ['navigation-recherche', 'communes'], // une ou deux
     vedette: true,                      // facultatif, une par mois au plus
     textes: {
       fr: { titre: '…', texte: '…' },
       nl: { titre: '…', texte: '…' },
       en: { titre: '…', texte: '…' },
       de: { titre: '…', texte: '…' },
     },
   },
   ```

3. Lancer `npx vitest run src/lib/nouveautes`. Le test refuse une entrée mal triée, un `id` en
   double, une langue manquante, deux vedettes le même mois ou un texte interne.

## Règles

- **`id`** : en minuscules, sans accent, avec des tirets. Une fois en ligne, il ne change plus
  jamais, même si le titre est réécrit : des liens et des lecteurs RSS s'en servent.
- **Date dans le futur** : l'entrée reste cachée jusqu'à ce jour-là (heure de Bruxelles), sur la
  page, dans les fils RSS et sur l'accueil. Utile pour préparer une annonce.
- **Petites retouches** : une seule entrée « Petits plus de <mois> » par mois (`id`
  `petits-plus-AAAA-MM`), qu'on complète au fil du mois. Ces entrées n'apparaissent pas dans le
  bandeau de l'accueil.
- **Vedette** : la plus marquante du mois. La plus récente s'affiche dans l'encadré « À la une ».
- **Nouvelle étiquette** : l'ajouter à `ETIQUETTES` dans `entrees.ts` et la nommer dans les quatre
  langues dans `LIBELLES` (`src/lib/nouveautes/index.ts`). Son identifiant apparaît dans l'adresse
  (`?etiquette=`), donc il ne change plus ensuite.

## Style des textes

- Pas technique : ni nom de fichier, ni numéro de version, ni jargon d'atelier, ni nom de
  bibliothèque ou de fournisseur (exception admise : la chaîne WhatsApp), ni chiffre interne.
- Phrases courtes, voix active, le bénéfice d'abord (« Vous pouvez maintenant… »).
- Titre d'une ligne, sans point final. Texte d'une ou deux phrases.
- Rien d'inventé : l'entrée décrit quelque chose de réellement en ligne. En cas de doute, on omet.
- Neutralité : on décrit ce que l'outil permet de suivre, jamais un avis sur un parti, une
  personne élue ou une institution.
- Mêmes entrées et même sens dans les quatre langues : néerlandais de Belgique (« u »), anglais
  britannique, allemand standard (« Sie »).
- Pas de tiret cadratin.

## Où ça s'affiche

| Endroit | Fichier |
|---|---|
| Page, filtres, encadré « À la une » | `src/app/[locale]/whats-new/page.tsx` |
| Fils RSS | `src/app/[locale]/whats-new/rss.xml/route.ts` (adresses traduites dans `next.config.ts`) |
| Bandeau de l'accueil (3 dernières, hors « Petits plus ») | `src/components/bandeau-nouveautes.tsx` |
| Lien du pied de page | `src/components/layout/footer.tsx`, clé `footer.whatsNew` |
| Libellés par langue | `src/lib/nouveautes/index.ts` (`LIBELLES`) |
| Plan du site | `src/app/sitemap.ts` |

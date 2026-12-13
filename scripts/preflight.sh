#!/usr/bin/env bash
# Garde-fou local AVANT push. Miroir des checks CI de content-lint.yml, qui
# sinon ne tombent qu'après coup (et restent rouges sur main) : phrases
# temporelles, sources vides, relecture et unicité des FAQ, chapeau, date du
# changeSummary, titre d'email du changeSummary, sources en double, texte
# d'impact des fiches secteur, changeType cohérent avec le changelog, liens
# internes, schémas des trois fichiers data/ d'une veille (validés sinon au
# seul next build), phrases temporelles et résumés des nouveaux signaux dans
# data/radar.json et data/changelog.json, date des pages /explainers/
# dans messages/*.json, redirection de toute page publiée dont l'URL change,
# le contrôle éditorial des digests hebdomadaires modifiés, et, en
# avertissement non bloquant, les vérifications en retard.
#
# Le contrôle de fraîcheur de l'index Pagefind a été retiré le 2026-09-11 :
# public/pagefind/ n'est plus suivi par git, l'image Docker génère l'index au
# déploiement (la production n'a jamais servi la copie commitée sur Hetzner).
#
# Les checks éditoriaux ne sont PLUS réimplémentés ici : ils viennent de
# scripts/content-lint/lib.sh, source unique partagée avec la CI. Une garde
# recopiée par fichier finit toujours par diverger de son original.
#
# Appelé automatiquement par .githooks/pre-push. Aussi lançable : `npm run preflight`.
# Bypass ponctuel : `SKIP_PREFLIGHT=1 git push`  (ou `git push --no-verify`).
#
# Le check lastModified du CI n'est PAS reproduit ici (faux positifs fréquents sur
# les fixes de lint ; il dispose de son label PR `skip-lastmodified-check`).
set -uo pipefail

[ "${SKIP_PREFLIGHT:-0}" = "1" ] && { echo "preflight: ignoré (SKIP_PREFLIGHT=1)"; exit 0; }

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "preflight: hors dépôt git — skip"; exit 0; }
cd "$ROOT" || exit 0

# shellcheck source=scripts/content-lint/lib.sh
. "$ROOT/scripts/content-lint/lib.sh"

BASE="${PREFLIGHT_BASE:-origin/main}"
git rev-parse --verify -q "$BASE" >/dev/null 2>&1 || { echo "preflight: base '$BASE' introuvable (git fetch ?) — skip"; exit 0; }

RANGE="${BASE}...HEAD"
# core.quotepath=off : un chemin accentué sortirait cité et échappé, donc introuvable.
CHANGED_ALL="$(git -c core.quotepath=off diff --name-only "$RANGE" 2>/dev/null || true)"
[ -z "$CHANGED_ALL" ] && { echo "preflight: aucun changement vs $BASE — OK"; exit 0; }

CHANGED_MDX="$(printf '%s\n' "$CHANGED_ALL" | grep -E '^content/.*\.mdx$' || true)"
CHANGED_QUIZ="$(printf '%s\n' "$CHANGED_ALL" | grep -E '^public/quiz-data-.*\.json$' || true)"
rc=0

# 0) Pools de quiz : mêmes règles éditoriales que les fiches (ils vivent hors
#    de content/, donc le content lint ne les voit pas).
if [ -n "$CHANGED_QUIZ" ]; then
  if ! npx tsx scripts/quiz-lint.ts; then
    echo "❌ quiz-lint a trouvé des erreurs bloquantes"
    rc=1
  fi
fi

# 1) Phrases temporelles relatives (content-integrity Rule 1)
# 2) Sources vides (sources: []) dans les collections sourcées
#    Les deux viennent du module partagé : même code que la CI, au caractère près.
#    check_temporal échoue FERMÉ si temporal-patterns.txt est absent ou vide,
#    là où la copie locale précédente se contentait de sauter le check.
if [ -n "$CHANGED_MDX" ]; then
  printf '%s\n' "$CHANGED_MDX" | check_temporal      || rc=1
  printf '%s\n' "$CHANGED_MDX" | check_empty_sources || rc=1
fi

# 2 bis) FAQ relue sur les fiches republiées, et questions uniques. Même module
#    que la CI (scripts/content-lint/faq-check.ts). SKIP_FAQ_REVIEW=1 suspend la
#    relecture, jamais l'unicité.
if [ -n "$CHANGED_MDX" ]; then
  _faq_list="$(mktemp)"
  printf '%s\n' "$CHANGED_MDX" > "$_faq_list"
  npx tsx scripts/content-lint/faq-check.ts "$_faq_list" || rc=1
  rm -f "$_faq_list"
fi

# 2 ter) Chapeau relu depuis moins de 90 jours et changeSummary daté. Mêmes
#    modules que la CI : le pré-vol se dit miroir de la CI, et ces deux
#    contrôles y manquaient. SKIP_SUMMARY_CHECK=1 suspend le premier (miroir
#    du label skip-summary-check), jamais le second.
if [ -n "$CHANGED_MDX" ]; then
  _cs_list="$(mktemp)"
  printf '%s\n' "$CHANGED_MDX" > "$_cs_list"
  if [ "${SKIP_SUMMARY_CHECK:-0}" != "1" ]; then
    npx tsx scripts/content-lint/summary-freshness.ts "$_cs_list" || rc=1
  else
    echo "SKIP : chapeau (SKIP_SUMMARY_CHECK=1)"
  fi
  npx tsx scripts/content-lint/change-summary-date.ts "$_cs_list" "$BASE" || rc=1
  # Longueur du titre en resultat de recherche. Le max() du schema Velite ne
  # bloque pas (il sort en `info`), et 288 fiches etaient hors budget au 21/09.
  npx tsx scripts/content-lint/title-length.ts "$_cs_list" "$BASE" || rc=1
  # Longueur du chapeau. Meme piege : summary: s.string().max(500) au schema,
  # signale en `info` par Velite qui publie quand meme. Pas d'echappatoire :
  # SKIP_SUMMARY_CHECK suspend la relecture du chapeau, pas sa longueur.
  npx tsx scripts/content-lint/summary-length.ts "$_cs_list" "$BASE" || rc=1
  # Titre d'email et de la barre de l'accueil : première phrase d'un
  # changeSummary nouveau ou réécrit, ni tronquée « … », ni coupée sur une date
  # allemande (« am 19. ») ou dans une parenthèse.
  npx tsx scripts/content-lint/lead-headline.ts "$_cs_list" "$BASE" || rc=1
  # Même URL citée deux fois dans sources: (sans utm_*, fragment, barre finale).
  npx tsx scripts/content-lint/duplicate-sources.ts "$_cs_list" || rc=1
  # Fiches secteur : title, humanImpact et activeMechanisms relus (impactReviewed)
  # depuis moins de 90 jours. SKIP_IMPACT_CHECK=1 : miroir du label skip-impact-check.
  if [ "${SKIP_IMPACT_CHECK:-0}" != "1" ]; then
    npx tsx scripts/content-lint/impact-freshness.ts "$_cs_list" || rc=1
  else
    echo "SKIP : texte d'impact des fiches secteur (SKIP_IMPACT_CHECK=1)"
  fi
  # Fiches domaine : encadrés « Pourquoi ce statut » et « Ce que ça signifie
  # concrètement » relus à chaque republication (statusReviewed).
  # SKIP_STATUS_CHECK=1 : miroir du label skip-status-check.
  if [ "${SKIP_STATUS_CHECK:-0}" != "1" ]; then
    npx tsx scripts/content-lint/status-boxes.ts "$_cs_list" || rc=1
  else
    echo "SKIP : encadrés de statut des fiches domaine (SKIP_STATUS_CHECK=1)"
  fi
  rm -f "$_cs_list"
fi

# 2 ter bis) changeType cohérent avec le changelog, sur tout le dépôt, dès
#    qu'une fiche ou le changelog change. Même fonction que la CI.
if [ -n "$CHANGED_MDX" ] || printf '%s\n' "$CHANGED_ALL" | grep -q '^data/changelog\.json$'; then
  check_change_type || rc=1
fi

# 2 quater) Schémas de data/radar.json, changelog.json, commitments.json :
#    validés sinon au seul next build, donc en CI après le push. Puis, sur les
#    textes ajoutés ou réécrits du radar et du changelog : phrases temporelles
#    relatives, et summary obligatoire des nouveaux signaux. Même fonction que la CI.
if printf '%s\n' "$CHANGED_ALL" | grep -qE '^data/(radar|changelog|commitments)\.json$'; then
  npx tsx scripts/content-lint/data-schemas.ts || rc=1
fi
if printf '%s\n' "$CHANGED_ALL" | grep -qE '^data/(radar|changelog)\.json$'; then
  check_data_texts "$BASE" || rc=1
fi

# 2 quinquies) Liens internes sur le segment de route de leur langue, sur tout le
#    dépôt (hors archives du digest). Relancé aussi quand la table de routage
#    change. Même module que la CI.
if [ -n "$CHANGED_MDX" ] || printf '%s\n' "$CHANGED_ALL" | grep -q '^src/i18n/routing\.ts$'; then
  npx tsx scripts/content-lint/internal-links.ts || rc=1
fi

# 2 quinquies bis) Digest hebdomadaire ajouté ou modifié : complétude des onze
#    langues, liens, entités belges inventées, dates et nombres du français
#    présents dans le changelog ou le radar de la semaine. Même module que la
#    CI. SKIP_DIGEST_FACTS=1 : miroir du label skip-digest-facts.
if printf '%s\n' "$CHANGED_MDX" | grep -q '^content/digest/'; then
  _dg_list="$(mktemp)"
  printf '%s\n' "$CHANGED_MDX" > "$_dg_list"
  npx tsx scripts/content-lint/digest-check.ts "$_dg_list" "$BASE" || rc=1
  rm -f "$_dg_list"
fi

# 2 sexies) Une page /explainers/<slug> n'a pas de lastModified Velite : sa
#    date sert au sitemap depuis EXPLAINER_LAST_MODIFIED (src/lib/explainer-dates.ts),
#    tenue à la main. Constat du 20/09/2026 : la table seedée la veille était
#    déjà fausse un jour après sa création (brussels-overview réécrite sans
#    que la table bouge). Même module que la CI.
if printf '%s\n' "$CHANGED_ALL" | grep -qE '^messages/.*\.json$'; then
  npx tsx scripts/content-lint/explainer-messages-date.ts "$BASE" || rc=1
fi

# 2 septies) Page publiée (dossier, domaine, solution, secteur, comparaison,
#    commune, archive, vérification) dont l'URL change sans redirection
#    permanente. Même fonction que la CI (lib.sh, check_slug_redirects). Le
#    motif suit PAGE_TYPES (src/lib/slug-redirects.ts) : dossiers de contenu,
#    table de routage, pages [slug], toute page.tsx (pages fixes : chemin
#    localisé changé, page supprimée), le matcher du proxy (pages hors
#    [locale]) et le contrôle lui-même.
if printf '%s\n' "$CHANGED_ALL" | grep -qE '^(content/(dossiers|domain-cards|solution-cards|sector-cards|comparison-cards|commune-cards|archive-pages|verifications)/|src/i18n/routing\.ts$|src/lib/(redirects-301|slug-redirects|scrolly-allowlist|content|velite-date|frontmatter)\.ts$|src/app/\[locale\]/[^/]+/\[slug\]/|src/app/.*page\.tsx$|src/proxy\.ts$|scripts/content-lint/slug-redirects\.ts$|next\.config\.ts$)'; then
  check_slug_redirects "$BASE" || rc=1
fi

# 2 octies) Vérifications en retard (échéance du registre, ou lastVerified +
#    intervalle). Tourne à chaque pré-vol, quel que soit le fichier modifié :
#    le retard vient du temps qui passe. AVERTISSEMENT, jamais bloquant ;
#    seule une date illisible ou future bloque. Même fonction que la CI.
check_verification_overdue || rc=1

# 2 nonies) Alerte du haut de page (data/a-la-une.json) : rappel au 28e jour,
#    jamais bloquant. Même fonction que la CI.
check_alerte_age || rc=1

if [ "$rc" != 0 ]; then
  echo ""
  echo "preflight a bloqué le push. Corrige les points ci-dessus,"
  echo "ou bypass ponctuel : SKIP_PREFLIGHT=1 git push   (ou git push --no-verify)"
else
  echo "preflight: OK (content-lint)"
fi
exit "$rc"

#!/usr/bin/env bash
# Usage: run.sh <base_ref>   (ex: run.sh origin/main)
# Le caller doit avoir fetché base_ref (CI: fetch-depth 0 ; preflight: git fetch).
# Diff trois-points (merge-base) ; ne linte que les .mdx de content/ modifiés,
# sauf le contrôle des URL publiées, qui compare toujours tout l'ensemble.
# SKIP_LASTMODIFIED=1 désactive le check lastModified (miroir du label PR).
set -uo pipefail
BASE_REF="${1:?usage: run.sh <base_ref>}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/content-lint/lib.sh
. "$DIR/lib.sh"

rc=0

# URL des pages publiées et redirections permanentes. Tourne AVANT le filtre
# des .mdx : une PR qui ne touche que src/lib/redirects-301.ts, routing.ts ou
# la liste des vues immersives peut elle aussi casser une URL publique.
check_slug_redirects "$BASE_REF" || rc=1

# Vérifications en retard : sur tout le dépôt, avant le filtre des .mdx (une
# échéance se dépasse sans qu'aucun fichier change). Avertissement non
# bloquant ; seule une date illisible ou future fait échouer.
check_verification_overdue || rc=1
check_alerte_age || rc=1

# changeType cohérent avec le changelog, sur tout le dépôt ; puis textes ajoutés
# ou réécrits de data/radar.json et data/changelog.json. Avant le filtre des
# .mdx : une veille modifie aussi, voire seulement, data/.
check_change_type || rc=1
check_data_texts "$BASE_REF" || rc=1

CHANGED="$(git diff --name-only "${BASE_REF}...HEAD" -- 'content/' | grep '\.mdx$' || true)"
if [ -z "$CHANGED" ]; then
  echo "content-lint: aucun .mdx modifié vs ${BASE_REF}, skip"
  exit $rc
fi
echo "content-lint: fichiers .mdx modifiés vs ${BASE_REF} :"
printf '%s\n' "$CHANGED" | sed 's/^/  /'

printf '%s\n' "$CHANGED" | check_temporal || rc=1
printf '%s\n' "$CHANGED" | check_empty_sources || rc=1
if [ "${SKIP_LASTMODIFIED:-0}" = "1" ]; then
  echo "SKIP: lastModified (--skip-lastmodified)"
else
  printf '%s\n' "$CHANGED" | check_lastmodified "$BASE_REF" || rc=1
fi
exit $rc

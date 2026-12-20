#!/usr/bin/env bash
# Vérifie, après publication, que magazine.governance.brussels sert bien chaque
# page du build (docs/magazine/**/index.html), à l'adresse en « / » que lisent
# les visiteurs. Le 13/12/2026, /s50/ était servi vide (200, 0 octet) par le
# cache de GitHub Pages alors que gh-pages était bon : le workflow était vert.
# En cas d'écart, on relance un build Pages (ce qui vide le cache) puis on
# revérifie ; si l'écart persiste, le job échoue pour que ça se voie.
#
# Usage : scripts/check-magazine-live.sh [dossier_build] [hôte]
# Besoin : gh authentifié (GH_TOKEN) avec la permission pages: write.
set -euo pipefail

BUILD_DIR="${1:-docs/magazine}"
HOST="${2:-https://magazine.governance.brussels}"
REPO="${GITHUB_REPOSITORY:-zoltan2/brussels-governance-monitor}"
UA="BGM-magazine-check"
ATTEMPTS="${MAGAZINE_CHECK_ATTEMPTS:-3}"

wait_pages_build() {
  # Attend que le dernier build Pages soit terminé (10 min maximum).
  for _ in $(seq 1 60); do
    status=$(gh api "repos/$REPO/pages/builds/latest" --jq .status 2>/dev/null || echo unknown)
    case "$status" in
      built) return 0 ;;
      errored) echo "::error::Build GitHub Pages en erreur"; return 1 ;;
    esac
    sleep 10
  done
  echo "::error::Build GitHub Pages toujours en cours après 10 min"
  return 1
}

check_all() {
  local bad=0 file rel url expected got
  while IFS= read -r file; do
    rel="${file#"$BUILD_DIR"/}"
    rel="${rel%index.html}"
    url="$HOST/$rel"
    expected=$(wc -c < "$file" | tr -d ' ')
    got=$(curl -s -A "$UA" -o /dev/null -w '%{http_code} %{size_download}' "$url" || echo "000 0")
    if [ "$got" != "200 $expected" ]; then
      echo "  écart : /$rel attendu 200 $expected, servi $got"
      bad=1
    fi
  done < <(find "$BUILD_DIR" -name index.html | sort)
  return $bad
}

wait_pages_build
for attempt in $(seq 1 "$ATTEMPTS"); do
  echo "Vérification $attempt/$ATTEMPTS de $HOST"
  if check_all; then
    echo "Toutes les pages du magazine sont servies correctement."
    exit 0
  fi
  if [ "$attempt" -lt "$ATTEMPTS" ]; then
    echo "Relance d'un build GitHub Pages pour vider le cache."
    gh api -X POST "repos/$REPO/pages/builds" --jq .status
    sleep 15
    wait_pages_build
    sleep 30
  fi
done
echo "::error::Magazine mal servi après $ATTEMPTS essais, voir les écarts ci-dessus"
exit 1

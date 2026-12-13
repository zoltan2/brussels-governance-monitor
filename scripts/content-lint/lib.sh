#!/usr/bin/env bash
# Source unique des checks content-lint. Appelé par content-lint.yml ET preflight.
# Compatible bash 3.2 (pas de mapfile). Chaque fonction lit une liste de fichiers
# (newline) sur stdin et renvoie 1 si violation.
set -uo pipefail

CONTENT_LINT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CONTENT_LINT_SCOPED_DIRS:=content/domain-cards content/dossiers content/sector-cards content/solution-cards content/comparison-cards}"

_in_scope() {
  # $1 = chemin fichier ; vrai si dans un dossier scopé
  local file="$1" dir
  for dir in $CONTENT_LINT_SCOPED_DIRS; do
    case "$file" in "$dir"/*) return 0;; esac
  done
  return 1
}

# Annotation GitHub Actions (::error), lue par /fr/admin pour dire pourquoi le
# contrôle a échoué (src/lib/github-pr.ts, readFailureNotes). Équivalent TS :
# scripts/content-lint/annotate.ts. Hors Actions, n'écrit rien.
gh_annotate() {
  [ "${GITHUB_ACTIONS:-}" = "true" ] || return 0
  local t="$1" m="$2"
  m="${m//%/%25}"; m="${m//$'\r'/%0D}"; m="${m//$'\n'/%0A}"
  t="${t//%/%25}"; t="${t//$'\r'/ }"; t="${t//$'\n'/ }"; t="${t//:/%3A}"; t="${t//,/%2C}"
  printf '::error title=%s::%s\n' "$t" "$m"
}

# Extrait le frontmatter YAML (entre les deux premiers ---).
_frontmatter() {
  awk 'NR==1{if(/^---$/) f=1; next} f && /^---$/{exit} f{print}' "$1"
}

check_temporal() {
  local patterns="$CONTENT_LINT_DIR/temporal-patterns.txt"
  if [ ! -s "$patterns" ]; then
    echo "ERROR: $patterns manquant ou vide — check désactivé" >&2
    return 1
  fi
  local clean; clean="$(grep -v '^#' "$patterns" | grep -v '^[[:space:]]*$')"
  local violations="" f matches _files=
  while IFS= read -r f; do
    [ -n "$f" ] && [ -f "$f" ] || continue
    matches="$(grep -n -E -f <(printf '%s\n' "$clean") "$f" | grep -v ':[[:space:]]*url:' || true)"
    if [ -n "$matches" ]; then
      violations="$violations\n--- $f ---\n$matches"
      _files="${_files:-}${_files:+, }$f"
    fi
  done
  if [ -n "$violations" ]; then
    echo "FAIL: phrases temporelles (content-integrity Rule 1)" >&2
    printf "%b\n" "$violations" >&2
    echo "Remplacer par des dates absolues (ex: 'avant le 15 juin 2026')." >&2
    gh_annotate "Phrase temporelle relative" "Dans ${_files:-?} : remplacer par une date absolue (ex. avant le 15 juin 2026)."
    return 1
  fi
  echo "OK: phrases temporelles"
  return 0
}

check_empty_sources() {
  local violations="" f
  while IFS= read -r f; do
    [ -n "$f" ] && [ -f "$f" ] || continue
    _in_scope "$f" || continue
    if _frontmatter "$f" | grep -qE 'sources:[[:space:]]*\[\]'; then
      violations="$violations\n$f"
    fi
  done
  if [ -n "$violations" ]; then
    echo "FAIL: sources vides (sources: []) :" >&2
    printf "%b\n" "$violations" >&2
    echo "Ajouter au moins une source label + url + accessedAt." >&2
    gh_annotate "Sources vides" "Fiches sans source :$(printf '%b' "$violations" | tr '\n' ' '). Ajouter au moins une source (label, url, accessedAt)."
    return 1
  fi
  echo "OK: sources non vides"
  return 0
}

check_lastmodified() {
  # $1 = base ref (ex: origin/main) ; stdin = liste de fichiers
  #
  # Seconde mise à jour du même jour (23/11/2026) : une fiche fusionnée le matin
  # porte déjà la date du jour, qui ne peut pas bouger. Elle passe si elle est
  # datée d'aujourd'hui (heure de Bruxelles) ET que son changeSummary a été
  # réécrit : c'est une vraie mise à jour, pas une retouche oubliée.
  # CONTENT_LINT_TODAY fixe « aujourd'hui » pour les tests.
  local base="$1" violations="" f lm_head lm_base cs_head cs_base fm_base
  local today="${CONTENT_LINT_TODAY:-$(TZ=Europe/Brussels date +%F)}"
  while IFS= read -r f; do
    [ -n "$f" ] && [ -f "$f" ] || continue
    _in_scope "$f" || continue
    lm_head="$(_frontmatter "$f" | grep '^lastModified:' | head -1 | sed 's/lastModified:[[:space:]]*//' | tr -d "\"'")"
    [ -n "$lm_head" ] || continue
    fm_base="$(git show "$base:$f" 2>/dev/null | awk 'NR==1{if(/^---$/) f=1; next} f && /^---$/{exit} f{print}')"
    lm_base="$(printf '%s\n' "$fm_base" | grep '^lastModified:' | head -1 | sed 's/lastModified:[[:space:]]*//' | tr -d "\"'")"
    if [ "$lm_head" = "$lm_base" ]; then
      if [ "${lm_head:0:10}" = "$today" ]; then
        cs_head="$(_frontmatter "$f" | grep '^changeSummary:' | head -1)"
        cs_base="$(printf '%s\n' "$fm_base" | grep '^changeSummary:' | head -1)"
        if [ -n "$cs_head" ] && [ "$cs_head" != "$cs_base" ]; then
          echo "OK: $f déjà datée du $today sur la base, changeSummary réécrit (seconde mise à jour du jour)"
          continue
        fi
      fi
      violations="$violations\n$f (lastModified: $lm_head — inchangé)"
    fi
  done
  if [ -n "$violations" ]; then
    echo "FAIL: lastModified non mis à jour :" >&2
    printf "%b\n" "$violations" >&2
    echo "Mettre à jour lastModified à la date du jour. Correctif sans republication : label" >&2
    echo "skip-lastmodified-check posé À LA CRÉATION de la PR (après coup : fermer puis rouvrir)," >&2
    echo "ou --skip-lastmodified en local." >&2
    gh_annotate "Date de mise à jour inchangée" "lastModified inchangé :$(printf '%b' "$violations" | sed 's/ (lastModified.*//' | tr '\n' ' '). Mettre la date du jour ; correctif sans republication : label skip-lastmodified-check, puis fermer et rouvrir la PR."
    return 1
  fi
  echo "OK: lastModified à jour"
  return 0
}

# Une page publiée dont l'URL change ou disparaît (dossier, domaine, solution,
# secteur, comparaison, commune, archive, vérification ; slug renommé, fiche
# supprimée, segment localisé de src/i18n/routing.ts renommé ; page fixe dont le
# chemin localisé change ou dont la clé ou la page.tsx disparaît) doit livrer sa
# redirection permanente dans src/lib/redirects-301.ts, ou un retrait explicite
# dans URLS_RETIREES. Compare les URL servies au merge-base et dans l'arbre de
# travail ; le message donne l'entrée exacte à ajouter. Logique :
# src/lib/slug-redirects.ts. Dossiers seuls du 24/09/2026 (#589), tous types ensuite.
# $1 = base_ref. Ne lit pas stdin.
check_slug_redirects() {
  local base="${1:?check_slug_redirects: base_ref manquant}"
  npx tsx "$CONTENT_LINT_DIR/slug-redirects.ts" "$base"
}

# changeType d'une fiche cohérent avec le type de son entrée du changelog quand
# changeSummaryDate tombe le jour de cette entrée. Sur TOUT le dépôt : il
# concordait entièrement au 28/09/2026 (#623), et une PR qui ne touche que
# data/changelog.json peut créer l'incohérence. Incident : dossier enseignement
# affiché « Correction » sur une information nouvelle. Les corrections qu'une
# fiche domaine ne sait pas dire (pas de `corrected` à son schéma) sortent en
# avertissement. Logique : src/lib/change-type-consistency.ts. Ne lit pas stdin.
check_change_type() {
  npx tsx "$CONTENT_LINT_DIR/change-type.ts"
}

# Textes ajoutés ou réécrits dans data/radar.json et data/changelog.json par
# rapport à la base : phrases temporelles relatives (mêmes motifs que les MDX,
# hors citations « »), et `summary` des nouveaux signaux du radar (4 langues,
# 20 à 180 caractères). Sans changement de data/, les deux ne trouvent rien.
# Logique : src/lib/data-temporal.ts, src/lib/radar-summary-check.ts.
# $1 = base_ref. Ne lit pas stdin.
check_data_texts() {
  local base="${1:?check_data_texts: base_ref manquant}" rc=0
  npx tsx "$CONTENT_LINT_DIR/data-temporal.ts" "$base" || rc=1
  npx tsx "$CONTENT_LINT_DIR/radar-summary.ts" "$base" || rc=1
  return $rc
}

# Vérifications dont l'échéance est dépassée : `nextVerification` du registre
# content/verifications/, ou `lastVerified` + `verificationIntervalDays` d'un
# dossier ou d'une fiche domaine. AVERTISSEMENT SEULEMENT : un retard vient du
# temps qui passe, pas de la PR, et ne fait jamais échouer (sinon chaque PR
# serait bloquée le lendemain d'une échéance). Imprime toujours ses compteurs,
# même à zéro. N'échoue (1) que sur une valeur illisible ou future, ou une
# lecture impossible. Logique : src/lib/verification-due.ts. Ne lit pas stdin.
check_verification_overdue() {
  npx tsx "$CONTENT_LINT_DIR/verification-overdue.ts"
}

# Alerte du haut de page (data/a-la-une.json) : rappel au 28e jour, jamais bloquant ;
# seule une date « depuis » illisible ou future fait échouer.
check_alerte_age() {
  npx tsx "$CONTENT_LINT_DIR/alerte-age.ts"
}

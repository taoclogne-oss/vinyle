#!/usr/bin/env bash
# =====================================================================
# Publier la version actuelle de « sources » sur le SITE PRINCIPAL (https://taoclogne-oss.github.io/vinyle/).
# À lancer seulement avec l'accord de Tao, après test sur /next/.
#  · construit l'app (npm run check), puis copie dist/ à la racine de la branche main ;
#  · ne touche jamais au dossier next/ (version de test) ;
#  · garde les anciens fichiers de la v18 (app.js, style.css) : inoffensifs, et la v18 complète reste dans la branche site-v18.
# Retour arrière : remettre à la racine de main les fichiers de la branche site-v18.
# Usage (Git Bash, depuis le dossier phono) : bash tools/publier-racine.sh "message du commit"
# =====================================================================
set -euo pipefail
MSG="${1:-Mise à jour du site principal}"
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Des changements ne sont pas commités : on arrête."; exit 1; }
SRC=$(git rev-parse --short HEAD)
npm run check
WT="../_main-publication"
git fetch -q origin
rm -rf "$WT"; git worktree prune
git worktree add -q -B main "$WT" origin/main
cp -r dist/. "$WT/"
grep -q '"name":"Tuneaway"' "$WT/manifest.webmanifest" || { echo "Manifest inattendu (nom ≠ Tuneaway) : on arrête."; exit 1; }
cd "$WT"
git add -A
git commit -q -m "$MSG (sources $SRC)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q origin main
cd - >/dev/null
git worktree remove --force "$WT"
echo "Publié sur le site principal (sources $SRC)."

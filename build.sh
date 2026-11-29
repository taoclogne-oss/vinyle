#!/bin/sh
# Construit dist/ : le dossier à envoyer tel quel sur GitHub (dépôt « vinyle »).
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/tex dist/geo
node_modules/.bin/esbuild src/app.js --bundle --format=iife --minify --target=es2020 --outfile=dist/app.js --log-level=warning
cp src/index.html src/style.css src/manifest.webmanifest src/sw.js src/icon-192.png src/icon-512.png src/apple-touch-icon.png src/favicon.svg dist/
cp src/tex/earth-day.jpg src/tex/earth-night.jpg src/tex/earth-ocean.png dist/tex/
cp src/geo/countries-110m.json src/geo/countries-50m.json dist/geo/

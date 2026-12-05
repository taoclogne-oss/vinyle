# Tuneaway

Atlas musical : découvrir la musique du monde, lieu par lieu, époque par époque, disque par disque (PWA).

## Branches

- **main** : version compilée v18, publiée par GitHub Pages sur https://taoclogne-oss.github.io/vinyle/ — ne pas modifier à la main.
- **sources** : le code source (Vite + TypeScript). Chaque envoi est vérifié automatiquement (onglet *Actions* sur GitHub), puis, si tout est vert, publié comme **version de test** sur https://taoclogne-oss.github.io/vinyle/next/ (dossier `next/` de main ; la racine n'est jamais modifiée).
- **site-v18** : copie de secours du site v18 tel qu'il était en ligne le 29/11/2026.

## Commandes (dans le dossier du projet)

| Commande | Ce qu'elle fait |
|---|---|
| `npm install` | installe les outils (une seule fois) |
| `npm run dev` | lance l'app en local, rechargée à chaque modification |
| `npm test` | lance les tests automatiques |
| `npm run check` | tout vérifier : TypeScript + tests + construction (dossier `dist/`) |

## Organisation

```
index.html · public/ (textures NASA, contours, icônes, manifest)
src/
  main.ts      point d'entrée
  app/         navigation, onglets, mini-lecteur
  core/        mémoire de l'appareil (clés « ph17: » inchangées), types, outils
  services/    Apple / Deezer (data.js), MusicBrainz / Wikipédia (liner.js)
  features/    atlas/ · bac/ · platine/ · shop/ · collection/ · discovery/
  shared/      fiche album, bacs (commun à plusieurs écrans)
  data/        artistes, pays, photos
  design/      tokens.css (identité visuelle) + style.css (styles des écrans)
  sw.js        service worker (hors ligne)
tests/         tests automatiques
```

Migration en cours : les fichiers `.ts` sont migrés, les `.js` sont encore le code v18 (identique), migré écran par écran.

## Catalogue des genres

Chaque genre a sa **fiche** : `src/data/genres/<genre>.ts` (nom, scène de l'Atlas avec histoire et Sélection Tuneaway, artistes).
Une ligne par artiste : `Nom | décennies (5…9, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n g i m) | nom japonais`.
Le Bac prend, pour chaque artiste du genre, **toute sa discographie** (Apple, Deezer en secours).

Ajouter des artistes (chaîne de fabrication) :
1. candidats dans `tools/candidats/<genre>.txt` (même format) ;
2. `node tools/verifier-artistes.mjs` : vérifie chacun chez Deezer et Apple → `tools/verification/resultats.json` ;
3. `node tools/relecture/construire.mjs` : page de relecture (cocher / décocher) ;
4. choix enregistrés → `tools/verification/choix.json`, puis `node tools/appliquer-choix.mjs` les ajoute aux fiches.

## Règles à ne pas contourner

- Clés localStorage « ph17: » : ne jamais les renommer (les données doivent survivre).
- Lecture : extraits 30 s Apple (iTunes, ~20 appels/min), Deezer en secours. Aucun traitement du flux audio.
- MusicBrainz 1 req/s · Wikipédia CC BY-SA (citer avec lien) · Discogs 25 req/min, « Data provided by Discogs », prix < 6 h.
- Pas de Spotify, aucun pistage publicitaire.

Sources des données : Apple (extraits 30 s), Deezer, MusicBrainz, Wikipédia (CC BY-SA), Discogs (« Data provided by Discogs »), NASA.

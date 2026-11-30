# PHØNO — fiche pour les sessions Claude

PWA de découverte musicale (lieu × époque × genre), par Tao (étudiant, **non développeur**, francophone, teste sur iPhone 15 Pro sous Windows).
Répondre **en français, en notes courtes**, sans jargon. Être franc quand une idée ne tient pas, et proposer une alternative honnête.

## Méthode (validée avec Tao)
1. Vérifier en vrai ce que les API permettent **avant** de promettre.
2. Plan court ; **demander l'accord avant chaque gros chantier** (et avant de retirer un élément d'interface existant).
3. Coder + tests → `npm run check` → vérifier dans le navigateur (393×852 et 375 px) → commit (français) → push sur `sources` → contrôler le robot GitHub et la racine → **checklist iPhone courte**.

## Commandes
- PowerShell : commencer par `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')` (sinon `git`/`npm` introuvables).
- `npm run check` = tsc + Vitest (172 tests) + build. `npx vite preview --port 4173` pour tester `dist`.
- Avant un test dans le navigateur : désinscrire le service worker et vider `caches` (sinon l'ancienne version est servie).

## Branches et publication — LE SITE EN LIGNE NE DOIT JAMAIS CASSER
-  : le code (on pousse ici).  : site GitHub Pages.  : l'ancienne v18 complète, gardée en secours.
- **Depuis le 30/11/2026, la racine (https://taoclogne-oss.github.io/vinyle/) sert la nouvelle version** (bascule faite ; les anciens app.js / style.css de la v18 sont restés, inoffensifs).
- Chaque push sur  :  vérifie puis publie dans  → https://taoclogne-oss.github.io/vinyle/next/ (version de test). Tao teste là d'abord.
- **Mettre à jour le site principal** (seulement avec l'accord de Tao, après test sur /next/) : > phono@19.0.0 check
> tsc --noEmit && vitest run && vite build


 RUN  v5.1.2 C:/Users/taocl/Documents/site musique/phono


 Test Files  16 passed (16)
      Tests  172 passed (172)
   Start at  13:41:45
   Duration  5.55s (environment 83%, tests 14%, import 1%, transform 1%, worker 1%)

[36mvite v8.4.0 [32mbuilding client environment for production...[36m[39m
transforming...
✓ 183 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                       2.89 kB │ gzip:   1.11 kB
dist/sw.js                            3.89 kB
dist/assets/index-BLUmnBPY.css       64.34 kB │ gzip:  14.08 kB
dist/assets/zxing-lite-CHb2rY0X.js  138.66 kB │ gzip:  31.31 kB
dist/assets/index-DSsasSyl.js       476.52 kB │ gzip: 198.19 kB

[32m✓ built in 233ms[39m
Publié sur le site principal (sources 8768c34). (Git Bash, depuis ). Puis vérifier la racine en ligne (index → assets/index-*.js, sw.js contient « phono-b| », manifest « PHØNO »).
- Retour arrière d'urgence : remettre à la racine de  les fichiers de la branche  (ou republier un commit précédent de ).
- Pas de force-push ni de suppression sans l'accord de Tao.
- Données : même origine pour /vinyle/ et /vinyle/next/ (localStorage partagé dans Safari) ; l'app installée sur l'écran d'accueil a son propre stockage. Le service worker de la racine remplace phono-v18 et garde les pochettes (test sw.test.ts).

## Contraintes absolues
- Clés localStorage **`ph17:` jamais renommées** (données à conserver). Les caches ont d'autres préfixes (ph17ad2:, ph17dp:…).
- Audio : extraits 30 s Apple, Deezer en secours (iTunes 403 sur le réseau de Tao) ; afficher « Extrait 30 s » ; pas de traitement du flux, pas d'audio hors ligne, jamais d'audio dans le cache du service worker. Spotify exclu. Aucun pistage, aucun compte.
- MusicBrainz 1 req/s ; Wikipédia CC BY-SA cité avec lien ; Discogs 25 req/min, « Data provided by Discogs », prix < 6 h, **jamais de « prix conseillé / recommandé »**.
- « Sélection PHØNO » réservé aux 10 scènes signées ; jamais « 100 % humain » ; mot « taxi » banni (mode « Avion »).
- Catalogue **strict** : un bac de genre = 100 % ce genre ; dans le doute, enlever. Rien d'inventé (pas d'éditions fictives, pas de faux avis ni faux profils).
- Champs de saisie ≥ 16 px (iPhone). Moteur de lecture interchangeable (`setEngine`) pour MusicKit plus tard.

## Organisation du code (`src/`)
- `core/` (store = toutes les données ph17:, dom, types), `services/` (data = Apple/Deezer, discogs, liner = MusicBrainz/Wikipédia), `data/` (genres signés, `mondial*.ts` générés).
- `features/` : `atlas/` (globe WebGL, 394 genres), `bac/`, `platine/`, `shop/` (Discogs, scanner ZXing, alertes), `collection/` (profil, grades XP, passeport, réglages, sauvegarde), `hearts/` (coups de cœur, affichés dans Collection), `community/` (avis /10 partagés par lien).
- `tools/mondial/` : chaîne de fabrication des genres et artistes de l'Atlas (lier-local → valides.json → ecrire-liens → recolter-artistes → verifier-artistes, exclusions dans exclus.json).

## Pièges connus
- PowerShell 5.1 : `Set-Content`/`Get-Content -Raw` sans encodage cassent les accents (mojibake) et un BOM casse le shebang des `.mjs` → modifier les fichiers avec l'outil Edit, Git Bash ou des scripts `node`.
- Wikimedia : limite sévère (429) → requêtes SPARQL groupées ; ne jamais mettre d'info personnelle dans le User-Agent.
- Discogs : `fetch` direct (CORS ouvert) ; le JSONP échoue pour `/releases/{id}`. MusicBrainz renvoie souvent 503.

## Suite prévue
Communauté, Shop « Ma collection » et bascule faites → filtres de précision → MusicKit / Capacitor.

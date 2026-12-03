# PHØNO — fiche pour les sessions Claude

PWA de découverte musicale (lieu × époque × genre), par Tao (étudiant, **non développeur**, francophone, teste sur iPhone 15 Pro sous Windows).
Répondre **en français, en notes courtes**, sans jargon. Être franc quand une idée ne tient pas, et proposer une alternative honnête.

## Méthode (validée avec Tao)
1. Vérifier en vrai ce que les API permettent **avant** de promettre.
2. Plan court ; **demander l'accord avant chaque gros chantier** (et avant de retirer un élément d'interface existant).
3. Coder + tests → `npm run check` → vérifier dans le navigateur (393×852 et 375 px) → commit (français) → push sur `sources` → contrôler le robot GitHub et la racine → **checklist iPhone courte**.

## Commandes
- PowerShell : commencer par `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')` (sinon `git`/`npm` introuvables).
- `npm run check` = tsc + Vitest (252 tests) + build. `npx vite preview --port 4173` pour tester `dist`.
- Avant un test dans le navigateur : désinscrire le service worker et vider `caches` (sinon l'ancienne version est servie).

## Branches et publication — LE SITE EN LIGNE NE DOIT JAMAIS CASSER
- `sources` : le code (on pousse ici). `main` : site GitHub Pages. `site-v18` : l'ancienne v18 complète, gardée en secours.
- **Depuis le 30/11/2026, la racine (https://taoclogne-oss.github.io/vinyle/) sert la nouvelle version** (bascule faite ; les anciens app.js / style.css de la v18 sont restés, inoffensifs).
- Chaque push sur `sources` : `.github/workflows/verifier.yml` vérifie puis publie dans `main/next/` → https://taoclogne-oss.github.io/vinyle/next/ (version de test). Tao teste là d'abord.
- **Mettre à jour le site principal** (seulement avec l'accord de Tao, après test sur /next/) : `bash tools/publier-racine.sh "message"` (Git Bash, depuis `phono`). Puis vérifier la racine en ligne (index → assets/index-*.js, sw.js contient « phono-b| », manifest « PHØNO »).
- Retour arrière d'urgence : remettre à la racine de `main` les fichiers de la branche `site-v18` (ou republier un commit précédent de `sources`).
- Pas de force-push ni de suppression sans l'accord de Tao.
- Données : même origine pour /vinyle/ et /vinyle/next/ (localStorage partagé dans Safari) ; l'app installée sur l'écran d'accueil a son propre stockage. Le service worker de la racine remplace phono-v18 et garde les pochettes (test sw.test.ts).

## Contraintes absolues
- Clés localStorage **`ph17:` jamais renommées** (données à conserver). Les caches ont d'autres préfixes (ph17ad2:, ph17dp:…).
- Audio : extraits 30 s Apple, Deezer en secours (iTunes 403 sur le réseau de Tao) ; afficher « Extrait 30 s » ; pas de traitement du flux, pas d'audio hors ligne, jamais d'audio dans le cache du service worker. Spotify exclu comme source audio ; seul un lien de recherche sortant est permis (bouton « Écouter en entier », accord de Tao le 03/12/2026). Aucun pistage.
- MusicBrainz 1 req/s ; Wikipédia CC BY-SA cité avec lien ; Discogs 25 req/min, « Data provided by Discogs », prix < 6 h, **jamais de « prix conseillé / recommandé »**.
- « Sélection PHØNO » réservé aux 10 scènes signées ; jamais « 100 % humain » ; mot « taxi » banni (mode « Avion »).
- Catalogue **strict** : un bac de genre = 100 % ce genre ; dans le doute, enlever. Rien d'inventé (pas d'éditions fictives, pas de faux avis ni faux profils).
- **Globe de l'Atlas intouchable** (forme, textures NASA, éclairage, shaders, contrôles, marqueurs) : ne jamais le styliser ni changer son rendu.
- Direction artistique (déc. 2026) « galerie sombre × style suisse », tout dans `src/design/tokens.css` : fond #09090B, filets 1 px #262626, angles droits (seuls les objets ronds — disques, plateau, globe — restent ronds), accent unique orange « coucher de soleil » #FF6B1F (texte noir dessus), en-têtes d'écran orange pleins (palette validée par Tao le 02/12/2026 ; prototypes ?palette=nuit|galerie gardés pour comparer), icône = pochette city pop « Nuit à Tokyo » ciel orange (dossier ../logo-phono, build-final.cjs), Inter Tight serrée + JetBrains Mono en capitales 11 px (polices hébergées via `@fontsource-variable`, jamais Google Fonts). Gris des métadonnées #8A8A93 (pas #71717A : contraste insuffisant). Pas d'ombres floues, de verre ni de dégradés sur l'interface ; la platine et les disques du bac gardent leur relief.
- Pressage du disque : clé `ph17:vinyl-style` (noir classique = rendu d'origine, aucune variable posée). Logo de l'Atlas = icône de l'app (favicon.svg) + mot PHØNO.
- Champs de saisie ≥ 16 px (iPhone). Moteur de lecture interchangeable (`setEngine`) pour MusicKit plus tard.
- Compte en ligne choisi par Tao le 03/12/2026 (Supabase, lot 4) : seule la clé publique (anon / publishable) va dans le code, **jamais la clé secrète / service_role** ; le jeton de session hors `ph17:` (ex. `ph17auth:session`), sinon il partirait dans la sauvegarde exportée. « Continuer sans compte » reste possible.

## Langues (fr · en · es · de · it · ja) — lot 2, 03/12/2026
- `src/i18n/` : `i18n.ts` (t / tk / tn / lbl / countryName, formats nombre/date/prix), `lang-picker.ts` (sélecteur des Réglages et du haut de l'écran d'accueil), `dict/*.ts` (texte français = clé → [en, es, de, it, ja], un fichier par grand écran, réunis dans `ui.ts`, téléchargés seulement hors français), `content/` (fiches genres/scènes : lot 5).
- Choix gardé dans `ph17:lang` ; au premier lancement, la langue du téléphone (non enregistrée). Changer de langue redessine tout sans recharger (`onLang` dans app.js) ; le globe n'est jamais redessiné.
- Tout texte d'interface : `T("…")` (import `t as T`), `tk("…")` pour une constante (affichée avec `T(valeur)`), `tn(n, "un", "plusieurs")`, variables `{0}` / `{n}`. Étiquette rangée dans les données : `lbl(tk("…"), vars)`. Pays : `countryName(code, nomFr)` (noms fournis par le téléphone).
- Chaque nouveau texte → ses 5 traductions dans `dict/` (jamais vides) : `tests/i18n.test.ts` scanne le code et échoue sinon.
- Termes fixes : Bac = Crate / Cajón / Kiste / Cassa / レコード箱 ; Avion = Plane / Avión / Flugzeug / Aereo / 飛行機 ; « Sélection PHØNO » = PHØNO Selection / Selección PHØNO / PHØNO-Auswahl / Selezione PHØNO / PHØNOセレクション ; « Data provided by Discogs » jamais traduit. Tutoiement (tú, du, tu), anglais britannique.
- Restent en français pour l'instant : fiches des genres et scènes, villes (lot 5) ; noms de pays dessinés sur le globe (globe intouchable).
- Texte français affiché avec « » : ; ? ! dans un long paragraphe → `nb(T("…"))` (espaces insécables : pas de guillemet ni de « ? » seul en début de ligne).

## Prise en main (accueil, installation, visite guidée) — lot 3, 03/12/2026
- `src/features/onboarding/` : `welcome.ts` (écran d'accueil plein écran, **une seule fois** : langue tout en haut, PHØNO en 3 lignes, « Commencer » ; sur un téléphone, dans le navigateur → « Installer PHØNO » → tuto ou « Plus tard » ; puis fiche « On fait le tour ? » : visite ou « Passer et explorer librement », même niveau), `install.ts` (tuto iPhone / Android aux libellés exacts des téléphones ; invite Android `beforeinstallprompt` gardée pour « Installer maintenant » ; sur iPhone avec des données : l'app installée a sa propre mémoire → Exporter puis Importer), `tour.ts` (5 étapes sur la vraie interface : globe, Bac, Platine, Shop, Collection ; tant que l'élément cerclé n'est pas touché, le reste ne répond pas ; « Quitter le tuto » ou Échap à chaque étape), `onboarding.css`.
- Mémoire `ph17:onboarding` = {seen, at, install: later|tuto, tour: done|skipped|left}. Jamais d'accueil devant un lien reçu (#bac= / #avis=) ; le globe s'arrête dessous. L'accueil est dans #app sous le toast (z 58) ; la visite au-dessus de tout (z 56, hors #app).
- Collection › Réglages › « Prise en main » (sous la langue) : tuto d'installation, relancer la visite. Boutons « Créer un compte / Se connecter » : lot 4 seulement (pas de bouton qui ne marche pas).

## Organisation du code (`src/`)
- `core/` (store = toutes les données ph17:, dom, types), `services/` (data = Apple/Deezer, discogs, liner = MusicBrainz/Wikipédia), `data/` (genres signés, `mondial*.ts` générés).
- `features/` : `atlas/` (globe WebGL, 394 genres), `bac/`, `platine/`, `shop/` (Discogs, scanner ZXing, alertes), `collection/` (profil, grades XP, passeport, réglages, sauvegarde), `hearts/` (coups de cœur, affichés dans Collection), `community/` (avis /10 partagés par lien).
- `tools/mondial/` : chaîne de fabrication des genres et artistes de l'Atlas (lier-local → valides.json → ecrire-liens → recolter-artistes → verifier-artistes → popularite (score 0–100 de chaque genre : Wikipédia + fans Deezer), exclusions dans exclus.json).

## Pièges connus
- PowerShell 5.1 : `Set-Content`/`Get-Content -Raw` sans encodage cassent les accents (mojibake) et un BOM casse le shebang des `.mjs` → modifier les fichiers avec l'outil Edit, Git Bash ou des scripts `node`.
- Wikimedia : limite sévère (429) → requêtes SPARQL groupées ; ne jamais mettre d'info personnelle dans le User-Agent.
- Discogs : `fetch` direct (CORS ouvert) ; le JSONP échoue pour `/releases/{id}`. MusicBrainz renvoie souvent 503.
- **Jamais d'accents graves (backticks) dans un `node -e "…"` lancé depuis Bash** : Bash les exécute comme des commandes (une fois, cela a relancé `publier-racine.sh` sans le vouloir). Utiliser un heredoc `node - <<'EOF'` ou l'outil Edit.
- Le navigateur intégré ne peut pas installer de service worker : la logique du SW est couverte par `tests/sw.test.ts`.
- Ne jamais réutiliser une classe générique (`big`, `on`, `cop`, `ghost`, `pill`…) comme marqueur d'un nouvel élément : elle porte des styles globaux (`.big` = grand bouton avec marges de 20 px → cadre de la visite décalé).
- Heredoc lancé par l'outil Bash : `\\` y devient `\` (un `\\u00a0` écrit une vraie espace insécable) → échappements avec l'outil Edit ou `String.fromCharCode(92)`. Outil Edit : une chaîne qui finit par une espace la perd (une clé de traduction a été cassée ainsi).

## Suite prévue
Prompt « 5 évolutions » (03/12/2026) : lot 1 (Écouter en entier, pressages, logo de l'Atlas), lot 2 (langues) et lot 3 (accueil, installation, visite guidée) faits → lot 4 compte Supabase (attend l'URL du projet et la clé publique de Tao ; ajoutera « Créer un compte / Se connecter » à l'accueil et « Compte » dans Réglages) → lot 5 fiches traduites. Liaison Discogs : plus tard (choix de Tao). Ensuite : filtres de précision → MusicKit / Capacitor.

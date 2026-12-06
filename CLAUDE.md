# Tuneaway — fiche pour les sessions Claude

PWA de découverte musicale (lieu × époque × genre), par Tao (étudiant, **non développeur**, francophone, teste sur iPhone 15 Pro sous Windows).
Répondre **en français, en notes courtes**, sans jargon. Être franc quand une idée ne tient pas, et proposer une alternative honnête.

## Méthode (validée avec Tao)
1. Vérifier en vrai ce que les API permettent **avant** de promettre.
2. Plan court ; **demander l'accord avant chaque gros chantier** (et avant de retirer un élément d'interface existant).
3. Coder + tests → `npm run check` → vérifier dans le navigateur (393×852 et 375 px) → commit (français) → push sur `sources` → contrôler le robot GitHub et la racine → **checklist iPhone courte**.

## Commandes
- PowerShell : commencer par `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')` (sinon `git`/`npm` introuvables).
- `npm run check` = tsc + Vitest (349 tests) + build. `npx vite preview --port 4173` pour tester `dist`.
- Avant un test dans le navigateur : désinscrire le service worker et vider `caches` (sinon l'ancienne version est servie).

## Branches et publication — LE SITE EN LIGNE NE DOIT JAMAIS CASSER
- `sources` : le code (on pousse ici). `main` : site GitHub Pages. `site-v18` : l'ancienne v18 complète, gardée en secours.
- **Depuis le 30/11/2026, la racine (https://taoclogne-oss.github.io/vinyle/) sert la nouvelle version** (bascule faite ; les anciens app.js / style.css de la v18 sont restés, inoffensifs).
- Chaque push sur `sources` : `.github/workflows/verifier.yml` vérifie puis publie dans `main/next/` → https://taoclogne-oss.github.io/vinyle/next/ (version de test). Tao teste là d'abord.
- **Mettre à jour le site principal** (seulement avec l'accord de Tao, après test sur /next/) : `bash tools/publier-racine.sh "message"` (Git Bash, depuis `phono`). Puis vérifier la racine en ligne (index → assets/index-*.js, sw.js contient « phono-b| », manifest « Tuneaway »).
- Retour arrière d'urgence : remettre à la racine de `main` les fichiers de la branche `site-v18` (ou republier un commit précédent de `sources`).
- Pas de force-push ni de suppression sans l'accord de Tao.
- Données : même origine pour /vinyle/ et /vinyle/next/ (localStorage partagé dans Safari) ; l'app installée sur l'écran d'accueil a son propre stockage. Le service worker de la racine remplace phono-v18 et garde les pochettes (test sw.test.ts).

## Contraintes absolues
- Clés localStorage **`ph17:` jamais renommées** (données à conserver). Les caches ont d'autres préfixes (ph17ad2:, ph17dp:…).
- Audio : extraits 30 s Apple, Deezer en secours (iTunes 403 sur le réseau de Tao) ; afficher « Extrait 30 s » ; pas de traitement du flux, pas d'audio hors ligne, jamais d'audio dans le cache du service worker. Spotify exclu comme source audio ; seul un lien de recherche sortant est permis (bouton « Écouter en entier », accord de Tao le 03/12/2026). Aucun pistage.
- MusicBrainz 1 req/s ; Wikipédia CC BY-SA cité avec lien ; Discogs 25 req/min, « Data provided by Discogs » **en lien vers la page Discogs des données** (helper `withDgsLink` dans ui-shop.ts), **toute donnée Discogs < 6 h** (5 h 30 sur le téléphone + 30 min max dans le relais ; Wishlist : montant masqué au-delà), **jamais de « prix conseillé / recommandé »**.
- « Sélection Tuneaway » réservé aux 10 scènes signées ; jamais « 100 % humain » ; mot « taxi » banni (mode « Avion »).
- Catalogue **strict** : un bac de genre = 100 % ce genre ; dans le doute, enlever. Rien d'inventé (pas d'éditions fictives, pas de faux avis ni faux profils).
- **Globe de l'Atlas intouchable** (forme, textures NASA, éclairage, shaders, contrôles, marqueurs) : ne jamais le styliser ni changer son rendu.
- Direction artistique (déc. 2026) « galerie sombre × style suisse », tout dans `src/design/tokens.css` : fond #09090B, filets 1 px #262626, angles droits (seuls les objets ronds — disques, plateau, globe — restent ronds), accent unique orange « coucher de soleil » #FF6B1F (texte noir dessus), en-têtes d'écran orange pleins (palette validée par Tao le 02/12/2026 ; prototypes ?palette=nuit|galerie gardés pour comparer), icône = platine vinyle à macaron orange faite par Tao avec Gemini (essais du 06/12 : logo2 = macaron orange, logo3 = platine « suisse » à blocs orange, logo4 = platine noire mate, CHOISI par Tao, couleurs ravivées `--vif=1.5,1.2` (sur /next/) ; `../logo-phono/build-gemini.cjs gemini/logo4.webp --vif=1.5,1.2`, sharp installé à part ; ?v=9 ; choix final de Tao attendu) — avant : pochette city pop « Nuit à Tokyo » (build-final.cjs), Inter Tight serrée + JetBrains Mono en capitales 11 px (polices hébergées via `@fontsource-variable`, jamais Google Fonts). Gris des métadonnées #8A8A93 (pas #71717A : contraste insuffisant). Pas d'ombres floues, de verre ni de dégradés sur l'interface ; la platine et les disques du bac gardent leur relief.
- Pressage du disque : clé `ph17:vinyl-style` (noir classique = rendu d'origine, aucune variable posée). Logo de l’Atlas = icône de l’app (favicon.svg) + mot Tuneaway. Icône avec texte : `../logo-phono/build-tuneaway.cjs` (TUNEAWAY, TW-002, 旅の音 ; resvg à installer à part, chemin via RESVG=…).
- Champs de saisie ≥ 16 px (iPhone). Moteur de lecture interchangeable (`setEngine`) pour MusicKit plus tard.
- Compte en ligne choisi par Tao le 03/12/2026 (Supabase, lot 4) : seule la clé publique (anon / publishable) va dans le code, **jamais la clé secrète / service_role** ; le jeton de session hors `ph17:` (ex. `ph17auth:session`), sinon il partirait dans la sauvegarde exportée. « Continuer sans compte » reste possible.

## Langues (fr · en · es · de · it · ja) — lot 2, 03/12/2026
- `src/i18n/` : `i18n.ts` (t / tk / tn / lbl / countryName, formats nombre/date/prix), `lang-picker.ts` (sélecteur des Réglages et du haut de l'écran d'accueil), `dict/*.ts` (texte français = clé → [en, es, de, it, ja], un fichier par grand écran, réunis dans `ui.ts`, téléchargés seulement hors français), `content/` (fiches genres/scènes : lot 5).
- Choix gardé dans `ph17:lang` ; au premier lancement, la langue du téléphone (non enregistrée). Changer de langue redessine tout sans recharger (`onLang` dans app.js) ; le globe n'est jamais redessiné.
- Tout texte d'interface : `T("…")` (import `t as T`), `tk("…")` pour une constante (affichée avec `T(valeur)`), `tn(n, "un", "plusieurs")`, variables `{0}` / `{n}`. Étiquette rangée dans les données : `lbl(tk("…"), vars)`. Pays : `countryName(code, nomFr)` (noms fournis par le téléphone).
- Chaque nouveau texte → ses 5 traductions dans `dict/` (jamais vides) : `tests/i18n.test.ts` scanne le code et échoue sinon.
- Termes fixes : Bac = Crate / Cajón / Kiste / Cassa / レコード箱 ; Avion = Plane / Avión / Flugzeug / Aereo / 飛行機 ; « Sélection Tuneaway » = Tuneaway Selection / Selección Tuneaway / Tuneaway-Auswahl / Selezione Tuneaway / Tuneawayセレクション ; « Data provided by Discogs » jamais traduit. Tutoiement (tú, du, tu), anglais britannique.
- Contenus traduits (lot 5, 04/12/2026) : `src/i18n/content/<langue>/` — `g1..g4.ts` (394 genres : `id|nom|ville|ADN|origine`, même nombre de mots-clés d'ADN qu'en français) et `scenes.ts` (10 scènes : `id|nom|lieu|histoire×3`). Lus à l'affichage par `tc()` via des « getters » (mondial.ts, curation.js, discover.ts) : aucun écran à modifier. `tests/content.test.ts` échoue si un genre ou une scène manque. Familles : `dict/general.ts`. Noms de pays du globe : `countryName` (seule exception au globe intouchable, accord de Tao).
- Wikipédia : langue choisie d'abord (titre trouvé via Wikidata), puis anglais, puis français ; mention « (anglais) » etc. par `langNote()` quand l'article n'est pas dans la langue choisie. Caches `ph17wg:` / `ph17wk:` inchangés en français, suffixés `:<langue>` sinon.
- Restent tels quels : titres et noms d'artistes, « Data provided by Discogs ».
- Texte français affiché avec « » : ; ? ! dans un long paragraphe → `nb(T("…"))` (espaces insécables : pas de guillemet ni de « ? » seul en début de ligne).

## Prise en main (accueil, installation, visite guidée) — lot 3, 03/12/2026
- `src/features/onboarding/` : `welcome.ts` (écran d'accueil plein écran, **une seule fois** : langue tout en haut, Tuneaway en 3 lignes, « Commencer » ; sur un téléphone, dans le navigateur → « Installer Tuneaway » → tuto ou « Plus tard » ; puis fiche « On fait le tour ? » : visite ou « Passer et explorer librement », même niveau), `install.ts` (tuto iPhone / Android aux libellés exacts des téléphones ; invite Android `beforeinstallprompt` gardée pour « Installer maintenant » ; sur iPhone avec des données : l'app installée a sa propre mémoire → Exporter puis Importer), `tour.ts` (5 étapes sur la vraie interface : globe, Bac, Platine, Shop, Collection ; tant que l'élément cerclé n'est pas touché, le reste ne répond pas ; « Quitter le tuto » ou Échap à chaque étape), `onboarding.css`.
- Mémoire `ph17:onboarding` = {seen, at, install: later|tuto, tour: done|skipped|left}. Jamais d'accueil devant un lien reçu (#bac= / #avis=) ; le globe s'arrête dessous. L'accueil est dans #app sous le toast (z 58) ; la visite au-dessus de tout (z 56, hors #app).
- Collection › Réglages › « Prise en main » (sous la langue) : tuto d'installation, relancer la visite.

## Compte en ligne (Supabase) — lot 4, 03/12/2026
- `src/features/account/` : `config.ts` (adresse du projet + clé **publique** `sb_publishable_…` ; **vides = aucun bouton de compte, l'app est exactement comme avant**), `account.ts` (connexion, réglages du compte, copie, conflits), `ui-account.ts` (formulaire, Réglages › Compte, fiches de choix et de suppression), `account.css`. Base : `tools/supabase/schema.sql` (tables + règles RLS + `delete_my_account()`) et `GUIDE.md` (les 4 étapes de Tao).
- E-mail + mot de passe, « Confirm email » coupé (l'envoi d'e-mails gratuit ne marche que pour l'équipe), pas encore de « mot de passe oublié ». Accueil : « Créer un compte » / « Se connecter » / « Continuer sans compte ». La bibliothèque Supabase (morceau à part, ~57 ko gzip, mis en cache par le service worker comme le reste) ne se lance que si une session existe ou à l'envoi du formulaire : sans compte, aucune requête vers Supabase.
- Table `profiles` (langue, pressage, is_first_login, tutorial_seen) : envoyée aussitôt à chaque changement ; appliquée à la connexion sur un autre appareil (ph17:lang mis à jour) ; une visite déjà vue n'est pas reproposée.
- Table `backups` : copie des clés `ph17:` comme « Exporter », **sauf** lang, vinyl-style, onboarding, resume ; `seen` voyage mais ne déclenche pas d'envoi seul. Envoi 15 s après le dernier changement (max 2 min), et à la mise en arrière-plan. Numérotée (`rev`) : un envoi refusé (autre appareil passé avant) → fiche « Quelle collection garder ? » ; rien n'est écrasé sans réponse. Copie plus récente ailleurs → récupérée seule si ce téléphone n'a rien à perdre (l'app se recharge), sinon on demande. Un lien reçu à l'ouverture n'est jamais recouvert.
- Clés hors `ph17:` (jamais exportées) : `ph17auth:session` (jeton), `ph17auth:sync` ({uid, rev, dirty, at, prof}) ; `sessionStorage` `ph17auth:restored` (message après récupération).
- Projet gratuit mis en pause après 7 jours sans visite (Restore project) : l'app marche, le compte affiche « hors ligne ». **Réveil** (accord de Tao, 04/12) : `.github/workflows/reveil-supabase.yml` sur la branche **`main`** (les tâches programmées ne tournent que sur la branche par défaut), lundi et jeudi, clé publique seulement ; échoue (e-mail GitHub) si le projet ne répond plus. GitHub coupe les tâches programmées d'un dépôt public sans aucun commit pendant 60 jours. Tests : `tests/account.test.ts` avec le faux serveur `tests/fixtures/fake-supabase.ts` (mêmes règles : chacun ne touche que sa ligne).

## Communauté publique (Supabase) — 04/12/2026
- Choix de Tao : lecture ouverte à tous (même sans compte) ; publier, signaler, bloquer = compte ; v1 = avis + fil + profils (pas de j'aime / suivre / commentaires) ; photo de profil publique ; masqué automatiquement après 3 signalements de personnes différentes ; Tao modère. Les avis par lien (#avis=) restent.
- Base : `tools/supabase/communaute.sql` (installé par Tao) — tables `pub_profiles`, `pub_reviews`, `pub_reports`, `pub_blocks`, `pub_admins`, RPC `mod_queue` / `mod_set_hidden` / `mod_delete_review`, dossier Storage `avatars` (<id>.jpg, 300 Ko). Testée sur un vrai Postgres : `tests/supabase-sql.test.ts` (PGlite). Droits par colonne : pas d'« upsert » PostgREST sur les avis → on cherche puis PATCH ou POST.
- Appli : `src/features/community/public.ts` (requêtes REST directes ; lecture avec la clé publique seulement, sans charger la bibliothèque Supabase ; jeton via `accessToken()` d'account.ts quand on est connecté), `ui-public.ts` (fil « Tout le monde », profils, signaler, bloquer, création du profil public avec les **règles de la Communauté**, écran Modération visible seulement si `pub_admins` contient le compte). `ui-community.ts` : puce « Tout le monde » par défaut quand le compte est configuré ; interrupteur « Publier dans la Communauté » dans l'éditeur ; drapeau `pub` sur l'avis local (clé `ph17:reviews`). Config vide = Communauté d'avant, inchangée.
- « Supprimer mon compte » enlève d'abord la photo (Storage), puis la base efface profil public et avis. Tests : `tests/public.test.ts` (fetch simulé).

## Jamais d'écran vide (04/12/2026)
- `index.html` : fond noir en ligne dès la première image + petit script autonome : si l'app n'est pas prête après 10 s, message « Relancer Tuneaway » (6 langues, lit `ph17:lang`). `src/app/rescue.ts` (`guardBoot` dans main.ts) : marque l'app prête (`window.__phonoOK`) et retire ce message ; au retour au premier plan, écran vide → relance, au plus une fois par minute (sessionStorage `phono-rescue`).
- « Écouter en entier » dans Tuneaway **installé sur iPhone** : ouvre directement l'appli (`deezer://`, `spotify:search:`, `music://` ; YouTube Music reste en lien web) au lieu d'une page Safari par-dessus l'app qui restait blanche au retour ; appli absente → fiche « Ouvrir sur le web ». Dans le navigateur : lien web comme avant.

## Légal (point 8) — 05/12/2026
- `src/features/legal/` : `legal.ts` (fiche à 3 onglets Mentions légales / Confidentialité / Conditions, `openLegal(page)` ; Réglages › « Légal » via `drawLegal(row)` ; `appealLink()` = « Contester » sous un avis ou une photo masqués) + `legal.css`. Traductions : `dict/legal.ts`.
- Éditeur non professionnel anonyme (LCEN art. 6), hébergeur GitHub Inc., données Supabase UE ; pas de bandeau cookies (stockage nécessaire seulement) ; 15 ans minimum ; masqué après 3 signalements + recours (DSA art. 16-17).
- Inscription : case obligatoire « J'ai 15 ans ou plus et j'accepte… » (+ « Les lire ») ; version acceptée gardée dans le compte (`user_metadata.terms` = `LEGAL_VERSION`, `terms_at`). Changer les textes → changer `LEGAL_VERSION` et la date affichée.
- `CONTACT` vide tant que l'adresse e-mail du projet n'existe pas (créée avec le nom définitif) : un texte honnête s'affiche à la place. **Jamais l'adresse personnelle de Tao.**

## Dons + affiliation (point 7) — 05/12/2026
- Choix de Tao : dons + affiliation (pas de pub, pas de version payante). `src/features/money/config.ts` : `APPLE_AFFILIATE` (paramètre « at » des liens Apple Music) et `SUPPORT_URL` (page de dons https) **vides = tout éteint** (liens inchangés, aucun bouton, aucune mention). `money.ts` : `appleAff(url)` appliqué aux liens Apple (« Écouter en entier », fiche du disque, source sur la platine) ; ligne « Soutenir Tuneaway » dans les Réglages ; paragraphes « Liens affiliés » / « Dons » dans Conditions quand allumés. Tests : `tests/money.test.ts`.
- À allumer seulement à l'ouverture au public : statut de Tao (micro-entreprise → l'éditeur n'est plus anonyme, mentions légales à revoir), comptes créés par Tao, question Deezer réglée (non commercial sans accord écrit).

### Enseignes affiliées (point 6, 06/12, ÉTEINT)
- `money/config.ts` : `AWIN_AFFID`, `AWIN_MERCHANTS` (Fnac, Cultura, E.Leclerc : « awinmid »), `AMAZON_TAG` (ex. tuneaway-21). Vides = rien ne change.
- `shopAff(nom, url)` (money.ts) → lien Awin cread.php si l'enseigne est configurée, sinon l'URL telle quelle ; appliqué dans drawRetail (ui-shop.ts).
- Amazon n'apparaît dans la liste que si `AMAZON_TAG` est valable. Mention « Liens affiliés » des conditions via `anyAffiliate()`.
- Jamais de prix inventés : ce sont des liens de recherche, aucun prix affiché pour ces enseignes.

## Sécurité (audit du 04/12/2026)
- Vérifié : aucun secret dans le code ni l'historique Git (clé publique seulement) ; Supabase testé en vrai avec la clé publique : lecture, écriture, `delete_my_account` et liste des tables refusées sans connexion ; `npm audit` 0 faille ; robots GitHub aux droits minimaux ; aucun `innerHTML` avec des données venues de l'extérieur (tout passe par `textContent`) ; liens #avis= / #bac= vérifiés et tronqués.
- Règles à garder : jamais de texte externe dans `innerHTML` ; liens via `link()` / `safeHref()` (https/http seulement) ; adresses d'albums via `safeUrl` (data.js).
- Reste à faire avant l'ouverture au public (réglages de Tao) : 2FA sur GitHub et Supabase ; longueur minimale du mot de passe = 8 côté Supabase ; captcha à l'inscription (Turnstile) ; peut-être une CSP (à tester avec soin : JSONP Deezer/iTunes).

## Organisation du code (`src/`)
- `core/` (store = toutes les données ph17:, dom, types), `services/` (data = Apple/Deezer, discogs, liner = MusicBrainz/Wikipédia), `data/` (genres signés, `mondial*.ts` générés).
- `features/` : `atlas/` (globe WebGL, 1038 genres), `bac/`, `platine/`, `shop/` (Discogs, scanner ZXing, alertes), `collection/` (profil, grades XP, passeport, réglages, sauvegarde), `hearts/` (coups de cœur, affichés dans Collection), `community/` (avis /10 partagés par lien).
- `tools/mondial-plus/` (06/12, demande de Tao : « tous les genres » d'Every Noise) : genres reconnus par Wikidata absents de l'Atlas, avec un article Wikipédia fr/en → `src/data/mondial-plus.ts` (`RAW_PLUS`, ajouté à `WORLD`) + `content/<langue>/g5.ts` (nom + pays seulement). Étapes 1-candidats → 2-infos → 3-genres (doublons de l’Atlas, DUP_Q, et non-genres écartés) → 4-artistes → 5-ecrire `--final` → verifier-artistes → 6-lieux (où placer : ville du nom ou de l’infobox Wikipédia « cultural_origins », affichée ; sinon ville des artistes ; sinon ville de musique du pays ; points écartés de 0,45° côté terre) → 5-ecrire `--final` → ecrire-liens → popularite. Bac › « Remplir le bac » : tous les genres qui ont des disques vérifiés (`bacGenres`, ui-bac.ts). Pays : Wikidata (plusieurs pays → celui qui a le plus d'artistes vérifiés), sinon le nom, sinon la majorité des artistes vérifiés (≥ 2 et 60 %), sinon écarté. Fiche = texte Wikipédia (pas d'ADN ni d'histoire écrite à la main). Lot 2 (micro-scènes Spotify) : seulement si Tao le demande.
- `tools/mondial/` : chaîne de fabrication des genres et artistes de l'Atlas (lier-local → valides.json → ecrire-liens → recolter-artistes → verifier-artistes → popularite (score 0–100 de chaque genre : Wikipédia + fans Deezer), exclusions dans exclus.json).

## Pièges connus
- PowerShell 5.1 : `Set-Content`/`Get-Content -Raw` sans encodage cassent les accents (mojibake) et un BOM casse le shebang des `.mjs` → modifier les fichiers avec l'outil Edit, Git Bash ou des scripts `node`.
- Wikimedia : limite sévère (429) → requêtes SPARQL groupées ; ne jamais mettre d'info personnelle dans le User-Agent.
- Discogs : **depuis début décembre 2026, 401 sans clé pour TOUT**. `dGet` passe d'abord par le relais Supabase `tools/supabase/functions/discogs/index.ts` (déployé sous le nom **clever-api**, choisi par Supabase ; constante DISCOGS_FN) (clé DISCOGS_KEY/DISCOGS_SECRET dans les Secrets Supabase, jamais dans le code ; lectures publiques seulement ; origine limitée au site + localhost ; « Verify JWT » désactivé ; guide : `tools/supabase/GUIDE-discogs.md`). Avec la clé d'appli : recherche, éditions (masters/versions), prix OK, mais `releases/{id}` reste 401 (compte utilisateur exigé) → `release(id, hint)` reconstitue la fiche via `database/search` (catno, sinon titre+label+année ; pas de note Discogs). **Compte Discogs lié** (Réglages › Discogs, `features/collection/ui-discogs.ts`, `services/discogs-user.ts`) : OAuth 1.0a HMAC-SHA1 dans le relais (PLAINTEXT refusé par Discogs : 401 au request_token ; ?dgs=err&why=…&msg=… pour diagnostiquer) (`/oauth/start|callback|claim`, table `dgs_pending` de `tools/supabase/discogs.sql`, code aléatoire récupéré par l'appli au retour : marche aussi quand l'iPhone ouvre Discogs à part) ; pass = jeton chiffré AES-GCM (clé tirée de DISCOGS_SECRET) rangé sous `ph17auth:discogs` (jamais exporté) ; synchro = ajouts seulement (`mergeVinyl`), **automatique depuis le 06/12** (voir plus bas) ; fiche d'édition : boutons « + Ma collection / wantlist Discogs ». Relais absent (pas d'en-tête x-phono-relay) → fetch direct → JSONP, comme avant. MusicBrainz renvoie souvent 503.
- **Jamais d'accents graves (backticks) dans un `node -e "…"` lancé depuis Bash** : Bash les exécute comme des commandes (une fois, cela a relancé `publier-racine.sh` sans le vouloir). Utiliser un heredoc `node - <<'EOF'` ou l'outil Edit.
- Le navigateur intégré ne peut pas installer de service worker : la logique du SW est couverte par `tests/sw.test.ts`.
- Ne jamais réutiliser une classe générique (`big`, `on`, `cop`, `ghost`, `pill`…) comme marqueur d'un nouvel élément : elle porte des styles globaux (`.big` = grand bouton avec marges de 20 px → cadre de la visite décalé).
- Heredoc lancé par l'outil Bash : `\\` y devient `\` (un `\\u00a0` écrit une vraie espace insécable) → échappements avec l'outil Edit ou `String.fromCharCode(92)`. Outil Edit : une chaîne qui finit par une espace la perd (une clé de traduction a été cassée ainsi).

## Conditions des API (lues le 04/12/2026, avant monétisation)
- Deezer : non commercial seulement sans accord écrit ; extraits normalement via leur widget ; pas de copie locale → à régler avant tout revenu (accord ou Apple seul).
- Discogs : ne pas faire payer une fonction à base de données Discogs sans accord écrit ; prix, images, collection = non commercial.
- Apple : extraits pour la promotion, près d'un lien vers le magasin. MusicBrainz : abonnement si commercial. Wikipédia / NASA / Unsplash / ZXing : OK avec mention.

## Suite prévue
Prompt « 5 évolutions » (03/12/2026) : lot 1 (Écouter en entier, pressages, logo de l'Atlas), lot 2 (langues) et lot 3 (accueil, installation, visite guidée) faits → lot 4 compte Supabase : **en ligne sur le site principal le 04/12** (avec le correctif de l'écran blanc et le réveil Supabase) → suite : liste de la prochaine séance (traductions partout y compris les pays du globe, Discogs, Communauté publique, prix des enseignes, lancement public). Liaison Discogs : plus tard (choix de Tao). Ensuite : filtres de précision → MusicKit / Capacitor.

### Compteur de visites anonyme (point 11, 06/12)
- `src/features/stats/visit.ts` : une fois par jour et par téléphone, POST `/rest/v1/rpc/count_visit` (clé publique seule, corps "{}"), seulement sur *.github.io, 4 s après le démarrage (app.js).
- Jour du dernier envoi dans `localStorage["tuneaway-visit"]`, volontairement HORS ph17: (ni export ni copie du compte).
- SQL : `tools/supabase/visites.sql` (table visits jour→n, RLS sans règle, fonction security definer) + requête « tableau de bord » en commentaire (visites, comptes, profils, avis) que Tao garde dans l'Éditeur SQL.
- Page Confidentialité : section « Compter les visites » ; LEGAL_VERSION 2026-12-06.

### Synchro Discogs automatique (06/12)
- Deux sens, ajouts seulement. À l'ouverture / retour dans l'app si la dernière synchro a plus de 6 h (`dgsDue`, en silence : toast seulement si quelque chose change).
- Tuneaway → Discogs : disques avec une édition Discogs (`editionOf`), 5 s après l'ajout (`dgsPushNew`) ou pendant la synchro complète ; 20 au plus par passage ; collection vérifiée avant POST (pas de doublon).
- « Déjà vus » `ph17auth:dgsk` {c, w} : un disque retiré d'un côté n'est jamais remis par la synchro. Effacé en déliant.
- Interrupteur Réglages › Discogs « Envoyer mes ajouts vers Discogs » (`link.auto`, oui par défaut).

### Captcha Turnstile + mot de passe 8 (06/12)
- Mot de passe : 8 minimum dans l'appli ET dans Supabase (réglé par Tao).
- `src/features/account/captcha.ts` : Cloudflare Turnstile, clé du site publique `TURNSTILE_KEY` (0x4AAAAAAGijUUklsevKJi53, nom d'hôte taoclogne-oss.github.io) ; clé de test 1x00000000000000000000AA hors github.io ; script chargé seulement à l'ouverture du formulaire ; « interaction-only ».
- Jeton passé à `signUp(…, captchaToken)` / `signIn(…, captchaToken)` ; erreur captcha_failed → message clair. La clé SECRÈTE est seulement dans Supabase (Authentification › Protection contre les attaques), jamais dans le code.
- Ordre impératif : code publié sur le site principal AVANT d'allumer le captcha dans Supabase.

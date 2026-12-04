# PHØNO : installer le relais Discogs (Supabase)

Depuis début décembre 2026, Discogs refuse toute demande sans clé. PHØNO a donc sa propre clé,
gardée secrète dans Supabase. Le site passe par un petit relais (la fonction `discogs`) qui y ajoute la clé.

Environ 10 minutes, sur l'ordinateur. Personne d'autre que toi ne voit la clé : **ne l'envoie jamais dans le chat**.

## 1. Créer l'appli sur Discogs
1. discogs.com → connecte-toi → ouvre **discogs.com/settings/developers**.
2. **Create an Application** :
   - Application Name : `PHØNO`
   - Description : `Atlas musical et collection vinyle, usage non commercial`
   - Callback URL : `https://aodmbhveepqoltepigtr.supabase.co/functions/v1/clever-api/callback`
3. Enregistre. Garde la page ouverte : elle affiche **Consumer Key** et **Consumer Secret**.

## 2. Ranger la clé dans Supabase
1. Supabase → projet `phono` → menu de gauche **Edge Functions** → **Secrets**.
2. Ajoute deux secrets :
   - Name `DISCOGS_KEY` → Value : le **Consumer Key**
   - Name `DISCOGS_SECRET` → Value : le **Consumer Secret**
3. **Save**.

## 3. Créer la fonction
⚠ **Coupe la traduction automatique** de la page avant de coller le code (sinon elle le traduit et le casse).
1. **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nom de la fonction : Supabase en a choisi un au hasard, **clever-api** ; l'appli utilise ce nom (DISCOGS_FN dans src/services/discogs.ts).
3. Efface le code d'exemple, colle **tout** le fichier `tools/supabase/functions/discogs/index.ts`
   (en ligne : https://raw.githubusercontent.com/taoclogne-oss/vinyle/sources/tools/supabase/functions/discogs/index.ts).
4. **Deploy function**.
5. Dans la fonction → onglet **Settings** : désactive **Verify JWT** (« Enforce JWT verification ») → Save.
   Sans ça, les visiteurs sans compte seraient refusés.

## 4. Liaison des comptes Discogs (bouton « Lier » dans Réglages)
1. **SQL Editor** → « + New query » → colle **tout** `tools/supabase/discogs.sql` → **Run** (« Success »).
2. Remplace le code de **clever-api** (voir ci-dessous) par la dernière version.
3. Sur discogs.com/settings/developers → appli PHØNO → **Callback URL** :
   `https://aodmbhveepqoltepigtr.supabase.co/functions/v1/clever-api/oauth/callback` → enregistre.

## Mettre à jour le code plus tard
Fonction **clever-api** → onglet **Code** → Ctrl+A, Suppr, coller le nouveau code → **Deploy**.

## Vérifier
Dis-le à Claude : il vérifie que le relais répond et que le Shop retrouve éditions et prix.

## Bon à savoir
- Sans compte lié, le relais ne fait que **lire** des données publiques (éditions, prix, recherche), seulement pour le site PHØNO.
- Compte lié : le jeton Discogs de la personne reste **chiffré** (le téléphone ne peut rien en faire seul) ; le relais n'agit que sur SON compte (collection, wantlist).
- Limite Discogs : 60 demandes par minute pour toute l'appli. Le relais garde les réponses en mémoire (prix 30 min, le reste 6 h).
- Pour changer la clé un jour : Discogs → regénère le secret → remplace `DISCOGS_SECRET` dans Supabase.

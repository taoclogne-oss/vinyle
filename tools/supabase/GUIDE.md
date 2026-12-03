# PHØNO : créer le compte en ligne (Supabase)

Environ 10 minutes, gratuit, sur l'ordinateur. Supabase est en anglais : les boutons sont cités tels quels.

## 1. Créer le projet
1. Va sur **supabase.com** → « Start your project » → connecte-toi avec **GitHub**.
2. Si on te le demande, crée une organisation : nom au choix, type « Personal », plan **« Free »**.
3. « New project » :
   - **Name** : `phono`
   - **Database Password** : « Generate a password », puis garde-le dans tes mots de passe. Je n'en ai pas besoin : ne me l'envoie pas.
   - **Region** : l'Europe, de préférence « West EU (Paris) ».
   - Le reste : laisse les réglages par défaut.
   - « Create new project », puis attends 1 à 2 minutes.

## 2. Couper l'e-mail de confirmation
Supabase gratuit n'envoie des e-mails qu'à toi : avec la confirmation, personne d'autre ne pourrait s'inscrire.
1. Menu de gauche : **Authentication** → **Sign In / Providers**.
2. Vérifie que « Allow new users to sign up » est **activé**.
3. Ouvre **Email** → décoche **« Confirm email »** → « Save ».

## 3. Créer les tables
1. Menu de gauche : **SQL Editor** → « + New query ».
2. Colle **tout** le fichier `tools/supabase/schema.sql` → « Run ».
3. Résultat attendu : « Success. No rows returned ».
   Si Supabase prévient d'une opération « destructive » : c'est normal (les lignes « drop policy if exists » remplacent des règles), tu peux confirmer.

## 4. M'envoyer 2 valeurs
Bouton **« Connect »** en haut du projet (ou **Project Settings → API Keys**) :
- **Project URL** : `https://….supabase.co`
- **Publishable key** : commence par `sb_publishable_`

Envoie-les-moi dans le chat : elles sont faites pour être publiques.
**Jamais** la clé secrète (`sb_secret_…` ou « service_role »), ni le mot de passe de la base.

## Bon à savoir
- **Pause** : sans aucune visite pendant 7 jours, le projet gratuit se met en pause. Tu reçois un e-mail avant ; pour le relancer : « Restore project » dans Supabase. Pendant la pause, PHØNO marche normalement : seul le compte attend.
- **Mot de passe oublié** : pas encore possible (il faudrait un service d'e-mails). En cas de besoin, tu peux supprimer un compte dans Authentication → Users ; la personne en recrée un, et ses données restent sur son téléphone.
- **Ce que garde un compte** : l'e-mail, les réglages (langue, pressage, visite guidée) et une copie des données (coups de cœur, bacs, wishlist, XP, avis, profil). Rien d'autre, aucun pistage.

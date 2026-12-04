# PHØNO : préparer la Communauté publique (Supabase)

Environ 5 minutes, sur l'ordinateur, dans ton projet Supabase « phono ».

## 0. Couper la traduction du navigateur (important)
La traduction automatique abîme le code collé (« begin; » devient « Commence. »).
Dans la barre d'adresse, icône de traduction → **« Ne jamais traduire ce site »** (ou « Afficher l'original »), puis recharge la page.
Les boutons s'affichent alors en anglais : je les cite en anglais, avec l'emplacement.

## 1. Créer les tables de la Communauté
1. Menu de gauche : **SQL Editor** (icône `>_`) → **« + New query »**.
2. Ouvre le fichier `communaute.sql` que je t'ai envoyé, **sélectionne tout** (Ctrl + A), copie (Ctrl + C), colle dans Supabase (Ctrl + V).
3. Bouton vert **« Run »** en bas à droite.
4. Résultat attendu : **« Success. No rows returned »**.
   Si Supabase prévient d'une opération « destructive » : c'est normal (les lignes « drop policy if exists » remplacent des règles, aucune donnée n'est effacée) → confirme.

## 2. Te déclarer modérateur (une seule fois)
1. Encore **« + New query »** (une nouvelle page vide).
2. Colle cette ligne, en remplaçant l'adresse par **l'e-mail de ton compte PHØNO** :
   ```
   insert into public.pub_admins (user_id) select id from auth.users where email = 'ton-adresse@exemple.fr' on conflict do nothing;
   ```
3. **« Run »**. Résultat attendu : « Success. No rows returned ».
4. Ton e-mail reste chez toi : ne me l'envoie pas, je n'en ai pas besoin.

## 3. Vérifier (30 secondes)
- Menu de gauche **Table Editor** : tu dois voir `pub_profiles`, `pub_reviews`, `pub_reports`, `pub_blocks`, `pub_admins`. Dans `pub_admins` : une ligne (toi).
- Menu de gauche **Storage** : un dossier **avatars** marqué « Public ».

Dis-moi « c'est fait » (ou envoie une capture si un message rouge apparaît).

## Ce que ça installe
- **Lecture ouverte à tous**, même sans compte ; **publier, signaler, bloquer = compte**.
- Chacun ne modifie et n'efface **que ses propres** avis et son profil.
- **Masqué automatiquement après 3 signalements** de personnes différentes ; tu rétablis ou tu supprimes depuis l'écran Modération de l'appli.
- Garde-fous : 20 avis publiés par jour et par compte, 30 signalements par jour, un seul avis par disque et par personne, textes de 600 caractères au plus, pochettes Apple/Deezer seulement.
- Photos de profil : 300 Ko maximum, images seulement, un fichier par compte, signalables.
- « Supprimer mon compte » efface aussi le profil public et les avis.
- Aucune clé secrète, aucun pistage.

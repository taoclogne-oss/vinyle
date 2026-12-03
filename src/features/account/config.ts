/* =====================================================================
   COMPTE EN LIGNE (Supabase, lot 4) : adresse du projet et clé PUBLIQUE.
   · La clé « publishable » (sb_publishable_…) est faite pour être dans le code d'un site :
     elle n'ouvre que ce que les règles de sécurité (RLS, tools/supabase/schema.sql) permettent.
   · JAMAIS la clé secrète (sb_secret_… / service_role) ici, ni le mot de passe de la base.
   · Vides = pas de compte : l'app marche comme avant, sans aucun bouton de compte.
   ===================================================================== */
export const SUPABASE_URL: string = "https://aodmbhveepqoltepigtr.supabase.co";
export const SUPABASE_KEY: string = "sb_publishable_v-DLG3DJ7rvTA1aixEmJNg_JUEOqMju";

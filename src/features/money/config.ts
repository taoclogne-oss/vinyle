/* =====================================================================
   GAGNER DE L'ARGENT (point 7, choix de Tao le 05/12/2026 : dons + affiliation).
   · Tout est ÉTEINT tant que ces valeurs sont vides : aucun bouton, aucun lien modifié.
   · À remplir seulement à l'ouverture au public, une fois le statut (micro-entreprise), le compte de dons
     et le compte d'affiliation Apple créés par Tao — et la question Deezer réglée (non commercial sans accord).
   ===================================================================== */
/** jeton d'affiliation Apple (programme « Apple Services Performance Partners ») : paramètre « at » des liens Apple Music */
export const APPLE_AFFILIATE = "";
/** page de dons (Ko-fi, Buy Me a Coffee…) : adresse https complète */
export const SUPPORT_URL = "";

/* point 6 : liens affiliés vers les enseignes (06/12/2026) — vides = liens de recherche inchangés */
/** Awin (réseau d'affiliation de la Fnac, Cultura, E.Leclerc…) : ton identifiant d'affilié (« awinaffid », chiffres) */
export const AWIN_AFFID = "";
/** identifiant Awin de chaque enseigne (« awinmid », chiffres), donné par Awin une fois ta candidature acceptée */
export const AWIN_MERCHANTS: Record<string, string> = {"Fnac": "", "Cultura": "", "E.Leclerc": ""};
/** Amazon Partenaires : ton identifiant (ex. « tuneaway-21 ») ; vide = Amazon n'apparaît pas dans la liste */
export const AMAZON_TAG = "";

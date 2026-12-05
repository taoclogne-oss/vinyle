/* =====================================================================
   FICHE GENRE — le format unique de chaque genre de Tuneaway.
   Le Bac, l'Atlas, les filtres de précision et (plus tard) MusicKit lisent tous ce même format.
   ===================================================================== */

/** un disque de la Sélection Tuneaway : [artiste, titre, année de première sortie, nom pour la recherche (option), requête (option)] */
export type SelectionDisc = [string, string, number] | [string, string, number, string | null] | [string, string, number, string | null, string | null];

export interface GenreScene {
  /** nom affiché sur l'Atlas et dans le Bac (ex. « City Pop ») */
  nom: string;
  lieu: string;
  /** pays (code ISO à 2 lettres) */
  pays: string;
  /** [longitude, latitude] */
  ll: [number, number];
  annees: string;
  /** couleur d'accent de la scène */
  acc: string;
  photo: string;
  /** artistes au nom japonais (recherche en écriture originale) */
  ja?: boolean;
  histoire: string[];
  selection: SelectionDisc[];
}

export interface GenreSheet {
  id: string;
  /** présence dans le catalogue des genres (nom long, sous-titre, teinte) */
  catalogue?: {nom: string; sous: string; teinte: number};
  /** présente = le genre a sa scène sur l'Atlas */
  scene?: GenreScene;
  /** une ligne par artiste : Nom | décennies | pays | rareté | ambiances | nom japonais (option) */
  artistes: string;
  /** plus tard, avec MusicKit : empreinte du genre (playlists éditoriales Apple, genres Apple, profil) */
  musickit?: {playlists?: string[]; genreIds?: string[]; pays?: string[]; periode?: [number, number]};
}

/** aide à écrire une fiche (vérifiée par TypeScript) */
export const defineGenre = (g: GenreSheet) => g;

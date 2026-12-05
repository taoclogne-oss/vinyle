/* Formes des données partagées par toute l'app. */

/** Un album, quelle que soit sa source (Apple, Deezer, Sélection Tuneaway). */
export interface Album {
  id?: string;
  /** titre */
  t: string;
  /** artiste */
  a: string;
  cover?: string | null;
  year?: number | null;
  /** année de première sortie (curation) */
  y0?: number | null;
  url?: string | null;
  src?: "apple" | "deezer" | string | null;
  genre?: string | null;
  /** scène Tuneaway (ex. "citypop") */
  sc?: string | null;
  /** pays de la scène (code ISO à 2 lettres) */
  cc2?: string | null;
  /** boutique iTunes utilisée (FR, JP, US…) */
  cc?: string | null;
  appleId?: number | string | null;
  dzId?: number | string | null;
  /** pourquoi ce disque est proposé */
  why?: string;
  c1?: string; c2?: string; p?: number;
  [k: string]: unknown;
}

/** Une piste d'album. `src` = extrait 30 s (ou null si aucun). */
export interface Track {
  /** position dans la liste complète (0, 1, 2…) */
  i: number;
  /** numéro sur le disque */
  n: number;
  disc: number;
  t: string;
  a?: string;
  ms: number;
  src: string | null;
  id: string;
  url?: string | null;
}

/** Une face de disque : sa lettre et les positions des pistes qu'elle contient. */
export interface Side { l: string; idx: number[] }

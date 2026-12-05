/* Formes des données de curation (curation.js, artists.js — données encore en JavaScript). */

/** un disque de la Sélection Tuneaway d'une scène */
export interface CurItem {
  a: string; t: string;
  /** année de première sortie */
  y: number;
  /** nom en écriture originale (japonais…) pour la recherche */
  ja: string | null;
  /** requête de recherche particulière */
  q: string | null;
  sc: string;
}
export interface Scene {
  id: string; nom: string; lieu: string; pays: string;
  /** [longitude, latitude] */
  ll: [number, number];
  annees: string; acc: string; photo: string; ja?: boolean;
  histoire: string[];
  items: CurItem[];
  /** décennies présentes dans la Sélection */
  decs: number[];
  /** genre de l'Atlas mondial : ses artistes vérifiés (pas de Sélection Tuneaway) */
  world?: boolean; arts?: Artist[];
}
/** un artiste du catalogue (artists.js) */
/** sel = artiste connu seulement par la Sélection (absent de la liste vérifiée du genre) */
export interface Artist { n: string; ja: string | null; c: string; dec: number[]; tier: number; m: string[]; g?: string; sel?: boolean;
  /** identifiants vérifiés (Deezer, Apple) : on charge SA discographie, jamais celle d'un homonyme */
  dz?: number; am?: number | null;
  /** genre ancien (dates des albums = rééditions) : pas de filtre d'époque sur ses albums */
  anyEra?: boolean }

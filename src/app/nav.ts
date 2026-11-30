/* Aiguillage entre écrans (rempli par app.js) : évite les dépendances circulaires. */
import type {Album} from "../core/types";

export type View = "atlas" | "bac" | "deck" | "heart" | "shop" | "comm" | "coll";
/** at = commencer à ce morceau (numéro dans l'album) */
export interface PlayOpts { queue?: Album[]; ctx?: unknown; autoplay?: boolean; at?: {i: number; t?: number} }

export const NAV = {
  back: "atlas" as string,
  go: (_v: View | string) => {},
  view: (): string => "atlas",
  /** charge le disque sur la platine */
  play: (_al: Album, _o?: PlayOpts) => {},
  /** éditions et prix du vinyle */
  shop: (_al?: Album | null) => {},
  /** ouvre une scène dans l'Atlas */
  scene: (_id: string, _o?: {dec?: number | null}) => {},
  /** remplit le bac avec une scène */
  bac: (_id: string, _dec?: number | null) => {},
  /** redessine les écrans qui dépendent de la collection */
  refresh: () => {}
};

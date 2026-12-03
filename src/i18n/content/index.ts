/* Contenus traduits (fiches de genres, scènes) : un fichier par langue, chargé seulement si besoin.
   Clés : « g:<id>:<champ> » (genres de l'Atlas mondial), « sc:<id>:<champ> » (scènes signées)… */
import type {Lang} from "../i18n";
export async function loadContent(l: Exclude<Lang, "fr">): Promise<Record<string, string> | null> {
  void l;
  return null;   // les fiches arrivent au lot 5
}

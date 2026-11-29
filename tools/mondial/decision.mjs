/* Décision finale sur le lien Wikidata d'un genre, après relecture (tools/mondial/valides.json).
   Renvoie null (pas de lien) ou {qid, fr, en, exact, art} :
   · exact = même genre (sinon le texte est présenté « Pour situer ») ;
   · art = on peut y chercher des artistes (genre + pays + époque). */
import path from "node:path";
import {OUT, readJSON} from "./commun.mjs";

const liens = readJSON(path.join(OUT, "liens.json"), {});
const valides = readJSON(path.join(OUT, "valides.json"), {});
const wd = readJSON(path.join(OUT, "wd-genres.json"), {});

export function decision(id) {
  const v = valides[id], l = liens[id];
  if (v && typeof v === "object") {                       // lien corrigé à la main
    const x = wd[v.qid]; if (!x || (!x.fr && !x.en)) return null;
    return {qid: v.qid, fr: x.fr, en: x.en, exact: !!v.ex, art: !!v.art};
  }
  if (!l || !l.qid || v === false) return null;
  if (l.sur === "exact") return {qid: l.qid, fr: l.fr, en: l.en, exact: v !== "texte", art: v !== "texte"};
  if (v === true) return {qid: l.qid, fr: l.fr, en: l.en, exact: false, art: true};
  if (v === "texte") return {qid: l.qid, fr: l.fr, en: l.en, exact: false, art: false};
  return null;                                             // « proche » non relu : rien
}

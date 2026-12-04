/* =====================================================================
   MA COLLECTION (Shop) : combien coûterait au minimum de racheter tes éditions aujourd'hui, et tes disques
   les plus chers / les plus recherchés. Ce n'est PAS une cote : c'est la somme des plus bas prix en vente
   sur Discogs (hors frais de port, prix de moins de 6 h) pour chacune de tes éditions précises.
   ===================================================================== */
import {owned, editionOf, type VinylEdition} from "../../core/store";
import {price, release, priceCached, releaseCached, type Price, type ReleaseInfo} from "../../services/discogs";
import type {Album} from "../../core/types";

export interface ShelfItem { al: Album; ed: VinylEdition | null; p?: Price; r?: ReleaseInfo }
/** mes vinyles, avec ce qu'on sait déjà de leur édition (sans requête) */
export function shelfItems(): ShelfItem[] {
  return owned().map(it => { const ed = editionOf(it); return {al: it as unknown as Album, ed, p: ed ? priceCached(ed.id) : undefined, r: ed ? releaseCached(ed.id) : undefined}; });
}
const onSale = (p?: Price) => !!p && p.low != null && p.n > 0;
/** total et classements (pur : testé) */
export function shelfValue(items: ShelfItem[]) {
  const withEd = items.filter(x => x.ed), sale = withEd.filter(x => onSale(x.p));
  return {
    total: Math.round(sale.reduce((t, x) => t + (x.p!.low as number), 0) * 100) / 100,
    count: items.length, onSale: sale.length,
    notOnSale: withEd.filter(x => x.p && !onSale(x.p)).length,
    unknown: withEd.filter(x => !x.p).length,
    noEdition: items.length - withEd.length,
    topPrice: sale.slice().sort((a, b) => (b.p!.low as number) - (a.p!.low as number)).slice(0, 3),
    topWanted: withEd.filter(x => x.r && x.r.want > 0).sort((a, b) => b.r!.want - a.r!.want || (b.r!.want / Math.max(1, b.r!.have)) - (a.r!.want / Math.max(1, a.r!.have))).slice(0, 3)
  };
}
/** éditions dont il manque le prix ou la fiche (à demander à Discogs) */
export const missing = (items: ShelfItem[]) => items.filter(x => x.ed && (!x.p || !x.r));
/** met à jour les prix et fiches manquants, un par un (file Discogs : 2 requêtes par édition, 2,6 s chacune) */
export async function refreshShelf(onStep: (done: number, total: number) => void, stillWanted: () => boolean = () => true) {
  const todo = missing(shelfItems()); let k = 0;
  for (const x of todo) {
    if (!stillWanted()) break;
    try { if (!x.p) await price(x.ed!.id); if (!x.r) await release(x.ed!.id, {catno: x.ed!.catno, label: x.ed!.label, y: x.ed!.y}); } catch (e) { /* Discogs muet : on passe au suivant */ }
    onStep(++k, todo.length);
  }
  return k;
}

/* =====================================================================
   ALERTES DE LA WISHLIST VINYLE
   · Pour chaque disque recherché dont l'ÉDITION est précisée : plus bas prix Discogs de cette édition (prix de moins de 6 h).
   · Alerte « prix » : le prix passe sous (ou au niveau de) ton prix visé.
   · Alerte « remis en vente » : l'édition n'était plus en vente, elle l'est de nouveau (si tu as demandé à être prévenu).
   · Vérifié à l'ouverture de l'app et au retour dans l'app (pas plus d'une fois toutes les 6 h) — pas de notification
     quand l'app est fermée : il faudrait un serveur.
   · Tout est rangé dans la wishlist (ph17:want) : dernier prix vu, alerte en cours (vue ou non).
   ===================================================================== */
import {wanted, patchWanted, editionOf, type Wanted, type WantSeen, type WantHit} from "../../core/store";
import {price, PRICE_TTL_H, type Price} from "../../services/discogs";

/** une alerte (nouvelle ou non) et le nouvel état observé, à partir de l'état précédent et du prix du jour (pur : testé) */
export function evaluate(it: Pick<Wanted, "target" | "restock" | "last">, p: Price, now = Date.now()): {last: WantSeen; hit: WantHit | null} {
  const prev = it.last || null, onSale = p.low != null && p.n > 0;
  const under = onSale && it.target != null && p.low! <= it.target;
  const last: WantSeen = {low: onSale ? p.low : null, n: onSale ? p.n : 0, at: now, under};
  let hit: WantHit | null = null;
  if (under && !(prev && prev.under)) hit = {kind: "price", low: p.low, at: now, seen: false};
  else if (it.restock && onSale && prev && prev.n === 0) hit = {kind: "restock", low: p.low, at: now, seen: false};
  return {last, hit};
}
/** disques en alerte non vue */
export const unseenAlerts = () => wanted().filter(it => it.hit && !it.hit.seen);
/** l'utilisateur a vu ses alertes (en ouvrant la Wishlist) */
export function markAlertsSeen() { wanted().forEach(it => { if (it.hit && !it.hit.seen) patchWanted(it, {hit: {...it.hit, seen: true}}, true); }); }

let running: Promise<WantHit[]> | null = null;
/** vérifie la wishlist ; renvoie les NOUVELLES alertes (force = ignorer l'intervalle de 6 h) */
export function checkAlerts(force = false): Promise<WantHit[]> {
  if (running) return running;
  running = (async () => {
    const out: WantHit[] = [], now = Date.now();
    for (const it of wanted().slice()) {
      const ed = editionOf(it); if (!ed) continue;
      if (!force && it.last && now - it.last.at < PRICE_TTL_H * 3600e3) continue;
      let p: Price; try { p = await price(ed.id); } catch (e) { continue; }   // Discogs muet : on réessaiera plus tard
      const r = evaluate(it, p, Date.now());
      patchWanted(it, r.hit ? {last: r.last, hit: r.hit} : {last: r.last}, true);
      if (r.hit) out.push(r.hit);
    }
    return out;
  })().finally(() => { running = null; });
  return running;
}

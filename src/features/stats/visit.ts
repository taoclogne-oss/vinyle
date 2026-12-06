/* =====================================================================
   COMPTEUR DE VISITES (point 11, choix de Tao le 06/12/2026) — pour l'éditeur, jamais affiché dans l'appli.
   · Une fois par jour et par téléphone, l'appli envoie seulement « +1 visite aujourd'hui » (fonction count_visit,
     tools/supabase/visites.sql). Aucun identifiant, aucun cookie, rien sur la personne ni sur ce qu'elle fait.
   · Le jour du dernier envoi est gardé HORS des clés ph17: (pas exporté, pas copié dans le compte : sinon un autre
     appareil restauré ne compterait plus).
   · Seulement sur le site publié (github.io) : ni en local, ni dans les tests. Hors ligne : on réessaiera plus tard.
   ===================================================================== */
import {SUPABASE_URL, SUPABASE_KEY} from "../account/config";

export const VISIT_KEY = "tuneaway-visit";
const today = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

interface Env { now?: Date; host?: string; store?: Pick<Storage, "getItem" | "setItem">; send?: typeof fetch }

/** envoie « +1 visite aujourd'hui » si ce n'est pas déjà fait ; renvoie true si un envoi est parti */
export function countVisit(e: Env = {}): boolean {
  const host = e.host ?? location.hostname, store = e.store ?? localStorage, send = e.send ?? fetch;
  if (!/\.github\.io$/.test(host) || !SUPABASE_URL || !SUPABASE_KEY) return false;
  const day = today(e.now ?? new Date());
  try { if (store.getItem(VISIT_KEY) === day) return false; } catch (x) { return false; }
  send(SUPABASE_URL + "/rest/v1/rpc/count_visit", {method: "POST", headers: {apikey: SUPABASE_KEY, "Content-Type": "application/json"}, body: "{}", keepalive: true})
    .then(r => { if (r.ok) { try { store.setItem(VISIT_KEY, day); } catch (x) { /* */ } } })
    .catch(() => { /* hors ligne : on réessaiera à la prochaine ouverture */ });
  return true;
}

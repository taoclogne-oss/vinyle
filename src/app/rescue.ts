/* =====================================================================
   FILET DE SÉCURITÉ : Tuneaway ne reste jamais sur un écran vide.
   · Démarrage : quand l'app est prête, on le signale (window.__phonoOK) et on retire le message
     « Relancer Tuneaway » posé par index.html s'il est apparu. Démarrage raté → ce message tout de suite.
   · Retour au premier plan (après une appli de streaming, par ex.) : si l'écran est vide,
     Tuneaway se relance tout seul, une fois par minute au plus (jamais de boucle), sinon le message.
   · Rien n'est enregistré dans ph17: (sessionStorage « phono-rescue », effacé à la fermeture).
   ===================================================================== */
type W = Window & {__phonoOK?: boolean; __phonoRescue?: () => void};
const KEY = "phono-rescue";
let booted = false;

/** l'interface est-elle dessinée ? (les onglets et l'Atlas existent et l'Atlas a du contenu) */
export function appEmpty(doc: Document = document): boolean {
  const atlas = doc.getElementById("v-atlas"), tabs = doc.getElementById("tabs");
  return !atlas || !tabs || atlas.childElementCount === 0;
}

/** relancer la page, au plus une fois par minute ; false = déjà tenté il y a peu */
export function reloadOnce(now = Date.now(), reload: () => void = () => location.reload()): boolean {
  let last = 0;
  try { last = Number(sessionStorage.getItem(KEY) || 0); } catch (e) { /* */ }
  if (now - last < 60_000) return false;
  try { sessionStorage.setItem(KEY, String(now)); } catch (e) { /* */ }
  reload(); return true;
}

const rescue = () => { const w = window as W; if (typeof w.__phonoRescue === "function") w.__phonoRescue(); };

/** lance l'app sous surveillance */
export function guardBoot(run: () => unknown): Promise<void> {
  const w = window as W;
  const check = () => {
    if (!booted || document.visibilityState === "hidden") return;
    if (appEmpty() && !reloadOnce()) rescue();
  };
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  return Promise.resolve().then(run).then(() => {
    booted = true; w.__phonoOK = true;
    document.getElementById("rescue")?.remove();
  }, err => {
    console.error("Tuneaway : démarrage impossible", err);
    rescue();
  });
}

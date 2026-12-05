/* =====================================================================
   RÉGLAGES › DISCOGS : lier son compte, synchroniser (collection → Mes vinyles, wantlist → Wishlist), délier.
   + retour de Discogs (?dgs=ok|no|err) et récupération du pass au lancement / au retour dans l'app.
   ===================================================================== */
import {el, btn, sec, toast, openSheet, closeSheet} from "../../core/dom";
import {t as T, fmtDate} from "../../i18n/i18n";
import {dgsReady, dgsLink, dgsPending, dgsStartUrl, dgsClaim, dgsUnlink, dgsSync, dgsCancelPending, onDgs} from "../../services/discogs-user";

let syncing = false;
/** synchronise et le dit (toast) ; renvoie false si Discogs n'a pas répondu */
export async function runSync(after?: () => void): Promise<boolean> {
  if (syncing) return false; syncing = true;
  try {
    const r = await dgsSync();
    toast(T("Synchro Discogs : +{0} vinyles, +{1} recherchés", {0: r.own, 1: r.want}));
    return true;
  } catch (e) { toast(T("Discogs ne répond pas pour l'instant. Réessaie dans un moment.")); return false; }
  finally { syncing = false; if (after) after(); }
}

/** section Discogs des Réglages (rien si le relais n'est pas configuré) */
export function drawDiscogs(b: HTMLElement, redraw: () => void) {
  if (!dgsReady()) return;
  const row = (title: string, sub: string, control: HTMLElement) => { const r = el("div", "srow"); const d = el("div"); d.append(el("b", "", title), el("span", "", sub)); r.append(d, control); b.appendChild(r); };
  b.appendChild(sec("", "Discogs"));
  const l = dgsLink();
  if (!l) {
    if (dgsPending()) row(T("Liaison en cours…"), T("Autorise Tuneaway sur Discogs, puis reviens ici."),
      btn("pill ghost", T("Vérifier"), async () => { if (await dgsClaim()) { toast(T("Discogs lié : {0}", {0: dgsLink()!.user})); redraw(); runSync(redraw); } else toast(T("Liaison en cours…")); }));
    row(T("Lier mon compte Discogs"), T("Importe ta collection et ta wantlist, et ajoute des disques depuis Tuneaway."), btn("pill", T("Lier"), () => location.assign(dgsStartUrl())));
    return;
  }
  const go = btn("pill", syncing ? T("Synchro…") : T("Synchroniser"), async () => { go.disabled = true; go.textContent = T("Synchro…"); await runSync(redraw); });
  go.disabled = syncing;
  row(T("Compte Discogs : {0}", {0: l.user}), l.sync ? T("Dernière synchro : {0}", {0: fmtDate(l.sync)}) : T("Pas encore synchronisé."), go);
  const un = btn("pill ghost", T("Délier"), () => { if (un.dataset.a) { dgsUnlink(); toast(T("Discogs délié.")); redraw(); } else { un.dataset.a = "1"; un.textContent = T("Confirmer"); } });
  row(T("Délier Discogs"), T("Tuneaway oublie l'accès ; les disques déjà importés restent."), un);
  b.appendChild(el("p", "fine", T("Pour retirer aussi l'autorisation côté Discogs : Discogs › Paramètres › Applications.")));
}

/** au lancement : retour de Discogs (?dgs=…) et pass à récupérer ; puis à chaque retour dans l'app */
export function initDiscogs(redraw: () => void) {
  if (!dgsReady()) return;
  onDgs(redraw);
  const sp = new URLSearchParams(location.search), mark = sp.get("dgs");
  if (mark) { sp.delete("dgs"); sp.delete("why"); sp.delete("msg"); try { history.replaceState(null, "", location.pathname + (sp.toString() ? "?" + sp : "") + location.hash); } catch (e) { /* */ } }
  const claim = async (fromMark: boolean) => {
    if (!dgsPending()) {
      /* page ouverte par Discogs dans une fenêtre à part (iPhone) : la liaison se termine dans l'app */
      if (fromMark && mark === "ok" && !dgsLink()) {
        const root = el("div");
        root.append(el("p", "sh-sub", T("C'est fait ! Reviens dans l'app Tuneaway : la liaison s'y termine toute seule.")), btn("big cop", "OK", () => closeSheet()));
        openSheet(root, {half: true});
      }
      return;
    }
    if (await dgsClaim()) { toast(T("Discogs lié : {0}", {0: dgsLink()!.user})); runSync(redraw); }
  };
  if (mark === "no" || mark === "err") { dgsCancelPending(); toast(mark === "no" ? T("Liaison Discogs annulée.") : T("Discogs n'a pas pu être lié. Réessaie.")); }
  else claim(!!mark);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { dgsLink(); claim(false); } });
}

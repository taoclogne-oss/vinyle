/* =====================================================================
   INSTALLER Tuneaway SUR L'ÉCRAN D'ACCUEIL (application web en plein écran, gratuite, sans App Store)
   · iPhone : Safari n'a pas d'invite automatique → tuto pas à pas (Partager › Sur l'écran d'accueil › Ajouter).
   · Android (Chrome) : l'invite du système si elle est prête (beforeinstallprompt), sinon le tuto (menu ⋮).
   · Déjà ouverte depuis l'écran d'accueil : rien à proposer.
   ===================================================================== */
import "./onboarding.css";
import {el, btn, openSheet, closeSheet, toast, infoNote, ICON} from "../../core/dom";
import {hasUserData} from "../../core/store";
import {t as T, tk, nb} from "../../i18n/i18n";

export type Platform = "ios" | "android" | "other";
/** iPhone / iPad (iPadOS se présente comme un Mac tactile), Android, ou autre (ordinateur) */
export function platformOf(ua: string, touchPoints = 0): Platform {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}
export const platform = (): Platform => typeof navigator === "undefined" ? "other" : platformOf(navigator.userAgent || "", navigator.maxTouchPoints || 0);
/** ouverte depuis l'écran d'accueil (app installée) */
export function isStandalone(): boolean {
  try { if (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches) return true; } catch (e) { /* */ }
  return typeof navigator !== "undefined" && (navigator as Navigator & {standalone?: boolean}).standalone === true;
}
/** proposer l'installation : seulement sur un téléphone, dans le navigateur */
export const canOfferInstall = () => !isStandalone() && platform() !== "other";

/* ---------- invite d'installation d'Android (Chrome) : gardée pour le bon moment, pas de bandeau surprise ---------- */
type InstallPrompt = Event & {prompt: () => Promise<void>; userChoice: Promise<{outcome: "accepted" | "dismissed"}>};
let deferred: InstallPrompt | null = null, listening = false;
export function listenInstall() {
  if (listening || typeof window === "undefined") return; listening = true;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e as InstallPrompt; });
  window.addEventListener("appinstalled", () => { deferred = null; });
}
export const hasInstallPrompt = () => !!deferred;
async function promptInstall(): Promise<boolean> {
  const d = deferred; if (!d) return false; deferred = null;
  try { await d.prompt(); return (await d.userChoice).outcome === "accepted"; } catch (e) { return false; }
}

/* ---------- les étapes (texte français = clé de traduction ; les libellés suivent ceux du téléphone) ---------- */
const SVG = {
  share: ICON.share,
  add: '<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/><path d="M12 8v8M8 12h8"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/></svg>',
  install: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>',
  check: ICON.check
};
export interface InstallStep { icon: keyof typeof SVG; text: string }
export function installSteps(p: Platform): InstallStep[] {
  if (p === "android") return [
    {icon: "dots", text: tk("Dans Chrome, ouvre le menu ⋮ en haut à droite.")},
    {icon: "install", text: tk("Touche « Installer l'application » (ou « Ajouter à l'écran d'accueil »).")},
    {icon: "check", text: tk("Confirme : Tuneaway arrive sur ton écran d'accueil.")}];
  return [
    {icon: "share", text: tk("Dans Safari, touche Partager (le carré avec une flèche vers le haut). Pas visible ? Touche d'abord « ••• » en bas de l'écran.")},
    {icon: "add", text: tk("Fais défiler et touche « Sur l'écran d'accueil ».")},
    {icon: "check", text: tk("Touche « Ajouter » : Tuneaway s'ouvre ensuite en plein écran, comme une app.")}];
}

/** le tuto (dans l'écran d'accueil ou dans une fiche des Réglages) */
export function installView(o: {onDone?: () => void} = {}): HTMLElement {
  const box = el("div", "inst");
  if (isStandalone()) { box.appendChild(el("p", "inst-ok", T("C'est fait : tu utilises Tuneaway installée sur ton écran d'accueil."))); return box; }
  let p: Platform = platform() === "android" ? "android" : "ios";
  const seg = el("div", "seg inst-seg"); seg.setAttribute("role", "tablist"); seg.setAttribute("aria-label", T("Ton téléphone"));
  const list = el("ol", "inst-steps"), more = el("div", "inst-more");
  const draw = () => {
    seg.querySelectorAll<HTMLButtonElement>("button").forEach(b => { const on = b.dataset.p === p; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    list.textContent = "";
    installSteps(p).forEach((s, i) => { const li = el("li"), ic = el("span", "inst-ic"); ic.innerHTML = SVG[s.icon]; li.append(el("i", "", String(i + 1).padStart(2, "0")), ic, el("p", "", nb(T(s.text)))); list.appendChild(li); });
    more.textContent = "";
    if (p === "android" && hasInstallPrompt()) more.appendChild(btn("big cop", T("Installer maintenant"), async () => { if (await promptInstall()) { toast(T("Tuneaway est sur ton écran d'accueil.")); if (o.onDone) o.onDone(); } }));
    /* sur iPhone, l'app installée a sa propre mémoire : on le dit avant, et comment y passer ses disques */
    if (p === "ios" && hasUserData()) more.appendChild(infoNote(T("Sur iPhone, l'app installée a sa propre mémoire."), nb(T("Tes disques, bacs et coups de cœur de Safari n'y passent pas tout seuls. Pour les retrouver : Collection › Réglages › Exporter mes données ici, puis Importer une sauvegarde dans l'app installée."))));
  };
  ([["ios", "iPhone"], ["android", "Android"]] as [Platform, string][]).forEach(([id, name]) => { const b = btn(null, name, () => { p = id; draw(); }); b.dataset.p = id; b.setAttribute("role", "tab"); seg.appendChild(b); });
  box.append(seg, list, more);
  draw();
  return box;
}

/** fiche « Installer Tuneaway » (Collection › Réglages) */
export function openInstall() {
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Écran d'accueil")), el("h2", "sh-h", T("Installer Tuneaway")), el("p", "inst-lead", T("Une icône sur ton écran d'accueil, et Tuneaway s'ouvre en plein écran, comme une vraie application. Gratuit, sans App Store.")));
  root.appendChild(installView({onDone: () => closeSheet()}));
  openSheet(root, {closeButton: true});
}

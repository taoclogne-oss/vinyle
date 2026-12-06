/* =====================================================================
   COMPTE EN LIGNE — les écrans : formulaire (accueil et Réglages), Réglages › Compte,
   fiches de choix (deux versions différentes, version plus récente ailleurs), suppression du compte.
   ===================================================================== */
import "./account.css";
import {el, btn, openSheet, closeSheet, toast, sec} from "../../core/dom";
import {t as T, tn, nb, locale} from "../../i18n/i18n";
import {openLegal, LEGAL_VERSION} from "../legal/legal";
import {mountCaptcha} from "./captcha";
import {accountReady, accountUser, accountState, signUp, signIn, signOut, deleteAccount, settle, refresh, bindAccountUI,
  type AuthResult, type Meta, type Summary, type Status} from "./account";

type Mode = "login" | "signup";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** formulaire e-mail + mot de passe (le même à l'accueil et dans Réglages) */
export function authForm(mode: Mode, o: {onDone: (r: Extract<AuthResult, {ok: true}>) => void; onSwitch?: (m: Mode) => void}): HTMLFormElement {
  const f = el("form", "acc-form"); f.noValidate = true;
  const field = (label: string, input: HTMLElement) => { const l = el("label", "pfield"); l.append(el("span", "", label), input); f.appendChild(l); };
  const em = el("input"); em.type = "email"; em.name = "email"; em.autocomplete = "username"; em.inputMode = "email"; em.maxLength = 254; em.required = true; em.spellcheck = false;
  em.setAttribute("autocapitalize", "none"); em.setAttribute("autocorrect", "off"); em.setAttribute("enterkeyhint", "next");
  field(T("E-mail"), em);
  const pw = el("input"); pw.type = "password"; pw.name = "password"; pw.autocomplete = mode === "signup" ? "new-password" : "current-password"; pw.maxLength = 72; pw.required = true;
  pw.setAttribute("enterkeyhint", "go"); if (mode === "signup") pw.minLength = 8;
  const eye = btn("acc-eye", T("Afficher"), () => { const show = pw.type === "password"; pw.type = show ? "text" : "password"; eye.textContent = show ? T("Masquer") : T("Afficher"); eye.setAttribute("aria-pressed", String(show)); });
  eye.setAttribute("aria-pressed", "false");
  const pwr = el("div", "acc-pw"); pwr.append(pw, eye);
  field(mode === "signup" ? T("Mot de passe · 8 caractères minimum") : T("Mot de passe"), pwr);
  /* création de compte : 15 ans ou plus + conditions et confidentialité acceptées (case obligatoire, textes lisibles d'un geste) */
  let agreed = mode !== "signup";
  const chk = btn("acc-check", null, () => { agreed = !agreed; chk.setAttribute("aria-checked", String(agreed)); if (agreed) err.textContent = ""; });
  if (mode === "signup") {
    chk.setAttribute("role", "checkbox"); chk.setAttribute("aria-checked", "false");
    const terms = el("div", "acc-terms"), p = el("p");
    const id = "acc-terms-" + Math.random().toString(36).slice(2, 8); p.id = id; chk.setAttribute("aria-labelledby", id);
    p.append(nb(T("J'ai 15 ans ou plus et j'accepte les conditions d'utilisation et la politique de confidentialité.")) + " ",
      btn("acc-read", T("Conditions d'utilisation"), () => openLegal("terms")), " · ", btn("acc-read", T("Confidentialité"), () => openLegal("privacy")));
    terms.append(chk, p); f.appendChild(terms);
  }
  /* vérification anti-robot (Cloudflare Turnstile) : invisible la plupart du temps */
  const capBox = el("div", "acc-cap"); f.appendChild(capBox);
  const cap = mountCaptcha(capBox);
  const err = el("p", "acc-err"); err.setAttribute("role", "alert"); f.appendChild(err);
  const label = mode === "signup" ? T("Créer mon compte") : T("Me connecter");
  const go = el("button", "big cop", label); go.type = "submit"; f.appendChild(go);
  if (mode === "signup") f.appendChild(el("p", "acc-fine", nb(T("Ton e-mail sert seulement à te connecter. Garde bien ton mot de passe : il ne peut pas encore être réinitialisé par e-mail."))));
  if (o.onSwitch) { const sw = o.onSwitch; f.appendChild(btn("acc-switch", mode === "signup" ? T("Déjà un compte ? Se connecter") : T("Pas encore de compte ? En créer un"), () => sw(mode === "signup" ? "login" : "signup"))); }
  let sending = false;
  f.addEventListener("submit", async e => {
    e.preventDefault(); if (sending) return;
    const email = em.value.trim(), pass = pw.value;
    err.textContent = "";
    if (!EMAIL.test(email)) { err.textContent = T("Cet e-mail ne semble pas valide."); em.focus(); return; }
    if (mode === "signup" ? pass.length < 8 : !pass) { err.textContent = mode === "signup" ? T("Mot de passe trop court : au moins 8 caractères.") : T("Écris ton mot de passe."); pw.focus(); return; }
    if (!agreed) { err.textContent = T("Coche la case pour créer ton compte."); chk.focus(); return; }
    sending = true; go.disabled = true; go.textContent = T("Un instant…"); f.classList.add("busy");
    const tok = await cap.token();
    const r = mode === "signup" ? await signUp(email, pass, {terms: LEGAL_VERSION, terms_at: new Date().toISOString()}, tok) : await signIn(email, pass, tok);
    cap.reset();                                        // un jeton ne sert qu'une fois
    sending = false; go.disabled = false; go.textContent = label; f.classList.remove("busy");
    if (!r.ok) { err.textContent = r.why; return; }
    o.onDone(r);
  });
  return f;
}

/** Réglages › Compte › « Se connecter » : la même fiche pour créer un compte */
export function openAuth(mode: Mode = "login") {
  const root = el("div", "sh-pad acc-sheet");
  const draw = (m: Mode) => {
    root.textContent = "";
    root.append(el("div", "kick", T("Compte Tuneaway")), el("h2", "sh-h", m === "signup" ? T("Créer un compte") : T("Se connecter")),
      el("p", "acc-lead", nb(T("Tes réglages et une copie de ta collection te suivent sur tous tes appareils."))),
      authForm(m, {onSwitch: draw, onDone: r => { closeSheet(); toast(r.fresh ? T("Compte créé") : T("Connecté")); setTimeout(() => { void settle("auto"); }, 350); }}));
  };
  draw(mode);
  openSheet(root, {closeButton: true});
}

/* ---------- Réglages › Compte ---------- */
const when = (at: number) => {
  try {
    const d = new Date(at), today = new Date().toDateString() === d.toDateString();
    return d.toLocaleString(locale(), today ? {hour: "2-digit", minute: "2-digit"} : {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"});
  } catch (e) { return ""; }
};
function statusLine(s: Status, at: number) {
  if (s === "sync") return T("Envoi en cours…");
  if (s === "wait") return T("Modifications en attente d'envoi");
  if (s === "behind") return T("Une version plus récente t'attend");
  if (s === "offline") return T("Hors ligne : envoi au retour du réseau");
  if (s === "conflict") return T("Deux versions différentes : à toi de choisir");
  if (s === "error") return T("Le compte ne répond pas pour l'instant");
  return at ? T("À jour · {0}", {0: when(at)}) : T("À jour");
}
export function drawAccount(b: HTMLElement) {
  if (!accountReady()) return;
  b.appendChild(sec("", T("Compte")));
  const row = (title: string, sub: string, control: HTMLElement) => { const r = el("div", "srow"); const d = el("div"); d.append(el("b", "", title), el("span", "", sub)); r.append(d, control); b.appendChild(r); return r; };
  const u = accountUser();
  if (!u) { row(T("Compte Tuneaway"), T("Retrouve tes réglages et ta collection sur tous tes appareils."), btn("pill cop", T("Se connecter"), () => openAuth("login"))); return; }
  row(u.email || T("Compte Tuneaway"), T("Connecté · réglages synchronisés"), btn("pill ghost", T("Se déconnecter"), async e => {
    (e.currentTarget as HTMLButtonElement).disabled = true; await signOut(); toast(T("Déconnecté · tes données restent sur ce téléphone"));
  })).classList.add("acc-me");
  const st = accountState();
  row(T("Copie de tes données"), statusLine(st.status, st.at), btn("pill", st.status === "conflict" || st.status === "behind" ? T("Choisir") : T("Synchroniser"), e => {
    (e.currentTarget as HTMLButtonElement).disabled = true; void refresh("auto");
  }));
  row(T("Supprimer mon compte"), T("Efface ton compte et sa copie en ligne. Ce téléphone garde tes données."), btn("pill ghost", T("Supprimer"), () => confirmDelete()));
}
function confirmDelete() {
  const root = el("div", "sh-pad"), err = el("p", "acc-err"); err.setAttribute("role", "alert");
  const del = btn("big acc-danger", T("Supprimer définitivement"), async () => {
    del.disabled = true; err.textContent = "";
    const r = await deleteAccount();
    if (!r.ok) { del.disabled = false; err.textContent = r.why; return; }
    closeSheet(); toast(T("Compte supprimé · tes données restent sur ce téléphone"));
  });
  root.append(el("div", "kick", T("Compte Tuneaway")), el("h2", "sh-h", nb(T("Supprimer ton compte ?"))),
    el("p", "acc-lead", nb(T("Ton e-mail, tes réglages et la copie de tes données seront effacés du serveur, pour de bon. Ce qui est sur ce téléphone reste."))),
    err, del, btn("big ghost", T("Annuler"), () => closeSheet()));
  openSheet(root, {closeButton: true});
}

/* ---------- fiches de choix (appelées par le compte) ---------- */
export const deviceName = (code: string | null) => {
  if (!code) return T("un autre appareil");
  const [os, how] = code.split("-");
  return (os === "ios" ? "iPhone / iPad" : os === "android" ? "Android" : T("Ordinateur")) + " · " + (how === "app" ? T("app installée") : T("navigateur"));
};
const sumLine = (s: Summary) => [tn(s.hearts, "{n} coup de cœur", "{n} coups de cœur"), tn(s.crates, "{n} bac", "{n} bacs"), tn(s.plays, "{n} écoute", "{n} écoutes")].join(" · ");
/** une autre fiche ouverte par-dessus remplace celle-ci : la question est alors remise à plus tard */
function whenGone(root: HTMLElement, fn: () => void) {
  const box = document.getElementById("sheetin");
  if (!box || typeof MutationObserver !== "function") return;
  const mo = new MutationObserver(() => { if (!root.isConnected) { mo.disconnect(); fn(); } });
  mo.observe(box, {childList: true});
}
function askConflict(x: {remote: Meta & {sum: Summary}; local: Summary}): Promise<"local" | "remote" | null> {
  return new Promise(res => {
    let done = false; const end = (v: "local" | "remote" | null) => { if (!done) { done = true; res(v); } };
    const root = el("div", "sh-pad acc-choice");
    const opt = (title: string, line: string, sub: string, v: "local" | "remote") => { const o = btn("acc-opt", null, () => { end(v); closeSheet(); }); o.append(el("b", "", title), el("span", "", line), el("i", "", sub)); return o; };
    root.append(el("div", "kick", T("Compte Tuneaway")), el("h2", "sh-h", nb(T("Quelle collection garder ?"))),
      el("p", "acc-lead", nb(T("Ce téléphone et ton compte ont des données différentes. Celle que tu gardes remplace l'autre."))),
      opt(T("Celle du compte"), sumLine(x.remote.sum), T("Copie du {0} · {1}", {0: when(Date.parse(x.remote.saved_at)), 1: deviceName(x.remote.device)}), "remote"),
      opt(T("Celle de ce téléphone"), sumLine(x.local), T("Sur cet appareil"), "local"),
      el("p", "acc-fine", nb(T("Dans le doute : Réglages › Sauvegarde › Exporter d'abord."))),
      btn("big ghost", T("Plus tard"), () => { end(null); closeSheet(); }));
    openSheet(root, {onClose: () => end(null)});
    whenGone(root, () => end(null));
  });
}
function askUpdate(m: Meta): Promise<boolean> {
  return new Promise(res => {
    let done = false; const end = (v: boolean) => { if (!done) { done = true; res(v); } };
    const root = el("div", "sh-pad");
    root.append(el("div", "kick", T("Compte Tuneaway")), el("h2", "sh-h", nb(T("Ta collection a changé ailleurs"))),
      el("p", "acc-lead", nb(T("Une version plus récente vient de {0} ({1}). Mettre ce téléphone à jour ? L'app se recharge.", {0: deviceName(m.device), 1: when(Date.parse(m.saved_at))}))),
      btn("big cop", T("Mettre à jour"), () => { end(true); closeSheet(); }), btn("big ghost", T("Plus tard"), () => { end(false); closeSheet(); }));
    openSheet(root, {onClose: () => end(false)});
    whenGone(root, () => end(false));
  });
}
bindAccountUI({conflict: askConflict, update: askUpdate});

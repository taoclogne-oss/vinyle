/* =====================================================================
   COMPTE EN LIGNE (lot 4) — Supabase, e-mail + mot de passe. « Continuer sans compte » reste possible.
   · Réglages du compte (table profiles) : langue, pressage du disque, visite guidée (is_first_login, tutorial_seen).
     Changés ici → envoyés aussitôt ; connexion sur un autre appareil → appliqués (ph17:lang mis à jour).
   · Copie de tes données (table backups) : les clés « ph17: » comme « Exporter », sauf réglages et reprise de lecture.
     Numérotée (rev) : deux appareils ne s'écrasent jamais sans te demander.
   · Session hors des clés « ph17: » (ph17auth:…) : elle ne part jamais dans un fichier exporté.
   · La bibliothèque Supabase ne se lance que si tu as un compte (ou envoies le formulaire) : sans compte, aucune requête.
   · Serveur en pause ou hors ligne : l'app marche comme avant, le compte attend.
   ===================================================================== */
import type {SupabaseClient} from "@supabase/supabase-js";
import {SUPABASE_URL, SUPABASE_KEY} from "./config";
import {KEY_PREFIX, ONB, saveOnb, onWrite, exportData, hasUserData} from "../../core/store";
import {toast} from "../../core/dom";
import {t as T, getLang, setLang, onLang, isLang} from "../../i18n/i18n";
import {loadVinyl, saveVinyl, applyVinyl, cleanVinyl, type VinylStyle} from "../platine/vinyl-style";
import {platform, isStandalone} from "../onboarding/install";

const P = KEY_PREFIX;
export const SESSION_KEY = "ph17auth:session";
const SYNC_KEY = "ph17auth:sync", RESTORED = "ph17auth:restored";
/** propres à l'appareil ou déjà dans les réglages du compte : jamais dans la copie */
const LOCAL_ONLY = new Set(["lang", "vinyl-style", "onboarding", "resume"]);
/** dans la copie, mais ne déclenchent pas d'envoi à eux seuls (mémoire anti-répétition du Bac) */
const QUIET = new Set(["seen"]);
const DEBOUNCE = 15e3, MAX_WAIT = 120e3, RECHECK = 10 * 60e3;

export const accountReady = () => !!(SUPABASE_URL && SUPABASE_KEY);
export const hasStoredSession = () => { try { return !!localStorage.getItem(SESSION_KEY); } catch (e) { return false; } };

/* ---------- client Supabase, chargé à la demande ---------- */
let cp: Promise<SupabaseClient> | null = null;
function sb(): Promise<SupabaseClient> {
  if (!cp) {
    const p = import("@supabase/supabase-js").then(m => m.createClient(SUPABASE_URL, SUPABASE_KEY, {auth: {storageKey: SESSION_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}}));
    p.catch(() => { if (cp === p) cp = null; });      // hors ligne au premier essai : on réessaiera
    cp = p;
  }
  return cp;
}

/* ---------- état ---------- */
export type Status = "idle" | "sync" | "ok" | "wait" | "behind" | "offline" | "conflict" | "error";
interface Sync { uid: string; rev: number | null; dirty: boolean; at: number; prof: boolean }
export interface Meta { rev: number; saved_at: string; device: string | null }
export interface Summary { hearts: number; crates: number; plays: number }
type Plan = {kind: "none"} | {kind: "push"} | {kind: "restore"; meta: Meta} | {kind: "ask"; meta: Meta};
export type AuthResult = {ok: true; fresh: boolean; tutorialSeen: boolean} | {ok: false; why: string};
/** les fiches qui posent une question (ui-account.ts) */
export interface AccountUI {
  conflict(x: {remote: Meta & {sum: Summary}; local: Summary}): Promise<"local" | "remote" | null>;
  update(x: Meta): Promise<boolean>;
}

let user: {id: string; email: string} | null = null;
let S: Sync | null = null, status: Status = "idle", plan: Plan | null = null, ui: AccountUI | null = null;
let applying = false, busy = false, tutSent = false, touched = false, wired = false, detachedDone = false, hiddenAt = 0;
let pushing: Promise<void> | null = null, again = false, tmr: ReturnType<typeof setTimeout> | null = null, firstDirty = 0;
const subs = new Set<() => void>();
export const onAccount = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const changed = () => subs.forEach(fn => { try { fn(); } catch (e) { /* un écran en erreur ne bloque pas le compte */ } });
const set = (s: Status) => { if (status !== s) { status = s; changed(); } };
export const accountUser = () => user;
/** jeton de la session (rafraîchi si besoin) pour la Communauté publique ; null sans compte (la bibliothèque n'est pas chargée) */
export async function accessToken(): Promise<string | null> {
  if (!user || !accountReady()) return null;
  try { const c = await sb(); const {data} = await c.auth.getSession(); return data.session ? data.session.access_token : null; } catch (e) { return null; }
}
export const accountState = () => ({status, at: S ? S.at : 0});
export const bindAccountUI = (x: AccountUI) => { ui = x; };
/** recharger l'app après une récupération (remplacé dans les tests) */
export let reloadApp = () => { location.reload(); };
export const _setReload = (f: () => void) => { reloadApp = f; };

const readSync = (): Sync | null => { try { const s = JSON.parse(localStorage.getItem(SYNC_KEY) || "null"); return s && typeof s.uid === "string" ? s : null; } catch (e) { return null; } };
const writeSync = (s: Sync | null) => { try { if (s) localStorage.setItem(SYNC_KEY, JSON.stringify(s)); else localStorage.removeItem(SYNC_KEY); } catch (e) { /* */ } };

/* ---------- messages d'erreur lisibles ---------- */
type Err = {code?: string; status?: number; message?: string; name?: string} | null | undefined;
const isOffline = (e: Err) => { const m = String(e && e.message || "").toLowerCase(); return !e || e.name === "AuthRetryableFetchError" || e.name === "TypeError" || (!!e.status && e.status >= 500) || /fetch|network|load failed|timeout|offline/.test(m); };
export function why(e: Err): string {
  const c = String(e && e.code || ""), s = e && e.status || 0, m = String(e && e.message || "").toLowerCase();
  if (c === "invalid_credentials" || /invalid login/.test(m)) return T("E-mail ou mot de passe incorrect.");
  if (c === "user_already_exists" || c === "email_exists" || /already registered/.test(m)) return T("Un compte existe déjà avec cet e-mail : connecte-toi.");
  if (c === "weak_password" || /password should/.test(m)) return T("Mot de passe trop faible : au moins 8 caractères.");
  if (c === "email_address_invalid" || /email.*invalid|invalid.*email/.test(m)) return T("Cet e-mail ne semble pas valide.");
  if (c === "email_not_confirmed") return T("Confirme ton compte avec l'e-mail reçu, puis connecte-toi.");
  if (c === "signup_disabled" || c === "email_provider_disabled") return T("Les inscriptions sont fermées pour l'instant.");
  if (c === "captcha_failed" || /captcha/.test(m)) return T("La vérification anti-robot n'a pas abouti. Réessaie.");
  if (/rate_limit/.test(c) || s === 429) return T("Trop d'essais : réessaie dans quelques minutes.");
  if (isOffline(e)) return T("Le compte ne répond pas pour l'instant. Tes données restent sur ce téléphone.");
  return T("Ça n'a pas marché. Réessaie.");
}

/* ---------- la copie : ce qui part, résumé, compression ---------- */
export function copyData(): Record<string, unknown> {
  const all = exportData().data, out: Record<string, unknown> = {};
  Object.keys(all).forEach(k => { if (!LOCAL_ONLY.has(k.slice(P.length))) out[k] = all[k]; });
  return out;
}
const count = (v: unknown) => Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v as object).length : 0;
export const summarize = (d: Record<string, unknown>): Summary => ({hearts: count(d[P + "heart"]), crates: count(d[P + "crates"]), plays: count(d[P + "log"])});
/** d'où vient la copie (affiché seulement à toi, en cas de choix) */
export const deviceCode = () => (platform() === "ios" ? "ios" : platform() === "android" ? "android" : "desktop") + (isStandalone() ? "-app" : "-web");

const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string) => { const b = atob(s), u = new Uint8Array(new ArrayBuffer(b.length)); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
/** compressée si le navigateur sait le faire (une copie fait ~5 à 10 fois moins lourd), sinon texte brut */
export async function pack(json: string): Promise<{format: "json" | "gzip"; data: string}> {
  try {
    if (typeof CompressionStream === "function") {
      const z = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
      return {format: "gzip", data: b64(new Uint8Array(z))};
    }
  } catch (e) { /* pas de compression ici : texte brut */ }
  return {format: "json", data: json};
}
export async function unpack(format: string, data: string): Promise<string> {
  if (format !== "gzip") return data;
  return new Response(new Blob([unb64(data)]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}

/* ---------- réglages du compte (profiles) ---------- */
interface Row { lang?: string | null; vinyl_style?: unknown; tutorial_seen?: boolean; is_first_login?: boolean }
const tutDone = () => ONB.tour != null;
const localProfile = (): Row => ({lang: getLang(), vinyl_style: loadVinyl(), tutorial_seen: tutDone(), is_first_login: !tutDone()});
const sameVinyl = (a: VinylStyle, b: VinylStyle) => a.finish === b.finish && a.primaryColor === b.primaryColor && a.secondaryColor === b.secondaryColor && a.opacity === b.opacity;

async function pushProfile(p: Row): Promise<boolean> {
  if (!user || !S) return false;
  try {
    const c = await sb();
    const {error} = await c.from("profiles").upsert({id: user.id, ...p, updated_at: new Date().toISOString()});
    if (error) throw error;
    if (p.tutorial_seen) tutSent = true;
    if (S && S.prof) { S.prof = false; writeSync(S); }
    return true;
  } catch (e) { if (S) { S.prof = true; writeSync(S); } return false; }
}
/** connexion : les réglages du compte s'appliquent ici (langue, pressage, visite déjà vue) ; rend « visite déjà vue » */
async function pullProfile(): Promise<boolean> {
  const c = await sb();
  const {data, error} = await c.from("profiles").select("lang,vinyl_style,tutorial_seen").eq("id", user!.id).maybeSingle();
  if (error) throw error;
  if (!data) { await pushProfile(localProfile()); return tutDone(); }
  const r = data as Row, fix: Row = {};
  applying = true;
  try {
    if (isLang(r.lang)) await setLang(r.lang, r.lang === getLang() ? {quiet: true} : {}); else fix.lang = getLang();
    if (r.vinyl_style && typeof r.vinyl_style === "object") { const v = cleanVinyl(r.vinyl_style); if (!sameVinyl(v, loadVinyl())) { saveVinyl(v); applyVinyl(v); } }
    else fix.vinyl_style = loadVinyl();
    if (r.tutorial_seen) { tutSent = true; if (!tutDone()) saveOnb({tour: "done"}); }
    else if (tutDone()) { fix.tutorial_seen = true; fix.is_first_login = false; }
  } finally { applying = false; }
  if (Object.keys(fix).length) await pushProfile(fix);
  return tutDone();
}

/* ---------- la copie (backups) ---------- */
async function fetchMeta(): Promise<Meta | null> {
  const c = await sb();
  const {data, error} = await c.from("backups").select("rev,saved_at,device").eq("id", user!.id).maybeSingle();
  if (error) throw error;
  return (data as Meta | null) || null;
}
async function planCopy(): Promise<Plan> {
  const meta = await fetchMeta(), s = S!;
  if (!meta) return Object.keys(copyData()).length ? {kind: "push"} : {kind: "none"};
  if (s.rev === meta.rev) return s.dirty ? {kind: "push"} : {kind: "none"};
  /* le compte a une autre version : on la prend sans rien demander seulement si ce téléphone n'a rien à perdre */
  const safe = (s.rev != null && !s.dirty) || !hasUserData();
  return safe ? {kind: "restore", meta} : {kind: "ask", meta};
}
async function download(): Promise<{data: Record<string, unknown>; meta: Meta} | null> {
  const c = await sb();
  const {data, error} = await c.from("backups").select("rev,saved_at,device,format,data").eq("id", user!.id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as Meta & {format: string; data: string};
  const obj = JSON.parse(await unpack(row.format, row.data));
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("copie illisible");
  return {data: obj as Record<string, unknown>, meta: {rev: row.rev, saved_at: row.saved_at, device: row.device}};
}
/** remplace les données de ce téléphone par la copie (réglages et reprise de lecture gardés), puis recharge l'app */
function applyCopy(d: Record<string, unknown>, meta: Meta) {
  const mine = (k: string) => k.startsWith(P) && !LOCAL_ONLY.has(k.slice(P.length));
  const before: [string, string][] = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && mine(k)) before.push([k, localStorage.getItem(k) || ""]); }
  try {
    before.forEach(([k]) => { if (!(k in d)) localStorage.removeItem(k); });
    Object.keys(d).forEach(k => { if (mine(k)) localStorage.setItem(k, JSON.stringify(d[k])); });
  } catch (e) {
    /* plus de place sur le téléphone : on remet tout comme avant */
    Object.keys(d).forEach(k => { if (mine(k)) localStorage.removeItem(k); });
    before.forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (x) { /* */ } });
    throw e;
  }
  S = {...S!, rev: meta.rev, dirty: false, at: Date.now()}; writeSync(S);
  try { sessionStorage.setItem(RESTORED, "1"); } catch (e) { /* */ }
  reloadApp();
}
/** deux versions différentes : c'est toi qui choisis (rien n'est écrasé sans ta réponse) */
async function conflict(): Promise<"reload" | "done"> {
  set("conflict");
  const got = await download();
  if (!got) { S!.rev = null; writeSync(S); await pushCopy(); return "done"; }
  const choice = ui ? await ui.conflict({remote: {...got.meta, sum: summarize(got.data)}, local: summarize(copyData())}) : null;
  if (choice === "remote") { applyCopy(got.data, got.meta); return "reload"; }
  if (choice === "local") { set("sync"); await pushCopy(got.meta.rev); return "done"; }
  return "done";      // plus tard : rien ne bouge, la question reviendra
}
/** envoie la copie ; base = version du compte qu'on remplace (refusé si un autre appareil a écrit entre-temps) */
async function pushCopy(force?: number, quiet = false): Promise<void> {
  if (pushing) { again = true; return pushing; }
  const run = async () => {
    if (!user || !S) return;
    const data = copyData();
    if (!Object.keys(data).length) { S.dirty = false; writeSync(S); set("ok"); return; }
    set("sync");
    try {
      const c = await sb(), body = await pack(JSON.stringify(data)), base = force ?? S.rev;
      const row = {saved_at: new Date().toISOString(), device: deviceCode(), ...body};
      const {data: got, error} = base == null
        ? await c.from("backups").insert({id: user.id, rev: 1, ...row}).select("rev").maybeSingle()
        : await c.from("backups").update({rev: base + 1, ...row}).eq("id", user.id).eq("rev", base).select("rev").maybeSingle();
      if (error && error.code !== "23505") throw error;
      if (!got) {                                          // un autre appareil est passé avant
        if (quiet) { set("wait"); return; }
        const meta = await fetchMeta();
        if (meta) { pushing = null; await conflict(); return; }
        S.rev = null; writeSync(S); again = true; return;   // la copie a disparu : on la recrée au prochain envoi
      }
      S.rev = (got as {rev: number}).rev; S.dirty = false; S.at = Date.now(); writeSync(S); set("ok"); changed();
    } catch (e) { set(isOffline(e as Err) ? "offline" : "error"); }
  };
  pushing = run().finally(() => { pushing = null; if (again) { again = false; if (S && S.dirty) schedule(); } });
  return pushing;
}

/* ---------- suivi des changements (écritures « ph17: », langue) ---------- */
function schedule() {
  const now = Date.now(); if (!firstDirty) firstDirty = now;
  if (tmr) clearTimeout(tmr);
  tmr = setTimeout(flush, Math.max(0, Math.min(DEBOUNCE, firstDirty + MAX_WAIT - now)));
}
function flush() {
  if (tmr) { clearTimeout(tmr); tmr = null; }
  firstDirty = 0;
  if (user && S && S.dirty && status !== "conflict") void pushCopy();
}
function onKey(k: string) {
  if (applying) return;
  const data = !LOCAL_ONLY.has(k) && !QUIET.has(k);
  if (!user || !S) {                                       // déconnecté : on retient seulement « ce téléphone a changé »
    if (data && !detachedDone && accountReady()) { detachedDone = true; const s = readSync(); if (s && !s.dirty) { s.dirty = true; writeSync(s); } }
    return;
  }
  if (k === "vinyl-style") { void pushProfile({vinyl_style: loadVinyl()}); return; }
  if (k === "onboarding") { if (tutDone() && !tutSent) void pushProfile({tutorial_seen: true, is_first_login: false}); return; }
  if (!data) return;
  if (!S.dirty) { S.dirty = true; writeSync(S); }
  if (status === "ok" || status === "idle") set("wait");
  schedule();
}
function wire() {
  if (wired) return; wired = true;
  onWrite(onKey);
  onLang(l => { if (user && S && !applying) void pushProfile({lang: l}); });
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { hiddenAt = Date.now(); flush(); }
    else if (user && hiddenAt && Date.now() - hiddenAt > RECHECK) { hiddenAt = 0; void refresh("ask"); }
  });
  if (typeof window !== "undefined") window.addEventListener("online", () => { if (user && status !== "offline") void refresh("ask"); else if (hasStoredSession()) void initAccount(); });
}

/* ---------- connexion ---------- */
async function begin(u: {id: string; email?: string | null}, fresh: boolean): Promise<boolean> {
  user = {id: u.id, email: u.email || ""};
  const old = readSync();
  S = old && old.uid === u.id ? old : {uid: u.id, rev: null, dirty: false, at: 0, prof: false};
  writeSync(S); detachedDone = true; tutSent = false; plan = null;
  set("sync"); changed();
  let seen = tutDone();
  try {
    if (fresh) await pushProfile(localProfile());
    else if (S.prof) await pushProfile(localProfile());
    else seen = await pullProfile();
    plan = await planCopy();
  } catch (e) { set(isOffline(e as Err) ? "offline" : "error"); }
  return seen;
}
/** meta : version des conditions acceptées et date (gardées dans le compte, preuve de l'acceptation) */
export async function signUp(email: string, password: string, meta?: Record<string, string>, captchaToken?: string | null): Promise<AuthResult> {
  try {
    wire();
    const c = await sb();
    const {data, error} = await c.auth.signUp({email: email.trim(), password, options: {...(meta ? {data: meta} : {}), ...(captchaToken ? {captchaToken} : {})}});
    if (error) return {ok: false, why: why(error)};
    if (!data.session || !data.user) return {ok: false, why: T("Confirme ton compte avec l'e-mail reçu, puis connecte-toi.")};
    return {ok: true, fresh: true, tutorialSeen: await begin(data.user, true)};
  } catch (e) { return {ok: false, why: why(e as Err)}; }
}
export async function signIn(email: string, password: string, captchaToken?: string | null): Promise<AuthResult> {
  try {
    wire();
    const c = await sb();
    const {data, error} = await c.auth.signInWithPassword({email: email.trim(), password, ...(captchaToken ? {options: {captchaToken}} : {})});
    if (error) return {ok: false, why: why(error)};
    if (!data.session || !data.user) return {ok: false, why: why(null)};
    return {ok: true, fresh: false, tutorialSeen: await begin(data.user, false)};
  } catch (e) { return {ok: false, why: why(e as Err)}; }
}
/** termine ce que la connexion a préparé : envoyer la copie, la récupérer (l'app se recharge) ou te demander.
    auto = récupère sans demander si ce téléphone n'a rien à perdre ; ask = demande d'abord ; quiet = ne demande rien (lien reçu à l'ouverture) */
export type Mode = "auto" | "ask" | "quiet";
export async function settle(mode: Mode = "auto"): Promise<"reload" | "done"> {
  const p = plan; plan = null;
  if (!p || !user || !S) return "done";
  try {
    if (p.kind === "push") { await pushCopy(); return "done"; }
    if (p.kind === "none") { S.at = Date.now(); writeSync(S); set("ok"); changed(); return "done"; }
    if (p.kind === "restore") {
      if (mode === "quiet" || (mode === "ask" && !(ui && await ui.update(p.meta)))) { set("behind"); return "done"; }
      const got = await download();
      if (!got) { await pushCopy(); return "done"; }
      applyCopy(got.data, got.meta); return "reload";
    }
    if (mode === "quiet") { set("conflict"); return "done"; }
    return await conflict();
  } catch (e) { set(isOffline(e as Err) ? "offline" : "error"); return "done"; }
}
/** « Synchroniser » ou retour dans l'app : réglages du compte, puis la copie */
export async function refresh(mode: Mode = "ask") {
  if (!user || !S || busy) return;
  busy = true;
  try {
    if (S.prof) await pushProfile(localProfile()); else await pullProfile();
    plan = await planCopy();
    await settle(mode);
  } catch (e) { set(isOffline(e as Err) ? "offline" : "error"); }
  finally { busy = false; }
}
/** au démarrage : seulement si une session existe (sinon rien ne part vers Supabase) ; quiet = un lien reçu s'ouvre, on ne le recouvre pas */
export async function initAccount(o: {quiet?: boolean} = {}): Promise<void> {
  if (!accountReady()) return;
  wire();
  try { if (sessionStorage.getItem(RESTORED)) { sessionStorage.removeItem(RESTORED); setTimeout(() => toast(T("Collection mise à jour depuis ton compte")), 900); } } catch (e) { /* */ }
  if (!hasStoredSession() || (user && status !== "offline")) return;
  if (!touched) addEventListener("pointerdown", () => { touched = true; }, {once: true, capture: true});
  try {
    const c = await sb();
    const {data, error} = await c.auth.getSession();
    if (error || !data.session) {
      if (error && isOffline(error as Err)) { offlineUser(); set("offline"); }   // hors ligne : la session reste, on réessaiera
      return;
    }
    c.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT" && user) reset(false); });
    await begin(data.session.user, false);
    await settle(o.quiet ? "quiet" : touched ? "ask" : "auto");
  } catch (e) { offlineUser(); set("offline"); }
}
/** hors ligne au démarrage : on montre quand même ton e-mail (lu dans la session gardée) */
function offlineUser() {
  if (user) return;
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"), u = s && s.user;
    if (u && typeof u.id === "string") { user = {id: u.id, email: u.email || ""}; const old = readSync(); S = old && old.uid === u.id ? old : {uid: u.id, rev: null, dirty: false, at: 0, prof: false}; changed(); }
  } catch (e) { /* */ }
}
function reset(forget: boolean) {
  if (tmr) { clearTimeout(tmr); tmr = null; }
  user = null; S = null; plan = null; firstDirty = 0; detachedDone = false; tutSent = false; status = "idle";
  if (forget) writeSync(null);
  changed();
}
/** se déconnecter : tes données restent sur ce téléphone */
export async function signOut(): Promise<void> {
  if (S && S.dirty && status !== "conflict") { try { await pushCopy(undefined, true); } catch (e) { /* */ } }
  try { const c = await sb(); await c.auth.signOut({scope: "local"}); } catch (e) { /* hors ligne : on oublie quand même la session ici */ }
  try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* */ }
  reset(false);
}
/** supprimer le compte : e-mail, réglages et copie effacés du serveur ; ce téléphone garde tout */
export async function deleteAccount(): Promise<{ok: true} | {ok: false; why: string}> {
  try {
    const c = await sb();
    /* photo de profil publique (Communauté) : le fichier n'est pas effacé par la base, on l'enlève d'abord */
    if (user) { try { await c.storage.from("avatars").remove([user.id + ".jpg"]); } catch (e) { /* pas de photo */ } }
    const {error} = await c.rpc("delete_my_account");
    if (error) return {ok: false, why: why(error)};
    try { await c.auth.signOut({scope: "local"}); } catch (e) { /* le compte n'existe plus */ }
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* */ }
    reset(true);
    return {ok: true};
  } catch (e) { return {ok: false, why: why(e as Err)}; }
}
/** pour les tests : remettre à zéro */
export function _resetAccount() { reset(true); cp = null; pushing = null; again = false; busy = false; applying = false; touched = false; hiddenAt = 0; }

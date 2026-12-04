/* =====================================================================
   COMMUNAUTÉ PUBLIQUE (Supabase, tables pub_* de tools/supabase/communaute.sql)
   · Lire le fil et les profils : ouvert à tous, même sans compte (clé publique seulement, sans charger la bibliothèque Supabase).
   · Publier, signaler, bloquer : avec un compte (jeton de la session, account.ts).
   · Requêtes REST directes (PostgREST / Storage) : petites, et la base fait respecter les règles (RLS) quoi que l'appli envoie.
   · Aucun pistage : rien n'est envoyé tant qu'on n'ouvre pas « Tout le monde » ou qu'on ne publie pas.
   ===================================================================== */
import {SUPABASE_URL as U, SUPABASE_KEY as K} from "../account/config";
import {accountReady, accountUser, accessToken} from "../account/account";
import {rkey, clampNote, REVIEW_MAX, type Review} from "../../core/store";
import {t as T} from "../../i18n/i18n";

export interface PubProfile { id: string; pseudo: string; photo_v: number | null; photo_hidden: boolean; grade: string | null; grade_i: number; variety: number }
export interface PubReview {
  id: string; user_id: string; item_key: string; artist: string; title: string; track: string | null; year: number | null; cover: string | null;
  note: number; body: string; hidden: boolean; created_at: string; author: PubProfile | null;
}
export type Reason = "spam" | "offensive" | "hate" | "sexual" | "other";
export interface ModItem { kind: "review" | "profile"; target: string; author: string; pseudo: string; artist: string | null; title: string | null; track: string | null; body: string | null; hidden: boolean; reports: number; reasons: string[]; last_at: string }

const PROF = "id,pseudo,photo_v,photo_hidden,grade,grade_i,variety";
const REV = "id,user_id,item_key,artist,title,track,year,cover,note,body,hidden,created_at,author:pub_profiles(" + PROF + ")";
export const PAGE = 20;
export const PSEUDO_MIN = 3, PSEUDO_MAX = 24;

/** une erreur lisible (why) + son code d'origine */
export class PubError extends Error {
  code: string; status: number;
  constructor(why: string, code = "", status = 0) { super(why); this.code = code; this.status = status; }
}
export const pubReady = () => accountReady();
export const myId = () => { const u = accountUser(); return u ? u.id : null; };

/** message lisible pour une erreur de la base */
export function pubWhy(code: string, status: number, msg: string): string {
  const m = msg.toLowerCase();
  if (status === 0) return T("La Communauté ne répond pas pour l'instant. Vérifie ta connexion.");
  if (code === "23505" && /pseudo/.test(m)) return T("Ce pseudo est déjà pris.");
  if (code === "23505") return T("C'est déjà fait.");
  if (code === "P0001" && /20 avis/.test(m)) return T("Limite atteinte : 20 avis publiés par jour.");
  if (code === "P0001" && /signalement/.test(m)) return T("Limite atteinte : trop de signalements aujourd'hui.");
  if (code === "23514" || code === "22001") return T("Ce texte n'est pas accepté (longueur ou caractères).");
  if (status === 401 || code === "PGRST301" || /jwt/.test(m)) return T("Ta session a expiré : reconnecte-toi.");
  if (code === "42501" || status === 403) return T("Action non autorisée.");
  if (status >= 500) return T("La Communauté ne répond pas pour l'instant. Vérifie ta connexion.");
  return T("Ça n'a pas marché. Réessaie.");
}

/* ---------- requêtes ---------- */
interface Req { method?: string; body?: unknown; auth?: boolean; prefer?: string; headers?: Record<string, string>; raw?: BodyInit }
async function call<X>(path: string, o: Req = {}): Promise<X> {
  if (!pubReady()) throw new PubError(T("Action non autorisée."), "off", 403);
  const h: Record<string, string> = {apikey: K, ...(o.headers || {})};
  const tok = myId() ? await accessToken() : null;
  if (o.auth && !tok) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  if (tok) h.Authorization = "Bearer " + tok;
  if (o.body !== undefined) h["Content-Type"] = "application/json";
  if (o.prefer) h.Prefer = o.prefer;
  let res: Response;
  try { res = await fetch(U + path, {method: o.method || "GET", headers: h, body: o.raw !== undefined ? o.raw : o.body !== undefined ? JSON.stringify(o.body) : undefined}); }
  catch (e) { throw new PubError(pubWhy("", 0, ""), "net", 0); }
  const txt = await res.text();
  let data: unknown = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
  if (!res.ok) {
    const d = (data || {}) as {code?: string; message?: string; error?: string; statusCode?: string};
    const code = String(d.code || d.error || d.statusCode || ""), msg = String(d.message || d.error || "");
    throw new PubError(pubWhy(code, res.status, msg), code, res.status);
  }
  return data as X;
}
const q = (v: string) => encodeURIComponent(v);

/** adresse de la photo publique (null si pas de photo ou photo masquée après signalements) */
export function avatarUrl(p: Pick<PubProfile, "id" | "photo_v" | "photo_hidden"> | null): string | null {
  if (!p || !p.photo_v || p.photo_hidden || !/^[0-9a-f-]{36}$/i.test(p.id)) return null;
  return U + "/storage/v1/object/public/avatars/" + p.id + ".jpg?v=" + p.photo_v;
}
/** clé d'un avis dans la base (la même que sur le téléphone, bornée) */
export const itemKey = (r: Pick<Review, "a" | "t" | "tr">) => rkey(r).slice(0, 320);
/** pochette acceptée par la base (Apple / Deezer en https) ; sinon rien */
export const okCover = (c: string | null | undefined) => typeof c === "string" && c.length <= 400 && /^https:\/\/([a-z0-9-]+\.)*(mzstatic\.com|dzcdn\.net)\/[^\s"'<>\\]+$/.test(c) ? c : null;
const cut = (s: unknown, n: number) => String(s == null ? "" : s).trim().slice(0, n);

/** ce qui part dans la base pour un avis du téléphone (tout est borné comme dans communaute.sql) */
export function rowOf(r: Review) {
  const y = Number(r.y);
  return {artist: cut(r.a, 80) || "?", title: cut(r.t, 120) || "?", track: r.tr ? cut(r.tr, 120) || null : null, year: y >= 1900 && y <= 2100 ? Math.round(y) : null,
    cover: okCover(r.cover || (r.al && (r.al as {cover?: string}).cover)), note: clampNote(r.note), body: cut(r.text, REVIEW_MAX)};
}
/** un avis public → la forme des avis du téléphone (pour l'écouter, l'ajouter en coup de cœur, ouvrir le Shop) */
export function asReview(p: PubReview): Review {
  const a = p.author;
  return {id: "p" + p.id, a: p.artist, t: p.title, tr: p.track, y: p.year, cover: p.cover, al: null, note: Number(p.note), text: p.body, at: Date.parse(p.created_at) || Date.now(),
    by: {name: a ? a.pseudo : T("Anonyme"), grade: (a && a.grade) || "Débutant", gi: a ? a.grade_i : 0, v: a ? a.variety : 0}};
}

/* ---------- lire (ouvert à tous) ---------- */
/** le fil « Tout le monde », du plus récent au plus ancien ; before = date du dernier avis affiché (page suivante) */
export function feed(before?: string): Promise<PubReview[]> {
  const me = myId();
  let p = "/rest/v1/pub_reviews?select=" + REV + "&order=created_at.desc&limit=" + PAGE;
  /* masqué après signalements : seul son auteur le voit encore (la base le cache aux autres) */
  p += me ? "&or=" + q("(hidden.eq.false,user_id.eq." + me + ")") : "&hidden=eq.false";
  if (before) p += "&created_at=lt." + q(before);
  return call<PubReview[]>(p);
}
export async function getProfile(id: string): Promise<PubProfile | null> {
  const r = await call<PubProfile[]>("/rest/v1/pub_profiles?select=" + PROF + "&id=eq." + q(id) + "&limit=1");
  return r && r[0] || null;
}
export function reviewsOf(id: string): Promise<PubReview[]> {
  const mine = id === myId();
  return call<PubReview[]>("/rest/v1/pub_reviews?select=" + REV + "&user_id=eq." + q(id) + (mine ? "" : "&hidden=eq.false") + "&order=created_at.desc&limit=60");
}

/* ---------- mon profil public ---------- */
let mine: {uid: string; p: PubProfile | null} | null = null;
/** mon profil public (null si je n'ai encore rien publié) ; gardé en mémoire */
export async function myProfile(force = false): Promise<PubProfile | null> {
  const id = myId(); if (!id) return null;
  if (!force && mine && mine.uid === id) return mine.p;
  const p = await getProfile(id); mine = {uid: id, p}; return p;
}
export const knownProfile = () => { const id = myId(); return mine && mine.uid === id ? mine.p : null; };
/** pseudo valable ? (même règle que la base) ; rend le message d'erreur ou "" */
export function pseudoError(s: string): string {
  const v = s.trim();
  if (v.length < PSEUDO_MIN || v.length > PSEUDO_MAX) return T("Ton pseudo : de {0} à {1} caractères.", {0: PSEUDO_MIN, 1: PSEUDO_MAX});
  if (/[\u0000-\u001f\u007f<>"\\]/.test(v)) return T("Ton pseudo contient un caractère interdit.");
  return "";
}
/** crée ou met à jour mon profil public (pseudo, grade, variété) */
export async function saveMyProfile(x: {pseudo?: string; grade?: string; grade_i?: number; variety?: number; photo_v?: number | null}): Promise<PubProfile> {
  const id = myId(); if (!id) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  const body: Record<string, unknown> = {};
  if (x.pseudo !== undefined) body.pseudo = x.pseudo.trim();
  if (x.grade !== undefined) body.grade = cut(x.grade, 30);
  if (x.grade_i !== undefined) body.grade_i = Math.max(0, Math.min(6, Math.round(x.grade_i)));
  if (x.variety !== undefined) body.variety = Math.max(0, Math.min(100, Math.round(x.variety)));
  if (x.photo_v !== undefined) body.photo_v = x.photo_v;
  const had = await myProfile();
  const rows = had
    ? await call<PubProfile[]>("/rest/v1/pub_profiles?id=eq." + q(id) + "&select=" + PROF, {method: "PATCH", body, auth: true, prefer: "return=representation"})
    : await call<PubProfile[]>("/rest/v1/pub_profiles?select=" + PROF, {method: "POST", body: {id, ...body}, auth: true, prefer: "return=representation"});
  const p = rows && rows[0]; if (!p) throw new PubError(pubWhy("", 500, ""), "", 500);
  mine = {uid: id, p}; return p;
}
const dataBlob = (d: string) => { const m = /^data:([^;]+);base64,(.*)$/.exec(d); if (!m) throw new PubError(T("Cette image n'a pas pu être lue"), "img"); const b = atob(m[2]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], {type: m[1]}); };
/** envoie ma photo (petite image JPEG carrée) ; null = la retirer */
export async function setMyPhoto(jpeg: string | null): Promise<PubProfile> {
  const id = myId(); if (!id) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  const path = "/storage/v1/object/avatars/" + id + ".jpg";
  if (jpeg) {
    const blob = dataBlob(jpeg);
    if (blob.size > 300 * 1024) throw new PubError(T("Photo trop lourde (300 Ko au plus)."), "big");
    await call(path, {method: "POST", auth: true, raw: blob, headers: {"Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "3600"}});
    const v = ((knownProfile() || {photo_v: 0}).photo_v || 0) + 1;
    return saveMyProfile({photo_v: v});
  }
  try { await call(path, {method: "DELETE", auth: true}); } catch (e) { /* déjà absente */ }
  return saveMyProfile({photo_v: null});
}

/* ---------- publier mes avis ---------- */
/** publie (ou met à jour) un avis du téléphone ; le profil public doit exister */
export async function publish(r: Review, by?: {grade: string; gi: number; v: number}): Promise<PubReview> {
  const id = myId(); if (!id) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  if (by) { try { await saveMyProfile({grade: by.grade, grade_i: by.gi, variety: by.v}); } catch (e) { /* le grade attendra */ } }
  const key = itemKey(r), row = rowOf(r);
  const old = await call<{id: string}[]>("/rest/v1/pub_reviews?select=id&user_id=eq." + q(id) + "&item_key=eq." + q(key) + "&limit=1", {auth: true});
  const got = old && old[0]
    ? await call<PubReview[]>("/rest/v1/pub_reviews?id=eq." + q(old[0].id) + "&select=" + REV, {method: "PATCH", body: row, auth: true, prefer: "return=representation"})
    : await call<PubReview[]>("/rest/v1/pub_reviews?select=" + REV, {method: "POST", body: {...row, user_id: id, item_key: key}, auth: true, prefer: "return=representation"});
  const p = got && got[0]; if (!p) throw new PubError(pubWhy("", 500, ""), "", 500);
  return p;
}
/** retire de la Communauté (l'avis reste sur le téléphone) */
export async function unpublish(r: Pick<Review, "a" | "t" | "tr">): Promise<void> {
  const id = myId(); if (!id) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  await call("/rest/v1/pub_reviews?user_id=eq." + q(id) + "&item_key=eq." + q(itemKey(r)), {method: "DELETE", auth: true});
}
export async function unpublishId(rid: string): Promise<void> {
  const id = myId(); if (!id) throw new PubError(T("Connecte-toi pour continuer."), "auth", 401);
  await call("/rest/v1/pub_reviews?user_id=eq." + q(id) + "&id=eq." + q(rid), {method: "DELETE", auth: true});
}

/* ---------- signaler, bloquer ---------- */
export async function report(target: {review?: string; profile?: string}, reason: Reason): Promise<void> {
  const body = target.review ? {review_id: target.review, reason} : {profile_id: target.profile, reason};
  try { await call("/rest/v1/pub_reports", {method: "POST", body, auth: true, prefer: "return=minimal"}); }
  catch (e) { if ((e as PubError).code !== "23505") throw e; }        // déjà signalé par moi : rien à refaire
}
export async function block(uid: string): Promise<void> {
  try { await call("/rest/v1/pub_blocks", {method: "POST", body: {blocked: uid}, auth: true, prefer: "return=minimal"}); }
  catch (e) { if ((e as PubError).code !== "23505") throw e; }
}
export const unblock = (uid: string) => call<void>("/rest/v1/pub_blocks?blocked=eq." + q(uid), {method: "DELETE", auth: true});
export async function myBlocks(): Promise<PubProfile[]> {
  const r = await call<{blocked: string; p: PubProfile | null}[]>("/rest/v1/pub_blocks?select=blocked,p:pub_profiles(" + PROF + ")&order=created_at.desc", {auth: true});
  return (r || []).map(x => x.p || {id: x.blocked, pseudo: "?", photo_v: null, photo_hidden: false, grade: null, grade_i: 0, variety: 0});
}

/* ---------- modération (Tao) ---------- */
let admin: {uid: string; on: boolean} | null = null;
export async function isAdmin(): Promise<boolean> {
  const id = myId(); if (!id) return false;
  if (admin && admin.uid === id) return admin.on;
  try { const r = await call<{user_id: string}[]>("/rest/v1/pub_admins?select=user_id", {auth: true}); admin = {uid: id, on: !!(r && r.length)}; }
  catch (e) { return false; }
  return admin.on;
}
export const modQueue = () => call<ModItem[]>("/rest/v1/rpc/mod_queue", {method: "POST", body: {}, auth: true});
export const modSetHidden = (kind: "review" | "profile", target: string, hide: boolean) => call<void>("/rest/v1/rpc/mod_set_hidden", {method: "POST", body: {kind, target, hide}, auth: true});
export const modDelete = (target: string) => call<void>("/rest/v1/rpc/mod_delete_review", {method: "POST", body: {target}, auth: true});

/** pour les tests */
export function _resetPublic() { mine = null; admin = null; }

/* =====================================================================
   PHØNO — relais Discogs (fonction Supabase, déployée sous le nom « clever-api »)
   Depuis décembre 2026, Discogs refuse toute requête sans clé. La clé de l'appli PHØNO
   reste ICI, côté serveur : DISCOGS_KEY et DISCOGS_SECRET sont rangées dans Supabase
   (Edge Functions → Secrets), jamais dans le code du site ni dans la conversation.

   1) Lectures publiques (sans compte Discogs) : éditions d'un master, prix, recherche.
      Petite mémoire (prix 30 min, le reste 6 h) pour ménager la limite Discogs (60 / minute).
      Adresse : …/functions/v1/clever-api?p=<chemin Discogs encodé>
   2) Liaison du compte Discogs de la personne (OAuth 1.0a, signature HMAC-SHA1) :
      …/oauth/start?n=<code>&back=<site>  → Discogs demande « autoriser PHØNO ? »
      …/oauth/callback                      → jeton rangé quelques minutes dans la table dgs_pending
      …/oauth/claim?n=<code>                → l'appli récupère son « pass » (une seule fois)
      Le pass est le jeton Discogs CHIFFRÉ (AES-GCM, clé tirée de DISCOGS_SECRET) : le téléphone
      le garde mais ne peut rien en faire seul ; le relais le déchiffre et signe chaque demande.
   3) Demandes au nom de la personne (en-tête x-dgs = le pass) : sa collection, sa wantlist,
      ajouter un disque à sa collection ou à sa wantlist, fiches d'édition. Seulement SON compte.
   Seulement depuis le site PHØNO (et l'ordinateur de travail : localhost).
   « Verify JWT » doit être DÉSACTIVÉ pour cette fonction (les visiteurs sans compte s'en servent aussi).
   ===================================================================== */

const PATHS = [/^releases\/\d+$/, /^masters\/\d+\/versions$/, /^marketplace\/stats\/\d+$/, /^database\/search$/];
const ORIGIN = /^(https:\/\/taoclogne-oss\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const SITE = "https://taoclogne-oss.github.io";
const HOME = SITE + "/vinyle/";
const UA = "PHONO/1.0 +https://taoclogne-oss.github.io/vinyle/";
const API = "https://api.discogs.com/";
const MAX_MEMO = 400;
const PENDING_MIN = 15;
const NONCE = /^[A-Za-z0-9_-]{20,64}$/;

export interface Env { key?: string; secret?: string; sbUrl?: string; sbKey?: string }
type Memo = {at: number; status: number; body: string};
const memo = new Map<string, Memo>();
/** durée de mémoire : un prix jamais plus de 30 min (règle Discogs : moins de 6 h), le catalogue 6 h */
/** mémoire du relais : 15 min pour les prix, 30 min pour le catalogue. Avec les 5 h 30 du téléphone,
 *  rien n'est affiché plus de 6 h après Discogs (conditions de l'API Discogs). */
const ttl = (path: string) => (path.startsWith("marketplace/") ? 15 : 30) * 60e3;
export function _resetMemo() { memo.clear(); }

/* ---------- chiffrement du pass (AES-GCM) ---------- */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function aesKey(secret: string) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode("phono-dgs|" + secret));
  return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function seal(secret: string, data: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, await aesKey(secret), enc.encode(JSON.stringify(data))));
  const all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12);
  return b64u(all);
}
export async function unseal<T>(secret: string, s: string): Promise<T | null> {
  try {
    const all = unb64u(s);
    const p = await crypto.subtle.decrypt({name: "AES-GCM", iv: all.slice(0, 12)}, await aesKey(secret), all.slice(12));
    return JSON.parse(dec.decode(p)) as T;
  } catch (e) { return null; }
}

/* ---------- OAuth 1.0a, signature HMAC-SHA1 (RFC 5849) ---------- */
type Pass = {t: string; s: string; u: string};
const q = (v: string) => encodeURIComponent(v);
/** encodage RFC 3986 exigé par OAuth (encodeURIComponent laisse passer ! ' ( ) *) */
const pct = (v: string) => encodeURIComponent(v).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
/** signature HMAC-SHA1 d'une demande : méthode, adresse (paramètres de l'adresse compris), paramètres oauth */
export async function hmacSig(method: string, url: string, params: Record<string, string>, cs: string, ts: string): Promise<string> {
  const u = new URL(url), all: [string, string][] = Object.entries(params);
  u.searchParams.forEach((v, k) => all.push([k, v]));
  const norm = all.map(([k, v]) => [pct(k), pct(v)]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).map(([k, v]) => k + "=" + v).join("&");
  const bs = method.toUpperCase() + "&" + pct(u.origin + u.pathname) + "&" + pct(norm);
  const key = await crypto.subtle.importKey("raw", enc.encode(pct(cs) + "&" + pct(ts)), {name: "HMAC", hash: "SHA-1"}, false, ["sign"]);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(bs)))));
}
async function oauth(env: Env, method: string, url: string, extra: Record<string, string>, tokenSecret = ""): Promise<string> {
  const o: Record<string, string> = {oauth_consumer_key: env.key!, oauth_nonce: crypto.randomUUID().replace(/-/g, ""),
    oauth_signature_method: "HMAC-SHA1", oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_version: "1.0", ...extra};
  o.oauth_signature = await hmacSig(method, url, o, env.secret!, tokenSecret);
  return "OAuth " + Object.entries(o).map(([k, v]) => `${k}="${pct(v)}"`).join(", ");
}
/** message d'erreur de Discogs, nettoyé (pour comprendre un refus ; jamais de secret dedans) */
const why = async (r: Response) => { try { return q((await r.text()).replace(/[^\w .,:'-]/g, "").slice(0, 80)); } catch (e) { return ""; } };
const form = (s: string) => Object.fromEntries(new URLSearchParams(s));

/* ---------- table dgs_pending (le pass attend que l'appli vienne le chercher) ---------- */
function sbHead(env: Env): Record<string, string> {
  const k = env.sbKey || "";
  return {"apikey": k, ...(k.startsWith("ey") ? {"Authorization": "Bearer " + k} : {}), "Content-Type": "application/json"};
}

/** adresse publique de la fonction (…/functions/v1/<nom>), retrouvée depuis l'adresse appelée */
function selfUrl(env: Env, url: URL) {
  const parts = url.pathname.split("/").filter(Boolean), i = parts.indexOf("oauth");
  const name = i > 0 ? parts[i - 1] : parts[parts.length - 1];
  return (env.sbUrl || url.origin).replace(/\/$/, "") + "/functions/v1/" + name;
}
/** retour vers le site PHØNO seulement (jamais ailleurs) */
function safeBack(b: string | null) {
  try { const u = new URL(b || ""); return ORIGIN.test(u.origin) ? u.origin + u.pathname : HOME; } catch (e) { return HOME; }
}
const redirect = (to: string) => new Response(null, {status: 302, headers: {"Location": to, "Cache-Control": "no-store"}});
const withMark = (back: string, v: string) => back + (back.includes("?") ? "&" : "?") + "dgs=" + v;
/* « why » : où ça a bloqué (rt = jeton provisoire Discogs, sb = table, at = jeton définitif, id = nom du compte, ex = imprévu) — jamais de secret */

async function oauthRoute(step: string, url: URL, env: Env, f: typeof fetch, out: (s: number, b: string) => Response, err: (s: number, m: string) => Response): Promise<Response> {
  const base = {"User-Agent": UA};
  if (step === "start") {
    const n = url.searchParams.get("n") || "", back = safeBack(url.searchParams.get("back"));
    if (!NONCE.test(n)) return err(400, "nonce");
    const st = await seal(env.secret!, {n, back, at: Date.now()});
    const cb = selfUrl(env, url) + "/oauth/callback?st=" + st;
    const r = await f(API + "oauth/request_token", {headers: {...base, "Content-Type": "application/x-www-form-urlencoded", "Authorization": await oauth(env, "GET", API + "oauth/request_token", {oauth_callback: cb})}});
    if (!r.ok) return redirect(withMark(back, "err&why=rt" + r.status + "&msg=" + await why(r)));
    const t = form(await r.text());
    if (!t.oauth_token || !t.oauth_token_secret) return redirect(withMark(back, "err&why=rt0"));
    /* le secret provisoire attend le retour de Discogs dans la table (chiffré lui aussi) */
    const sv = await f(env.sbUrl + "/rest/v1/dgs_pending", {method: "POST", headers: {...sbHead(env), "Prefer": "resolution=merge-duplicates,return=minimal"},
      body: JSON.stringify({n, rts: await seal(env.secret!, t.oauth_token_secret), blob: null, username: null})});
    if (!sv.ok) return redirect(withMark(back, "err&why=sb" + sv.status));
    return redirect("https://www.discogs.com/oauth/authorize?oauth_token=" + q(t.oauth_token));
  }
  if (step === "callback") {
    const st = await unseal<{n: string; back: string; at: number}>(env.secret!, url.searchParams.get("st") || "");
    const back = st ? safeBack(st.back) : HOME;
    const tok = url.searchParams.get("oauth_token"), ver = url.searchParams.get("oauth_verifier");
    if (!st || !tok || !ver || Date.now() - st.at > PENDING_MIN * 60e3) return redirect(withMark(back, "no"));
    const tbl = env.sbUrl + "/rest/v1/dgs_pending?n=eq." + q(st.n);
    const row = await f(tbl + "&select=rts", {headers: sbHead(env)});
    const rows = row.ok ? await row.json() as {rts: string | null}[] : [];
    const rts = rows.length && rows[0].rts ? await unseal<string>(env.secret!, rows[0].rts) : null;
    if (!rts) return redirect(withMark(back, "no"));
    const r = await f(API + "oauth/access_token", {method: "POST", headers: {...base, "Content-Type": "application/x-www-form-urlencoded", "Authorization": await oauth(env, "POST", API + "oauth/access_token", {oauth_token: tok, oauth_verifier: ver}, rts)}});
    if (!r.ok) return redirect(withMark(back, "err&why=at" + r.status + "&msg=" + await why(r)));
    const a = form(await r.text());
    if (!a.oauth_token || !a.oauth_token_secret) return redirect(withMark(back, "err&why=at0"));
    const id = await f(API + "oauth/identity", {headers: {...base, "Authorization": await oauth(env, "GET", API + "oauth/identity", {oauth_token: a.oauth_token}, a.oauth_token_secret)}});
    const who = id.ok ? await id.json() as {username?: string} : {};
    if (!who.username) return redirect(withMark(back, "err&why=id" + id.status));
    const pass = await seal(env.secret!, {t: a.oauth_token, s: a.oauth_token_secret, u: who.username} as Pass);
    const sv = await f(tbl, {method: "PATCH", headers: {...sbHead(env), "Prefer": "return=minimal"}, body: JSON.stringify({blob: pass, username: who.username, rts: null})});
    return redirect(withMark(back, sv.ok ? "ok" : "err"));
  }
  if (step === "claim") {
    const n = url.searchParams.get("n") || "";
    if (!NONCE.test(n)) return err(400, "nonce");
    const h = sbHead(env), tbl = env.sbUrl + "/rest/v1/dgs_pending";
    const old = new Date(Date.now() - PENDING_MIN * 60e3).toISOString();
    await f(tbl + "?created_at=lt." + q(old), {method: "DELETE", headers: h}).catch(() => null);   // ménage
    const r = await f(tbl + "?n=eq." + q(n) + "&blob=not.is.null&select=blob,username", {headers: h});
    const rows = r.ok ? await r.json() as {blob: string; username: string}[] : [];
    if (!rows.length) return err(404, "pending");
    await f(tbl + "?n=eq." + q(n), {method: "DELETE", headers: h});
    return out(200, JSON.stringify({pass: rows[0].blob, user: rows[0].username}));
  }
  return err(404, "route");
}

/* ---------- demandes au nom de la personne : seulement SON compte ---------- */
function userAllowed(method: string, path: string, user: string): boolean {
  const u = user.toLowerCase(), m = /^users\/([^/]+)\/(.+)$/.exec(path);
  if (method === "GET" && (path === "oauth/identity" || PATHS.some(r => r.test(path)))) return true;
  if (!m || decodeURIComponent(m[1]).toLowerCase() !== u) return false;
  const rest = m[2];
  if (method === "GET") return /^collection\/folders\/0\/releases$/.test(rest) || /^collection\/releases\/\d+$/.test(rest) || /^wants$/.test(rest);
  if (method === "POST") return /^collection\/folders\/1\/releases\/\d+$/.test(rest);
  if (method === "PUT" || method === "DELETE") return /^wants\/\d+$/.test(rest);
  return false;
}

export async function handle(req: Request, env: Env, f: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url);
  const origin = req.headers.get("origin") || "";
  const okOrigin = ORIGIN.test(origin);
  const head: Record<string, string> = {
    "Access-Control-Allow-Origin": okOrigin ? origin : SITE, "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "x-dgs",
    "Access-Control-Expose-Headers": "x-phono-relay", "x-phono-relay": "1"
  };
  const out = (status: number, body: string) => new Response(body, {status, headers: {...head, "Content-Type": "application/json; charset=utf-8"}});
  const err = (status: number, message: string) => out(status, JSON.stringify({message}));

  if (req.method === "OPTIONS") return new Response(null, {status: 204, headers: {...head, "Access-Control-Max-Age": "86400"}});
  if (!env.key || !env.secret) return err(503, "not configured");

  /* liaison : start et callback sont des pages ouvertes par le navigateur (pas d'origine), claim vient de l'appli */
  const oa = /\/oauth\/(start|callback|claim)\/?$/.exec(url.pathname);
  if (oa) {
    if (oa[1] === "claim" && !okOrigin) return err(403, "origin");
    if (!env.sbUrl || !env.sbKey) return err(503, "not configured");
    try { return await oauthRoute(oa[1], url, env, f, out, err); } catch (e) { return oa[1] === "claim" ? err(502, "discogs unreachable") : redirect(withMark(HOME, "err&why=ex")); }
  }

  if (!okOrigin) return err(403, "origin");
  const p = url.searchParams.get("p") || "";
  const i = p.indexOf("?");
  const path = i < 0 ? p : p.slice(0, i);
  const qp = new URLSearchParams(i < 0 ? "" : p.slice(i + 1));
  for (const k of ["key", "secret", "token", "oauth_token"]) qp.delete(k);   // personne ne glisse ses propres identifiants
  const qs = qp.toString();
  const target = API + path + (qs ? "?" + qs : "");
  const base = {"User-Agent": UA, "Accept": "application/vnd.discogs.v2.discogs+json"};

  /* au nom de la personne */
  const raw = req.headers.get("x-dgs");
  if (raw) {
    const pass = await unseal<Pass>(env.secret, raw);
    if (!pass) return err(401, "pass");
    if (!userAllowed(req.method, path, pass.u)) return err(400, "path");
    let r: Response;
    try { r = await f(target, {method: req.method, headers: {...base, "Authorization": await oauth(env, req.method, target, {oauth_token: pass.t}, pass.s), ...(req.method === "GET" ? {} : {"Content-Length": "0"})}}); }
    catch (e) { return err(502, "discogs unreachable"); }
    return out(r.status, await r.text());
  }

  /* lectures publiques avec la clé de l'appli */
  if (req.method !== "GET") return err(405, "method");
  if (!PATHS.some(r => r.test(path))) return err(400, "path");
  const m = memo.get(target);
  if (m && Date.now() - m.at < ttl(path)) return out(m.status, m.body);
  let r: Response;
  try { r = await f(target, {headers: {...base, "Authorization": `Discogs key=${env.key}, secret=${env.secret}`}}); }
  catch (e) { return err(502, "discogs unreachable"); }
  const body = await r.text();
  if (r.ok || r.status === 404) {
    if (memo.size >= MAX_MEMO) memo.delete(memo.keys().next().value as string);
    memo.set(target, {at: Date.now(), status: r.status, body});
  }
  return out(r.status, body);
}

/* lancement dans Supabase (Deno) ; ignoré pendant les tests */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const D = (globalThis as any).Deno;
if (D && typeof D.serve === "function") {
  const sk = (() => { try { const j = JSON.parse(D.env.get("SUPABASE_SECRET_KEYS") || "{}"); const v = Object.values(j)[0]; return typeof v === "string" ? v : ""; } catch (e) { return ""; } })();
  D.serve((req: Request) => handle(req, {key: (D.env.get("DISCOGS_KEY") || "").trim(), secret: (D.env.get("DISCOGS_SECRET") || "").trim(),
    sbUrl: D.env.get("SUPABASE_URL"), sbKey: sk || D.env.get("SUPABASE_SERVICE_ROLE_KEY")}));
}

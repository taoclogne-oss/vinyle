/* =====================================================================
   PHØNO — relais Discogs (fonction Supabase « discogs »)
   Depuis décembre 2026, Discogs refuse toute requête sans clé. La clé de l'appli PHØNO
   reste ICI, côté serveur : DISCOGS_KEY et DISCOGS_SECRET sont rangées dans Supabase
   (Edge Functions → Secrets), jamais dans le code du site ni dans la conversation.
   · seulement des LECTURES de données publiques : fiche d'une édition, éditions d'un master,
     prix (plus bas + nombre en vente), recherche ;
   · seulement depuis le site PHØNO (et l'ordinateur de travail : localhost) ;
   · petite mémoire (prix 30 min, le reste 6 h) pour ménager la limite Discogs (60 / minute).
   Adresse : https://<projet>.supabase.co/functions/v1/discogs?p=<chemin Discogs encodé>
   « Verify JWT » doit être DÉSACTIVÉ pour cette fonction (les visiteurs sans compte s'en servent aussi).
   ===================================================================== */

const PATHS = [/^releases\/\d+$/, /^masters\/\d+\/versions$/, /^marketplace\/stats\/\d+$/, /^database\/search$/];
const ORIGIN = /^(https:\/\/taoclogne-oss\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const SITE = "https://taoclogne-oss.github.io";
const UA = "PHONO/1.0 +https://taoclogne-oss.github.io/vinyle/";
const MAX_MEMO = 400;

type Memo = {at: number; status: number; body: string};
const memo = new Map<string, Memo>();
/** durée de mémoire : un prix jamais plus de 30 min (règle Discogs : moins de 6 h), le catalogue 6 h */
const ttl = (path: string) => (path.startsWith("marketplace/") ? 30 : 360) * 60e3;

export function _resetMemo() { memo.clear(); }

export async function handle(req: Request, env: {key?: string; secret?: string}, f: typeof fetch = fetch): Promise<Response> {
  const origin = req.headers.get("origin") || "";
  const okOrigin = ORIGIN.test(origin);
  const head: Record<string, string> = {
    "Access-Control-Allow-Origin": okOrigin ? origin : SITE, "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Expose-Headers": "x-phono-relay",
    "x-phono-relay": "1"
  };
  const out = (status: number, body: string) => new Response(body, {status, headers: {...head, "Content-Type": "application/json; charset=utf-8"}});
  const err = (status: number, message: string) => out(status, JSON.stringify({message}));

  if (req.method === "OPTIONS") return new Response(null, {status: 204, headers: {...head, "Access-Control-Max-Age": "86400"}});
  if (!okOrigin) return err(403, "origin");
  if (req.method !== "GET") return err(405, "method");

  const p = new URL(req.url).searchParams.get("p") || "";
  const i = p.indexOf("?");
  const path = i < 0 ? p : p.slice(0, i);
  if (!PATHS.some(r => r.test(path))) return err(400, "path");
  if (!env.key || !env.secret) return err(503, "not configured");

  const q = new URLSearchParams(i < 0 ? "" : p.slice(i + 1));
  for (const k of ["key", "secret", "token", "oauth_token"]) q.delete(k);   // personne ne glisse ses propres identifiants
  const qs = q.toString();
  const target = "https://api.discogs.com/" + path + (qs ? "?" + qs : "");

  const m = memo.get(target);
  if (m && Date.now() - m.at < ttl(path)) return out(m.status, m.body);

  let r: Response;
  const base = {"User-Agent": UA, "Accept": "application/vnd.discogs.v2.discogs+json"};
  try {
    r = await f(target, {headers: {...base, "Authorization": `Discogs key=${env.key}, secret=${env.secret}`}});
    /* certaines fiches refusent la clé dans l'en-tête : 2e essai, la clé dans l'adresse (autre forme admise par Discogs) */
    if (r.status === 401) {
      const e = encodeURIComponent;
      r = await f(target + (qs ? "&" : "?") + "key=" + e(env.key) + "&secret=" + e(env.secret), {headers: base});
    }
  } catch (e) {
    return err(502, "discogs unreachable");
  }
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
  D.serve((req: Request) => handle(req, {key: D.env.get("DISCOGS_KEY"), secret: D.env.get("DISCOGS_SECRET")}));
}

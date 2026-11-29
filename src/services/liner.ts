/* =====================================================================
   NOTES DE POCHETTE : sources ouvertes uniquement.
   · MusicBrainz (données CC0) : label, référence, pays, crédits. Limite : 1 requête / seconde → file d'attente + cache 30 j.
     (un « 503 » de MusicBrainz = « trop vite » : on attend 2,5 s et on réessaie une fois.)
   · Wikidata → Wikipédia (texte CC BY-SA) : l'histoire du disque, avec lien vers l'article.
   · Le lien Discogs du disque (pour le Shop) vient aussi de MusicBrainz : pas besoin de clé Discogs.
   Clés de cache inchangées depuis la v17 : ph17mb:, ph17cr:, ph17wk:.
   ===================================================================== */
import {ukey} from "../core/util";
import {akey} from "../core/store";
import type {Album} from "../core/types";

type AlbumRef = Pick<Album, "a" | "t">;
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const rd = <T>(k: string, days: number): {at: number; v: T} | null => { try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < days * 864e5) return c; } catch (e) { /* */ } return null; };
const wr = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } };
const tk = (s: unknown) => ukey(String(s || "").replace(/\s*[([].*?[)\]]/g, ""));
const MOCK = typeof location !== "undefined" && new URLSearchParams(location.search).has("mock");

/* ---------- MusicBrainz : une requête par seconde, pas plus ---------- */
export const MB_GAP_MS = 1150;
let mbLast = 0, mbChain: Promise<unknown> = Promise.resolve();
/** réponse JSON brute d'une API externe (MusicBrainz, Wikipédia) : lue avec prudence, champ par champ */
type Json = any;
export function mbGet(path: string): Promise<Json> {
  const run = async () => {
    for (let k = 0; k < 2; k++) {
      const w = Math.max(0, mbLast + MB_GAP_MS - Date.now()); if (w) await sleep(w); mbLast = Date.now();
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 9000);
      try {
        const r = await fetch("https://musicbrainz.org/ws/2/" + path + (path.includes("?") ? "&" : "?") + "fmt=json", {signal: ac.signal}); clearTimeout(to);
        if (r.status === 503 && k === 0) { await sleep(2500); continue; }
        if (!r.ok) throw new Error("musicbrainz " + r.status); return await r.json();
      } catch (e) { clearTimeout(to); if (k === 1) throw e; await sleep(1500); }
    }
  };
  const p = mbChain.then(run, run); mbChain = p.catch(() => {}); return p;
}
const q = (s: unknown) => String(s).replace(/["\\]/g, " ");

export interface MbAlbum { rg: string; title: string; date: string | null; type: string | null; discogsMaster: number | null; discogsRelease: number | null; wikidata: string | null; release: string | null }
const mbMem = new Map<string, Promise<MbAlbum | null>>();
export function mbAlbum(al: AlbumRef): Promise<MbAlbum | null> {
  const k = "ph17mb:" + akey(al);
  if (mbMem.has(k)) return mbMem.get(k)!;
  const c = rd<MbAlbum | null>(k, 30); if (c) { const p = Promise.resolve(c.v); mbMem.set(k, p); return p; }
  const p = (async (): Promise<MbAlbum | null> => {
    if (MOCK) return null;
    const s = await mbGet(`release-group/?query=${encodeURIComponent(`releasegroup:"${q(al.t)}" AND artist:"${q(al.a)}"`)}&limit=6`);
    const groups: Json[] = (s && s["release-groups"]) || [], want = tk(al.t);
    const artistOk = (g: Json) => (g["artist-credit"] || []).some((x: Json) => { const n = ukey(x.name || (x.artist && x.artist.name) || ""), w = ukey(al.a); return n && w && (w.includes(n) || n.includes(w) || String(al.a).split(/\s+/).map(ukey).some(p => p.length > 3 && n.includes(p))); });
    const rg = groups.find(g => g.score >= 70 && tk(g.title) === want && artistOk(g)) || groups.find(g => g.score >= 85 && (tk(g.title).includes(want) || want.includes(tk(g.title))) && artistOk(g));
    if (!rg) return null;
    const d = await mbGet(`release-group/${rg.id}?inc=url-rels+releases`);
    const rels: Json[] = (d && d.relations) || [];
    const urlOf = (type: string): string | null => { const r = rels.find(x => x.type === type && x.url && x.url.resource); return r ? r.url.resource : null; };
    const disc = urlOf("discogs"), wd = urlOf("wikidata");
    const rels2: Json[] = ((d && d.releases) || []).filter((r: Json) => r.status !== "Bootleg").sort((a: Json, b: Json) => String(a.date || "9999").localeCompare(String(b.date || "9999")));
    const num = (re: RegExp) => { const m = disc ? re.exec(disc) : null; return m ? +m[1] : null; };
    return {rg: rg.id, title: rg.title, date: rg["first-release-date"] || null, type: rg["primary-type"] || null,
      discogsMaster: num(/\/master\/(\d+)/), discogsRelease: num(/\/release\/(\d+)/),
      wikidata: wd ? (/(Q\d+)/.exec(wd) || [])[1] || null : null, release: rels2.length ? rels2[0].id : null};
  })();
  mbMem.set(k, p);
  p.then(v => wr(k, v), () => mbMem.delete(k));
  return p;
}

/* ---------- crédits d'un pressage (release MusicBrainz) ---------- */
const ROLE: Record<string, string> = {producer: "Production", engineer: "Ingénierie du son", "audio": "Ingénierie du son", mix: "Mixage", recording: "Enregistrement", mastering: "Mastering", arranger: "Arrangements", orchestrator: "Orchestration",
  conductor: "Direction", "design/illustration": "Pochette", design: "Pochette", illustration: "Illustration", photography: "Photographie", "art direction": "Direction artistique", "liner notes": "Texte de pochette",
  composer: "Composition", lyricist: "Paroles", writer: "Écriture", "vocal": "Chant", "programming": "Programmation", "remixer": "Remix", "performer": "Interprétation", "chorus master": "Chœurs"};
const INSTR: Record<string, string> = {piano: "Piano", guitar: "Guitare", "electric guitar": "Guitare électrique", "acoustic guitar": "Guitare acoustique", "bass guitar": "Basse", "electric bass guitar": "Basse", bass: "Basse", "double bass": "Contrebasse", drums: "Batterie", "drum set": "Batterie",
  percussion: "Percussions", saxophone: "Saxophone", "tenor saxophone": "Saxophone ténor", "alto saxophone": "Saxophone alto", "baritone saxophone": "Saxophone baryton", trumpet: "Trompette", trombone: "Trombone", flute: "Flûte",
  keyboard: "Claviers", synthesizer: "Synthétiseur", organ: "Orgue", "hammond organ": "Orgue Hammond", "electric piano": "Piano électrique", "rhodes piano": "Fender Rhodes", violin: "Violon", cello: "Violoncelle", strings: "Cordes",
  vibraphone: "Vibraphone", clarinet: "Clarinette", "bass clarinet": "Clarinette basse", horn: "Cor", harp: "Harpe", congas: "Congas", "lead vocals": "Chant", "background vocals": "Chœurs", vocals: "Chant"};
export const roleOf = (r: {type?: string; attributes?: unknown[]}): string | null => {
  const at = (r.attributes || []).map(x => String(x).toLowerCase());
  if (r.type === "instrument") return at.length ? at.map(a => INSTR[a] || a.charAt(0).toUpperCase() + a.slice(1)).join(", ") : "Instruments";
  if (r.type === "vocal") { const v = at.find(a => INSTR[a]); return v ? INSTR[v] : "Chant"; }
  return ROLE[r.type || ""] || null;
};
export interface Credits { mb: MbAlbum; label?: string | null; catno?: string | null; country?: string | null; date?: string | null; format?: string | null; credits?: {role: string; names: string[]}[]; url?: string }
const crMem = new Map<string, Promise<Credits | null>>();
export function credits(al: AlbumRef): Promise<Credits | null> {
  const k = "ph17cr:" + akey(al);
  if (crMem.has(k)) return crMem.get(k)!;
  const c = rd<Credits | null>(k, 30); if (c) { const p = Promise.resolve(c.v); crMem.set(k, p); return p; }
  const p = (async (): Promise<Credits | null> => {
    const m = await mbAlbum(al); if (!m || !m.release) return m ? {mb: m} : null;
    const r = await mbGet(`release/${m.release}?inc=labels+artist-rels+recordings+recording-level-rels+artist-credits`);
    const by = new Map<string, Set<string>>(), add = (role: string | null, name?: string) => { if (!role || !name) return; if (!by.has(role)) by.set(role, new Set()); by.get(role)!.add(name); };
    (r.relations || []).forEach((x: Json) => x.artist && add(roleOf(x), x.artist.name));
    (r.media || []).forEach((md: Json) => (md.tracks || []).forEach((t: Json) => ((t.recording && t.recording.relations) || []).forEach((x: Json) => x.artist && add(roleOf(x), x.artist.name))));
    const li = (r["label-info"] || [])[0] || {};
    const order = ["Production", "Arrangements", "Enregistrement", "Ingénierie du son", "Mixage", "Mastering"];
    const list = [...by.entries()].map(([role, names]) => ({role, names: [...names].slice(0, 8)}))
      .sort((a, b) => (order.indexOf(a.role) + 1 || 50) - (order.indexOf(b.role) + 1 || 50) || b.names.length - a.names.length).slice(0, 18);
    const fmt = [...new Set((r.media || []).map((md: Json) => md.format).filter(Boolean))].join(" + ");
    return {mb: m, label: li.label ? li.label.name : null, catno: li["catalog-number"] || null, country: r.country || null, date: r.date || m.date || null, format: fmt || null, credits: list, url: "https://musicbrainz.org/release/" + m.release};
  })();
  crMem.set(k, p);
  p.then(v => wr(k, v), () => crMem.delete(k));
  return p;
}

/* ---------- histoire : Wikidata → Wikipédia (français d'abord) ---------- */
/** coupe un texte à la fin d'une phrase, sans dépasser `max` caractères (à 60 près) */
export function trimText(ex: unknown, max: number) {
  const sents = String(ex || "").replace(/\s+/g, " ").match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || []; let out = "";
  for (const t0 of sents) { const t = t0.trim(); if (!t) continue; if (out && out.length + t.length > max) break; out += (out ? " " : "") + t; }
  return out.length > max + 60 ? out.slice(0, max).replace(/\s+\S*$/, "") + "…" : out;
}
export interface History { text: string; url: string; lang: string; title: string }
async function wpSummary(lang: string, title: string): Promise<History | null> {
  const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  if (!r.ok) return null; const s = await r.json();
  if (!s || s.type === "disambiguation" || !s.extract) return null;
  return {text: s.extract, url: (s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page) || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`, lang, title: s.title};
}
/** présentation Wikipédia d'un genre (page vérifiée à l'avance) : français d'abord, sinon anglais. Cache 30 jours. */
export function genreHistory(id: string, fr: string | null, en: string | null): Promise<History | null> {
  const k = "ph17wg:" + id;
  if (wkMem.has(k)) return wkMem.get(k)!;
  const c = rd<History | null>(k, 30); if (c && (c.v || Date.now() - c.at < 3 * 864e5)) { const p = Promise.resolve(c.v); wkMem.set(k, p); return p; }
  const p = (async (): Promise<History | null> => {
    if (MOCK) return null;
    for (const [lang, t] of [["fr", fr], ["en", en]] as const) {
      if (!t) continue;
      try { const s = await wpSummary(lang, t); if (s && s.text.length > 80) return s; } catch (e) { /* suivante */ }
    }
    return null;
  })();
  wkMem.set(k, p);
  p.then(v => wr(k, v), () => wkMem.delete(k));
  return p;
}
const wkMem = new Map<string, Promise<History | null>>();
export function history(al: AlbumRef): Promise<History | null> {
  const k = "ph17wk:" + akey(al);
  if (wkMem.has(k)) return wkMem.get(k)!;
  const c = rd<History | null>(k, 30); if (c && (c.v || Date.now() - c.at < 3 * 864e5)) { const p = Promise.resolve(c.v); wkMem.set(k, p); return p; }
  const p = (async (): Promise<History | null> => {
    if (MOCK) return null;
    /* 1) lien Wikidata donné par MusicBrainz : le plus sûr */
    try {
      const m = await Promise.race([mbAlbum(al), sleep(7000).then(() => null)]);
      if (m && m.wikidata) {
        const d = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${m.wikidata}&props=sitelinks&sitefilter=frwiki|enwiki&format=json&origin=*`)).json();
        const sl = d && d.entities && d.entities[m.wikidata] && d.entities[m.wikidata].sitelinks || {};
        for (const [lang, key] of [["fr", "frwiki"], ["en", "enwiki"]]) if (sl[key]) { const s = await wpSummary(lang, sl[key].title); if (s) return s; }
      }
    } catch (e) { /* on tente la recherche */ }
    /* 2) recherche plein texte, en vérifiant que l'article parle bien de ce disque */
    const tt = tk(al.t), ar = String(al.a).split(/\s+/).map(ukey).filter(x => x.length > 1);
    for (const lang of ["fr", "en"]) {
      try {
        const s = await (await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(al.t + " " + al.a + " album")}&srlimit=5&format=json&origin=*`)).json();
        for (const r of (s.query && s.query.search) || []) {
          if (!tk(r.title).includes(tt)) continue;
          const sm = await wpSummary(lang, r.title); if (!sm) continue;
          const ex = ukey(sm.text); if (!ar.some(w => ex.includes(w))) continue;
          return sm;
        }
      } catch (e) { /* langue suivante */ }
    }
    return null;
  })();
  wkMem.set(k, p);
  p.then(v => { if (v || navigator.onLine) wr(k, v); else wkMem.delete(k); }, () => wkMem.delete(k));
  return p;
}
export async function historyText(al: AlbumRef, max = 420) { const h = await history(al); return h ? {...h, text: trimText(h.text, max)} : null; }

"use strict";
/* =====================================================================
   NOTES DE POCHETTE : sources ouvertes uniquement.
   · MusicBrainz (données CC0) : label, référence, pays, crédits. Limite : 1 requête / seconde → file d'attente + cache 30 j.
   · Wikidata → Wikipédia (texte CC BY-SA) : l'histoire du disque, avec lien vers l'article.
   · Le lien Discogs du disque (pour le Shop) vient aussi de MusicBrainz : pas besoin de clé Discogs.
   ===================================================================== */
import {norm, ukey} from "../core/util";
import {akey} from "../core/store";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const rd = (k, days) => { try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < days * 864e5) return c; } catch (e) { /* */ } return null; };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } };
const tk = s => ukey(String(s || "").replace(/\s*[([].*?[)\]]/g, ""));
const MOCK = new URLSearchParams(location.search).has("mock");

/* ---------- MusicBrainz : une requête par seconde, pas plus ---------- */
let mbLast = 0, mbChain = Promise.resolve();
function mbGet(path) {
  const run = async () => {
    for (let k = 0; k < 2; k++) {
      const w = Math.max(0, mbLast + 1150 - Date.now()); if (w) await sleep(w); mbLast = Date.now();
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
const q = s => String(s).replace(/["\\]/g, " ");
const mbMem = new Map();
export function mbAlbum(al) {
  const k = "ph17mb:" + akey(al);
  if (mbMem.has(k)) return mbMem.get(k);
  const c = rd(k, 30); if (c) { const p = Promise.resolve(c.v); mbMem.set(k, p); return p; }
  const p = (async () => {
    if (MOCK) return null;
    const s = await mbGet(`release-group/?query=${encodeURIComponent(`releasegroup:"${q(al.t)}" AND artist:"${q(al.a)}"`)}&limit=6`);
    const groups = (s && s["release-groups"]) || [], want = tk(al.t);
    const artistOk = g => (g["artist-credit"] || []).some(x => { const n = ukey(x.name || (x.artist && x.artist.name) || ""), w = ukey(al.a); return n && w && (w.includes(n) || n.includes(w) || String(al.a).split(/\s+/).map(ukey).some(p => p.length > 3 && n.includes(p))); });
    const rg = groups.find(g => g.score >= 70 && tk(g.title) === want && artistOk(g)) || groups.find(g => g.score >= 85 && (tk(g.title).includes(want) || want.includes(tk(g.title))) && artistOk(g));
    if (!rg) return null;
    const d = await mbGet(`release-group/${rg.id}?inc=url-rels+releases`);
    const rels = (d && d.relations) || [];
    const urlOf = type => { const r = rels.find(x => x.type === type && x.url && x.url.resource); return r ? r.url.resource : null; };
    const disc = urlOf("discogs"), wd = urlOf("wikidata");
    const rels2 = ((d && d.releases) || []).filter(r => r.status !== "Bootleg").sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")));
    return {rg: rg.id, title: rg.title, date: rg["first-release-date"] || null, type: rg["primary-type"] || null,
      discogsMaster: disc && /\/master\/(\d+)/.test(disc) ? +/\/master\/(\d+)/.exec(disc)[1] : null,
      discogsRelease: disc && /\/release\/(\d+)/.test(disc) ? +/\/release\/(\d+)/.exec(disc)[1] : null,
      wikidata: wd ? (/(Q\d+)/.exec(wd) || [])[1] || null : null, release: rels2.length ? rels2[0].id : null};
  })();
  mbMem.set(k, p);
  p.then(v => wr(k, v), () => mbMem.delete(k));
  return p;
}

/* ---------- crédits d'un pressage (release MusicBrainz) ---------- */
const ROLE = {producer: "Production", engineer: "Ingénierie du son", "audio": "Ingénierie du son", mix: "Mixage", recording: "Enregistrement", mastering: "Mastering", arranger: "Arrangements", orchestrator: "Orchestration",
  conductor: "Direction", "design/illustration": "Pochette", design: "Pochette", illustration: "Illustration", photography: "Photographie", "art direction": "Direction artistique", "liner notes": "Texte de pochette",
  composer: "Composition", lyricist: "Paroles", writer: "Écriture", "vocal": "Chant", "programming": "Programmation", "remixer": "Remix", "performer": "Interprétation", "chorus master": "Chœurs"};
const INSTR = {piano: "Piano", guitar: "Guitare", "electric guitar": "Guitare électrique", "acoustic guitar": "Guitare acoustique", "bass guitar": "Basse", "electric bass guitar": "Basse", bass: "Basse", "double bass": "Contrebasse", drums: "Batterie", "drum set": "Batterie",
  percussion: "Percussions", saxophone: "Saxophone", "tenor saxophone": "Saxophone ténor", "alto saxophone": "Saxophone alto", "baritone saxophone": "Saxophone baryton", trumpet: "Trompette", trombone: "Trombone", flute: "Flûte",
  keyboard: "Claviers", synthesizer: "Synthétiseur", organ: "Orgue", "hammond organ": "Orgue Hammond", "electric piano": "Piano électrique", "rhodes piano": "Fender Rhodes", violin: "Violon", cello: "Violoncelle", strings: "Cordes",
  vibraphone: "Vibraphone", clarinet: "Clarinette", "bass clarinet": "Clarinette basse", horn: "Cor", harp: "Harpe", congas: "Congas", "lead vocals": "Chant", "background vocals": "Chœurs", vocals: "Chant"};
const roleOf = r => {
  const at = (r.attributes || []).map(x => String(x).toLowerCase());
  if (r.type === "instrument") return at.length ? at.map(a => INSTR[a] || a.charAt(0).toUpperCase() + a.slice(1)).join(", ") : "Instruments";
  if (r.type === "vocal") { const v = at.find(a => INSTR[a]); return v ? INSTR[v] : "Chant"; }
  return ROLE[r.type] || null;
};
const crMem = new Map();
export function credits(al) {
  const k = "ph17cr:" + akey(al);
  if (crMem.has(k)) return crMem.get(k);
  const c = rd(k, 30); if (c) { const p = Promise.resolve(c.v); crMem.set(k, p); return p; }
  const p = (async () => {
    const m = await mbAlbum(al); if (!m || !m.release) return m ? {mb: m} : null;
    const r = await mbGet(`release/${m.release}?inc=labels+artist-rels+recordings+recording-level-rels+artist-credits`);
    const by = new Map(), add = (role, name) => { if (!role || !name) return; if (!by.has(role)) by.set(role, new Set()); by.get(role).add(name); };
    (r.relations || []).forEach(x => x.artist && add(roleOf(x), x.artist.name));
    (r.media || []).forEach(md => (md.tracks || []).forEach(t => ((t.recording && t.recording.relations) || []).forEach(x => x.artist && add(roleOf(x), x.artist.name))));
    const li = (r["label-info"] || [])[0] || {};
    const order = ["Production", "Arrangements", "Enregistrement", "Ingénierie du son", "Mixage", "Mastering"];
    const list = [...by.entries()].map(([role, names]) => ({role, names: [...names].slice(0, 8)}))
      .sort((a, b) => (order.indexOf(a.role) + 1 || 50) - (order.indexOf(b.role) + 1 || 50) || b.names.length - a.names.length).slice(0, 18);
    const fmt = [...new Set((r.media || []).map(md => md.format).filter(Boolean))].join(" + ");
    return {mb: m, label: li.label ? li.label.name : null, catno: li["catalog-number"] || null, country: r.country || null, date: r.date || m.date || null, format: fmt || null, credits: list, url: "https://musicbrainz.org/release/" + m.release};
  })();
  crMem.set(k, p);
  p.then(v => wr(k, v), () => crMem.delete(k));
  return p;
}

/* ---------- histoire : Wikidata → Wikipédia (français d'abord) ---------- */
function trim(ex, max) {
  const sents = String(ex || "").replace(/\s+/g, " ").match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || []; let out = "";
  for (const t0 of sents) { const t = t0.trim(); if (!t) continue; if (out && out.length + t.length > max) break; out += (out ? " " : "") + t; }
  return out.length > max + 60 ? out.slice(0, max).replace(/\s+\S*$/, "") + "…" : out;
}
async function wpSummary(lang, title) {
  const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  if (!r.ok) return null; const s = await r.json();
  if (!s || s.type === "disambiguation" || !s.extract) return null;
  return {text: s.extract, url: (s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page) || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`, lang, title: s.title};
}
const wkMem = new Map();
export function history(al) {
  const k = "ph17wk:" + akey(al);
  if (wkMem.has(k)) return wkMem.get(k);
  const c = rd(k, 30); if (c && (c.v || Date.now() - c.at < 3 * 864e5)) { const p = Promise.resolve(c.v); wkMem.set(k, p); return p; }
  const p = (async () => {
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
export async function historyText(al, max = 420) { const h = await history(al); return h ? {...h, text: trim(h.text, max)} : null; }

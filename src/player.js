"use strict";
/* =====================================================================
   LECTEUR : un seul moteur, un disque entier, face A puis face B.
   · Moteur « extrait » : un simple élément <audio>, sans aucun traitement (règle : pas de filtre sur le flux).
   · Le craquement est un son SUPERPOSÉ (Web Audio, à part), jamais mélangé au flux.
   · Le jour où MusicKit arrive : écrire un moteur avec la même interface (load, play, pause, seek, t, d)
     et le brancher avec setEngine(). Le reste (faces, reprise, écran verrouillé) ne bouge pas.
   ===================================================================== */
import {albumTracks, refreshTrack, forgetTracks, srcOf} from "./data.js";
import {SET, saveResume, loadResume, clearResume, logPlay, markSeen, slim} from "./store.js";

const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const au = new Audio(); au.preload = "auto"; au.setAttribute("playsinline", ""); au.playsInline = true;

/* ---------- moteur « extrait 30 s » ---------- */
const PreviewEngine = {
  kind: "preview", full: false,
  load(tr) { au.src = tr.src; },
  play() { return au.play(); },
  pause() { au.pause(); },
  seek(t) { try { au.currentTime = Math.max(0, t); } catch (e) { /* pas encore prêt */ } },
  get t() { return au.currentTime || 0; },
  get d() { return isFinite(au.duration) && au.duration > 0 ? au.duration : 30; }
};
let engine = PreviewEngine;
export const setEngine = e => { engine = e; };
export const engineInfo = () => ({kind: engine.kind, full: engine.full});

/* ---------- état ---------- */
export const P = {al: null, tracks: [], sides: [], side: 0, i: -1, state: "empty", queue: [], ctx: null, msg: "", started: false, pendingSeek: null};
const subs = {};
export const on = (ev, fn) => { (subs[ev] = subs[ev] || new Set()).add(fn); return () => subs[ev].delete(fn); };
const emit = (ev, x) => (subs[ev] || []).forEach(fn => { try { fn(x); } catch (e) { console.error(e); } });
function setState(s, msg) { P.state = s; if (msg != null) P.msg = msg; emit("state", s); media(); crackle(); }

/* ---------- faces : on coupe chaque disque en deux, au plus près de la moitié de sa durée ---------- */
export function sidesOf(tracks) {
  const out = []; let L = 65; const next = () => String.fromCharCode(L++);
  [...new Set(tracks.map(t => t.disc))].forEach(d => {
    const list = tracks.filter(t => t.disc === d);
    if (list.length < 3) { out.push({l: next(), idx: list.map(t => t.i)}); return; }
    const dur = list.map(t => t.ms || 240000), tot = dur.reduce((a, b) => a + b, 0);
    let acc = 0, best = 1, bd = Infinity;
    for (let s = 1; s < list.length; s++) { acc += dur[s - 1]; const dd = Math.abs(acc - tot / 2); if (dd < bd) { bd = dd; best = s; } }
    out.push({l: next(), idx: list.slice(0, best).map(t => t.i)}, {l: next(), idx: list.slice(best).map(t => t.i)});
  });
  return out;
}
export const sideOfTrack = i => P.sides.findIndex(s => s.idx.includes(i));
const playable = i => !!(P.tracks[i] && P.tracks[i].src);
export const current = () => P.tracks[P.i] || null;

/* ---------- déverrouillage audio (iOS : le son doit naître d'un geste) ---------- */
let unlocked = false, actx = null, crG = null;
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* non géré */ }
  if (!unlocked) { unlocked = true; if (!au.src || au.src === location.href) { au.src = SILENT; const p = au.play(); if (p) p.then(() => { if (au.src === SILENT) au.pause(); }).catch(() => {}); } }
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      let lp = 0; for (let i = 0; i < len; i++) { lp = lp * .55 + (Math.random() * 2 - 1) * .45; d[i] = lp * .012 + (Math.random() < .00022 ? (Math.random() * 2 - 1) * .22 : 0); }
      const s = actx.createBufferSource(); s.buffer = buf; s.loop = true; crG = actx.createGain(); crG.gain.value = 0; s.connect(crG).connect(actx.destination); s.start();
    } catch (e) { actx = null; }
  } else if (actx.state !== "running") actx.resume().catch(() => {});
}
document.addEventListener("pointerdown", unlock, {once: true, capture: true});
function crackle() { if (actx && crG) crG.gain.setTargetAtTime(P.state === "playing" && SET.crackle ? .07 : 0, actx.currentTime, .4); }
export function setCrackle(on) { SET.crackle = !!on; crackle(); }

/* ---------- charger un disque ---------- */
let loadTok = 0;
export async function load(al, opts = {}) {
  const tok = ++loadTok; engine.pause(); clearTimeout(startT);
  P.al = al; P.tracks = []; P.sides = []; P.side = 0; P.i = -1; P.started = false; P.pendingSeek = null;
  if (opts.queue) P.queue = opts.queue.slice(); if (opts.ctx !== undefined) P.ctx = opts.ctx;
  setState("loading", ""); emit("load", al);
  let tr = [];
  try { tr = await albumTracks(al); } catch (e) { tr = []; }
  if (tok !== loadTok) return false;
  P.tracks = tr; P.sides = sidesOf(tr);
  if (!tr.length) { setState("ready", "Liste des pistes introuvable pour ce disque."); emit("load", al); return false; }
  if (!tr.some(t => t.src)) { setState("ready", "Aucun extrait disponible pour ce disque."); emit("load", al); return false; }
  const at = opts.at;
  if (at && P.tracks[at.i]) { P.i = at.i; P.side = Math.max(0, sideOfTrack(at.i)); P.pendingSeek = at.t || 0; P.started = true; }
  else { P.side = 0; P.i = firstPlayable(0); }
  setState(at ? "paused" : "ready", ""); emit("load", al); emit("track", current());
  if (opts.autoplay) drop(true);
  return true;
}
const firstPlayable = s => { const side = P.sides[s]; if (!side) return -1; const i = side.idx.find(playable); return i == null ? -1 : i; };

/* lancer le disque : 1) le plateau tourne, 2) le bras se pose, 3) la musique part.
   Le son est déverrouillé tout de suite (geste de l'utilisateur), la lecture suit l'animation du bras. */
let startT = 0;
export function drop(auto) {
  if (!P.al || !P.tracks.length) return;
  unlock();
  if (P.i < 0 || !playable(P.i)) P.i = firstPlayable(P.side);
  if (P.i < 0) { const s = P.sides.findIndex((x, k) => firstPlayable(k) >= 0); if (s < 0) return; P.side = s; P.i = firstPlayable(s); }
  if (auto) { startTrack(P.i, P.pendingSeek); return; }
  clearTimeout(startT); setState("starting", "");
  const i = P.i, at = P.pendingSeek, al = P.al;
  startT = setTimeout(() => { if (P.al === al && P.state === "starting") startTrack(i, at); }, 900);
}
function startTrack(i, at) {
  const tr = P.tracks[i]; if (!tr) return;
  P.i = i; P.side = Math.max(0, sideOfTrack(i)); P.pendingSeek = at || null;
  engine.load(tr); const p = engine.play(); if (p && p.catch) p.catch(err => { if (err && err.name === "NotAllowedError") { setState("paused", "Touche lecture pour lancer le son."); } });
  if (!P.started) { P.started = true; logPlay(P.al, {y: P.al.y0 || P.al.year, c: P.al.cc2 || null, sc: P.al.sc || null, g: P.al.genre || null}); markSeen(P.al); }
  setState("playing", ""); emit("track", tr); save();
}
export function toggle() {
  if (!P.al) return;
  if (P.state === "starting") { clearTimeout(startT); setState("ready"); return; }
  if (P.state === "playing") { engine.pause(); setState("paused"); save(); return; }
  if (P.state === "flip") { flip(); return; }
  if (P.state === "end") { P.side = 0; P.i = firstPlayable(0); drop(); return; }
  if (P.state === "ready") { drop(); return; }
  if (P.state === "paused" && !P.started) { drop(); return; }
  unlock();
  if (au.src && au.src !== SILENT && P.tracks[P.i] && au.src === P.tracks[P.i].src) { const p = engine.play(); if (p && p.catch) p.catch(() => {}); setState("playing"); }
  else startTrack(P.i < 0 ? firstPlayable(P.side) : P.i, P.pendingSeek);
}
export function playTrack(i) { if (!playable(i)) return; unlock(); startTrack(i, 0); }
export function next() {
  const side = P.sides[P.side]; if (!side) return;
  const k = side.idx.indexOf(P.i), rest = side.idx.slice(k + 1).filter(playable);
  if (rest.length) { startTrack(rest[0], 0); return; }
  endOfSide();
}
export function prev() {
  if (engine.t > 4) { engine.seek(0); return; }
  const side = P.sides[P.side]; if (!side) return;
  const k = side.idx.indexOf(P.i), before = side.idx.slice(0, Math.max(0, k)).filter(playable);
  if (before.length) startTrack(before[before.length - 1], 0); else engine.seek(0);
}
function endOfSide() {
  engine.pause();
  if (P.side < P.sides.length - 1 && P.sides.slice(P.side + 1).some((s, k) => firstPlayable(P.side + 1 + k) >= 0)) { setState("flip", "Fin de la face " + P.sides[P.side].l); save(); return; }
  /* fin du disque */
  if (P.queue.length) { const nx = P.queue.shift(); emit("advance", nx); load(nx, {autoplay: true}); return; }
  setState("end", "Fin du disque"); clearResume();
}
/* retourner le disque : face suivante */
export function flip() {
  if (!P.al) return; unlock();
  let s = P.side + 1; while (s < P.sides.length && firstPlayable(s) < 0) s++;
  if (s >= P.sides.length) s = 0;
  P.side = s; emit("flip", s); startTrack(firstPlayable(s), 0);
}
export function goSide(s) { if (s === P.side && P.state === "playing") return; if (firstPlayable(s) < 0) return; P.side = s; unlock(); emit("flip", s); startTrack(firstPlayable(s), 0); }
export function seekFrac(f) { engine.seek(f * engine.d); }
export function skip(sec) { engine.seek(engine.t + sec); }
export const time = () => ({t: engine.t, d: engine.d});

/* ---------- événements du moteur ---------- */
au.addEventListener("ended", () => { if (au.src !== SILENT && P.state === "playing") next(); });
au.addEventListener("loadedmetadata", () => { if (P.pendingSeek) { engine.seek(P.pendingSeek); P.pendingSeek = null; } });
au.addEventListener("pause", () => { if (P.state === "playing" && !au.ended && au.src !== SILENT) { setState("paused"); save(); } });
au.addEventListener("play", () => { if (au.src !== SILENT && (P.state === "paused" || P.state === "ready")) setState("playing"); });
let errTries = 0;
au.addEventListener("error", async () => {
  if (!au.src || au.src === SILENT || !P.al) return; const tr = current(); if (!tr) return;
  if (errTries < 1) { errTries++; const u = await refreshTrack(tr); if (u) { tr.src = u; startTrack(P.i, 0); return; } forgetTracks(P.al); }
  errTries = 0; emit("error", "Extrait indisponible"); next();
});
au.addEventListener("playing", () => { errTries = 0; });
let lastPos = 0;
au.addEventListener("timeupdate", () => {
  emit("time", time());
  const now = Date.now(); if (now - lastPos > 4000) { lastPos = now; save(); position(); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

/* ---------- reprise : là où tu t'étais arrêté (à quelques secondes près) ---------- */
function save() {
  if (!P.al || P.i < 0) return;
  saveResume({al: {...slim(P.al), dzId: P.al.dzId || null, appleId: P.al.appleId || null, cc: P.al.cc || null}, i: P.i, t: Math.floor(engine.t), side: P.side, ctx: P.ctx || null, queue: P.queue.map(slim)});
}
export async function restore() {
  const r = loadResume(); if (!r || !r.al) return false;
  return load(r.al, {at: {i: r.i, t: Math.max(0, (r.t || 0) - 1)}, ctx: r.ctx || null, queue: r.queue || []});
}

/* ---------- écran verrouillé / Centre de contrôle ---------- */
const ms = "mediaSession" in navigator ? navigator.mediaSession : null;
if (ms) {
  const h = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) { /* non géré */ } };
  h("play", () => toggle()); h("pause", () => { if (P.state === "playing") toggle(); });
  h("nexttrack", () => next()); h("previoustrack", () => prev());
  h("seekbackward", d => skip(-((d && d.seekOffset) || 15))); h("seekforward", d => skip((d && d.seekOffset) || 15));
  h("seekto", d => { if (d && d.seekTime != null) engine.seek(d.seekTime); });
}
let metaKey = "";
function media() {
  if (!ms) return;
  try { ms.playbackState = P.state === "playing" ? "playing" : (P.al ? "paused" : "none"); } catch (e) { /* */ }
  const tr = current(); if (!P.al || !tr) return;
  const k = P.al.id + ":" + tr.i; if (k === metaKey) return; metaKey = k;
  try {
    const art = P.al.cover ? [{src: P.al.cover.replace(/\/\d+x\d+bb\./, "/600x600bb."), sizes: "600x600", type: "image/jpeg"}] : [];
    ms.metadata = new MediaMetadata({title: tr.t, artist: tr.a || P.al.a, album: P.al.t + " · Face " + (P.sides[P.side] ? P.sides[P.side].l : "A"), artwork: art});
  } catch (e) { /* */ }
}
function position() { if (!ms || !ms.setPositionState) return; try { const {t, d} = time(); if (d > 0 && t <= d) ms.setPositionState({duration: d, position: t, playbackRate: 1}); } catch (e) { /* */ } }
export const sourceLabel = al => (al && (al.src || srcOf(al)) === "deezer") ? "Deezer" : "Apple Music";

/* =====================================================================
   LECTEUR : un seul moteur, un disque entier, face A puis face B. Pas d'aléatoire.
   · Le moteur (engine.ts) joue le son SANS traitement du flux.
   · Le craquement est un son SUPERPOSÉ (Web Audio, à part), jamais mélangé au flux.
   · Lancer = le plateau tourne, le bras se pose (~0,9 s), la musique part.
   · Fin de face → « Retourner le disque ». Reprise exacte après fermeture. Écran verrouillé (MediaSession, ±15 s).
   ===================================================================== */
import {albumTracks, refreshTrack, forgetTracks, srcOf} from "../../services/data";
import {SET, saveResume, loadResume, clearResume, logPlay, markSeen, slim} from "../../core/store";
import type {Album, Side, Track} from "../../core/types";
import {sidesOf} from "./sides";
import {createPreviewEngine, type Engine} from "./engine";
import {t as T} from "../../i18n/i18n";

export {sidesOf};
/* Lancement en trois temps (durées alignées sur tokens.css : --arm-swing, --cue-drop) :
   1) le plateau tourne et le bras pivote au-dessus du sillon ; 2) le diamant descend ; 3) la musique part. */
export const ARM_SWING_MS = 1000;
export const CUE_DROP_MS = 1000;
export const ARM_DROP_MS = ARM_SWING_MS + CUE_DROP_MS;
/** sauvegarde régulière de la position pendant la lecture */
export const SAVE_EVERY_MS = 2000;

/* ---------- état ---------- */
export type PlayerState = "empty" | "loading" | "ready" | "starting" | "playing" | "paused" | "flip" | "end";
export interface PlayerModel {
  al: Album | null; tracks: Track[]; sides: Side[]; side: number; i: number; state: PlayerState;
  queue: Album[]; ctx: unknown; msg: string; started: boolean; pendingSeek: number | null;
}
export const P: PlayerModel = {al: null, tracks: [], sides: [], side: 0, i: -1, state: "empty", queue: [], ctx: null, msg: "", started: false, pendingSeek: null};

type Ev = "state" | "load" | "track" | "time" | "flip" | "advance" | "error";
const subs: Partial<Record<Ev, Set<(x: any) => void>>> = {};
export const on = (ev: Ev, fn: (x: any) => void) => { (subs[ev] = subs[ev] || new Set()).add(fn); return () => subs[ev]!.delete(fn); };
const emit = (ev: Ev, x?: unknown) => (subs[ev] || []).forEach(fn => { try { fn(x); } catch (e) { console.error(e); } });
function setState(s: PlayerState, msg?: string) { P.state = s; if (msg != null) P.msg = msg; emit("state", s); media(); crackle(); }

/* ---------- moteur ---------- */
let engine: Engine = createPreviewEngine();
export const engineInfo = () => ({kind: engine.kind, full: engine.full});
export function setEngine(e: Engine) { engine.pause(); engine = e; engine.bind(events); }

export const sideOfTrack = (i: number) => P.sides.findIndex(s => s.idx.includes(i));
const playable = (i: number) => !!(P.tracks[i] && P.tracks[i].src);
export const current = (): Track | null => P.tracks[P.i] || null;
const firstPlayable = (s: number) => { const side = P.sides[s]; if (!side) return -1; const i = side.idx.find(playable); return i == null ? -1 : i; };

/* ---------- déverrouillage audio (iOS : le son doit naître d'un geste) + craquement superposé ---------- */
let actx: AudioContext | null = null, crG: GainNode | null = null;
export function unlock() {
  engine.unlock();
  if (!actx) {
    try {
      const AC = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      actx = new AC();
      const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      let lp = 0; for (let i = 0; i < len; i++) { lp = lp * .55 + (Math.random() * 2 - 1) * .45; d[i] = lp * .012 + (Math.random() < .00022 ? (Math.random() * 2 - 1) * .22 : 0); }
      const s = actx.createBufferSource(); s.buffer = buf; s.loop = true; crG = actx.createGain(); crG.gain.value = 0; s.connect(crG).connect(actx.destination); s.start();
    } catch (e) { actx = null; }
  } else if (actx.state !== "running") actx.resume().catch(() => {});
}
if (typeof document !== "undefined") document.addEventListener("pointerdown", unlock, {once: true, capture: true});
function crackle() { if (actx && crG) crG.gain.setTargetAtTime(P.state === "playing" && SET.crackle ? .07 : 0, actx.currentTime, .4); }
export function setCrackle(v: boolean) { SET.crackle = !!v; crackle(); }

/* ---------- charger un disque ---------- */
export interface LoadOpts { queue?: Album[]; ctx?: unknown; autoplay?: boolean; at?: {i: number; t?: number} }
let loadTok = 0;
export async function load(al: Album, opts: LoadOpts = {}) {
  const tok = ++loadTok; engine.pause(); clearTimeout(startT);
  P.al = al; P.tracks = []; P.sides = []; P.side = 0; P.i = -1; P.started = false; P.pendingSeek = null;
  if (opts.queue) P.queue = opts.queue.slice(); if (opts.ctx !== undefined) P.ctx = opts.ctx;
  setState("loading", ""); emit("load", al);
  let tr: Track[] = [];
  try { tr = await albumTracks(al); } catch (e) { tr = []; }
  if (tok !== loadTok) return false;
  P.tracks = tr; P.sides = sidesOf(tr);
  if (!tr.length) { setState("ready", T("Liste des pistes introuvable pour ce disque.")); emit("load", al); return false; }
  if (!tr.some(t => t.src)) { setState("ready", T("Aucun extrait disponible pour ce disque.")); emit("load", al); return false; }
  const at = opts.at;
  if (at && P.tracks[at.i]) { P.i = at.i; P.side = Math.max(0, sideOfTrack(at.i)); P.pendingSeek = at.t || 0; P.started = true; }
  else { P.side = 0; P.i = firstPlayable(0); }
  setState(at ? "paused" : "ready", ""); emit("load", al); emit("track", current());
  if (opts.autoplay) drop(true);
  return true;
}

/* lancer le disque : 1) le plateau tourne, 2) le bras se pose, 3) la musique part.
   Le son est déverrouillé tout de suite (geste de l'utilisateur), la lecture suit l'animation du bras. */
let startT: ReturnType<typeof setTimeout> | undefined;
export function drop(auto?: boolean) {
  if (!P.al || !P.tracks.length) return;
  unlock();
  if (P.i < 0 || !playable(P.i)) P.i = firstPlayable(P.side);
  if (P.i < 0) { const s = P.sides.findIndex((_x, k) => firstPlayable(k) >= 0); if (s < 0) return; P.side = s; P.i = firstPlayable(s); }
  if (auto) { startTrack(P.i, P.pendingSeek); return; }
  clearTimeout(startT); setState("starting", "");
  const i = P.i, at = P.pendingSeek, al = P.al;
  startT = setTimeout(() => { if (P.al === al && P.state === "starting") startTrack(i, at); }, ARM_DROP_MS);
}
function startTrack(i: number, at: number | null) {
  const tr = P.tracks[i]; if (!tr) return;
  P.i = i; P.side = Math.max(0, sideOfTrack(i)); P.pendingSeek = at || null; confirmSeek = null; needsReload = false;
  engine.load(tr, at || 0); watch();
  const p = engine.play(); if (p && p.catch) p.catch((err: {name?: string}) => { if (err && err.name === "NotAllowedError") { setState("paused", T("Touche lecture pour lancer le son.")); } });
  if (!P.started && P.al) { P.started = true; logPlay(P.al, {y: P.al.y0 || P.al.year, c: P.al.cc2 || null, sc: P.al.sc || null, g: P.al.genre || null}); markSeen(P.al); }
  setState("playing", ""); emit("track", tr); save();
}

/* ---------- garde-fou : jamais de disque qui tourne sans son ----------
   Si le son n'a pas démarré après STALL_MS : on relance le chargement une fois ; toujours rien → pause + message,
   la position est gardée et la touche lecture recharge la piste. */
export const STALL_MS = 5000;
let stallT: ReturnType<typeof setTimeout> | undefined, watchTok = 0, heard = false, needsReload = false;
function watch() { clearTimeout(stallT); heard = false; const tok = ++watchTok; stallT = setTimeout(() => stalled(tok, 1), STALL_MS); }
function stalled(tok: number, attempt: number) {
  if (tok !== watchTok || heard || P.state !== "playing") return;
  if (attempt === 1) { const p = engine.retry(); if (p && p.catch) p.catch(() => {}); stallT = setTimeout(() => stalled(tok, 2), STALL_MS); return; }
  const keep = P.pendingSeek ?? confirmSeek ?? (engine.t > 0 ? engine.t : null);
  engine.pause(); needsReload = true; P.pendingSeek = keep; confirmSeek = null;
  const m = T("Le son ne démarre pas (réseau ?). Touche lecture pour réessayer.");
  setState("paused", m); emit("error", m); save();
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
  if (engine.isLoaded(P.tracks[P.i]) && !needsReload) { watch(); const p = engine.play(); if (p && p.catch) p.catch(() => {}); setState("playing", ""); }
  else startTrack(P.i < 0 ? firstPlayable(P.side) : P.i, P.pendingSeek);
}
export function playTrack(i: number) { if (!playable(i)) return; unlock(); startTrack(i, 0); }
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
  if (P.side < P.sides.length - 1 && P.sides.slice(P.side + 1).some((_s, k) => firstPlayable(P.side + 1 + k) >= 0)) { setState("flip", T("Fin de la face {0}", {0: P.sides[P.side].l})); save(); return; }
  /* fin du disque */
  if (P.queue.length) { const nx = P.queue.shift()!; emit("advance", nx); load(nx, {autoplay: true}); return; }
  setState("end", T("Fin du disque")); clearResume();
}
/** retourner le disque : face suivante */
export function flip() {
  if (!P.al) return; unlock();
  let s = P.side + 1; while (s < P.sides.length && firstPlayable(s) < 0) s++;
  if (s >= P.sides.length) s = 0;
  P.side = s; emit("flip", s); startTrack(firstPlayable(s), 0);
}
export function goSide(s: number) { if (s === P.side && P.state === "playing") return; if (firstPlayable(s) < 0) return; P.side = s; unlock(); emit("flip", s); startTrack(firstPlayable(s), 0); }
export function seekFrac(f: number) { engine.seek(f * engine.d); }
export function skip(sec: number) { engine.seek(engine.t + sec); }
/** position affichée : tant que la piste n'est pas rechargée (app rouverte, en pause), c'est la position mémorisée */
export const time = () => (P.pendingSeek != null && !engine.isLoaded(current())) ? {t: P.pendingSeek, d: engine.d} : {t: engine.t, d: engine.d};

/* ---------- événements du moteur ---------- */
let errTries = 0, lastPos = 0, confirmSeek: number | null = null;
const events = {
  ended() { if (P.state === "playing") next(); },
  meta() {
    if (!P.pendingSeek) return;
    /* normalement déjà au bon endroit (position donnée au chargement) ; sinon on y va */
    if (engine.t < P.pendingSeek - 1.5) engine.seek(P.pendingSeek);
    confirmSeek = P.pendingSeek; P.pendingSeek = null;
  },
  paused() { if (P.state === "playing") { setState("paused"); save(); } },
  resumed() { if (P.state === "paused" || P.state === "ready") setState("playing"); },
  playing() {
    errTries = 0; heard = true; clearTimeout(stallT);
    /* iOS ignore parfois un déplacement demandé trop tôt : on vérifie au vrai départ du son */
    if (confirmSeek != null) { if (engine.t < confirmSeek - 1.5) engine.seek(confirmSeek); confirmSeek = null; }
  },
  async error() {
    if (!P.al) return; const tr = current(); if (!tr) return;
    if (errTries < 1) { errTries++; const u = await refreshTrack(tr); if (u) { tr.src = u; startTrack(P.i, 0); return; } forgetTracks(P.al); }
    errTries = 0; emit("error", T("Extrait indisponible")); next();
  },
  time() {
    emit("time", time());
    const now = Date.now(); if (now - lastPos >= SAVE_EVERY_MS) { lastPos = now; save(); position(); }
  }
};
engine.bind(events);
/* fermeture / passage en arrière-plan : on mémorise la position exacte */
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
if (typeof window !== "undefined") window.addEventListener("pagehide", () => save());

/* ---------- reprise : exactement là où tu t'étais arrêté (au dixième de seconde), en pause ---------- */
function save() {
  if (!P.al || P.i < 0) return;
  /* position pas encore rejointe (app rouverte sans relancer, ou extrait en cours de chargement) :
     on garde la position mémorisée au lieu d'écrire 0:00 */
  const t = P.pendingSeek != null ? P.pendingSeek : (confirmSeek != null && engine.t < confirmSeek - 1.5 ? confirmSeek : engine.t);
  const d = P.pendingSeek == null && engine.isLoaded(current()) ? Math.round(engine.d * 10) / 10 : undefined;   // durée connue seulement si la piste est chargée
  saveResume({al: {...slim(P.al), dzId: P.al.dzId || null, appleId: P.al.appleId || null, cc: P.al.cc || null}, i: P.i, t: Math.round(t * 10) / 10, d, side: P.side, ctx: P.ctx || null, queue: P.queue.map(x => slim(x))});
}
export async function restore() {
  const r = loadResume(); if (!r || !r.al) return false;
  /* arrêté à la toute fin d'une piste : on la reprend au début plutôt que de la voir finir aussitôt */
  const t = r.d && (r.t || 0) >= r.d - 1 ? 0 : Math.max(0, r.t || 0);
  return load(r.al as Album, {at: {i: r.i, t}, ctx: r.ctx || null, queue: (r.queue || []) as Album[]});
}

/* ---------- écran verrouillé / Centre de contrôle ---------- */
const ms = typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : null;
if (ms) {
  const h = (a: MediaSessionAction, f: MediaSessionActionHandler) => { try { ms.setActionHandler(a, f); } catch (e) { /* non géré */ } };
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
export const sourceLabel = (al?: Album | null) => (al && (al.src || srcOf(al)) === "deezer") ? "Deezer" : "Apple Music";

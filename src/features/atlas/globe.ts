/* =====================================================================
   GLOBE « TERRE DE NUIT »
   3 calques superposés, même projection orthographique :
   1. étoiles (canvas 2D, stars.ts) : trois couches qui scintillent et dérivent (parallaxe) ;
   2. la Terre (WebGL, earth-shader.ts) : images NASA, terminateur, lumières dorées, halo bleu.
      Repli 2D automatique si WebGL manque (ou si le contexte est perdu) ;
   3. vectoriel (canvas 2D, d3-geo) : frontières fines, noms de pays au zoom, points dorés des scènes.
   Les contours détaillés (50m) ne se chargent qu'au zoom.
   ===================================================================== */
import {geoOrthographic, geoPath, geoContains, geoDistance} from "d3-geo";
import type {GeoPermissibleObjects} from "d3-geo";
import {feature, mesh} from "topojson-client";
import {COUNTRIES as COUNTRIES_JS} from "../../data/countries";
import type {Scene} from "../discovery/types";
import {EARTH_VS, EARTH_FS, SUN} from "./earth-shader";
import {makeStars, drawStars, type StarLayer} from "./stars";
import {K_MIN, K_MAX, K_HI, ease, clampK, clampLat, lonDelta, vectorFade, focusLat, placeLabel, overlaps, sceneSub, worldAlpha, worldDotR, K_WORLD_LABELS, WORLD_LABELS_MAX, indexLines, linesInView, viewAngle as viewAngleOf, type Line} from "./globe-math";
import type {WorldGenre} from "../../data/mondial";
import {countryName, onLang} from "../../i18n/i18n";

interface Country { c: string; n: number; name: string; r: string; ll: [number, number]; k: number }
const COUNTRIES = COUNTRIES_JS as unknown as Country[];
const TAU = Math.PI * 2, GOLD = "#FFC46B";
const CBY: Record<string, Country> = {}; COUNTRIES.forEach(c => { CBY[c.c] = c; });
const NUM2CODE: Record<number, string> = {}; COUNTRIES.forEach(c => { NUM2CODE[c.n] = c.c; });
const SANS = '-apple-system,"SF Pro Text","Helvetica Neue",sans-serif';

/** scène telle que le globe la manipule (position écran et étiquette, recalculées à chaque image) */
type GScene = Scene & {_p?: [number, number] | null; _lab?: [number, number, string] | null};
type GWorld = WorldGenre & {_p?: [number, number] | null; _lab?: [number, number, string] | null};
export interface GlobeCallbacks {
  onPick(sc: Scene, x: number, y: number): void;
  onPickMany?(list: Scene[], x: number, y: number): void;
  /** une scène (ou, au zoom, un genre mondial) entre dans le viseur central — ou en sort : null */
  onAim?(target: Scene | null): void;
  onAimWorld?(g: WorldGenre | null): void;
  /** toucher un genre mondial (visible au zoom) */
  onPickWorld?(g: WorldGenre, x: number, y: number): void;
  onTouch?(): void;
  onFocus?(code: string | null): void;
  onReady?(): void;
  /** le globe peut-il revenir tout seul dans l'axe ? (non tant qu'une fiche est ouverte) */
  canIdle?(): boolean;
}
export interface FocusOpts { k?: number; ms?: number; dy?: number; done?: () => void }
export interface Globe {
  start(): void; stop(): void;
  flyTo(lon: number, lat: number, k: number, ms?: number, done?: () => void, arc?: number): void;
  focusScene(id: string, o?: FocusOpts): void; focusCountry(code: string): void; reset(): void; zoomBy(f: number): void;
  redraw(): void; setDim(fn: (sc: Scene) => boolean): void; setActive(id: string | null): void; hasGL(): boolean;
  /** genres mondiaux masqués (filtre de famille) ou estompés (hors de la décennie choisie) */
  setWorldFilter(hide: (g: WorldGenre) => boolean, dim: (g: WorldGenre) => boolean): void;
  focusWorld(id: string, o?: FocusOpts): void;
  project(ll: [number, number]): [number, number] | null;
  state: {lon: number; lat: number; k: number; focus: string | null; active: string | null};
}
interface Geo { feats: GeoJSON.Feature[]; borders: GeoJSON.MultiLineString; coast: GeoJSON.MultiLineString; bl: Line[]; cl: Line[] }

export function createGlobe(host: HTMLElement, scenesIn: Scene[], cb: GlobeCallbacks, worldIn: WorldGenre[] = []): Globe {
  const scenes = scenesIn as GScene[], world = worldIn as GWorld[];
  let hideW: (g: WorldGenre) => boolean = () => false, dimW: (g: WorldGenre) => boolean = () => false;
  const mk = (cls: string) => { const c = document.createElement("canvas"); c.className = cls; host.appendChild(c); return c; };
  const cs = mk("g-stars"), cg = mk("g-earth"), cv = mk("g-vec");
  const sx = cs.getContext("2d")!, vx = cv.getContext("2d")!;
  const st = {w: 0, h: 0, dpr: 1, gd: 1, lon: 20, lat: 18, k: 1, focus: null as string | null, run: false, spin: true, t0: performance.now(),
    dim: (_sc: Scene) => false, active: null as string | null, activeWorld: null as string | null, hover: null as string | null, ready: false, aim: null as Scene | WorldGenre | null};
  const proj = geoOrthographic().clipAngle(90).precision(.9), path = geoPath(proj, vx);
  const draw = (o: GeoPermissibleObjects) => path(o);
  let R = 150, raf = 0, last = 0, dirty = true, lastStars = 0;
  let tween: {t0: number; ms: number; a: {lon: number; lat: number; k: number}; b: {lat: number; k: number}; dl: number; done?: () => void; arc: number} | null = null;
  let inertia: {vx: number; vy: number} | null = null;
  /* retour tout seul (demande de Tao, 09/12) : 20 s sans toucher le globe → il revient doucement dans l'axe du départ
     (droit, vu de face, sans zoom) puis se remet à tourner, en reprenant sa vitesse peu à peu */
  const IDLE_MS = 20000, SPIN = .0042;
  let lastAct = performance.now(), homing = false, spinV = SPIN;
  const geo: {lo: Geo | null; hi: Geo | null} = {lo: null, hi: null}; let loadingHi = false;
  const LABELS = COUNTRIES.filter(c => c.k < 30).sort((a, b) => a.k - b.k).map(c => ({c, name: "", ext: 90 / c.k}));
  /* noms des pays dans la langue choisie (seul le texte change : dessin, position et taille des étiquettes identiques) */
  const nameLabels = () => { for (const Lb of LABELS) Lb.name = countryName(Lb.c.c, Lb.c.name).toUpperCase(); dirty = true; };
  nameLabels(); onLang(nameLabels);

  /* ---------- contours (fichiers statiques, hors du code de l'app) ---------- */
  /* fichier TopoJSON brut (world-atlas), lu tel quel */
  const pack = (topo: any): Geo => { const o = topo.objects.countries, borders = mesh(topo, o, (a, b) => a !== b), coast = mesh(topo, o, (a, b) => a === b); return {feats: (feature(topo, o) as unknown as GeoJSON.FeatureCollection).features, borders, coast, bl: indexLines(borders), cl: indexLines(coast)}; };
  fetch("geo/countries-110m.json").then(r => r.json()).then(t => { geo.lo = pack(t); dirty = true; }).catch(() => {});
  const needHi = () => { if (geo.hi || loadingHi) return; loadingHi = true; fetch("geo/countries-50m.json").then(r => r.json()).then(t => { geo.hi = pack(t); dirty = true; }).catch(() => { loadingHi = false; }); };

  /* ---------- WebGL ---------- */
  let gl: WebGLRenderingContext | null = null, have = 0, nightW = 2048;
  const U: Record<string, WebGLUniformLocation | null> = {};
  let tex: Record<string, WebGLTexture> = {};
  function initGL(): boolean {
    try { gl = (cg.getContext("webgl", {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance"}) || cg.getContext("experimental-webgl")) as WebGLRenderingContext | null; } catch (e) { gl = null; }
    if (!gl) return false;
    const g = gl;
    const der = !!g.getExtension("OES_standard_derivatives"), lod = !!g.getExtension("EXT_shader_texture_lod");
    const head = (der ? "#extension GL_OES_standard_derivatives : enable\n#define HAVE_DER 1\n" : "") + (der && lod ? "#extension GL_EXT_shader_texture_lod : enable\n#define HAVE_GRAD 1\n" : "");
    const sh = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(s)); return null; } return s; };
    const v = sh(g.VERTEX_SHADER, EARTH_VS), f = sh(g.FRAGMENT_SHADER, head + EARTH_FS); if (!v || !f) { gl = null; return false; }
    const prog = g.createProgram()!; g.attachShader(prog, v); g.attachShader(prog, f); g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) { gl = null; return false; }
    g.useProgram(prog);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, "a"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    ["uC", "uS", "uRot", "uSun", "uFade", "uHave", "uTexW", "uDay", "uNight", "uOcean"].forEach(n => { U[n] = g.getUniformLocation(prog, n); });
    g.uniform1i(U.uDay, 0); g.uniform1i(U.uNight, 1); g.uniform1i(U.uOcean, 2);
    have = 0; tex = {};
    const load = (key: string, unit: number, url: string) => {
      const im = new Image(); im.decoding = "async";
      im.onload = () => {
        if (!gl) return; const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (key === "night") nightW = im.naturalWidth || 2048;
        tex[key] = t; if (tex.day && tex.night && tex.ocean) { have = 1; st.ready = true; host.classList.add("tex"); cb.onReady?.(); } dirty = true;
      };
      im.onerror = () => { console.warn("texture", url); };
      im.src = url;
    };
    load("day", 0, "tex/earth-day.jpg"); load("night", 1, "tex/earth-night.jpg"); load("ocean", 2, "tex/earth-ocean.png");
    return true;
  }
  cg.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; host.classList.add("nogl"); dirty = true; });
  cg.addEventListener("webglcontextrestored", () => { if (initGL()) host.classList.remove("nogl"); dirty = true; });
  if (!initGL()) host.classList.add("nogl");

  /* ---------- étoiles ---------- */
  let layers: StarLayer[] = [];

  function resize() {
    st.w = host.clientWidth; st.h = host.clientHeight; if (!st.w || !st.h) return;
    st.dpr = Math.min(window.devicePixelRatio || 1, 2);
    [cs, cv].forEach(c => { c.width = Math.round(st.w * st.dpr); c.height = Math.round(st.h * st.dpr); c.style.width = st.w + "px"; c.style.height = st.h + "px"; });
    const gd = Math.min(window.devicePixelRatio || 1, 2); cg.width = Math.round(st.w * gd); cg.height = Math.round(st.h * gd); cg.style.width = st.w + "px"; cg.style.height = st.h + "px"; st.gd = gd;
    R = Math.min(st.w * .47, st.h * .37); layers = makeStars(st.w, st.h); dirty = true;
  }
  const S = () => R * st.k;
  const cy = () => st.h * .44;
  function setProj() { proj.translate([st.w / 2, cy()]).scale(S()).rotate([-st.lon, -st.lat, 0]); }
  const visible = (ll: [number, number]) => geoDistance([st.lon, st.lat], ll) < Math.PI / 2 - .04;
  /* angle (depuis le centre de la vue) au-delà duquel rien n'est à l'écran : l'hémisphère entier, ou moins quand on zoome */
  const viewAngle = () => viewAngleOf(S(), st.w, st.h, cy());
  /* seulement les tracés qui peuvent apparaître (le rendu est identique : on n'enlève que l'invisible) */
  const inView = (lines: Line[], a: number) => linesInView(lines, [st.lon, st.lat], a);
  /* largeur des textes mémorisée (police + texte) : elle ne change pas d'une image à l'autre */
  const MW = new Map<string, number>();
  const mw = (c: CanvasRenderingContext2D, txt: string) => { const k = c.font + "|" + txt; let v = MW.get(k); if (v === undefined) { if (MW.size > 3000) MW.clear(); v = c.measureText(txt).width; MW.set(k, v); }   /* borné : la taille des noms de pays varie avec le zoom */ return v; };

  function drawGL() {
    if (!gl) return;
    gl.viewport(0, 0, cg.width, cg.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const g = st.gd;
    gl.uniform2f(U.uC, st.w / 2 * g, (st.h - cy()) * g); gl.uniform1f(U.uS, S() * g);
    gl.uniform2f(U.uRot, st.lon * Math.PI / 180, st.lat * Math.PI / 180);
    gl.uniform3f(U.uSun, ...SUN); gl.uniform1f(U.uFade, vectorFade(st.k)); gl.uniform1f(U.uHave, have); gl.uniform1f(U.uTexW, nightW);
    ["day", "night", "ocean"].forEach((k, i) => { gl!.activeTexture(gl!.TEXTURE0 + i); gl!.bindTexture(gl!.TEXTURE_2D, tex[k] || null); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- vectoriel : frontières, noms, scènes ---------- */
  const ls = (c: CanvasRenderingContext2D, v: string) => { if ("letterSpacing" in c) (c as CanvasRenderingContext2D & {letterSpacing: string}).letterSpacing = v; };
  function drawVec(now: number) {
    const c = vx, w = st.w, h = st.h, t = (now - st.t0) / 1000; setProj();
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.clearRect(0, 0, w, h);
    const G = (st.k > K_HI && geo.hi) ? geo.hi : geo.lo; if (st.k > K_HI) needHi();
    const flat = !gl || !have, f = vectorFade(st.k), cx = w / 2, cY = cy(), s = S();
    if (flat) { /* repli : océan + terres dessinés */
      const og = c.createRadialGradient(cx - s * .35, cY - s * .4, s * .05, cx, cY, s); og.addColorStop(0, "#0d1626"); og.addColorStop(1, "#05080f");
      c.beginPath(); draw({type: "Sphere"}); c.fillStyle = og; c.fill();
      if (G) { c.beginPath(); G.feats.forEach(ft => draw(ft)); c.fillStyle = "#151a24"; c.fill(); }
      const halo = c.createRadialGradient(cx, cY, s * .98, cx, cY, s * 1.12); halo.addColorStop(0, "rgba(77,143,255,.28)"); halo.addColorStop(1, "rgba(77,143,255,0)"); c.fillStyle = halo; c.beginPath(); c.arc(cx, cY, s * 1.12, 0, TAU); c.fill();
    }
    if (G) {
      c.lineJoin = "round";
      const va = viewAngle();
      c.beginPath(); draw(inView(G.cl, va)); c.strokeStyle = `rgba(214,226,255,${(flat ? .22 : .06 + f * .22).toFixed(3)})`; c.lineWidth = .6; c.stroke();
      c.beginPath(); draw(inView(G.bl, va)); c.strokeStyle = `rgba(255,232,200,${Math.min(.34, (flat ? .2 : .09) + st.k * .03 + f * .1).toFixed(3)})`; c.lineWidth = st.k > 4 ? .7 : .5; c.stroke();
      if (st.focus) { const ft = G.feats.find(x => NUM2CODE[+(x.id as number)] === st.focus); if (ft) { c.beginPath(); draw(ft); c.fillStyle = "rgba(201,138,91,.10)"; c.fill(); c.strokeStyle = "rgba(224,168,119,.85)"; c.lineWidth = 1; c.stroke(); } }
    }
    /* scènes d'abord (positions + étiquettes sans chevauchement), puis les noms de pays autour */
    const Sdeg = s * Math.PI / 180, placed: [number, number, number, number][] = [];
    c.font = `600 ${st.k > 2 ? 12 : 11}px ${SANS}`;
    for (const sc of scenes) {
      sc._p = null; sc._lab = null; if (!visible(sc.ll)) continue; const p = proj(sc.ll) as [number, number] | null; if (!p) continue; sc._p = p;
      if (st.dim(sc)) continue;
      const sub = sceneSub(sc), w1 = mw(c, sc.nom.toUpperCase()) + sc.nom.length * .6, w2 = sub.length * 6.1;
      const lab = placeLabel(p, Math.max(w1, w2), sub, {w, h}, placed);
      if (lab) { placed.push(lab.box); sc._lab = [lab.x, lab.y, lab.sub]; }
    }
    /* genres mondiaux (au zoom) : seulement ceux de l'hémisphère visible ; noms placés du centre vers les bords */
    const wa = worldAlpha(st.k);
    for (const g of world) { g._p = null; g._lab = null; }
    if (wa > 0) {
      const vis: GWorld[] = [];
      for (const g of world) { if (hideW(g) || !visible(g.ll)) continue; const p = proj(g.ll) as [number, number] | null; if (!p) continue; g._p = p; vis.push(g); }
      if (st.k >= K_WORLD_LABELS) {
        const dc = (g: GWorld) => Math.hypot(g._p![0] - cx, g._p![1] - cY);
        c.font = `600 10.5px ${SANS}`; let n = 0;
        for (const g of vis.filter(g => !dimW(g)).sort((a, b) => dc(a) - dc(b))) {
          if (n >= WORLD_LABELS_MAX) break;
          const sub = g.ville + " · " + g.annees, tw = Math.max(mw(c, g.nom.toUpperCase()) + g.nom.length * .5, sub.length * 5.6);
          const lab = placeLabel(g._p!, tw, sub, {w, h}, placed, 24);
          if (lab) { placed.push(lab.box); g._lab = [lab.x, lab.y, sub]; n++; }
        }
      }
    }
    c.textAlign = "center"; c.textBaseline = "middle";
    if (st.k >= 2 || st.hover) {
      c.font = `500 ${Math.min(11, 8.5 + st.k * .2)}px ${SANS}`;
      for (const Lb of LABELS) {
        const isHover = st.hover === Lb.c.c; if (!isHover && (st.k < 2 || Lb.ext * Sdeg < 52)) continue;
        if (!visible(Lb.c.ll)) continue; const p = proj(Lb.c.ll); if (!p) continue;
        const tw = mw(c, Lb.name) + Lb.name.length * 1.4, box: [number, number, number, number] = [p[0] - tw / 2 - 4, p[1] - 7, p[0] + tw / 2 + 4, p[1] + 7];
        if (box[0] < 4 || box[2] > w - 4) continue;
        if (!isHover && placed.some(b => overlaps(box, b))) continue;
        placed.push(box); c.globalAlpha = isHover ? .95 : .62; c.fillStyle = "#e9dcc8";
        ls(c, "1.4px"); c.fillText(Lb.name, p[0], p[1]); ls(c, "0px");
        if (placed.length > 50) break;
      }
      c.globalAlpha = 1;
    }
    /* genres mondiaux : petits points à la couleur de leur famille (sous les scènes signées) */
    let nearW: GWorld | null = null, ndW = 1e9;
    if (wa > 0) for (const g of world) {
      const p = g._p; if (!p) continue;
      const dim = dimW(g), act = st.activeWorld === g.id;
      /* bien distincts des lumières des villes : plus gros, halo coloré, anneau sombre */
      const r = worldDotR(st.k, act);
      const a = wa * (dim ? .2 : 1);
      if (!dim) { c.globalAlpha = a * .22; c.fillStyle = g.acc; c.beginPath(); c.arc(p[0], p[1], r * 2.3, 0, TAU); c.fill(); }
      c.globalAlpha = a * .9; c.fillStyle = "#06080d"; c.beginPath(); c.arc(p[0], p[1], r + 1.5, 0, TAU); c.fill();
      c.globalAlpha = a; c.fillStyle = g.acc; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill();
      if (act) { const ph = (t * .7) % 1; c.globalAlpha = wa * (1 - ph); c.strokeStyle = g.acc; c.lineWidth = 1; c.beginPath(); c.arc(p[0], p[1], 4 + ph * 12, 0, TAU); c.stroke(); }
      if (!dim && g._lab) {
        const [lx, ly, sub] = g._lab;
        c.globalAlpha = wa * (act ? 1 : .88); c.textAlign = "left"; c.textBaseline = "top"; c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 6;
        c.font = `600 10.5px ${SANS}`; c.fillStyle = g.acc; ls(c, ".5px"); c.fillText(g.nom.toUpperCase(), lx, ly);
        c.font = `400 9.5px ui-monospace,"SF Mono",Menlo,monospace`; c.fillStyle = "rgba(255,236,214,.7)"; c.fillText(sub, lx, ly + 13);
        ls(c, "0px"); c.shadowBlur = 0; c.textAlign = "center"; c.textBaseline = "middle";
      }
      c.globalAlpha = 1;
      const d = Math.hypot(p[0] - cx, p[1] - cY); if (!dim && wa > .6 && d < ndW) { ndW = d; nearW = g; }
    }
    /* scènes : points dorés, fondus dans les lumières des villes */
    let near: GScene | null = null, nd = 1e9; const RET = 28;
    for (const sc of scenes) {
      const p = sc._p; if (!p) continue;
      const dim = st.dim(sc), act = st.active === sc.id, pu = .5 + .5 * Math.sin(t * 1.6 + sc.ll[0] * .05);
      const r0 = (st.k > 3 ? 3.4 : 2.8) * (dim ? .7 : 1);
      c.globalAlpha = dim ? .18 : 1;
      const gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r0 * (5 + 3 * pu)); gr.addColorStop(0, "rgba(255,196,107,.55)"); gr.addColorStop(1, "rgba(255,196,107,0)");
      c.fillStyle = gr; c.beginPath(); c.arc(p[0], p[1], r0 * (5 + 3 * pu), 0, TAU); c.fill();
      c.fillStyle = act ? "#fff" : GOLD; c.beginPath(); c.arc(p[0], p[1], act ? r0 + 1 : r0, 0, TAU); c.fill();
      if (act) { const ph = (t * .7) % 1; c.globalAlpha = 1 - ph; c.strokeStyle = GOLD; c.lineWidth = 1; c.beginPath(); c.arc(p[0], p[1], 5 + ph * 14, 0, TAU); c.stroke(); }
      if (!dim && sc._lab) {
        const [lx, ly, sub] = sc._lab;
        c.globalAlpha = act ? 1 : .92; c.textAlign = "left"; c.textBaseline = "top";
        c.font = `600 ${st.k > 2 ? 12 : 11}px ${SANS}`; c.fillStyle = "#fff3e2";
        c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 7;
        ls(c, ".6px"); c.fillText(sc.nom.toUpperCase(), lx, ly);
        c.font = `400 10px ui-monospace,"SF Mono",Menlo,monospace`; c.fillStyle = "rgba(255,226,186,.75)"; c.fillText(sub, lx, ly + 14);
        ls(c, "0px"); c.shadowBlur = 0; c.textAlign = "center"; c.textBaseline = "middle";
      }
      c.globalAlpha = 1;
      const dc = Math.hypot(p[0] - cx, p[1] - cY); if (!dim && dc < nd) { nd = dc; near = sc; }
    }
    /* viseur : une scène signée en priorité, sinon (au zoom) un genre mondial */
    const can = !homing && (!st.spin || st.k > 1.3);
    const aimS = can && near && nd < RET ? near : null, aimW = !aimS && can && nearW && ndW < RET ? nearW : null;
    const target = aimS || aimW;
    if (target !== st.aim) { st.aim = target; if (aimW) { cb.onAim?.(null); cb.onAimWorld?.(aimW); } else { cb.onAimWorld?.(null); cb.onAim?.(aimS); } }
  }

  function frame(now: number) {
    /* hors de l'Atlas, la boucle s'arrête complètement (start() la relance) : rien ne tourne pour rien, ni à 60 ni à 120 images/s */
    if (!st.run) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - (last || now)); last = now; let moving = false;
    if (tween) {
      const u = Math.min(1, (now - tween.t0) / tween.ms), e = ease(u);
      st.lon = tween.a.lon + tween.dl * e; st.lat = tween.a.lat + (tween.b.lat - tween.a.lat) * e;
      const lk = Math.log(tween.a.k) + (Math.log(tween.b.k) - Math.log(tween.a.k)) * e - (tween.arc ? Math.sin(u * Math.PI) * tween.arc : 0);
      st.k = Math.exp(lk); moving = true;
      if (u >= 1) { const done = tween.done; tween = null; if (done) done(); }
    } else if (inertia) {
      st.lon += inertia.vx * dt; st.lat = clampLat(st.lat + inertia.vy * dt); inertia.vx *= .94; inertia.vy *= .94; moving = true;
      if (Math.abs(inertia.vx) + Math.abs(inertia.vy) < .0008) inertia = null;
    } else if (st.spin && st.k < 1.4) { spinV = Math.min(SPIN, spinV + dt * SPIN / 1800); st.lon += dt * spinV; moving = true; }
    if (tween || inertia || ptrs.size || (cb.canIdle && !cb.canIdle())) lastAct = now;
    else if (!st.spin && now - lastAct > IDLE_MS) goHome();
    if (moving || dirty || ptrs.size) { drawGL(); dirty = false; }
    if (now - lastStars > 33) { lastStars = now; drawStars(sx, layers, {w: st.w, h: st.h, dpr: st.dpr, t: (now - st.t0) / 1000, lon: st.lon, lat: st.lat}); drawVec(now); }
    else if (moving) drawVec(now);
  }

  /* ---------- gestes : glisser (avec élan), pincer pour zoomer, toucher une scène ou un pays ---------- */
  const ptrs = new Map<number, {x: number; y: number}>();
  let down: {x: number; y: number; t: number; moved: number} | null = null, pinch: {d: number; k: number} | null = null, vel = {x: 0, y: 0, t: 0};
  const stopAnim = () => { tween = null; inertia = null; st.spin = false; homing = false; lastAct = performance.now(); };
  function goHome() {
    st.focus = null; st.active = null; st.activeWorld = null; cb.onFocus?.(null);
    const far = Math.abs(st.lat - 18) / 90 + Math.abs(Math.log(st.k)) / 2;
    flyTo(st.lon, 18, 1, Math.round(1800 + Math.min(1, far) * 1400), () => { homing = false; spinV = 0; st.spin = true; });
    homing = true;
  }
  host.addEventListener("pointerdown", e => {
    if (e.target !== cv && e.target !== host) return;
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY}); try { host.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    stopAnim(); cb.onTouch?.();
    if (ptrs.size === 1) { down = {x: e.clientX, y: e.clientY, t: performance.now(), moved: 0}; vel = {x: 0, y: 0, t: performance.now()}; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), k: st.k}; if (down) down.moved = 99; }
  });
  host.addEventListener("pointermove", e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") hoverAt(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; st.k = clampK(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); dirty = true; return; }
    if (!down) return; down.moved += Math.abs(dx) + Math.abs(dy); if (down.moved < 6) return;
    const f = 57.2958 / S(); st.lon -= dx * f; st.lat = clampLat(st.lat + dy * f); dirty = true;
    const now = performance.now(), dt = Math.max(8, now - vel.t); vel = {x: -dx * f / dt * .9 + vel.x * .1, y: dy * f / dt * .9 + vel.y * .1, t: now};
  });
  const up = (e: PointerEvent) => {
    if (!ptrs.delete(e.pointerId)) return; if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0 && down) {
      const d = down; down = null;
      if (d.moved < 8 && performance.now() - d.t < 500 && e.type === "pointerup") { tap(e.clientX, e.clientY); return; }
      if (performance.now() - vel.t < 80 && Math.abs(vel.x) + Math.abs(vel.y) > .01) inertia = {vx: vel.x, vy: vel.y};
    }
  };
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  host.addEventListener("wheel", e => { e.preventDefault(); stopAnim(); st.k = clampK(st.k * Math.exp(-e.deltaY * .0016)); dirty = true; }, {passive: false});
  host.addEventListener("pointerleave", () => { if (st.hover) st.hover = null; });
  const local = (x: number, y: number): [number, number] => { const r = host.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  function countryAt(x: number, y: number): string | null {
    setProj(); const ll = proj.invert?.([x, y]) as [number, number] | null | undefined; if (!ll || !isFinite(ll[0]) || !visible(ll)) return null;
    const G = geo.hi || geo.lo; if (!G) return null;
    for (const f of G.feats) { const code = NUM2CODE[+(f.id as number)]; if (code && geoContains(f, ll)) return code; }
    return null;
  }
  let hovT = 0;
  function hoverAt(e: PointerEvent) { const now = performance.now(); if (now - hovT < 90) return; hovT = now; const [x, y] = local(e.clientX, e.clientY); st.hover = countryAt(x, y); }
  function tap(X: number, Y: number) {
    const [x, y] = local(X, Y), rr = st.k > 3 ? 24 : 20;
    const d = (sc: GScene) => Math.hypot(sc._p![0] - x, sc._p![1] - y);
    const hits = scenes.filter(sc => sc._p && d(sc) < rr).sort((a, b) => d(a) - d(b));
    if (hits.length > 1 && cb.onPickMany && Math.hypot(hits[0]._p![0] - hits[1]._p![0], hits[0]._p![1] - hits[1]._p![1]) < 12) { cb.onPickMany(hits, X, Y); return; }
    if (hits.length) { cb.onPick(hits[0], X, Y); return; }
    const dw = (g: GWorld) => Math.hypot(g._p![0] - x, g._p![1] - y);
    const wh = worldAlpha(st.k) > .5 ? world.filter(g => g._p && !dimW(g) && dw(g) < rr).sort((a, b) => dw(a) - dw(b)) : [];
    if (wh.length && cb.onPickWorld) { cb.onPickWorld(wh[0], X, Y); return; }
    const code = countryAt(x, y); if (code) focusCountry(code);
  }

  /* ---------- caméra ---------- */
  function flyTo(lon: number, lat: number, k: number, ms = 1100, done?: () => void, arc = 0) {
    stopAnim(); tween = {t0: performance.now(), ms, a: {lon: st.lon, lat: st.lat, k: st.k}, b: {lat, k}, dl: lonDelta(st.lon, lon), done, arc};
  }
  function focusCountry(code: string) { const c = CBY[code]; if (!c) return; st.focus = code; flyTo(c.ll[0], c.ll[1], Math.max(2.2, Math.min(9, c.k)), 1000); cb.onFocus?.(code); }
  function focusScene(id: string, o: FocusOpts = {}) {
    const sc = scenes.find(s => s.id === id); if (!sc) return; st.focus = null; st.active = id;
    const k = o.k || 3.2, ms = o.ms || 1400;
    const far = geoDistance([st.lon, st.lat], sc.ll); flyTo(sc.ll[0], focusLat(sc.ll[1], o.dy, R * k), k, ms + far * 300, o.done, far > .9 ? Math.min(1.2, far * .55) : 0);
  }
  function focusWorld(id: string, o: FocusOpts = {}) {
    const g = world.find(x => x.id === id); if (!g) return; st.focus = null; st.active = null; st.activeWorld = id;
    const k = o.k || 3.6, ms = o.ms || 1400;
    const far = geoDistance([st.lon, st.lat], g.ll); flyTo(g.ll[0], focusLat(g.ll[1], o.dy, R * k), k, ms + far * 300, o.done, far > .9 ? Math.min(1.2, far * .55) : 0);
  }
  function reset() { st.focus = null; st.active = null; st.activeWorld = null; flyTo(st.lon, 18, 1, 900); cb.onFocus?.(null); }
  function zoomBy(f: number) { flyTo(st.lon, st.lat, Math.max(K_MIN, Math.min(K_MAX, st.k * f)), 380); }
  function start() { if (st.run) return; st.run = true; last = 0; resize(); dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { st.run = false; }
  new ResizeObserver(() => { if (host.clientWidth) resize(); }).observe(host);
  resize(); raf = requestAnimationFrame(frame);
  return {start, stop, flyTo, focusScene, focusCountry, reset, zoomBy, state: st, redraw: () => { dirty = true; },
    setDim: fn => { st.dim = fn; }, setActive: id => { st.active = id; if (!id) st.activeWorld = null; }, hasGL: () => !!gl,
    setWorldFilter: (hide, dim) => { hideW = hide; dimW = dim; dirty = true; }, focusWorld,
    project: ll => { setProj(); return visible(ll) ? proj(ll) as [number, number] | null : null; }};
}

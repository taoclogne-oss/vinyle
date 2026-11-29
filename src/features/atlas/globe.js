"use strict";
/* =====================================================================
   GLOBE « TERRE DE NUIT »
   3 calques superposés, même projection orthographique :
   1. étoiles (canvas 2D) : trois couches qui scintillent et dérivent lentement (parallaxe) ;
   2. la Terre (WebGL) : images NASA (Blue Marble, City Lights), terminateur jour/nuit, lumières dorées,
      halo atmosphérique bleu côté éclairé. Repli 2D automatique si WebGL manque ;
   3. vectoriel (canvas 2D, d3-geo) : frontières fines, noms de pays au zoom, points des scènes.
   Les contours détaillés (50m) ne se chargent qu'au zoom.
   ===================================================================== */
import {geoOrthographic, geoPath, geoContains, geoDistance} from "d3-geo";
import {feature, mesh} from "topojson-client";
import {COUNTRIES} from "../../data/countries";

const TAU = Math.PI * 2, K_MIN = .8, K_MAX = 40;
const ease = t => 1 - Math.pow(1 - t, 4);
const CBY = {}; COUNTRIES.forEach(c => { CBY[c.c] = c; });
const NUM2CODE = {}; COUNTRIES.forEach(c => { NUM2CODE[c.n] = c.c; });
const GOLD = "#FFC46B";

const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;
uniform vec2 uC;uniform float uS;uniform vec2 uRot;uniform vec3 uSun;uniform float uFade;uniform float uHave;
uniform sampler2D uDay;uniform sampler2D uNight;uniform sampler2D uOcean;
const float PI=3.14159265;const float TAU=6.2831853;
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uS;float r=length(p);float aa=1.6/uS;
  vec3 L=normalize(uSun);vec2 s2=normalize(L.xy+vec2(1e-5));
  float facing=dot(p/max(r,1e-4),s2)*.5+.5;float lit=smoothstep(.18,.98,facing);
  vec3 atm=vec3(.30,.56,1.);
  float h=max(r-1.,0.);
  float g=exp(-h*46.)*(.10+1.05*lit)+exp(-h*10.)*.07*lit;
  if(r>1.+aa){ if(g<.003)discard; gl_FragColor=vec4(atm*g,min(g,1.)); return; }
  float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
  float cl=cos(uRot.y),sl=sin(uRot.y);
  float X=n.z*cl-n.y*sl;float Zg=n.z*sl+n.y*cl;
  float lat=asin(clamp(Zg,-1.,1.));float lon=atan(n.x,X)+uRot.x;
  float u=lon/TAU+.5;float uA=fract(u);float v=.5-lat/PI;
#ifdef HAVE_GRAD
  float q=max(X*X+n.x*n.x,1e-5);
  vec2 gx=vec2((X*dFdx(n.x)-n.x*dFdx(X))/q/TAU,dFdx(v));
  vec2 gy=vec2((X*dFdy(n.x)-n.x*dFdy(X))/q/TAU,dFdy(v));
  vec2 uv=vec2(uA,v);
#define S0(t) texture2DGradEXT(t,uv,gx,gy)
#define SB(t) texture2DGradEXT(t,uv,gx*4.6,gy*4.6)
#else
#ifdef HAVE_DER
  float uB=fract(u+.5)-.5;vec2 uv=vec2(fwidth(uA)<fwidth(uB)-.001?uA:uB,v);
#else
  vec2 uv=vec2(uA,v);
#endif
#define S0(t) texture2D(t,uv)
#define SB(t) texture2D(t,uv,2.2)
#endif
  float ndl=dot(n,L);
  float day=smoothstep(-.06,.22,ndl);
  vec3 dc=uHave>.5?S0(uDay).rgb:vec3(.05,.07,.1);
  float oc=uHave>.5?S0(uOcean).r:1.;
  float li=uHave>.5?S0(uNight).r:0.;
  float bl=uHave>.5?SB(uNight).r:0.;
  dc=pow(dc,vec3(1.22))*vec3(.84,.88,.96);
  vec3 H=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,H),0.),140.)*oc*.26;
  vec3 dayc=dc*(.05+1.08*max(ndl,0.))+sp*vec3(1.,.88,.7);
  vec3 gold=vec3(1.,.69,.33);
  vec3 lights=gold*(pow(li,1.35)*1.55+bl*.85)+vec3(1.,.93,.8)*pow(li,3.)*.6;
  vec3 moon=dc*vec3(.07,.09,.15)*(1.-oc*.65);
  vec3 col=mix(moon+lights,dayc,day);
  float tw=exp(-pow((ndl-.02)/.085,2.));col+=vec3(1.,.48,.2)*tw*.075*(1.-oc*.4);
  float rim=pow(1.-z,2.6);
  col+=atm*rim*(.05+.95*smoothstep(-.25,.55,ndl+.15))*.9;
  col*=.86+.14*z;
  vec3 flt=mix(vec3(.068,.075,.092),vec3(.022,.027,.036),oc)+lights*.95;
  col=mix(col,flt,uFade);
  float a=1.-smoothstep(1.-aa,1.+aa,r);
  vec3 edge=atm*g;
  gl_FragColor=vec4(col*a+edge*(1.-a),max(a,min(g,1.)));
}`;

export function createGlobe(host, scenes, cb) {
  const mk = cls => { const c = document.createElement("canvas"); c.className = cls; host.appendChild(c); return c; };
  const cs = mk("g-stars"), cg = mk("g-earth"), cv = mk("g-vec");
  const sx = cs.getContext("2d"), vx = cv.getContext("2d");
  const st = {w: 0, h: 0, dpr: 1, lon: 20, lat: 18, k: 1, focus: null, run: false, spin: true, t0: performance.now(), dim: () => false, active: null, hover: null, ready: false};
  const proj = geoOrthographic().clipAngle(90).precision(.9), path = geoPath(proj, vx);
  let R = 150, raf = 0, last = 0, tween = null, inertia = null, dirty = true, lastStars = 0;
  let geo = {lo: null, hi: null}, loadingHi = false;
  const LABELS = COUNTRIES.filter(c => c.k < 30).sort((a, b) => a.k - b.k).map(c => ({c, name: c.name.toUpperCase(), ext: 90 / c.k}));

  /* ---------- contours (fichiers statiques, hors du code de l'app) ---------- */
  const pack = topo => { const o = topo.objects.countries; return {feats: feature(topo, o).features, borders: mesh(topo, o, (a, b) => a !== b), coast: mesh(topo, o, (a, b) => a === b)}; };
  fetch("geo/countries-110m.json").then(r => r.json()).then(t => { geo.lo = pack(t); dirty = true; }).catch(() => {});
  const needHi = () => { if (geo.hi || loadingHi) return; loadingHi = true; fetch("geo/countries-50m.json").then(r => r.json()).then(t => { geo.hi = pack(t); dirty = true; }).catch(() => { loadingHi = false; }); };

  /* ---------- WebGL ---------- */
  let gl = null, prog = null, U = {}, tex = {}, have = 0;
  function initGL() {
    try { gl = cg.getContext("webgl", {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance"}) || cg.getContext("experimental-webgl"); } catch (e) { gl = null; }
    if (!gl) return false;
    const der = !!gl.getExtension("OES_standard_derivatives"), lod = !!gl.getExtension("EXT_shader_texture_lod");
    const head = (der ? "#extension GL_OES_standard_derivatives : enable\n#define HAVE_DER 1\n" : "") + (der && lod ? "#extension GL_EXT_shader_texture_lod : enable\n#define HAVE_GRAD 1\n" : "");
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, head + FS); if (!v || !f) { gl = null; return false; }
    prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["uC", "uS", "uRot", "uSun", "uFade", "uHave", "uDay", "uNight", "uOcean"].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uDay, 0); gl.uniform1i(U.uNight, 1); gl.uniform1i(U.uOcean, 2);
    have = 0; tex = {};
    const load = (key, unit, url, mip) => {
      const im = new Image(); im.decoding = "async";
      im.onload = () => {
        if (!gl) return; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        tex[key] = t; if (tex.day && tex.night && tex.ocean) { have = 1; st.ready = true; host.classList.add("tex"); cb.onReady && cb.onReady(); } dirty = true;
      };
      im.onerror = () => { console.warn("texture", url); };
      im.src = url;
    };
    load("day", 0, "tex/earth-day.jpg", true); load("night", 1, "tex/earth-night.jpg", true); load("ocean", 2, "tex/earth-ocean.png", true);
    return true;
  }
  cg.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; host.classList.add("nogl"); dirty = true; });
  cg.addEventListener("webglcontextrestored", () => { if (initGL()) host.classList.remove("nogl"); dirty = true; });
  if (!initGL()) host.classList.add("nogl");

  /* ---------- étoiles : 3 couches ---------- */
  let layers = [];
  function makeStars() {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, A = st.w * st.h;
    const mkL = (n, r0, r1, a0, a1, sp, par, tw) => ({sp, par, tw, s: Array.from({length: Math.round(n)}, () => ({x: rnd() * st.w, y: rnd() * st.h, r: r0 + rnd() * rnd() * (r1 - r0), a: a0 + rnd() * (a1 - a0), f: .3 + rnd() * 1.4, p: rnd() * TAU, c: rnd() < .12 ? "#ffd9a8" : rnd() < .2 ? "#bcd2ff" : "#eef2ff"}))});
    layers = [mkL(A / 1500, .25, .6, .18, .5, .0016, .05, .25), mkL(A / 7000, .5, 1.05, .3, .75, .0034, .12, .45), mkL(A / 26000, .9, 1.6, .5, .95, .0062, .22, .7)];
  }
  function drawStars(now) {
    const c = sx, w = st.w, h = st.h, t = (now - st.t0) / 1000; c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.clearRect(0, 0, w, h);
    for (const L of layers) {
      const ox = t * L.sp * 60 + st.lon * L.par * 3, oy = st.lat * L.par * 1.5;
      for (const s of L.s) {
        let x = (s.x - ox) % w; if (x < 0) x += w; let y = (s.y + oy) % h; if (y < 0) y += h;
        const tw = 1 - L.tw * .5 + L.tw * .5 * Math.sin(t * s.f + s.p);
        c.globalAlpha = s.a * tw; c.fillStyle = s.c; c.beginPath(); c.arc(x, y, s.r, 0, TAU); c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  function resize() {
    st.w = host.clientWidth; st.h = host.clientHeight; if (!st.w || !st.h) return;
    st.dpr = Math.min(window.devicePixelRatio || 1, 2);
    [cs, cv].forEach(c => { c.width = Math.round(st.w * st.dpr); c.height = Math.round(st.h * st.dpr); c.style.width = st.w + "px"; c.style.height = st.h + "px"; });
    const gd = Math.min(window.devicePixelRatio || 1, 2); cg.width = Math.round(st.w * gd); cg.height = Math.round(st.h * gd); cg.style.width = st.w + "px"; cg.style.height = st.h + "px"; st.gd = gd;
    R = Math.min(st.w * .47, st.h * .37); makeStars(); dirty = true;
  }
  const S = () => R * st.k;
  const cy = () => st.h * .44;
  function setProj() { proj.translate([st.w / 2, cy()]).scale(S()).rotate([-st.lon, -st.lat, 0]); }
  const visible = ll => geoDistance([st.lon, st.lat], ll) < Math.PI / 2 - .04;
  const fade = () => Math.max(0, Math.min(1, (st.k - 4.5) / 3.5));

  function drawGL() {
    if (!gl) return;
    gl.viewport(0, 0, cg.width, cg.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const g = st.gd;
    gl.uniform2f(U.uC, st.w / 2 * g, (st.h - cy()) * g); gl.uniform1f(U.uS, S() * g);
    gl.uniform2f(U.uRot, st.lon * Math.PI / 180, st.lat * Math.PI / 180);
    gl.uniform3f(U.uSun, -.9, .32, -.16); gl.uniform1f(U.uFade, fade()); gl.uniform1f(U.uHave, have);
    ["day", "night", "ocean"].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k] || null); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- vectoriel : frontières, noms, scènes ---------- */
  function drawVec(now) {
    const c = vx, w = st.w, h = st.h, t = (now - st.t0) / 1000; setProj();
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.clearRect(0, 0, w, h);
    const G = (st.k > 3.2 && geo.hi) ? geo.hi : geo.lo; if (st.k > 3.2) needHi();
    const flat = !gl || !have, f = fade(), cx = w / 2, cY = cy(), s = S();
    if (flat) { /* repli : océan + terres dessinés */
      const og = c.createRadialGradient(cx - s * .35, cY - s * .4, s * .05, cx, cY, s); og.addColorStop(0, "#0d1626"); og.addColorStop(1, "#05080f");
      c.beginPath(); path({type: "Sphere"}); c.fillStyle = og; c.fill();
      if (G) { c.beginPath(); G.feats.forEach(ft => path(ft)); c.fillStyle = "#151a24"; c.fill(); }
      const halo = c.createRadialGradient(cx, cY, s * .98, cx, cY, s * 1.12); halo.addColorStop(0, "rgba(77,143,255,.28)"); halo.addColorStop(1, "rgba(77,143,255,0)"); c.fillStyle = halo; c.beginPath(); c.arc(cx, cY, s * 1.12, 0, TAU); c.fill();
    }
    if (G) {
      c.lineJoin = "round";
      c.beginPath(); path(G.coast); c.strokeStyle = `rgba(214,226,255,${(flat ? .22 : .06 + f * .22).toFixed(3)})`; c.lineWidth = .6; c.stroke();
      c.beginPath(); path(G.borders); c.strokeStyle = `rgba(255,232,200,${Math.min(.34, (flat ? .2 : .09) + st.k * .03 + f * .1).toFixed(3)})`; c.lineWidth = st.k > 4 ? .7 : .5; c.stroke();
      if (st.focus) { const ft = G.feats.find(x => NUM2CODE[+x.id] === st.focus); if (ft) { c.beginPath(); path(ft); c.fillStyle = "rgba(201,138,91,.10)"; c.fill(); c.strokeStyle = "rgba(224,168,119,.85)"; c.lineWidth = 1; c.stroke(); } }
    }
    /* scènes d'abord (positions + étiquettes sans chevauchement), puis les noms de pays autour */
    const Sdeg = s * Math.PI / 180, placed = [], labs = [];
    c.font = `600 ${st.k > 2 ? 12 : 11}px -apple-system,"SF Pro Text","Helvetica Neue",sans-serif`;
    for (const sc of scenes) {
      sc._p = null; sc._lab = null; if (!visible(sc.ll)) continue; const p = proj(sc.ll); if (!p) continue; sc._p = p;
      if (st.dim(sc)) continue;
      const w1 = c.measureText(sc.nom.toUpperCase()).width + sc.nom.length * .6, sub = sc.lieu.split(" · ")[0] + " · " + sc.annees.replace(/\s/g, ""), w2 = sub.length * 6.1, tw = Math.max(w1, w2), th = 26;
      const cand = [[9, -13], [-9 - tw, -13], [9, 8], [9, -34], [-9 - tw, 8], [-9 - tw, -34]];
      for (const [dx, dy] of cand) {
        const box = [p[0] + dx - 2, p[1] + dy - 2, p[0] + dx + tw + 2, p[1] + dy + th + 2];
        if (box[0] < 6 || box[2] > w - 6 || box[1] < 110 || box[3] > h - 150) continue;
        if (labs.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
        labs.push(box); sc._lab = [p[0] + dx, p[1] + dy, sub]; break;
      }
    }
    placed.push(...labs);
    c.textAlign = "center"; c.textBaseline = "middle";
    if (st.k >= 2 || st.hover) {
      c.font = `500 ${Math.min(11, 8.5 + st.k * .2)}px -apple-system,"SF Pro Text","Helvetica Neue",sans-serif`;
      for (const Lb of LABELS) {
        const isHover = st.hover === Lb.c.c; if (!isHover && (st.k < 2 || Lb.ext * Sdeg < 52)) continue;
        if (!visible(Lb.c.ll)) continue; const p = proj(Lb.c.ll); if (!p) continue;
        const tw = c.measureText(Lb.name).width + Lb.name.length * 1.4, box = [p[0] - tw / 2 - 4, p[1] - 7, p[0] + tw / 2 + 4, p[1] + 7];
        if (box[0] < 4 || box[2] > w - 4) continue;
        if (!isHover && placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
        placed.push(box); c.globalAlpha = isHover ? .95 : .62; c.fillStyle = "#e9dcc8";
        if ("letterSpacing" in c) c.letterSpacing = "1.4px"; c.fillText(Lb.name, p[0], p[1]); if ("letterSpacing" in c) c.letterSpacing = "0px";
        if (placed.length > 50) break;
      }
      c.globalAlpha = 1;
    }
    /* scènes : points dorés, fondus dans les lumières des villes */
    let near = null, nd = 1e9; const RET = 28;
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
        c.font = `600 ${st.k > 2 ? 12 : 11}px -apple-system,"SF Pro Text","Helvetica Neue",sans-serif`; c.fillStyle = "#fff3e2";
        c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 7;
        if ("letterSpacing" in c) c.letterSpacing = ".6px"; c.fillText(sc.nom.toUpperCase(), lx, ly);
        c.font = `400 10px ui-monospace,"SF Mono",Menlo,monospace`; c.fillStyle = "rgba(255,226,186,.75)"; c.fillText(sub, lx, ly + 14);
        if ("letterSpacing" in c) c.letterSpacing = "0px"; c.shadowBlur = 0; c.textAlign = "center"; c.textBaseline = "middle";
      }
      c.globalAlpha = 1;
      const dc = Math.hypot(p[0] - cx, p[1] - cY); if (!dim && dc < nd) { nd = dc; near = sc; }
    }
    const aim = (!st.spin || st.k > 1.3) && near && nd < RET ? near : null;
    if (aim !== st.aim) { st.aim = aim; cb.onAim && cb.onAim(aim); }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!st.run) return;
    const dt = Math.min(64, now - (last || now)); last = now; let moving = false;
    if (tween) {
      const u = Math.min(1, (now - tween.t0) / tween.ms), e = ease(u);
      st.lon = tween.a.lon + tween.dl * e; st.lat = tween.a.lat + (tween.b.lat - tween.a.lat) * e;
      const lk = Math.log(tween.a.k) + (Math.log(tween.b.k) - Math.log(tween.a.k)) * e - (tween.arc ? Math.sin(u * Math.PI) * tween.arc : 0);
      st.k = Math.exp(lk); moving = true;
      if (u >= 1) { const done = tween.done; tween = null; if (done) done(); }
    } else if (inertia) {
      st.lon += inertia.vx * dt; st.lat = Math.max(-75, Math.min(75, st.lat + inertia.vy * dt)); inertia.vx *= .94; inertia.vy *= .94; moving = true;
      if (Math.abs(inertia.vx) + Math.abs(inertia.vy) < .0008) inertia = null;
    } else if (st.spin && st.k < 1.4) { st.lon += dt * .0042; moving = true; }
    if (moving || dirty || ptrs.size) { drawGL(); dirty = false; }
    if (now - lastStars > 33) { lastStars = now; drawStars(now); drawVec(now); }
    else if (moving) drawVec(now);
  }

  /* ---------- gestes ---------- */
  const ptrs = new Map(); let down = null, pinch = null, vel = {x: 0, y: 0, t: 0};
  const stopAnim = () => { tween = null; inertia = null; st.spin = false; };
  host.addEventListener("pointerdown", e => {
    if (e.target !== cv && e.target !== host) return;
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY}); try { host.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    stopAnim(); cb.onTouch && cb.onTouch();
    if (ptrs.size === 1) { down = {x: e.clientX, y: e.clientY, t: performance.now(), moved: 0}; vel = {x: 0, y: 0, t: performance.now()}; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), k: st.k}; if (down) down.moved = 99; }
  });
  host.addEventListener("pointermove", e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") hoverAt(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; st.k = Math.max(K_MIN, Math.min(K_MAX, pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); dirty = true; return; }
    if (!down) return; down.moved += Math.abs(dx) + Math.abs(dy); if (down.moved < 6) return;
    const f = 57.2958 / S(); st.lon -= dx * f; st.lat = Math.max(-75, Math.min(75, st.lat + dy * f)); dirty = true;
    const now = performance.now(), dt = Math.max(8, now - vel.t); vel = {x: -dx * f / dt * .9 + vel.x * .1, y: dy * f / dt * .9 + vel.y * .1, t: now};
  });
  const up = e => {
    if (!ptrs.delete(e.pointerId)) return; if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0 && down) { const d = down; down = null;
      if (d.moved < 8 && performance.now() - d.t < 500 && e.type === "pointerup") { tap(e.clientX, e.clientY); return; }
      if (performance.now() - vel.t < 80 && Math.abs(vel.x) + Math.abs(vel.y) > .01) inertia = {vx: vel.x, vy: vel.y}; }
  };
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  host.addEventListener("wheel", e => { e.preventDefault(); stopAnim(); st.k = Math.max(K_MIN, Math.min(K_MAX, st.k * Math.exp(-e.deltaY * .0016))); dirty = true; }, {passive: false});
  host.addEventListener("pointerleave", () => { if (st.hover) { st.hover = null; } });
  const local = (x, y) => { const r = host.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  function countryAt(x, y) {
    setProj(); const ll = proj.invert([x, y]); if (!ll || !isFinite(ll[0]) || !visible(ll)) return null;
    const G = geo.hi || geo.lo; if (!G) return null;
    for (const f of G.feats) { const code = NUM2CODE[+f.id]; if (code && geoContains(f, ll)) return code; }
    return null;
  }
  let hovT = 0;
  function hoverAt(e) { const now = performance.now(); if (now - hovT < 90) return; hovT = now; const [x, y] = local(e.clientX, e.clientY); st.hover = countryAt(x, y); }
  function tap(X, Y) {
    const [x, y] = local(X, Y), rr = st.k > 3 ? 24 : 20;
    const hits = scenes.filter(sc => sc._p && Math.hypot(sc._p[0] - x, sc._p[1] - y) < rr).sort((a, b) => Math.hypot(a._p[0] - x, a._p[1] - y) - Math.hypot(b._p[0] - x, b._p[1] - y));
    if (hits.length > 1 && cb.onPickMany && Math.hypot(hits[0]._p[0] - hits[1]._p[0], hits[0]._p[1] - hits[1]._p[1]) < 12) { cb.onPickMany(hits, X, Y); return; }
    if (hits.length) { cb.onPick(hits[0], X, Y); return; }
    const code = countryAt(x, y); if (code) focusCountry(code);
  }

  /* ---------- caméra ---------- */
  function flyTo(lon, lat, k, ms = 1100, done, arc = 0) {
    stopAnim(); const dl = ((lon - st.lon + 540) % 360) - 180;
    tween = {t0: performance.now(), ms, a: {lon: st.lon, lat: st.lat, k: st.k}, b: {lat, k}, dl, done, arc};
  }
  function focusCountry(code) { const c = CBY[code]; if (!c) return; st.focus = code; flyTo(c.ll[0], c.ll[1], Math.max(2.2, Math.min(9, c.k)), 1000); cb.onFocus && cb.onFocus(code); }
  function focusScene(id, o = {}) {
    const sc = scenes.find(s => s.id === id); if (!sc) return; st.focus = null; st.active = id;
    const k = o.k || 3.2, ms = o.ms || 1400, sT = R * k, dLat = o.dy ? Math.asin(Math.min(.9, o.dy / sT)) * 57.2958 : 0;
    const far = geoDistance([st.lon, st.lat], sc.ll); flyTo(sc.ll[0], Math.max(-70, sc.ll[1] - dLat), k, ms + far * 300, o.done, far > .9 ? Math.min(1.2, far * .55) : 0);
  }
  function reset() { st.focus = null; st.active = null; flyTo(st.lon, 18, 1, 900); cb.onFocus && cb.onFocus(null); }
  function zoomBy(f) { flyTo(st.lon, st.lat, Math.max(K_MIN, Math.min(K_MAX, st.k * f)), 380); }
  function start() { if (st.run) return; st.run = true; last = 0; resize(); dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { st.run = false; }
  new ResizeObserver(() => { if (host.clientWidth) resize(); }).observe(host);
  resize(); raf = requestAnimationFrame(frame);
  return {start, stop, flyTo, focusScene, focusCountry, reset, zoomBy, state: st, redraw: () => { dirty = true; },
    setDim: fn => { st.dim = fn; }, setActive: id => { st.active = id; }, hasGL: () => !!gl, project: ll => { setProj(); return visible(ll) ? proj(ll) : null; }};
}

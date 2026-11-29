/* =====================================================================
   MUSIQUE SYNTHÉTIQUE pour les disques imaginaires : une boucle générative (WebAudio)
   par famille de genre, déterministe pour un disque donné. Ce n'est pas de la « vraie » musique :
   juste une ambiance cohérente avec le genre, pour que la platine ne tourne pas dans le vide.
   ===================================================================== */
import {rng} from "./util.js";

const SCALES = {maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10], dor: [0, 2, 3, 7, 9], blues: [0, 3, 5, 6, 7, 10]};
const STY = {   // bpm, gamme, forme d'onde basse / lead, densité batterie, swing
  jazz:   {bpm: [78, 104], sc: "dor",   bass: "triangle", lead: "triangle", drums: "brush", swing: .18},
  soul:   {bpm: [82, 100], sc: "min",   bass: "triangle", lead: "sine",     drums: "soft",  swing: .08},
  rock:   {bpm: [110, 140], sc: "blues", bass: "sawtooth", lead: "square",  drums: "rock",  swing: 0},
  folk:   {bpm: [72, 98],  sc: "maj",   bass: "triangle", lead: "triangle", drums: "none",  swing: 0},
  electro:{bpm: [112, 128], sc: "min",  bass: "sawtooth", lead: "square",   drums: "four",  swing: 0},
  hiphop: {bpm: [82, 96],  sc: "min",   bass: "sine",     lead: "triangle", drums: "boom",  swing: .1},
  pop:    {bpm: [100, 120], sc: "maj",  bass: "triangle", lead: "sine",     drums: "four",  swing: 0},
  reggae: {bpm: [70, 84],  sc: "maj",   bass: "sine",     lead: "triangle", drums: "one",   swing: .04}
};

export function startSynth(ctx, album) {
  const sty = STY[album.fam] || STY.pop, r = rng(album.seed || 1);
  const bpm = sty.bpm[0] + Math.floor(r() * (sty.bpm[1] - sty.bpm[0])), beat = 60 / bpm;
  const root = 43 + Math.floor(r() * 9), scale = SCALES[sty.sc];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; lp.connect(out);
  out.gain.setTargetAtTime(.5, ctx.currentTime, .4);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const note = (t, midi, dur, type, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = mtof(midi);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(lp); o.start(t); o.stop(t + dur + .05);
  };
  const hit = (t, kind, vol) => {
    if (kind === "k") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(out); o.start(t); o.stop(t + .25); return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noise;
    f.type = kind === "h" ? "highpass" : "bandpass"; f.frequency.value = kind === "h" ? 7000 : 1800;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + (kind === "h" ? .05 : .13));
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .2);
  };
  const prog = [0, 3, 4, 2].map(d => d % scale.length).sort(() => r() - .5);       // 4 degrés de la gamme
  const motif = Array.from({length: 8}, () => (r() < .25 ? -1 : Math.floor(r() * scale.length)));
  let step = 0, next = ctx.currentTime + .15, stopped = false;
  const deg = (d, oct = 0) => root + scale[((d % scale.length) + scale.length) % scale.length] + 12 * (oct + Math.floor(d / scale.length));
  const tick = () => {
    if (stopped) return;
    while (next < ctx.currentTime + .3) {
      const bar = Math.floor(step / 8), s8 = step % 8, ch = prog[bar % 4];
      const t = next + ((s8 % 2) ? beat / 2 * sty.swing : 0);
      if (s8 === 0) { [0, 2, 4].forEach(k => note(t, deg(ch + k, 1), beat * 3.4, "sine", .05)); note(t, deg(ch, 0), beat * 1.6, sty.bass, .22); }
      if (s8 === 4 && sty.drums !== "boom") note(t, deg(ch + 4, 0), beat * 1.2, sty.bass, .15);
      const m = motif[(s8 + bar * 3) % 8]; if (m >= 0 && r() < .8) note(t, deg(m + ch, 2), beat * .9, sty.lead, .08);
      const d = sty.drums;
      if (d === "four" && s8 % 2 === 0) hit(t, "k", .5);
      if (d === "four") hit(t, "h", .05);
      if (d === "rock" || d === "soft") { if (s8 === 0 || s8 === 4) hit(t, "k", .45); if (s8 === 2 || s8 === 6) hit(t, "s", .22); if (s8 % 2 === 0) hit(t, "h", .06); }
      if (d === "boom") { if (s8 === 0 || s8 === 3 || s8 === 5) hit(t, "k", .55); if (s8 === 2 || s8 === 6) hit(t, "s", .25); hit(t, "h", .04); }
      if (d === "brush") { if (s8 % 2 === 0) hit(t, "h", .04); if (s8 === 4) hit(t, "s", .08); }
      if (d === "one") { if (s8 === 4) { hit(t, "k", .4); hit(t, "s", .18); } if (s8 % 2 === 1) hit(t, "h", .04); }
      next += beat / 2; step++;
    }
    timer = setTimeout(tick, 80);
  };
  let timer = setTimeout(tick, 0);
  return () => { stopped = true; clearTimeout(timer); out.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => out.disconnect(), 800); };
}

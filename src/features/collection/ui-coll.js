"use strict";
/* =====================================================================
   COLLECTION : mis de côté (hors ligne), bacs partagés, passeport de la semaine, réglages.
   (Compteur d'XP visible ; trophées et ambiances masqués : code conservé dans legacy/.)
   ===================================================================== */
import {el, btn, svgBtn, link, ICON, cover, openSheet, closeSheet, toast, sec} from "../../core/dom";
import {side, crates, newCrate, saveCrates, crateLink, toggleInCrate, weekStats, log, SET, saveSet, seenCount, clearSeen, onChange, akey} from "../../core/store";
import {resolveItem, probe} from "../../services/data";
import {SC, decLabel} from "../discovery/curation";
import {COUNTRY} from "../../data/artists";
import {albumSheet, typoSleeve} from "../../shared/ui-common";
import {setCrackle} from "../platine/player";
import {NAV} from "../../app/nav";

let V = null, tab = "side", openId = null;
const cname = c => COUNTRY[c] || c;
export function mountColl(view) { V = view; onChange(() => { if (NAV.view() === "coll") showColl(); }); }
export function showColl(t) {
  if (t) { tab = t; openId = null; }
  const st0 = V.scrollTop; V.textContent = "";
  const h = el("header", "vhead"), tt = el("div"); tt.append(el("div", "kick", "PHØNO · sur cet appareil"), el("h1", "", "Collection")); h.appendChild(tt); V.appendChild(h);
  const seg = el("div", "seg coll");
  [["side", "Mis de côté", side().length], ["crates", "Bacs", crates().length], ["pass", "Passeport", null], ["set", "Réglages", null]].forEach(([id, lb, n]) => { const b = btn(tab === id ? "on" : "", null, () => showColl(id)); b.append(el("span", "", lb)); if (n) b.append(el("i", "", String(n))); seg.appendChild(b); });
  V.appendChild(xpCard()); V.appendChild(seg);
  const body = el("div", "cbody"); V.appendChild(body);
  if (tab === "side") drawSide(body); else if (tab === "crates") drawCrates(body); else if (tab === "pass") drawPass(body); else drawSet(body);
  V.scrollTop = st0;
}

function drawSide(b) {
  const L = side();
  b.appendChild(el("p", "honest", "Les pochettes et les notes restent consultables hors ligne. L'écoute, elle, demande du réseau (les extraits ne peuvent pas être stockés)."));
  if (!L.length) { b.appendChild(el("p", "empty", "Rien de côté pour l'instant.\nTouche le marque-page d'un disque pour le garder ici.")); return; }
  const g = el("div", "grid3"); L.forEach(al => { const c = btn("acard"); c.appendChild(cover(al)); const m = el("div", "am"); m.append(el("b", "", al.t), el("span", "", al.a)); c.appendChild(m); c.addEventListener("click", () => albumSheet(al, {ctx: {kind: "side", label: "Mis de côté"}})); g.appendChild(c); }); b.appendChild(g);
}

/* ---------- compteur XP : calculé depuis tes écoutes et ta collection (rien côté serveur) ---------- */
const RANKS = [["Novice Digger", 0], ["Crate Explorer", 150], ["Selector", 500], ["Curator", 1500], ["Grand Maître", 4000]];
export function xpInfo() {
  const L = log(), albums = new Set(), countries = new Set(), decades = new Set(), scenes = new Set();
  L.forEach(e => { albums.add(e.k); if (e.c) countries.add(e.c); if (e.y) decades.add(Math.floor(e.y / 10)); if (e.sc || e.g) scenes.add(e.sc || e.g); });
  const xp = albums.size * 10 + countries.size * 25 + decades.size * 15 + scenes.size * 30 + side().length * 5 + crates().length * 10;
  let i = 0; RANKS.forEach((r, k) => { if (xp >= r[1]) i = k; });
  const nx = RANKS[i + 1];
  return {xp, name: RANKS[i][0], next: nx ? nx[0] : null, need: nx ? nx[1] - xp : 0, pct: nx ? (xp - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1};
}
function xpCard() {
  const x = xpInfo(), c = el("section", "xpcard"), r = el("div", "xprow");
  r.append(el("b", "", x.name), el("span", "", x.xp + " XP")); c.appendChild(r);
  const bar = el("div", "xpbar"), i = el("i"); i.style.width = Math.round(x.pct * 100) + "%"; bar.appendChild(i); c.appendChild(bar);
  c.appendChild(el("p", "", x.next ? "Encore " + x.need + " XP pour " + x.next + " · disque écouté +10, nouveau pays +25, nouvelle décennie +15, nouvelle scène +30" : "Rang maximal atteint"));
  return c;
}

/* ---------- bacs ---------- */
function drawCrates(b) {
  const C = crates();
  if (openId) { const c = C.find(x => x.id === openId); if (c) { drawCrate(b, c); return; } openId = null; }
  const f = el("form", "inrow"), inp = el("input"); inp.placeholder = "Nouveau bac (ex. Dimanche matin)"; inp.maxLength = 40; const ok = btn("pill cop", "Créer"); ok.type = "submit"; f.append(inp, ok);
  f.addEventListener("submit", e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; newCrate(n); showColl(); }); b.appendChild(f);
  if (!C.length) b.appendChild(el("p", "empty", "Un bac = une sélection à toi (une humeur, un voyage, une soirée).\nTu peux l'envoyer à un ami : il reçoit un lien."));
  C.forEach(c => {
    const r = btn("crt"), stk = el("div", "stk"); c.items.slice(0, 4).forEach((al, i) => { const x = cover(al); x.style.setProperty("--i", i); stk.appendChild(x); }); if (!c.items.length) stk.appendChild(el("div", "cov empty0"));
    const d = el("div"); d.append(el("b", "", c.name), el("span", "", c.items.length + " disque" + (c.items.length > 1 ? "s" : "") + (c.by ? " · de " + c.by : ""))); r.append(stk, d); r.addEventListener("click", () => { openId = c.id; showColl(); }); b.appendChild(r);
  });
}
function drawCrate(b, c) {
  const bk = btn("lnk", "← Mes bacs", () => { openId = null; showColl(); }); b.appendChild(bk);
  b.append(el("h2", "ch2", c.name), el("p", "sh-sub", c.items.length + " disque(s)" + (c.by ? " · sélection de " + c.by : "")));
  const acts = el("div", "togs");
  const play = btn("pill cop", "Écouter le bac", async () => { const list = await Promise.all(c.items.map(x => x.id ? x : resolveItem({a: x.a, t: x.t, y: x.year}, -2))); const ok = list.filter(Boolean); if (!ok.length) { toast("Aucun disque trouvé en écoute"); return; } NAV.play(ok[0], {queue: ok.slice(1), ctx: {kind: "crate", label: "Bac · " + c.name}}); });
  const share = btn("pill", "Partager", () => shareCrate(c));
  const del = btn("pill ghost", "Supprimer", () => { if (!confirmDel.armed) { confirmDel.armed = true; del.textContent = "Confirmer ?"; return; } const i = crates().indexOf(c); if (i >= 0) crates().splice(i, 1); saveCrates(); openId = null; showColl(); });
  const confirmDel = {armed: false};
  acts.append(play, share, del); b.appendChild(acts);
  if (!c.items.length) { b.appendChild(el("p", "empty sm", "Bac vide. Sur un disque : bouton + → ce bac.")); return; }
  c.items.forEach(al => { const r = el("div", "lrow"); r.append(cover(al), (() => { const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : ""))); return d; })(), svgBtn("ib", ICON.x, "Retirer", e => { e.stopPropagation(); toggleInCrate(c, al); showColl(); })); r.addEventListener("click", () => albumSheet(al)); b.appendChild(r); });
}
async function shareCrate(c) {
  const url = crateLink(c), text = "Mon bac « " + c.name + " » sur PHØNO";
  try { if (navigator.share) { await navigator.share({title: c.name, text, url}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Lien copié"); } catch (e) { prompt("Copie ce lien :", url); }
}
/* bac reçu par lien */
export function importCrate(d) {
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", "Bac partagé" + (d.by ? " par " + d.by : "")), el("h2", "sh-h", d.name), el("p", "sh-sub", d.items.length + " disque(s)"));
  const g = el("div", "grid3"); root.appendChild(g);
  const resolved = new Array(d.items.length).fill(null);
  d.items.forEach((it, k) => {
    const card = btn("acard"); card.appendChild(typoSleeve({a: it.a, t: it.t, y: it.year}, null)); const m = el("div", "am"); m.append(el("b", "", it.t), el("span", "", it.a)); card.appendChild(m); g.appendChild(card);
    resolveItem({a: it.a, t: it.t, y: it.year}, -3).then(al => { if (!al) return; resolved[k] = {...al, y0: it.year || al.year}; if (al.cover) card.replaceChild(cover(al), card.firstChild); card.onclick = () => albumSheet(resolved[k]); });
  });
  const keep = btn("big cop", "Garder ce bac", () => { newCrate(d.name, d.items, d.by); closeSheet(); toast("Bac ajouté à ta collection"); NAV.go("coll"); showColl("crates"); });
  const play = btn("big ghost", "Écouter", () => { const ok = resolved.filter(Boolean); if (!ok.length) { toast("Les disques chargent encore…"); return; } closeSheet(); NAV.play(ok[0], {queue: ok.slice(1), ctx: {kind: "crate", label: "Bac · " + d.name}}); });
  root.append(keep, play); openSheet(root, {tall: true});
}

/* ---------- passeport de la semaine ---------- */
function drawPass(b) {
  const w = weekStats(), f = d => d.toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
  const card = el("section", "passcard");
  card.append(el("div", "kick", "Passeport · semaine du " + f(w.from) + " au " + f(w.to)));
  const big = el("div", "pbig");
  [[w.countries.length, "pays"], [w.decades.length, "décennies"], [w.fresh.length, "genres nouveaux"]].forEach(([n, l]) => { const d = el("div"); d.append(el("b", "", String(n)), el("span", "", l)); big.appendChild(d); });
  card.appendChild(big);
  const stamps = el("div", "stamps"); w.countries.forEach(c => stamps.appendChild(el("span", "stamp", cname(c)))); if (!w.countries.length) stamps.appendChild(el("span", "muted", "Aucun tampon cette semaine."));
  card.appendChild(stamps);
  if (w.decades.length) card.appendChild(el("p", "pline", "Époques : " + w.decades.map(decLabel).join(" · ")));
  if (w.fresh.length) card.appendChild(el("p", "pline", "Nouveau pour toi : " + w.fresh.map(g => SC.get(g) ? SC.get(g).nom : g).join(" · ")));
  card.appendChild(el("p", "pline", w.n + " disque" + (w.n > 1 ? "s" : "") + " écouté" + (w.n > 1 ? "s" : "") + " cette semaine"));
  b.appendChild(card);
  const sh = btn("big cop", null, () => sharePass(w)); sh.innerHTML = ICON.share + "<span>Partager mon passeport</span>"; b.appendChild(sh);
  b.appendChild(sec("", "Écoutes de la semaine", w.items.length));
  w.items.slice(0, 30).forEach(e => { const r = el("div", "lrow"); r.append(cover({cover: e.cover, a: e.a, t: e.al}), (() => { const d = el("div"); d.append(el("b", "", e.al), el("span", "", e.a + (e.y ? " · " + e.y : "") + (e.c ? " · " + cname(e.c) : ""))); return d; })()); b.appendChild(r); });
  if (!w.items.length) b.appendChild(el("p", "empty sm", "Écoute un disque pour tamponner ton passeport."));
  const prev = [1, 2, 3].map(k => weekStats(new Date(Date.now() - k * 7 * 864e5))).filter(x => x.n);
  if (prev.length) { b.appendChild(sec("", "Semaines précédentes")); prev.forEach(x => b.appendChild(el("p", "pline", f(x.from) + " → " + f(x.to) + " · " + x.countries.length + " pays · " + x.decades.length + " décennies · " + x.fresh.length + " genres nouveaux"))); }
}
function passPNG(w) {
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  c.fillStyle = "#141517"; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * .8, H * .15, 10, W * .8, H * .15, W); g.addColorStop(0, "rgba(201,138,91,.22)"); g.addColorStop(1, "rgba(201,138,91,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#C98A5B"; c.lineWidth = 3; c.strokeRect(48, 48, W - 96, H - 96); c.lineWidth = 1; c.strokeRect(62, 62, W - 124, H - 124);
  const sans = '-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif', mono = 'ui-monospace,"SF Mono",Menlo,monospace';
  c.fillStyle = "#EDE7DD"; c.font = `600 64px ${sans}`; c.fillText("PHØNO", 110, 190);
  c.fillStyle = "#C98A5B"; c.font = `500 26px ${mono}`; c.fillText("PASSEPORT · SEMAINE DU " + w.from.toLocaleDateString("fr-FR").toUpperCase(), 110, 240);
  const stats = [[w.countries.length, "pays"], [w.decades.length, "décennies"], [w.fresh.length, "genres nouveaux"]];
  stats.forEach(([n, l], i) => { const x = 110 + i * 300; c.fillStyle = "#EDE7DD"; c.font = `700 150px ${sans}`; c.fillText(String(n), x, 470); c.fillStyle = "#9A958C"; c.font = `500 32px ${sans}`; c.fillText(l, x, 520); });
  c.font = `600 30px ${mono}`; let x = 110, y = 640;
  w.countries.slice(0, 14).forEach((cc, i) => { const t = cname(cc).toUpperCase(), tw = c.measureText(t).width + 56; if (x + tw > W - 110) { x = 110; y += 96; } c.save(); c.translate(x + tw / 2, y); c.rotate(((i * 37) % 9 - 4) * Math.PI / 180); c.strokeStyle = "#C98A5B"; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(-tw / 2, -34, tw, 68, 34) : c.rect(-tw / 2, -34, tw, 68); c.stroke(); c.fillStyle = "#E0A877"; c.textAlign = "center"; c.fillText(t, 0, 11); c.restore(); x += tw + 22; });
  c.textAlign = "left"; c.fillStyle = "#EDE7DD"; c.font = `500 34px ${sans}`;
  if (w.decades.length) c.fillText("Époques : " + w.decades.map(decLabel).join(" · "), 110, y + 130);
  if (w.fresh.length) c.fillText("Nouveau : " + w.fresh.slice(0, 4).map(g => SC.get(g) ? SC.get(g).nom : g).join(" · "), 110, y + 186);
  c.fillStyle = "#9A958C"; c.font = `500 26px ${mono}`; c.fillText("ATLAS MUSICAL · LIEU × ÉPOQUE × GENRE", 110, H - 110);
  return new Promise(res => cv.toBlob(res, "image/png"));
}
async function sharePass(w) {
  const blob = await passPNG(w); if (!blob) return;
  const file = new File([blob], "passeport-phono.png", {type: "image/png"});
  const text = w.countries.length + " pays, " + w.decades.length + " décennies, " + w.fresh.length + " genres nouveaux cette semaine sur PHØNO";
  try { if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], text}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "passeport-phono.png"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- réglages & mentions ---------- */
function drawSet(b) {
  const row = (title, sub, control) => { const r = el("div", "srow"); const d = el("div"); d.append(el("b", "", title), el("span", "", sub)); r.append(d, control); b.appendChild(r); };
  const sw = (on, fn) => { const s = btn("sw" + (on ? " on" : ""), null, () => { const v = !s.classList.contains("on"); s.classList.toggle("on", v); fn(v); }); s.setAttribute("aria-pressed", on ? "true" : "false"); s.appendChild(el("i")); return s; };
  row("Craquement du vinyle", "Un léger souffle superposé, jamais mélangé au son.", sw(SET.crackle, v => { SET.crackle = v; saveSet(); setCrackle(v); }));
  row("Revoir les disques déjà proposés", seenCount() + " disques mémorisés · d'habitude, ils ne reviennent jamais.", sw(SET.showSeen, v => { SET.showSeen = v; saveSet(); }));
  const nm = el("input", "nm"); nm.value = SET.name || ""; nm.placeholder = "Ton prénom"; nm.maxLength = 30; nm.addEventListener("change", () => { SET.name = nm.value.trim(); saveSet(); });
  row("Signature", "Affichée sur les bacs que tu partages.", nm);
  const clr = btn("pill ghost", "Effacer", () => { if (clr.dataset.a) { clearSeen(); toast("Mémoire des propositions effacée"); showColl(); } else { clr.dataset.a = "1"; clr.textContent = "Confirmer"; } });
  row("Mémoire des propositions", "Repartir de zéro : tout pourra être reproposé.", clr);
  b.appendChild(sec("", "Écoute"));
  b.appendChild(el("p", "honest", "Les extraits durent 30 secondes : c'est ce qu'autorisent Apple Music et Deezer sans compte. L'écoute intégrale arrivera avec MusicKit (abonnement Apple Music + compte développeur Apple). Apple est la source principale ; Deezer prend le relais si Apple ne répond pas sur ton réseau."));
  const dg = btn("pill", "Tester la connexion", async () => { dg.disabled = true; out.textContent = "Test…"; const r = await probe(); out.textContent = ""; r.forEach(([k, v, ok]) => out.appendChild(el("p", ok ? "ok" : "ko", (ok ? "✓ " : "✗ ") + k + " : " + v))); dg.disabled = false; });
  const out = el("div", "diag"); b.append(dg, out);
  b.appendChild(sec("", "Sources & mentions"));
  const M = [
    ["Écoute", "Extraits Apple Music (iTunes Search API) · secours Deezer. Chaque disque renvoie vers sa page Apple Music."],
    ["Crédits, labels, pressages", "MusicBrainz (données CC0), 1 requête par seconde maximum."],
    ["Histoires des disques", "Wikipédia, texte sous licence CC BY-SA 4.0, avec lien vers l'article."],
    ["Éditions et prix vinyle", "Discogs. « This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC. »"],
    ["Images de la Terre", "NASA Visible Earth : The Blue Marble et Earth's City Lights (domaine public). Contours : Natural Earth via world-atlas."],
    ["Photos des scènes", "Unsplash (licence Unsplash)."],
    ["Sélections", "Sélection PHØNO : albums de référence documentés pour chaque scène, puis accès au catalogue Apple Music / Deezer."],
    ["Vie privée", "Aucun compte, aucun pistage publicitaire. Tout reste sur ton téléphone."]];
  M.forEach(([k, v]) => { const p = el("div", "mrow"); p.append(el("b", "", k), el("span", "", v)); b.appendChild(p); });
  b.appendChild(el("p", "fine", "PHØNO v18 · " + log().length + " écoutes enregistrées sur cet appareil."));
}
export const collKey = al => akey(al);

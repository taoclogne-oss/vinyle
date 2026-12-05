/* =====================================================================
   ÉCRAN COLLECTION : ton espace, sur cet appareil (avec un compte en ligne, une copie suit tes appareils).
   · Profil : photo, pseudo (= signature des bacs partagés), bio, statut ; grade de collectionneur, XP, variété musicale.
   · Bibliothèque : coups de cœur · mis de côté (consultables hors ligne) · mes vinyles (« Je l'ai »).
   · Passeport Tuneaway : pays visités, genres découverts, tampons mérités ; passeport de la semaine (image à partager).
   · Bacs : tes sélections (créer, écouter, partager par lien, recevoir).
   · Réglages : compte (lot 4), compte Discogs (lier, synchroniser), langue, prise en main, finition de la platine, craquement, mémoire des propositions,
     sauvegarde (exporter / importer), mentions.
   ===================================================================== */
import {drawLegal} from "../legal/legal";
import "./coll.css";
import {el, btn, svgBtn, ICON, cover, openSheet, closeSheet, toast, sec, infoNote, emptyState, link} from "../../core/dom";
import {supportUrl} from "../money/money";
import {side, crates, newCrate, saveCrates, crateLink, toggleInCrate, weekStats, log, SET, saveSet, seenCount, clearSeen, onChange, akey,
  owned, hearts, explore, profile, saveProfile, editionOf, exportData, checkBackup, importData, type Crate, type SharedCrate} from "../../core/store";
import {resolveItem, probe} from "../../services/data";
import {SC, decLabel} from "../discovery/curation";
import {COUNTRIES} from "../../data/countries";
import {worldById, familyOf} from "../../data/mondial";
import {albumSheet, typoSleeve} from "../../shared/ui-common";
import {setCrackle} from "../platine/player";
import {TT_THEMES, ttTheme} from "../platine/turntable";
import {openPressage} from "../platine/vinyl-panel";
import {drawHearts} from "../hearts/ui-hearts";
import {myProgress, XP_RULES, GRADES} from "./progress";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import {t as T, tk, tn, lbl, countryName, fmtDate, locale} from "../../i18n/i18n";
import {langPicker} from "../../i18n/lang-picker";
import {isStandalone, openInstall} from "../onboarding/install";
import {startTour} from "../onboarding/tour";
import {accountReady, accountUser, onAccount} from "../account/account";
import {drawAccount} from "../account/ui-account";
import {drawDiscogs, initDiscogs} from "./ui-discogs";

type Tab = "bib" | "pass" | "crates" | "set";
type Shelf = "hearts" | "side" | "vinyls";
const TABS: [Tab, string][] = [["bib", tk("Bibliothèque")], ["pass", tk("Passeport")], ["crates", tk("Bacs")], ["set", tk("Réglages")]];
const resolve = resolveItem as unknown as (it: {a: string; t: string; y?: number | null}, prio?: number) => Promise<Album | null>;
const probeNet = probe as unknown as () => Promise<[string, string, boolean][]>;
const sceneName = (id: string) => { const s = (SC as unknown as Map<string, {nom: string}>).get(id); return s ? s.nom : worldById.get(id)?.nom || id; };
const decName = decLabel as (d: number) => string;
const CNAME: Record<string, string> = Object.fromEntries((COUNTRIES as unknown as {c: string; name: string}[]).map(c => [c.c, c.name]));
export const cname = (c: string) => countryName(c, CNAME[c] || c);

let V: HTMLElement | null = null, openId: string | null = null;
let tab: Tab = (["bib", "pass", "crates", "set"].includes(String(SET.collTab)) ? SET.collTab : "bib") as Tab;
let shelf: Shelf = "hearts";
export function mountColl(view: HTMLElement) {
  V = view; onChange(() => { if (NAV.view() === "coll") showColl(); });
  onAccount(() => { if (NAV.view() === "coll" && tab === "set") showColl(); });     // connexion, envoi de la copie…
  initDiscogs(() => { if (NAV.view() === "coll" && tab === "set") showColl(); });   // compte Discogs lié : retour de Discogs, synchro
}
/** ouvre Collection (t : onglet ; les anciens noms « side » et « hearts » ouvrent la Bibliothèque) */
export function showColl(t?: string) {
  if (!V) return;
  if (t) {
    if (t === "side" || t === "hearts" || t === "vinyls") { tab = "bib"; shelf = t as Shelf; jumpTo = shelf; }
    else if (["bib", "pass", "crates", "set"].includes(t)) tab = t as Tab;
    openId = null; SET.collTab = tab; saveSet();
  }
  const view = V, st0 = view.scrollTop; view.textContent = "";
  const h = el("header", "vhead"), tt = el("div"); tt.append(el("div", "kick", accountUser() ? T("Tuneaway · avec ton compte") : T("Tuneaway · sur cet appareil")), el("h1", "", T("Collection"))); h.appendChild(tt); view.appendChild(h);
  view.appendChild(profileCard());
  const seg = el("div", "seg coll");
  const n: Partial<Record<Tab, number>> = {bib: hearts().length + side().length + owned().length, crates: crates().length};
  TABS.forEach(([id, lb]) => { const b = btn(tab === id ? "on" : "", null, () => { tab = id; openId = null; SET.collTab = id; saveSet(); showColl(); }); b.append(el("span", "", T(lb))); if (n[id]) b.append(el("i", "", String(n[id]))); seg.appendChild(b); });
  view.appendChild(seg);
  const body = el("div", "cbody"); view.appendChild(body);
  if (tab === "bib") drawBib(body); else if (tab === "crates") drawCrates(body); else if (tab === "pass") drawPass(body); else drawSet(body);
  view.scrollTop = st0;
}

/* ---------- profil : photo, pseudo, statut, grade, XP, variété ---------- */
function avatar(cls = "avatar") {
  const p = profile(), a = el("div", cls);
  if (p.photo) { const im = new Image(); im.alt = ""; im.src = p.photo; a.appendChild(im); }
  else a.textContent = (SET.name || "?").trim().slice(0, 1).toUpperCase() || "?";
  return a;
}
function profileCard() {
  const p = profile(), g = myProgress(), c = el("section", "pcard");
  const top = el("div", "ptop"), who = el("div", "pwho");
  who.append(el("b", "", SET.name || T("Ton pseudo")), el("span", "pstatus", p.status || T("Ajoute un statut")));
  top.append(avatar(), who, btn("pill", T("Modifier"), () => editProfile()));
  c.appendChild(top);
  if (p.bio) c.appendChild(el("p", "pbio", p.bio));
  const gr = el("div", "pgrade"); gr.append(el("span", "kick", T("Grade")), el("span", "gbadge g" + g.grade.i, T(g.grade.name)));
  c.appendChild(gr);
  /* tableau de bord : chiffres géants + micro-libellés (rien d'inventé : tout vient de l'activité réelle) */
  const stats = el("div", "pstats");
  ([[g.xp.toLocaleString(locale()), "XP"], [String(g.a.countries), T("Pays")], [String(g.variety), T("Variété /100")]] as const)
    .forEach(([v, l]) => { const s = el("div", "pstat"); s.append(el("b", "", v), el("span", "", l)); stats.appendChild(s); });
  c.appendChild(stats);
  const bar = el("div", "xpbar"), i = el("i"); i.style.width = Math.round(g.grade.pct * 100) + "%"; bar.appendChild(i); c.appendChild(bar);
  /* sous la barre : ce qu'il reste à gagner (à gauche) et le lien d'aide (à droite), sur une seule ligne */
  const next = el("div", "pnext");
  next.append(el("span", "", g.grade.next ? T("Encore {0} XP pour « {1} »", {0: g.grade.need.toLocaleString(locale()), 1: T(g.grade.next)}) : T("Grade maximal atteint")),
    btn("lnk xphow", T("Comment gagner ›"), () => xpSheet()));
  c.appendChild(next);
  return c;
}
function xpSheet() {
  const g = myProgress(), root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Grade de collectionneur")), el("h2", "sh-h", T(g.grade.name) + " · " + g.xp.toLocaleString(locale()) + " XP"));
  root.appendChild(el("p", "fine", T("Calculé à partir de ce que tu fais vraiment dans Tuneaway, sur ton téléphone. Chaque chose ne compte qu'une fois (un même disque réécouté ne rapporte rien de plus).")));
  const t = el("div", "xprules");
  XP_RULES.forEach(([k, pts, label]) => { const r = el("div", "xprule"); r.append(el("span", "", T(label)), el("b", "", "+" + pts), el("i", "", String(g.a[k]))); t.appendChild(r); });
  root.appendChild(t);
  root.appendChild(sec("", T("Les grades")));
  const gl = el("div", "glist"); GRADES.forEach(([n, x], k) => { const r = el("div", "grow" + (k === g.grade.i ? " on" : k < g.grade.i ? " done" : "")); r.append(el("span", "gbadge g" + k, T(n)), el("i", "", x.toLocaleString(locale()) + " XP")); gl.appendChild(r); });
  root.appendChild(gl);
  root.appendChild(el("p", "fine", T("Variété musicale (0 à 100) : nombre de pays, de décennies, de genres et de familles de genres que tu as explorés.")));
  openSheet(root, {tall: true, closeButton: true});
}
/** photo choisie → petite image carrée de 256 px (JPEG), gardée sur le téléphone */
export function squarePhoto(file: Blob, size = 256): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(im.naturalWidth, im.naturalHeight), cv = document.createElement("canvas"); cv.width = cv.height = size;
      const cx = cv.getContext("2d"); if (!cx) { URL.revokeObjectURL(url); rej(new Error("canvas")); return; }
      cx.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); res(cv.toDataURL("image/jpeg", .82));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); };
    im.src = url;
  });
}
function editProfile() {
  const p = profile(), root = el("div", "sh-pad pedit");
  root.append(el("div", "kick", accountUser() ? T("Profil") : T("Profil · sur cet appareil")), el("h2", "sh-h", T("Modifier mon profil")));
  const ph = el("div", "pphoto"), av = el("div"); av.appendChild(avatar("avatar big")); ph.appendChild(av);
  const file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true;
  let photo: string | null | undefined;
  const pick = btn("pill", T("Choisir une photo"), () => file.click()), rm = btn("pill ghost", T("Retirer"), () => { photo = null; av.textContent = ""; const a = el("div", "avatar big"); a.textContent = (SET.name || "?").slice(0, 1).toUpperCase(); av.appendChild(a); });
  file.addEventListener("change", async () => { const f = file.files && file.files[0]; if (!f) return; try { photo = await squarePhoto(f); av.textContent = ""; const a = el("div", "avatar big"), im = new Image(); im.src = photo; a.appendChild(im); av.appendChild(a); } catch (e) { toast(T("Cette image n'a pas pu être lue")); } });
  const acts = el("div", "togs"); acts.append(pick, rm); ph.append(acts, file); root.appendChild(ph);
  const field = (label: string, input: HTMLInputElement | HTMLTextAreaElement) => { const l = el("label", "pfield"); l.append(el("span", "", label), input); root.appendChild(l); return input; };
  const nm = el("input"); nm.value = SET.name || ""; nm.maxLength = 30; nm.placeholder = T("Ton pseudo"); nm.setAttribute("autocomplete", "nickname"); field(T("Pseudo (signe aussi tes bacs partagés)"), nm);
  const stt = el("input"); stt.value = p.status; stt.maxLength = 60; stt.placeholder = T("Ex. En train de digger la City Pop"); field(T("Statut"), stt);
  const bio = el("textarea"); bio.value = p.bio; bio.maxLength = 160; bio.rows = 3; bio.placeholder = T("Quelques mots sur tes goûts"); field("Bio", bio);
  root.appendChild(el("p", "fine", accountUser() ? T("Avec ton compte, une copie de ton profil est gardée en ligne, pour toi seul. Ton pseudo et ta photo ne sont montrés que si tu partages quelque chose (bac, passeport).")
    : T("Tout reste sur ton téléphone. Ton pseudo et ta photo ne quittent l'appareil que si tu partages quelque chose (bac, passeport).")));
  root.appendChild(btn("big cop", T("Enregistrer"), () => {
    const ok = saveProfile({name: nm.value, status: stt.value, bio: bio.value, ...(photo !== undefined ? {photo} : {})});
    if (!ok) { toast(T("Pas assez de place pour la photo sur ce téléphone")); return; }
    closeSheet(); toast(T("Profil enregistré")); showColl();
  }));
  openSheet(root, {tall: true, closeButton: true});
}

/* ---------- bibliothèque : coups de cœur · mis de côté · mes vinyles ----------
   Trois sections l'une sous l'autre (plus de 3e niveau de navigation) ; chacune montre ses premiers éléments,
   « Tout voir » la déplie sur place. */
const BIB_LIMIT: Record<Shelf, number> = {hearts: 4, side: 6, vinyls: 4};
let openShelf: Shelf | null = null;
function drawBib(b: HTMLElement) {
  const H = hearts(), L = side(), O = owned();
  if (!H.length && !L.length && !O.length) {
    b.appendChild(emptyState({icon: ICON.vinyl, title: T("Ta bibliothèque est vide"),
      text: T("Pendant l'écoute, le cœur garde un morceau et le marque-page met un disque de côté. Sur la fiche vinyle (Shop) : « Je l'ai ».")}));
    return;
  }
  const head = (id: Shelf, title: string, n: number) => {
    const h = sec("", title, n || null); h.classList.add("bibsec"); h.dataset.shelf = id;
    if (n > BIB_LIMIT[id]) h.appendChild(btn("lnk", openShelf === id ? T("Réduire") : T("Tout voir"), () => { openShelf = openShelf === id ? null : id; showColl(); }));
    b.appendChild(h);
  };
  const cap = <T,>(id: Shelf, list: T[]) => openShelf === id ? list : list.slice(0, BIB_LIMIT[id]);
  const hint = (txt: string) => b.appendChild(el("p", "empty sm bibhint", txt));
  /* coups de cœur (morceaux) */
  head("hearts", T("Coups de cœur"), H.length);
  if (H.length) { const box = el("div"); drawHearts(box, openShelf === "hearts" ? undefined : BIB_LIMIT.hearts); b.appendChild(box); }
  else hint(T("Pendant l'écoute, touche le cœur à gauche de « Précédent » : le morceau arrive ici."));
  /* mis de côté (disques) */
  head("side", T("Mis de côté"), L.length);
  if (L.length) {
    const g = el("div", "grid3");
    cap("side", L).forEach(it => { const al = it as unknown as Album; const c = btn("acard", null, () => albumSheet(al, {ctx: {kind: "side", ...lbl(tk("Mis de côté"))}})); c.appendChild(cover(al)); const m = el("div", "am"); m.append(el("b", "", al.t), el("span", "", al.a)); c.appendChild(m); g.appendChild(c); });
    b.appendChild(g);
  } else hint(T("Touche le marque-page à droite de « Suivant » sur la platine pour garder un disque ici."));
  /* mes vinyles (éditions) */
  head("vinyls", T("Mes vinyles"), O.length);
  if (O.length) cap("vinyls", O).forEach(it => { const al = it as unknown as Album, ed = editionOf(it); const r = btn("lrow", null, () => NAV.shop(al)); const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + " · " + (ed ? [ed.y, ed.c, ed.label].filter(Boolean).join(" · ") : T("édition non précisée")))); r.append(cover(al), d); b.appendChild(r); });
  else hint(T("Sur la fiche vinyle d'un disque (Shop) : « Je l'ai — cette édition »."));
  b.appendChild(el("div", "bibgap"));
  b.appendChild(infoNote(T("Hors ligne : pochettes et notes oui, l'écoute non."), T("Les pochettes et les notes restent consultables hors ligne. L'écoute, elle, demande du réseau (les extraits ne peuvent pas être stockés).")));
  /* arrivée par un lien direct (ex. « mes coups de cœur ») : on amène la section à l'écran */
  if (jumpTo) { const t = b.querySelector<HTMLElement>(`.bibsec[data-shelf="${jumpTo}"]`); jumpTo = null; if (t && t.scrollIntoView) requestAnimationFrame(() => t.scrollIntoView({block: "start"})); }
}
let jumpTo: Shelf | null = null;

/* ---------- passeport Tuneaway ---------- */
function drawPass(b: HTMLElement) {
  const g = myProgress(), ex = explore();
  const card = el("section", "passport");
  const id = el("div", "pp-id"); const who = el("div"); who.append(el("span", "kick", T("Passeport Tuneaway")), el("b", "", SET.name || T("Collectionneur")), el("span", "gbadge g" + g.grade.i, T(g.grade.name)));
  id.append(avatar("avatar"), who); card.appendChild(id);
  const big = el("div", "pbig four");
  [[g.a.countries, T("pays")], [g.a.genres, T("genres")], [g.a.decades, T("décennies")], [g.a.flights, T("vols")]].forEach(([n, l]) => { const d = el("div"); d.append(el("b", "", String(n)), el("span", "", String(l))); big.appendChild(d); });
  card.appendChild(big);
  card.appendChild(el("p", "pline", T("Variété musicale : {0}/100", {0: g.variety})));
  b.appendChild(card);
  /* tampons mérités (et ceux qui restent à gagner, avec la façon de les obtenir) */
  b.appendChild(sec("", T("Tampons"), g.stamps.filter(s => s.got).length + "/" + g.stamps.length));
  const ts = el("div", "tampons");
  g.stamps.forEach(s => { const t = el("div", "tampon" + (s.got ? " got" : "")); t.append(el("b", "", s.name), el("span", "", s.got ? T("Obtenu") : s.how)); ts.appendChild(t); });
  b.appendChild(ts);
  /* pays et genres explorés */
  const cs = Object.entries(ex.c).sort((x, y) => x[1] - y[1]).map(x => x[0]);
  const heardC = [...new Set(log().map(e => e.c).filter((x): x is string => !!x))].filter(c => !ex.c[c]);
  const allC = cs.concat(heardC);
  b.appendChild(sec("", T("Pays visités"), allC.length));
  const stamps = el("div", "stamps pad"); allC.forEach(c => stamps.appendChild(el("span", "stamp", cname(c)))); if (!allC.length) stamps.appendChild(el("span", "muted", T("Ouvre une scène ou un genre dans l'Atlas pour tamponner ton premier pays.")));
  b.appendChild(stamps);
  const gs = Object.keys(ex.sc).concat(Object.keys(ex.g));
  b.appendChild(sec("", T("Genres découverts"), gs.length));
  const gl = el("div", "gdisc");
  gs.slice(-60).reverse().forEach(id => { const w = worldById.get(id), f = w ? familyOf(w.fam) : null; const c = el("span", "gchip", sceneName(id)); if (f) c.style.setProperty("--f", f[2]); else c.classList.add("sig"); gl.appendChild(c); });
  if (!gs.length) gl.appendChild(el("span", "muted", T("Les fiches de genre que tu ouvres dans l'Atlas s'ajoutent ici.")));
  b.appendChild(gl);
  /* passeport de la semaine (v18) */
  drawWeek(b);
}
function drawWeek(b: HTMLElement) {
  const w = weekStats(), f = (d: Date) => d.toLocaleDateString(locale(), {day: "numeric", month: "short"});
  b.appendChild(sec("", T("Cette semaine")));
  const card = el("section", "passcard");
  card.append(el("div", "kick", T("Semaine du {0} au {1}", {0: f(w.from), 1: f(w.to)})));
  const big = el("div", "pbig");
  ([[w.countries.length, T("pays")], [w.decades.length, T("décennies")], [w.fresh.length, T("genres nouveaux")]] as [number, string][]).forEach(([n, l]) => { const d = el("div"); d.append(el("b", "", String(n)), el("span", "", l)); big.appendChild(d); });
  card.appendChild(big);
  const stamps = el("div", "stamps"); w.countries.forEach(c => stamps.appendChild(el("span", "stamp", cname(c)))); if (!w.countries.length) stamps.appendChild(el("span", "muted", T("Aucun tampon cette semaine.")));
  card.appendChild(stamps);
  if (w.decades.length) card.appendChild(el("p", "pline", T("Époques : {0}", {0: w.decades.map(decName).join(" · ")})));
  if (w.fresh.length) card.appendChild(el("p", "pline", T("Nouveau pour toi : {0}", {0: w.fresh.map(sceneName).join(" · ")})));
  card.appendChild(el("p", "pline", tn(w.n, "{n} disque écouté cette semaine", "{n} disques écoutés cette semaine")));
  b.appendChild(card);
  const sh = btn("big cop", null, () => sharePass(w)); sh.innerHTML = ICON.share + "<span>" + T("Partager mon passeport de la semaine") + "</span>"; b.appendChild(sh);
  b.appendChild(sec("", T("Écoutes de la semaine"), w.items.length));
  w.items.slice(0, 30).forEach(e => { const r = el("div", "lrow"); const d = el("div"); d.append(el("b", "", e.al), el("span", "", e.a + (e.y ? " · " + e.y : "") + (e.c ? " · " + cname(e.c) : ""))); r.append(cover({cover: e.cover, a: e.a, t: e.al}), d); b.appendChild(r); });
  if (!w.items.length) b.appendChild(el("p", "empty sm", T("Écoute un disque pour tamponner ton passeport.")));
  const prev = [1, 2, 3].map(k => weekStats(new Date(Date.now() - k * 7 * 864e5))).filter(x => x.n);
  if (prev.length) { b.appendChild(sec("", T("Semaines précédentes"))); prev.forEach(x => b.appendChild(el("p", "pline", T("{0} → {1} · {2} pays · {3} décennies · {4} genres nouveaux", {0: f(x.from), 1: f(x.to), 2: x.countries.length, 3: x.decades.length, 4: x.fresh.length})))); }
}
type Week = ReturnType<typeof weekStats>;
function passPNG(w: Week): Promise<Blob | null> {
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  c.fillStyle = "#141517"; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * .8, H * .15, 10, W * .8, H * .15, W); g.addColorStop(0, "rgba(201,138,91,.22)"); g.addColorStop(1, "rgba(201,138,91,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#C98A5B"; c.lineWidth = 3; c.strokeRect(48, 48, W - 96, H - 96); c.lineWidth = 1; c.strokeRect(62, 62, W - 124, H - 124);
  const sans = '-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif', mono = 'ui-monospace,"SF Mono",Menlo,monospace';
  c.fillStyle = "#EDE7DD"; c.font = `600 64px ${sans}`; c.fillText("Tuneaway", 110, 190);
  c.fillStyle = "#C98A5B"; c.font = `500 26px ${mono}`; c.fillText("PASSEPORT · SEMAINE DU " + w.from.toLocaleDateString(locale()).toUpperCase(), 110, 240);
  if (SET.name) { c.fillStyle = "#9A958C"; c.font = `500 28px ${sans}`; c.fillText(SET.name + " · " + T(myProgress().grade.name), 110, 285); }
  ([[w.countries.length, T("pays")], [w.decades.length, T("décennies")], [w.fresh.length, T("genres nouveaux")]] as [number, string][]).forEach(([n, l], i) => { const x = 110 + i * 300; c.fillStyle = "#EDE7DD"; c.font = `700 150px ${sans}`; c.fillText(String(n), x, 470); c.fillStyle = "#9A958C"; c.font = `500 32px ${sans}`; c.fillText(l, x, 520); });
  c.font = `600 30px ${mono}`; let x = 110, y = 640;
  w.countries.slice(0, 14).forEach((cc, i) => { const t = cname(cc).toUpperCase(), tw = c.measureText(t).width + 56; if (x + tw > W - 110) { x = 110; y += 96; } c.save(); c.translate(x + tw / 2, y); c.rotate(((i * 37) % 9 - 4) * Math.PI / 180); c.strokeStyle = "#C98A5B"; c.lineWidth = 3; c.beginPath(); if (c.roundRect) c.roundRect(-tw / 2, -34, tw, 68, 34); else c.rect(-tw / 2, -34, tw, 68); c.stroke(); c.fillStyle = "#E0A877"; c.textAlign = "center"; c.fillText(t, 0, 11); c.restore(); x += tw + 22; });
  c.textAlign = "left"; c.fillStyle = "#EDE7DD"; c.font = `500 34px ${sans}`;
  if (w.decades.length) c.fillText(T("Époques : {0}", {0: w.decades.map(decName).join(" · ")}), 110, y + 130);
  if (w.fresh.length) c.fillText(T("Nouveau : {0}", {0: w.fresh.slice(0, 4).map(sceneName).join(" · ")}), 110, y + 186);
  c.fillStyle = "#9A958C"; c.font = `500 26px ${mono}`; c.fillText(T("ATLAS MUSICAL · LIEU × ÉPOQUE × GENRE"), 110, H - 110);
  return new Promise(res => cv.toBlob(res, "image/png"));
}
/** partage un fichier (feuille de partage iPhone) ; sinon le télécharge */
async function shareFile(blob: Blob, name: string, type: string, text: string) {
  const file = new File([blob], name, {type});
  try { if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], text}); return; } } catch (e) { if ((e as DOMException)?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
async function sharePass(w: Week) {
  const blob = await passPNG(w); if (!blob) return;
  await shareFile(blob, "passeport-tuneaway.png", "image/png", T("{0} pays, {1} décennies, {2} genres nouveaux cette semaine sur Tuneaway", {0: w.countries.length, 1: w.decades.length, 2: w.fresh.length}));
}

/* ---------- bacs ---------- */
function drawCrates(b: HTMLElement) {
  const C = crates();
  if (openId) { const c = C.find(x => x.id === openId); if (c) { drawCrate(b, c); return; } openId = null; }
  const f = el("form", "inrow"), inp = el("input"); inp.placeholder = T("Nouveau bac (ex. Jazz dimanche matin)"); inp.maxLength = 40; inp.setAttribute("aria-label", T("Nom du nouveau bac"));
  const ok = btn("pill cop", T("Créer")); ok.type = "submit"; f.append(inp, ok);
  f.addEventListener("submit", e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; newCrate(n); showColl(); }); b.appendChild(f);
  if (!C.length) b.appendChild(emptyState({icon: ICON.crate, title: T("Un bac = une sélection à toi"), text: T("Une humeur, un voyage, une soirée… Tu peux l'envoyer à un ami : il reçoit un lien.")}));
  C.forEach(c => {
    const r = btn("crt", null, () => { openId = c.id; showColl(); }), stk = el("div", "stk");
    c.items.slice(0, 4).forEach((al, i) => { const x = cover(al as unknown as Album); x.style.setProperty("--i", String(i)); stk.appendChild(x); }); if (!c.items.length) stk.appendChild(el("div", "cov empty0"));
    const d = el("div"); d.append(el("b", "", c.name), el("span", "", tn(c.items.length, "{n} disque", "{n} disques") + (c.by ? T(" · de {0}", {0: c.by}) : ""))); r.append(stk, d); b.appendChild(r);
  });
}
function drawCrate(b: HTMLElement, c: Crate) {
  b.appendChild(btn("lnk", T("← Mes bacs"), () => { openId = null; showColl(); }));
  b.append(el("h2", "ch2", c.name), el("p", "sh-sub", tn(c.items.length, "{n} disque", "{n} disques") + (c.by ? T(" · sélection de {0}", {0: c.by}) : "")));
  const acts = el("div", "togs");
  const play = btn("pill cop", T("Écouter le bac"), async () => {
    const list = await Promise.all(c.items.map(x => x.id ? x as unknown as Album : resolve({a: x.a, t: x.t, y: x.year}, -2)));
    const ok = list.filter((x): x is Album => !!x); if (!ok.length) { toast(T("Aucun disque trouvé en écoute")); return; }
    NAV.play(ok[0], {queue: ok.slice(1), ctx: {kind: "crate", ...lbl(tk("Bac · {0}"), {0: c.name})}});
  });
  let armed = false;
  const del = btn("pill ghost", T("Supprimer"), () => { if (!armed) { armed = true; del.textContent = T("Confirmer ?"); return; } const i = crates().indexOf(c); if (i >= 0) crates().splice(i, 1); saveCrates(); openId = null; showColl(); });
  acts.append(play, btn("pill", T("Partager"), () => shareCrate(c)), del); b.appendChild(acts);
  if (!c.items.length) { b.appendChild(el("p", "empty sm", T("Bac vide. Sur un disque : bouton « Ranger » → ce bac."))); return; }
  c.items.forEach(it => {
    const al = it as unknown as Album, r = el("div", "lrow"), d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : "")));
    r.append(cover(al), d, svgBtn("ib", ICON.x, T("Retirer"), e => { e.stopPropagation(); toggleInCrate(c, al); showColl(); }));
    r.addEventListener("click", () => albumSheet(al)); b.appendChild(r);
  });
}
async function shareCrate(c: Crate) {
  const url = crateLink(c), text = T("Mon bac « {0} » sur Tuneaway", {0: c.name});
  try { if (navigator.share) { await navigator.share({title: c.name, text, url}); return; } } catch (e) { if ((e as DOMException)?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast(T("Lien copié")); } catch (e) { prompt(T("Copie ce lien :"), url); }
}
/** bac reçu par lien */
export function importCrate(d: SharedCrate) {
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Bac partagé") + (d.by ? T(" par {0}", {0: d.by}) : "")), el("h2", "sh-h", d.name), el("p", "sh-sub", tn(d.items.length, "{n} disque", "{n} disques")));
  const g = el("div", "grid3"); root.appendChild(g);
  const resolved: (Album | null)[] = new Array(d.items.length).fill(null);
  d.items.forEach((it, k) => {
    const card = btn("acard", null); card.appendChild(typoSleeve({a: it.a, t: it.t, y: it.year} as never, null as never)); const m = el("div", "am"); m.append(el("b", "", it.t), el("span", "", it.a)); card.appendChild(m); g.appendChild(card);
    resolve({a: it.a, t: it.t, y: it.year}, -3).then(al => { if (!al) return; resolved[k] = {...al, y0: it.year || al.year}; if (al.cover) card.replaceChild(cover(al), card.firstChild!); card.onclick = () => albumSheet(resolved[k]!); });
  });
  const keep = btn("big cop", T("Garder ce bac"), () => { newCrate(d.name, d.items as unknown as Album[], d.by); closeSheet(); toast(T("Bac ajouté à ta collection")); NAV.go("coll"); showColl("crates"); });
  const play = btn("big ghost", T("Écouter"), () => { const ok = resolved.filter((x): x is Album => !!x); if (!ok.length) { toast(T("Les disques chargent encore…")); return; } closeSheet(); NAV.play(ok[0], {queue: ok.slice(1), ctx: {kind: "crate", ...lbl(tk("Bac · {0}"), {0: d.name})}}); });
  root.append(keep, play); openSheet(root, {tall: true});
}

/* ---------- réglages ---------- */
function drawSet(b: HTMLElement) {
  const row = (title: string, sub: string, control: HTMLElement) => { const r = el("div", "srow"); const d = el("div"); d.append(el("b", "", title), el("span", "", sub)); r.append(d, control); b.appendChild(r); };
  const sw = (on: boolean, fn: (v: boolean) => void) => { const s = btn("sw" + (on ? " on" : ""), null, () => { const v = !s.classList.contains("on"); s.classList.toggle("on", v); s.setAttribute("aria-pressed", String(v)); fn(v); }); s.setAttribute("aria-pressed", String(on)); s.appendChild(el("i")); return s; };
  drawAccount(b);                                     // compte en ligne (seulement s'il est configuré)
  drawDiscogs(b, () => { if (NAV.view() === "coll" && tab === "set") showColl(); });   // compte Discogs (seulement si le relais existe)
  b.appendChild(sec("", T("Langue")));
  b.appendChild(langPicker());
  /* prise en main : installer l'app, relancer la visite guidée */
  b.appendChild(sec("", T("Prise en main")));
  if (isStandalone()) { const ok = el("i", "srow-ok"); ok.innerHTML = ICON.check; ok.setAttribute("role", "img"); ok.setAttribute("aria-label", T("Installée")); row(T("Installer l'app sur l'écran d'accueil"), T("C'est fait : Tuneaway s'ouvre depuis ton écran d'accueil."), ok); }
  else row(T("Installer l'app sur l'écran d'accueil"), T("Plein écran, comme une vraie application."), btn("pill", T("Voir le tuto"), () => openInstall()));
  row(T("Relancer la visite guidée"), T("Les écrans de Tuneaway en une minute, sur la vraie interface."), btn("pill ghost", T("Lancer"), () => startTour()));
  b.appendChild(sec("", T("Platine")));
  const th = el("div", "ttthemes"), cur = ttTheme(SET.ttTheme);
  TT_THEMES.forEach(([id, name]) => { const t = btn("ttth" + (id === cur ? " on" : ""), null, () => { SET.ttTheme = id; saveSet(); document.querySelectorAll<HTMLElement>(".rega").forEach(r => { r.dataset.theme = id; }); showColl(); toast(T("Finition « {0} »", {0: T(name)})); }); t.setAttribute("aria-pressed", String(id === cur)); t.append(el("i", "tt-" + id), el("span", "", T(name))); th.appendChild(t); });
  b.appendChild(th);
  row(T("Pressage du vinyle"), T("Noir, couleur, cristal, marbré ou splatter : à voir en direct sur la platine."), btn("pill", T("Régler"), () => { NAV.go("deck"); openPressage(); }));
  row(T("Craquement du vinyle"), T("Un léger souffle superposé, jamais mélangé au son."), sw(!!SET.crackle, v => { SET.crackle = v; saveSet(); (setCrackle as (v: boolean) => void)(v); }));
  b.appendChild(sec("", T("Découverte")));
  row(T("Revoir les disques déjà proposés"), T("{0} disques mémorisés · d'habitude, ils ne reviennent jamais.", {0: seenCount()}), sw(!!SET.showSeen, v => { SET.showSeen = v; saveSet(); }));
  const clr = btn("pill ghost", T("Effacer"), () => { if (clr.dataset.a) { clearSeen(); toast(T("Mémoire des propositions effacée")); showColl(); } else { clr.dataset.a = "1"; clr.textContent = T("Confirmer"); } });
  row(T("Mémoire des propositions"), T("Repartir de zéro : tout pourra être reproposé."), clr);
  /* sauvegarde */
  b.appendChild(sec("", T("Sauvegarde")));
  if (accountUser()) b.appendChild(infoNote(T("Ton compte garde aussi une copie à jour de tes données."), T("Avec ton compte, une copie de tes données (collection, bacs, coups de cœur, passeport, profil…) est gardée en ligne et te suit sur tes appareils. Le fichier exporté reste une sécurité de plus, rien qu'à toi.")));
  else b.appendChild(infoNote(T("Tes données restent sur ce téléphone : pense à les exporter."), T("Tes données (collection, bacs, coups de cœur, passeport, profil…) vivent sur ce téléphone. Exporte-les de temps en temps : le fichier permet de tout retrouver sur un autre appareil ou après une réinstallation.")));
  row(T("Exporter mes données"), T("Un fichier « .json » à garder (Fichiers, iCloud, mail…)."), btn("pill", T("Exporter"), () => doExport()));
  const file = el("input"); file.type = "file"; file.accept = "application/json,.json"; file.hidden = true;
  file.addEventListener("change", async () => { const f = file.files && file.files[0]; file.value = ""; if (f) askImport(await f.text()); });
  row(T("Importer une sauvegarde"), T("Remplace les données de ce téléphone par celles du fichier."), btn("pill ghost", T("Importer"), () => file.click()));
  b.appendChild(file);
  /* écoute & mentions (v18) */
  b.appendChild(sec("", T("Écoute")));
  b.appendChild(infoNote(T("Extraits de 30 s (Apple Music, Deezer en secours)."), T("Les extraits durent 30 secondes : c'est ce qu'autorisent Apple Music et Deezer sans compte. L'écoute intégrale arrivera avec MusicKit (abonnement Apple Music + compte développeur Apple). Apple est la source principale ; Deezer prend le relais si Apple ne répond pas sur ton réseau.")));
  const out = el("div", "diag");
  const dg = btn("pill", T("Tester la connexion"), async () => { dg.disabled = true; out.textContent = T("Test…"); const r = await probeNet(); out.textContent = ""; r.forEach(([k, v, ok]) => out.appendChild(el("p", ok ? "ok" : "ko", (ok ? "✓ " : "✗ ") + k + " : " + v))); dg.disabled = false; });
  b.append(dg, out);
  b.appendChild(sec("", T("Sources & mentions")));
  const M: [string, string][] = [
    [tk("Écoute"), tk("Extraits Apple Music (iTunes Search API) · secours Deezer. Chaque disque renvoie vers sa page Apple Music.")],
    [tk("Crédits, labels, pressages"), tk("MusicBrainz (données CC0), 1 requête par seconde maximum.")],
    [tk("Histoires des disques et des genres"), tk("Wikipédia, texte sous licence CC BY-SA 4.0, avec lien vers l'article.")],
    [tk("Genres et artistes de l'Atlas mondial"), tk("Wikidata (CC0), artistes vérifiés sur Deezer.")],
    [tk("Éditions et prix vinyle"), tk("Discogs. « This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC. »")],
    [tk("Lecture des codes-barres"), tk("ZXing (licence Apache 2.0), sur ton téléphone.")],
    [tk("Images de la Terre"), tk("NASA Visible Earth : The Blue Marble et Earth's City Lights (domaine public). Contours : Natural Earth via world-atlas.")],
    [tk("Photos des scènes"), tk("Unsplash (licence Unsplash).")],
    [tk("Sélections"), tk("Sélection Tuneaway : albums de référence documentés pour chaque scène, puis accès au catalogue Apple Music / Deezer.")],
    accountReady() ? [tk("Vie privée"), tk("Sans compte, tout reste sur ton téléphone. Avec un compte, ton e-mail, tes réglages et une copie de tes données sont gardés en ligne chez Supabase, pour toi seul. Aucun pistage publicitaire.")]
      : [tk("Vie privée"), tk("Aucun compte, aucun pistage publicitaire. Tout reste sur ton téléphone.")]];
  M.forEach(([k, v]) => { const p = el("div", "mrow"); p.append(el("b", "", T(k)), el("span", "", T(v))); b.appendChild(p); });
  /* dons : seulement quand la page de dons existe (money/config.ts) */
  const don = supportUrl();
  if (don) { b.appendChild(sec("", T("Soutenir Tuneaway"))); row(T("Faire un don"), T("Tuneaway est gratuit et sans pub. Un don aide à le garder ainsi ; il ne débloque rien de plus."), link("pill", T("Donner") + " ↗", don)); }
  b.appendChild(sec("", T("Légal")));
  drawLegal(row);
  b.appendChild(el("p", "fine", T("Tuneaway · {0} écoutes enregistrées sur cet appareil.", {0: log().length})));
}
async function doExport() {
  const data = exportData(), n = Object.keys(data.data).length;
  const blob = new Blob([JSON.stringify(data)], {type: "application/json"});
  await shareFile(blob, "tuneaway-sauvegarde-" + data.at.slice(0, 10) + ".json", "application/json", T("Sauvegarde Tuneaway"));
  toast(T("Sauvegarde prête · {0} éléments", {0: n}));
}
function askImport(text: string) {
  let x: unknown; try { x = JSON.parse(text); } catch (e) { toast(T("Ce fichier n'est pas lisible")); return; }
  const c = checkBackup(x); if (!c.ok) { toast(c.why); return; }
  const at = String((x as {at?: string}).at || "").slice(0, 10);
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Importer une sauvegarde")), el("h2", "sh-h", T("Remplacer tes données ?")),
    el("p", "sh-sub", (at ? T("Sauvegarde du {0}", {0: fmtDate(at)}) : T("Sauvegarde")) + " · " + T("{0} éléments. Les données actuelles de ce téléphone seront remplacées (pense à exporter d'abord si besoin).", {0: c.keys.length})));
  root.append(btn("big cop", T("Remplacer et recharger"), () => { try { importData(x); toast(T("Sauvegarde importée")); setTimeout(() => location.reload(), 600); } catch (e) { toast((e as Error).message); } }), btn("big ghost", T("Annuler"), () => closeSheet()));
  openSheet(root, {closeButton: true});
}
export const collKey = (al: Album) => akey(al);

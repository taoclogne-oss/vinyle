/* =====================================================================
   LANGUES : français (langue source) · English · Español · Deutsch · Italiano · 日本語.
   · t("texte français", {variables}) → le texte dans la langue choisie (le français sert de clé : le code reste lisible).
   · tk("…") marque un texte rangé dans une constante : il sera traduit au moment de l'affichage avec t(valeur).
   · Choix gardé sur le téléphone : clé « ph17:lang ». Au premier lancement : la langue du téléphone si elle est prise en charge.
   · Changer de langue redessine les écrans tout de suite, sans recharger la page (abonnements onLang).
   · Les dictionnaires ne sont chargés que si la langue n'est pas le français (rien de plus à télécharger sinon).
   ===================================================================== */
export type Lang = "fr" | "en" | "es" | "de" | "it" | "ja";
export const LANGS: [Lang, string][] = [["fr", "Français"], ["en", "English"], ["es", "Español"], ["de", "Deutsch"], ["it", "Italiano"], ["ja", "日本語"]];
export const LOCALE: Record<Lang, string> = {fr: "fr-FR", en: "en-GB", es: "es-ES", de: "de-DE", it: "it-IT", ja: "ja-JP"};
/** ordre des traductions dans les dictionnaires : [en, es, de, it, ja] */
export const ORDER: Exclude<Lang, "fr">[] = ["en", "es", "de", "it", "ja"];
export type Entry = [string, string, string, string, string];
export type Dict = Record<string, Entry>;

const KEY = "ph17:lang";
let lang: Lang = "fr", idx = -1, dict: Dict | null = null, content: Record<string, string> | null = null;

export const isLang = (x: unknown): x is Lang => LANGS.some(l => l[0] === x);
/** langue du téléphone si Tuneaway la parle, sinon le français */
export function detectLang(list?: readonly string[]): Lang {
  const nav = list || (typeof navigator !== "undefined" ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : []);
  for (const n of nav) { const b = String(n || "").slice(0, 2).toLowerCase(); if (isLang(b)) return b; }
  return "fr";
}
/** la langue choisie (null = jamais choisie) */
export function savedLang(): Lang | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return isLang(v) ? v : null; } catch (e) { return null; }
}
export const getLang = () => lang;
export const locale = () => LOCALE[lang];

/** traduit un texte (le français est la clé) ; {nom} est remplacé par vars.nom */
export function t(fr: string, vars?: Record<string, string | number | null | undefined>): string {
  let s = fr;
  if (idx >= 0 && dict) { const e = dict[fr]; if (e && e[idx]) s = e[idx]; }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars && vars[k] != null ? String(vars[k]) : m));
  return s;
}
/** typographie française à l'écran : pas de retour à la ligne juste après « ni juste avant » : ; ? ! (espace insécable) */
export const nb = (s: string) => s.replace(/« /g, "«\u00a0").replace(/ ([»:;?!])/g, "\u00a0$1");
/** marque un texte de constante (traduit plus tard avec t) ; ne change rien */
export const tk = <T extends string>(fr: T) => fr;
/** pluriel simple : une forme pour 1 (ou 0), une forme pour plusieurs */
export const tn = (n: number, one: string, many: string, vars: Record<string, string | number> = {}) => t(Math.abs(n) > 1 ? many : one, {n: fmtNum(n), ...vars});
/** étiquette rangée dans les données (ex. « Bac City pop » du disque en cours) : le texte du moment,
    plus la clé française (lk) et ses variables (lv) pour la retraduire si la langue change ensuite */
export const lbl = (k: string, v?: Record<string, string | number>) => ({label: t(k, v), lk: k, ...(v ? {lv: v} : {})});

/** contenus (fiches de genres, scènes) : traduction par identifiant, sinon le texte français d'origine */
export function tc(id: string, fr: string): string { return (idx >= 0 && content && content[id]) || fr; }

export const fmtNum = (n: number) => { try { return n.toLocaleString(LOCALE[lang]); } catch (e) { return String(n); } };
/** prix en euros : « 12,50 € » en français (format d'origine), sinon le format du pays (« €12.50 ») */
export const fmtEur = (n: number) => { if (lang === "fr") return n.toFixed(2).replace(".", ",") + " €"; try { return n.toLocaleString(LOCALE[lang], {style: "currency", currency: "EUR"}); } catch (e) { return n.toFixed(2) + " €"; } };
export const fmtDate = (d: Date | string | number, o?: Intl.DateTimeFormatOptions) => { try { return new Date(d).toLocaleDateString(LOCALE[lang], o); } catch (e) { return String(d); } };
/** nom d'un pays dans la langue choisie, fourni par le téléphone (code ISO ; « UK » = Royaume-Uni), sinon le nom français */
let regions: Intl.DisplayNames | null = null, regionsFor: Lang | null = null;
/** « (anglais) » quand un texte (Wikipédia) n'est pas dans la langue choisie ; rien sinon */
export function langNote(code: string): string {
  if (!code || code === lang) return "";
  let n = code;
  try { n = new Intl.DisplayNames([LOCALE[lang]], {type: "language"}).of(code) || code; } catch (e) { /* code brut */ }
  return lang === "ja" ? "（" + n + "）" : " (" + n + ")";
}
export function countryName(code: string, fr: string): string {
  if (lang === "fr" || !code) return fr;
  try {
    if (!regions || regionsFor !== lang) { regions = new Intl.DisplayNames([LOCALE[lang]], {type: "region"}); regionsFor = lang; }
    const n = regions.of(code === "UK" ? "GB" : code);
    return n && n !== code ? n : fr;
  } catch (e) { return fr; }
}

const subs = new Set<(l: Lang) => void>();
/** prévenu après chaque changement de langue (pour redessiner un écran) */
export const onLang = (fn: (l: Lang) => void) => { subs.add(fn); return () => subs.delete(fn); };

/** charge les dictionnaires d'une langue (une seule fois) */
async function loadDicts(l: Lang) {
  if (l === "fr") return;
  if (!dict) dict = (await import("./ui")).UI;
  try { content = (await loadContent(l)) || null; } catch (e) { content = null; }
}
let contentFor: Lang | null = null;
async function loadContent(l: Exclude<Lang, "fr">): Promise<Record<string, string> | null> {
  if (contentFor === l && content) return content;
  contentFor = l;
  const m = await import("./content/index");
  return m.loadContent(l);
}

/** change la langue : dictionnaires, <html lang>, mémoire (ph17:lang), puis les écrans se redessinent */
export async function setLang(l: Lang, opts: {save?: boolean; quiet?: boolean} = {}) {
  if (!isLang(l)) l = "fr";
  try { await loadDicts(l); } catch (e) { /* hors ligne et jamais chargé : on garde le français */ if (l !== "fr") return false; }
  lang = l; idx = ORDER.indexOf(l as Exclude<Lang, "fr">);
  if (typeof document !== "undefined") document.documentElement.lang = l;
  if (opts.save !== false) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* */ } }
  if (!opts.quiet) subs.forEach(fn => { try { fn(l); } catch (e) { /* un écran en erreur ne bloque pas les autres */ } });
  return true;
}
/** au démarrage : langue gardée, sinon celle du téléphone (sans l'enregistrer : le choix reste à faire à l'accueil) */
export async function initLang() {
  const s = savedLang();
  await setLang(s || detectLang(), {save: false, quiet: true});
}
/** pour les tests : remettre à zéro */
export function _resetLang() { lang = "fr"; idx = -1; }

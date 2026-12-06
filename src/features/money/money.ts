/* Dons + affiliation : fonctions pures (testées dans tests/money.test.ts) et la ligne « Soutenir » des Réglages. */
import {APPLE_AFFILIATE, SUPPORT_URL, AWIN_AFFID, AWIN_MERCHANTS, AMAZON_TAG} from "./config";

const APPLE = /^https:\/\/(music|itunes)\.apple\.com\//;
const TOKEN = /^[A-Za-z0-9_-]{1,40}$/;

/** affiliation active ? (jeton présent et bien formé) */
export const affiliateOn = (token = APPLE_AFFILIATE) => TOKEN.test(token);
/** page de dons utilisable ? (https seulement) */
export const supportUrl = (u = SUPPORT_URL): string | null => (/^https:\/\/[^\s"<>]+$/.test(u) ? u : null);

/** ajoute le jeton d'affiliation à un lien Apple Music (et rien d'autre) ; sans jeton : le lien tel quel */
export function appleAff(url: string, token = APPLE_AFFILIATE): string {
  if (!affiliateOn(token) || !APPLE.test(url)) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("at", token); u.searchParams.set("ct", "tuneaway");
    return u.toString();
  } catch (e) { return url; }
}

/* ---------- enseignes (point 6) ---------- */
const DIGITS = /^\d{1,12}$/, AMZ = /^[A-Za-z0-9-]{3,40}-2\d$/, HTTPS = /^https:\/\//;
export interface ShopAffConf { affid: string; merchants: Record<string, string>; amazon: string }
const CONF: ShopAffConf = {affid: AWIN_AFFID, merchants: AWIN_MERCHANTS, amazon: AMAZON_TAG};

/** Amazon dans la liste des enseignes ? (seulement avec un identifiant Partenaires valable) */
export const amazonTag = (c: ShopAffConf = CONF): string | null => (AMZ.test(c.amazon) ? c.amazon : null);
/** lien de recherche Amazon (vinyles), avec l'identifiant Partenaires */
export const amazonUrl = (term: string, tag: string) => "https://www.amazon.fr/s?k=" + encodeURIComponent(term + " vinyle") + "&tag=" + encodeURIComponent(tag);
/** une affiliation est-elle allumée (Apple ou enseignes) ? — pour l'annoncer dans les conditions */
export const anyAffiliate = (c: ShopAffConf = CONF) => affiliateOn() || !!amazonTag(c) || (DIGITS.test(c.affid) && Object.values(c.merchants).some(m => DIGITS.test(m)));

/** lien d'une enseigne → lien affilié si son programme est configuré ; sinon le lien tel quel */
export function shopAff(name: string, url: string, c: ShopAffConf = CONF): string {
  const mid = c.merchants[name];
  if (mid && DIGITS.test(mid) && DIGITS.test(c.affid) && HTTPS.test(url))
    return "https://www.awin1.com/cread.php?awinmid=" + mid + "&awinaffid=" + c.affid + "&ued=" + encodeURIComponent(url);
  return url;
}

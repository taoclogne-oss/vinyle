/* Dons + affiliation : fonctions pures (testées dans tests/money.test.ts) et la ligne « Soutenir » des Réglages. */
import {APPLE_AFFILIATE, SUPPORT_URL} from "./config";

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

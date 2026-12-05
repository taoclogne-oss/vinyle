/* Dictionnaire de l'interface : texte français → [English, Español, Deutsch, Italiano, 日本語].
   Chargé seulement quand la langue n'est pas le français (fichier à part, téléchargé à la demande).
   Un fichier par grand écran dans dict/. Complétude vérifiée par tests/i18n.test.ts. */
import type {Dict} from "./i18n";
import {GENERAL} from "./dict/general";
import {PLATINE} from "./dict/platine";
import {COMMUNITY} from "./dict/community";
import {COLLECTION} from "./dict/collection";
import {SHOP} from "./dict/shop"; import {ONBOARDING} from "./dict/onboarding";
import {ACCOUNT} from "./dict/account";
import {PUBLIC} from "./dict/public";
import {LEGAL} from "./dict/legal";
import {DISCOGS} from "./dict/discogs";
export const PARTS: Record<string, Dict> = {GENERAL, PLATINE, COMMUNITY, COLLECTION, SHOP, ONBOARDING, ACCOUNT, PUBLIC, DISCOGS, LEGAL};
export const UI: Dict = Object.assign({}, GENERAL, PLATINE, COMMUNITY, COLLECTION, SHOP, ONBOARDING, ACCOUNT, PUBLIC, DISCOGS, LEGAL);

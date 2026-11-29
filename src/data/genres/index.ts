/* Toutes les fiches genre. Ajouter un genre = ajouter une fiche ici (et sa scène si elle va sur l'Atlas). */
import type {GenreSheet} from "./types";
import g_jazz from "./jazz";
import g_citypop from "./citypop";
import g_soul from "./soul";
import g_hiphop from "./hiphop";
import g_rock from "./rock";
import g_electro from "./electro";
import g_blues from "./blues";
import g_funk from "./funk";
import g_reggae from "./reggae";
import g_chanson from "./chanson";
import g_shibuya from "./shibuya";
import g_jjazz from "./jjazz";
import g_bossa from "./bossa";
import g_tropicalia from "./tropicalia";
import g_afrobeat from "./afrobeat";
import g_frenchtouch from "./frenchtouch";
import g_krautrock from "./krautrock";
import g_kpop from "./kpop";
import g_cumbia from "./cumbia";
import g_nordic from "./nordic";
import g_mali from "./mali";
import g_italia from "./italia";
import g_outback from "./outback";
import g_argentina from "./argentina";
import g_ethiopiques from "./ethiopiques";
import g_bollywood from "./bollywood";
import g_anatolia from "./anatolia";
import g_flamenco from "./flamenco";
import g_iceland from "./iceland";
import g_ukgarage from "./ukgarage";
import g_usjazz from "./usjazz";

/** toutes les fiches, dans l'ordre du catalogue */
export const GENRE_SHEETS: GenreSheet[] = [g_jazz, g_citypop, g_soul, g_hiphop, g_rock, g_electro, g_blues, g_funk, g_reggae, g_chanson, g_shibuya, g_jjazz, g_bossa, g_tropicalia, g_afrobeat, g_frenchtouch, g_krautrock, g_kpop, g_cumbia, g_nordic, g_mali, g_italia, g_outback, g_argentina, g_ethiopiques, g_bollywood, g_anatolia, g_flamenco, g_iceland, g_ukgarage, g_usjazz];
/** ordre des scènes sur l'Atlas */
export const SCENE_ORDER = ["citypop","shibuya","afrobeat","bossa","ethiopiques","reggae","krautrock","frenchtouch","usjazz","anatolia"];
export const genreById = new Map(GENRE_SHEETS.map(g => [g.id, g]));
export type {GenreSheet} from "./types";

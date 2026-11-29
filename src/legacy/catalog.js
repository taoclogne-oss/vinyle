/* =====================================================================
   CATALOGUE DU BAC : disques réels (le « pool » iTunes du rayon) + disques IMAGINAIRES
   générés à la volée, cohérents avec le genre et la décennie du rayon.
   Les disques imaginaires sont signalés comme tels (pas d'extrait audio, notice générée).
   albumAt(rowIndex, n) est déterministe : le même n redonne toujours le même disque.
   ===================================================================== */
import {RAYONS} from "./config.js";
import {rng, hashStr} from "./util.js";

const P = (...a) => a;    // paire de couleurs
const FAM = {
  jazz:   {pal: [P("#14213d", "#e9c46a"), P("#1d3557", "#a8c7e7"), P("#5f0f40", "#f0b67f"), P("#264653", "#e9c46a")], pat: [1, 2, 4],
    t1: ["Blue", "Midnight", "Smoke", "Late", "Autumn", "Velvet", "Round", "Slow", "Cool", "Ivory", "Quiet", "Amber"], t2: ["Hour", "Session", "Variations", "Sketches", "Room", "Suite", "Standards", "Waltz", "Corner", "Notes"],
    a1: ["Miles", "Lena", "Oscar", "Dexter", "Clara", "Ray", "Nina", "Chet", "Sonny", "Ruth"], a2: ["Harlan", "Whitaker", "Duval", "Pryor", "Marsh", "Calloway", "Beaumont", "Quartet", "Trio", "Sextet"],
    mood: ["des improvisations feutrées", "un jeu de section rythmique tout en retenue", "des thèmes lents et des solos aériens"]},
  soul:   {pal: [P("#7b2d26", "#f0d9b5"), P("#9a031e", "#fb8b24"), P("#3d2c8d", "#f5a3c7"), P("#0f4c5c", "#e36414")], pat: [0, 3, 2],
    t1: ["Sweet", "Golden", "Sunday", "Heart", "Higher", "Warm", "Feel", "Slow", "Midnight", "Honey"], t2: ["Groove", "Soul", "Morning", "Fire", "Love Songs", "Revue", "Sessions", "Train", "Light"],
    a1: ["Otis", "Marvin", "Aretha", "Curtis", "Bobby", "Gladys", "Wilson", "Lou", "Betty", "Tyrone"], a2: ["Hayes", "Dupree", "Banks", "Holloway", "Sinclair", "Wells", "Bishop", "& The Revue", "Express"],
    mood: ["des cuivres chauds et une voix à fleur de peau", "un groove nonchalant porté par la basse", "des refrains faits pour être chantés en chœur"]},
  rock:   {pal: [P("#1c1c1c", "#f59e0b"), P("#9a031e", "#f4f4f5"), P("#264653", "#e76f51"), P("#2b2d42", "#ef8354")], pat: [3, 5, 4],
    t1: ["Electric", "Broken", "Thunder", "Neon", "Rust", "Black", "Wild", "Burning", "Static", "Iron"], t2: ["Highway", "Riot", "Wires", "Echoes", "Machine", "Skyline", "Sessions", "Fever", "Nights"],
    a1: ["Johnny", "Rita", "Vic", "Sam", "Dee", "Jack", "Patti", "Ronnie", "Lux", "Axel"], a2: ["Riot", "Voltage", "& The Fuses", "Hex", "Parade", "Kane", "Stone", "Motel"],
    mood: ["des guitares saturées et une section rythmique qui pousse", "des refrains frontaux enregistrés quasi en direct", "un son brut, sans fard, qui sent la salle de répétition"]},
  folk:   {pal: [P("#3b6e3b", "#d4e79e"), P("#b8860b", "#f6e27a"), P("#7b2d26", "#f0d9b5"), P("#264653", "#e9c46a")], pat: [5, 0, 2],
    t1: ["Quiet", "Old", "Wooden", "Harvest", "Dusty", "Long", "Paper", "Lantern", "Valley", "Winter"], t2: ["Roads", "Letters", "Songs", "Fields", "Hymns", "Almanac", "Porch", "Ballads"],
    a1: ["Joan", "Emmy", "Townes", "Lucille", "Pete", "Edith", "Hank", "Marie", "Léo", "Camille"], a2: ["Whitmore", "Bellamy", "Laurent", "Hollis", "Moreau", "Brassard", "& The Pines"],
    mood: ["une guitare acoustique et des textes à hauteur d'homme", "des ballades dépouillées, voix en avant", "des mélodies simples qui prennent leur temps"]},
  electro:{pal: [P("#0b132b", "#5bc0be"), P("#2d1b69", "#f72585"), P("#10002b", "#ff9e00"), P("#003049", "#fcbf49")], pat: [2, 4, 1],
    t1: ["Digital", "Pulse", "Chrome", "Signal", "Laser", "Night", "Phase", "Zero", "Vector", "Glass"], t2: ["Transmission", "Frequencies", "Circuit", "Drift", "Loops", "Grid", "Dreams", "Mode"],
    a1: ["Kai", "Nova", "Ulrich", "Sasha", "Ivo", "Mira", "Jun", "Dario", "Lior", "Yuki"], a2: ["Modular", "Array", "Voss", "Delta", "Kern", "Null", "Sequence", "Unit"],
    mood: ["des synthés analogiques et des boîtes à rythmes", "des textures qui se superposent lentement", "un tempo régulier fait pour la nuit"]},
  hiphop: {pal: [P("#1b1b1b", "#ffd60a"), P("#3a0ca3", "#f72585"), P("#14213d", "#fca311"), P("#2b2d42", "#ef233c")], pat: [4, 3, 1],
    t1: ["Block", "Street", "Gold", "Crown", "Concrete", "Real", "Uptown", "Heavy", "Raw", "Corner"], t2: ["Tapes", "Politics", "Stories", "Chronicles", "Cypher", "Dreams", "Reports"],
    a1: ["Big", "Lil", "MC", "DJ", "Young", "Kool", "Slick", "Doc", "Nas", "Rah"], a2: ["Marcus", "Dime", "Vandal", "Cipher", "Roc", "Legend", "Wave"],
    mood: ["des samples de soul découpés au millimètre", "des rimes serrées sur des boucles de batterie", "une écriture de rue, entre chronique et bravade"]},
  pop:    {pal: [P("#c8553d", "#f2b36b"), P("#6a4c93", "#f28fad"), P("#2f6f73", "#9fd6c4"), P("#0f4c5c", "#e36414")], pat: [0, 2, 3],
    t1: ["Sunset", "Pink", "Summer", "Crystal", "Moon", "City", "Candy", "Paper", "Silk", "Daydream"], t2: ["Lights", "Romance", "Boulevard", "Heartbeat", "Memory", "Magic", "Tokyo", "Radio"],
    a1: ["Mika", "Aiko", "Yumi", "Kenji", "Léa", "Tatsuro", "Mariko", "Sora", "Nadia", "Rui"], a2: ["Sato", "Miyake", "Aoki", "Laurent", "Kimura", "Hayashi", "& Co."],
    mood: ["des mélodies lumineuses et des arrangements soignés", "un son poli, entre vernis pop et nostalgie", "des refrains qui restent en tête"]},
  reggae: {pal: [P("#1b4332", "#ffd60a"), P("#9a031e", "#52b788"), P("#14213d", "#fca311")], pat: [1, 0, 2],
    t1: ["Natural", "Island", "Rebel", "Roots", "Jah", "Sunsplash", "Iron", "Midnight"], t2: ["Vibration", "Rockers", "Dub", "Sessions", "Revolution", "Yard"],
    a1: ["Prince", "Linton", "Delroy", "Sister", "Junior", "Augustus", "Dennis", "Winston"], a2: ["Marley", "Brown", "Wailer", "Mighty", "& The Roots", "Lion", "Clarke"],
    mood: ["des lignes de basse profondes et un tempo en suspension", "un skank de guitare discret et des chœurs", "des messages de paix portés par le rythme"]}
};
const MAP = [[/jazz|blues|bossa/, "jazz"], [/soul|funk|disco|r&b/, "soul"], [/rock|punk|metal/, "rock"], [/folk|country|chanson/, "folk"],
  [/techno|lectro|ambient|house|wave/, "electro"], [/hip/, "hiphop"], [/reggae/, "reggae"]];
const famKey = label => { const g = label.toLowerCase(); for (const [re, k] of MAP) if (re.test(g)) return k; return "pop"; };
const famOf = label => FAM[famKey(label)];
const pick = (r, a) => a[Math.floor(r() * a.length)];

export function fakeAlbum(rowI, n) {
  const row = RAYONS[rowI], f = famOf(row.label), r = rng(hashStr(row.label + "|" + n));
  const [c1, c2] = pick(r, f.pal), title = pick(r, f.t1) + " " + pick(r, f.t2);
  const a = pick(r, f.a1) + " " + pick(r, f.a2), year = row.decade + Math.floor(r() * 10);
  const cities = ["Londres", "New York", "Paris", "Kingston", "Detroit", "Tokyo", "Chicago", "Berlin", "Memphis", "Lisbonne"];
  const ordinal = ["premier", "deuxième", "troisième", "quatrième", "cinquième"][Math.floor(r() * 5)];
  const kind = row.label.split(" · ")[0].toLowerCase();
  const note = `Disque imaginaire : « ${title} » est le ${ordinal} album inventé de ${a}, « enregistré » à ${pick(r, cities)} en ${year}. Il imagine ${pick(r, f.mood)}, dans l'esprit ${/^[aeiouyéh]/i.test(kind) ? "de l'" : "du "}${kind} ${row.decade ? "des années " + String(row.decade).slice(2) : ""}.`;
  return {id: `f${rowI}-${n}`, t: title, a, c1, c2, p: pick(r, f.pat), cover: null, preview: null, url: null, year, genre: row.label.split(" · ")[0], fake: true, fam: famKey(row.label), seed: hashStr(row.label + "|" + n), row: rowI, note};
}

/* Séquence du bac : 2 disques réels du pool pour 1 imaginaire (ou uniquement des imaginaires si le pool est vide) */
export function albumAt(rowI, n, pool) {
  const P_ = pool && pool.length ? pool : null;
  if (!P_ || ((n % 3) + 3) % 3 === 2) return fakeAlbum(rowI, n);
  const q = Math.floor(n / 3) * 2 + (((n % 3) + 3) % 3);
  return P_[((q % P_.length) + P_.length) % P_.length];
}
/* n de départ pour que le disque d'indice s du pool tombe en premier */
export const startFor = s => Math.floor(s / 2) * 3 + (s % 2);

"use strict";
/* =====================================================================
   RÉGLAGES + RAYONS
   Le mur est organisé par décennie (une travée par décennie, 6 rayons
   chacune). Chaque rayon = un genre + une décennie + des artistes qui
   servent de termes de recherche iTunes. Pour changer le contenu d'un
   rayon, il suffit de modifier cette liste.
   ===================================================================== */
export const CONFIG = {
  source: new URLSearchParams(location.search).has("mock") ? "mock" : "itunes", // ajoute ?mock à l'adresse pour forcer le mode démo
  perRow: 12,          // disques par rayon (12 alvéoles)
  albumsPerArtist: 4, artistsPerRow: 3,  // albums retenus par artiste
  cacheDays: 7,        // durée du cache local (évite de dépasser ~20 appels/minute chez iTunes)
  crackleGain: 0.12,   // volume du craquement de sillon par-dessus l'aperçu
  timeoutMs: 6000       // délai max d'une requête iTunes
};

export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000];

export const RAYONS = [
  /* ---- 1950S ---- */
  {label: "Jazz · années 50",              decade: 1950, country: "FR", artists: ["Miles Davis", "Dave Brubeck", "Thelonious Monk", "Charles Mingus", "Art Blakey", "Sonny Rollins"]},
  {label: "Blues · années 50",             decade: 1950, country: "FR", artists: ["Muddy Waters", "Howlin' Wolf", "B.B. King", "John Lee Hooker", "Lead Belly", "Willie Dixon"]},
  {label: "Rock'n'roll · années 50",       decade: 1950, country: "FR", artists: ["Elvis Presley", "Chuck Berry", "Little Richard", "Buddy Holly", "Jerry Lee Lewis", "Fats Domino"]},
  {label: "Jazz vocal · années 50",        decade: 1950, country: "FR", artists: ["Frank Sinatra", "Nat King Cole", "Ella Fitzgerald", "Billie Holiday", "Louis Armstrong", "Dean Martin"]},
  {label: "Country · années 50",           decade: 1950, country: "FR", artists: ["Johnny Cash", "Hank Williams", "Patsy Cline", "Jim Reeves", "Marty Robbins", "George Jones"]},
  {label: "Chanson française · années 50", decade: 1950, country: "FR", artists: ["Édith Piaf", "Yves Montand", "Charles Aznavour", "Georges Brassens", "Juliette Gréco", "Boris Vian"]},
  /* ---- 1960S ---- */
  {label: "Jazz · années 60",              decade: 1960, country: "FR", artists: ["John Coltrane", "Bill Evans", "Herbie Hancock", "Wayne Shorter", "Ornette Coleman", "Stan Getz"]},
  {label: "Bossa nova · années 60",        decade: 1960, country: "FR", artists: ["João Gilberto", "Antônio Carlos Jobim", "Astrud Gilberto", "Sérgio Mendes", "Vinicius de Moraes", "Stan Getz"]},
  {label: "Soul · années 60",              decade: 1960, country: "FR", artists: ["Aretha Franklin", "Otis Redding", "Sam Cooke", "Ray Charles", "The Temptations", "Wilson Pickett"]},
  {label: "Rock · années 60",              decade: 1960, country: "FR", artists: ["The Beatles", "The Rolling Stones", "The Doors", "Jimi Hendrix", "The Kinks", "The Who"]},
  {label: "Folk · années 60",              decade: 1960, country: "FR", artists: ["Bob Dylan", "Joan Baez", "Simon & Garfunkel", "Peter, Paul and Mary", "Leonard Cohen", "Donovan"]},
  {label: "Chanson française · années 60", decade: 1960, country: "FR", artists: ["Serge Gainsbourg", "Jacques Brel", "Georges Brassens", "Françoise Hardy", "Barbara", "Léo Ferré"]},
  /* ---- 1970S ---- */
  {label: "Soul · années 70",              decade: 1970, country: "FR", artists: ["Al Green", "Stevie Wonder", "Curtis Mayfield", "Bill Withers", "Marvin Gaye", "Isaac Hayes"]},
  {label: "Funk · années 70",              decade: 1970, country: "FR", artists: ["James Brown", "Parliament", "Funkadelic", "Sly & The Family Stone", "Earth, Wind & Fire", "Kool & The Gang"]},
  {label: "Disco · années 70",             decade: 1970, country: "FR", artists: ["Donna Summer", "Bee Gees", "Chic", "Gloria Gaynor", "ABBA", "Sylvester"]},
  {label: "Reggae · années 70",            decade: 1970, country: "FR", artists: ["Bob Marley & The Wailers", "Peter Tosh", "Burning Spear", "Toots & The Maytals", "Jimmy Cliff", "Black Uhuru"]},
  {label: "Rock · années 70",              decade: 1970, country: "FR", artists: ["Led Zeppelin", "Pink Floyd", "Queen", "David Bowie", "Fleetwood Mac", "Deep Purple"]},
  {label: "Punk · années 70",              decade: 1970, country: "FR", artists: ["Ramones", "Sex Pistols", "The Clash", "Patti Smith", "Television", "Buzzcocks"]},
  /* ---- 1980S ---- */
  {label: "Pop japonaise · années 80",     decade: 1980, country: "JP", artists: ["松田聖子", "中森明菜", "Yellow Magic Orchestra", "杏里", "松原みき", "菊池桃子"]},
  {label: "City pop · années 80",          decade: 1980, country: "JP", artists: ["山下達郎", "竹内まりや", "角松敏生", "大橋純子", "大貫妙子", "中原めいこ"]},
  {label: "New wave · années 80",          decade: 1980, country: "FR", artists: ["Depeche Mode", "The Cure", "Talking Heads", "New Order", "Duran Duran", "Blondie"]},
  {label: "Rock · années 80",              decade: 1980, country: "FR", artists: ["U2", "Bruce Springsteen", "Guns N' Roses", "The Police", "R.E.M.", "Dire Straits"]},
  {label: "Metal · années 80",             decade: 1980, country: "FR", artists: ["Metallica", "Iron Maiden", "Black Sabbath", "Judas Priest", "Slayer", "Mötley Crüe"]},
  {label: "Chanson française · années 80", decade: 1980, country: "FR", artists: ["Jean-Jacques Goldman", "Francis Cabrel", "Alain Bashung", "Renaud", "Daniel Balavoine", "Indochine"]},
  /* ---- 1990S ---- */
  {label: "Hip-hop · années 90",           decade: 1990, country: "FR", artists: ["Wu-Tang Clan", "Nas", "A Tribe Called Quest", "The Notorious B.I.G.", "2Pac", "De La Soul"]},
  {label: "Techno · années 90",            decade: 1990, country: "FR", artists: ["Jeff Mills", "Underworld", "The Prodigy", "Aphex Twin", "Plastikman", "Orbital"]},
  {label: "Électro · années 90",           decade: 1990, country: "FR", artists: ["Daft Punk", "Air", "Massive Attack", "Portishead", "The Chemical Brothers", "Moby"]},
  {label: "Ambient · années 90",           decade: 1990, country: "FR", artists: ["Brian Eno", "Boards of Canada", "The Orb", "Biosphere", "Global Communication", "Aphex Twin"]},
  {label: "Rock alternatif · années 90",   decade: 1990, country: "FR", artists: ["Nirvana", "Radiohead", "Pearl Jam", "Oasis", "Blur", "The Smashing Pumpkins"]},
  {label: "R&B · années 90",               decade: 1990, country: "FR", artists: ["TLC", "Mariah Carey", "Boyz II Men", "D'Angelo", "Aaliyah", "Lauryn Hill"]},
  /* ---- 2000S ---- */
  {label: "House · années 2000",           decade: 2000, country: "FR", artists: ["Justice", "Basement Jaxx", "Fatboy Slim", "Felix da Housecat", "Cassius", "Bob Sinclar"]},
  {label: "Rock · années 2000",            decade: 2000, country: "FR", artists: ["The Strokes", "Arctic Monkeys", "Muse", "The White Stripes", "Interpol", "Kings of Leon"]},
  {label: "Hip-hop · années 2000",         decade: 2000, country: "FR", artists: ["Eminem", "Kanye West", "OutKast", "Jay-Z", "50 Cent", "Missy Elliott"]},
  {label: "R&B · années 2000",             decade: 2000, country: "FR", artists: ["Beyoncé", "Usher", "Alicia Keys", "Rihanna", "Ne-Yo", "Destiny's Child"]},
  {label: "Pop · années 2000",             decade: 2000, country: "FR", artists: ["Britney Spears", "Justin Timberlake", "Kylie Minogue", "Madonna", "Christina Aguilera", "Katy Perry"]},
  {label: "Indie · années 2000",           decade: 2000, country: "FR", artists: ["Arcade Fire", "Bon Iver", "Fleet Foxes", "Sufjan Stevens", "The National", "Vampire Weekend"]}
];

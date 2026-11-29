"use strict";
/* =====================================================================
   CURATION : les 10 scènes de départ de l'Atlas.
   Chaque disque : [artiste, titre, année de première sortie, (option) nom pour la recherche].
   « Sélection PHØNO » : albums de référence documentés pour chaque scène ; au-delà, l'app va chercher
   en direct dans le catalogue Apple Music / Deezer (artistes de la scène, puis artistes voisins).
   Pour modifier une scène : ajoute / retire une ligne dans `disques`.
   ===================================================================== */

export const CURATEUR = {nom: "Tao", valide: false};

export const SCENES10 = [
  {id: "citypop", nom: "City Pop", lieu: "Tokyo", pays: "JP", ll: [139.69, 35.69], annees: "1975 – 1989", acc: "#ff6b9d", photo: "tokyo", ja: true,
    histoire: [
      "Né au milieu des années 70 autour de Sugar Babe et de Haruomi Hosono, le city pop mêle soft rock, funk et jazz-fusion américains à la mélodie japonaise.",
      "Il devient la bande-son du Tokyo de la bulle économique : baladeurs, autoroutes de nuit, tours de verre.",
      "Oublié dans les années 90, il renaît en ligne dans les années 2010, porté par « Plastic Love » de Mariya Takeuchi."],
    disques: [
      ["Sugar Babe", "Songs", 1975, "シュガー・ベイブ"],
      ["Haruomi Hosono", "Tropical Dandy", 1975, "細野晴臣"],
      ["Minako Yoshida", "Flapper", 1976, "吉田美奈子"],
      ["Taeko Onuki", "Sunshower", 1977, "大貫妙子"],
      ["Tatsuro Yamashita", "Spacy", 1977, "山下達郎"],
      ["Yumi Matsutoya", "Surf & Snow", 1980, "松任谷由実"],
      ["Miki Matsubara", "Pocket Park", 1980, "松原みき"],
      ["Eiichi Ohtaki", "A Long Vacation", 1981, "大滝詠一"],
      ["Masayoshi Takanaka", "The Rainbow Goblins", 1981, "高中正義"],
      ["Tatsuro Yamashita", "For You", 1982, "山下達郎"],
      ["Hiroshi Sato", "Awakening", 1982, "佐藤博"],
      ["Takako Mamiya", "Love Trip", 1982, "間宮貴子"],
      ["Anri", "Timely!!", 1983, "杏里"],
      ["Tomoko Aran", "Fuyü-Kükan", 1983, "亜蘭知子"],
      ["Kiyotaka Sugiyama & Omega Tribe", "Aqua City", 1983, "杉山清貴&オメガトライブ"],
      ["Mariya Takeuchi", "Variety", 1984, "竹内まりや"],
      ["Toshiki Kadomatsu", "After 5 Clash", 1984, "角松敏生"],
      ["Junko Ohashi", "Magical", 1984, "大橋純子"],
      ["Momoko Kikuchi", "Adventure", 1986, "菊池桃子"]]},

  {id: "shibuya", nom: "Shibuya-kei", lieu: "Tokyo · Shibuya", pays: "JP", ll: [139.70, 35.658], annees: "1989 – 2001", acc: "#ee4266", photo: "tokyo2", ja: true,
    histoire: [
      "Le nom vient des grands disquaires du quartier de Shibuya, où ces disques se vendaient par piles.",
      "Des fous de vinyles (Flipper's Guitar, Pizzicato Five, Cornelius) collent pop française, bossa, easy listening et samples dans une pop ironique et joyeuse.",
      "Le mouvement culmine au milieu des années 90, puis se dissout dans l'électronique."],
    disques: [
      ["Flipper's Guitar", "Three Cheers for Our Side", 1989, "フリッパーズ・ギター"],
      ["Flipper's Guitar", "Doctor Head's World Tower", 1991, "フリッパーズ・ギター"],
      ["Pizzicato Five", "Bossa Nova 2001", 1993, "ピチカート・ファイヴ"],
      ["Pizzicato Five", "Made in USA", 1994],
      ["Kenji Ozawa", "Life", 1994, "小沢健二"],
      ["Towa Tei", "Future Listening!", 1994],
      ["Cornelius", "69/96", 1995],
      ["Pizzicato Five", "Romantique 96", 1995],
      ["Original Love", "Desire", 1996, "オリジナル・ラブ"],
      ["Cibo Matto", "Viva! La Woman", 1996],
      ["Cornelius", "Fantasma", 1997],
      ["Fantastic Plastic Machine", "The Fantastic Plastic Machine", 1997],
      ["Kahimi Karie", "Larme de crocodile", 1997],
      ["Buffalo Daughter", "New Rock", 1998],
      ["Yoshinori Sunahara", "Take Off and Landing", 1998, "砂原良徳"],
      ["Cornelius", "Point", 2001]]},

  {id: "afrobeat", nom: "Afrobeat & highlife", lieu: "Lagos", pays: "NG", ll: [3.38, 6.52], annees: "1966 – 1985", acc: "#ffb400", photo: "brass",
    histoire: [
      "Le highlife ghanéen apporte les cuivres et les guitares ; à Lagos, Fela Kuti y ajoute le funk de James Brown, le jazz et les rythmes yoruba, avec le batteur Tony Allen.",
      "L'afrobeat naît à la fin des années 60 : morceaux de quinze minutes, chant en pidgin, textes contre la dictature militaire.",
      "En 1977, l'armée incendie la Kalakuta Republic, la maison-commune de Fela."],
    disques: [
      ["Orlando Julius", "Super Afro Soul", 1966],
      ["Fela Kuti", "Shakara", 1972],
      ["Manu Dibango", "Soul Makossa", 1972],
      ["Fela Kuti", "Gentleman", 1973],
      ["Fela Kuti", "Expensive Shit", 1975],
      ["Tony Allen", "Jealousy", 1975],
      ["Fela Kuti", "Zombie", 1976],
      ["Tony Allen", "Progress", 1977],
      ["Fela Kuti", "Sorrow, Tears and Blood", 1977],
      ["Ebo Taylor", "Love and Death", 1980],
      ["King Sunny Adé", "Juju Music", 1982],
      ["Femi Kuti", "Shoki Shoki", 1998],
      ["Tony Allen", "Black Voices", 1999],
      ["Orchestre Poly-Rythmo de Cotonou", "The Vodoun Effect", 2008],
      ["Seun Kuti & Egypt 80", "Many Things", 2008],
      ["William Onyeabor", "Who Is William Onyeabor?", 2013],
      ["Pat Thomas & Kwashibu Area Band", "Pat Thomas & Kwashibu Area Band", 2015]]},

  {id: "bossa", nom: "Bossa nova & MPB", lieu: "Rio de Janeiro", pays: "BR", ll: [-43.2, -22.95], annees: "1959 – 1982", acc: "#e76f51", photo: "palm",
    histoire: [
      "En 1958, la guitare de João Gilberto et les accords d'Antônio Carlos Jobim inventent à Rio une samba chuchotée : la bossa nova.",
      "« Getz/Gilberto » (1964) l'exporte dans le monde entier.",
      "Sous la dictature militaire, Chico Buarque, Milton Nascimento ou Elis Regina prolongent l'héritage sous le nom de MPB."],
    disques: [
      ["João Gilberto", "Chega de Saudade", 1959],
      ["Antônio Carlos Jobim", "The Composer of Desafinado, Plays", 1963],
      ["Stan Getz & João Gilberto", "Getz/Gilberto", 1964],
      ["Astrud Gilberto", "The Astrud Gilberto Album", 1965],
      ["Baden Powell & Vinicius de Moraes", "Os Afro-Sambas", 1966],
      ["Sérgio Mendes & Brasil '66", "Herb Alpert Presents Sergio Mendes & Brasil '66", 1966],
      ["Antônio Carlos Jobim", "Wave", 1967],
      ["Chico Buarque", "Construção", 1971],
      ["Milton Nascimento & Lô Borges", "Clube da Esquina", 1972],
      ["Marcos Valle", "Previsão do Tempo", 1973],
      ["Elis Regina & Antônio Carlos Jobim", "Elis & Tom", 1974],
      ["Jorge Ben", "A Tábua de Esmeralda", 1974],
      ["Egberto Gismonti", "Sol do Meio Dia", 1978],
      ["Djavan", "Luz", 1982],
      ["Bebel Gilberto", "Tanto Tempo", 2000]]},

  {id: "ethiopiques", nom: "Éthio-jazz", lieu: "Addis-Abeba", pays: "ET", ll: [38.75, 9.03], annees: "1966 – 1977", acc: "#e3a21a", photo: "sax",
    histoire: [
      "Dans l'Addis-Abeba des années 60-70, les orchestres de l'armée, de la police et des grands hôtels jouent jusqu'à l'aube : c'est le « Swinging Addis ».",
      "Mulatu Astatke, formé à Londres, New York et Boston, y marie le jazz et les gammes pentatoniques éthiopiennes.",
      "Le régime du Derg (1974) éteint les nuits d'Addis ; la série de disques « Éthiopiques », lancée en 1997, fait redécouvrir ce trésor."],
    disques: [
      ["Mulatu Astatke", "Afro-Latin Soul", 1966],
      ["Mulatu Astatke", "Mulatu of Ethiopia", 1972],
      ["Mahmoud Ahmed", "Ere Mela Mela", 1975],
      ["Hailu Mergia & The Walias Band", "Tche Belew", 1977],
      ["Mulatu Astatke", "Éthiopiques, Vol. 4: Ethio Jazz & Musique Instrumentale 1969-1974", 1998],
      ["Getatchew Mekurya", "Éthiopiques, Vol. 14: Negus of Ethiopian Sax", 2003],
      ["Emahoy Tsegué-Maryam Guèbrou", "Éthiopiques, Vol. 21: Piano Solo", 2006],
      ["Mulatu Astatke & The Heliocentrics", "Inspiration Information", 2009],
      ["Mulatu Astatke", "Mulatu Steps Ahead", 2010],
      ["Samuel Yirga", "Guzo", 2012],
      ["Hailu Mergia", "Lala Belu", 2018],
      ["Hailu Mergia", "Yene Mircha", 2020]]},

  {id: "reggae", nom: "Reggae & dub", lieu: "Kingston", pays: "JM", ll: [-76.79, 17.99], annees: "1972 – 1982", acc: "#ffc300", photo: "turntable",
    histoire: [
      "Après le ska et le rocksteady, Kingston ralentit le tempo vers 1968 : le reggae naît, porté par les sound systems et la foi rastafari.",
      "Bob Marley & The Wailers le font connaître dans le monde avec « Catch a Fire » (1973).",
      "Dans leurs studios, King Tubby et Lee « Scratch » Perry inventent le dub : la console de mixage devient un instrument."],
    disques: [
      ["Jimmy Cliff", "The Harder They Come", 1972],
      ["Toots & The Maytals", "Funky Kingston", 1973],
      ["Bob Marley & The Wailers", "Catch a Fire", 1973],
      ["The Wailers", "Burnin'", 1973],
      ["King Tubby", "Dub from the Roots", 1974],
      ["Burning Spear", "Marcus Garvey", 1975],
      ["Augustus Pablo", "King Tubbys Meets Rockers Uptown", 1976],
      ["Peter Tosh", "Legalize It", 1976],
      ["The Upsetters", "Super Ape", 1976],
      ["Max Romeo & The Upsetters", "War Ina Babylon", 1976],
      ["Bob Marley & The Wailers", "Exodus", 1977],
      ["Culture", "Two Sevens Clash", 1977],
      ["The Congos", "Heart of the Congos", 1977],
      ["Junior Murvin", "Police and Thieves", 1977],
      ["Black Uhuru", "Red", 1981],
      ["Gregory Isaacs", "Night Nurse", 1982],
      ["Chronixx", "Chronology", 2017]]},

  {id: "krautrock", nom: "Krautrock", lieu: "Düsseldorf · Cologne · Berlin", pays: "DE", ll: [6.78, 51.23], annees: "1969 – 1984", acc: "#ff5400", photo: "synth",
    histoire: [
      "À la fin des années 60, une jeunesse allemande veut tourner la page de l'après-guerre et de la pop anglo-américaine.",
      "À Cologne (Can), Düsseldorf (Kraftwerk, Neu!) et Berlin (Tangerine Dream), on invente le rythme « motorik », les longues improvisations et les machines.",
      "Les Britanniques l'appellent « krautrock » ; Bowie, la new wave et la techno en sortiront."],
    disques: [
      ["Can", "Monster Movie", 1969],
      ["Amon Düül II", "Yeti", 1970],
      ["Can", "Tago Mago", 1971],
      ["Ash Ra Tempel", "Ash Ra Tempel", 1971],
      ["Neu!", "Neu!", 1972],
      ["Can", "Ege Bamyasi", 1972],
      ["Popol Vuh", "Hosianna Mantra", 1972],
      ["Faust", "Faust IV", 1973],
      ["Can", "Future Days", 1973],
      ["Kraftwerk", "Autobahn", 1974],
      ["Tangerine Dream", "Phaedra", 1974],
      ["Cluster", "Zuckerzeit", 1974],
      ["Harmonia", "Musik von Harmonia", 1974],
      ["Neu!", "Neu! 75", 1975],
      ["Klaus Schulze", "Timewind", 1975],
      ["La Düsseldorf", "La Düsseldorf", 1976],
      ["Kraftwerk", "Trans-Europe Express", 1977],
      ["Kraftwerk", "Die Mensch-Maschine", 1978],
      ["Manuel Göttsching", "E2-E4", 1984]]},

  {id: "frenchtouch", nom: "French Touch", lieu: "Paris", pays: "FR", ll: [2.35, 48.86], annees: "1995 – 2013", acc: "#ff4fd8", photo: "dj",
    histoire: [
      "Au milieu des années 90, des producteurs parisiens samplent le disco et le funk, puis les passent dans des filtres et des compresseurs.",
      "« Homework » de Daft Punk (1997) et « Moon Safari » d'Air (1998) imposent cette French Touch dans le monde.",
      "Une deuxième vague, autour du label Ed Banger et de Justice, la rend plus saturée au milieu des années 2000."],
    disques: [
      ["St Germain", "Boulevard", 1995],
      ["Étienne de Crécy", "Super Discount", 1996],
      ["Motorbass", "Pansoul", 1996],
      ["Daft Punk", "Homework", 1997],
      ["Laurent Garnier", "30", 1997],
      ["Air", "Moon Safari", 1998],
      ["Bob Sinclar", "Paradise", 1998],
      ["Cassius", "1999", 1999],
      ["Mr. Oizo", "Analog Worms Attack", 1999],
      ["St Germain", "Tourist", 2000],
      ["Daft Punk", "Discovery", 2001],
      ["Modjo", "Modjo", 2001],
      ["Alan Braxe & Fred Falke", "The Upper Cuts", 2005],
      ["Justice", "†", 2007, null, "Justice Cross"],
      ["Sébastien Tellier", "Sexuality", 2008],
      ["M83", "Hurry Up, We're Dreaming", 2011],
      ["Breakbot", "By Your Side", 2012],
      ["Kavinsky", "OutRun", 2013]]},

  {id: "usjazz", nom: "Jazz new-yorkais", lieu: "New York", pays: "US", ll: [-73.96, 40.8], annees: "1956 – 1971", acc: "#d9a441", photo: "sax",
    histoire: [
      "Dans les clubs de Harlem, de la 52e Rue puis de Greenwich Village, le jazz passe du be-bop au hard bop, au jazz modal et au free.",
      "Blue Note, Prestige, Riverside et Impulse! enregistrent cet âge d'or, souvent dans le studio de Rudy Van Gelder.",
      "« Kind of Blue » (1959) est souvent cité comme l'album de jazz le plus vendu de l'histoire."],
    disques: [
      ["Sonny Rollins", "Saxophone Colossus", 1956],
      ["Thelonious Monk", "Brilliant Corners", 1957],
      ["Cannonball Adderley", "Somethin' Else", 1958],
      ["Miles Davis", "Kind of Blue", 1959],
      ["The Dave Brubeck Quartet", "Time Out", 1959],
      ["Charles Mingus", "Mingus Ah Um", 1959],
      ["Ornette Coleman", "The Shape of Jazz to Come", 1959],
      ["John Coltrane", "Giant Steps", 1960],
      ["Bill Evans Trio", "Sunday at the Village Vanguard", 1961],
      ["Lee Morgan", "The Sidewinder", 1964],
      ["Eric Dolphy", "Out to Lunch!", 1964],
      ["John Coltrane", "A Love Supreme", 1965],
      ["Herbie Hancock", "Maiden Voyage", 1965],
      ["Horace Silver", "Song for My Father", 1965],
      ["Wayne Shorter", "Speak No Evil", 1966],
      ["Pharoah Sanders", "Karma", 1969],
      ["Miles Davis", "Bitches Brew", 1970],
      ["Alice Coltrane", "Journey in Satchidananda", 1971]]},

  {id: "anatolia", nom: "Rock anatolien", lieu: "Istanbul", pays: "TR", ll: [28.98, 41.01], annees: "1973 – 1981", acc: "#e6a23c", photo: "psych",
    histoire: [
      "À la fin des années 60, des musiciens turcs électrifient les chansons populaires d'Anatolie : le saz rencontre la fuzz et l'orgue.",
      "Erkin Koray, Barış Manço, Cem Karaca ou Selda Bağcan en font un rock psychédélique engagé, souvent censuré après le coup d'État de 1980.",
      "Depuis les années 2010, des groupes comme Altın Gün le remettent sur les platines."],
    disques: [
      ["Erkin Koray", "Erkin Koray", 1973],
      ["Mustafa Özkent ve Orkestrası", "Gençlik ile Elele", 1973],
      ["Erkin Koray", "Elektronik Türküler", 1974],
      ["Barış Manço", "2023", 1975],
      ["Selda Bağcan", "Selda", 1976],
      ["Barış Manço", "Sözüm Meclisten Dışarı", 1981],
      ["Gaye Su Akyol", "Hologram İmparatorluğu", 2016],
      ["Altın Gün", "On", 2018],
      ["Altın Gün", "Gece", 2019],
      ["Derya Yıldırım & Grup Şimşek", "Kar Yağar", 2019],
      ["Altın Gün", "Yol", 2021]]}
];

/* ---------- accès pratiques ---------- */
export const SC = new Map(SCENES10.map(s => [s.id, s]));
SCENES10.forEach(s => {
  s.items = s.disques.map(([a, t, y, ja, q]) => ({a, t, y, ja: ja || null, q: q || null, sc: s.id}));
  s.decs = [...new Set(s.items.map(x => Math.floor(x.y / 10) * 10))].sort();
});
export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
export const decLabel = d => d >= 2000 ? (d === 2000 ? "2000s" : d + "s") : String(d).slice(2) + "s";
export const decOf = y => y ? Math.floor(+y / 10) * 10 : null;
export const itemsFor = (sc, dec) => sc.items.filter(x => !dec || decOf(x.y) === dec);
export const ALL_ITEMS = SCENES10.flatMap(s => s.items);

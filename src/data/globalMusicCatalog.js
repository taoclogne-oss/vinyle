/* =====================================================================
   CATALOGUE MONDIAL DES GENRES — inspiré de la cartographie « Every Noise at Once »
   Une ligne = un genre :
   id | Nom | Pays (ISO, GB → UK) | Ville | lon,lat | famille | années | ADN musical | Artistes fondateurs (;) | Origine | photo (optionnel)
   - Les 31 identifiants déjà présents dans scenes.js (citypop, soul, reggae…) gardent leur mur et leur bac éditoriaux.
   - Les pays sans genre documenté reçoivent une entrée « Scène locale » générée (artistes à compléter).
   - Photos : images libres Unsplash (instruments, scènes, villes). Aucune photo d'artiste réel.
   ===================================================================== */
import {COUNTRIES, REGIONS} from "./countries.js";
export {COUNTRIES, REGIONS};

export const FAMILIES = [
  ["jazz", "Jazz & improvisation", "#E5A93C"], ["soul", "Soul, funk & disco", "#E07B39"], ["hiphop", "Hip-hop & basses", "#D9D2BF"],
  ["rock", "Rock & guitares", "#D2493B"], ["electro", "Électronique", "#4FC3E8"], ["pop", "Pop & chanson", "#E88FB4"],
  ["latin", "Latine & Caraïbes", "#E9C64A"], ["afro", "Afrique & diaspora", "#72C17A"], ["roots", "Folk & traditions", "#B98A5E"], ["art", "Musiques savantes & sacrées", "#A99BE0"]
];

/* Photos libres (Unsplash License) : identifiants vérifiés sur unsplash.com */
export const PHOTOS = {
  sax: "photo-1415201364774-f6f0bb35f28f", sax2: "photo-1503853585905-d53f628e46ac", saxmx: "photo-1499314722718-0827eb4deb71", trumpet: "photo-1511192336575-5a79af67a629",
  brass: "photo-1773872884430-780cc22ff8a3", jazzroom: "photo-1514320291840-2e0a9bf2a9ae", disco: "photo-1531971772042-d189c2021395", band: "photo-1541804627596-3b5b9ef58c93",
  violin: "photo-1465847899084-d164df4dedc6", orchestra: "photo-1719753458800-c09cfb167ac5", acoustic: "photo-1593697972672-b1c1902219e4", guitarman: "photo-1595971294624-80bcf0d7eb24",
  eguitar: "photo-1512248607101-e26c16d28749", amp: "photo-1550985616-10810253b84d", psych: "photo-1776998498869-c47517a0492e", bluesbokeh: "photo-1489602765044-5d661da88b24",
  harmonica: "photo-1649663000989-7e147d6246c9", drums: "photo-1588032786045-59cefda005c0", drums2: "photo-1524230659092-07f99a75c013", cymbal: "photo-1786729950772-b1b16803793e",
  framedrum: "photo-1787505809072-1165c710f40e", dj: "photo-1530014671970-707f86eb10f5", djbw: "photo-1530352865347-3c2e277abefe", mixer: "photo-1594623930572-300a3011d9ae",
  synth: "photo-1525362081669-2b476bb628c3", midi: "photo-1477233534935-f5e6fe7c1159", crowd: "photo-1506157786151-b8491531f063", stage: "photo-1470229722913-7c0e2dbbafd3",
  bluestage: "photo-1596131397999-bb01560efcae", concert: "photo-1459749411175-04bf5292ceea", confetti: "photo-1603910234616-3b5f4a6be2b4", silhouette: "photo-1579125305607-15279d30d370",
  hifi: "photo-1776083760846-e7faea00a6e2", stereo: "photo-1784126689440-fd3fa2ac3745", palm: "photo-1670960589837-39053e45f781", vinyl: "photo-1567093614516-849c1923e122",
  crates: "photo-1503683759663-762ec9716627", turntable: "photo-1496293455970-f8581aae0e3b", tokyo: "photo-1542051841857-5f90071e7989", tokyo2: "photo-1503899036084-c55cdd92da26",
  alley: "photo-1493515322954-4fa727e97985", lantern: "photo-1534214526114-0ea4d47b04f2", tower: "photo-1513407030348-c983a97b98d8", pub: "photo-1771153224823-13aa8651355f",
  cowboy: "photo-1779943741631-76be4946001d", elder: "photo-1764112780513-144cba517ec7", smoky: "photo-1767863835983-396aa77b84f8", hands: "photo-1762609072825-dc96e35a7568"
};
const FAM_PH = {jazz: ["sax", "trumpet", "jazzroom", "sax2", "cymbal"], soul: ["disco", "band", "stage", "stereo", "hifi"], hiphop: ["djbw", "mixer", "crowd", "hands", "turntable"],
  rock: ["eguitar", "amp", "concert", "smoky", "psych"], electro: ["dj", "synth", "bluestage", "mixer", "midi"], pop: ["confetti", "stage", "concert", "crowd", "hifi"],
  latin: ["brass", "palm", "drums2", "saxmx", "band"], afro: ["framedrum", "drums", "brass", "silhouette", "band"], roots: ["acoustic", "violin", "guitarman", "elder", "cowboy"], art: ["violin", "orchestra", "framedrum", "lantern", "elder"]};
export const photoUrl = (key, w = 900) => key && PHOTOS[key] ? `https://images.unsplash.com/${PHOTOS[key]}?auto=format&fit=crop&w=${w}&q=62` : null;

const RAW = `
citypop|City Pop|JP|Tokyo|139.7,35.68|soul|1977–1989|Fender Rhodes · basse slap · cuivres · voix douces|Tatsuro Yamashita;Mariya Takeuchi;Taeko Ohnuki|La bande-son du Japon prospère, entre AOR américain et autoroutes nocturnes.|tokyo
shibuya|Shibuya-kei|JP|Shibuya|139.7,35.66|pop|1989–1999|Samples · bossa · easy listening · collages|Pizzicato Five;Flipper's Guitar;Cornelius|Pop de disquaires, née dans les boutiques de Shibuya.|tokyo2
jjazz|Jazz japonais|JP|Tokyo|139.78,35.72|jazz|1960–1980|Hard bop · modal · cafés jazz kissa|Ryo Fukui;Terumasa Hino;Masabumi Kikuchi|Le jazz des kissa, écouté religieusement sur de grandes enceintes.|jazzroom
enka|Enka|JP|Tokyo|139.75,35.69|pop|1950–|Vibrato kobushi · cordes · mélancolie|Misora Hibari;Hiroshi Itsuki;Sayuri Ishikawa|La ballade sentimentale du Japon d'après-guerre.|alley
ymo|Techno-pop japonaise|JP|Tokyo|139.69,35.67|electro|1978–1990|Séquenceurs · synthés · humour|Yellow Magic Orchestra;Ryuichi Sakamoto;Haruomi Hosono|Trois musiciens de studio inventent la pop électronique japonaise.|synth
kankyo|Ambient japonais (kankyō ongaku)|JP|Tokyo|139.72,35.65|electro|1980–1990|Nappes · minimalisme · espaces|Hiroshi Yoshimura;Midori Takada;Satoshi Ashikawa|La musique d'environnement, écrite pour des lieux.|tower
jrock|Rock psyché japonais|JP|Kyoto|135.77,35.01|rock|1969–|Fuzz · folk · expérimentation|Happy End;Flower Travellin' Band;Les Rallizes Dénudés|Du folk-rock chanté en japonais aux larsens infinis.|psych
noisejp|Noise japonais|JP|Osaka|135.5,34.69|rock|1980–|Larsen · saturation · performance|Merzbow;Boredoms;Keiji Haino|Le bruit comme matière, d'Osaka à Tokyo.|amp
okinawa|Min'yō d'Okinawa|JP|Naha|127.68,26.21|roots|—|Sanshin · gamme ryūkyū · chœurs|Shoukichi Kina;Nenes;Rinken Band|Les chants de l'archipel Ryūkyū, au sanshin.|acoustic
kpop|K-Pop & K-Indie|KR|Séoul|126.98,37.57|pop|1992–|Chorégraphies · production hybride · refrains|Seo Taiji and Boys;BTS;Hyukoh|De Seo Taiji à la vague mondiale.|confetti
trot|Trot|KR|Séoul|126.99,37.55|pop|1930–|Rythme 2/4 · vibrato · nostalgie|Lee Mi-ja;Na Hoon-a;Jang Yoon-jeong|Le plus vieux genre pop coréen.|stage
kpsych|Rock psyché coréen|KR|Séoul|126.96,37.53|rock|1964–1975|Fuzz · orgue · ballades|Shin Joong-hyun;Kim Jung Mi;Sanullim|Le parrain Shin Joong-hyun et la scène des bases américaines.|psych
cantopop|Cantopop|HK|Hong Kong|114.17,22.3|pop|1974–|Ballades · cantonais · cinéma|Leslie Cheung;Anita Mui;Faye Wong|La pop cantonaise, star des films de Hong Kong.|lantern
shidaiqu|Shidaiqu|CN|Shanghai|121.47,31.23|jazz|1927–1949|Big band · cordes · voix aiguës|Zhou Xuan;Bai Guang;Li Xianglan|Le jazz chanté des cabarets de Shanghai.|lantern
chinarock|Rock chinois|CN|Pékin|116.4,39.9|rock|1986–|Guitares · voix rauque · protest|Cui Jian;Tang Dynasty;Dou Wei|Né en 1986 avec un concert de Cui Jian.|eguitar
mandopop|Mandopop|TW|Taipei|121.56,25.03|pop|1970–|Ballades · production soignée|Teresa Teng;Jay Chou;A-mei|La pop mandarine, de Teresa Teng à Jay Chou.|lantern
khoomei|Khöömei|MN|Oulan-Bator|106.92,47.92|roots|—|Chant diphonique · morin khuur|The Hu;Altan Urag;Batzorig Vaanchig|Le chant de gorge des steppes, jusqu'au folk-metal.|framedrum
nhacvang|Nhạc vàng|VN|Saïgon|106.7,10.78|pop|1955–1975|Boléro · cordes · ballades|Khánh Ly;Thanh Thúy;Trịnh Công Sơn|La « musique jaune » du Sud-Vietnam.|lantern
lukthung|Luk thung|TH|Khon Kaen|102.83,16.43|roots|1960–|Khaen · cuivres · vibrato|Pumpuang Duangjan;Suraphol Sombatcharoen;Sayan Sanya|La country thaïe des campagnes de l'Isan.|acoustic
molam|Mor lam|TH|Ubon Ratchathani|104.85,15.24|roots|—|Khaen · phin · transe|Angkanang Kunchai;Chaweewan Dumnern;Rasmee|Chants improvisés de l'Isan, devenus funk psyché.|band
khmerrock|Rock khmer|KH|Phnom Penh|104.92,11.56|rock|1960–1975|Surf · orgue · voix aiguës|Sinn Sisamouth;Ros Serey Sothea;Pan Ron|L'âge d'or de Phnom Penh, effacé en 1975.|psych
dangdut|Dangdut|ID|Jakarta|106.85,-6.21|pop|1970–|Tabla · flûte suling · guitare|Rhoma Irama;Elvy Sukaesih;Inul Daratista|Pop indonésienne aux racines malaises et indiennes.|stage
gamelan|Gamelan balinais|ID|Ubud|115.26,-8.51|art|—|Métallophones · gongs · cycles|Gamelan Gong Kebyar;I Wayan Lotring;Gamelan Semar Pegulingan|Orchestres de percussions métalliques, de cour et de temple.|lantern
kroncong|Kroncong|ID|Surakarta|110.82,-7.57|roots|1900–|Ukulélé · violon · flûte|Gesang;Waldjinah;Hetty Koes Endang|Héritage portugais, devenu ballade javanaise.|violin
opm|OPM|PH|Manille|120.98,14.6|pop|1970–|Ballades · folk · rock|Freddie Aguilar;APO Hiking Society;Eraserheads|L'Original Pilipino Music, contre la radio américaine.|concert
malaypop|Pop malaise|MY|Kuala Lumpur|101.69,3.14|pop|1950–|Orchestre · voix · cinéma|P. Ramlee;Siti Nurhaliza;Sudirman|Du cinéma de P. Ramlee aux grandes voix.|stage
bollywood|Inde : films & ragas|IN|Mumbai|72.88,19.08|pop|1950–|Cordes · tabla · voix playback|R.D. Burman;Lata Mangeshkar;Asha Bhosle|Les bandes originales du cinéma hindi.|crowd
hindustani|Musique hindoustanie|IN|Varanasi|83.0,25.32|art|—|Sitar · tabla · raga · tanpura|Ravi Shankar;Ali Akbar Khan;Zakir Hussain|La tradition savante du nord de l'Inde.|framedrum
carnatic|Musique carnatique|IN|Chennai|80.27,13.08|art|—|Veena · mridangam · violon|M.S. Subbulakshmi;L. Subramaniam;U. Srinivas|La tradition savante du sud de l'Inde.|violin
bhangra|Bhangra|IN|Amritsar|74.87,31.63|pop|1950–|Dhol · tumbi · danse|Gurdas Maan;Daler Mehndi;Malkit Singh|Danse des moissons du Pendjab, devenue tube mondial.|drums
goatrance|Goa trance|IN|Goa|73.83,15.5|electro|1990–|Arpèges · 145 BPM · psychédélisme|Hallucinogen;Astral Projection;Infected Mushroom|Les fêtes sur les plages de Goa.|palm
qawwali|Qawwali|PK|Lahore|74.34,31.55|art|—|Harmonium · tabla · claps · extase|Nusrat Fateh Ali Khan;Sabri Brothers;Abida Parveen|Le chant soufi qui mène à l'extase.|crowd
pakpop|Pop pakistanaise|PK|Karachi|67.0,24.86|pop|1980–|Disco · rock · soufi|Nazia Hassan;Junoon;Ali Zafar|De la disco de Nazia Hassan au rock soufi.|stage
baul|Baul|BD|Kushtia|89.12,23.9|roots|—|Ektara · dotara · chant mystique|Purna Das Baul;Shah Abdul Karim;Momtaz Begum|Bardes mystiques errants du Bengale.|elder
baila|Baila|LK|Colombo|79.86,6.93|pop|1960–|Guitares · 6/8 · fête|Wally Bastiansz;M.S. Fernando;Desmond de Silva|Rythme luso-africain devenu fête cinghalaise.|palm
nepali|Chanson népalaise|NP|Katmandou|85.32,27.72|roots|1960–|Madal · sarangi · voix|Narayan Gopal;Aruna Lama;Nabin K. Bhattarai|Les grandes voix de Katmandou.|elder
afghan|Musique afghane|AF|Kaboul|69.17,34.53|roots|—|Rubab · tabla · harmonium|Ahmad Zahir;Ustad Mohammad Omar;Homayoun Sakhi|Le rubab, cœur de la musique afghane.|framedrum
shashmaqam|Shashmaqam|UZ|Boukhara|64.42,39.77|art|—|Tanbur · doira · voix|Munojot Yo'lchiyeva;Sevara Nazarkhan;Turgun Alimatov|Les six maqams d'Asie centrale.|framedrum
dombra|Dombra kazakhe|KZ|Almaty|76.95,43.24|roots|—|Dombra · kuy · épopée|Ulytau;Dimash Kudaibergen;Roza Rymbaeva|Le luth à deux cordes des steppes.|acoustic
tuva|Chant de gorge touvain|RU|Kyzyl|94.45,51.72|roots|—|Khöömei · igil · doshpuluur|Huun-Huur-Tu;Yat-Kha;Sainkho Namtchylak|Chant diphonique de la République de Touva.|framedrum
russianrock|Rock russe|RU|Saint-Pétersbourg|30.32,59.94|rock|1981–|Guitares · poésie · underground|Kino;Aquarium;DDT|Le Leningrad Rock Club, sous l'URSS.|eguitar
estrada|Estrada soviétique|RU|Moscou|37.62,55.75|pop|1960–1990|Orchestre · variété · télévision|Alla Pugacheva;Muslim Magomayev;Valery Leontiev|La variété officielle de l'URSS.|stage
anatolia|Rock anatolien|TR|Istanbul|28.98,41.01|rock|1966–|Bağlama · fuzz · gammes makam|Erkin Koray;Barış Manço;Selda Bağcan|Le folk anatolien branché sur des amplis.|psych
arabesk|Arabesk|TR|Istanbul|29.02,41.04|pop|1970–|Cordes · bağlama · mélancolie|Orhan Gencebay;Müslüm Gürses;Ferdi Tayfur|La complainte des migrants vers Istanbul.|violin
turkpop|Pop turque|TR|Istanbul|28.95,41.0|pop|1980–|Percussions · refrains|Sezen Aksu;Tarkan;Ajda Pekkan|Sezen Aksu, reine de la pop turque.|confetti
tarab|Tarab égyptien|EG|Le Caire|31.24,30.04|art|1930–1975|Takht · oud · grand orchestre|Oum Kalthoum;Mohammed Abdel Wahab;Abdel Halim Hafez|L'âge d'or : l'extase du chant arabe.|orchestra
mahraganat|Mahraganat|EG|Le Caire|31.26,30.06|hiphop|2008–|Électro chaabi · autotune · claviers|Islam Chipsy;Oka Wi Ortega;Hamo Bika|La fête électronique des quartiers populaires du Caire.|mixer
fairuz|Chanson libanaise|LB|Beyrouth|35.5,33.89|pop|1950–|Orchestre · voix · frères Rahbani|Fairuz;Ziad Rahbani;Wadih El Safi|La voix de Fairuz et l'écriture des Rahbani.|orchestra
dabke|Dabké|SY|Alep|37.16,36.2|roots|—|Mijwiz · darbouka · danse en ligne|Omar Souleyman;Sabah Fakhri;Wadih Al Safi|Des mariages syriens aux festivals électro.|framedrum
iraqmaqam|Maqam irakien|IQ|Bagdad|44.37,33.31|art|—|Santour · joza · maqam|Munir Bashir;Nazem al-Ghazali;Ilham al-Madfai|La tradition savante de Bagdad.|framedrum
persian|Musique savante persane|IR|Téhéran|51.39,35.69|art|—|Tar · setar · kamanche · radif|Mohammad-Reza Shajarian;Hossein Alizadeh;Kayhan Kalhor|Le radif, répertoire des maîtres persans.|violin
iranpop|Pop persane d'avant 1979|IR|Téhéran|51.42,35.72|pop|1960–1979|Orchestre · funk · voix|Googoosh;Dariush;Ebi|La pop de Téhéran, exilée à Los Angeles.|stereo
mizrahi|Musique mizrahi|IL|Tel Aviv|34.78,32.08|pop|1970–|Méditerranée · gammes orientales|Zohar Argov;Ofra Haza;Sarit Hadad|La pop des Juifs d'Orient.|stage
palestine|Scène palestinienne|PS|Ramallah|35.2,31.9|hiphop|1999–|Oud · rap · voix|DAM;Shadia Mansour;Le Trio Joubran|Du rap de DAM aux ouds du Trio Joubran.|framedrum
amman|Indie arabe d'Amman|JO|Amman|35.93,31.95|rock|2007–|Guitares · électro · arabe|Autostrad;El Morabba3;JadaL|La scène alternative jordanienne.|smoky
saudi|Chanson saoudienne|SA|Djeddah|39.17,21.54|pop|1960–|Oud · percussions · voix|Mohammed Abdu;Talal Maddah;Abadi Al Johar|Les grandes voix du Hedjaz.|framedrum
khaleeji|Khaleeji|KW|Koweït|47.98,29.37|pop|1960–|Claps · oud · percussions|Abdallah Al Rowaished;Nawal El Kuwaitia;Nabeel Shuail|La pop du Golfe, rythmée par les claps.|hands
yemen|Chant yéménite|YE|Sanaa|44.21,15.35|roots|—|Oud · mirwas · poésie|Abu Bakr Salem;Ayoub Tarish;A-WA|Mélodies yéménites, de Sanaa à Tel Aviv.|framedrum
georgia|Polyphonie géorgienne|GE|Tbilissi|44.79,41.72|roots|—|Trois voix · dissonances · bourdon|Rustavi Ensemble;Hamlet Gonashvili;Trio Mandili|Une des plus anciennes polyphonies au monde.|elder
duduk|Duduk arménien|AM|Erevan|44.51,40.18|roots|—|Duduk · bourdon · mélancolie|Djivan Gasparyan;Arto Tunçboyacıyan;Tigran Hamasyan|Le hautbois d'abricotier.|elder
mugham|Mugham|AZ|Bakou|49.87,40.41|art|—|Tar · kamancha · improvisation|Alim Qasimov;Vagif Mustafazadeh;Aziza Mustafa Zadeh|Le maqam d'Azerbaïdjan, jusqu'au jazz.|violin
chanson|Chanson française|FR|Paris|2.35,48.85|pop|1950–1990|Texte · accordéon · orchestre|Serge Gainsbourg;Barbara;Jacques Brel|La poésie mise en musique, de la rive gauche à la télé.|vinyl
frenchtouch|French Touch|FR|Paris|2.42,48.88|electro|1995–2012|Filtres · samples disco · compresseur|Cassius;Air;Étienne de Crécy|La house filtrée qui a conquis le monde depuis Paris.|dj
yeye|Yé-yé|FR|Paris|2.33,48.87|pop|1960–1968|Twist · orchestre · voix juvéniles|France Gall;Françoise Hardy;Sylvie Vartan|La pop adolescente de Salut les copains.|stereo
rapfr|Rap français|FR|Marseille|5.37,43.3|hiphop|1990–|Samples soul · boom bap · texte|IAM;Suprême NTM;MC Solaar|De Marseille au 93, le deuxième marché rap du monde.|djbw
manouche|Jazz manouche|FR|Samois-sur-Seine|2.75,48.45|jazz|1934–|Guitare à pompe · violon · contrebasse|Django Reinhardt;Stéphane Grappelli;Biréli Lagrène|Le swing tsigane du Quintette du Hot Club de France.|acoustic
musette|Bal musette|FR|Paris|2.38,48.85|roots|1900–1960|Accordéon · valse · java|Gus Viseur;Tony Murena;Jo Privat|L'accordéon des guinguettes.|elder
coldwave|Cold wave|FR|Paris|2.36,48.84|rock|1979–1986|Boîte à rythmes · basse froide · synthé|Marquis de Sade;Asylum Party;Trisomie 21|La new wave française, sombre et minimaliste.|amp
zouk|Zouk|FR|Pointe-à-Pitre|-61.53,16.24|latin|1980–|Gwoka · synthés · tempo chaloupé|Kassav';Jocelyne Béroard;Zouk Machine|Né aux Antilles avec Kassav'.|palm
maloya|Maloya|FR|Saint-Denis (La Réunion)|55.45,-20.88|roots|—|Roulèr · kayamb · chant|Danyèl Waro;Firmin Viry;Christine Salem|Le blues des esclaves de La Réunion.|framedrum
ukrock|Rock britannique|UK|Londres|-0.12,51.5|rock|1963–2005|Guitares · invasion britannique|The Kinks;The Rolling Stones;David Bowie|De la British Invasion à la glam.|eguitar
ukelectro|Rave & électro|UK|Manchester|-2.24,53.48|electro|1988–2010|Acid house · 303 · rave|808 State;The Chemical Brothers;Orbital|Le Second Summer of Love et l'Haçienda.|bluestage
ukgarage|UK Garage & grime|UK|Londres sud|-0.1,51.45|hiphop|1996–2020|2-step · basses · MC|Artful Dodger;MJ Cole;Craig David|Le garage décalé du sud de Londres.|mixer
britpop|Britpop|UK|Londres|-0.14,51.52|rock|1993–1998|Guitares jangle · refrains · héritage Beatles|Blur;Oasis;Pulp|La réponse britannique au grunge.|concert
punkuk|Punk britannique|UK|Londres|-0.16,51.51|rock|1976–1980|Trois accords · urgence · DIY|The Clash;Sex Pistols;Buzzcocks|1976 : trois accords et une révolte.|amp
postpunk|Post-punk mancunien|UK|Manchester|-2.25,53.47|rock|1978–1985|Basse en avant · froideur · réverb|Joy Division;The Fall;Magazine|Factory Records et la ville grise.|smoky
grime|Grime|UK|Londres Est|-0.03,51.53|hiphop|2002–|140 BPM · basses carrées · flow rapide|Dizzee Rascal;Wiley;Skepta|Né sur les radios pirates de l'East London.|crowd
dnb|Drum'n'bass|UK|Bristol|-2.59,51.45|electro|1993–|Breakbeats 170 BPM · sub-basse|Roni Size;Goldie;LTJ Bukem|Le jungle devenu art, à Bristol et Londres.|dj
triphop|Trip-hop|UK|Bristol|-2.6,51.46|electro|1991–|Breaks lents · samples · voix soul|Massive Attack;Portishead;Tricky|Le son ralenti et brumeux de Bristol.|smoky
dubstep|Dubstep|UK|Croydon|-0.1,51.37|electro|2002–|Demi-tempo · sub-basse · 140 BPM|Skream;Burial;Benga|Né autour d'un disquaire de Croydon.|bluestage
idm|IDM|UK|Sheffield|-1.47,53.38|electro|1992–|Rythmes complexes · mélodies · Warp|Aphex Twin;Autechre;Boards of Canada|L'électronique d'écoute du label Warp.|synth
northernsoul|Northern soul|UK|Wigan|-2.63,53.55|soul|1968–1981|45 tours soul rares · danse athlétique|Dobie Gray;Frank Wilson;Gloria Jones|Les all-nighters de Wigan sur de la soul américaine oubliée.|vinyl
twotone|2 Tone ska|UK|Coventry|-1.51,52.41|roots|1979–1984|Skank · cuivres · énergie punk|The Specials;The Selecter;Madness|Ska jamaïcain et punk, dans les Midlands.|brass
nwobhm|Heavy metal britannique|UK|Birmingham|-1.9,52.48|rock|1970–|Riffs lourds · guitares jumelles|Black Sabbath;Judas Priest;Iron Maiden|Le métal est né dans les usines de Birmingham.|amp
shoegaze|Shoegaze|UK|Oxford|-1.26,51.75|rock|1988–1995|Murs de guitares · voix noyées|My Bloody Valentine;Slowdive;Ride|Les yeux rivés sur les pédales d'effets.|psych
britfolk|Folk britannique|UK|Londres|-0.18,51.49|roots|1965–|Guitare picking · ballades anciennes|Nick Drake;Fairport Convention;Pentangle|Le revival folk de Londres.|acoustic
asianunder|Asian underground|UK|Londres|-0.05,51.52|electro|1995–|Tabla · drum'n'bass · dub|Talvin Singh;Nitin Sawhney;Asian Dub Foundation|La diaspora sud-asiatique sur les platines londoniennes.|midi
welsh|Rock gallois|UK|Cardiff|-3.18,51.48|rock|1990–|Guitares · psyché · gallois|Super Furry Animals;Manic Street Preachers;Gorky's Zygotic Mynci|Le Cool Cymru des années 90.|concert
glasgow|Indie de Glasgow|UK|Glasgow|-4.25,55.86|rock|1980–|Guitares claires · mélancolie|Orange Juice;Belle and Sebastian;Teenage Fanclub|Pop à guitares écossaise.|pub
irishtrad|Musique traditionnelle irlandaise|IE|Doolin|-9.38,53.02|roots|—|Fiddle · uilleann pipes · bodhrán|The Chieftains;The Dubliners;Planxty|Les sessions de pub, du reel au jig.|pub
krautrock|Krautrock & Berlin|DE|Berlin|13.4,52.52|electro|1969–1982|Motorik · synthés · répétition|Kraftwerk;Can;Neu!|L'Allemagne de l'Ouest réinvente le rock par la machine.|synth
technode|Techno de Berlin|DE|Berlin|13.43,52.5|electro|1989–|Kick 4/4 · minimalisme · hangar|Basic Channel;Ellen Allien;Paul Kalkbrenner|La techno de l'après-Mur, de Tresor au Berghain.|bluestage
ndw|Neue Deutsche Welle|DE|Düsseldorf|6.78,51.23|rock|1979–1985|Synthés · post-punk · allemand|Nena;DAF;Ideal|La new wave chantée en allemand.|synth
schlager|Schlager|DE|Cologne|6.96,50.94|pop|1950–|Refrains · orchestre · fête|Udo Jürgens;Roland Kaiser;Helene Fischer|La variété allemande des fêtes populaires.|confetti
eurodance|Eurodance|DE|Francfort|8.68,50.11|electro|1990–1998|Kick · rap · refrain chanté|Snap!;Culture Beat;La Bouche|Le hit-parade européen des années 90.|crowd
gabber|Gabber|NL|Rotterdam|4.48,51.92|electro|1992–|Kick distordu · 180 BPM|Neophyte;Rotterdam Terror Corps;Paul Elstak|Le hardcore techno de Rotterdam.|crowd
trancenl|Trance néerlandaise|NL|Amsterdam|4.9,52.37|electro|1995–|Arpèges · montées · 138 BPM|Tiësto;Armin van Buuren;Ferry Corsten|Les stades remplis de trance.|confetti
newbeat|New beat|BE|Anvers|4.4,51.22|electro|1987–1990|EBM ralenti · samples|Lords of Acid;Confetti's;A Split Second|Un 45 tours joué trop lentement lance un genre.|bluestage
swisselectro|Électro suisse|CH|Zurich|8.54,47.37|electro|1979–|Synthés · humour · industriel|Yello;Grauzone;The Young Gods|De Yello aux Young Gods.|synth
austropop|Austropop|AT|Vienne|16.37,48.21|pop|1970–|Pop en dialecte viennois|Falco;Wolfgang Ambros;Rainhard Fendrich|La pop chantée en viennois.|stage
viennadub|Downtempo viennois|AT|Vienne|16.36,48.2|electro|1993–|Dub · breaks lents · jazz|Kruder & Dorfmeister;Parov Stelar;Waldeck|Le son feutré de Vienne.|hifi
italia|Italie : cinéma & cantautori|IT|Rome|12.5,41.9|pop|1960–1985|Orchestre · basse groove · chœurs|Ennio Morricone;Piero Umiliani;Mina|Les studios de Cinecittà et les grandes voix.|orchestra
canzone|Canzone d'autore|IT|Gênes|8.93,44.41|pop|1960–|Guitare · texte · orchestre|Fabrizio De André;Lucio Battisti;Paolo Conte|Les cantautori de l'école génoise.|acoustic
progit|Rock progressif italien|IT|Milan|9.19,45.46|rock|1970–1978|Mellotron · claviers · suites|PFM;Banco del Mutuo Soccorso;Goblin|L'Italie, deuxième patrie du prog.|synth
italodisco|Italo disco|IT|Milan|9.2,45.47|electro|1978–1988|Vocoder · arpèges · anglais approximatif|Giorgio Moroder;Gazebo;Righeira|La disco synthétique italienne.|disco
napoli|Chanson napolitaine|IT|Naples|14.25,40.85|roots|1850–|Mandoline · voix lyrique|Roberto Murolo;Renato Carosone;Pino Daniele|De O sole mio au blues napolitain.|elder
tarantella|Tarantelle|IT|Lecce|18.17,40.35|roots|—|Tambourin · 6/8 · transe|Canzoniere Grecanico Salentino;Officina Zoè;Antonio Infantino|La danse-transe des Pouilles.|framedrum
flamenco|Flamenco & pop espagnole|ES|Séville|-5.98,37.39|roots|1973–|Guitare · palmas · cante jondo|Paco de Lucía;Camarón de la Isla;Lole y Manuel|Le flamenco moderne, de Séville au monde.|acoustic
rumbacat|Rumba catalane|ES|Barcelone|2.17,41.39|latin|1960–|Ventilador · palmas · guitare|Peret;El Pescaílla;Los Manolos|La rumba gitane de Barcelone.|acoustic
movida|La Movida|ES|Madrid|-3.7,40.42|rock|1978–1988|New wave · pop · provocation|Alaska y Dinarama;Radio Futura;Nacha Pop|Madrid après Franco.|confetti
galicia|Musique galicienne|ES|Saint-Jacques-de-Compostelle|-8.54,42.88|roots|—|Gaita · pandeireta · voix|Carlos Núñez;Milladoiro;Mercedes Peón|La cornemuse de Galice.|elder
fado|Fado|PT|Lisbonne|-9.14,38.72|roots|1820–|Guitarra portuguesa · saudade|Amália Rodrigues;Carlos do Carmo;Mariza|Le chant de la saudade, d'Alfama au monde.|guitarman
rebetiko|Rebetiko|GR|Le Pirée|23.65,37.94|roots|1920–1955|Bouzouki · baglamas · zeibekiko|Markos Vamvakaris;Rosa Eskenazi;Vassilis Tsitsanis|Le blues des réfugiés du Pirée.|acoustic
entechno|Éntechno|GR|Athènes|23.73,37.98|pop|1960–|Bouzouki · orchestre · poésie|Mikis Theodorakis;Manos Hadjidakis;Maria Farantouri|La chanson grecque savante.|orchestra
nordic|Pop suédoise|SE|Stockholm|18.07,59.33|pop|1974–|Mélodies · production nette|ABBA;Roxette;Robyn|La fabrique à tubes de Stockholm.|confetti
melodeath|Death mélodique|SE|Göteborg|11.97,57.71|rock|1993–|Guitares harmonisées · growl|At the Gates;In Flames;Dark Tranquillity|Le son de Göteborg.|amp
blackmetal|Black metal norvégien|NO|Oslo|10.75,59.91|rock|1991–|Trémolo · blast beat · lo-fi|Darkthrone;Mayhem;Emperor|La deuxième vague, en Norvège.|smoky
ecmjazz|Jazz nordique|NO|Oslo|10.72,59.92|jazz|1970–|Espace · réverbération · sax lyrique|Jan Garbarek;Terje Rypdal;Nils Petter Molvær|Le son ECM, froid et lumineux.|sax2
spacedisco|Space disco|NO|Oslo|10.76,59.93|electro|2003–|Arpèges · basse disco · cosmique|Lindstrøm;Todd Terje;Prins Thomas|La disco cosmique norvégienne.|disco
bergen|Bergen Wave|NO|Bergen|5.32,60.39|electro|1999–|Downtempo · folk doux|Röyksopp;Kings of Convenience;Annie|La scène de Bergen.|hifi
danishindie|Indie danois|DK|Copenhague|12.57,55.68|rock|1995–|Guitares · ambiance · voix aériennes|Mew;Efterklang;Kashmir|La pop atmosphérique danoise.|concert
suomirock|Rock finlandais|FI|Helsinki|24.94,60.17|rock|1980–|Guitares · mélancolie|Hanoi Rocks;HIM;Eppu Normaali|Le rock du pays aux mille lacs.|eguitar
fintango|Tango finlandais|FI|Seinäjoki|22.84,62.79|roots|1940–|Accordéon · mode mineur|Olavi Virta;Reijo Taipale;Eino Grön|Le tango en mineur des pistes de danse finlandaises.|elder
iceland|Islande : post-rock & brume|IS|Reykjavik|-21.9,64.14|electro|1987–|Cordes · réverb · voix falsetto|Björk;Sigur Rós;Múm|L'île de Björk et Sigur Rós.|synth
estonia|Minimalisme sacré|EE|Tallinn|24.75,59.44|art|1976–|Tintinnabuli · chœur · silence|Arvo Pärt;Veljo Tormis;Erkki-Sven Tüür|Le style tintinnabuli d'Arvo Pärt.|orchestra
latvia|Pop lettone|LV|Riga|24.1,56.95|pop|1970–|Ballades · rock|Raimonds Pauls;Prāta Vētra;Laima Vaikule|De Raimonds Pauls à Brainstorm.|stage
vilnius|Free jazz de Vilnius|LT|Vilnius|25.28,54.69|jazz|1971–|Free · humour · polyinstrumentisme|Ganelin Trio;Vladimir Tarasov;Petras Vyšniauskas|Le free jazz soviétique le plus audacieux.|cymbal
polishjazz|Jazz polonais|PL|Varsovie|21.01,52.23|jazz|1956–|Lyrisme slave · trompette|Krzysztof Komeda;Tomasz Stańko;Zbigniew Namysłowski|De Komeda à Stańko.|trumpet
discopolo|Disco polo|PL|Białystok|23.16,53.13|pop|1990–|Synthés · refrains festifs|Akcent;Boys;Weekend|La disco des mariages polonais.|confetti
prague|Underground de Prague|CZ|Prague|14.42,50.08|rock|1968–1989|Rock psyché · dissidence|The Plastic People of the Universe;DG 307;Jazz Q|La musique interdite sous la normalisation.|psych
czpop|Pop tchécoslovaque|CZ|Prague|14.44,50.07|pop|1960–|Orchestre · beat|Karel Gott;Helena Vondráčková;Olympic|Karel Gott, la voix d'or de Prague.|stage
slovpop|Pop slovaque|SK|Bratislava|17.11,48.15|pop|1970–|Rock · ballades|Elán;Marika Gombitová;Miroslav Žbirka|Les tubes de Bratislava.|concert
tanchaz|Táncház hongrois|HU|Budapest|19.04,47.5|roots|1972–|Violon · cymbalum · danse|Muzsikás;Márta Sebestyén;Kálmán Balogh|Le renouveau folk des maisons de la danse.|violin
hubeat|Beat hongrois|HU|Budapest|19.06,47.49|rock|1962–|Orgue · guitares · prog|Omega;Locomotiv GT;Illés|Le rock de l'Est le plus célèbre.|psych
lautari|Lăutari roumains|RO|Clejani|25.7,44.32|roots|—|Violon · cymbalum · tempo fou|Taraf de Haïdouks;Fanfare Ciocărlia;Mahala Rai Banda|Les musiciens tsiganes de Valachie.|brass
rominimal|Minimal roumaine|RO|Bucarest|26.1,44.43|electro|2005–|Micro-house · grooves longs|Rhadoo;Petre Inspirescu;Raresh|La house minimale de Bucarest.|dj
bgvoices|Polyphonies bulgares|BG|Sofia|23.32,42.7|roots|—|Voix diaphoniques · rythmes asymétriques|Le Mystère des Voix Bulgares;Ivo Papasov;Valya Balkanska|Les voix des montagnes bulgares.|elder
chalga|Chalga|BG|Plovdiv|24.75,42.15|pop|1990–|Pop-folk · synthés orientaux|Azis;Gloria;Preslava|La pop-folk balkanique bulgare.|confetti
turbofolk|Turbo-folk|RS|Belgrade|20.46,44.82|pop|1990–|Folk balkanique · dance|Ceca;Lepa Brena;Dragana Mirković|Folk et dance, dans la Yougoslavie qui éclate.|crowd
guca|Fanfares serbes|RS|Guča|20.23,43.78|roots|1961–|Trompettes · tuba · kolo|Boban Marković;Goran Bregović;Fejat Sejdić|Le festival de trompettes de Guča.|brass
klapa|Klapa|HR|Split|16.44,43.51|roots|—|Chœur a cappella · Dalmatie|Klapa Cambi;Klapa Intrade;Oliver Dragojević|Le chant des ports dalmates.|elder
laibach|Industriel slovène|SI|Trbovlje|15.05,46.15|rock|1980–|Martial · industriel · ironie|Laibach;Borghesia;Pankrti|L'avant-garde de Laibach.|amp
sevdah|Sevdalinka|BA|Sarajevo|18.41,43.86|roots|—|Saz · accordéon · mélancolie|Safet Isović;Himzo Polovina;Damir Imamović|Le blues de Bosnie.|acoustic
skopje|Musique rom de Skopje|MK|Skopje|21.43,42.0|roots|—|Clarinette · darbouka · voix|Esma Redžepova;Ferus Mustafov;Toše Proeski|Esma, reine de la musique rom.|brass
isopoly|Iso-polyphonie|AL|Gjirokastër|20.14,40.08|roots|—|Bourdon · voix polyphoniques|Ensemble Shqiponjat;Saz'iso;Eli Fara|Le chant polyphonique du sud de l'Albanie.|elder
kyiv|Scène de Kyiv|UA|Kyiv|30.52,50.45|rock|1994–|Folk · rock · ethno-chaos|Okean Elzy;DakhaBrakha;Go_A|De Okean Elzy à DakhaBrakha.|concert
minsk|Post-punk de Minsk|BY|Minsk|27.56,53.9|rock|2008–|Boîte à rythmes · basse froide|Molchat Doma;Super Besse;Lyapis Trubetskoy|La cold wave d'Europe de l'Est.|smoky
moldova|Pop moldave|MD|Chișinău|28.86,47.01|pop|2000–|Eurodance · fanfare|O-Zone;Zdob și Zdub;SunStroke Project|Dragostea din tei et la fanfare rock.|confetti
usjazz|Jazz|US|New York|-73.96,40.8|jazz|1950–1975|Hard bop · modal · Blue Note|Miles Davis;John Coltrane;Art Blakey|L'âge d'or de Blue Note et du Village Vanguard.|sax
hiphop|Hip-Hop|US|Bronx|-73.88,40.85|hiphop|1986–2000|Breakbeats · samples · MC|Public Enemy;A Tribe Called Quest;Nas|L'âge d'or du rap new-yorkais.|turntable
soul|Soul & R&B|US|Detroit|-83.05,42.33|soul|1962–1980|Basse Motown · cordes · chœurs|Marvin Gaye;Stevie Wonder;Aretha Franklin|Motown, la fabrique à tubes de Detroit.|stereo
blues|Blues|US|Chicago|-87.63,41.88|roots|1940–1970|Guitare électrique · harmonica · 12 mesures|Muddy Waters;Howlin' Wolf;B.B. King|Le blues du Delta branché à Chicago.|bluesbokeh
funk|Funk|US|Dayton|-84.19,39.76|soul|1967–1982|Basse slap · cuivres · le « one »|James Brown;Parliament;Ohio Players|Tout sur le premier temps.|band
usrock|Rock américain|US|Los Angeles|-118.25,34.05|rock|1966–2000|Guitares · Laurel Canyon · stades|The Doors;Fleetwood Mac;Eagles|Du Sunset Strip aux stades.|eguitar
bebop|Bebop|US|New York (52e rue)|-73.98,40.76|jazz|1944–1955|Tempos rapides · harmonies denses|Charlie Parker;Dizzy Gillespie;Thelonious Monk|Le jazz devient musique d'art.|trumpet
nola|Jazz de La Nouvelle-Orléans|US|La Nouvelle-Orléans|-90.07,29.95|jazz|1910–|Polyphonie · brass band · second line|Louis Armstrong;Jelly Roll Morton;Sidney Bechet|Le berceau du jazz.|brass
freejazz|Free jazz|US|New York|-73.99,40.73|jazz|1959–|Improvisation libre · cri|Ornette Coleman;Albert Ayler;Cecil Taylor|Le jazz sans grille.|sax2
spiritual|Spiritual jazz|US|Los Angeles|-118.3,34.02|jazz|1965–|Modal · harpe · transe|Pharoah Sanders;Alice Coltrane;Sun Ra|Le jazz comme quête spirituelle.|jazzroom
memphis|Soul de Memphis|US|Memphis|-90.05,35.15|soul|1961–1975|Cuivres Stax · orgue Hammond|Otis Redding;Al Green;Booker T. & the M.G.'s|Stax et Hi Records, la soul du Sud.|stereo
phillysoul|Philly soul|US|Philadelphie|-75.16,39.95|soul|1968–1980|Cordes · hi-hat · arrangements|The O'Jays;Harold Melvin & the Blue Notes;MFSB|Le son soyeux de Philadelphie.|hifi
disco|Disco|US|New York|-73.99,40.75|soul|1974–1981|Four-on-the-floor · cordes · basse octave|Chic;Donna Summer;Sylvester|Des clubs gays et noirs au Studio 54.|disco
gospel|Gospel|US|Chicago|-87.65,41.85|soul|1930–|Chœurs · orgue · question-réponse|Mahalia Jackson;The Staple Singers;Sister Rosetta Tharpe|La musique d'église qui a engendré la soul.|crowd
gogo|Go-go|US|Washington|-77.04,38.9|soul|1975–|Percussions · conga · appel-réponse|Chuck Brown;Trouble Funk;Rare Essence|Le funk sans fin de Washington.|band
doowop|Doo-wop|US|New York|-73.94,40.81|soul|1950–1963|Harmonies vocales · onomatopées|The Platters;The Drifters;Frankie Lymon & the Teenagers|Les harmonies des coins de rue.|stereo
detroittechno|Techno de Detroit|US|Detroit|-83.04,42.35|electro|1985–|TR-909 · nappes · futurisme|Juan Atkins;Derrick May;Jeff Mills|La techno est née à Detroit.|synth
chicagohouse|House de Chicago|US|Chicago|-87.62,41.89|electro|1984–|Kick 4/4 · piano · TR-808|Frankie Knuckles;Larry Heard;Marshall Jefferson|Née au Warehouse de Chicago.|dj
westcoast|Rap West Coast|US|Los Angeles|-118.24,34.0|hiphop|1986–|G-funk · synthés · basse|Dr. Dre;Snoop Dogg;Kendrick Lamar|Le G-funk et Compton.|palm
southrap|Rap du Sud|US|Atlanta|-84.39,33.75|hiphop|1992–|808 · trap · hi-hats|OutKast;T.I.;Future|Atlanta, capitale du rap moderne.|hands
newjack|New jack swing|US|New York|-73.95,40.78|soul|1987–1995|Swing beat · voix R&B|Guy;Bobby Brown;TLC|Le R&B rencontre le hip-hop.|disco
grunge|Grunge|US|Seattle|-122.33,47.61|rock|1988–1996|Fuzz · calme/fort|Nirvana;Soundgarden;Pearl Jam|Le son Sub Pop de Seattle.|amp
nypunk|Punk new-yorkais|US|New York (CBGB)|-73.99,40.72|rock|1974–1980|Énergie brute · art|Ramones;Television;Talking Heads|La scène du CBGB.|smoky
dchc|Hardcore de Washington|US|Washington|-77.02,38.91|rock|1980–|Vitesse · éthique DIY|Minor Threat;Bad Brains;Fugazi|Dischord Records et le straight edge.|concert
sfpsych|Psychédélisme de San Francisco|US|San Francisco|-122.42,37.77|rock|1965–1970|Jams · fuzz · light shows|Grateful Dead;Jefferson Airplane;Santana|Le Summer of Love.|psych
surf|Surf rock|US|Huntington Beach|-118.0,33.66|rock|1961–1966|Réverb à ressort · trémolo|Dick Dale;The Ventures;The Beach Boys|La vague californienne.|palm
yacht|Yacht rock|US|Los Angeles|-118.4,34.0|pop|1976–1984|Fender Rhodes · harmonies · studio|Steely Dan;Michael McDonald;Toto|Le soft rock léché de Los Angeles.|hifi
rockabilly|Rockabilly|US|Memphis|-90.03,35.14|rock|1954–1960|Contrebasse slap · guitare twang|Elvis Presley;Carl Perkins;Jerry Lee Lewis|Le rock'n'roll des studios Sun.|guitarman
country|Country|US|Nashville|-86.78,36.16|roots|1920–|Pedal steel · fiddle · récit|Johnny Cash;Dolly Parton;Hank Williams|Les histoires du Sud, depuis Nashville.|cowboy
bluegrass|Bluegrass|US|Kentucky|-84.5,38.0|roots|1945–|Banjo · mandoline · harmonies|Bill Monroe;Flatt & Scruggs;Alison Krauss|Le folk virtuose des Appalaches.|acoustic
cajun|Cajun & zydeco|US|Lafayette|-92.02,30.22|roots|—|Accordéon · fiddle · frottoir|Clifton Chenier;Boozoo Chavis;BeauSoleil|Le français de Louisiane en musique.|elder
tejano|Tejano|US|San Antonio|-98.49,29.42|latin|1950–|Accordéon · bajo sexto · cumbia|Selena;Flaco Jiménez;Little Joe|La musique des Texans d'origine mexicaine.|saxmx
salsa|Salsa|US|New York (Fania)|-73.94,40.79|latin|1967–|Clave · cuivres · piano montuno|Héctor Lavoe;Willie Colón;Celia Cruz|Fania Records et le Spanish Harlem.|brass
slackkey|Slack-key hawaïen|US|Honolulu|-157.86,21.31|roots|—|Guitare open tuning · ukulélé|Gabby Pahinui;Israel Kamakawiwoʻole;Keola Beamer|Les guitares accordées d'Hawaï.|palm
canfolk|Folk canadien|CA|Toronto|-79.38,43.65|roots|1960–|Guitare acoustique · songwriting|Joni Mitchell;Neil Young;Gordon Lightfoot|Les auteurs-compositeurs canadiens.|acoustic
quebec|Chanson québécoise|CA|Montréal|-73.57,45.5|pop|1960–|Chansonniers · folk · rock|Félix Leclerc;Robert Charlebois;Harmonium|La chanson francophone d'Amérique.|guitarman
toronto|Son de Toronto|CA|Toronto|-79.4,43.66|hiphop|2010–|R&B sombre · basses|The Weeknd;Drake;PartyNextDoor|Le R&B nocturne de Toronto.|bluestage
inuit|Chant de gorge inuit|CA|Iqaluit|-68.52,63.75|roots|—|Katajjaq · souffle · duo|Tanya Tagaq;Elisapie;The Jerry Cans|Le katajjaq, jeu vocal inuit.|framedrum
mariachi|Mariachi|MX|Guadalajara|-103.35,20.67|latin|1900–|Trompettes · vihuela · violons|Vicente Fernández;Mariachi Vargas de Tecalitlán;Lola Beltrán|L'emblème musical du Jalisco.|brass
norteno|Norteño|MX|Monterrey|-100.31,25.67|latin|1920–|Accordéon · bajo sexto · polka|Los Tigres del Norte;Ramón Ayala;Los Alegres de Terán|L'accordéon du nord du Mexique.|saxmx
bolero|Boléro mexicain|MX|Mexico|-99.13,19.43|latin|1940–|Trio de guitares · requinto|Trío Los Panchos;Agustín Lara;Javier Solís|La ballade romantique des trios.|guitarman
jarocho|Son jarocho|MX|Veracruz|-96.13,19.17|roots|—|Jarana · harpe · zapateado|Son de Madera;Los Cojolites;Graciana Silva|La musique des fandangos de Veracruz.|acoustic
punta|Punta garifuna|BZ|Dangriga|-88.22,16.97|latin|1980–|Tambours garifuna · voix|Andy Palacio;Pen Cayetano;Aurelio Martínez|La culture garifuna de la côte caraïbe.|drums
nicaragua|Chanson nicaraguayenne|NI|Managua|-86.25,12.13|roots|1970–|Guitare · marimba · engagement|Carlos Mejía Godoy;Luis Enrique Mejía Godoy;Katia Cardenal|Les chansons de la révolution sandiniste.|acoustic
panama|Reggae en español|PA|Panama|-79.52,8.98|latin|1985–|Dancehall · espagnol|El General;Nando Boom;Renato|L'ancêtre panaméen du reggaeton.|crowd
son|Son cubain|CU|Santiago de Cuba|-75.82,20.02|latin|1900–|Tres · clave · bongo|Trío Matamoros;Compay Segundo;Arsenio Rodríguez|La racine de la salsa.|guitarman
mambo|Mambo & cha-cha-cha|CU|La Havane|-82.37,23.13|latin|1940–|Grand orchestre · cuivres · piano montuno|Pérez Prado;Benny Moré;Orquesta Aragón|Les orchestres de La Havane.|brass
afrocuban|Jazz afro-cubain|CU|La Havane|-82.36,23.12|jazz|1947–|Clave · congas · harmonies bop|Irakere;Chucho Valdés;Machito|Le jazz rencontre les tambours cubains.|drums2
rumbacuba|Rumba cubaine|CU|Matanzas|-81.58,23.04|afro|—|Tambours · claves · chant|Los Muñequitos de Matanzas;Los Papines;Yoruba Andabo|Rumba de rue, guaguancó et columbia.|drums
reggae|Reggae & dub|JM|Kingston|-76.79,17.99|roots|1968–1985|Contretemps · basse lourde · écho|Bob Marley & the Wailers;Lee \"Scratch\" Perry;Burning Spear|Studio One, Black Ark et la planète reggae.|turntable
ska|Ska|JM|Kingston|-76.8,18.01|roots|1959–1966|Contretemps · cuivres · shuffle|The Skatalites;Prince Buster;Desmond Dekker|La Jamaïque de l'indépendance.|brass
rocksteady|Rocksteady|JM|Kingston|-76.78,18.0|soul|1966–1968|Tempo ralenti · harmonies vocales|Alton Ellis;The Paragons;Ken Boothe|La pause soul entre ska et reggae.|stereo
dancehall|Dancehall|JM|Kingston|-76.77,18.02|hiphop|1980–|Riddims numériques · toasting|Yellowman;Shabba Ranks;Vybz Kartel|Le sound system devient numérique.|crowd
kompa|Kompa|HT|Port-au-Prince|-72.34,18.54|latin|1955–|Guitare · cuivres · tambour|Tabou Combo;Nemours Jean-Baptiste;T-Vice|La danse nationale d'Haïti.|brass
rasin|Mizik rasin|HT|Port-au-Prince|-72.32,18.53|roots|1987–|Tambours vodou · rock|Boukman Eksperyans;Boukan Ginen;RAM|Le vodou électrifié.|drums
merengue|Merengue|DO|Saint-Domingue|-69.93,18.48|latin|1930–|Tambora · güira · accordéon|Johnny Ventura;Wilfrido Vargas;Juan Luis Guerra|Le rythme national dominicain.|brass
bachata|Bachata|DO|Santiago de los Caballeros|-70.7,19.45|latin|1960–|Guitare requinto · romance|Aventura;Romeo Santos;Antony Santos|La guitare des quartiers populaires.|guitarman
reggaeton|Reggaeton|PR|San Juan|-66.1,18.47|latin|1995–|Dembow · 808 · flow|Daddy Yankee;Tego Calderón;Bad Bunny|Le perreo de San Juan.|hands
calypso|Calypso|TT|Port of Spain|-61.51,10.66|latin|1900–|Steelpan · commentaire social|Mighty Sparrow;Lord Kitchener;Calypso Rose|Le carnaval de Trinidad.|palm
soca|Soca|TT|Port of Spain|-61.5,10.65|latin|1975–|Calypso accéléré · synthés|Lord Shorty;Machel Montano;Destra Garcia|L'âme du calypso, en plus vite.|confetti
cumbia|Cumbia & Caraïbes|CO|Barranquilla|-74.8,10.96|roots|1960–|Accordéon · gaita · guacharaca|Lucho Bermúdez;Andrés Landero;Totó la Momposina|La côte caraïbe colombienne.|drums2
champeta|Champeta|CO|Carthagène|-75.51,10.39|afro|1980–|Guitares soukous · sound system picó|Charles King;Mr. Black;Viviano Torres|L'Afrique dans les picós de Carthagène.|crowd
vallenato|Vallenato|CO|Valledupar|-73.25,10.46|latin|1940–|Accordéon · caja · guacharaca|Alejo Durán;Diomedes Díaz;Carlos Vives|Les chroniques chantées de la Guajira.|saxmx
salsacali|Salsa colombienne|CO|Cali|-76.53,3.45|latin|1970–|Salsa rapide · cuivres|Grupo Niche;Joe Arroyo;Fruko y sus Tesos|Cali, capitale mondiale de la salsa.|brass
joropo|Joropo|VE|San Fernando de Apure|-67.47,7.89|roots|—|Harpe llanera · cuatro · maracas|Simón Díaz;Reynaldo Armas;Cecilia Todd|La musique des plaines du Venezuela.|acoustic
pasillo|Pasillo|EC|Quito|-78.47,-0.18|roots|—|Guitare · requinto · valse lente|Julio Jaramillo;Carlota Jaramillo;Hermanos Miño Naranjo|La valse mélancolique des Andes.|guitarman
chicha|Chicha|PE|Lima|-77.04,-12.05|latin|1965–|Guitares psychés · cumbia andine|Los Destellos;Los Mirlos;Juaneco y su Combo|La cumbia psychédélique péruvienne.|psych
afroperu|Musique afro-péruvienne|PE|Chincha|-76.13,-13.42|afro|1950–|Cajón · guitare · festejo|Susana Baca;Chabuca Granda;Perú Negro|Le cajón et les rythmes de la côte.|drums
andean|Musique andine|BO|La Paz|-68.15,-16.5|roots|—|Charango · quena · zampoña|Los Kjarkas;Savia Andina;Ernesto Cavour|Les flûtes et charangos de l'Altiplano.|elder
nuevacancion|Nueva canción|CL|Santiago|-70.65,-33.45|roots|1965–1973|Guitare · quena · engagement|Víctor Jara;Violeta Parra;Inti-Illimani|La chanson engagée avant 1973.|acoustic
argentina|Tango & rock argentin|AR|Buenos Aires|-58.38,-34.6|rock|1960–2000|Bandonéon · guitares · poésie|Astor Piazzolla;Charly García;Luis Alberto Spinetta|Du nuevo tango au rock nacional.|elder
folkarg|Folklore argentin|AR|Tucumán|-65.2,-26.82|roots|1940–|Bombo legüero · guitare · zamba|Mercedes Sosa;Atahualpa Yupanqui;Los Chalchaleros|Les zambas et chacareras du nord.|acoustic
rockarg|Rock nacional|AR|Buenos Aires|-58.42,-34.61|rock|1967–|Guitares · poésie · stades|Soda Stereo;Sui Generis;Los Redondos|Le rock chanté en espagnol.|concert
candombe|Candombe|UY|Montevideo|-56.16,-34.9|afro|—|Tambores chico, repique, piano|Rubén Rada;Jaime Roos;Eduardo Mateo|Les tambours afro-uruguayens.|drums
guarania|Guarania|PY|Asunción|-57.58,-25.28|roots|1925–|Harpe paraguayenne · tempo lent|Luis Alberto del Paraná;Los Paraguayos;Berta Rojas|La mélancolie de la harpe paraguayenne.|acoustic
bossa|Bossa Nova & MPB|BR|Rio de Janeiro|-43.2,-22.95|jazz|1958–1975|Guitare syncopée · voix murmurée|João Gilberto;Antônio Carlos Jobim;Elis Regina|La nouvelle vague d'Ipanema.|palm
tropicalia|Tropicália & samba-funk|BR|Salvador|-38.5,-12.97|soul|1967–1978|Psychédélisme · samba · fuzz|Caetano Veloso;Gilberto Gil;Os Mutantes|La révolution tropicaliste.|psych
samba|Samba|BR|Rio de Janeiro|-43.18,-22.91|latin|1917–|Surdo · cavaquinho · pandeiro|Cartola;Clara Nunes;Martinho da Vila|Le cœur du carnaval de Rio.|drums2
choro|Choro|BR|Rio de Janeiro|-43.19,-22.92|jazz|1870–|Flûte · cavaquinho · bandolim|Pixinguinha;Jacob do Bandolim;Waldir Azevedo|Le premier genre urbain du Brésil.|acoustic
forro|Forró|BR|Caruaru|-35.98,-8.28|roots|1940–|Accordéon · zabumba · triangle|Luiz Gonzaga;Jackson do Pandeiro;Dominguinhos|La fête du Nordeste.|elder
funkcarioca|Funk carioca|BR|Rio de Janeiro (favelas)|-43.25,-22.95|hiphop|1989–|Tamborzão · Volt Mix · MC|DJ Marlboro;MC Marcinho;Anitta|Les bailes des favelas.|hands
axe|Axé|BR|Salvador|-38.51,-12.98|latin|1985–|Samba-reggae · trio elétrico|Olodum;Daniela Mercury;Ivete Sangalo|Le carnaval de Bahia.|drums
mangue|Manguebeat|BR|Recife|-34.88,-8.05|rock|1991–|Maracatu · hip-hop · guitares|Chico Science & Nação Zumbi;Mundo Livre S/A;Mestre Ambrósio|Recife plante une antenne dans la mangrove.|drums2
sambasoul|Samba-soul|BR|Rio de Janeiro|-43.21,-22.96|soul|1969–1980|Funk · samba · cuivres|Jorge Ben;Tim Maia;Cassiano|La soul brésilienne.|band
afrobeat|Afrobeat & highlife|NG|Lagos|3.38,6.52|soul|1968–1985|Polyrythmies · cuivres · basse hypnotique|Fela Kuti;Tony Allen;Orlando Julius|Le Shrine de Fela à Lagos.|brass
afrobeats|Afrobeats|NG|Lagos|3.4,6.45|pop|2008–|Dancehall · highlife · 808|Burna Boy;Wizkid;Davido|La pop africaine qui remplit les stades.|confetti
juju|Jùjú|NG|Lagos|3.36,6.46|afro|1950–|Talking drum · guitares hawaïennes|King Sunny Adé;Ebenezer Obey;I.K. Dairo|La musique de fête yoruba.|drums
fuji|Fuji|NG|Ibadan|3.9,7.38|afro|1965–|Percussions · chant islamique yoruba|Sikiru Ayinde Barrister;Ayinla Kollington;K1 De Ultimate|Né des chants du ramadan.|framedrum
highlife|Highlife|GH|Accra|-0.19,5.6|afro|1920–|Guitares · cuivres · syncopes|E.T. Mensah;Ebo Taylor;Pat Thomas|La musique des bals d'Accra.|brass
hiplife|Hiplife|GH|Accra|-0.2,5.62|hiphop|1994–|Rap en twi · highlife|Reggie Rockstone;Sarkodie;Obrafour|Le highlife rencontre le rap.|crowd
mbalax|Mbalax|SN|Dakar|-17.45,14.69|afro|1970–|Sabar · tama · guitares|Youssou N'Dour;Omar Pene;Thione Seck|Les tambours sabar de Dakar.|drums
baobab|Rumba afro-cubaine de Dakar|SN|Dakar|-17.44,14.7|latin|1970–|Guitares · cuivres · son cubain|Orchestra Baobab;Star Band de Dakar;Xalam|Le son cubain revenu en Afrique.|brass
mali|Mali : blues du désert|ML|Bamako|-8,12.64|roots|1960–|Kora · ngoni · guitare touarègue|Ali Farka Touré;Toumani Diabaté;Tinariwen|Des griots mandingues au blues du Sahara.|silhouette
wassoulou|Wassoulou|ML|Bougouni|-7.48,11.42|afro|1980–|Kamalengoni · voix féminines|Oumou Sangaré;Nahawa Doumbia;Coumba Sidibé|Les chanteuses du sud du Mali.|framedrum
guinea|Orchestres guinéens|GN|Conakry|-13.68,9.64|afro|1960–|Guitares · cuivres · balafon|Bembeya Jazz National;Mory Kanté;Sona Diabaté|Les orchestres nationaux de Sékou Touré.|band
coupedecale|Coupé-décalé & zouglou|CI|Abidjan|-4.03,5.36|afro|1990–|Percussions électro · animation|DJ Arafat;Magic System;Douk Saga|La fête permanente d'Abidjan.|crowd
burkina|Orchestres voltaïques|BF|Ouagadougou|-1.53,12.37|afro|1960–|Guitares · cuivres|Volta Jazz;Amadou Balaké;Victor Démé|L'âge d'or de Ouagadougou.|band
tuareg|Guitare touarègue|NE|Agadez|7.99,16.97|afro|2000–|Guitare électrique · assouf|Bombino;Mdou Moctar;Group Inerane|Le blues des nomades d'Agadez.|silhouette
benin|Vodun funk|BJ|Cotonou|2.42,6.37|afro|1965–|Rythmes vodun · cuivres · funk|Orchestre Poly-Rythmo de Cotonou;Angélique Kidjo;Gnonnas Pedro|Le funk béninois.|brass
togo|Pop togolaise|TG|Lomé|1.23,6.13|afro|1970–|Guitares · voix|Bella Bellow;King Mensah;Jimi Hope|Bella Bellow, voix du Togo.|stage
makossa|Makossa|CM|Douala|9.7,4.05|afro|1960–|Basse chantante · guitares|Manu Dibango;Moni Bilé;Petit-Pays|Le groove de Douala.|sax2
bikutsi|Bikutsi|CM|Yaoundé|11.52,3.87|afro|1950–|Balafon · guitare · 6/8|Les Têtes Brûlées;Anne-Marie Nzié;K-Tino|La transe des Beti.|framedrum
gabon|Musique gabonaise|GA|Libreville|9.45,0.39|afro|1970–|Guitares · harpe ngombi|Pierre Akendengué;Patience Dabany;Oliver N'Goma|De la harpe ngombi à la rumba.|acoustic
rumbacongo|Rumba congolaise|CD|Kinshasa|15.31,-4.32|afro|1950–|Guitares sebene · voix|Franco & le TPOK Jazz;Tabu Ley Rochereau;Papa Wemba|La rumba de Kinshasa, patrimoine de l'Unesco.|band
congotronics|Congotronics|CD|Kinshasa|15.33,-4.33|afro|2004–|Likembé saturé · percussions|Konono Nº1;Kasai Allstars;Mbongwana Star|Les sanzas électrifiées de Kinshasa.|drums
brazza|Rumba de Brazzaville|CG|Brazzaville|15.28,-4.27|afro|1959–|Guitares · cuivres|Les Bantous de la Capitale;Extra Musica;Franklin Boukaka|L'autre rive du fleuve.|band
semba|Semba|AO|Luanda|13.23,-8.84|afro|1950–|Guitares · percussions|Bonga;Paulo Flores;Elias Dya Kimuezo|L'ancêtre de la samba et de la kizomba.|guitarman
kuduro|Kuduro|AO|Luanda|13.25,-8.83|electro|1996–|Beats rapides · danse acrobatique|Buraka Som Sistema;Os Lambas;Sebem|La rave de Luanda.|crowd
kwaito|Kwaito|ZA|Soweto|27.86,-26.27|electro|1993–|House ralentie · voix scandées|Arthur Mafokate;Mandoza;Bongo Maffin|La bande-son de la fin de l'apartheid.|mixer
amapiano|Amapiano|ZA|Pretoria|28.19,-25.75|electro|2015–|Log drum · piano · 112 BPM|Kabza De Small;DJ Maphorisa;Focalistic|La house des townships de Gauteng.|dj
gqom|Gqom|ZA|Durban|31.03,-29.86|electro|2012–|Kicks bruts · basses · sans mélodie|DJ Lag;Distruction Boyz;Babes Wodumo|L'électro brute de Durban.|bluestage
sajazz|Jazz sud-africain|ZA|Johannesburg|28.05,-26.2|jazz|1950–|Marabi · cuivres · mbaqanga|Hugh Masekela;Abdullah Ibrahim;Miriam Makeba|Le jazz contre l'apartheid.|trumpet
mbaqanga|Mbaqanga|ZA|Johannesburg|28.03,-26.21|afro|1960–|Basse bondissante · voix graves|Mahlathini and the Mahotella Queens;Soul Brothers;West Nkosi|Le jive des townships.|band
chimurenga|Chimurenga|ZW|Harare|31.05,-17.83|afro|1970–|Mbira · guitares|Thomas Mapfumo;Oliver Mtukudzi;Stella Chiweshe|La mbira électrifiée de la libération.|acoustic
zamrock|Zamrock|ZM|Lusaka|28.28,-15.42|rock|1972–1980|Fuzz · psyché|WITCH;Amanaz;Paul Ngozi|Le rock psyché zambien.|psych
marrabenta|Marrabenta|MZ|Maputo|32.58,-25.97|afro|1950–|Guitares · danse|Fany Mpfumo;Orchestra Marrabenta Star;Wazimbo|La danse de Maputo.|guitarman
salegy|Salegy|MG|Mahajanga|46.32,-15.72|afro|1970–|Accordéon · guitares · 6/8|Jaojoby;Rossy;Tarika|Le rythme effréné de Madagascar.|acoustic
sega|Séga|MU|Port-Louis|57.5,-20.16|roots|—|Ravanne · triangle · maravanne|Ti Frère;Kaya;Serge Lebrasse|La danse des esclaves de l'océan Indien.|palm
benga|Benga & pop kényane|KE|Nairobi|36.82,-1.29|afro|1960–|Guitares rapides · basse|D.O. Misiani;Them Mushrooms;Sauti Sol|Les guitares luo de Nairobi.|guitarman
taarab|Taarab|TZ|Zanzibar|39.2,-6.16|art|1900–|Qanun · oud · orchestre|Siti binti Saad;Bi Kidude;Culture Musical Club|L'orchestre swahili de Zanzibar.|orchestra
bongoflava|Bongo Flava|TZ|Dar es Salaam|39.28,-6.79|pop|1995–|R&B · hip-hop · swahili|Diamond Platnumz;Ali Kiba;Lady Jaydee|La pop swahilie.|confetti
kampala|Scène de Kampala|UG|Kampala|32.58,0.35|electro|2015–|Percussions acholi · électro|Nihiloxica;Otim Alpha;Eddy Kenzo|Le label Nyege Nyege et l'électro est-africaine.|bluestage
burundi|Tambours du Burundi|BI|Gitega|29.92,-3.43|afro|—|Grands tambours · chorégraphie|The Royal Drummers of Burundi;Khadja Nin;Kidum|Les tambours sacrés du royaume.|drums
ethiopiques|Éthio-jazz|ET|Addis-Abeba|38.75,9.03|jazz|1965–|Gammes qenet · cuivres · orgue|Mulatu Astatke;Mahmoud Ahmed;Alemayehu Eshete|Le swinging Addis des années 70.|sax
somalia|Pop somalienne|SO|Mogadiscio|45.34,2.04|pop|1970–|Funk · oud · claviers|Iftin Band;Dur-Dur Band;Maryam Mursal|Le funk de Mogadiscio.|stereo
sudan|Pop soudanaise|SD|Khartoum|32.53,15.59|afro|1940–|Oud · pentatonique · cuivres|Mohammed Wardi;Abdel Gadir Salim;Sharhabil Ahmed|Le groove pentatonique de Khartoum.|framedrum
gnawa|Gnawa|MA|Essaouira|-9.77,31.51|art|—|Guembri · qraqeb · transe|Mahmoud Guinia;Hamid El Kasri;Majid Bekkas|La transe des confréries.|framedrum
ghiwane|Folk marocain engagé|MA|Casablanca|-7.59,33.57|roots|1970–|Banjo · bendir · voix|Nass El Ghiwane;Jil Jilala;Lemchaheb|Les Rolling Stones de l'Afrique.|framedrum
rai|Raï|DZ|Oran|-0.63,35.7|pop|1930–|Derbouka · synthé · voix|Cheikha Rimitti;Khaled;Cheb Hasni|Le blues d'Oran.|stage
chaabi|Chaâbi algérois|DZ|Alger|3.06,36.75|roots|1920–|Mandole · banjo · derbouka|El Hadj M'Hamed El Anka;Dahmane El Harrachi;Amar Ezzahi|La chanson populaire de la Casbah.|elder
kabyle|Chanson kabyle|DZ|Tizi Ouzou|4.05,36.71|roots|1970–|Guitare · mandole · poésie|Idir;Lounès Matoub;Aït Menguellet|La poésie berbère chantée.|acoustic
oudtn|Oud tunisien|TN|Tunis|10.18,36.81|art|—|Oud · nay · malouf|Anouar Brahem;Dhafer Youssef;Lotfi Bouchnak|Du malouf au jazz modal.|framedrum
libya|Pop libyenne|LY|Tripoli|13.19,32.89|pop|1970–|Synthés · percussions|Ahmed Fakroun;Najib Alhoush;Mohamed Hassan|La pop libyenne des années 80.|synth
mauritania|Griots maures|MR|Nouakchott|-15.98,18.08|roots|—|Ardine · tidinit · voix|Dimi Mint Abba;Noura Mint Seymali;Malouma|Les griots du désert mauritanien.|silhouette
morna|Morna|CV|Mindelo|-24.99,16.89|roots|1900–|Cavaquinho · saudade|Cesária Évora;Bana;Mayra Andrade|Le blues créole du Cap-Vert.|guitarman
kora|Kora de Gambie|GM|Banjul|-16.58,13.45|roots|—|Kora · voix de griot|Foday Musa Suso;Jaliba Kuyateh;Sona Jobarteh|La harpe-luth mandingue.|acoustic
gumbe|Gumbé|GW|Bissau|-15.6,11.86|afro|1970–|Percussions · guitares|Super Mama Djombo;Nino Galissa;Manecas Costa|Le son de la Guinée-Bissau.|drums
palmwine|Palm-wine|SL|Freetown|-13.23,8.48|afro|1920–|Guitare · douceur|S.E. Rogie;Bai Kamara Jr.;Sierra Leone's Refugee All Stars|La guitare des bars de Freetown.|guitarman
aboriginal|Polyphonies aborigènes|AU|Yirrkala|136.89,-12.2|roots|—|Didgeridoo · bilma · chant|Yothu Yindi;Geoffrey Gurrumul Yunupingu;Archie Roach|Les chants de la Terre d'Arnhem.|silhouette
outback|Rock australien|AU|Melbourne|144.96,-37.81|rock|1974–|Guitares · pub rock|AC/DC;The Birthday Party;Nick Cave & the Bad Seeds|Du pub rock à la scène de Melbourne.|pub
ozpsych|Psyché australien|AU|Perth|115.86,-31.95|rock|2008–|Synthés · fuzz · phasing|Tame Impala;King Gizzard & the Lizard Wizard;Pond|La nouvelle vague psyché.|psych
dunedin|Dunedin sound|NZ|Dunedin|170.5,-45.87|rock|1981–|Guitares jangle · lo-fi|The Clean;The Chills;The Verlaines|Flying Nun Records.|concert
maori|Pop māori|NZ|Auckland|174.76,-36.85|pop|1980–|Haka · reggae · pop|Moana and the Moahunters;Upper Hutt Posse;Stan Walker|La culture māori sur les ondes.|palm
jpop|J-Pop|JP|Tokyo|139.71,35.66|pop|1990–|Refrains · production brillante · télé|Hikaru Utada;Mr.Children;Namie Amuro|La pop japonaise des classements Oricon.|tokyo2
jfusion|J-Fusion|JP|Tokyo|139.74,35.7|jazz|1975–1990|Synthés · basse slap · virtuosité|Casiopea;T-Square;Masayoshi Takanaka|Le jazz-fusion japonais, lumineux et virtuose.|synth
jrockmain|J-Rock|JP|Tokyo|139.65,35.7|rock|1985–|Guitares · hymnes · énergie|Number Girl;Asian Kung-Fu Generation;The Blue Hearts|Le rock japonais des salles live de Shimokitazawa.|amp
visualkei|Visual kei|JP|Tokyo|139.68,35.69|rock|1988–|Maquillage · métal · théâtre|X Japan;Luna Sea;Dir En Grey|Un rock glam, théâtral et sombre.|smoky
anisong|Anisong|JP|Tokyo|139.77,35.69|pop|1970–|Génériques · orchestre · voix héroïques|Yoko Kanno;LiSA;Aimer|Les génériques d'anime devenus un genre.|confetti
vgmjp|Musique de jeu vidéo japonaise|JP|Kyoto|135.76,35.0|electro|1985–|Puces sonores · thèmes · orchestre|Koji Kondo;Nobuo Uematsu;Yuzo Koshiro|Des puces 8 bits aux grands orchestres.|midi
tsugaru|Tsugaru-jamisen|JP|Aomori|140.74,40.82|roots|—|Shamisen percussif · improvisation|Takahashi Chikuzan;Yoshida Brothers;Agatsuma|Le shamisen virtuose du nord du Japon.|acoustic
jhiphop|Hip-hop japonais|JP|Tokyo|139.7,35.64|hiphop|1990–|Samples jazz · flow nippon|Nujabes;Rhymester;King Giddra|De King Giddra au hip-hop jazzy de Nujabes.|turntable
khiphop|Hip-hop coréen|KR|Séoul|126.92,37.55|hiphop|1997–|Trap · boom bap · coréen|Epik High;Dynamic Duo;Zico|Le rap de Hongdae.|djbw
krnb|K-R&B|KR|Séoul|126.93,37.56|soul|2010–|Voix feutrées · production minimaliste|Dean;Crush;Heize|Le R&B nocturne de Séoul.|hifi
pansori|Pansori|KR|Jeonju|127.15,35.82|roots|—|Voix narrative · tambour buk|Ahn Sook-sun;Leenalchi;Park Dong-jin|Opéra chanté par une seule voix.|framedrum
cantorock|Rock cantonais|HK|Hong Kong|114.18,22.32|rock|1983–|Guitares · ballades rock|Beyond;Tat Ming Pair;Tai Chi|Beyond, l'hymne d'une génération.|eguitar
chineseclassic|Musique chinoise traditionnelle|CN|Pékin|116.38,39.92|art|—|Pipa · erhu · guzheng|Wu Man;Abing;Liu Fang|Les grands solistes des instruments chinois.|lantern
hokkien|Pop taïwanaise en hokkien|TW|Tainan|120.21,22.99|pop|1960–|Ballades · enka · rock|Jody Chiang;Wu Bai;Chen Ming-chang|La pop chantée en taïwanais.|alley
vpop|V-Pop|VN|Hanoï|105.85,21.03|pop|2000–|Pop · R&B · rap|Mỹ Tâm;Sơn Tùng M-TP;Đen Vâu|La pop vietnamienne actuelle.|confetti
indopop|Pop indonésienne|ID|Jakarta|106.83,-6.18|pop|1970–|Ballades · rock · orchestre|Koes Plus;Chrisye;Dewa 19|Des Beatles indonésiens à Dewa 19.|stage
jaipong|Jaipongan|ID|Bandung|107.61,-6.91|roots|1970–|Kendang · rebab · gamelan sundanais|Gugum Gumbira;Jugala Orchestra;Detty Kurnia|La danse sundanaise de Bandung.|framedrum
pinoyhiphop|Hip-hop philippin|PH|Manille|121.0,14.58|hiphop|1990–|Rap en tagalog · boom bap|Francis M;Gloc-9;Andrew E.|Le rap en tagalog.|djbw
indianindie|Indie indien|IN|Bangalore|77.59,12.97|rock|2010–|Guitares · folk · anglais/hindi|Prateek Kuhad;Peter Cat Recording Co.;The Local Train|La scène indépendante des grandes villes indiennes.|acoustic
punjabipop|Pop pendjabie|IN|Chandigarh|76.78,30.73|pop|2000–|Dhol · trap · voix|Diljit Dosanjh;Sidhu Moose Wala;AP Dhillon|Le bhangra devenu pop mondiale.|hands
ghazal|Ghazal|IN|Lucknow|80.95,26.85|art|—|Harmonium · tabla · poésie ourdoue|Begum Akhtar;Jagjit Singh;Mehdi Hassan|La poésie amoureuse chantée.|elder
kollywood|Kollywood|IN|Chennai|80.25,13.05|pop|1970–|Orchestre · percussions · synthés|Ilaiyaraaja;A.R. Rahman;Anirudh Ravichander|Les bandes originales du cinéma tamoul.|crowd
rabindra|Rabindra Sangeet|IN|Calcutta|88.36,22.57|art|1900–|Harmonium · poésie de Tagore|Hemanta Mukherjee;Debabrata Biswas;Kanika Banerjee|Les chansons de Rabindranath Tagore.|violin
shaabieg|Chaabi égyptien|EG|Le Caire|31.23,30.05|pop|1970–|Accordéon · darbouka · humour|Ahmed Adaweyah;Hakim;Shaaban Abdel Rahim|La musique populaire des ruelles du Caire.|stage
egpop|Pop égyptienne|EG|Alexandrie|29.92,31.2|pop|1985–|Guitares · percussions · refrains|Amr Diab;Mohamed Mounir;Hamaki|La pop arabe la plus écoutée.|confetti
lebindie|Indie libanais|LB|Beyrouth|35.51,33.9|rock|1998–|Électro · rock · arabe|Mashrou' Leila;Soapkills;Yasmine Hamdan|La scène alternative de Beyrouth.|smoky
arabpop|Pop arabe libanaise|LB|Beyrouth|35.48,33.88|pop|1995–|Orchestre · dabké · clips|Nancy Ajram;Elissa;Haifa Wehbe|Les stars de la pop arabe.|confetti
israrock|Rock israélien|IL|Tel Aviv|34.79,32.07|rock|1970–|Guitares · hébreu|Arik Einstein;Kaveret;Mashina|Les pionniers du rock en hébreu.|eguitar
iranrap|Rap persan|IR|Téhéran|51.4,35.7|hiphop|2000–|Rap persan · underground|Hichkas;Yas;Zedbazi|Le rap clandestin de Téhéran.|djbw
kurdish|Musique kurde|IQ|Erbil|44.01,36.19|roots|—|Tembûr · daf · voix|Şivan Perwer;Ciwan Haco;Aynur Doğan|Les chants du Kurdistan.|framedrum
turkrap|Rap turc|TR|Istanbul|29.0,41.06|hiphop|1995–|Trap · samples anatoliens|Ceza;Sagopa Kajmer;Ezhel|Le rap d'Istanbul.|djbw
turku|Türkü|TR|Kırşehir|34.16,39.15|roots|—|Bağlama · voix · poésie aşık|Aşık Veysel;Neşet Ertaş;Musa Eroğlu|Les chants populaires d'Anatolie.|acoustic
varfr|Variété française|FR|Paris|2.34,48.87|pop|1960–|Orchestre · refrains · télé|Johnny Hallyday;Michel Sardou;Claude François|Les idoles des samedis soir télé.|stage
frpop|Pop française|FR|Paris|2.31,48.86|pop|2000–|Synthés · chanson · élégance|Phoenix;Christine and the Queens;Clara Luciani|La pop française qui s'exporte.|confetti
jazzparis|Jazz parisien|FR|Paris|2.34,48.85|jazz|1950–|Caves · bop · cinéma|Barney Wilen;Martial Solal;Michel Legrand|Saint-Germain-des-Prés et ses caves.|jazzroom
bretagne|Musique bretonne|FR|Lorient|-3.37,47.75|roots|—|Bombarde · biniou · fest-noz|Alan Stivell;Tri Yann;Denez Prigent|Le renouveau celtique breton.|elder
corse|Polyphonie corse|FR|Bastia|9.45,42.7|roots|—|Paghjella · voix d'hommes|A Filetta;I Muvrini;Canta u Populu Corsu|Le chant polyphonique corse.|elder
synthwavefr|Synthwave française|FR|Paris|2.38,48.83|electro|2005–|Synthés 80s · basse pulsée · néon|Kavinsky;Carpenter Brut;Perturbator|La nostalgie des années 80, vue de Paris.|synth
belgianscene|Scène belge|BE|Bruxelles|4.35,50.85|pop|2010–|Rap · pop · électro|Stromae;Angèle;Damso|Bruxelles, nouveau centre de la pop francophone.|confetti
ebm|EBM|BE|Bruxelles|4.37,50.84|electro|1981–|Séquences · voix martiales|Front 242;Nitzer Ebb;DAF|L'Electronic Body Music.|bluestage
nederpop|Nederpop|NL|La Haye|4.3,52.08|rock|1965–|Beat · rock · néerlandais|Golden Earring;Shocking Blue;Doe Maar|Le beat néerlandais.|concert
merseybeat|Merseybeat|UK|Liverpool|-2.98,53.41|rock|1960–1966|Harmonies · guitares · Cavern Club|The Beatles;Gerry and the Pacemakers;The Searchers|Le beat de Liverpool.|stereo
acidjazz|Acid jazz|UK|Londres|-0.13,51.53|jazz|1987–|Groove · Hammond · funk|Jamiroquai;The Brand New Heavies;Incognito|Le jazz-funk des clubs londoniens.|sax2
madchester|Madchester|UK|Manchester|-2.23,53.48|rock|1988–1992|Baggy · grooves · psyché|The Stone Roses;Happy Mondays;Inspiral Carpets|Le rock dansant de l'Haçienda.|crowd
loversrock|Lovers rock|UK|Londres|-0.1,51.46|soul|1975–|Reggae doux · voix soul|Janet Kay;Carroll Thompson;Dennis Bovell|Le reggae romantique du sud de Londres.|stereo
ukdrill|Drill britannique|UK|Londres|-0.11,51.47|hiphop|2014–|808 glissés · hi-hats · ombre|Headie One;Digga D;Loski|La drill transformée à Brixton.|hands
ukjazz|Nouveau jazz londonien|UK|Londres|-0.07,51.54|jazz|2015–|Afro · grime · cuivres|Ezra Collective;Sons of Kemet;Nubya Garcia|La génération jazz de Londres.|trumpet
ukambient|Ambient britannique|UK|Londres|-0.15,51.53|electro|1978–|Nappes · boucles · chill-out|Brian Eno;The Orb;The KLF|De Music for Airports aux chill-out rooms.|hifi
irishrock|Rock irlandais|IE|Dublin|-6.26,53.35|rock|1970–|Guitares · hymnes|U2;Thin Lizzy;The Cranberries|Le rock de Dublin.|concert
deutschrap|Rap allemand|DE|Francfort|8.66,50.12|hiphop|1991–|Boom bap · trap · allemand|Die Fantastischen Vier;Kool Savas;Haftbefehl|Le rap en allemand.|djbw
hamburg|Hamburger Schule|DE|Hambourg|9.99,53.55|rock|1990–|Guitares · textes intellos|Tocotronic;Blumfeld;Die Sterne|L'indie rock de Hambourg.|smoky
itpop|Pop italienne|IT|Rome|12.48,41.89|pop|1980–|Ballades · Sanremo|Eros Ramazzotti;Laura Pausini;Zucchero|Les tubes du festival de Sanremo.|stage
itrap|Rap italien|IT|Milan|9.18,45.47|hiphop|1990–|Boom bap · trap · italien|Articolo 31;Fabri Fibra;Club Dogo|Le rap de Milan.|djbw
italohouse|Italo house|IT|Brescia|10.21,45.54|electro|1988–1994|Piano house · voix samplées|Black Box;Gigi D'Agostino;Datura|La house aux pianos euphoriques.|dj
spanpop|Pop espagnole|ES|Madrid|-3.69,40.43|pop|1980–|Synthés · ballades|Mecano;Alejandro Sanz;Amaral|La pop madrilène.|confetti
newflamenco|Nuevo flamenco|ES|Barcelone|2.16,41.4|pop|1980–|Palmas · R&B · électro|Ketama;Pata Negra;Rosalía|Le flamenco qui croise pop et électro.|crowd
spindie|Indie espagnol|ES|Grenade|-3.6,37.18|rock|1995–|Guitares · mélancolie|Los Planetas;Vetusta Morla;Triángulo de Amor Bizarro|L'indie rock espagnol.|concert
intervencao|Chanson d'intervention|PT|Lisbonne|-9.15,38.71|roots|1964–1980|Guitare · voix · engagement|Zeca Afonso;José Mário Branco;Sérgio Godinho|Les chansons de la révolution des Œillets.|acoustic
laiko|Laïkó|GR|Thessalonique|22.94,40.64|pop|1950–|Bouzouki · voix · tavernes|Stelios Kazantzidis;Giorgos Dalaras;Haris Alexiou|La chanson populaire grecque.|elder
swejazz|Jazz suédois|SE|Stockholm|18.06,59.32|jazz|1955–|Folk suédois · piano · sax baryton|Jan Johansson;Monica Zetterlund;Lars Gullin|Le jazz qui reprend le folklore suédois.|jazzroom
swehouse|House suédoise|SE|Stockholm|18.09,59.34|electro|2005–|Progressive house · stades|Swedish House Mafia;Avicii;Eric Prydz|La house des festivals mondiaux.|confetti
russpop|Pop russe|RU|Moscou|37.6,55.76|pop|1995–|Synthés · rock · voix|t.A.T.u.;Zemfira;Monetochka|La pop russe post-soviétique.|stage
russrap|Rap russe|RU|Moscou|37.64,55.74|hiphop|1995–|Boom bap · trap · russe|Kasta;Noize MC;Oxxxymiron|Le rap russe.|djbw
bards|Chanson d'auteur russe|RU|Moscou|37.58,55.77|roots|1955–1990|Guitare sept cordes · poésie|Vladimir Vysotsky;Bulat Okudzhava;Alexander Galich|Les bardes de l'URSS.|guitarman
novival|Novi val yougoslave|RS|Belgrade|20.47,44.81|rock|1979–1990|New wave · post-punk|Idoli;Ekatarina Velika;Haustor|La new wave yougoslave.|smoky
rnbus|R&B contemporain|US|New York|-73.92,40.68|soul|1990–|Beats · voix · ballades|Mary J. Blige;Aaliyah;SZA|Le R&B de l'ère hip-hop.|disco
uspop|Pop américaine|US|Los Angeles|-118.33,34.1|pop|1980–|Refrains · production · clips|Michael Jackson;Madonna;Taylor Swift|La pop des hit-parades mondiaux.|confetti
indieus|Indie rock américain|US|New York|-73.97,40.71|rock|1985–|Guitares · lo-fi · labels indés|Pavement;Yo La Tengo;The Strokes|Le rock des labels indépendants.|concert
emo|Emo|US|Chicago|-87.66,41.92|rock|1985–|Guitares arpégées · cris · émotions|Rites of Spring;Sunny Day Real Estate;American Football|Du hardcore émotif de Washington au Midwest.|smoky
thrash|Thrash metal|US|San Francisco|-122.27,37.8|rock|1983–|Riffs rapides · double pédale|Metallica;Slayer;Megadeth|Le métal de la Bay Area.|amp
neosoul|Néo-soul|US|Philadelphie|-75.15,39.97|soul|1995–|Rhodes · groove · voix|D'Angelo;Erykah Badu;Lauryn Hill|La soul renouvelée.|hifi
hyphy|Hyphy|US|Oakland|-122.27,37.8|hiphop|2000–|Basses · tempo · fête|E-40;Mac Dre;Too $hort|Le rap fou de la Bay Area.|hands
exotica|Exotica|US|Honolulu|-157.83,21.28|jazz|1955–1965|Vibraphone · chants d'oiseaux · lounge|Martin Denny;Arthur Lyman;Les Baxter|Les îles rêvées des années 50.|palm
minimalism|Minimalisme américain|US|New York|-74.0,40.72|art|1964–|Répétition · phases · pulsation|Steve Reich;Philip Glass;Terry Riley|La musique répétitive.|orchestra
montreal|Indie de Montréal|CA|Montréal|-73.58,45.52|rock|2000–|Cordes · crescendo · collectifs|Arcade Fire;Godspeed You! Black Emperor;Grimes|Les collectifs du Mile End.|concert
banda|Banda sinaloense|MX|Mazatlán|-106.42,23.25|latin|1940–|Cuivres · tuba · tambora|Banda El Recodo;Banda MS;Julión Álvarez|L'orchestre à vent du Sinaloa.|brass
tumbados|Corridos tumbados|MX|Guadalajara|-103.39,20.66|latin|2019–|Requinto · tuba · trap|Natanael Cano;Peso Pluma;Junior H|Le corrido croisé au trap.|guitarman
rockmx|Rock mexicain|MX|Mexico|-99.16,19.42|rock|1985–|Guitares · fusion · espagnol|Café Tacvba;Caifanes;Maldita Vecindad|Le rock en tu idioma.|concert
timba|Timba|CU|La Havane|-82.38,23.14|latin|1990–|Salsa · funk · cuivres|Los Van Van;NG La Banda;Charanga Habanera|La salsa cubaine des années 90.|brass
trova|Nueva trova|CU|La Havane|-82.39,23.12|roots|1967–|Guitare · poésie|Silvio Rodríguez;Pablo Milanés;Carlos Varela|La chanson d'auteur cubaine.|acoustic
plena|Plena|PR|Ponce|-66.61,18.01|afro|1900–|Panderos · chronique chantée|Manuel Jiménez;Plena Libre;Los Pleneros de la 21|Le journal chanté de Porto Rico.|drums
dembow|Dembow|DO|Saint-Domingue|-69.9,18.47|hiphop|2005–|Rythme dembow · rap · rue|El Alfa;Chimbala;Shelow Shaq|Le dembow dominicain.|hands
mento|Mento|JM|Kingston|-76.82,18.0|roots|1940–|Banjo · rumba box · humour|The Jolly Boys;Stanley Beckford;Count Lasher|L'ancêtre rural du ska.|guitarman
mpb|MPB|BR|São Paulo|-46.63,-23.55|pop|1965–|Guitare · arrangements · poésie|Chico Buarque;Milton Nascimento;Gal Costa|La musique populaire brésilienne d'auteur.|acoustic
sertanejo|Sertanejo|BR|Goiânia|-49.25,-16.68|pop|1980–|Viola caipira · duos · ballades|Chitãozinho & Xororó;Zezé Di Camargo & Luciano;Marília Mendonça|La country brésilienne, genre le plus écouté du pays.|cowboy
pagode|Pagode|BR|Rio de Janeiro|-43.29,-22.88|latin|1980–|Banjo · tantan · repique de mão|Fundo de Quintal;Zeca Pagodinho;Exaltasamba|La samba des arrière-cours.|drums2
brrock|Rock brésilien|BR|Brasília|-47.88,-15.79|rock|1982–|Post-punk · guitares · portugais|Legião Urbana;Titãs;Os Paralamas do Sucesso|Le rock des années 80 au Brésil.|concert
clube|Clube da Esquina|BR|Belo Horizonte|-43.94,-19.92|pop|1970–|Harmonies · folk · jazz|Milton Nascimento;Lô Borges;Beto Guedes|Le collectif du Minas Gerais.|acoustic
brjazz|Jazz brésilien|BR|São Paulo|-46.65,-23.56|jazz|1970–|Fusion · percussions · claviers|Hermeto Pascoal;Egberto Gismonti;Azymuth|Le jazz brésilien instrumental.|synth
tecnobrega|Tecnobrega|BR|Belém|-48.5,-1.46|electro|2000–|Synthés · brega · sound systems|Gaby Amarantos;Banda Calypso;Gang do Eletro|La fête électronique d'Amazonie.|crowd
tango|Tango classique|AR|Buenos Aires|-58.37,-34.62|roots|1910–1960|Bandonéon · violon · orquesta típica|Carlos Gardel;Aníbal Troilo;Osvaldo Pugliese|L'âge d'or du tango.|elder
cumbiavillera|Cumbia villera|AR|Buenos Aires|-58.5,-34.65|latin|1999–|Cumbia · synthés · banlieue|Damas Gratis;Pibes Chorros;Yerba Brava|La cumbia des villas miseria.|crowd
chamame|Chamamé|AR|Corrientes|-58.83,-27.47|roots|—|Accordéon · guitare · 6/8|Tránsito Cocomarola;Raúl Barboza;Chango Spasiuk|La musique du Litoral.|elder
argtrap|Trap argentin|AR|Buenos Aires|-58.44,-34.58|hiphop|2016–|Trap · freestyle|Duki;Bizarrap;Nicki Nicole|Des battles de rue aux stades.|hands
chilepop|Rock & pop chilien|CL|Santiago|-70.66,-33.44|rock|1970–|Guitares · folk-rock|Los Jaivas;Los Prisioneros;Mon Laferte|De Los Jaivas à Mon Laferte.|concert
reggaetoncol|Reggaeton de Medellín|CO|Medellín|-75.56,6.24|latin|2010–|Dembow · mélodies · pop|J Balvin;Maluma;Karol G|Medellín, deuxième capitale du reggaeton.|confetti
salsave|Salsa vénézuélienne|VE|Caracas|-66.9,10.5|latin|1970–|Salsa · cuivres|Oscar D'León;Dimensión Latina;Billo's Caracas Boys|La salsa de Caracas.|brass
nghighlife|Highlife nigérian|NG|Port Harcourt|7.0,4.82|afro|1950–|Guitares · cuivres · igbo|Victor Olaiya;Rex Lawson;Oliver De Coque|Le highlife de l'est du Nigéria.|brass
alte|Alté|NG|Lagos|3.42,6.43|soul|2015–|R&B · alternatif · afro|Odunsi (The Engine);Santi;Tems|L'alternative de Lagos.|hifi
afrohouse|Afro house|ZA|Johannesburg|28.06,-26.19|electro|2005–|House · percussions · chants|Black Coffee;Culoe De Song;Da Capo|La house sud-africaine qui fait le tour du monde.|dj
gengetone|Gengetone|KE|Nairobi|36.84,-1.28|hiphop|2018–|Rap sheng · dancehall|Ethic Entertainment;Sailors Gang;Boondocks Gang|Le rap en sheng de Nairobi.|crowd
singeli|Singeli|TZ|Dar es Salaam|39.26,-6.8|electro|2010–|200 BPM · MC · taarab accéléré|Jay Mitta;Sisso;Bamba Pana|La transe ultra-rapide de Dar es Salaam.|bluestage
soukous|Soukous|CD|Kinshasa|15.29,-4.31|afro|1980–|Guitares rapides · sebene|Kanda Bongo Man;Pépé Kallé;Koffi Olomidé|La rumba accélérée pour les pistes.|band
ethpop|Pop éthiopienne|ET|Addis-Abeba|38.76,9.01|pop|1990–|Krar · synthés · voix|Aster Aweke;Teddy Afro;Gigi|La pop amharique.|stage
senhiphop|Rap sénégalais|SN|Dakar|-17.46,14.71|hiphop|1989–|Rap wolof · sabar|Positive Black Soul;Daara J;Didier Awadi|Le rap de Dakar.|djbw
mandinggriot|Griots mandingues|ML|Bamako|-7.99,12.65|art|—|Kora · balafon · voix|Salif Keita;Kandia Kouyaté;Bassekou Kouyaté|La mémoire chantée de l'empire du Mali.|silhouette
reggaeci|Reggae ivoirien|CI|Abidjan|-4.02,5.34|roots|1982–|Reggae · engagement|Alpha Blondy;Tiken Jah Fakoly;Ismaël Isaac|Le reggae d'Afrique de l'Ouest.|turntable
chaabima|Chaâbi marocain|MA|Casablanca|-7.6,33.59|pop|1970–|Violon · percussions · fête|Najat Aatabou;Abdelaziz Stati;Daoudia|La musique des fêtes marocaines.|violin
kizomba|Kizomba|AO|Luanda|13.24,-8.82|latin|1985–|Zouk lent · basse · danse à deux|Eduardo Paim;Anselmo Ralph;C4 Pedro|La danse angolaise.|palm
funana|Funaná|CV|Praia|-23.51,14.93|afro|1970–|Gaita (accordéon) · ferrinho|Bulimundo;Ferro Gaita;Finaçon|La danse rapide de Santiago.|elder
burgerhl|Burger highlife|GH|Kumasi|-1.62,6.69|afro|1980–|Synthés · highlife · disco|George Darko;Charles Amoah;Pat Thomas|Le highlife des Ghanéens d'Allemagne.|disco
ozelectro|Électro australienne|AU|Sydney|151.21,-33.87|electro|2000–|Samples · synthés|The Avalanches;Cut Copy;Flume|De Since I Left You à Flume.|synth
wellington|Dub de Wellington|NZ|Wellington|174.78,-41.29|roots|1999–|Dub · soul · cuivres|Fat Freddy's Drop;The Black Seeds;Trinity Roots|Le dub-soul néo-zélandais.|turntable
`;

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function shade(hex, seed) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const t = ((seed % 41) - 20) / 100; const f = c => Math.max(0, Math.min(255, Math.round(t > 0 ? c + (255 - c) * t : c * (1 + t))));
  return "#" + [f(r), f(g), f(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const FAMC = Object.fromEntries(FAMILIES.map(f => [f[0], f[2]]));
const CBY = Object.fromEntries(COUNTRIES.map(c => [c.c, c]));

export const GENRES = RAW.trim().split("\n").map(line => {
  const [id, name, c, city, ll, fam, years, dna, artists, origin, photo] = line.split("|");
  const h = hash(id), ph = photo || FAM_PH[fam][h % FAM_PH[fam].length];
  return {id, name, c, city, ll: ll.split(",").map(Number), fam, years, dna: dna.split(" · "), artists: artists ? artists.split(";").map(s => s.replace(/\\"/g, '"')) : [], origin, photo: ph, acc: shade(FAMC[fam], h), region: (CBY[c] || {}).r || ""};
});

/* Pays sans genre documenté : une entrée « Scène locale », placée au centre du pays (artistes à compléter). */
const HAS = new Set(GENRES.map(g => g.c));
COUNTRIES.forEach(k => {
  if (HAS.has(k.c)) return; const h = hash(k.c);
  GENRES.push({id: "local-" + k.c.toLowerCase(), name: "Scène locale", c: k.c, city: k.name, ll: k.ll, fam: "pop", years: "—", dna: ["Pop", "traditions", "scène actuelle"], artists: [], origin: "Genre local pas encore documenté dans ce catalogue.", photo: FAM_PH.pop[h % 5], acc: shade(FAMC.pop, h), region: k.r, generic: true});
});

export const genreById = id => GENRES.find(g => g.id === id) || null;
export const countryByCode = c => CBY[c] || null;
export const genresByCountry = c => GENRES.filter(g => g.c === c);
export const CATALOG_STATS = {genres: GENRES.length, documented: GENRES.filter(g => !g.generic).length, countries: COUNTRIES.length};

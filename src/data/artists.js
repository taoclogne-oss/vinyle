/* =====================================================================
   CATALOGUE COMMISSAIRE : les artistes de chaque allée, avec époque, origine, rareté et ambiance.
   Ligne : Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances | nom japonais (optionnel)
   Ambiances : n = nuit/chill, g = groove/enjoué, i = instrumental, m = mélancolique
   Pour ajouter un artiste : ajoute simplement une ligne dans la bonne allée.
   ===================================================================== */
export const GENRES = [
  {id: "jazz", name: "Jazz", sub: "Be-bop, cool, modal", hue: 32},
  {id: "citypop", name: "City Pop / J-Fusion", sub: "Tokyo, nuit et néons", hue: 340},
  {id: "soul", name: "Soul / R&B", sub: "Voix, cuivres, velours", hue: 14},
  {id: "hiphop", name: "Hip-Hop / Rap", sub: "Boucles et rimes", hue: 48},
  {id: "rock", name: "Rock", sub: "Guitares, de 60 à 2000", hue: 8},
  {id: "electro", name: "Électronique", sub: "Synthés et machines", hue: 200},
  {id: "blues", name: "Blues", sub: "Racines et douze mesures", hue: 220},
  {id: "funk", name: "Funk", sub: "Basse, groove, cuivres", hue: 285},
  {id: "reggae", name: "Reggae", sub: "Roots, dub, Kingston", hue: 130},
  {id: "chanson", name: "Chanson française", sub: "Textes et velours", hue: 175},
  {id: "shibuya", name: "Shibuya-kei", sub: "Pop de Tokyo, années 90", hue: 300}, {id: "jjazz", name: "Jazz japonais", sub: "Tokyo, 1970", hue: 215}, {id: "bossa", name: "Bossa Nova & MPB", sub: "Rio, Bahia", hue: 160},
  {id: "tropicalia", name: "Tropicália & samba-funk", sub: "Brésil, 60-70", hue: 95}, {id: "afrobeat", name: "Afrobeat & highlife", sub: "Lagos, Accra, Dakar", hue: 40}, {id: "frenchtouch", name: "French Touch", sub: "Paris, filtres et basses", hue: 250}, {id: "krautrock", name: "Krautrock & Berlin", sub: "Motorik, synthés", hue: 190}
];
export const MOODS = [{id: "n", label: "Nuit · Chill"}, {id: "g", label: "Groove · Enjoué"}, {id: "i", label: "Instrumental"}, {id: "m", label: "Mélancolique"}];
export const TIERS = [{id: 1, label: "Pépites", one: "Pépite"}, {id: 2, label: "Cultes", one: "Culte"}, {id: 3, label: "Incontournables", one: "Incontournable"}];
export const FORMATS = [{id: "album", label: "Album (LP)"}, {id: "ep", label: "EP"}, {id: "single", label: "Single"}];
export const COUNTRY = {US: "États-Unis", UK: "Royaume-Uni", FR: "France", JP: "Japon", BR: "Brésil", JM: "Jamaïque", DE: "Allemagne", CA: "Canada", IE: "Irlande", BE: "Belgique",
  NG: "Nigéria", CM: "Cameroun", ML: "Mali", IT: "Italie", GR: "Grèce", NO: "Norvège", SE: "Suède", PL: "Pologne", ET: "Éthiopie", BJ: "Bénin", ZA: "Afrique du Sud", CI: "Côte d'Ivoire", GH: "Ghana", SN: "Sénégal", KR: "Corée du Sud", CO: "Colombie", AU: "Australie", AR: "Argentine", IN: "Inde", TR: "Turquie", ES: "Espagne", IS: "Islande"};
const D = {5: 1950, 6: 1960, 7: 1970, 8: 1980, 9: 1990, 0: 2000};

const RAW = {
jazz: `
Miles Davis|567|US|3|nm
John Coltrane|56|US|3|mi
Bill Evans|56|US|3|nmi
Thelonious Monk|56|US|3|i
Charles Mingus|56|US|3|g
Dave Brubeck|56|US|3|n
Art Blakey|56|US|2|g
Herbie Hancock|67|US|3|g
Wayne Shorter|6|US|2|i
Ornette Coleman|56|US|2|i
Stan Getz|56|US|3|n
Sonny Rollins|56|US|2|g
Chet Baker|5|US|2|nm
Cannonball Adderley|56|US|2|g
Horace Silver|56|US|2|g
Lee Morgan|6|US|2|g
Wes Montgomery|6|US|2|n
Nina Simone|6|US|3|m
Ella Fitzgerald|5|US|3|n
Billie Holiday|5|US|3|m
Louis Armstrong|5|US|3|g
Duke Ellington|5|US|3|g
Count Basie|5|US|2|g
Oscar Peterson|56|CA|2|g
Dexter Gordon|6|US|2|n
Pharoah Sanders|67|US|2|i
Alice Coltrane|7|US|1|i
Sun Ra|67|US|1|i
Eric Dolphy|6|US|1|i
Jimmy Smith|6|US|2|g
Grant Green|6|US|1|g
Joe Henderson|6|US|1|n
Hank Mobley|56|US|1|g
Yusef Lateef|6|US|1|i
Roy Ayers|7|US|2|g
Weather Report|7|US|2|i
Pat Metheny|78|US|2|i
Keith Jarrett|7|US|2|i
Django Reinhardt|5|FR|2|g
Stéphane Grappelli|567|FR|2|n
Michel Petrucciani|89|FR|2|n
Tomasz Stańko|6|PL|1|m
Tubby Hayes|6|UK|1|g
Courtney Pine|89|UK|2|g
`,
citypop: `
Tatsuro Yamashita|78|JP|3|gn|山下達郎
Mariya Takeuchi|8|JP|3|n|竹内まりや
Toshiki Kadomatsu|8|JP|2|g|角松敏生
Junko Ohashi|78|JP|2|g|大橋純子
Taeko Onuki|78|JP|2|n|大貫妙子
Meiko Nakahara|8|JP|1|g|中原めいこ
Miki Matsubara|8|JP|2|g|松原みき
Anri|8|JP|2|g|杏里
Minako Yoshida|78|JP|2|n|吉田美奈子
Akina Nakamori|8|JP|3|gm|中森明菜
Seiko Matsuda|8|JP|3|g|松田聖子
Momoko Kikuchi|8|JP|1|n|菊池桃子
Haruomi Hosono|78|JP|2|ni|細野晴臣
Kiyotaka Sugiyama|8|JP|1|n|杉山清貴
Omega Tribe|8|JP|1|g|オメガトライブ
Hiroshi Sato|8|JP|1|n|佐藤博
Masayoshi Takanaka|78|JP|2|gi|高中正義
T-SQUARE|8|JP|2|gi
Casiopea|78|JP|2|gi|カシオペア
Yumi Matsutoya|78|JP|3|nm|松任谷由実
Eiichi Ohtaki|78|JP|3|ng|大滝詠一
Akiko Yano|78|JP|2|n|矢野顕子
Happy End|7|JP|1|n|はっぴいえんど
Tomoko Aran|8|JP|1|n
Junko Yagami|78|JP|1|g|八神純子
Kingo Hamada|8|JP|1|g|濱田金吾
Ryuichi Sakamoto|8|JP|2|ni|坂本龍一
Hiroko Yakushimaru|8|JP|1|g|薬師丸ひろ子
`,
soul: `
Aretha Franklin|67|US|3|gm
Otis Redding|6|US|3|mg
Sam Cooke|56|US|3|n
Ray Charles|56|US|3|g
Marvin Gaye|67|US|3|nm
Stevie Wonder|78|US|3|g
Al Green|7|US|3|n
Curtis Mayfield|7|US|3|g
Bill Withers|7|US|3|nm
Isaac Hayes|67|US|2|n
Barry White|7|US|2|n
Donny Hathaway|7|US|2|nm
Minnie Riperton|7|US|2|n
Gladys Knight & The Pips|67|US|2|g
The Temptations|6|US|2|g
The Supremes|6|US|2|g
Smokey Robinson|6|US|2|n
Wilson Pickett|6|US|2|g
Solomon Burke|6|US|1|m
Etta James|56|US|2|m
Dusty Springfield|6|UK|2|n
Amy Winehouse|0|UK|3|m
Sade|8|UK|3|n
Prince|8|US|3|g
D'Angelo|9|US|2|n
Erykah Badu|9|US|2|n
Lauryn Hill|9|US|3|g
Maxwell|9|US|2|n
Aaliyah|9|US|3|g
TLC|9|US|2|g
Whitney Houston|8|US|3|g
Anita Baker|8|US|2|n
Alicia Keys|0|US|3|n
Beyoncé|0|US|3|g
Usher|0|US|3|g
Mary J. Blige|9|US|2|m
Jill Scott|0|US|1|n
Bobby Womack|7|US|1|m
Bettye LaVette|6|US|1|m
Syl Johnson|7|US|1|g
Lee Fields|0|US|1|g
Sharon Jones & The Dap-Kings|0|US|1|g
Terry Callier|7|US|1|n
Marlena Shaw|6|US|1|n
Shuggie Otis|7|US|1|n
Betty Wright|7|US|1|g
Gil Scott-Heron|7|US|2|m
Labi Siffre|7|UK|1|n
`,
hiphop: `
Wu-Tang Clan|9|US|3|g
Nas|9|US|3|m
A Tribe Called Quest|9|US|3|ng
The Notorious B.I.G.|9|US|3|g
2Pac|9|US|3|m
De La Soul|89|US|2|g
Public Enemy|89|US|3|g
N.W.A|8|US|3|g
Run-DMC|8|US|3|g
Beastie Boys|89|US|3|g
Eric B. & Rakim|8|US|2|g
Dr. Dre|9|US|3|g
Snoop Dogg|9|US|3|g
Mobb Deep|9|US|2|m
Gang Starr|9|US|2|n
Pete Rock & C.L. Smooth|9|US|2|n
Souls of Mischief|9|US|1|g
The Pharcyde|9|US|1|g
MF DOOM|0|UK|2|i
J Dilla|0|US|2|ni
Nujabes|0|JP|2|ni
Jay-Z|90|US|3|g
Kanye West|0|US|3|g
OutKast|90|US|3|g
Eminem|0|US|3|g
50 Cent|0|US|3|g
Missy Elliott|90|US|2|g
Common|90|US|2|n
Mos Def|90|US|2|n
Talib Kweli|0|US|1|n
The Roots|90|US|2|n
Jurassic 5|90|US|1|g
Cypress Hill|9|US|2|g
IAM|9|FR|2|m
Suprême NTM|9|FR|2|g
MC Solaar|9|FR|3|n
Oxmo Puccino|0|FR|2|nm
Booba|0|FR|2|g
Grandmaster Flash & The Furious Five|8|US|2|g
Slick Rick|8|US|2|n
LL Cool J|8|US|2|g
Big Daddy Kane|8|US|1|g
Slum Village|90|US|1|n
Little Brother|0|US|1|n
Madlib|0|US|2|ni
`,
rock: `
The Beatles|6|UK|3|g
The Rolling Stones|67|UK|3|g
The Doors|6|US|2|m
Jimi Hendrix|6|US|3|g
The Kinks|6|UK|2|g
The Who|67|UK|3|g
Led Zeppelin|7|UK|3|g
Pink Floyd|67|UK|3|nmi
Queen|78|UK|3|g
David Bowie|78|UK|3|n
Fleetwood Mac|7|UK|3|n
Deep Purple|7|UK|2|g
The Velvet Underground|6|US|2|m
The Stooges|7|US|2|g
MC5|67|US|1|g
Television|7|US|1|g
Talking Heads|8|US|3|g
Radiohead|90|UK|3|m
Nirvana|9|US|3|m
Pearl Jam|9|US|2|m
Oasis|9|UK|3|g
Blur|9|UK|2|g
The Smashing Pumpkins|9|US|2|m
Pixies|89|US|2|g
Sonic Youth|89|US|2|i
My Bloody Valentine|9|IE|2|n
Slowdive|9|UK|1|nm
Cocteau Twins|8|UK|1|n
Joy Division|78|UK|2|m
The Cure|8|UK|3|m
The Smiths|8|UK|3|m
R.E.M.|89|US|2|n
U2|8|IE|3|g
Bruce Springsteen|78|US|3|g
Dire Straits|78|UK|2|n
The Police|8|UK|2|g
The Strokes|0|US|2|g
Arctic Monkeys|0|UK|3|g
Interpol|0|US|2|m
Kings of Leon|0|US|2|g
The White Stripes|0|US|3|g
Muse|0|UK|2|g
Can|7|DE|2|i
Neu!|7|DE|1|i
Flower Travellin' Band|7|JP|1|g
Les Rita Mitsouko|8|FR|2|g
Téléphone|78|FR|2|g
Noir Désir|9|FR|2|m
Indochine|8|FR|2|g
Phoenix|0|FR|2|g
Magma|7|FR|1|i
`,
electro: `
Kraftwerk|7|DE|3|i
Aphex Twin|9|UK|2|i
Boards of Canada|90|UK|2|ni
Brian Eno|789|UK|3|ni
Autechre|9|UK|1|i
The Orb|9|UK|1|n
Orbital|9|UK|2|g
Underworld|9|UK|2|g
The Prodigy|9|UK|2|g
The Chemical Brothers|90|UK|3|g
Massive Attack|9|UK|3|nm
Portishead|9|UK|3|nm
Moby|9|US|2|n
Plastikman|9|CA|1|i
Jeff Mills|9|US|1|gi
Derrick May|89|US|1|g
Carl Craig|9|US|1|g
Frankie Knuckles|8|US|1|g
Depeche Mode|8|UK|3|m
New Order|8|UK|3|g
Yellow Magic Orchestra|78|JP|2|g
Tangerine Dream|7|DE|2|i
Vangelis|78|GR|2|i
Cluster|7|DE|1|i
Harmonia|7|DE|1|ni
Basement Jaxx|90|UK|1|g
Fatboy Slim|9|UK|2|g
Röyksopp|0|NO|2|n
Four Tet|0|UK|2|ni
Burial|0|UK|2|mn
Bonobo|0|UK|2|n
Jon Hopkins|0|UK|1|ni
Squarepusher|9|UK|1|i
Stereolab|9|UK|1|n
Delia Derbyshire|6|UK|1|i
Susumu Yokota|90|JP|1|ni
`,
blues: `
Muddy Waters|5|US|3|m
Howlin' Wolf|5|US|3|g
B.B. King|56|US|3|m
John Lee Hooker|5|US|3|m
Lead Belly|5|US|2|m
Willie Dixon|5|US|2|g
Robert Johnson|5|US|2|m
Elmore James|5|US|2|g
Albert King|67|US|2|m
Freddie King|6|US|2|g
Buddy Guy|6|US|2|g
Bobby Bland|6|US|2|n
Lightnin' Hopkins|5|US|2|m
Sonny Boy Williamson II|5|US|2|g
Junior Wells|6|US|1|g
Little Walter|5|US|2|g
Otis Rush|6|US|1|m
Magic Sam|6|US|1|m
T-Bone Walker|5|US|2|n
Jimmy Reed|5|US|2|g
Big Mama Thornton|5|US|1|m
Koko Taylor|6|US|1|g
Stevie Ray Vaughan|8|US|3|g
John Mayall|6|UK|2|g
Peter Green|6|UK|2|m
Eric Clapton|67|UK|3|n
Rory Gallagher|7|IE|2|g
Gary Moore|8|UK|2|m
Joe Bonamassa|0|US|2|g
Taj Mahal|67|US|2|g
Junior Kimbrough|9|US|1|m
R.L. Burnside|9|US|1|g
The Black Keys|0|US|2|g
Skip James|5|US|1|m
Mississippi John Hurt|5|US|1|n
`,
funk: `
James Brown|67|US|3|g
Parliament|7|US|2|g
Funkadelic|7|US|2|g
Sly & The Family Stone|67|US|3|g
Earth, Wind & Fire|7|US|3|g
Kool & The Gang|7|US|2|g
Chic|78|US|3|g
Cameo|8|US|2|g
The Meters|67|US|2|g
Bootsy Collins|7|US|2|g
Rick James|8|US|2|g
Tower of Power|7|US|2|g
Average White Band|7|UK|2|g
Ohio Players|7|US|2|g
The Brothers Johnson|7|US|1|g
The Isley Brothers|67|US|2|g
Lakeside|8|US|1|g
Zapp|8|US|2|g
Slave|7|US|1|g
Con Funk Shun|7|US|1|g
Cymande|7|UK|1|g
The J.B.'s|7|US|1|g
Maceo Parker|79|US|1|g
Graham Central Station|7|US|1|g
Betty Davis|7|US|1|g
Lyn Collins|7|US|1|g
Incredible Bongo Band|7|US|1|g
Herbie Hancock & The Headhunters|7|US|2|gi
`,
reggae: `
Bob Marley & The Wailers|7|JM|3|gn
Peter Tosh|7|JM|2|g
Burning Spear|7|JM|2|m
Toots & The Maytals|67|JM|2|g
Jimmy Cliff|67|JM|2|g
Black Uhuru|8|JM|1|g
Lee "Scratch" Perry|7|JM|2|ni
King Tubby|7|JM|1|ni
Augustus Pablo|7|JM|1|ni
Dennis Brown|7|JM|2|n
Gregory Isaacs|78|JM|2|n
The Skatalites|6|JM|2|g
Desmond Dekker|6|JM|1|g
Bunny Wailer|7|JM|2|n
Third World|7|JM|1|g
Steel Pulse|78|UK|2|g
Aswad|78|UK|1|g
UB40|8|UK|2|g
Linton Kwesi Johnson|7|UK|1|m
Alpha Blondy|8|CI|1|g
Lucky Dube|9|ZA|2|g
Yellowman|8|JM|1|g
Damian Marley|0|JM|2|g
Culture|7|JM|1|n
The Heptones|67|JM|1|n
Max Romeo|7|JM|1|g
Sly & Robbie|8|JM|1|g
Barrington Levy|8|JM|1|g
Sugar Minott|8|JM|1|n
Israel Vibration|78|JM|1|n
Dawn Penn|9|JM|1|n
`,
chanson: `
Édith Piaf|5|FR|3|m
Yves Montand|5|FR|2|g
Charles Aznavour|56|FR|3|m
Georges Brassens|56|FR|3|n
Juliette Gréco|5|FR|2|n
Boris Vian|5|FR|1|g
Serge Gainsbourg|67|FR|3|nm
Jacques Brel|56|BE|3|m
Françoise Hardy|6|FR|3|nm
Barbara|6|FR|2|m
Léo Ferré|56|FR|2|m
Jean-Jacques Goldman|8|FR|3|g
Francis Cabrel|8|FR|3|n
Alain Bashung|89|FR|2|m
Renaud|8|FR|3|g
Daniel Balavoine|78|FR|2|g
Michel Polnareff|67|FR|2|g
Claude François|67|FR|2|g
Michel Berger|78|FR|2|n
France Gall|67|FR|2|g
Jacques Dutronc|67|FR|2|g
Nino Ferrer|67|FR|1|g
Bernard Lavilliers|78|FR|1|m
Jane Birkin|678|FR|2|nm
Brigitte Fontaine|67|FR|1|i
Henri Salvador|56|FR|2|ng
Catherine Ribeiro|7|FR|1|m
Véronique Sanson|7|FR|2|n
Alain Souchon|78|FR|2|n
Laurent Voulzy|78|FR|2|n
Étienne Daho|89|FR|2|n
Mylène Farmer|89|FR|2|m
Benjamin Biolay|0|FR|2|nm
Vincent Delerm|0|FR|1|n
Anne Sylvestre|67|FR|1|n
Dalida|67|FR|2|g
`,
shibuya: `
Pizzicato Five|9|JP|2|g|ピチカート・ファイヴ
Cornelius|90|JP|2|g|コーネリアス
Flipper's Guitar|9|JP|1|n
Kahimi Karie|9|JP|1|n|カヒミ・カリィ
Fantastic Plastic Machine|9|JP|1|g
Original Love|9|JP|1|n|オリジナル・ラブ
Towa Tei|9|JP|1|g|テイ・トウワ
Cibo Matto|9|JP|1|g
Shonen Knife|9|JP|1|g
Buffalo Daughter|9|JP|1|g
Takako Minekawa|9|JP|1|n
Capsule|0|JP|1|g
`,
jjazz: `
Ryo Fukui|7|JP|1|ni|福居良
Sadao Watanabe|678|JP|2|ni|渡辺貞夫
Toshiko Akiyoshi|56|JP|2|i|秋吉敏子
Hiromasa Suzuki|7|JP|1|i|鈴木宏昌
Masabumi Kikuchi|7|JP|1|i|菊地雅章
Terumasa Hino|7|JP|1|g|日野皓正
Yosuke Yamashita|7|JP|1|i|山下洋輔
Isao Suzuki|7|JP|1|ni|鈴木勲
Hideo Shiraki|56|JP|1|n|白木秀雄
Masahiko Satoh|67|JP|1|i|佐藤允彦
Kazumi Watanabe|78|JP|1|g|渡辺香津美
Tsuyoshi Yamamoto|7|JP|1|ni|山本剛
Yuji Ohno|7|JP|2|g|大野雄二
`,
bossa: `
Antônio Carlos Jobim|6|BR|3|n
João Gilberto|56|BR|3|n
Astrud Gilberto|6|BR|2|n
Tamba Trio|6|BR|1|n
Elis Regina|67|BR|3|n
Vinicius de Moraes|6|BR|2|n
Baden Powell|6|BR|2|n
Nara Leão|6|BR|2|n
Toquinho|7|BR|2|n
Roberto Menescal|6|BR|1|n
Luiz Bonfá|56|BR|1|n
Carlos Lyra|6|BR|1|n
Edu Lobo|6|BR|2|n
Milton Nascimento|67|BR|3|nm
Chico Buarque|67|BR|3|nm
Djavan|8|BR|2|n
Ivan Lins|78|BR|2|n
Joyce Moreno|7|BR|1|n
Egberto Gismonti|7|BR|1|i
Hermeto Pascoal|7|BR|1|i
Maria Bethânia|67|BR|2|m
Cartola|7|BR|2|m
Paulinho da Viola|7|BR|2|n
`,
tropicalia: `
Os Mutantes|6|BR|1|g
Caetano Veloso|67|BR|3|n
Gilberto Gil|67|BR|3|g
Gal Costa|67|BR|2|g
Tom Zé|67|BR|1|g
Jorge Ben Jor|67|BR|2|g
Tim Maia|7|BR|2|g
Marcos Valle|67|BR|1|g
Sérgio Mendes|6|BR|2|g
Azymuth|78|BR|1|gi
Banda Black Rio|7|BR|1|g
Cassiano|7|BR|1|g
Wilson Simonal|6|BR|1|g
João Donato|67|BR|1|ng
Eumir Deodato|7|BR|1|g
Rita Lee|7|BR|2|g
Novos Baianos|7|BR|1|g
Seu Jorge|0|BR|2|n
Jards Macalé|7|BR|1|m
Lô Borges|7|BR|1|n
`,
afrobeat: `
Fela Kuti|7|NG|2|g
Tony Allen|7|NG|1|g
Femi Kuti|9|NG|1|g
Seun Kuti|0|NG|1|g
Orlando Julius|67|NG|1|g
Lijadu Sisters|7|NG|1|n
William Onyeabor|8|NG|1|g
King Sunny Adé|78|NG|2|g
Sir Victor Uwaifo|7|NG|1|g
Ebo Taylor|7|GH|1|g
Pat Thomas|7|GH|1|g
Manu Dibango|7|CM|2|g
Orchestre Poly-Rythmo|67|BJ|1|g
Hugh Masekela|6|ZA|2|g
Miriam Makeba|6|ZA|2|n
Youssou N'Dour|8|SN|2|g
Orchestra Baobab|7|SN|1|g
`,
frenchtouch: `
Daft Punk|90|FR|3|g
Air|9|FR|3|n
Justice|0|FR|2|g
Cassius|9|FR|1|g
Étienne de Crécy|9|FR|1|g
Alex Gopher|9|FR|1|g
Dimitri from Paris|9|FR|1|g
Bob Sinclar|0|FR|1|g
Modjo|0|FR|1|g
Mr. Oizo|9|FR|1|g
Kavinsky|0|FR|1|g
M83|0|FR|2|n
Breakbot|0|FR|1|g
Yuksek|0|FR|1|g
Sébastien Tellier|0|FR|1|n
Jean-Michel Jarre|78|FR|2|i
Jean-Jacques Perrey|6|FR|1|gi
Gesaffelstein|0|FR|1|m
`,
krautrock: `
Faust|7|DE|1|i
Amon Düül II|7|DE|1|i
La Düsseldorf|7|DE|1|g
Popol Vuh|7|DE|1|i
Ash Ra Tempel|7|DE|1|i
Klaus Schulze|7|DE|1|i
Michael Rother|7|DE|1|i
DAF|8|DE|1|g
Einstürzende Neubauten|8|DE|1|m
`,
kpop: `
Seo Taiji and Boys|9|KR|2|g
H.O.T.|9|KR|1|g
BoA|0|KR|2|g
Girls' Generation|0|KR|2|g
BIGBANG|0|KR|2|g
BTS|0|KR|3|g
BLACKPINK|0|KR|3|g
NewJeans|0|KR|2|g
IU|0|KR|3|n
G-Dragon|0|KR|2|g
2NE1|0|KR|2|g
Epik High|0|KR|2|nm
Hyukoh|0|KR|2|n
Psy|0|KR|2|g
Crush|0|KR|1|n
Dean|0|KR|1|n
Sanulrim|7|KR|1|g
Shin Joong-hyun|67|KR|1|g
Kim Jung-mi|7|KR|1|n
Day6|0|KR|1|g
`,
cumbia: `
Totó la Momposina|789|CO|2|g
Joe Arroyo|89|CO|2|g
Los Corraleros de Majagual|6|CO|1|g
Aterciopelados|9|CO|2|g
Carlos Vives|9|CO|3|g
Bomba Estéreo|0|CO|2|g
Systema Solar|0|CO|1|g
Monsieur Periné|0|CO|1|n
Lisandro Meza|67|CO|1|g
Petrona Martínez|7|CO|1|n
Shakira|90|CO|3|g
Juanes|0|CO|2|g
Fruko y sus Tesos|7|CO|1|g
ChocQuibTown|0|CO|1|g
J Balvin|0|CO|2|g
Sidestepper|0|CO|1|g
`,
nordic: `
ABBA|78|SE|3|g
Roxette|89|SE|3|g
The Cardigans|9|SE|2|n
Robyn|0|SE|3|g
Jens Lekman|0|SE|1|n
Peter Bjorn and John|0|SE|1|g
Lykke Li|0|SE|2|nm
First Aid Kit|0|SE|1|n
José González|0|SE|2|n
The Knife|0|SE|2|m
Ace of Base|9|SE|2|g
Europe|8|SE|2|g
Refused|9|SE|1|g
Swedish House Mafia|0|SE|2|g
Avicii|0|SE|3|g
Neneh Cherry|89|SE|2|g
Dungen|0|SE|1|i
Jan Johansson|6|SE|1|ni
`,
mali: `
Ali Farka Touré|89|ML|2|n
Salif Keita|8|ML|2|n
Toumani Diabaté|89|ML|2|ni
Amadou & Mariam|0|ML|2|g
Oumou Sangaré|89|ML|2|g
Tinariwen|0|ML|2|g
Rokia Traoré|0|ML|1|n
Bassekou Kouyaté|0|ML|1|g
Boubacar Traoré|6|ML|1|n
Songhoy Blues|0|ML|1|g
Fatoumata Diawara|0|ML|1|n
Rail Band|7|ML|1|g
Les Ambassadeurs|7|ML|1|g
Habib Koité|9|ML|1|n
Ballaké Sissoko|0|ML|1|ni
`,
italia: `
Ennio Morricone|67|IT|3|ni
Nino Rota|67|IT|2|ni
Piero Umiliani|6|IT|1|gi
Lucio Battisti|78|IT|3|n
Fabrizio De André|678|IT|3|m
Mina|67|IT|3|n
Paolo Conte|78|IT|2|n
Giorgio Moroder|78|IT|3|g
Raffaella Carrà|78|IT|2|g
Lucio Dalla|78|IT|2|n
Franco Battiato|78|IT|3|n
Pino Daniele|89|IT|2|g
Goblin|7|IT|1|i
Ornella Vanoni|6|IT|2|n
Piero Piccioni|6|IT|1|ni
Riz Ortolani|6|IT|1|n
Alessandro Alessandroni|6|IT|1|i
Premiata Forneria Marconi|7|IT|1|i
Area|7|IT|1|i
Stelvio Cipriani|7|IT|1|i
`,
outback: `
AC/DC|78|AU|3|g
Nick Cave|89|AU|2|m
INXS|8|AU|2|g
Midnight Oil|8|AU|2|g
The Saints|7|AU|1|g
Tame Impala|0|AU|3|n
King Gizzard & The Lizard Wizard|0|AU|2|g
Kylie Minogue|89|AU|3|g
Men at Work|8|AU|2|g
Crowded House|8|AU|2|n
Gotye|0|AU|1|n
Hiatus Kaiyote|0|AU|1|n
The Avalanches|0|AU|2|g
Courtney Barnett|0|AU|2|n
Cold Chisel|8|AU|1|g
The Triffids|8|AU|1|m
Silverchair|9|AU|1|g
Cut Copy|0|AU|1|g
Flume|0|AU|2|g
`,
argentina: `
Astor Piazzolla|678|AR|3|nm
Mercedes Sosa|67|AR|3|m
Soda Stereo|89|AR|3|g
Charly García|78|AR|2|g
Luis Alberto Spinetta|7|AR|2|n
Gustavo Cerati|9|AR|2|n
Los Fabulosos Cadillacs|9|AR|2|g
Carlos Gardel|5|AR|3|m
Atahualpa Yupanqui|56|AR|2|n
Fito Páez|89|AR|2|g
Gato Barbieri|67|AR|2|ni
Sui Generis|7|AR|1|n
Almendra|7|AR|1|n
Los Gatos|6|AR|1|g
Divididos|9|AR|1|g
Bajofondo|0|AR|1|g
Pappo's Blues|7|AR|1|g
Andrés Calamaro|9|AR|2|n
`,
ethiopiques: `
Mulatu Astatke|67|ET|2|ni
Hailu Mergia|78|ET|1|n
Alemayehu Eshete|67|ET|1|g
Mahmoud Ahmed|7|ET|2|g
Girma Bèyènè|6|ET|1|g
Tilahun Gessesse|6|ET|1|g
Getatchew Mekurya|6|ET|1|g
Aster Aweke|8|ET|1|n
Teddy Afro|0|ET|2|g
Menelik Wesenachew|6|ET|1|n
Samuel Yirga|0|ET|1|ni
Rophnan|0|ET|1|g
`,
bollywood: `
R.D. Burman|78|IN|3|g
Kishore Kumar|678|IN|3|n
Asha Bhosle|6789|IN|3|g
Lata Mangeshkar|56789|IN|3|n
Mohammed Rafi|56|IN|3|n
S.D. Burman|56|IN|2|n
Ravi Shankar|6|IN|3|i
A.R. Rahman|90|IN|3|g
Bappi Lahiri|78|IN|2|g
Ilaiyaraaja|78|IN|2|n
Anoushka Shankar|90|IN|1|ni
Zakir Hussain|78|IN|2|i
Biddu|7|IN|1|g
Charanjit Singh|8|IN|1|i
Amit Trivedi|0|IN|1|g
`,
anatolia: `
Barış Manço|7|TR|2|g
Erkin Koray|67|TR|2|g
Selda Bağcan|7|TR|2|m
Cem Karaca|7|TR|2|g
Moğollar|7|TR|1|i
Altın Gün|0|TR|2|g
Müzeyyen Senar|5|TR|1|n
Zeki Müren|6|TR|2|n
Sezen Aksu|8|TR|3|n
Tarkan|9|TR|3|g
Ajda Pekkan|7|TR|2|g
Orhan Gencebay|7|TR|2|m
Neşet Ertaş|7|TR|2|m
Ruhi Su|6|TR|1|m
Baba Zula|0|TR|1|g
Mor ve Ötesi|0|TR|1|g
Gaye Su Akyol|0|TR|1|g
`,
flamenco: `
Paco de Lucía|78|ES|3|n
Camarón de la Isla|78|ES|3|m
Rosalía|0|ES|3|g
Enrique Morente|789|ES|2|m
Tomatito|9|ES|1|n
Vicente Amigo|9|ES|1|n
Niña Pastori|0|ES|1|n
Estrella Morente|0|ES|1|m
Los Planetas|9|ES|1|g
Triana|7|ES|1|g
Ketama|8|ES|1|g
Pata Negra|8|ES|1|g
Radio Futura|8|ES|2|g
Mecano|8|ES|3|g
Joaquín Sabina|8|ES|2|n
Miguel Poveda|0|ES|1|m
Silvia Pérez Cruz|0|ES|1|n
`,
iceland: `
Björk|90|IS|3|n
Sigur Rós|90|IS|3|nm
Of Monsters and Men|0|IS|2|n
Ólafur Arnalds|0|IS|2|ni
Jóhann Jóhannsson|0|IS|2|ni
Kaleo|0|IS|1|g
The Sugarcubes|8|IS|2|g
Emilíana Torrini|0|IS|1|n
múm|0|IS|1|n
Hildur Guðnadóttir|0|IS|1|i
Amiina|0|IS|1|n
Daði Freyr|0|IS|1|g
Seabear|0|IS|1|n
GusGus|9|IS|1|g
Ásgeir|0|IS|1|n
Vök|0|IS|1|n
`,
ukgarage: `
Artful Dodger|9|UK|1|g
Craig David|90|UK|2|g
MJ Cole|0|UK|1|n
Sweet Female Attitude|0|UK|1|g
DJ Luck & MC Neat|9|UK|1|g
So Solid Crew|0|UK|1|g
Dizzee Rascal|0|UK|3|g
Skepta|0|UK|2|g
Wiley|0|UK|2|g
Stormzy|0|UK|3|g
Kano|0|UK|2|g
Roll Deep|0|UK|1|g
Shy FX|9|UK|1|g
Zed Bias|0|UK|1|g
Lethal Bizzle|0|UK|1|g
Ms. Dynamite|0|UK|2|g
The Streets|0|UK|2|nm
Jamie xx|0|UK|2|n
`
};

export const ARTISTS = [];
for (const g of Object.keys(RAW)) {
  RAW[g].trim().split("\n").forEach(line => {
    const [n, dec, c, tier, m, ja] = line.split("|");
    ARTISTS.push({n, ja: ja || null, g, dec: [...dec].map(d => D[d]), c, tier: +tier, m: [...(m || "")]});
  });
}

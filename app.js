"use strict";(()=>{var L={source:new URLSearchParams(location.search).has("mock")?"mock":"itunes",perRow:12,albumsPerArtist:4,artistsPerRow:3,cacheDays:7,crackleGain:.12,timeoutMs:12e3};var he=[{id:"jazz",name:"Jazz",sub:"Be-bop, cool, modal",hue:32},{id:"citypop",name:"City Pop / J-Fusion",sub:"Tokyo, nuit et n\xE9ons",hue:340},{id:"soul",name:"Soul / R&B",sub:"Voix, cuivres, velours",hue:14},{id:"hiphop",name:"Hip-Hop / Rap",sub:"Boucles et rimes",hue:48},{id:"rock",name:"Rock",sub:"Guitares, de 60 \xE0 2000",hue:8},{id:"electro",name:"\xC9lectronique",sub:"Synth\xE9s et machines",hue:200},{id:"blues",name:"Blues",sub:"Racines et douze mesures",hue:220},{id:"funk",name:"Funk",sub:"Basse, groove, cuivres",hue:285},{id:"reggae",name:"Reggae",sub:"Roots, dub, Kingston",hue:130},{id:"chanson",name:"Chanson fran\xE7aise",sub:"Textes et velours",hue:175}],ge=[{id:"n",label:"Nuit \xB7 Chill"},{id:"g",label:"Groove \xB7 Enjou\xE9"},{id:"i",label:"Instrumental"},{id:"m",label:"M\xE9lancolique"}],me=[{id:1,label:"P\xE9pites",one:"P\xE9pite"},{id:2,label:"Cultes",one:"Culte"},{id:3,label:"Incontournables",one:"Incontournable"}],fe=[{id:"album",label:"Album (LP)"},{id:"ep",label:"EP"},{id:"single",label:"Single"}],D={US:"\xC9tats-Unis",UK:"Royaume-Uni",FR:"France",JP:"Japon",BR:"Br\xE9sil",JM:"Jama\xEFque",DE:"Allemagne",CA:"Canada",IE:"Irlande",BE:"Belgique",NG:"Nig\xE9ria",CM:"Cameroun",ML:"Mali",IT:"Italie",GR:"Gr\xE8ce",NO:"Norv\xE8ge",SE:"Su\xE8de",PL:"Pologne",ET:"\xC9thiopie",BJ:"B\xE9nin",ZA:"Afrique du Sud",CI:"C\xF4te d'Ivoire"},ft={5:1950,6:1960,7:1970,8:1980,9:1990,0:2e3},Ne={jazz:`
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
St\xE9phane Grappelli|567|FR|2|n
Michel Petrucciani|89|FR|2|n
Ant\xF4nio Carlos Jobim|6|BR|3|n
Jo\xE3o Gilberto|56|BR|3|n
Astrud Gilberto|6|BR|2|n
S\xE9rgio Mendes|6|BR|2|g
Marcos Valle|67|BR|1|g
Tamba Trio|6|BR|1|n
Jan Johansson|6|SE|1|nm
Tomasz Sta\u0144ko|6|PL|1|m
Tubby Hayes|6|UK|1|g
Courtney Pine|89|UK|2|g
`,citypop:`
Tatsuro Yamashita|78|JP|3|gn|\u5C71\u4E0B\u9054\u90CE
Mariya Takeuchi|8|JP|3|n|\u7AF9\u5185\u307E\u308A\u3084
Toshiki Kadomatsu|8|JP|2|g|\u89D2\u677E\u654F\u751F
Junko Ohashi|78|JP|2|g|\u5927\u6A4B\u7D14\u5B50
Taeko Onuki|78|JP|2|n|\u5927\u8CAB\u5999\u5B50
Meiko Nakahara|8|JP|1|g|\u4E2D\u539F\u3081\u3044\u3053
Miki Matsubara|8|JP|2|g|\u677E\u539F\u307F\u304D
Anri|8|JP|2|g|\u674F\u91CC
Minako Yoshida|78|JP|2|n|\u5409\u7530\u7F8E\u5948\u5B50
Akina Nakamori|8|JP|3|gm|\u4E2D\u68EE\u660E\u83DC
Seiko Matsuda|8|JP|3|g|\u677E\u7530\u8056\u5B50
Momoko Kikuchi|8|JP|1|n|\u83CA\u6C60\u6843\u5B50
Haruomi Hosono|78|JP|2|ni|\u7D30\u91CE\u6674\u81E3
Kiyotaka Sugiyama|8|JP|1|n|\u6749\u5C71\u6E05\u8CB4
Omega Tribe|8|JP|1|g|\u30AA\u30E1\u30AC\u30C8\u30E9\u30A4\u30D6
Hiroshi Sato|8|JP|1|n|\u4F50\u85E4\u535A
Masayoshi Takanaka|78|JP|2|gi|\u9AD8\u4E2D\u6B63\u7FA9
T-SQUARE|8|JP|2|gi
Casiopea|78|JP|2|gi|\u30AB\u30B7\u30AA\u30DA\u30A2
Ryo Fukui|7|JP|1|ni|\u798F\u5C45\u826F
Sadao Watanabe|678|JP|2|ni|\u6E21\u8FBA\u8C9E\u592B
Toshiko Akiyoshi|56|JP|2|i|\u79CB\u5409\u654F\u5B50
Yumi Matsutoya|78|JP|3|nm|\u677E\u4EFB\u8C37\u7531\u5B9F
Eiichi Ohtaki|78|JP|3|ng|\u5927\u6EDD\u8A60\u4E00
Akiko Yano|78|JP|2|n|\u77E2\u91CE\u9855\u5B50
Happy End|7|JP|1|n|\u306F\u3063\u3074\u3044\u3048\u3093\u3069
Tomoko Aran|8|JP|1|n
Junko Yagami|78|JP|1|g|\u516B\u795E\u7D14\u5B50
Kingo Hamada|8|JP|1|g|\u6FF1\u7530\u91D1\u543E
Cornelius|9|JP|2|g
Pizzicato Five|9|JP|2|g|\u30D4\u30C1\u30AB\u30FC\u30C8\u30FB\u30D5\u30A1\u30A4\u30F4
Flipper's Guitar|9|JP|1|n
Ryuichi Sakamoto|8|JP|2|ni|\u5742\u672C\u9F8D\u4E00
Hiroko Yakushimaru|8|JP|1|g|\u85AC\u5E2B\u4E38\u3072\u308D\u5B50
`,soul:`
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
Beyonc\xE9|0|US|3|g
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
`,hiphop:`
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
Supr\xEAme NTM|9|FR|2|g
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
`,rock:`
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
Os Mutantes|6|BR|1|g
Flower Travellin' Band|7|JP|1|g
Les Rita Mitsouko|8|FR|2|g
T\xE9l\xE9phone|78|FR|2|g
Noir D\xE9sir|9|FR|2|m
Indochine|8|FR|2|g
Phoenix|0|FR|2|g
Magma|7|FR|1|i
`,electro:`
Kraftwerk|7|DE|3|i
Daft Punk|90|FR|3|g
Air|9|FR|3|n
Jean-Michel Jarre|78|FR|2|i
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
Giorgio Moroder|78|IT|2|g
Depeche Mode|8|UK|3|m
New Order|8|UK|3|g
Yellow Magic Orchestra|78|JP|2|g
Tangerine Dream|7|DE|2|i
Vangelis|78|GR|2|i
Cluster|7|DE|1|i
Harmonia|7|DE|1|ni
Justice|0|FR|2|g
Cassius|9|FR|1|g
Basement Jaxx|90|UK|1|g
Fatboy Slim|9|UK|2|g
R\xF6yksopp|0|NO|2|n
Four Tet|0|UK|2|ni
Burial|0|UK|2|mn
Bonobo|0|UK|2|n
Jon Hopkins|0|UK|1|ni
Squarepusher|9|UK|1|i
Stereolab|9|UK|1|n
Jean-Jacques Perrey|6|FR|1|gi
Delia Derbyshire|6|UK|1|i
Susumu Yokota|90|JP|1|ni
`,blues:`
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
Ali Farka Tour\xE9|89|ML|2|nm
Tinariwen|0|ML|2|nm
Junior Kimbrough|9|US|1|m
R.L. Burnside|9|US|1|g
The Black Keys|0|US|2|g
Skip James|5|US|1|m
Mississippi John Hurt|5|US|1|n
`,funk:`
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
Fela Kuti|7|NG|2|g
Manu Dibango|7|CM|2|g
Tony Allen|7|NG|1|g
Orchestre Poly-Rythmo de Cotonou|7|BJ|1|g
Mulatu Astatke|6|ET|1|ni
Jorge Ben Jor|67|BR|2|g
Tim Maia|7|BR|2|g
Cymande|7|UK|1|g
The J.B.'s|7|US|1|g
Maceo Parker|79|US|1|g
Graham Central Station|7|US|1|g
Betty Davis|7|US|1|g
Lyn Collins|7|US|1|g
Incredible Bongo Band|7|US|1|g
Herbie Hancock & The Headhunters|7|US|2|gi
`,reggae:`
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
`,chanson:`
\xC9dith Piaf|5|FR|3|m
Yves Montand|5|FR|2|g
Charles Aznavour|56|FR|3|m
Georges Brassens|56|FR|3|n
Juliette Gr\xE9co|5|FR|2|n
Boris Vian|5|FR|1|g
Serge Gainsbourg|67|FR|3|nm
Jacques Brel|56|BE|3|m
Fran\xE7oise Hardy|6|FR|3|nm
Barbara|6|FR|2|m
L\xE9o Ferr\xE9|56|FR|2|m
Jean-Jacques Goldman|8|FR|3|g
Francis Cabrel|8|FR|3|n
Alain Bashung|89|FR|2|m
Renaud|8|FR|3|g
Daniel Balavoine|78|FR|2|g
Michel Polnareff|67|FR|2|g
Claude Fran\xE7ois|67|FR|2|g
Michel Berger|78|FR|2|n
France Gall|67|FR|2|g
Jacques Dutronc|67|FR|2|g
Nino Ferrer|67|FR|1|g
Bernard Lavilliers|78|FR|1|m
Jane Birkin|678|FR|2|nm
Brigitte Fontaine|67|FR|1|i
Henri Salvador|56|FR|2|ng
Catherine Ribeiro|7|FR|1|m
V\xE9ronique Sanson|7|FR|2|n
Alain Souchon|78|FR|2|n
Laurent Voulzy|78|FR|2|n
\xC9tienne Daho|89|FR|2|n
Myl\xE8ne Farmer|89|FR|2|m
Benjamin Biolay|0|FR|2|nm
Vincent Delerm|0|FR|1|n
Anne Sylvestre|67|FR|1|n
Dalida|67|FR|2|g
`},Q=[];for(let e of Object.keys(Ne))Ne[e].trim().split(`
`).forEach(t=>{let[i,n,r,o,c,l]=t.split("|");Q.push({n:i,ja:l||null,g:e,dec:[...n].map(u=>ft[u]),c:r,tier:+o,m:[...c||""]})});var h=e=>document.getElementById(e),Oe=e=>new Promise(t=>setTimeout(t,e)),Gt=matchMedia("(prefers-reduced-motion: reduce)").matches,B=e=>e.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]/g," ");function He(e){return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function H(e){let t=2166136261;for(let i of String(e))t^=i.charCodeAt(0),t=Math.imul(t,16777619);return t>>>0}var ze=[["#c8553d","#f2b36b"],["#2f6f73","#9fd6c4"],["#6a4c93","#f28fad"],["#1d3557","#a8c7e7"],["#b8860b","#f6e27a"],["#3b6e3b","#d4e79e"],["#0f4c5c","#e36414"],["#9a031e","#fb8b24"],["#5f0f40","#e9b44c"],["#264653","#e9c46a"],["#7b2d26","#f0d9b5"],["#2b2d42","#ef8354"]];var ye=e=>typeof e=="string"&&/^https:\/\/[^\s"'()<>\\]+$/.test(e)?e:null;function G(e){if(!e||typeof e.t!="string"||!e.t)return null;let[t,i]=ze[H(e.id||e.t)%ze.length];return{id:String(e.id),t:e.t.slice(0,80),a:String(e.a||"").slice(0,80),c1:t,c2:i,p:H(e.id||e.t)%6,cover:ye(e.cover),preview:ye(e.preview),url:ye(e.url),year:Number.isFinite(+e.year)&&+e.year>0?+e.year:null,genre:typeof e.genre=="string"&&e.genre?e.genre.slice(0,30):null,fmt:["album","ep","single"].includes(e.fmt)?e.fmt:"album"}}function ee(e){return new Promise((t,i)=>{let n="vb_"+Math.random().toString(36).slice(2),r=document.createElement("script"),o=(l,u)=>{clearTimeout(c),delete window[n],r.remove(),l(u)},c=setTimeout(()=>o(i,new Error("d\xE9lai d\xE9pass\xE9")),L.timeoutMs);window[n]=l=>o(t,l),r.onerror=()=>o(i,new Error("r\xE9seau")),r.src=e+(e.includes("?")?"&":"?")+"callback="+n,document.head.appendChild(r)})}var k={tokens:3,max:3,every:3500,last:performance.now(),queue:[],timer:0};function yt(){let e=performance.now(),t=Math.floor((e-k.last)/k.every);t>0&&(k.tokens=Math.min(k.max,k.tokens+t),k.last+=t*k.every)}function qe(){for(clearTimeout(k.timer),yt();k.tokens>0&&k.queue.length;){k.queue.sort((t,i)=>t.prio-i.prio);let e=k.queue.shift();k.tokens--,e.run().then(e.res,e.rej)}k.queue.length&&(k.timer=setTimeout(qe,Math.max(200,k.every-(performance.now()-k.last))))}var St=(e,t,i)=>new Promise((n,r)=>{k.queue.push({run:e,prio:t,tag:i,res:n,rej:r}),qe()});var Z={err:""},bt=e=>new Promise(t=>setTimeout(t,e));async function vt(e){let t="";for(let i=0;i<3;i++)try{let n=await fetch(e,{mode:"cors"});if(!n.ok)throw new Error("http "+n.status);let r=await n.json();return Z.err="",r}catch(n){t="fetch : "+(n&&n.message||n),Z.err=t,i<2&&await bt(1200+i*1500)}try{let i=await ee(e);return Z.err="",i}catch(i){throw Z.err=t+" \xB7 jsonp : "+(i&&i.message),i}}async function We(){let e="https://itunes.apple.com/search?term=jack+johnson&media=music&entity=song&limit=1&country=FR",t=[],i=performance.now();try{let n=await ee(e);t.push(["JSONP","ok ("+(n.resultCount||0)+" r\xE9sultat, "+Math.round(performance.now()-i)+" ms)",!0])}catch(n){t.push(["JSONP","\xE9chec : "+(n&&n.message),!1])}i=performance.now();try{let n=await fetch(e,{mode:"cors"}),r=await n.json();t.push(["fetch",n.ok?"ok ("+Math.round(performance.now()-i)+" ms)":"http "+n.status,n.ok])}catch(n){t.push(["fetch","\xE9chec : "+(n&&n.message),!1])}i=performance.now();try{let n=await ee("https://api.deezer.com/search?q=daft%20punk&limit=1&output=jsonp");t.push(["Deezer (JSONP)","ok ("+(n&&n.data?n.data.length:0)+" r\xE9sultat, "+Math.round(performance.now()-i)+" ms)",!0])}catch(n){t.push(["Deezer (JSONP)","\xE9chec : "+(n&&n.message),!1])}try{let n=await fetch("https://is1-ssl.mzstatic.com/image/thumb/Music/v4/00/00/00/00000000-0000-0000-0000-000000000000/x.jpg",{mode:"no-cors"});t.push(["images Apple","joignables",!0])}catch(n){t.push(["images Apple","\xE9chec : "+(n&&n.message),!1])}return t}async function je(e,t,i,n){let r="https://itunes.apple.com/search?term="+encodeURIComponent(e)+"&media=music&entity=song&limit=40&country="+encodeURIComponent(t),o=await St(()=>vt(r),i,n);return Array.isArray(o&&o.results)?o.results:[]}var Se=/best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|\blive\b/i;function $e(e,t){let i=new Map;for(let r of e)r.wrapperType!=="track"||!r.previewUrl||!r.collectionId||!r.collectionName||i.has(r.collectionId)||i.set(r.collectionId,G({id:r.collectionId,t:String(r.collectionName).replace(/\s+-\s+(Single|EP)$/i,""),a:r.artistName,cover:(r.artworkUrl100||"").replace(/\/100x100bb\./,"/400x400bb."),preview:r.previewUrl,url:r.collectionViewUrl,year:(r.releaseDate||"").slice(0,4),genre:r.primaryGenreName,fmt:/\s-\sSingle$/i.test(r.collectionName)?"single":/\s-\sEP$/i.test(r.collectionName)?"ep":r.trackCount&&r.trackCount<=3?"single":r.trackCount&&r.trackCount<=6?"ep":"album"}));let n=r=>(t&&!(r.year>=t&&r.year<t+10)?2:0)+(Se.test(r.t)?1:0);return[...i.values()].filter(Boolean).sort((r,o)=>n(r)-n(o))}function Ut(e){try{let t=JSON.parse(localStorage.getItem(e)||"null");if(!t||Date.now()-t.at>L.cacheDays*864e5)return null;let i=t.albums.map(G).filter(Boolean);return i.length?i:null}catch{return null}}function kt(e,t){try{localStorage.setItem(e,JSON.stringify({at:Date.now(),albums:t}))}catch{}}var Ct=e=>{try{let t=JSON.parse(localStorage.getItem(e)||"null");if(t&&Date.now()-t.at<3*36e5)return t.albums.map(G).filter(Boolean)}catch{}return null};async function Ve(e,t=50){let i=await ee("https://api.deezer.com/search?q="+encodeURIComponent(e)+"&limit="+t+"&output=jsonp");return Array.isArray(i&&i.data)?i.data:[]}function Ye(e,t){let i=new Map;for(let n of e)!n.preview||!n.album||!n.album.id||!n.album.title||i.has(n.album.id)||i.set(n.album.id,G({id:"dz"+n.album.id,t:n.album.title.replace(/\s+-\s+(Single|EP)$/i,""),a:n.artist&&n.artist.name||"",cover:n.album.cover_big||n.album.cover_medium,preview:n.preview,url:n.link,year:t||null,genre:null}));return[...i.values()].filter(Boolean).sort((n,r)=>Se.test(n.t)-Se.test(r.t))}async function be(e){return Ye(await Ve(e,60),0).slice(0,30)}var z={at:0,n:0},ve=()=>z.n>=2&&Date.now()-z.at<3e5;var Ge=(e,t)=>{let i=B(e||"").replace(/\s+/g,"");if(!i)return!0;let n=B(t.n).replace(/\s+/g,""),r=B(t.n).split(/\s+/).sort((o,c)=>c.length-o.length)[0]||"";return i.includes(n)||r.length>=4&&i.includes(r)};function wt(e){let t=He(H(e.n));return Array.from({length:6},(i,n)=>G({id:"m"+H(e.n)+"-"+n,t:e.n.split(" ")[0]+" "+["Sessions","Live","Volume 2","Blue Hour","Reissue","Suite"][n],a:e.n,cover:null,preview:null,url:null,year:e.dec[Math.floor(t()*e.dec.length)]+Math.floor(t()*10),genre:null,fmt:n===5?"ep":"album"}))}var X=new Map;function Ue(e,t=5){if(X.has(e.n))return X.get(e.n);let i=Mt(e,t).finally(()=>X.delete(e.n));return X.set(e.n,i),i}async function Mt(e,t){if(L.source==="mock")return await Oe(150),wt(e);let i="vb6a:"+e.n,n=Ut(i);if(n)return n;if(!ve())try{let c=await je(e.ja||e.n,e.ja?"JP":"FR",t,e.n),l=$e(c.filter(u=>Ge(u.artistName,e)),0).slice(0,14);if(z.n=0,l.length)return kt(i,l),l}catch{z.n++,z.at=Date.now()}let r="vb6dza:"+e.n,o=Ct(r);if(o)return o;for(let c of[e.n,e.ja].filter(Boolean))try{let l=(await Ve('artist:"'+c+'"',60)).filter(p=>Ge(p.artist&&p.artist.name,e)),u=Ye(l,0).slice(0,14);if(u.length){try{localStorage.setItem(r,JSON.stringify({at:Date.now(),albums:u}))}catch{}return u}}catch{}return[]}async function _e(e){let t=await je(e,"FR",-1,"search");return $e(t,0).slice(0,30)}var a=(e,t,i)=>{let n=document.createElement(e);return t&&(n.className=t),i!=null&&(n.textContent=i),n},f={play:'<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',pause:'<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.4" height="14" rx="1.2"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.2"/></svg>',heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/></svg>',prev:'<svg viewBox="0 0 24 24"><path d="M6 5v14M19 5.5v13L9 12z"/></svg>',next:'<svg viewBox="0 0 24 24"><path d="M18 5v14M5 5.5v13L15 12z"/></svg>',left:'<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',right:'<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',down:'<svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',chev:'<svg viewBox="0 0 12 12"><path d="m2 4 4 4 4-4"/></svg>'},M=(e,t,i)=>{let n=a("button",e);return n.type="button",n.innerHTML=t,i&&n.setAttribute("aria-label",i),n},F="home",xe=(()=>{let e;return t=>{let i=h("toast");i.textContent=t,i.classList.add("on"),clearTimeout(e),e=setTimeout(()=>i.classList.remove("on"),3200)}})(),at="vb6:fav",C=[];try{C=JSON.parse(localStorage.getItem(at)||"[]")}catch{C=[]}var Qe=e=>C.some(t=>t.id===e.id);function Rt(){try{localStorage.setItem(at,JSON.stringify(C.slice(0,300)))}catch{}}function rt(e,t){let i=C.findIndex(n=>n.id===e.id);i>=0?C.splice(i,1):C.unshift({...e,row:t??(e.row!=null?e.row:null),note:e.fake?e.note:void 0}),Rt(),ht(),Je()}var Ce=new Set;function Je(){Ce.forEach(e=>e())}function Fe(e,t){let i=M(e,f.heart,"Ajouter \xE0 ma collection"),n=()=>{if(!i.isConnected){Ce.delete(n);return}let r=t();i.classList.toggle("on",!!r&&Qe(r))};return Ce.add(n),n(),i.addEventListener("click",r=>{r.stopPropagation();let o=t();o&&(rt(o,o.rowI),xe(Qe(o)?"Ajout\xE9 \xE0 ta collection":"Retir\xE9 de ta collection"))}),i}var J=e=>/^#[0-9a-f]{6}$/i.test(e)?e:"#52525b";function Ze(e,t){let i=J(t.c1),n=J(t.c2),r=(t.p||0)%6;e.style.background=`linear-gradient(135deg,${i},${n})`;let o=["<circle cx='70' cy='36' r='26' fill='rgba(0,0,0,.22)'/>","<rect x='-10' y='60' width='120' height='16' fill='rgba(0,0,0,.2)' transform='rotate(-20 50 50)'/>","<circle cx='50' cy='50' r='34' fill='none' stroke='rgba(0,0,0,.25)' stroke-width='6'/>","<path d='M0 100 50 20 100 100z' fill='rgba(0,0,0,.2)'/>","<rect x='14' y='14' width='72' height='72' fill='none' stroke='rgba(0,0,0,.28)' stroke-width='4'/>","<circle cx='30' cy='70' r='34' fill='rgba(255,255,255,.2)'/>"][r];e.insertAdjacentHTML("afterbegin",`<svg viewBox="0 0 100 100" preserveAspectRatio="none">${o}</svg>`),e.appendChild(a("em","",t.t))}function se(e,t){let i=a("div","cov");if(e.cover){let n=new Image;n.alt="",n.decoding="async",n.referrerPolicy="no-referrer",n.onerror=()=>{n.remove(),Ze(i,e)},n.src=t?e.cover.replace("400x400bb","600x600bb"):e.cover,i.appendChild(n)}else Ze(i,e);return i}var Ae=(e,t)=>(e%t+t)%t,q=e=>he.find(t=>t.id===e),le=e=>(me.find(t=>t.id===e)||{one:""}).one,ot=e=>{let t=e.slice();for(let i=t.length-1;i>0;i--){let n=Math.floor(Math.random()*(i+1));[t[i],t[n]]=[t[n],t[i]]}return t},ae=e=>({get:t=>e[t]||null});function st(e,t,i){let n=a("button","acard");return n.type="button",n.append(se(e),a("b","",e.t),a("span","",e.a)),n.addEventListener("click",()=>_(e,null,ae(t),i)),n}function Bt(){let e=a("div"),t=a("div","sh-top"),i=M("ib",f.down,"Fermer");i.addEventListener("click",K),t.append(a("span"),i),e.appendChild(t);let n=a("div","sh-body");n.append(a("h1","","Diagnostic"),a("p","sub","Teste la connexion aux catalogues depuis cet appareil."));let r=a("div","notes");r.appendChild(a("p","","Test en cours\u2026")),n.appendChild(r);let o=[["R\xE9seau",navigator.onLine?"en ligne":"hors ligne",navigator.onLine]];We().then(c=>{r.textContent="",o.concat(c).forEach(([l,u,p])=>{let m=a("p","",(p?"\u2713 ":"\u2717 ")+l+" : "+u);p||(m.style.color="#fca5a5"),r.appendChild(m)}),r.appendChild(a("p","","Si iTunes est en \xE9chec mais Deezer en succ\xE8s, l'app utilise Deezer automatiquement."))}),e.appendChild(n),Ee(e)}function Tt(){let e=h("v-home");e.textContent="";let t=a("div","hhead"),i=a("div");i.append(a("div","mono","Disquaire"),a("h1","serif","Quelle all\xE9e ?"));let n=a("button","mono diag","Diagnostic");n.type="button",n.addEventListener("click",Bt),t.append(i,n),e.appendChild(t);let r=a("button","surprise");r.type="button";let o=a("div","disc"),c=a("div");c.append(a("b","serif","Bac surprise"),a("span","","Un tirage au hasard, plut\xF4t p\xE9pites et cultes")),r.append(o,c),r.addEventListener("click",()=>Me("surprise")),e.appendChild(r);let l=a("div","aisles");he.forEach(u=>{let p=a("button","tile");p.type="button",p.style.background=`linear-gradient(155deg,hsl(${u.hue} 34% 23%),hsl(${u.hue} 28% 10%))`,p.append(a("b","serif",u.name),a("span","",u.sub)),p.addEventListener("click",()=>Me(u.id)),l.appendChild(p)}),e.append(l)}var Pe=()=>({dec:new Set,c:new Set,tier:new Set,fmt:new Set,mood:new Set}),s={g:"jazz",f:Pe(),list:[],cursor:0,pool:[],i:0,tok:0,done:!1,dirty:!1,ids:new Set},Y=()=>s.pool.length>0,W=e=>s.pool.length?s.pool[Ae(s.i+e,s.pool.length)]:null,lt=()=>({get:e=>s.pool.length?s.pool[Ae(e,s.pool.length)]:null,infinite:!0}),we=()=>Q.filter(e=>s.g==="surprise"||e.g===s.g),ct=e=>{let t=s.f;return(!t.dec.size||e.dec.some(i=>t.dec.has(i)))&&(!t.c.size||t.c.has(e.c))&&(!t.tier.size||t.tier.has(e.tier))&&(!t.mood.size||e.m.some(i=>t.mood.has(i)))},xt=e=>{let t=s.f;return!(t.fmt.size&&!t.fmt.has(e.fmt||"album")||t.dec.size&&e.year&&!t.dec.has(Math.floor(e.year/10)*10))},Jt=()=>s.f.dec.size+s.f.c.size+s.f.tier.size+s.f.fmt.size+s.f.mood.size;function Me(e){s.g=e,s.f=Pe(),V("crate"),ce()}function Ft(){let e=we().filter(ct);return s.g!=="surprise"?ot(e):e.map(t=>({a:t,k:Math.random()*(t.tier===3?.5:t.tier===2?.85:1)})).sort((t,i)=>i.k-t.k).slice(0,24).map(t=>t.a)}function ce(){s.tok++,s.pool=[],s.ids=new Set,s.i=0,s.cursor=0,s.done=!1,s.dirty=!1,s.list=Ft(),Pt(),dt(s.tok,3)}async function dt(e,t){if(e!==s.tok)return;let i=s.list.slice(s.cursor,s.cursor+t);if(s.cursor+=i.length,!i.length){s.done=!0,F==="crate"&&(j(),$());return}await Promise.all(i.map(async n=>{let r=[];try{r=await Ue(n,-1)}catch{}e===s.tok&&At(n,r)})),e===s.tok&&(s.cursor>=s.list.length?(s.done=!0,F==="crate"&&(j(),$())):s.pool.length<90&&setTimeout(()=>dt(e,1),300))}function At(e,t){let i=s.pool.length;if(ot(t.filter(r=>!s.ids.has(r.id)&&xt(r))).slice(0,8).forEach(r=>{s.ids.add(r.id);let o={...r,x:{c:e.c,tier:e.tier,g:e.g,ar:e.n}},c=s.i+4,l=s.pool.length,u=l<=c?l:c+Math.floor(Math.random()*(l-c+1));s.pool.splice(u,0,o)}),F!=="crate")return;(i<4||i===0)&&(j(),$(),Je());let n=h("pcount");n&&(n.textContent=s.pool.length+" disques sortis")}function Pt(){let e=h("v-crate");e.textContent="";let t=s.g==="surprise",i=t?{name:"Bac surprise"}:q(s.g),n=a("div","atop"),r=M("ib",f.left,"Retour aux all\xE9es");r.addEventListener("click",()=>V("home"));let o=a("div","tt");o.append(a("div","mono",t?"Tirage au hasard":"All\xE9e"),a("h1","serif",i.name));let c=a("button","fbtn");c.type="button",c.id="fbtn",c.addEventListener("click",()=>re(!0)),n.append(r,o,c),e.appendChild(n);let l=a("div","activef");l.id="activef",e.appendChild(l);let u=a("div","stackwrap");u.id="stack",e.appendChild(u);let p=a("div","cinfo");p.id="cinfo",e.appendChild(p);let m=a("div","crow"),b=M("rb",f.left,"Disque pr\xE9c\xE9dent"),g=M("rb",f.right,"Disque suivant"),U=a("button","big");U.type="button",U.innerHTML=f.play+"<span>\xC9couter</span>",b.addEventListener("click",()=>Be(-1)),g.addEventListener("click",()=>Be(1)),U.addEventListener("click",()=>{Y()&&N(W(0),null,lt(),s.i)}),m.append(b,U,Fe("rb",()=>W(0)),g),e.appendChild(m);let y=a("div","afoot"),v=a("span","",s.pool.length?s.pool.length+" disques sortis":"");if(v.id="pcount",y.appendChild(v),t){let x=a("button","ghostlink","Nouveau tirage");x.type="button",x.addEventListener("click",ce),y.appendChild(x)}else y.appendChild(a("span","","Glisse pour feuilleter, sans fin"));e.appendChild(y);let w=a("div","scrim");w.id="scrim",w.addEventListener("click",()=>re(!1)),e.appendChild(w);let R=a("div","drawer");R.id="drawer",e.appendChild(R),Re(),j(),$()}function Re(){let e=Jt(),t=h("fbtn");t&&(t.textContent="",t.append(a("span","","Filtres")),e&&t.append(a("i","",String(e))),t.classList.toggle("on",e>0));let i=h("activef");if(!i)return;i.textContent="";let n=(r,o,c)=>{let l=a("button","achip");l.type="button",l.append(a("span","",r),a("b","","\xD7")),l.addEventListener("click",()=>{o.delete(c),ce()}),i.appendChild(l)};s.f.dec.forEach(r=>n(r+"s",s.f.dec,r)),s.f.c.forEach(r=>n(D[r]||r,s.f.c,r)),s.f.tier.forEach(r=>n(le(r),s.f.tier,r)),s.f.fmt.forEach(r=>n((fe.find(o=>o.id===r)||{}).label,s.f.fmt,r)),s.f.mood.forEach(r=>n((ge.find(o=>o.id===r)||{}).label,s.f.mood,r)),i.style.display=e?"flex":"none"}function re(e){let t=h("drawer"),i=h("scrim");t&&(e?(ut(),t.classList.add("on"),i.classList.add("on")):(t.classList.remove("on"),i.classList.remove("on"),s.dirty&&ce()))}function ut(){let e=h("drawer");e.textContent="";let t=a("div","dhead"),i=a("b","serif","Affiner le bac"),n=a("span","mono","");n.id="dcount";let r=M("ib",f.down,"Fermer");r.addEventListener("click",()=>re(!1)),t.append(a("div","",""),r),t.firstChild.append(i,n),e.appendChild(t);let o=a("div","dbody");e.appendChild(o);let c={};we().forEach(g=>{c[g.c]=(c[g.c]||0)+1});let l=[["\xC9poque",[1950,1960,1970,1980,1990,2e3].map(g=>[g,g+"s"]),s.f.dec],["Origine",Object.keys(c).sort((g,U)=>c[U]-c[g]).map(g=>[g,D[g]||g]),s.f.c],["Raret\xE9",me.map(g=>[g.id,g.label]),s.f.tier],["Format",fe.map(g=>[g.id,g.label]),s.f.fmt],["Ambiance",ge.map(g=>[g.id,g.label]),s.f.mood]],u=()=>{let g=we().filter(ct).length;n.textContent=g+(g>1?" artistes":" artiste"),n.style.color=g?"":"#fca5a5"};l.forEach(([g,U,y])=>{let v=a("div","fgroup");v.appendChild(a("div","mono",g));let w=a("div","fchips");U.forEach(([R,x])=>{let A=a("button","chip"+(y.has(R)?" on":""),x);A.type="button",A.addEventListener("click",()=>{y.has(R)?y.delete(R):y.add(R),A.classList.toggle("on",y.has(R)),s.dirty=!0,u(),Re()}),w.appendChild(A)}),v.appendChild(w),o.appendChild(v)});let p=a("div","dfoot"),m=a("button","big ghost","R\xE9initialiser");m.type="button",m.addEventListener("click",()=>{s.f=Pe(),s.dirty=!0,ut(),Re()});let b=a("button","big","Voir le bac");b.type="button",b.addEventListener("click",()=>re(!1)),p.append(m,b),e.appendChild(p),u()}function E(e,t,i){t?(e.style.transform=`translate(0,${-t*20}px) scale(${1-t*.06})`,e.style.opacity=String(1-t*.2)):(e.style.transform=`translate(${i}px,0) rotate(${i/20}deg)`,e.style.opacity="1")}function j(){let e=h("stack");if(e){if(e.textContent="",!Y()){let t=a("div","scard skel");t.appendChild(a("div","cov")),e.appendChild(t);return}for(let t=3;t>=0;t--){let i=a("div","scard");i.append(se(W(t),!0)),i.style.zIndex=String(10-t),E(i,t,0),e.appendChild(i)}}}function $(){let e=h("cinfo");if(!e)return;if(e.textContent="",!Y()){s.done?e.append(a("h2","serif","Aucun disque ne correspond"),a("p","","\xC9largis les filtres pour remplir le bac.")):e.append(a("h2","serif","Je sors le bac\u2026"),a("p","","Quelques secondes"));return}let t=W(0),i=t.x||{};e.append(a("h2","serif",t.t),a("p","",t.a),a("div","mono",[t.year,i.tier?le(i.tier):"",D[i.c]||""].filter(Boolean).join(" \xB7 ")))}var ne=!1;function Be(e){if(ne||!Y())return;ne=!0;let t=h("stack"),i=t.lastElementChild;i.style.transform=`translate(${e*-420}px,0) rotate(${e*-22}deg)`,i.style.opacity="0",[...t.children].reverse().slice(1).forEach((n,r)=>E(n,r,0)),setTimeout(()=>{s.i=Ae(s.i+e,s.pool.length),j(),$(),Je(),ne=!1},260)}(function(){let t=0,i=0,n=0,r=0,o=!1,c=null,l=()=>h("stack");document.addEventListener("pointerdown",p=>{let m=l();if(!(!m||!m.contains(p.target)||ne||!Y())){o=!0,t=p.clientX,i=p.clientY,n=0,r=Date.now(),c=m.lastElementChild,c.classList.add("drag");try{m.setPointerCapture(p.pointerId)}catch{}}}),document.addEventListener("pointermove",p=>{if(!o)return;n=p.clientX-t,E(c,0,n),[...l().children].reverse().slice(1).forEach((b,g)=>{let U=g+1,y=Math.min(1,Math.abs(n)/160);E(b,Math.max(0,U-y),0)})});let u=p=>{if(!o)return;o=!1,c.classList.remove("drag");let m=Date.now()-r<300;if(Math.abs(n)<8&&Math.abs(p.clientY-i)<8&&m){E(c,0,0),_(W(0),null,lt(),s.i);return}Math.abs(n)>90||m&&Math.abs(n)>40?Be(n<0?1:-1):(E(c,0,0),[...l().children].reverse().slice(1).forEach((b,g)=>E(b,g+1,0)))};document.addEventListener("pointerup",u),document.addEventListener("pointercancel",u)})();var Xe=0,ke=0,Te="";function pt(){let e=h("v-explore");e.textContent="";let t=a("div","pad");t.append(a("div","mono","Rechercher"),a("h1","serif","Explorer")),e.appendChild(t);let i=a("label","search");i.innerHTML='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>';let n=a("input");n.type="search",n.id="q",n.placeholder="Un artiste, un album\u2026",n.enterKeyHint="search",n.autocomplete="off",n.value=Te,i.appendChild(n),e.appendChild(i);let r=a("div");r.id="exout",e.appendChild(r),n.addEventListener("input",()=>{Te=n.value,clearTimeout(Xe),Xe=setTimeout(()=>et(r),380)}),n.addEventListener("keydown",o=>{o.key==="Enter"&&n.blur()}),et(r)}async function et(e){let t=++ke,i=Te.trim(),n=B(i).trim();if(e.textContent="",!n){e.appendChild(a("div","empty",`Tape le nom d'un artiste pour ouvrir sa page,
ou d'un album pour le retrouver.`)),e.lastChild.style.whiteSpace="pre-line";return}let r=Q.filter(o=>B(o.n).includes(n)).slice(0,8);if(r.length){let o=a("div","sechead");o.appendChild(a("h2","serif","Artistes du disquaire")),e.appendChild(o),r.forEach(c=>{let l=a("button","lrow");l.type="button";let u=a("div");u.append(a("b","",c.n),a("span","",q(c.g).name+" \xB7 "+(D[c.c]||c.c)+" \xB7 "+le(c.tier)));let p=a("div","ic");p.innerHTML=f.right;let m=a("div","cov");m.style.background=`linear-gradient(135deg,hsl(${q(c.g).hue} 40% 36%),hsl(${q(c.g).hue} 35% 16%))`,l.append(m,u,p),l.addEventListener("click",()=>Et(c)),e.appendChild(l)})}if(i.length>=3){let o=a("div","sechead");o.style.paddingTop="18px",o.appendChild(a("h2","serif","Albums")),e.appendChild(o);let c=a("div","empty","Recherche\u2026");e.appendChild(c);try{let l;try{l=ve()?await be(i):await _e(i)}catch{l=await be(i)}if(t!==ke)return;if(c.remove(),!l.length){e.appendChild(a("div","empty","Aucun album trouv\xE9."));return}let u=a("div","grid");l.forEach((p,m)=>u.appendChild(st(p,l,m))),e.appendChild(u)}catch{t===ke&&(c.textContent="Recherche indisponible pour l'instant.")}}}function Et(e){let t=a("div"),i=a("div","sh-top"),n=M("ib",f.down,"Fermer");n.addEventListener("click",K),i.append(a("span"),n),t.appendChild(i);let r=a("div","rpage-h");r.append(a("div","mono",q(e.g).name+" \xB7 "+(D[e.c]||e.c)),a("h1","serif",e.n),a("p","sub",le(e.tier)+" \xB7 "+e.dec.map(u=>u+"s").join(", ")));let o=a("div","acts"),c=a("button","big");c.type="button",c.innerHTML=f.play+"<span>Tout \xE9couter</span>",o.appendChild(c),r.appendChild(o),t.appendChild(r);let l=a("div","grid");l.appendChild(a("div","empty","Chargement\u2026")),t.appendChild(l),Ue(e,-1).then(u=>{if(l.isConnected){if(l.textContent="",!u.length){l.appendChild(a("div","empty","Aucun album disponible pour cet artiste."));return}u.forEach((p,m)=>l.appendChild(st(p,u,m))),c.onclick=()=>{N(u[0],null,ae(u),0),K()}}}).catch(()=>{l.textContent="",l.appendChild(a("div","empty","Chargement impossible pour l'instant."))}),Ee(t)}function ht(){let e=h("v-coll");e.textContent="";let t=a("div","pad");if(t.append(a("h1","","Collection"),a("p","sub",C.length?C.length+(C.length>1?" disques mis de c\xF4t\xE9":" disque mis de c\xF4t\xE9"):"Ta pile personnelle")),e.appendChild(t),!C.length){e.appendChild(a("div","empty",`Rien pour l'instant.
Appuie sur le c\u0153ur d'un disque pour le garder ici.`)),e.lastChild.style.whiteSpace="pre-line";return}let i=a("div","acts pad"),n=a("button","big");n.type="button",n.innerHTML=f.play+"<span>Tout \xE9couter</span>",n.addEventListener("click",()=>N(C[0],C[0].row,ae(C.slice()),0)),i.appendChild(n),e.appendChild(i);let r=a("div");r.style.marginTop="10px",C.forEach((o,c)=>{let l=a("div","lrow");l.setAttribute("role","button"),l.tabIndex=0,l.style.cursor="pointer";let u=a("div");u.append(a("b","",o.t),a("span","",o.a+(o.year?" \xB7 "+o.year:"")+(o.fake?" \xB7 imaginaire":"")));let p=M("ic on",f.heart,"Retirer");p.addEventListener("click",m=>{m.stopPropagation(),rt(o)}),l.append(se(o),u,p),l.addEventListener("click",()=>_(o,o.row,ae(C.slice()),c)),r.appendChild(l)}),e.appendChild(r)}var gt=!1;function Ee(e){let t=h("sheetin");t.textContent="",t.appendChild(e),h("sheet").scrollTop=0,h("sheet").classList.add("on"),h("sheet").setAttribute("aria-hidden","false"),gt=!0}function K(){h("sheet").classList.remove("on"),h("sheet").setAttribute("aria-hidden","true"),gt=!1}var te=new Map,tt=e=>e.replace(/\s*[\(\[][^)\]]*[\)\]]/g,"").replace(/\s+-\s+.*$/,"").trim();function Lt(e){let t=e.replace(/\s+/g," ").split(/(?<=[.!?])\s+/),i="";for(let n of t)if(i&&i.length+n.length>400||(i+=(i?" ":"")+n,i.length>=230))break;return i.length>420?i.slice(0,417).replace(/\s+\S*$/,"")+"\u2026":i}async function Dt(e){let t="vb4n:"+e.id;if(te.has(t))return te.get(t);try{let o=JSON.parse(localStorage.getItem(t)||"null");if(o&&Date.now()-o.at<(o.v?30:3)*864e5)return te.set(t,o.v),o.v}catch{}let i=null,n=B(tt(e.t)).trim(),r=B(e.a).trim().split(" ")[0];if(n.length>=2&&r.length>=2)for(let o of["fr","en"]){try{let c=encodeURIComponent(tt(e.t)+" "+e.a),l=await(await fetch(`https://${o}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${c}&srlimit=4&format=json&origin=*`)).json();for(let u of l.query&&l.query.search||[]){if(!B(u.title).includes(n))continue;let p=await(await fetch(`https://${o}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(u.title.replace(/ /g,"_"))}`)).json(),m=p.extract||"";if(!(!m||!B(m).includes(r))){i={text:Lt(m),url:p.content_urls&&p.content_urls.desktop&&p.content_urls.desktop.page||null};break}}}catch{}if(i)break}te.set(t,i);try{localStorage.setItem(t,JSON.stringify({at:Date.now(),v:i}))}catch{}return i}function _(e,t,i,n){let r=a("div"),o=a("div","sh-top"),c=M("ib",f.down,"Fermer");c.addEventListener("click",K),o.append(a("span"),c),r.appendChild(o);let l=a("div","sh-cov");l.appendChild(se(e,!0)),r.appendChild(l);let u=a("div","sh-body");u.append(a("h1","",e.t),a("p","art",e.a));let p=a("div","tags");e.year&&p.appendChild(a("span","tag",String(e.year))),e.genre&&p.appendChild(a("span","tag",e.genre)),p.appendChild(a("span","tag"+(e.fake?" fake":""),e.fake?"Disque imaginaire":e.preview?"Extrait de 30 s":"D\xE9mo")),u.appendChild(p);let m=a("div","acts"),b=a("button","big");b.type="button",b.innerHTML=f.play+"<span>\xC9couter</span>",b.addEventListener("click",()=>{N(e,t,i,n),K()});let g={...e,rowI:t};m.append(b,Fe("rb",()=>g)),u.appendChild(m);let U=a("div","notes");U.appendChild(a("div","mono","Notes de pochette"));let y=a("p","",e.fake?"":"Recherche d'une notice\u2026");if(U.appendChild(y),u.appendChild(U),e.fake?y.textContent=e.note||"Disque imaginaire g\xE9n\xE9r\xE9 pour ce rayon.":Dt(e).then(v=>{if(y.isConnected)if(v){if(y.textContent=v.text,v.url){let w=a("a","","Lire sur Wikip\xE9dia");w.href=v.url,w.target="_blank",w.rel="noopener",U.appendChild(w)}}else y.textContent="Pas de notice \xE9ditoriale trouv\xE9e pour ce disque."}),e.url){let v=a("a","link","Ouvrir dans Apple Music");v.href=e.url,v.target="_blank",v.rel="noopener",u.appendChild(v)}r.appendChild(u),Ee(r)}var S=new Audio;S.preload="auto";S.setAttribute("playsinline","");var T=null,ie=null,P=!0,nt=!1;function Le(){if(nt||(nt=!0,S.muted=!0,S.play().then(()=>{S.pause(),S.muted=!1}).catch(()=>{S.muted=!1})),T){T.resume();return}T=new(window.AudioContext||window.webkitAudioContext);let e=T.sampleRate*3,t=T.createBuffer(1,e,T.sampleRate),i=t.getChannelData(0);for(let r=0;r<e;r++)i[r]=(Math.random()*2-1)*.02+(Math.random()<7e-4?(Math.random()*2-1)*.8:0);let n=T.createBufferSource();n.buffer=t,n.loop=!0,ie=T.createGain(),ie.gain.value=0,n.connect(ie).connect(T.destination),n.start()}var de=()=>{T&&ie.gain.setTargetAtTime(d.playing&&P?L.crackleGain:0,T.currentTime,.15)},d={al:null,rowI:null,ctx:null,i:0,playing:!1,el:0,since:0},it=e=>`${Math.floor(e/60)}:${String(Math.floor(e%60)).padStart(2,"0")}`;function N(e,t,i,n,r){e&&(Le(),d.al=e,d.rowI=t,d.ctx=i,d.i=n,d.el=0,De(),It(),Nt(),S.removeAttribute("src"),S.load(),e.preview&&(S.src=e.preview,S.play().catch(()=>xe("Appuie sur lecture pour d\xE9marrer le son"))),d.playing=!0,d.since=performance.now(),de(),Ke(),Ot(),r||(h("player").classList.add("on"),h("player").setAttribute("aria-hidden","false")))}function De(){S.pause()}function mt(){let e=d.al;return e?e.preview?S.currentTime||0:d.el+(d.playing?(performance.now()-d.since)/1e3:0):0}var Kt=()=>d.al&&d.al.preview&&S.duration&&isFinite(S.duration)?S.duration:30;function oe(){d.al&&(Le(),d.playing?(d.el=mt(),De(),d.playing=!1):(d.playing=!0,d.since=performance.now(),d.al.preview&&S.play().catch(()=>{})),de(),Ke())}function I(e){let t=d.ctx;if(!t)return;let i=d.i+e,n=t.get(i);if(!n&&t.infinite&&(n=t.get(i)),!n){d.el=0,De(),d.playing=!1,de(),Ke();return}N(n,d.rowI,t,i,!h("player").classList.contains("on"))}S.addEventListener("ended",()=>{d.playing&&I(1)});S.addEventListener("error",()=>{d.al&&d.al.preview&&S.getAttribute("src")&&xe("Aper\xE7u indisponible pour ce disque")});function It(){let e=d.al,t=h("player");t.textContent="";let i=a("div","pl-bg");e.cover?i.style.backgroundImage=`url("${e.cover}")`:i.style.background=`linear-gradient(135deg,${J(e.c1)},${J(e.c2)})`;let n=a("div","pl-in"),r=a("div","pl-top"),o=M("ib",f.down,"R\xE9duire");o.addEventListener("click",()=>{t.classList.remove("on"),t.setAttribute("aria-hidden","true")}),r.append(o,a("span","mono","Sur la platine"),Fe("ib",()=>({...d.al,rowI:d.rowI})));let c=a("div","deck"),l=a("div","vinyl"),u=a("div","vlabel");e.cover?u.style.backgroundImage=`url("${e.cover}")`:u.style.background=`linear-gradient(135deg,${J(e.c1)},${J(e.c2)})`,l.appendChild(u),l.id="vin",c.appendChild(l);let p=a("div","arm");p.id="arm",p.innerHTML='<svg viewBox="0 0 100 300"><circle cx="77" cy="24" r="17" fill="#2b2b30" stroke="#55555c" stroke-width="2"/><circle cx="77" cy="24" r="7" fill="#9a9aa2"/><path d="M77 24 L77 190 Q77 222 52 244" fill="none" stroke="#c9c9d1" stroke-width="6" stroke-linecap="round"/><rect x="38" y="238" width="26" height="40" rx="4" transform="rotate(28 51 258)" fill="#1e1e22" stroke="#6a6a72" stroke-width="2"/><rect x="70" y="-14" width="14" height="30" rx="5" fill="#3a3a40"/></svg>',c.appendChild(p);let m=a("div","pl-meta");m.append(a("h2","",e.t),a("p","",e.a),a("small","",e.fake?"Disque imaginaire \xB7 musique synth\xE9tique":e.preview?"Extrait de 30 s":"Mode d\xE9mo"));let b=a("div","prog"),g=a("div","tr"),U=a("i");U.id="pbar",g.appendChild(U);let y=a("div","tm"),v=a("span","","0:00"),w=a("span","","0:30");v.id="t1",w.id="t2",y.append(v,w),b.append(g,y);let R=a("div","pl-ctl"),x=M("rb",f.prev,"Pr\xE9c\xE9dent"),A=M("rb",f.next,"Suivant"),ue=M("pp",f.pause,"Lecture / pause");ue.id="pp",x.addEventListener("click",()=>I(-1)),A.addEventListener("click",()=>I(1)),ue.addEventListener("click",oe),R.append(x,ue,A);let Ie=a("div","pl-foot"),O=a("button",P?"on":"","Craquements : "+(P?"oui":"non"));O.type="button",O.addEventListener("click",()=>{P=!P,O.className=P?"on":"",O.textContent="Craquements : "+(P?"oui":"non"),Le(),de()});let pe=a("button","","Voir la fiche");pe.type="button",pe.addEventListener("click",()=>{t.classList.remove("on"),_(d.al,d.rowI,d.ctx,d.i)}),Ie.append(O,pe),n.append(r,c,m,b,R,Ie),t.append(i,n)}function Nt(){let e=h("mini");e.hidden=!1,e.textContent="",document.body.classList.add("hasmini");let t=a("div","mv");d.al.cover?t.style.backgroundImage=`url("${d.al.cover}")`:t.style.background=`linear-gradient(135deg,${J(d.al.c1)},${J(d.al.c2)})`;let i=a("div");i.append(a("b","",d.al.t),a("span","",d.al.a));let n=a("span","mp");n.id="mp";let r=a("div","bar");r.appendChild(a("i")),r.firstChild.id="mbar",e.append(t,i,n,r)}h("mini").addEventListener("click",e=>{if(d.al){if(e.target.closest(".mp")){oe();return}h("player").classList.add("on"),h("player").setAttribute("aria-hidden","false")}});function Ke(){let e=h("pp"),t=h("vin"),i=h("arm"),n=h("mini");e&&(e.innerHTML=d.playing?f.pause:f.play),t&&t.classList.toggle("on",d.playing),i&&i.style.setProperty("--arm",d.playing?"-1deg":"-30deg"),n.classList.toggle("pl",d.playing);let r=h("mp");r&&(r.innerHTML=d.playing?f.pause:f.play),"mediaSession"in navigator&&(navigator.mediaSession.playbackState=d.playing?"playing":"paused")}function Ot(){if(!(!("mediaSession"in navigator)||!d.al))try{navigator.mediaSession.metadata=new MediaMetadata({title:d.al.t,artist:d.al.a,album:d.al.genre||"Vinyles",artwork:d.al.cover?[{src:d.al.cover.replace("400x400bb","600x600bb"),sizes:"600x600",type:"image/jpeg"}]:[]}),navigator.mediaSession.setActionHandler("play",oe),navigator.mediaSession.setActionHandler("pause",oe),navigator.mediaSession.setActionHandler("nexttrack",()=>I(1)),navigator.mediaSession.setActionHandler("previoustrack",()=>I(-1))}catch{}}setInterval(()=>{if(!d.al)return;let e=mt(),t=Kt(),i=Math.min(1,e/t);if(!d.al.preview&&d.playing&&e>=30){I(1);return}let n=h("pbar"),r=h("mbar"),o=h("t1"),c=h("t2");n&&(n.style.width=i*100+"%"),r&&(r.style.width=i*100+"%"),o&&(o.textContent=it(e)),c&&(c.textContent=it(t));let l=h("arm");l&&d.playing&&l.style.setProperty("--arm",-1+i*9+"deg")},250);function V(e){K(),F=e,document.querySelectorAll(".view").forEach(t=>t.classList.toggle("on",t.id==="v-"+e)),document.querySelectorAll("#tabs button").forEach(t=>t.classList.toggle("on",t.dataset.v===(e==="crate"?"home":e))),e==="explore"&&!h("q")&&pt()}document.querySelectorAll("#tabs button").forEach(e=>e.addEventListener("click",()=>{if(e.dataset.v==="home"&&F==="crate"){V("home");return}if(e.dataset.v===F){h("v-"+F).scrollTo({top:0,behavior:"smooth"});return}V(e.dataset.v)}));Tt();ht();pt();"serviceWorker"in navigator&&/^https?:/.test(location.protocol)&&navigator.serviceWorker.register("sw.js").catch(()=>{});window.__app={S:s,go:V,P:d,openAisle:Me,openAlbum:_,playFrom:N,get view(){return F}};})();

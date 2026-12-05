/* =====================================================================
   FICHE GENRE · Jazz
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "jazz",
  catalogue: {nom: "Jazz", sous: "Be-bop, cool, modal", teinte: 32},
  artistes: `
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
`
});

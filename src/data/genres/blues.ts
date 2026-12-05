/* =====================================================================
   FICHE GENRE · Blues
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "blues",
  catalogue: {nom: "Blues", sous: "Racines et douze mesures", teinte: 220},
  artistes: `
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
`
});

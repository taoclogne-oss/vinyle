/* =====================================================================
   FICHE GENRE · Électronique
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "electro",
  catalogue: {nom: "Électronique", sous: "Synthés et machines", teinte: 200},
  artistes: `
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
`
});

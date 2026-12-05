/* =====================================================================
   FICHE GENRE · Hip-Hop / Rap
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "hiphop",
  catalogue: {nom: "Hip-Hop / Rap", sous: "Boucles et rimes", teinte: 48},
  artistes: `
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
`
});

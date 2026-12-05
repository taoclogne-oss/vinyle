/* =====================================================================
   FICHE GENRE · French Touch
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "frenchtouch",
  catalogue: {nom: "French Touch", sous: "Paris, filtres et basses", teinte: 250},
  scene: {
    nom: "French Touch", lieu: "Paris", pays: "FR", ll: [2.35,48.86], annees: "1995 – 2013", acc: "#ff4fd8", photo: "dj",
    histoire: [
      "Au milieu des années 90, des producteurs parisiens samplent le disco et le funk, puis les passent dans des filtres et des compresseurs.",
      "« Homework » de Daft Punk (1997) et « Moon Safari » d'Air (1998) imposent cette French Touch dans le monde.",
      "Une deuxième vague, autour du label Ed Banger et de Justice, la rend plus saturée au milieu des années 2000."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["St Germain","Boulevard",1995],
      ["Étienne de Crécy","Super Discount",1996],
      ["Motorbass","Pansoul",1996],
      ["Daft Punk","Homework",1997],
      ["Laurent Garnier","30",1997],
      ["Air","Moon Safari",1998],
      ["Bob Sinclar","Paradise",1998],
      ["Cassius","1999",1999],
      ["Mr. Oizo","Analog Worms Attack",1999],
      ["St Germain","Tourist",2000],
      ["Daft Punk","Discovery",2001],
      ["Modjo","Modjo",2001],
      ["Alan Braxe & Fred Falke","The Upper Cuts",2005],
      ["Justice","†",2007,null,"Justice Cross"],
      ["Sébastien Tellier","Sexuality",2008],
      ["M83","Hurry Up, We're Dreaming",2011],
      ["Breakbot","By Your Side",2012],
      ["Kavinsky","OutRun",2013]]
  },
  artistes: `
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
Breakbot|0|FR|1|g
Yuksek|0|FR|1|g
Alan Braxe|90|FR|1|g
Fred Falke|0|FR|1|g
Motorbass|9|FR|1|g
Thomas Bangalter|9|FR|1|g
DJ Falcon|0|FR|1|g
Superfunk|9|FR|1|g
SebastiAn|0|FR|1|g
Busy P|0|FR|1|g
Lifelike|0|FR|1|g
`
});

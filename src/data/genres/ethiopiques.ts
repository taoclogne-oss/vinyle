/* =====================================================================
   FICHE GENRE · Éthio-jazz
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "ethiopiques",
  scene: {
    nom: "Éthio-jazz", lieu: "Addis-Abeba", pays: "ET", ll: [38.75,9.03], annees: "1966 – 1977", acc: "#e3a21a", photo: "sax",
    histoire: [
      "Dans l'Addis-Abeba des années 60-70, les orchestres de l'armée, de la police et des grands hôtels jouent jusqu'à l'aube : c'est le « Swinging Addis ».",
      "Mulatu Astatke, formé à Londres, New York et Boston, y marie le jazz et les gammes pentatoniques éthiopiennes.",
      "Le régime du Derg (1974) éteint les nuits d'Addis ; la série de disques « Éthiopiques », lancée en 1997, fait redécouvrir ce trésor."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Mulatu Astatke","Afro-Latin Soul",1966],
      ["Mulatu Astatke","Mulatu of Ethiopia",1972],
      ["Mahmoud Ahmed","Ere Mela Mela",1975],
      ["Hailu Mergia & The Walias Band","Tche Belew",1977],
      ["Mulatu Astatke","Éthiopiques, Vol. 4: Ethio Jazz & Musique Instrumentale 1969-1974",1998],
      ["Getatchew Mekurya","Éthiopiques, Vol. 14: Negus of Ethiopian Sax",2003],
      ["Emahoy Tsegué-Maryam Guèbrou","Éthiopiques, Vol. 21: Piano Solo",2006],
      ["Mulatu Astatke & The Heliocentrics","Inspiration Information",2009],
      ["Mulatu Astatke","Mulatu Steps Ahead",2010],
      ["Samuel Yirga","Guzo",2012],
      ["Hailu Mergia","Lala Belu",2018],
      ["Hailu Mergia","Yene Mircha",2020]]
  },
  artistes: `
Mulatu Astatke|67|ET|2|ni
Hailu Mergia|78|ET|1|n
Alemayehu Eshete|67|ET|1|g
Mahmoud Ahmed|7|ET|2|g
Girma Bèyènè|6|ET|1|g
Tilahun Gessesse|6|ET|1|g
Getatchew Mekurya|6|ET|1|g
Menelik Wesenachew|6|ET|1|n
Samuel Yirga|0|ET|1|ni
Muluken Melesse|7|ET|1|m
Hirut Bekele|7|ET|1|m
Ayalew Mesfin|7|ET|1|g
Roha Band|8|ET|1|g
Kassa Tessema|6|ET|1|m
Asnaketch Worku|6|ET|1|m
Krar Collective|0|UK|1|g
`
});

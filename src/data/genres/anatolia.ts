/* =====================================================================
   FICHE GENRE · Rock anatolien
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection PHØNO) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "anatolia",
  scene: {
    nom: "Rock anatolien", lieu: "Istanbul", pays: "TR", ll: [28.98,41.01], annees: "1973 – 1981", acc: "#e6a23c", photo: "psych",
    histoire: [
      "À la fin des années 60, des musiciens turcs électrifient les chansons populaires d'Anatolie : le saz rencontre la fuzz et l'orgue.",
      "Erkin Koray, Barış Manço, Cem Karaca ou Selda Bağcan en font un rock psychédélique engagé, souvent censuré après le coup d'État de 1980.",
      "Depuis les années 2010, des groupes comme Altın Gün le remettent sur les platines."],
    /* Sélection PHØNO : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Erkin Koray","Erkin Koray",1973],
      ["Mustafa Özkent ve Orkestrası","Gençlik ile Elele",1973],
      ["Erkin Koray","Elektronik Türküler",1974],
      ["Barış Manço","2023",1975],
      ["Selda Bağcan","Selda",1976],
      ["Barış Manço","Sözüm Meclisten Dışarı",1981],
      ["Gaye Su Akyol","Hologram İmparatorluğu",2016],
      ["Altın Gün","On",2018],
      ["Altın Gün","Gece",2019],
      ["Derya Yıldırım & Grup Şimşek","Kar Yağar",2019],
      ["Altın Gün","Yol",2021]]
  },
  artistes: `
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
`
});

/* =====================================================================
   FICHE GENRE · Shibuya-kei
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "shibuya",
  catalogue: {nom: "Shibuya-kei", sous: "Pop de Tokyo, années 90", teinte: 300},
  scene: {
    nom: "Shibuya-kei", lieu: "Tokyo · Shibuya", pays: "JP", ll: [139.7,35.658], annees: "1989 – 2001", acc: "#ee4266", photo: "tokyo2", ja: true,
    histoire: [
      "Le nom vient des grands disquaires du quartier de Shibuya, où ces disques se vendaient par piles.",
      "Des fous de vinyles (Flipper's Guitar, Pizzicato Five, Cornelius) collent pop française, bossa, easy listening et samples dans une pop ironique et joyeuse.",
      "Le mouvement culmine au milieu des années 90, puis se dissout dans l'électronique."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Flipper's Guitar","Three Cheers for Our Side",1989,"フリッパーズ・ギター"],
      ["Flipper's Guitar","Doctor Head's World Tower",1991,"フリッパーズ・ギター"],
      ["Pizzicato Five","Bossa Nova 2001",1993,"ピチカート・ファイヴ"],
      ["Pizzicato Five","Made in USA",1994],
      ["Kenji Ozawa","Life",1994,"小沢健二"],
      ["Towa Tei","Future Listening!",1994],
      ["Cornelius","69/96",1995],
      ["Pizzicato Five","Romantique 96",1995],
      ["Original Love","Desire",1996,"オリジナル・ラブ"],
      ["Cibo Matto","Viva! La Woman",1996],
      ["Cornelius","Fantasma",1997],
      ["Fantastic Plastic Machine","The Fantastic Plastic Machine",1997],
      ["Kahimi Karie","Larme de crocodile",1997],
      ["Buffalo Daughter","New Rock",1998],
      ["Yoshinori Sunahara","Take Off and Landing",1998,"砂原良徳"],
      ["Cornelius","Point",2001]]
  },
  artistes: `
Pizzicato Five|9|JP|2|g|ピチカート・ファイヴ
Cornelius|90|JP|2|g|コーネリアス
Flipper's Guitar|9|JP|1|n
Kahimi Karie|9|JP|1|n|カヒミ・カリィ
Fantastic Plastic Machine|9|JP|1|g
Original Love|9|JP|1|n|オリジナル・ラブ
Towa Tei|9|JP|1|g|テイ・トウワ
Cibo Matto|9|JP|1|g
Buffalo Daughter|9|JP|1|g
Takako Minekawa|9|JP|1|n
Hideki Kaji|9|JP|1|g|カジヒデキ
Plus-Tech Squeeze Box|0|JP|1|g
`
});

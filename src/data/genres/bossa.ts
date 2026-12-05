/* =====================================================================
   FICHE GENRE · Bossa Nova & MPB
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "bossa",
  catalogue: {nom: "Bossa Nova & MPB", sous: "Rio, Bahia", teinte: 160},
  scene: {
    nom: "Bossa nova & MPB", lieu: "Rio de Janeiro", pays: "BR", ll: [-43.2,-22.95], annees: "1959 – 1982", acc: "#e76f51", photo: "palm",
    histoire: [
      "En 1958, la guitare de João Gilberto et les accords d'Antônio Carlos Jobim inventent à Rio une samba chuchotée : la bossa nova.",
      "« Getz/Gilberto » (1964) l'exporte dans le monde entier.",
      "Sous la dictature militaire, Chico Buarque, Milton Nascimento ou Elis Regina prolongent l'héritage sous le nom de MPB."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["João Gilberto","Chega de Saudade",1959],
      ["Antônio Carlos Jobim","The Composer of Desafinado, Plays",1963],
      ["Stan Getz & João Gilberto","Getz/Gilberto",1964],
      ["Astrud Gilberto","The Astrud Gilberto Album",1965],
      ["Baden Powell & Vinicius de Moraes","Os Afro-Sambas",1966],
      ["Sérgio Mendes & Brasil '66","Herb Alpert Presents Sergio Mendes & Brasil '66",1966],
      ["Antônio Carlos Jobim","Wave",1967],
      ["Chico Buarque","Construção",1971],
      ["Milton Nascimento & Lô Borges","Clube da Esquina",1972],
      ["Marcos Valle","Previsão do Tempo",1973],
      ["Elis Regina & Antônio Carlos Jobim","Elis & Tom",1974],
      ["Jorge Ben","A Tábua de Esmeralda",1974],
      ["Egberto Gismonti","Sol do Meio Dia",1978],
      ["Djavan","Luz",1982],
      ["Bebel Gilberto","Tanto Tempo",2000]]
  },
  artistes: `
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
Maria Bethânia|67|BR|2|m
Marcos Valle|67|BR|2|gn
Sérgio Mendes|67|BR|3|g
Wanda Sá|6|BR|1|n
Os Cariocas|6|BR|1|n
Walter Wanderley|6|BR|1|gi
João Donato|67|BR|2|gi
Quarteto em Cy|6|BR|1|n
Sylvia Telles|5|BR|1|n
Leny Andrade|6|BR|1|n
Lô Borges|7|BR|2|n
Johnny Alf|5|BR|1|n
Agostinho dos Santos|5|BR|1|n
Bebel Gilberto|0|BR|2|n
Marisa Monte|90|BR|2|n
`
});

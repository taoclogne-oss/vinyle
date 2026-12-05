/* =====================================================================
   FICHE GENRE · Reggae
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "reggae",
  catalogue: {nom: "Reggae", sous: "Roots, dub, Kingston", teinte: 130},
  scene: {
    nom: "Reggae & dub", lieu: "Kingston", pays: "JM", ll: [-76.79,17.99], annees: "1972 – 1982", acc: "#ffc300", photo: "turntable",
    histoire: [
      "Après le ska et le rocksteady, Kingston ralentit le tempo vers 1968 : le reggae naît, porté par les sound systems et la foi rastafari.",
      "Bob Marley & The Wailers le font connaître dans le monde avec « Catch a Fire » (1973).",
      "Dans leurs studios, King Tubby et Lee « Scratch » Perry inventent le dub : la console de mixage devient un instrument."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Jimmy Cliff","The Harder They Come",1972],
      ["Toots & The Maytals","Funky Kingston",1973],
      ["Bob Marley & The Wailers","Catch a Fire",1973],
      ["The Wailers","Burnin'",1973],
      ["King Tubby","Dub from the Roots",1974],
      ["Burning Spear","Marcus Garvey",1975],
      ["Augustus Pablo","King Tubbys Meets Rockers Uptown",1976],
      ["Peter Tosh","Legalize It",1976],
      ["The Upsetters","Super Ape",1976],
      ["Max Romeo & The Upsetters","War Ina Babylon",1976],
      ["Bob Marley & The Wailers","Exodus",1977],
      ["Culture","Two Sevens Clash",1977],
      ["The Congos","Heart of the Congos",1977],
      ["Junior Murvin","Police and Thieves",1977],
      ["Black Uhuru","Red",1981],
      ["Gregory Isaacs","Night Nurse",1982],
      ["Chronixx","Chronology",2017]]
  },
  artistes: `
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
Culture|7|JM|1|n
The Heptones|67|JM|1|n
Max Romeo|7|JM|1|g
Sly & Robbie|8|JM|1|g
Barrington Levy|8|JM|1|g
Sugar Minott|8|JM|1|n
Israel Vibration|78|JM|1|n
Dawn Penn|9|JM|1|n
The Congos|7|JM|2|n
Junior Murvin|7|JM|1|n
Horace Andy|78|JM|2|n
Johnny Clarke|7|JM|1|n
The Abyssinians|7|JM|2|m
Ken Boothe|67|JM|1|n
Alton Ellis|67|JM|2|n
John Holt|67|JM|1|n
The Mighty Diamonds|7|JM|1|n
Prince Far I|7|JM|1|m
U-Roy|7|JM|2|g
Big Youth|7|JM|1|g
I-Roy|7|JM|1|g
Mad Professor|8|UK|1|ni
Keith Hudson|7|JM|1|m
Yabby You|7|JM|1|m
Freddie McGregor|8|JM|1|n
Marcia Griffiths|7|JM|1|n
Twinkle Brothers|7|JM|1|n
Ijahman Levi|7|JM|1|n
Don Carlos|8|JM|1|n
`
});

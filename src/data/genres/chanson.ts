/* =====================================================================
   FICHE GENRE · Chanson française
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "chanson",
  catalogue: {nom: "Chanson française", sous: "Textes et velours", teinte: 175},
  artistes: `
Édith Piaf|5|FR|3|m
Yves Montand|5|FR|2|g
Charles Aznavour|56|FR|3|m
Georges Brassens|56|FR|3|n
Juliette Gréco|5|FR|2|n
Boris Vian|5|FR|1|g
Serge Gainsbourg|67|FR|3|nm
Jacques Brel|56|BE|3|m
Françoise Hardy|6|FR|3|nm
Barbara|6|FR|2|m
Léo Ferré|56|FR|2|m
Jean-Jacques Goldman|8|FR|3|g
Francis Cabrel|8|FR|3|n
Alain Bashung|89|FR|2|m
Renaud|8|FR|3|g
Daniel Balavoine|78|FR|2|g
Michel Polnareff|67|FR|2|g
Claude François|67|FR|2|g
Michel Berger|78|FR|2|n
France Gall|67|FR|2|g
Jacques Dutronc|67|FR|2|g
Nino Ferrer|67|FR|1|g
Bernard Lavilliers|78|FR|1|m
Jane Birkin|678|FR|2|nm
Brigitte Fontaine|67|FR|1|i
Henri Salvador|56|FR|2|ng
Catherine Ribeiro|7|FR|1|m
Véronique Sanson|7|FR|2|n
Alain Souchon|78|FR|2|n
Laurent Voulzy|78|FR|2|n
Étienne Daho|89|FR|2|n
Mylène Farmer|89|FR|2|m
Benjamin Biolay|0|FR|2|nm
Vincent Delerm|0|FR|1|n
Anne Sylvestre|67|FR|1|n
Dalida|67|FR|2|g
`
});

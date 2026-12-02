/* =====================================================================
   PHØNO · point d'entrée.
   Écrans : Atlas · Bac · Platine · Shop · Collection
   Sources : Apple (extraits 30 s) · secours Deezer · MusicBrainz · Wikipédia · Discogs · NASA
   ===================================================================== */
import "./design/tokens.css";
import "./design/style.css";
import {applyPalette} from "./app/palette";
applyPalette();   // prototypes de couleurs (?palette=…), avant le premier affichage
import "./app/app";

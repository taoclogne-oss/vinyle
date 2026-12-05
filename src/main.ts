/* =====================================================================
   Tuneaway · point d'entrée.
   Écrans : Atlas · Bac · Platine · Shop · Collection
   Sources : Apple (extraits 30 s) · secours Deezer · MusicBrainz · Wikipédia · Discogs · NASA
   ===================================================================== */
import "./design/tokens.css";
import "./design/style.css";
import {applyPalette} from "./app/palette";
applyPalette();   // prototypes de couleurs (?palette=…), avant le premier affichage
import {applyVinyl} from "./features/platine/vinyl-style";
applyVinyl();     // pressage du disque (ph17:vinyl-style)
import {initLang} from "./i18n/i18n";
import {start} from "./app/app";
import {guardBoot} from "./app/rescue";
/* langue (ph17:lang, sinon celle du téléphone) prête avant le premier écran ; en français, rien à charger.
   Sous surveillance : jamais d'écran vide (message « Relancer Tuneaway », relance au retour si l'écran est vide). */
guardBoot(() => initLang().catch(() => {}).then(() => start()));

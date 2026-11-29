/* =====================================================================
   FACES A / B : on coupe chaque disque (CD 1, CD 2…) en deux, au plus près de la moitié de sa durée.
   · moins de 3 pistes sur un disque : une seule face ;
   · durée inconnue : on compte 4 min par piste ;
   · les lettres se suivent d'un disque à l'autre (CD 2 → faces C et D).
   ===================================================================== */
import type {Side, Track} from "../../core/types";

export const DEFAULT_TRACK_MS = 240000;

export function sidesOf(tracks: Pick<Track, "i" | "disc" | "ms">[]): Side[] {
  const out: Side[] = []; let L = 65; const next = () => String.fromCharCode(L++);
  [...new Set(tracks.map(t => t.disc))].forEach(d => {
    const list = tracks.filter(t => t.disc === d);
    if (list.length < 3) { out.push({l: next(), idx: list.map(t => t.i)}); return; }
    const dur = list.map(t => t.ms || DEFAULT_TRACK_MS), tot = dur.reduce((a, b) => a + b, 0);
    let acc = 0, best = 1, bd = Infinity;
    for (let s = 1; s < list.length; s++) { acc += dur[s - 1]; const dd = Math.abs(acc - tot / 2); if (dd < bd) { bd = dd; best = s; } }
    out.push({l: next(), idx: list.slice(0, best).map(t => t.i)}, {l: next(), idx: list.slice(best).map(t => t.i)});
  });
  return out;
}

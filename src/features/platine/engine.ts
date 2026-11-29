/* =====================================================================
   MOTEURS DE LECTURE (interchangeables).
   · Aujourd'hui : « extrait 30 s » = un simple élément <audio>, SANS aucun traitement du flux.
   · Demain (compte développeur Apple) : un moteur MusicKit avec la même interface, branché par setEngine().
     Faces, reprise, écran verrouillé et interface ne bougent pas.
   ===================================================================== */
import type {Track} from "../../core/types";

/** Ce que le moteur signale au lecteur. Le moteur filtre lui-même ses bruits internes (son muet de déverrouillage, fin de piste…). */
export interface EngineEvents {
  ended(): void;
  meta(): void;
  /** pause venue de l'extérieur (Centre de contrôle, écouteurs…), pas une fin de piste */
  paused(): void;
  resumed(): void;
  playing(): void;
  error(): void;
  time(): void;
}
export interface Engine {
  readonly kind: string;
  /** true = morceaux entiers (MusicKit) ; false = extraits */
  readonly full: boolean;
  load(tr: Track): void;
  play(): Promise<void> | void;
  pause(): void;
  seek(t: number): void;
  readonly t: number;
  readonly d: number;
  /** cette piste est-elle déjà chargée (pour reprendre sans recharger) ? */
  isLoaded(tr: Track | null | undefined): boolean;
  /** iOS : le son doit naître d'un geste de l'utilisateur */
  unlock(): void;
  bind(ev: EngineEvents): void;
}

/* ---------- moteur « extrait 30 s » ---------- */
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
export function createPreviewEngine(): Engine {
  const au = new Audio(); au.preload = "auto"; au.setAttribute("playsinline", ""); (au as HTMLAudioElement & {playsInline: boolean}).playsInline = true;
  const real = () => !!au.src && au.src !== SILENT;
  let ev: EngineEvents | null = null, unlocked = false;
  /* le son muet de déverrouillage (iOS) ne doit RIEN déclencher : sinon son chargement « consommait »
     la position de reprise et la lecture repartait à 0:00 */
  au.addEventListener("ended", () => { if (real()) ev?.ended(); });
  au.addEventListener("loadedmetadata", () => { if (real()) ev?.meta(); });
  au.addEventListener("pause", () => { if (real() && !au.ended) ev?.paused(); });
  au.addEventListener("play", () => { if (real()) ev?.resumed(); });
  au.addEventListener("playing", () => { if (real()) ev?.playing(); });
  au.addEventListener("error", () => { if (real()) ev?.error(); });
  au.addEventListener("timeupdate", () => ev?.time());
  return {
    kind: "preview", full: false,
    load(tr) { au.src = tr.src || ""; },
    play() { return au.play(); },
    pause() { au.pause(); },
    seek(t) { try { au.currentTime = Math.max(0, t); } catch (e) { /* pas encore prêt */ } },
    get t() { return au.currentTime || 0; },
    get d() { return isFinite(au.duration) && au.duration > 0 ? au.duration : 30; },
    isLoaded(tr) { return real() && !!tr && au.src === tr.src; },
    unlock() {
      try { const n = navigator as Navigator & {audioSession?: {type: string}}; if (n.audioSession) n.audioSession.type = "playback"; } catch (e) { /* non géré */ }
      if (unlocked) return; unlocked = true;
      if (!au.src || au.src === location.href) { au.src = SILENT; const p = au.play(); if (p) p.then(() => { if (au.src === SILENT) au.pause(); }).catch(() => {}); }
    },
    bind(e) { ev = e; }
  };
}

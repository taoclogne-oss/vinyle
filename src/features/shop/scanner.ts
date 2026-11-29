/* =====================================================================
   SCANNER : lire le code-barres d'un disque (EAN-13, EAN-8, UPC-A, UPC-E).
   · Caméra arrière (permission demandée par l'iPhone la première fois) ; image analysée sur place, rien n'est envoyé.
   · Le décodeur (ZXing, licence Apache 2.0) n'est chargé qu'à l'ouverture de la caméra : il ne ralentit pas l'app.
   · Toujours possible de taper le code à la main (eanOk vérifie la clé de contrôle).
   ===================================================================== */

/** chiffres seulement */
export const digits = (s: string) => String(s || "").replace(/\D/g, "");
/** code-barres valide ? (longueur 8, 12 ou 13, clé de contrôle correcte) */
export function eanOk(code: string): boolean {
  const d = digits(code); if (![8, 12, 13].includes(d.length)) return false;
  const body = d.slice(0, -1).split("").map(Number), check = +d[d.length - 1];
  /* poids 3 / 1 en partant de la droite (hors clé) : même règle pour EAN-8, UPC-A (12) et EAN-13 */
  const sum = body.reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** intervalle entre deux analyses d'image (ms) */
export const SCAN_EVERY_MS = 140;
export interface CameraScan { stop(): void }
export type CamError = "unsupported" | "denied" | "failed";

/** lance la caméra dans `video` ; appelle onCode(code) dès qu'un code-barres valide est lu (puis s'arrête) */
export async function startCamera(video: HTMLVideoElement, onCode: (code: string) => void, onError: (e: CamError) => void): Promise<CameraScan> {
  let stream: MediaStream | null = null, timer: ReturnType<typeof setTimeout> | undefined, stopped = false;
  const stop = () => { stopped = true; clearTimeout(timer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; try { video.srcObject = null; } catch (e) { /* */ } };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { onError("unsupported"); return {stop}; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: "environment"}, width: {ideal: 1280}, height: {ideal: 720}}});
  } catch (e) { onError((e as DOMException)?.name === "NotAllowedError" ? "denied" : "failed"); return {stop}; }
  if (stopped) { stop(); return {stop}; }
  video.setAttribute("playsinline", ""); video.muted = true; video.srcObject = stream;
  try { await video.play(); } catch (e) { /* iOS : la lecture démarre au premier geste, déjà fait */ }
  /* décodeur chargé maintenant seulement (morceau séparé de l'app) */
  let Z: typeof import("./zxing-lite").Z;
  try { Z = (await import("./zxing-lite")).Z; } catch (e) { stop(); onError("failed"); return {stop}; }
  const hints = new Map(); hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]); hints.set(Z.DecodeHintType.TRY_HARDER, true);
  const reader = new Z.MultiFormatOneDReader(hints);
  const cv = document.createElement("canvas"), cx = cv.getContext("2d", {willReadFrequently: true});
  const tick = () => {
    if (stopped || !cx) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && vh) {
      /* bande centrale (là où l'on vise), réduite à 960 px de large au plus */
      const sw = vw * .9, sh = vh * .45, sx = (vw - sw) / 2, sy = (vh - sh) / 2, k = Math.min(1, 960 / sw);
      cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
      cx.drawImage(video, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      const px = cx.getImageData(0, 0, cv.width, cv.height).data, g = new Uint8ClampedArray(cv.width * cv.height);
      for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000;
      try {
        const res = reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(g, cv.width, cv.height))), hints);
        const code = digits(res.getText());   // (UPC-A gardé tel quel, à 12 chiffres : Discogs le connaît ainsi)
        /* (UPC-E : sa clé se calcule sur le code développé ; ZXing l'a déjà vérifiée) */
        if (eanOk(code) || res.getBarcodeFormat() === Z.BarcodeFormat.UPC_E) { stop(); onCode(code); return; }
      } catch (e) { /* pas de code dans cette image : on continue */ }
      reader.reset();
    }
    timer = setTimeout(tick, SCAN_EVERY_MS);
  };
  tick();
  return {stop};
}

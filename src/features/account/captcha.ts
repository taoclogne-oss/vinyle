/* =====================================================================
   VÉRIFICATION ANTI-ROBOT (Cloudflare Turnstile, 06/12/2026) — création de compte et connexion.
   · Le script Cloudflare n'est chargé qu'à l'ouverture du formulaire de compte (jamais au démarrage).
   · Mode « géré » + apparence « interaction-only » : invisible la plupart du temps.
   · La clé du site est publique (faite pour être dans le code) ; la clé SECRÈTE est seulement dans Supabase.
   · Hors du site publié (localhost) : clé de test officielle de Cloudflare, qui laisse toujours passer.
   · Sans jeton (script bloqué, hors ligne) : on envoie quand même ; si le captcha est allumé dans Supabase,
     c'est Supabase qui refuse, avec un message clair (account.ts › why).
   ===================================================================== */
export const TURNSTILE_KEY = "0x4AAAAAAGijUUklsevKJi53";
const TEST_KEY = "1x00000000000000000000AA";
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const WAIT = 8000;

type TS = {render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void};
export const captchaKey = (host = location.hostname) => (/\.github\.io$/.test(host) ? TURNSTILE_KEY : TEST_KEY);
const off = () => import.meta.env.MODE === "test" || !/^https?:$/.test(location.protocol);

let loading: Promise<TS | null> | null = null;
function load(): Promise<TS | null> {
  const w = window as unknown as {turnstile?: TS};
  if (w.turnstile) return Promise.resolve(w.turnstile);
  if (loading) return loading;
  loading = new Promise(res => {
    const s = document.createElement("script"); s.src = SRC; s.async = true; s.defer = true;
    const t = setTimeout(() => res(null), 10000);
    s.onload = () => { clearTimeout(t); res(w.turnstile || null); };
    s.onerror = () => { clearTimeout(t); loading = null; res(null); };
    document.head.appendChild(s);
  });
  return loading;
}

export interface Captcha { token(): Promise<string | null>; reset(): void }
/** place la vérification dans box ; token() attend le jeton (8 s au plus), reset() en redemande un (un jeton ne sert qu'une fois) */
export function mountCaptcha(box: HTMLElement): Captcha {
  if (off()) return {token: async () => null, reset: () => { /* */ }};
  let tok: string | null = null, failed = false, id: string | null = null, ts: TS | null = null;
  let waiters: ((t: string | null) => void)[] = [];
  const done = (t: string | null) => { const w = waiters; waiters = []; w.forEach(f => f(t)); };
  load().then(api => {
    ts = api; if (!api) { failed = true; done(null); return; }
    try {
      id = api.render(box, {sitekey: captchaKey(), theme: "dark", appearance: "interaction-only", size: "flexible",
        callback: (t: string) => { tok = t; failed = false; done(t); },
        "expired-callback": () => { tok = null; },
        "error-callback": () => { failed = true; done(null); return true; }});
    } catch (e) { failed = true; done(null); }
  });
  return {
    token: () => tok ? Promise.resolve(tok) : failed ? Promise.resolve(null)
      : new Promise(res => { const t = setTimeout(() => { waiters = waiters.filter(f => f !== g); res(null); }, WAIT); const g = (v: string | null) => { clearTimeout(t); res(v); }; waiters.push(g); }),
    reset: () => { tok = null; failed = false; if (ts && id) { try { ts.reset(id); } catch (e) { /* */ } } },
  };
}

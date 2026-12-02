import {defineConfig} from "vitest/config";
import type {Plugin} from "vite";
import {readFileSync} from "node:fs";

/* =====================================================================
   Service worker : on garde le sw.js écrit à la main (règles v18), et la construction
   y injecte la liste des fichiers de l'app + un numéro de version unique.
   ===================================================================== */
function serviceWorker(): Plugin {
  return {
    name: "phono-sw",
    apply: "build",
    generateBundle(_opts, bundle) {
      /* + les polices de l'interface en alphabet latin (les autres alphabets ne se chargent que si besoin) : l'app garde son allure hors ligne */
      const built = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f) || /(inter-tight|jetbrains-mono)-latin(-ext)?-wght-normal-.*\.woff2$/.test(f));
      const shell = ["./", "index.html", ...built, "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon.svg",
        "tex/earth-day.jpg", "tex/earth-night.jpg", "tex/earth-ocean.png", "geo/countries-110m.json"];
      const build = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
      const tpl = readFileSync(new URL("./src/sw.js", import.meta.url), "utf8");
      if (!tpl.includes("= __SHELL__, BUILD = __BUILD__;")) throw new Error("sw.js : marqueurs __SHELL__ / __BUILD__ introuvables");
      const code = tpl.replace("= __SHELL__, BUILD = __BUILD__;", `= ${JSON.stringify(shell)}, BUILD = ${JSON.stringify(build)};`);
      this.emitFile({type: "asset", fileName: "sw.js", source: code});
    }
  };
}

export default defineConfig({
  base: "./",                    // chemins relatifs : marche sur /vinyle/ comme sur /vinyle/next/
  build: {target: "es2020", outDir: "dist", emptyOutDir: true, assetsInlineLimit: 0},
  plugins: [serviceWorker()],
  test: {
    environment: "happy-dom",
    environmentOptions: {happyDOM: {url: "https://taoclogne-oss.github.io/vinyle/"}},
    include: ["tests/**/*.test.ts"],
    restoreMocks: true
  }
});

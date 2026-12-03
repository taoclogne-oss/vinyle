/* =====================================================================
   SÉLECTEUR DE LANGUE : 6 cases (le nom dans sa propre langue + son code).
   · Un toucher = toute l'application change tout de suite, sans recharger (setLang → onLang).
   · Choix gardé sur le téléphone (clé ph17:lang).
   · Servira aussi tout en haut de l'écran d'accueil.
   ===================================================================== */
import {el, btn, toast} from "../core/dom";
import {LANGS, getLang, setLang, t as T, type Lang} from "./i18n";

export function langPicker(onPick?: (l: Lang) => void): HTMLElement {
  const box = el("div", "langs"); box.setAttribute("role", "radiogroup"); box.setAttribute("aria-label", T("Langue"));
  const draw = () => {
    box.textContent = ""; const cur = getLang();
    LANGS.forEach(([id, name]) => {
      const b = btn("lang" + (id === cur ? " on" : ""), null, async () => {
        if (id === getLang() || box.classList.contains("busy")) return;
        box.classList.add("busy");
        const ok = await setLang(id);
        box.classList.remove("busy");
        if (!ok) { toast(T("Hors ligne : cette langue n'est pas encore sur ton téléphone.")); return; }
        draw(); if (onPick) onPick(id);
      });
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(id === cur)); b.lang = id;
      b.append(el("b", "", name), el("i", "", id.toUpperCase()));
      box.appendChild(b);
    });
  };
  draw();
  return box;
}

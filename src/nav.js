"use strict";
/* Aiguillage entre écrans (rempli par app.js) : évite les dépendances circulaires. */
export const NAV = {
  go: () => {}, view: () => "atlas",
  play: () => {},          // (album, {queue, ctx, autoplay}) → charge le disque sur la platine
  shop: () => {},          // (album) → éditions et prix du vinyle
  scene: () => {},         // (id, {dec}) → ouvre une scène dans l'Atlas
  bac: () => {},           // (id, dec) → remplit le bac avec une scène
  refresh: () => {}        // redessine les écrans qui dépendent de la collection
};

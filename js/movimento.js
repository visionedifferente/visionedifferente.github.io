// Movimento comune: preferenza «meno movimento» e animazioni Lottie, caricate solo quando servono.
window.VD = (() => {
  "use strict";
  const fermo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CURVA = "cubic-bezier(.3,.9,.25,1)";
  let libreria;
  const carica = () => libreria || (libreria = new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "/js/lottie_light.min.js"; s.onload = () => ok(window.lottie); s.onerror = no;
    document.head.append(s);
  }));
  async function lottie(el, nome, ripeti) {
    try {
      const l = await carica();
      const a = l.loadAnimation({ container: el, renderer: "svg", loop: ripeti && !fermo, autoplay: !fermo, path: `/assets/lottie/${nome}.json` });
      if (fermo) a.addEventListener("DOMLoaded", () => a.goToAndStop(a.totalFrames - 1, true));
      return a;
    } catch { /* senza animazione il sito funziona lo stesso */ }
  }
  // telefono: tutto lo schermo, senza le barre del browser, dove il browser lo permette (non su iPhone)
  const schermoIntero = () => document.fullscreenEnabled ? document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}) : Promise.resolve();
  // le immagini non si salvano dal menu contestuale né trascinandole
  const protetta = ev => { if (ev.target.closest && ev.target.closest("img,canvas,video,.apri-lente,.lente,.giro-scena,.stanza,.pf-foto,.carta")) ev.preventDefault(); };
  // la lingua è un cursore: un tocco ovunque lo sposta, poi si cambia pagina
  document.addEventListener("click", ev => {
    const s = ev.target.closest(".lingue"); if (!s || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); if (s.classList.contains("cambia")) return;
    const altra = s.querySelector("a:not([aria-current])"); s.classList.add("cambia");
    try { localStorage.setItem("vd-lingua", altra.dataset.lingua); } catch {} // la scelta vale anche per la prossima visita
    setTimeout(() => { location.href = altra.href; setTimeout(() => s.classList.remove("cambia"), 1500); }, fermo ? 0 : 220);
  });
  if (!window.VD) { addEventListener("contextmenu", protetta); addEventListener("dragstart", protetta); }
  return { fermo, CURVA, lottie, schermoIntero };
})();

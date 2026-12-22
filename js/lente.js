// Ingrandimento delle tavole: rotella o due dita per ingrandire, trascinamento per spostarsi, doppio clic per il dettaglio.
window.LENTE = (() => {
  "use strict";
  let el = null, prima = null;
  const it = () => document.documentElement.lang === "it";
  function chiudi() { if (!el) return; el.remove(); el = null; prima && prima.focus(); }
  function apri(bottone) {
    chiudi(); prima = bottone;
    const piccola = bottone.querySelector("img");
    el = document.createElement("div"); el.className = "lente"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", piccola.alt);
    el.innerHTML = `<button type="button">${it() ? "chiudi" : "close"}</button><small>${it() ? "ingrandisci e trascina" : "zoom and drag"}</small>`;
    const im = new Image(); im.alt = piccola.alt; im.draggable = false;
    im.src = piccola.currentSrc || piccola.src;
    const w = +piccola.getAttribute("width"), h = +piccola.getAttribute("height");
    im.width = w; im.height = h; im.style.width = w + "px"; im.style.height = h + "px";
    el.prepend(im); document.body.append(el);
    const grande = new Image(); grande.onload = () => { im.src = grande.src; }; grande.src = bottone.dataset.grande;
    const qui = el, W = () => qui.clientWidth, H = () => qui.clientHeight;
    const min = Math.min(W() * .94 / w, H() * .88 / h), max = Math.max(min * 6, 2);
    let s = min, x = (W() - w * s) / 2, y = (H() - h * s) / 2;
    const metti = () => {
      const lw = w * s, lh = h * s;
      x = lw <= W() ? (W() - lw) / 2 : Math.min(40, Math.max(W() - lw - 40, x));
      y = lh <= H() ? (H() - lh) / 2 : Math.min(40, Math.max(H() - lh - 40, y));
      im.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    };
    const zoom = (px, py, n) => { n = Math.min(max, Math.max(min, n)); x = px - (px - x) * n / s; y = py - (py - y) * n / s; s = n; metti(); };
    metti();
    el.addEventListener("wheel", ev => { ev.preventDefault(); zoom(ev.clientX, ev.clientY, s * Math.exp(-ev.deltaY * (ev.ctrlKey ? .01 : .0022))); }, { passive: false });
    el.addEventListener("dblclick", ev => { if (ev.target !== bott) zoom(ev.clientX, ev.clientY, s > min * 1.5 ? min : min * 3); });
    const dita = new Map(); let mosso = 0;
    el.addEventListener("pointerdown", ev => { if (ev.target.tagName === "BUTTON") return; if (!dita.size) mosso = 0; el.setPointerCapture(ev.pointerId); dita.set(ev.pointerId, [ev.clientX, ev.clientY]); });
    el.addEventListener("pointermove", ev => {
      const p = dita.get(ev.pointerId); if (!p) return;
      const altri = [...dita].filter(([i]) => i !== ev.pointerId);
      const n = [ev.clientX, ev.clientY]; mosso += Math.abs(n[0] - p[0]) + Math.abs(n[1] - p[1]);
      if (altri.length) {
        const q = altri[0][1], d0 = Math.hypot(p[0] - q[0], p[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]);
        x += (n[0] - p[0]) / 2; y += (n[1] - p[1]) / 2;
        zoom((n[0] + q[0]) / 2, (n[1] + q[1]) / 2, s * d1 / Math.max(d0, 1));
      } else { x += n[0] - p[0]; y += n[1] - p[1]; metti(); }
      dita.set(ev.pointerId, n);
    });
    const su = ev => {
      const c = dita.delete(ev.pointerId);
      // tocco fuori dall'immagine: chiude
      if (c && ev.type === "pointerup" && mosso < 6) {
        const r = im.getBoundingClientRect();
        if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) chiudi();
      }
    };
    el.addEventListener("pointerup", su); el.addEventListener("pointercancel", su);
    const bott = el.querySelector("button"); bott.addEventListener("click", chiudi); bott.focus();
    el.addEventListener("keydown", ev => {
      if (ev.key === "Tab") ev.preventDefault();
      if (ev.key === "+" || ev.key === "=") zoom(W() / 2, H() / 2, s * 1.4);
      if (ev.key === "-") zoom(W() / 2, H() / 2, s / 1.4);
    });
    if (!VD.fermo) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  }
  document.addEventListener("click", ev => { const b = ev.target.closest(".apri-lente"); if (b) apri(b); });
  return { chiudi, aperta: () => !!el };
})();

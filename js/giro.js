// Il mobile che gira: una sequenza di fotografie vere, scorsa col dito, col mouse o con le frecce.
VD.giro = finestra => finestra.querySelectorAll(".giro-scena").forEach(scena => {
  "use strict";
  const n = +scena.dataset.n, misura = scena.clientWidth * Math.min(devicePixelRatio, 2) > 900 ? 1400 : 800;
  const tela = scena.querySelector("canvas"), c = tela.getContext("2d"), foto = [];
  let k = 0, attuale = -1, moto = 0;
  const mostra = v => {
    k = (v % n + n) % n; const i = Math.round(k) % n;
    scena.setAttribute("aria-valuenow", Math.round(i * 180 / n));
    if (i === attuale || !foto[i]) return;
    if (tela.width !== foto[i].naturalWidth) { tela.width = foto[i].naturalWidth; tela.height = foto[i].naturalHeight; }
    c.drawImage(foto[i], 0, 0); attuale = i;
  };
  const ferma = () => { cancelAnimationFrame(moto); moto = 0; };
  const gira = (quanto, ms) => {
    const da = k, t0 = performance.now();
    const passo = t => { const q = Math.min(1, (t - t0) / ms), s = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); mostra(da + quanto * s); moto = q < 1 ? requestAnimationFrame(passo) : 0; };
    ferma(); moto = requestAnimationFrame(passo);
  };
  let pronta;
  const carica = () => pronta ||= Promise.all(Array.from({ length: n }, async (_, i) => {
    const im = new Image(); im.src = `${scena.dataset.giro}${String(i).padStart(2, "0")}-${misura}.webp`;
    try { await im.decode(); foto[i] = im; } catch {}
  })).then(() => { scena.classList.add("pronta"); mostra(k); });
  const vicino = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) { vicino.disconnect(); carica(); } }, { rootMargin: "300px" });
  const dentro = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) { dentro.disconnect(); carica().then(() => { if (!VD.fermo && !scena.classList.contains("presa")) gira(n, 3200); }); } }, { threshold: .6 });
  vicino.observe(scena); dentro.observe(scena);
  let x0 = 0, k0 = 0, dito = null;
  scena.addEventListener("pointerdown", ev => { if (ev.button) return; ferma(); carica(); dito = ev.pointerId; x0 = ev.clientX; k0 = k; scena.setPointerCapture(dito); scena.classList.add("presa"); });
  scena.addEventListener("pointermove", ev => { if (ev.pointerId === dito) mostra(k0 + (ev.clientX - x0) / scena.clientWidth * n); });
  const lascia = ev => { if (ev.pointerId === dito) dito = null; };
  scena.addEventListener("pointerup", lascia); scena.addEventListener("pointercancel", lascia);
  scena.addEventListener("keydown", ev => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (!d) return;
    ev.preventDefault(); ferma(); scena.classList.add("presa"); carica().then(() => mostra(Math.round(k) + d));
  });
});

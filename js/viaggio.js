// Viaggio settentrionale: scorrendo si entra in una foto dentro l'altra, a passo costante; la mappa nell'angolo segue le tappe.
(() => {
  "use strict";
  if (VD.fermo) return;
  const main = document.querySelector(".vg"), palco = main.querySelector(".vg-palco"), figure = [...main.querySelectorAll(".vg-foto figure")], N = figure.length;
  const dati = figure.map(f => ({ el: f, im: f.querySelector("img"), f: f.dataset.f.split(" ").map(Number), r: +f.dataset.r, b: f.querySelector("b").textContent, s: f.querySelector("figcaption span").textContent }));
  const apertura = main.querySelector(".vg-apertura"), dove = main.querySelector(".vg-dove"), mappa = main.querySelector(".vg-mappa");
  const qui = mappa.querySelector(".vg-qui"), fatta = mappa.querySelector(".vg-fatta"), punti = mappa.dataset.punti.split(" ").map(p => p.split(",").map(Number));
  const tratti = [0]; punti.forEach((p, i) => { if (i) tratti.push(tratti[i - 1] + Math.hypot(p[0] - punti[i - 1][0], p[1] - punti[i - 1][1])); });
  fatta.style.strokeDasharray = tratti[N - 1] + " " + (tratti[N - 1] + 50);
  let W = 0, H = 0, k = 5, passo = 0;
  function misura(ev) {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (ev && w === W && Math.abs(h - H) < 160 && matchMedia("(pointer:coarse)").matches) return; // le barre del telefono che vanno e vengono non contano
    const q = passo ? scrollY / passo : 0; W = w; H = h; k = W < H ? 4.2 : 5.2; passo = Math.round(Math.max(520, innerHeight * 1.05));
    main.style.height = (N - 1) * passo + H + "px";
    for (const d of dati) { // ritaglio di ogni foto a tutto schermo: tiene al centro, per quanto può, il punto in cui compare la successiva
      const largo = d.r > W / H, iw = largo ? H * d.r : W, ih = largo ? H : W / d.r, ox = Math.min(iw - W, Math.max(0, d.f[0] * iw - W / 2)), oy = Math.min(ih - H, Math.max(0, d.f[1] * ih - H / 2));
      d.im.style.objectPosition = `${iw - W > 1 ? ox / (iw - W) * 100 : 50}% ${ih - H > 1 ? oy / (ih - H) * 100 : 50}%`;
      const m = 1 / (2 * k), x = Math.min(1 - m, Math.max(m, (d.f[0] * iw - ox) / W)) - m, y = Math.min(1 - m, Math.max(m, (d.f[1] * ih - oy) / H)) - m; // angolo del riquadro, da 0 a 1
      d.n = [x, y]; d.c = [x / (1 - 1 / k), y / (1 - 1 / k)]; // il punto fisso dell'ingrandimento
    }
    if (ev && q) scrollTo(0, q * passo);
    ora = -1; muovi();
  }
  let ora = -1, meta = 0, vista = -1, gira = 0;
  function disegna(t) {
    const i = Math.min(N - 1, Math.floor(t)), q = t - i;
    // passo costante, con un respiro appena accennato quando una foto riempie lo schermo
    const e = q - .1 * Math.sin(2 * Math.PI * q); let s = k ** e, x = dati[i].c[0] * (1 - s), y = dati[i].c[1] * (1 - s);
    figure.forEach((f, j) => { const vicina = j >= i && j <= i + 2; f.classList.toggle("c", vicina); f.classList.toggle("d", j >= i - 1 && j <= i + 3); });
    for (let j = i; j <= Math.min(N - 1, i + 2); j++) {
      const d = dati[j]; d.el.style.transform = `translate3d(${(x * W).toFixed(2)}px,${(y * H).toFixed(2)}px,0) scale(${s.toFixed(5)})`;
      if (j === i + 2) d.el.style.opacity = Math.min(1, e * 1.6).toFixed(3); else d.el.style.opacity = j === 1 && i === 0 ? Math.min(1, Math.max(0, t * 9 - .35)).toFixed(3) : 1; // all'inizio c'è solo la luna
      x += d.n[0] * s; y += d.n[1] * s; s /= k;
    }
    apertura.style.opacity = Math.max(0, 1 - t * 3.2); apertura.style.visibility = t > .32 ? "hidden" : "";
    const v = Math.min(N - 1, Math.round(t - .12)); // la didascalia cambia quando la foto nuova prende lo schermo
    if (v !== vista) { const primo = vista < 0; vista = v; dove.classList.add("muta"); setTimeout(() => { dove.querySelector("b").textContent = dati[vista].b; dove.querySelector("span").textContent = dati[vista].s; dove.classList.remove("muta"); }, primo ? 0 : 220); }
    const a = punti[i], b = punti[Math.min(N - 1, i + 1)], l = tratti[i] + (tratti[Math.min(N - 1, i + 1)] - tratti[i]) * q;
    qui.setAttribute("transform", `translate(${a[0] + (b[0] - a[0]) * q - punti[0][0]} ${a[1] + (b[1] - a[1]) * q - punti[0][1]})`); fatta.style.strokeDashoffset = tratti[N - 1] - l;
  }
  let prima = 0;
  function anima(o) {
    const dt = prima ? Math.min(60, o - prima) : 16.7; prima = o; // stesso ritmo su ogni schermo, a 60 o 120 quadri
    gira = 0; const d = meta - ora; ora = Math.abs(d) < .0006 ? meta : ora + d * (1 - Math.exp(-dt / 95)); disegna(ora); // la rotella va a scatti: la scena la segue ammorbidita
    if (ora !== meta) gira = requestAnimationFrame(anima); else prima = 0;
  }
  function muovi() { meta = Math.min(N - 1, Math.max(0, scrollY / passo)); if (ora < 0) ora = meta, disegna(ora); else if (!gira) gira = requestAnimationFrame(anima); }
  addEventListener("scroll", muovi, { passive: true }); addEventListener("resize", () => misura(true));
  addEventListener("keydown", ev => { const v = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (v && !ev.altKey && !ev.metaKey) { ev.preventDefault(); scrollTo({ top: Math.max(0, Math.round(scrollY / passo) + v) * passo, behavior: "smooth" }); } });
  misura();
})();

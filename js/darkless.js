// Darkless: la luce. Le foto della lampada arrivano già ridotte a pochi quadri (la lampada non è definitiva) e qui si accendono piano:
// si calcola solo una griglia piccola, un punto per quadro, poi il browser la ingrandisce senza sfumarla.
(() => {
  "use strict";
  const viva = document.documentElement.classList.contains("dk-viva"), LIV = 4;
  const fra = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), dolce = x => x * x * (3 - 2 * x);
  const mira = { x: -1e4, y: -1e4, a: 0, v: 0 };

  function luce(tela, foto, quadri, trasparente) {
    const c = tela.getContext("2d"), alto = matchMedia("(orientation:portrait)"); // «fuoco»: dove sta la lampada nella foto (larga, alta)
    let w, h, lato, base, liv, lontano, dati, sx, sy;
    function misura() {
      const W = tela.parentElement.clientWidth, H = tela.parentElement.clientHeight; if (!W || !H) return false;
      const f = tela.dataset.fuoco.split(" ").map(Number), fuoco = alto.matches && f.length > 2 ? f.slice(2) : f;
      lato = Math.max(4, Math.round(W / quadri(W, H))); w = Math.ceil(W / lato); h = Math.ceil(H / lato);
      tela.width = w; tela.height = h; tela.style.width = w * lato + "px"; tela.style.height = h * lato + "px";
      // ritaglio come object-fit:cover, intorno al punto scelto nel css
      const [px, py] = getComputedStyle(foto).objectPosition.split(" ").map(v => parseFloat(v) / 100), k = Math.max(w / foto.naturalWidth, h / foto.naturalHeight);
      const p = document.createElement("canvas"); p.width = w; p.height = h; const q = p.getContext("2d"); q.imageSmoothingQuality = "high";
      const ox = (w - foto.naturalWidth * k) * px, oy = (h - foto.naturalHeight * k) * py;
      q.drawImage(foto, ox, oy, foto.naturalWidth * k, foto.naturalHeight * k);
      const d = q.getImageData(0, 0, w, h).data; base = new Float32Array(w * h * 3);
      for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { base[j] = d[i]; base[j + 1] = d[i + 1]; base[j + 2] = d[i + 2]; }
      // livelli: ogni volta il quadro raddoppia, come il quadrato del logo che si divide
      liv = [base];
      for (let l = 1; l <= LIV; l++) {
        const n = 1 << l, o = new Float32Array(w * h * 3);
        for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
          let r = 0, g = 0, b = 0, m = 0; const X = Math.min(w, x + n), Y = Math.min(h, y + n);
          for (let v = y; v < Y; v++) for (let u = x; u < X; u++) { const j = (v * w + u) * 3; r += base[j]; g += base[j + 1]; b += base[j + 2]; m++; }
          for (let v = y; v < Y; v++) for (let u = x; u < X; u++) { const j = (v * w + u) * 3; o[j] = r / m; o[j + 1] = g / m; o[j + 2] = b / m; }
        }
        liv.push(o);
      }
      // la luce parte dalla lampada e si allarga, un quadro prima dell'altro
      const fx = ox / w + fuoco[0] * foto.naturalWidth * k / w, fy = oy / h + fuoco[1] * foto.naturalHeight * k / h, lungo = Math.max(w, h);
      lontano = new Float32Array(w * h); let mx = 0;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const caso = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; lontano[i] = Math.hypot(x - fx * w, (y - fy * h) * .8) / lungo + (caso - Math.floor(caso)) * .05; mx = Math.max(mx, lontano[i]); }
      for (let i = 0; i < lontano.length; i++) lontano[i] /= mx;
      dati = c.createImageData(w, h); sx = new Float32Array(w); sy = new Float32Array(h); return true;
    }
    function disegna(q, t) { // q: quanto è accesa, da 0 a 1
      if (!dati && !misura()) return;
      const o = dati.data, g = (1 - dolce(fra(.1, .95, q))) * (LIV - .001), l = Math.floor(g), f = dolce(g - l), A = liv[l], B = liv[l + 1], fronte = q * 1.65, forza = .45 + .55 * dolce(fra(.35, 1, q));
      const r = tela.getBoundingClientRect(), mx = (mira.x - r.left) / lato, my = (mira.y - r.top) / lato, raggio = 2 / Math.pow(Math.max(w, h) * .16, 2);
      for (let x = 0; x < w; x++) sx[x] = Math.sin(x * 9 / w + t * .5) + Math.sin(x * 21 / w - t * .33);
      for (let y = 0; y < h; y++) sy[y] = Math.sin(y * 11 / h + t * .72) + Math.sin(y * 5 / h - t * .41);
      const respiro = 1 + .035 * Math.sin(t * .8);
      for (let y = 0, i = 0, j = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, i++, j += 3, k += 4) {
        const a = dolce(Math.min(1, Math.max(0, (fronte - lontano[i]) / .65)));
        let m = forza * respiro * (1 + .05 * sx[x] * sy[y]);
        if (mira.a > .01) m += mira.a * .5 * Math.exp(-((x - mx) * (x - mx) + (y - my) * (y - my)) * raggio);
        if (!trasparente) m *= a;
        o[k] = (A[j] + (B[j] - A[j]) * f) * m; o[k + 1] = (A[j + 1] + (B[j + 1] - A[j + 1]) * f) * m; o[k + 2] = (A[j + 2] + (B[j + 2] - A[j + 2]) * f) * m;
        o[k + 3] = trasparente ? a * 255 : 255;
      }
      c.putImageData(dati, 0, 0);
    }
    return { tela, disegna, rifai() { pronta(foto).then(() => { dati = null; if (!viva) this.disegna(1, 0); }); } };
  }

  const pronta = im => im.complete && im.naturalWidth ? Promise.resolve() : im.decode().catch(() => new Promise(r => im.addEventListener("load", r, { once: true })));
  const griglia = (W, H) => W > H ? 150 : W > 600 ? 100 : 62;
  const scena = document.querySelector(".dk-apertura"), palco = scena.querySelector(".dk-palco"), testo = scena.querySelector(".dk-testo");
  const nebbie = [...document.querySelectorAll(".dk-nebbia")], fine = document.querySelector(".dk-fine");
  const luci = [], tele = [...document.querySelectorAll("canvas[data-fuoco]")];
  tele.forEach(async t => {
    const im = t.parentElement.querySelector("img"); await pronta(im);
    const l = luce(t, im, t.closest(".dk-palco") ? griglia : (W, H) => W > H ? 84 : 56, !!t.closest(".dk-palco"));
    l.scena = !!t.closest(".dk-palco"); l.q = 0; l.vista = false; luci.push(l); t.classList.add("pronta");
    if (!viva) { l.disegna(1, 0); return; }
    new IntersectionObserver(v => { l.vista = v[0].isIntersecting; }, { rootMargin: "10%" }).observe(t.parentElement);
  });
  let giri; addEventListener("resize", () => { clearTimeout(giri); giri = setTimeout(() => { luci.forEach(l => l.rifai()); }, 120); });
  if (!viva) return;

  // la nebbia: il filmato giusto per lo schermo, solo quando si vede; chi risparmia dati tiene la fotografia
  const risparmio = navigator.connection && navigator.connection.saveData;
  if (!risparmio) nebbie.forEach(n => {
    const v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.preload = "none"; v.setAttribute("aria-hidden", "true"); v.disableRemotePlayback = true;
    v.addEventListener("playing", () => v.classList.add("va"), { once: true });
    const parti = () => { if (!v.src) v.src = n.dataset[matchMedia("(orientation:portrait)").matches ? "alto" : "largo"]; v.play().catch(() => {}); };
    n.append(v);
    const osserva = () => new IntersectionObserver(e => e[0].isIntersecting ? parti() : v.pause()).observe(n);
    document.readyState === "complete" ? osserva() : addEventListener("load", osserva, { once: true });
  });

  // le parole si accendono una alla volta
  const parole = [...document.querySelectorAll(".dk-credo .dk-p")], credo = document.querySelector(".dk-credo");
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mira.v = 1; mira.tx = e.clientX; mira.ty = e.clientY; if (mira.a < .02) { mira.x = e.clientX; mira.y = e.clientY; } } });
  document.addEventListener("pointerleave", () => { mira.v = 0; });

  let p = 0, prima = 0, ultimo = 0;
  const logo = scena.querySelector(".dk-logo"), nebbia = scena.querySelector(".dk-nebbia"), invito = scena.querySelector(".dk-scorri");
  const mostra = (el, o) => { const v = o < .004 ? 0 : o; if (el._o !== v) { el._o = v; el.style.opacity = v; el.style.visibility = v ? "" : "hidden"; } };
  function giro(ora) {
    requestAnimationFrame(giro);
    if (ora - ultimo < 30) return; // trenta volte al secondo bastano, la luce è lenta
    const dt = Math.min(.1, (ora - ultimo) / 1000); ultimo = ora; const t = ora / 1000, H = innerHeight;
    const r = scena.getBoundingClientRect(), voluto = fra(0, r.height - palco.clientHeight, -r.top), passo = 1 - Math.exp(-dt * 7);
    p = prima ? p + (voluto - p) * passo : voluto; prima = 1;
    mira.a += (mira.v - mira.a) * passo * .5; if (mira.v) { mira.x += (mira.tx - mira.x) * passo; mira.y += (mira.ty - mira.y) * passo; }
    if (r.bottom > 0) {
      const v = 1 - dolce(fra(.04, .26, p)); mostra(logo, v); mostra(invito, 1 - fra(.01, .08, p)); logo.style.scale = 1 + .06 * (1 - v);
      mostra(nebbia, 1 - dolce(fra(.34, .72, p)));
      testo.classList.toggle("dice", p > .66); palco.classList.toggle("posa", p > .5);
    }
    luci.forEach(l => {
      if (!l.vista) return;
      if (l.scena) { const q = fra(.14, .74, p); mostra(l.tela, q > 0 ? 1 : 0); if (q) l.disegna(q, t); return; }
      const b = l.tela.parentElement.getBoundingClientRect(), v = fra(H * .98, H * .3, b.top + b.height * .15);
      l.q += (v - l.q) * passo; l.disegna(l.q, t);
    });
    const b = credo.getBoundingClientRect();
    if (b.bottom > 0 && b.top < H) { const k = fra(H * .86, H * .34, b.top + parseFloat(getComputedStyle(credo).paddingTop)) * (parole.length + 6); parole.forEach((x, i) => { x.style.opacity = (.14 + .86 * dolce(fra(i, i + 6, k))).toFixed(3); }); }
    const e = fine.getBoundingClientRect(); if (e.top < H) mostra(fine.firstElementChild, dolce(fra(H, H * .15, e.top)));
  }
  requestAnimationFrame(giro);
})();

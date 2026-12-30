// Viaggio settentrionale. Si parte dalla mappa del mondo, ci si avvicina al percorso, poi ogni foto si apre dentro un punto tranquillo
// di quella prima (una finestra, un cielo, l'acqua). Una tappa per volta: la scena si ferma sempre su una foto a tutto schermo.
(() => {
  "use strict";
  if (VD.fermo) return;
  const $ = (s, d = document) => d.querySelector(s), html = document.documentElement, main = $(".vg"), palco = $(".vg-palco"), apertura = $(".vg-apertura"), dove = $(".vg-dove"), basso = $(".vg-basso");
  const num = s => s.split(" ").map(Number), posto = s => { const [t, ...r] = s.split(" "); return { t, r: r.map(Number) }; };
  const foto = [...main.querySelectorAll(".vg-foto figure")].map(f => ({ el: f, im: $("img", f), r: +f.dataset.r, c: num(f.dataset.c), dopo: posto(f.dataset.dopo), tel: posto(f.dataset.dopotel || f.dataset.dopo), s: +f.dataset.s, b: $("b", f).textContent, g: $("figcaption span", f).textContent }));
  const MAPPE = 2, N = foto.length + MAPPE, limita = (v, a, b) => Math.min(b, Math.max(a, v)), dolce = q => { q = limita(q, 0, 1); return q * q * (3 - 2 * q); }, tra = (a, b, q) => a + (b - a) * q;
  // sul telefono comanda il dito, non lo scorrimento. SB: sui nuovi iPhone la scena prosegue oltre lo schermo, sotto l'ora e sotto la barra, così non restano bande vuote
  const DITO = matchMedia("(pointer:coarse)").matches, SB = DITO && CSS.supports("-webkit-touch-callout", "none") && CSS.supports("anchor-name", "--a") || /[?&]sbordo/.test(location.search) ? 60 : 0;
  html.classList.toggle("vg-dito", DITO); html.style.setProperty("--sb", SB + "px"); const colore = $('meta[name="theme-color"]', document);
  let W = 0, H = 0, passo = 0, inFondo = false;

  /* ---------- la mappa ---------- */
  const mondo = $(".vg-mondo"), tela = $("canvas", mondo), pennello = tela.getContext("2d"), via = mondo.dataset.via.split(" ").map(p => p.split(",").map(Number)), citta = JSON.parse(mondo.dataset.citta);
  let terre = null, rete = null, tratto = 1, viste = [], densita = 1, disegnata = "";
  const strada = q => { // il percorso ammorbidito, disegnato fino alla frazione q
    const p = new Path2D(), n = (via.length - 1) * q; p.moveTo(via[0][0], via[0][1]);
    for (let i = 0; i < n; i++) {
      const a = via[Math.max(0, i - 1)], b = via[i], c = via[i + 1], d = via[Math.min(via.length - 1, i + 2)], z = Math.min(1, n - i);
      if (z < 1) p.lineTo(tra(b[0], c[0], z), tra(b[1], c[1], z)); else p.bezierCurveTo(b[0] + (c[0] - a[0]) / 7, b[1] + (c[1] - a[1]) / 7, c[0] - (d[0] - b[0]) / 7, c[1] - (d[1] - b[1]) / 7, c[0], c[1]);
    }
    return p;
  };
  let intera = strada(1);
  const giro = Math.atan2(170, 118); // con questo giro il nord del viaggio guarda in alto
  function inquadra() {
    const lato = W < H ? W : H, sotto = apertura.getBoundingClientRect(), testo = W < H ? sotto.bottom - palco.getBoundingClientRect().top : 0;
    const a = W < H ? { x: W / 2, y: Math.max(H - W / 2, testo + 12 + W / 2) } : { x: Math.max(W - H / 2, sotto.right + 24 + H / 2), y: H / 2 };
    const co = Math.cos(giro), si = Math.sin(giro), g = via.map(([x, y]) => [x * co - y * si, x * si + y * co]), xs = g.map(p => p[0]), ys = g.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min(W * .62 / (x1 - x0), H * .7 / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    viste = [{ px: 0, py: 0, k: lato / 2000, a: 0, x: a.x, y: a.y }, { px: cx * co + cy * si, py: -cx * si + cy * co, k, a: giro, x: W / 2, y: H / 2 + (W < H ? 0 : H * .02) }];
  }
  function aMappa(v, x, y) { const co = Math.cos(v.a), si = Math.sin(v.a), dx = (x - v.px) * v.k, dy = (y - v.py) * v.k; return [v.x + dx * co - dy * si, v.y + dx * si + dy * co]; }
  function vista(t) { // tra il mondo e il percorso la vista gira e si avvicina insieme
    const [a, b] = viste, q = dolce(t), z = Math.log(b.k / a.k), k = a.k * Math.exp(z * q), w = (k - a.k) / (b.k - a.k) * a.k / k * b.k / a.k; // il centro si sposta in proporzione all'ingrandimento
    return { px: tra(a.px, b.px, w), py: tra(a.py, b.py, w), k, a: tra(a.a, b.a, q), x: tra(a.x, b.x, w), y: tra(a.y, b.y, w) };
  }
  function disegnaMappa(v, nomi) {
    if (!terre) return;
    const firma = [v.px, v.py, v.k, v.a, v.x, v.y, nomi, tratto, W, H].map(n => n.toFixed(4)).join(); if (firma === disegnata) return; disegnata = firma;
    const c = pennello, d = densita; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#fff"; c.fillRect(0, 0, tela.width, tela.height);
    c.translate(v.x * d, v.y * d); c.rotate(v.a); c.scale(v.k * d, v.k * d); c.translate(-v.px, -v.py);
    c.save(); if (v.k < 1) { c.beginPath(); c.rect(-1000, -1000, 2000, 2000); c.clip(); }
    c.scale(.1, .1); c.lineWidth = 9 / v.k * Math.min(1, v.k * 1.4); c.strokeStyle = "#f3cdc8"; c.stroke(rete); c.fillStyle = "#242424"; c.fill(terre); c.restore();
    c.lineJoin = c.lineCap = "round"; c.strokeStyle = "#ec6608"; c.lineWidth = Math.max(2.4, Math.min(5, W / 300)) / v.k; c.stroke(tratto < 1 ? strada(tratto) : intera);
    if (nomi <= 0) return;
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = nomi; const corpo = W < 700 ? 13 : 16; c.font = `500 ${corpo}px ${getComputedStyle(document.body).fontFamily}`; c.textBaseline = "middle";
    const messe = []; // sugli schermi bassi un nome che ne coprirebbe un altro resta fuori
    for (const [nome, i, lato] of citta) {
      const [x, y] = aMappa(v, ...via[i]), l = c.measureText(nome).width + corpo, a = corpo * 1.75, sx = lato > 0 ? x + corpo * .8 : x - corpo * .8 - l;
      if (messe.some(m => sx < m[1] && sx + l > m[0] && Math.abs(y - m[2]) < a)) continue; messe.push([sx, sx + l, y]);
      c.fillStyle = "#fff"; c.strokeStyle = "#242424"; c.lineWidth = 1; c.beginPath(); c.roundRect ? c.roundRect(sx, y - a / 2, l, a, 7) : c.rect(sx, y - a / 2, l, a); c.fill(); c.stroke();
      c.beginPath(); c.arc(x, y, corpo * .3, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#1a1a1a"; c.fillText(nome, sx + corpo / 2, y + 1);
    }
    c.globalAlpha = 1;
  }
  fetch($("img", mondo).src).then(r => r.text()).then(s => {
    const d = new DOMParser().parseFromString(s, "image/svg+xml"), p = c => new Path2D(d.querySelector(c).getAttribute("d"));
    rete = p(".r"); terre = p(".t"); mondo.classList.add("pronta"); disegna(x);
    if (x < .02 && tappa === 0) { const via0 = performance.now(); tratto = 0; (function traccia(o) { tratto = limita((o - via0 - 350) / 2200, 0, 1); tratto = tratto * tratto * (3 - 2 * tratto); disegna(x); if (tratto < 1) requestAnimationFrame(traccia); })(via0); } // il percorso si traccia una volta sola
  }).catch(() => {});

  /* ---------- misure: ritaglio di ogni foto e punto in cui si apre la seguente ---------- */
  function misura(ev) {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (ev && w === W && Math.abs(h - H) < 160 && DITO) return; // le barre del telefono che vanno e vengono non contano
    W = w; H = h; passo = Math.round(Math.max(420, innerHeight * .8)); const alto = W < H; densita = Math.min(2, devicePixelRatio || 1);
    if (!DITO) main.style.height = (N - 1) * passo + H + "px"; tela.width = Math.round(W * densita); tela.height = Math.round(H * densita); disegnata = ""; inquadra();
    for (const d of foto) {
      const largo = d.r > W / H, iw = largo ? H * d.r : W, ih = largo ? H : W / d.r, ox = limita((alto ? d.c[2] : d.c[0]) * iw - W / 2, 0, iw - W), oy = limita(d.c[1] * ih - H / 2, 0, ih - H), p = alto ? d.tel : d.dopo;
      d.im.style.objectPosition = `${iw - W > 1 ? ox / (iw - W) * 100 : 50}% ${ih - H > 1 ? oy / (ih - H) * 100 : 50}%`;
      let [x0, x1, y0, y1] = p.r; x0 = limita(x0 * iw - ox, 0, W * .95); x1 = limita(x1 * iw - ox, x0 + W * .03, W); y0 = limita(y0 * ih - oy, 0, H * .95); y1 = limita(y1 * ih - oy, y0 + H * .03, H);
      d.n = incastra(p.t, x0, x1, y0, y1);
    }
    if (ev) { colloca(); x = meta = tappa; v = 0; }
    disegna(x);
  }
  function incastra(t, x0, x1, y0, y1) { // il riquadro con la forma dello schermo che copre il punto scelto, e quanto ne resta nascosto ai lati
    const f = limita(Math.max((x1 - x0) / W, (y1 - y0) / H), .05, .8), fx = limita((x0 + x1) / 2 - f * W / 2, 0, W - f * W), fy = limita((y0 + y1) / 2 - f * H / 2, 0, H - f * H);
    return { t, f, x: fx, y: fy, px: fx / (1 - f), py: fy / (1 - f), i: [(y0 - fy) / (f * H), 1 - (x1 - fx) / (f * W), 1 - (y1 - fy) / (f * H), (x0 - fx) / (f * W)].map(z => limita(z, 0, .49)) };
  }

  /* ---------- la scena al punto t ---------- */
  const pronta = p => p < 0 || p >= foto.length || (foto[p].im.complete && foto[p].im.naturalWidth > 0);
  let detta = -9, vicine = -9, eraChiara = null;
  function apri(d, n, q) { // la foto che arriva: prima sta nel suo riquadro, poi il riquadro si apre fino ai bordi dello schermo
    const a = 1 - dolce((q - .3) / .6), st = d.el.style; st.opacity = dolce(q / .16).toFixed(3);
    if (n.t === "~") {
      const [o, r, u, l] = n.i, z = dolce((q - .35) / .65); st.clipPath = ""; if (z >= 1) { st.maskImage = st.webkitMaskImage = ""; return; }
      const m = Math.min(16, (1 - n.f ** (1 - q)) * 130).toFixed(2), orlo = g => `linear-gradient(${g}deg,transparent,#000 ${m}%,#000 ${100 - m}%,transparent)`; // i margini restano sfumati finché non toccano i bordi dello schermo
      const cx = tra((l + 1 - r) / 2, .5, z), cy = tra((o + 1 - u) / 2, .5, z), rx = tra((1 - r - l) * .5, 1.9, z ** 5), ry = tra((1 - u - o) * .5, 1.9, z ** 5);
      st.maskImage = st.webkitMaskImage = `radial-gradient(${(rx * W).toFixed(1)}px ${(ry * H).toFixed(1)}px at ${(cx * W).toFixed(1)}px ${(cy * H).toFixed(1)}px,#000 45%,transparent),${orlo(90)},${orlo(0)}`;
    } else {
      st.maskImage = st.webkitMaskImage = ""; const i = n.i.map(z => (z * a * 100).toFixed(2) + "%").join(" ");
      st.clipPath = a > 0 ? `inset(${i} round ${n.t === "o" ? (50 * a).toFixed(1) + "%" : (3 * a).toFixed(1) + "px"})` : "";
    }
  }
  function disegna(t) {
    const i = Math.min(N - 1, Math.floor(t)), q = dolce(t - i), p = i - MAPPE; // p: la foto che si lascia
    const chiara = t < 1.62; if (chiara !== eraChiara) { eraChiara = chiara; html.classList.toggle("vg-chiara", chiara); if (colore) colore.content = chiara ? "#ffffff" : "#000000"; } basso.classList.toggle("via", t < 1.62);
    apertura.style.opacity = limita(1 - t * 3, 0, 1); apertura.style.visibility = t > .33 ? "hidden" : "";
    mondo.style.visibility = t < 2 ? "" : "hidden";
    if (t < 1) disegnaMappa(vista(t), dolce((t - .7) / .3));
    else if (t < 2) { // dentro la mappa, nel punto in cui è stata scattata, si apre la prima foto
      const b = viste[1], luogo = aMappa(b, ...via[citta[0][1]]), r = Math.min(W, H) * .05, n = incastra("o", luogo[0] - r, luogo[0] + r, luogo[1] - r, luogo[1] + r), s = n.f ** -q; foto.mappa = n;
      disegnaMappa({ ...b, k: b.k * s, x: n.px * (1 - s) + b.x * s, y: n.py * (1 - s) + b.y * s }, 1 - dolce(q * 3));
    }
    if (p !== vicine) { vicine = p; foto.forEach((f, j) => { f.el.classList.toggle("d", j >= p - 1 && j <= p + 3); f.el.classList.toggle("c", j === p || j === p + 1); }); }
    const ora = foto[p], poi = foto[p + 1], n = p < 0 ? foto.mappa : ora && ora.n;
    if (ora) { const s = q > 0 && poi ? n.f ** -q : 1, st = ora.el.style; st.transform = s === 1 ? "none" : `translate3d(${(n.px * (1 - s)).toFixed(2)}px,${(n.py * (1 - s)).toFixed(2)}px,0) scale(${s.toFixed(5)})`; st.opacity = 1; st.clipPath = st.maskImage = st.webkitMaskImage = ""; }
    if (poi) {
      if (q > 0 && n) { const s = n.f ** -q; poi.el.style.transform = `translate3d(${(n.px * (1 - s) + n.x * s).toFixed(2)}px,${(n.py * (1 - s) + n.y * s).toFixed(2)}px,0) scale(${(n.f * s).toFixed(5)})`; apri(poi, n, q); }
      else poi.el.style.opacity = 0;
    }
    const k = Math.round(t - .08) - MAPPE;
    if (k !== detta) { const prima = detta < 0; detta = k; if (k >= 0) { dove.classList.add("muta"); setTimeout(() => { if (detta < 0) return; $("b", dove).textContent = foto[detta].b; $("span", dove).textContent = foto[detta].g; dove.classList.remove("muta"); }, prima ? 0 : 220); } }
    navigatore(p < 0 ? foto[0].s : tra(ora.s, (poi || ora).s, q));
  }
  const mappa = $(".vg-mappa"), qui = $(".vg-qui", mappa), fatta = $(".vg-fatta", mappa), lunga = fatta.getTotalLength(); let segno = -1;
  fatta.style.strokeDasharray = lunga + " " + (lunga + 50);
  function navigatore(s) { if (s === segno) return; segno = s; const c = fatta.getPointAtLength(s * lunga); qui.setAttribute("cx", c.x); qui.setAttribute("cy", c.y); fatta.style.strokeDashoffset = lunga * (1 - s); }

  /* ---------- movimento: una molla dolce verso la tappa; quando si smette di scorrere la foto si mette a tutto schermo ---------- */
  let x = 0, v = 0, meta = 0, tappa = 0, gira = 0, prima = 0, ferma = 0, coda = 0, arrivo = 0, torna = 0;
  function anima(o) {
    const dt = prima ? Math.min(50, o - prima) / 1000 : 1 / 60; prima = o; gira = 0;
    if (Math.abs(meta - x) > 3.2) { x = meta - Math.sign(meta - x); v = 0; } // un salto lungo non attraversa tutte le foto
    let g = meta; const i = Math.floor(x + 1e-6); if (g > x && !pronta(i + 1 - MAPPE)) g = Math.min(g, i + .04); // aspetta la foto, invece di aprire un vuoto
    const w = 4.6; for (let n = 0; n < 4; n++) { v += ((g - x) * w * w - 2 * w * v) * dt / 4; v = limita(v, -2.4, 2.4); x += v * dt / 4; }
    x = limita(x, 0, N - 1); if (Math.abs(meta - x) < .012 && Math.abs(v) < .1) { x = meta; v = 0; arrivo = o; }
    disegna(x); if (coda && Math.abs(tappa - x) < .15) { const d = coda; coda = 0; vai(d); } // il gesto fatto mentre la foto stava ancora arrivando
    if (x !== meta) { if (!gira) gira = requestAnimationFrame(anima); } else { prima = 0; if (Number.isInteger(x)) { clearTimeout(torna); torna = setTimeout(() => html.classList.remove("vg-corre"), 500); } }
  }
  function parti() { if (x !== meta) { clearTimeout(torna); if (meta > 0 || x > 0) html.classList.add("vg-corre"); if (!gira) gira = requestAnimationFrame(anima); } }
  const colloca = piano => DITO ? scrollTo({ top: inFondo ? 1e7 : SB, behavior: piano ? "smooth" : "instant" }) : scrollTo(0, tappa * passo);
  function vai(d) { // una tappa avanti o indietro
    if (DITO && (inFondo || (tappa === N - 1 && d > 0))) { if (inFondo === d < 0) { inFondo = d > 0; colloca(true); } return; } // dopo l'ultima foto sale il fondo della pagina
    clearTimeout(ferma); tappa = limita(tappa + d, 0, N - 1); colloca(); clearTimeout(ferma); meta = tappa; parti();
    if (DITO) history.replaceState({ ...history.state, vg: tappa }, "");
  }
  if (DITO) { // sul telefono la pagina non scorre: ogni gesto del dito, corto o lungo, vale una foto sola
    let x0 = 0, y0 = 0, t0 = 0, verso = 0, libero = true; history.scrollRestoration = "manual";
    addEventListener("touchstart", ev => { if (ev.touches.length > 1) { verso = 2; return; } const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = ev.timeStamp; verso = 0; libero = Math.abs(tappa - x) < .5; }, { passive: true });
    addEventListener("touchmove", ev => {
      if (verso === 2 || (window.visualViewport && visualViewport.scale > 1.02)) return; // due dita: ingrandimento, come sempre
      const t = ev.touches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (!verso) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return; verso = Math.abs(dy) > Math.abs(dx) ? 1 : 2; if (verso === 2) return; }
      if (ev.cancelable) ev.preventDefault(); if (!libero || inFondo) return;
      meta = limita(tappa - limita(dy / (innerHeight * .8), -1, 1) * .7, 0, N - 1); parti(); // la scena accompagna il dito
    }, { passive: false });
    addEventListener("touchend", ev => {
      if (verso !== 1 || ev.touches.length) return; verso = 0; const dy = ev.changedTouches[0].clientY - y0, svelto = Math.abs(dy) / Math.max(1, ev.timeStamp - t0) > .35;
      if (Math.abs(dy) > (svelto ? 18 : 48)) { const d = dy < 0 ? 1 : -1; if (libero || Math.abs(tappa - x) < .3) vai(d); else coda = d; } else if (libero) { meta = tappa; parti(); }
    }, { passive: true });
    const fondo = () => html.style.setProperty("--fondo", Math.max(0, palco.clientHeight - SB - innerHeight) + "px"); // il bordo inferiore visibile, con la barra del browser aperta o chiusa
    addEventListener("resize", fondo); if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (visualViewport.scale < 1.02) fondo(); }); fondo();
    addEventListener("touchcancel", () => { verso = 0; meta = tappa; parti(); }, { passive: true });
    addEventListener("scroll", () => { clearTimeout(ferma); ferma = setTimeout(() => { if (!inFondo && Math.abs(scrollY - SB) > 1) colloca(); }, 200); }, { passive: true }); // se il telefono sposta la pagina da sé (rotazione, tocco sull'ora) la si rimette a posto, senza cambiare foto
  } else {
    const assesta = () => { // si è trascinata la barra laterale: si torna su una tappa intera, mai a metà
      const u = scrollY / passo; if (u > N - 1 + .02) { tappa = meta = N - 1; return parti(); }
      const s = u - tappa; if (Math.abs(s) > .09) tappa = limita(tappa + Math.sign(s) * Math.max(1, Math.round(Math.abs(s))), 0, N - 1);
      meta = tappa; if (Math.abs(scrollY - tappa * passo) > 1) colloca(); parti();
    };
    addEventListener("scroll", () => {
      const u = Math.min(N - 1, scrollY / passo), s = u - tappa;
      if (Math.abs(s) >= 1) tappa = s > 0 ? Math.floor(u) : Math.ceil(u);
      const r = u - tappa; meta = tappa + Math.sign(r) * dolce((Math.abs(r) - .12) / .7); parti(); clearTimeout(ferma); ferma = setTimeout(assesta, 140);
    }, { passive: true });
  }
  let ultima = 0, mossa = -9999, media = 0;
  addEventListener("wheel", ev => { // rotella e trackpad: una foto per gesto; la coda dello slancio non ne fa passare altre
    if (ev.ctrlKey || ev.metaKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || !ev.deltaY) return;
    const d = Math.sign(ev.deltaY), o = ev.timeStamp, forza = Math.abs(ev.deltaY) * (ev.deltaMode ? 30 : 1);
    if (!DITO && (scrollY > (N - 1) * passo + 2 || (tappa === N - 1 && d > 0 && Math.abs(x - tappa) < .02 && o - mossa > 900))) return; // in fondo alla pagina si scorre normalmente
    ev.preventDefault(); const nuovo = o - ultima > 180, spinta = forza > media * 1.6 + 6, scatti = forza >= 50 && Math.abs(forza - media) < 1; ultima = o; media = nuovo || scatti ? forza : media * .8 + forza * .2;
    if (o - mossa < 750 || !(nuovo || spinta || scatti)) return; mossa = o; vai(d);
  }, { passive: false });
  addEventListener("resize", () => misura(true));
  const TASTI = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, " ": 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
  addEventListener("keydown", ev => {
    let d = TASTI[ev.key]; if (!d || ev.altKey || ev.metaKey || ev.ctrlKey || (ev.key === " " && ev.target.closest("a,button"))) return; if (ev.key === " " && ev.shiftKey) d = -1;
    if (!DITO && (scrollY > (N - 1) * passo + 2 || (tappa === N - 1 && d > 0))) return; // in fondo alla pagina i tasti tornano normali
    ev.preventDefault(); const viaggia = Math.abs(tappa - x) > .02;
    if (viaggia && (ev.repeat || Math.abs(tappa - x) > .55)) return; if (ev.repeat && (x !== tappa || performance.now() - arrivo < 900)) return; // tenendo premuto, ogni foto resta ferma un momento
    vai(d);
  });
  misura(); tappa = limita(DITO ? (history.state && history.state.vg) || 0 : Math.round(scrollY / passo), 0, N - 1); x = meta = tappa; if (DITO) colloca(); disegna(x);
  document.fonts && document.fonts.ready.then(() => { inquadra(); disegnata = ""; disegna(x); });
  foto.forEach(f => f.im.addEventListener("load", () => { if (f.im.decode) f.im.decode().catch(() => {}); parti(); }));
  palco.mostra = t => { x = meta = t; tappa = Math.round(t); disegna(t); }; // per le prove: disegna la scena a una tappa qualsiasi
})();

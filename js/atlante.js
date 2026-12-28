// Atlante fotografico: una sala buia con pareti divisorie. Scorrendo si cammina da una parete all'altra; con un clic ci si avvicina a una foto.
(() => {
  "use strict";
  if (VD.fermo) return;
  const main = document.querySelector(".at"), sala = main.querySelector(".at-sala"), mondo = main.querySelector(".at-mondo"), pareti = [...main.querySelectorAll(".at-parete")];
  const voci = [...main.querySelectorAll(".at-capitoli a")], didascalia = main.querySelector(".at-didascalia");
  pareti.forEach((p, i) => { const terra = document.createElement("i"), buio = document.createElement("i"); terra.className = "at-terra"; buio.className = "at-buio"; p.append(terra, buio); p.classList.toggle("a-manca", i % 2 === 0); });
  let e = 0; // quanto le pareti continuano sopra e sotto le foto (sul telefono, fino oltre lo schermo)
  // la luce: un faretto per ogni foto, che bagna la parete intorno
  const illumina = () => { for (const p of pareti) {
    const q = [...p.querySelectorAll("figure")].map(f => ["--x", "--y", "--l", "--a"].map(n => +f.style.getPropertyValue(n)));
    if (q.length) p.style.setProperty("--luci", q.map(([x, y, l, a]) => `radial-gradient(${((l * .5 + 210) * u).toFixed(0)}px ${((a * .5 + 210) * u).toFixed(0)}px at ${((x + 55.5 + l / 2) * u).toFixed(0)}px ${((y + 60 + a * .42) * u + e).toFixed(0)}px,rgba(255,246,232,.16),rgba(255,246,232,.065) 52%,transparent 100%)`).join(","));
  } };
  let W = 0, H = 0, P = 0, u = 1, passo = 0, tappe = [], posti = [], stretta = false, bassa = false;
  function misura(ev) {
    const w = sala.clientWidth, h = sala.clientHeight;
    if (ev && w === W && Math.abs(h - H) < 160 && matchMedia("(pointer:coarse)").matches) return;
    const dove = tappe.length ? Math.min(tappe.length - 1, scrollY / passo) : 0, prima = tappe[Math.round(dove)];
    W = w; H = h; stretta = W < 760 || W < H * .9 || H < 520; bassa = H < 520; document.documentElement.classList.toggle("bassa", bassa); document.documentElement.classList.toggle("stretta", stretta);
    u = stretta && !bassa ? W * .92 / 992 : bassa ? (H - 110) / 790 : Math.min(W * .8 / 992, (H - 150) / 790); P = Math.max(W, H) * .95; e = stretta && !bassa ? Math.max(0, H * .6 - 450 * u) : 0;
    main.style.setProperty("--u", u + "px"); main.style.setProperty("--p", P + "px"); main.style.setProperty("--e", e + "px"); illumina();
    // ogni parete sta più avanti della precedente, una a sinistra e una a destra del percorso
    posti = pareti.map((_, i) => ({ x: (i % 2 ? 1 : -1) * 1160 * u * .64, z: -i * P * 1.18 }));
    pareti.forEach((p, i) => { p.style.transform = `translate3d(${posti[i].x}px,0,${posti[i].z}px)`; });
    tappe = [];
    pareti.forEach((p, i) => {
      const f = [...p.querySelectorAll("figure")], c = +(p.dataset.capitolo ?? -1);
      if (stretta && f.length) f.forEach(g => tappe.push(davanti(g, i, c)));
      else tappe.push({ i, c, x: posti[i].x, y: f.length ? 6 * u : 0, z: posti[i].z + P * (stretta ? 1.06 : 1), f: f[0] });
    });
    passo = Math.round(innerHeight * (stretta ? .8 : 1)); main.style.height = (tappe.length - 1) * passo + H + "px";
    // le misure delle immagini, per scaricare quella giusta
    main.querySelectorAll(".at-parete figure").forEach(g => { const i = pareti.indexOf(g.parentElement), t = stretta ? davanti(g, i, 0) : null; g.querySelector("img").sizes = Math.ceil(+g.style.getPropertyValue("--l") * u * (t ? P / (t.z - posti[i].z) : 1.15)) + "px"; });
    if (ev && prima) { const n = tappe.findIndex(t => t.i === prima.i); scrollTo(0, Math.max(0, n) * passo); }
    vicino = null; sala.classList.remove("vicino"); quanto = 0; ora = -1; muovi();
  }
  // dove mettersi per guardare una foto da sola
  function davanti(g, i, c) {
    const [x, y, l, a] = ["--x", "--y", "--l", "--a"].map(n => +g.style.getPropertyValue(n) * u), alto = H - (bassa ? 130 : stretta ? 300 : 190), s = Math.min(W * (stretta ? .92 : .94) / l, alto / a, stretta ? 9 : 4);
    return { i, c, f: g, x: posti[i].x - 580 * u + 55.5 * u + x + l / 2, y: -450 * u + 74.5 * u + y + a / 2 + (stretta ? 22 : 26) / s, z: posti[i].z + P / s };
  }
  const liscio = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * q * (q * (6 * q - 15) + 10), tra = (a, b, q) => a + (b - a) * q;
  let ora = -1, meta = 0, gira = 0, vicino = null, quanto = 0, vista = -1;
  function disegna() {
    const n = Math.min(tappe.length - 1, Math.floor(ora)), a = tappe[n], b = tappe[Math.min(tappe.length - 1, n + 1)], q = Math.min(1, Math.max(0, (ora - n - .14) / .72));
    let x, y, z, g = 0;
    if (a.i === b.i) { const e = liscio(q); x = tra(a.x, b.x, e); y = tra(a.y, b.y, e); z = 1 / tra(1 / (a.z - posti[a.i].z), 1 / (b.z - posti[a.i].z), e) + posti[a.i].z; } // lungo la stessa parete
    else { x = tra(a.x, b.x, liscio(q / .78)); y = tra(a.y, b.y, liscio(q)); z = tra(a.z, b.z, liscio((q - .1) / .9)); g = Math.sin(Math.PI * q) ** 2 * (b.x > a.x ? 1 : -1) * 7; } // si aggira la parete e si va avanti
    if (vicino && quanto) { x = tra(x, vicino.x, quanto); y = tra(y, vicino.y, quanto); z = tra(z, vicino.z, quanto); g *= 1 - quanto; }
    mondo.style.transform = `translateZ(${P}px) rotateY(${g.toFixed(3)}deg) translate3d(${(-x).toFixed(2)}px,${(-y).toFixed(2)}px,${(-z).toFixed(2)}px)`;
    pareti.forEach((p, i) => {
      const d = (z - posti[i].z) / P, c = d > .02 && d < 4.4; p.classList.toggle("c", c);
      if (c) p.lastElementChild.style.opacity = Math.min(.94, Math.max(0, (d - 1.08) * .42)).toFixed(3); // più è lontana, più è al buio
    });
    sala.classList.toggle("in-ingresso", ora < .3);
    const v = Math.round(ora);
    if (v !== vista) {
      const primo = vista < 0; vista = v; const t = tappe[v];
      voci.forEach((l, i) => i === t.c ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current"));
      didascalia.classList.add("muta"); setTimeout(() => { const f = tappe[vista].f; if (!f) return; scrivi(f); didascalia.classList.remove("muta"); }, primo ? 0 : 230);
    }
  }
  function scrivi(f) { didascalia.querySelector("b").textContent = f.querySelector("b").textContent; didascalia.querySelector("span").textContent = f.querySelector("span").textContent; }
  let prima = 0;
  function anima(t) {
    const dt = prima ? Math.min(60, t - prima) : 16.7, m = 1 - Math.exp(-dt / 110); prima = t; // stesso ritmo su ogni schermo, a 60 o 120 quadri
    gira = 0; const d = meta - ora; ora = Math.abs(d) < .0008 ? meta : ora + d * m;
    const vuole = sala.classList.contains("vicino") ? 1 : 0; quanto = Math.abs(vuole - quanto) < .002 ? vuole : quanto + (vuole - quanto) * m; if (!quanto && !vuole) vicino = null;
    disegna(); if (ora !== meta || quanto !== vuole) gira = requestAnimationFrame(anima); else prima = 0;
  }
  const avvia = () => { if (!gira) gira = requestAnimationFrame(anima); };
  const lascia = () => { sala.classList.remove("vicino"); avvia(); };
  let da = 0;
  function muovi() {
    meta = Math.min(tappe.length - 1, Math.max(0, scrollY / passo)); if (sala.classList.contains("vicino") && Math.abs(scrollY - da) > 40) lascia();
    if (ora < 0) { ora = meta; disegna(); } else avvia();
  }
  const vai = n => scrollTo({ top: Math.min(tappe.length - 1, Math.max(0, n)) * passo, behavior: Math.abs(n - scrollY / passo) > 3 ? "instant" : "smooth" });
  addEventListener("scroll", muovi, { passive: true }); addEventListener("resize", () => misura(true));
  main.addEventListener("click", ev => {
    const b = ev.target.closest(".at-parete button"), l = ev.target.closest(".at-capitoli a");
    if (l) { ev.preventDefault(); const n = tappe.findIndex(t => t.c === +l.dataset.capitolo); vai(n); return; }
    if (sala.classList.contains("vicino")) return lascia();
    if (!b) return; const f = b.parentElement, i = pareti.indexOf(f.parentElement), n = tappe.findIndex(t => t.i === i && (!stretta || t.f === f));
    if (Math.abs(meta - n) > .3 || stretta) return vai(n); // una parete più in là: prima ci si va
    vicino = davanti(f, i, 0); f.querySelector("img").sizes = Math.ceil(+f.style.getPropertyValue("--l") * u * P / (vicino.z - posti[i].z)) + "px"; // da vicino serve l'immagine più grande
    main.querySelectorAll(".scelta").forEach(x => x.classList.remove("scelta")); f.classList.add("scelta"); da = scrollY; scrivi(f); didascalia.classList.remove("muta"); sala.classList.add("vicino"); avvia();
  });
  // con il tasto Tab ci si sposta davanti alla foto scelta
  main.addEventListener("focusin", ev => { sala.scrollTop = sala.scrollLeft = 0; const f = ev.target.closest(".at-parete figure"); if (!f || !ev.target.matches(":focus-visible")) return; const i = pareti.indexOf(f.parentElement), n = tappe.findIndex(t => t.i === i && (!stretta || t.f === f)); if (Math.abs(meta - n) > .3) vai(n); });
  addEventListener("keydown", ev => {
    if (ev.key === "Escape") return lascia();
    const v = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (v && !ev.altKey && !ev.metaKey) { ev.preventDefault(); vai(Math.round(scrollY / passo) + v); }
  });
  misura();
  const c = /^#c(\d)$/.exec(location.hash); if (c) requestAnimationFrame(() => vai(tappe.findIndex(t => t.c === c[1] - 1)));
})();

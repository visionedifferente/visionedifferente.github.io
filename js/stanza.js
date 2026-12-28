// Ingresso: al primo gesto (scroll, tocco, clic, tasto) parte subito il filmato verso lo schermo del computer; alla fine la scrivania compare nella stessa pagina, senza salti.
(() => {
  "use strict";
  const st = document.querySelector(".stanza"), im = document.getElementById("veduta");
  const cerca = new URLSearchParams(location.search), forzata = cerca.has("stanza");
  // la stanza è solo in inglese; chi viene dalle pagine italiane, o ha scelto l'italiano, ritrova la scrivania in italiano
  let lingua = cerca.get("lingua");
  try { lingua = lingua || localStorage.getItem("vd-lingua"); } catch {}
  const dopo = lingua === "it" ? "/scrivania/" : st.dataset.dopo;
  const segna = () => { try { localStorage.setItem("vd-visto", "1"); } catch {} };
  let visto = false;
  try { visto = localStorage.getItem("vd-visto") === "1"; } catch {}
  if (visto && !forzata) { location.replace(dopo); return; }

  // tornando indietro col browser la pagina può essere ripresa a fine corsa
  addEventListener("pageshow", ev => { if (ev.persisted && document.querySelector(".stanza")) location.reload(); });

  // il filmato si scarica tutto prima, della misura giusta per lo schermo: parte solo se è completo, così non può fermarsi a metà
  const ritto = matchMedia("(orientation:portrait)"), risparmio = navigator.connection && navigator.connection.saveData;
  let film = null, intero = false, manca = Infinity, partita = false, uscita = false, scarico = null;
  if (!VD.fermo && !risparmio) {
    film = document.createElement("video");
    film.muted = true; film.playsInline = true; film.preload = "auto"; film.id = "corsa"; film.setAttribute("aria-hidden", "true");
    film.addEventListener("canplaythrough", () => { intero = true; });
    const prendi = async () => {
      if (partita) return;
      if (scarico) scarico.abort();
      const mio = scarico = new AbortController(); intero = false; manca = Infinity;
      const largo = Math.max(innerWidth, innerHeight * 16 / 9) * devicePixelRatio;
      try {
        const r = await fetch(`/assets/stanza/${ritto.matches ? "verticale-1080" : largo > 1900 ? "orizzontale-2560" : "orizzontale-1600"}.mp4?v=${st.dataset.v}`, { signal: mio.signal });
        if (!r.ok) return;
        const tutto = +r.headers.get("content-length"), pezzi = [], lettore = r.body.getReader(), via = performance.now(); let presi = 0;
        for (;;) {
          const { done, value } = await lettore.read(); if (done) break;
          pezzi.push(value); presi += value.length;
          if (tutto) manca = (tutto - presi) * (performance.now() - via) / presi; // millisecondi che mancano, a occhio
        }
        if (mio.signal.aborted) return;
        if (film.src) URL.revokeObjectURL(film.src);
        film.src = URL.createObjectURL(new Blob(pezzi, { type: "video/mp4" })); manca = 0;
      } catch {}
    };
    const pronto = () => { im.closest("picture").after(film); prendi(); };
    im.complete ? pronto() : im.addEventListener("load", pronto, { once: true });
    ritto.addEventListener("change", prendi);
  }
  // rete lenta, o filmato rifiutato dal telefono: ci si avvicina allo schermo del Mac con l'immagine stessa
  function avvicina() {
    if (uscita || avvicina.via) return; avvicina.via = true; if (scarico) scarico.abort();
    const [x0, y0, x1, y1, forma] = st.dataset[ritto.matches ? "v2" : "o"].split(" ").map(Number), W = im.clientWidth, H = im.clientHeight;
    const w = Math.max(W, H * forma), h = w / forma, X = (W - w) / 2 + (x0 + x1) / 2 * w, Y = (H - h) / 2 + (y0 + y1) / 2 * h; // dove sta lo schermo, con l'immagine che riempie la finestra
    const k = Math.max(W / ((x1 - x0) * w), H / ((y1 - y0) * h)) * 1.08, passi = 24, tappe = [];
    // ingrandimento a passo costante per l'occhio: a ogni istante cresce della stessa proporzione, con partenza e arrivo morbidi
    for (let i = 0; i <= passi; i++) { const q = i / passi, e = q * q * (3 - 2 * q), z = k ** e, m = k > 1 ? (z - 1) / (k - 1) * k / z : 0; tappe.push({ transform: `translate(${(W / 2 - X) * m}px,${(H / 2 - Y) * m}px) scale(${z})` }); }
    im.style.transformOrigin = `${X}px ${Y}px`; im.style.willChange = "transform"; film && film.remove();
    im.animate(tappe, { duration: 1700, fill: "forwards" });
    setTimeout(() => chiudi(420), 1230);
  }

  // mentre il filmato corre si prepara la scrivania: pagina, immagini e copioni
  let pronta = null; const figure = [];
  async function prepara() {
    try {
      const d = new DOMParser().parseFromString(await (await fetch(dopo)).text(), "text/html");
      d.querySelectorAll(".foglio img").forEach(i => { const n = new Image(); n.sizes = i.sizes; n.srcset = i.srcset; n.decode().catch(() => {}); figure.push(n); });
      d.querySelectorAll("script[src]").forEach(s => { const l = document.createElement("link"); l.rel = "preload"; l.as = "script"; l.href = s.getAttribute("src"); document.head.append(l); });
      pronta = d;
    } catch {}
  }
  const gesti = new AbortController();
  function vai() {
    if (uscita) return; uscita = true; gesti.abort();
    if (!pronta) { location.href = dopo + "#ingresso"; return; }
    document.documentElement.classList.add("ingresso");
    // la scrivania prende il posto della stanza senza cambiare pagina: il fondo è lo stesso, non si vede nessuno stacco
    history.replaceState({}, "", dopo); document.title = pronta.title;
    const copioni = [...pronta.body.querySelectorAll("script")]; copioni.forEach(s => s.remove());
    const corpo = document.adoptNode(pronta.body); corpo.classList.add("attende");
    const colore = document.querySelector("meta[name=theme-color]"); if (colore) colore.content = "#e6e5e2";
    document.body.replaceWith(corpo); scrollTo(0, 0);
    const carichi = copioni.map(s => s.getAttribute("src")).filter(u => u && !u.includes("/movimento.js")).map(u => new Promise(ok => { const n = document.createElement("script"); n.src = u; n.async = false; n.onload = n.onerror = ok; document.body.append(n); }));
    // si comincia a mostrare solo quando è tutto costruito e il browser è libero: sul fondo pieno l'attesa non si vede, uno scatto sì
    corpo.querySelectorAll(".foglio img").forEach(i => { i.loading = "eager"; if (i.getBoundingClientRect().top < innerHeight) carichi.push(i.decode().catch(() => {})); });
    const mostra = () => { if (corpo.classList.replace("attende", "arriva")) setTimeout(() => corpo.classList.replace("arriva", "senza-posa"), 1800); };
    let calmi = 0, prima = 0;
    const quieto = t => { calmi = prima && t - prima < 34 ? calmi + 1 : 0; prima = t; calmi >= 3 ? mostra() : requestAnimationFrame(quieto); };
    Promise.race([Promise.all(carichi), new Promise(r => setTimeout(r, 900))]).then(() => requestAnimationFrame(quieto)); setTimeout(mostra, 1500);
  }
  function chiudi(ms) { // copre tutto col colore di fondo della scrivania, poi ci si passa
    if (uscita || chiudi.via) return; chiudi.via = true;
    const l = st.querySelector(".luce"); l.style.transition = `opacity ${ms}ms linear`; l.offsetWidth; l.style.opacity = 1;
    const c = document.querySelector("meta[name=theme-color]"); if (c) c.content = "#e6e5e2";
    setTimeout(vai, ms + 30);
  }
  async function parti() {
    if (partita) return; partita = true; segna(); st.classList.add("parte");
    const preparo = prepara();
    if (!film) { await Promise.race([preparo, new Promise(r => setTimeout(r, 1200))]); return VD.fermo ? vai() : avvicina(); }
    // quasi pronto: si aspetta un attimo che non si nota; altrimenti si parte subito con l'immagine
    if (!intero && manca < 350) for (let i = 0; i < 25 && !intero; i++) await new Promise(r => setTimeout(r, 20));
    if (!intero) return avvicina();
    const limite = setTimeout(avvicina, 600);
    film.addEventListener("ended", () => chiudi(120), { once: true });
    try {
      await film.play(); clearTimeout(limite); if (avvicina.via) return;
      const mostra = () => { film.style.opacity = 1; };
      film.requestVideoFrameCallback ? film.requestVideoFrameCallback(mostra) : mostra();
      setTimeout(() => chiudi(350), 6000);
    } catch { clearTimeout(limite); avvicina(); }
  }

  const ascolta = (n, f, passivo = true) => addEventListener(n, f, { passive: passivo, signal: gesti.signal });
  ascolta("wheel", ev => { if (Math.abs(ev.deltaY) > 2) parti(); });
  let y0 = null;
  ascolta("touchstart", ev => { y0 = ev.touches.length === 1 ? ev.touches[0].clientY : null; });
  ascolta("touchmove", ev => { if (y0 !== null && Math.abs(y0 - ev.touches[0].clientY) > 8) parti(); });
  ascolta("click", ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); parti(); }, false);
  ascolta("keydown", ev => { if (["ArrowDown", "PageDown", "End", " "].includes(ev.key) && !ev.target.closest("a")) { ev.preventDefault(); parti(); } }, false);
})();

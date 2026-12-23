// Ingresso: i primi pixel di scroll avvicinano la stanza seguendo il gesto, avanti e indietro; poi il filmato continua da solo fino allo schermo e si apre la scrivania.
(() => {
  "use strict";
  const st = document.querySelector(".stanza"), im = document.getElementById("veduta"), dopo = st.dataset.dopo, tratto = JSON.parse(st.dataset.tratto);
  const forzata = new URLSearchParams(location.search).has("stanza");
  const segna = () => { try { localStorage.setItem("vd-visto", "1"); } catch {} };
  let visto = false;
  try { visto = localStorage.getItem("vd-visto") === "1"; } catch {}
  if (visto && !forzata) { location.replace(dopo); return; }

  let uscita = false;
  const vai = () => { if (uscita) return; uscita = true; segna(); try { sessionStorage.setItem("vd-arrivo", "1"); } catch {} location.href = dopo; };
  // tornando indietro col browser la pagina può essere ripresa a fine corsa
  addEventListener("pageshow", ev => { if (ev.persisted) location.reload(); });

  // con «meno movimento» o risparmio dati niente filmato: il gesto porta subito alla scrivania
  if (VD.fermo || (navigator.connection && navigator.connection.saveData)) {
    addEventListener("wheel", ev => { if (ev.deltaY > 4) vai(); }, { passive: true });
    let y0 = null;
    addEventListener("touchstart", ev => { y0 = ev.touches[0].clientY; }, { passive: true });
    addEventListener("touchmove", ev => { if (y0 !== null && y0 - ev.touches[0].clientY > 40) vai(); }, { passive: true });
    addEventListener("keydown", ev => { if (["ArrowDown", "PageDown", "End", " "].includes(ev.key)) { ev.preventDefault(); vai(); } });
    st.querySelector(".scorri").addEventListener("click", segna);
    return;
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  document.body.classList.add("scorre"); scrollTo(0, 0);
  const SOGLIA = 100; // pixel di scroll dopo i quali si va avanti da soli
  const quadro = im.closest("picture"), testo = st.querySelector(".stanza-testo"), invito = st.querySelector(".scorri"), lingue = st.querySelector(".lingue");
  const ritto = matchMedia("(orientation:portrait)");

  // il filmato si scarica in anticipo, della misura giusta per lo schermo
  const film = document.createElement("video");
  film.muted = true; film.playsInline = true; film.preload = "auto"; film.id = "corsa"; film.setAttribute("aria-hidden", "true");
  let partita = false;
  const prendi = () => {
    if (partita) return;
    const largo = Math.max(innerWidth, innerHeight * 16 / 9) * devicePixelRatio;
    film.src = `/assets/stanza/${ritto.matches ? "verticale-1080" : largo > 1900 ? "orizzontale-2560" : "orizzontale-1600"}.mp4?v=${st.dataset.v}`;
  };
  const pronto = () => { prendi(); quadro.after(film); };
  im.complete ? pronto() : im.addEventListener("load", pronto, { once: true });
  ritto.addEventListener("change", () => { prendi(); posa(); }); addEventListener("resize", () => posa());

  let ora = 0, meta = 0, vivo = false, prima = 0;
  function posa() { // l'immagine ferma si ingrandisce fino a combaciare col primo fotogramma del filmato
    const [s1, u0, v0, u1, v1] = tratto[ritto.matches ? "v" : "o"], r = ritto.matches ? 9 / 16 : 16 / 9;
    const W = st.clientWidth, H = st.clientHeight, w = Math.max(W, H * r), h = w / r, x = u => (W - w) / 2 + u * w, y = v => (H - h) / 2 + v * h;
    const s = 1 + (s1 - 1) * ora;
    quadro.style.transform = ora ? `translate(${x(u0 + (u1 - u0) * ora) - s * x(u0)}px,${y(v0 + (v1 - v0) * ora) - s * y(v0)}px) scale(${s})` : "";
    const via = Math.min(1, ora / .85);
    [testo, invito, lingue].forEach(e => { e.style.opacity = 1 - via; e.style.visibility = via === 1 ? "hidden" : ""; });
    testo.style.transform = `translateY(${-via * 1.5}rem)`;
  }
  function passo(t) {
    const dt = Math.min(50, t - prima || 16); prima = t;
    ora += (meta - ora) * (1 - Math.exp(-dt / (partita ? 60 : 90)));
    if (Math.abs(meta - ora) < .004) ora = meta;
    posa();
    if (partita && ora > .97) { ora = 1; posa(); vivo = false; return corri(); }
    if (ora !== meta) requestAnimationFrame(passo); else vivo = false;
  }
  const muovi = () => { if (!vivo && !uscita) { vivo = true; prima = 0; requestAnimationFrame(passo); } };

  let preparata = false;
  async function prepara() { // mentre ci si avvicina si scarica la scrivania, così l'arrivo è immediato
    if (preparata) return; preparata = true;
    try {
      const d = new DOMParser().parseFromString(await (await fetch(dopo)).text(), "text/html");
      d.querySelectorAll(".foglio img").forEach(i => { const n = new Image(); n.sizes = i.sizes; n.srcset = i.srcset; });
    } catch {}
  }
  function parti() { if (partita) return; partita = true; meta = 1; segna(); prepara(); muovi(); }
  function sfuma() { // se il filmato non può partire (rete lenta, risparmio energetico) si entra con una dissolvenza
    if (uscita) return;
    st.querySelector(".luce").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", fill: "forwards" });
    setTimeout(vai, 300);
  }
  async function corri() {
    const limite = setTimeout(sfuma, 2500);
    film.addEventListener("ended", vai, { once: true });
    try {
      await film.play(); clearTimeout(limite);
      const mostra = () => { film.style.opacity = 1; };
      film.requestVideoFrameCallback ? film.requestVideoFrameCallback(mostra) : mostra();
      setTimeout(vai, 6000);
    } catch { clearTimeout(limite); sfuma(); }
  }
  addEventListener("scroll", () => {
    if (partita) return;
    meta = Math.min(1, Math.max(0, scrollY / SOGLIA));
    if (scrollY > 20) prepara();
    if (meta === 1) return parti();
    muovi();
  }, { passive: true });
  invito.addEventListener("click", ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); parti(); });
})();

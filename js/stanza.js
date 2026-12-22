// Ingresso: dalla stanza allo schermo del computer. Prima un'immagine ferma, poi il video, che parte al primo gesto.
(() => {
  "use strict";
  const st = document.querySelector(".stanza"), im = document.getElementById("veduta"), dopo = st.dataset.dopo;
  const forzata = new URLSearchParams(location.search).has("stanza");
  const segna = () => { try { localStorage.setItem("vd-visto", "1"); } catch {} };
  let visto = false;
  try { visto = localStorage.getItem("vd-visto") === "1"; } catch {}
  if (visto && !forzata) { location.replace(dopo); return; }
  VD.lottieIn(st);

  // il video si scarica in anticipo, ma non con «meno movimento» o risparmio dati
  const risparmio = navigator.connection && navigator.connection.saveData;
  let video = null;
  if (!VD.fermo && !risparmio) {
    video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.preload = "auto"; video.id = "corsa"; video.setAttribute("aria-hidden", "true");
    const prendi = () => { video.src = `/assets/stanza/${matchMedia("(orientation:portrait)").matches ? "verticale" : "orizzontale"}.mp4?v=${st.dataset.v}`; };
    const pronto = () => { prendi(); im.after(video); };
    im.complete ? pronto() : im.addEventListener("load", pronto, { once: true });
    matchMedia("(orientation:portrait)").addEventListener("change", () => { if (!partita) prendi(); });
  }
  // mentre il video corre si prepara la scrivania, così l'arrivo è immediato
  let pronta = null;
  async function prepara() {
    try {
      const d = pronta = new DOMParser().parseFromString(await (await fetch(dopo)).text(), "text/html");
      d.querySelectorAll(".foglio img").forEach(i => { const n = new Image(); n.sizes = i.sizes; n.srcset = i.srcset; });
    } catch {}
  }
  let partita = false, uscita = false;
  // a schermo intero un cambio di pagina farebbe tornare le barre: si sostituisce il contenuto senza ricaricare
  function sostituisci() {
    history.replaceState({}, "", dopo); document.title = pronta.title;
    const copioni = [...pronta.body.querySelectorAll("script")]; copioni.forEach(s => s.remove());
    const corpo = document.adoptNode(pronta.body); corpo.classList.add("senza-posa"); document.body.replaceWith(corpo); scrollTo(0, 0);
    const colore = document.querySelector("meta[name=theme-color]"); if (colore) colore.content = "#e6e5e2";
    copioni.filter(s => s.getAttribute("src")).forEach(s => { const n = document.createElement("script"); n.src = s.getAttribute("src"); n.async = false; document.body.append(n); });
  }
  const vai = () => { if (uscita) return; uscita = true; if (document.fullscreenElement && pronta) return sostituisci(); try { sessionStorage.setItem("vd-arrivo", "1"); } catch {} location.href = dopo; };
  function sfuma() {
    if (uscita) return;
    st.querySelector(".luce").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "forwards" });
    setTimeout(vai, 260);
  }
  async function entra() {
    if (partita) return; partita = true; segna();
    if (matchMedia("(max-width:600px) and (pointer:coarse)").matches) VD.schermoIntero();
    if (!video) return vai();
    st.classList.add("parte"); prepara();
    // rete lenta: si aspetta poco, poi si entra comunque
    const limite = setTimeout(sfuma, 2500);
    try {
      await video.play(); clearTimeout(limite);
      if (uscita) return;
      video.style.opacity = 1;
      video.addEventListener("ended", vai, { once: true });
      setTimeout(vai, 6500);
    } catch { clearTimeout(limite); sfuma(); }
  }
  st.addEventListener("click", ev => {
    const a = ev.target.closest("a");
    if (ev.metaKey || ev.ctrlKey) return;
    if (a && a.classList.contains("salta")) { segna(); return; }
    if (a && !a.classList.contains("entra")) return;
    ev.preventDefault(); entra();
  });
  addEventListener("wheel", ev => { if (ev.deltaY > 4) entra(); }, { passive: true });
  let y0 = null;
  addEventListener("touchstart", ev => { y0 = ev.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", ev => { if (y0 !== null && y0 - ev.touches[0].clientY > 40) entra(); }, { passive: true });
  addEventListener("keydown", ev => { if (["ArrowDown", "PageDown", " "].includes(ev.key) && !ev.target.closest("a")) { ev.preventDefault(); entra(); } });
  // tornando indietro col browser la pagina può essere ripresa a fine corsa
  addEventListener("pageshow", ev => { if (ev.persisted) location.reload(); });
})();

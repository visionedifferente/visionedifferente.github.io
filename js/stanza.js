// Ingresso: scorrendo la pagina ci si avvicina allo schermo del computer. Il movimento segue lo scroll, avanti e indietro; in fondo si apre la scrivania.
(() => {
  "use strict";
  const st = document.querySelector(".stanza"), im = document.getElementById("veduta"), dopo = st.dataset.dopo, N = +st.dataset.n;
  const forzata = new URLSearchParams(location.search).has("stanza");
  const segna = () => { try { localStorage.setItem("vd-visto", "1"); } catch {} };
  let visto = false;
  try { visto = localStorage.getItem("vd-visto") === "1"; } catch {}
  if (visto && !forzata) { location.replace(dopo); return; }

  let uscita = false;
  const vai = () => { if (uscita) return; uscita = true; segna(); try { sessionStorage.setItem("vd-arrivo", "1"); } catch {} location.href = dopo; };
  // tornando indietro col browser la pagina può essere ripresa a fine corsa
  addEventListener("pageshow", ev => { if (ev.persisted) location.reload(); });

  // con «meno movimento» o risparmio dati niente sequenza: il gesto porta subito alla scrivania
  if (VD.fermo || !N || (navigator.connection && navigator.connection.saveData)) {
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
  const tela = document.createElement("canvas"), c = tela.getContext("2d"), testo = st.querySelector(".stanza-testo"), invito = st.querySelector(".scorri"), lingue = st.querySelector(".lingue");
  tela.id = "corsa"; tela.setAttribute("aria-hidden", "true"); im.closest("picture").after(tela);

  // i fotogrammi arrivano prima radi e poi fitti: anche con una rete lenta lo scroll ha subito qualcosa da mostrare
  const ritto = matchMedia("(orientation:portrait)");
  let foto = [], giro = 0, disegnato = null;
  function prendi() {
    const mio = ++giro, cartella = `/assets/stanza/${ritto.matches ? "v" : "o"}/`, pronte = foto = new Array(N); disegnato = null; tela.style.opacity = 0;
    const coda = [], messi = new Set();
    [16, 8, 4, 2, 1].forEach(p => { for (let i = 0; i < N; i += p) if (!messi.has(i)) { messi.add(i); coda.push(i); } });
    if (coda.includes(N - 1)) { coda.splice(coda.indexOf(N - 1), 1); coda.splice(1, 0, N - 1); }
    const avanti = () => {
      if (mio !== giro || !coda.length) return;
      const i = coda.shift(), n = new Image();
      n.onload = () => { n.decode().catch(() => {}).then(() => { if (mio === giro) { pronte[i] = n; disegna(); } avanti(); }); };
      n.onerror = avanti; n.src = `${cartella}${String(i).padStart(2, "0")}.webp?v=${st.dataset.v}`;
    };
    for (let k = 0; k < 6; k++) avanti();
  }
  im.complete ? prendi() : im.addEventListener("load", prendi, { once: true });
  ritto.addEventListener("change", prendi);

  let ora = 0, meta = 0, vivo = false, prima = 0;
  function disegna() {
    const i = Math.round(ora * (N - 1));
    let n = null;
    for (let d = 0; d < N && !n; d++) n = foto[i - d] || foto[i + d];
    if (!n || n === disegnato) return;
    if (tela.width !== n.naturalWidth) { tela.width = n.naturalWidth; tela.height = n.naturalHeight; }
    c.drawImage(n, 0, 0); disegnato = n; tela.style.opacity = 1;
  }
  const quanto = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  function passo(t) {
    const dt = Math.min(50, t - prima || 16); prima = t;
    ora += (meta - ora) * (1 - Math.exp(-dt / 90));
    if (Math.abs(meta - ora) < .0008) ora = meta;
    disegna();
    const via = Math.min(1, ora / .16);
    [testo, invito, lingue].forEach(x => { x.style.opacity = 1 - via; x.style.visibility = via === 1 ? "hidden" : ""; });
    testo.style.transform = `translateY(${-via * 2}rem)`;
    if (ora > .985) return vai();
    if (ora !== meta) requestAnimationFrame(passo); else vivo = false;
  }
  let preparata = false;
  async function prepara() { // mentre ci si avvicina si scarica la scrivania, così l'arrivo è immediato
    preparata = true;
    try {
      const d = new DOMParser().parseFromString(await (await fetch(dopo)).text(), "text/html");
      d.querySelectorAll(".foglio img").forEach(i => { const n = new Image(); n.sizes = i.sizes; n.srcset = i.srcset; });
    } catch {}
  }
  addEventListener("scroll", () => {
    meta = Math.min(1, Math.max(0, scrollY / quanto())); if (meta > .99) meta = 1;
    if (meta > .08 && !preparata) prepara();
    if (!vivo && !uscita) { vivo = true; prima = 0; requestAnimationFrame(passo); }
  }, { passive: true });

  // chi preme «scorri» (o Invio) è accompagnato fino in fondo; un gesto lo interrompe
  let guida = 0;
  const ferma = () => { cancelAnimationFrame(guida); };
  invito.addEventListener("click", ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault(); ferma();
    const da = scrollY, t0 = performance.now();
    const muovi = t => { const k = Math.min(1, (t - t0) / 3200), y = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; scrollTo(0, da + (quanto() - da) * y); if (k < 1) guida = requestAnimationFrame(muovi); };
    guida = requestAnimationFrame(muovi);
  });
  ["wheel", "touchstart", "keydown"].forEach(n => addEventListener(n, ferma, { passive: true }));
})();

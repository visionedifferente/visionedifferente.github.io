// Filtra e ordina: una scelta sola per la scrivania e per l'elenco dei progetti. Più la vista a icone o a elenco e le informazioni.
window.RACCOLTA = (() => {
  "use strict";
  const stato = { filtro: "", ordine: "evidenza" };
  try { Object.assign(stato, JSON.parse(sessionStorage.getItem("vd-raccolta") || "{}")); } catch {}
  const grande = matchMedia("(min-width:1024px)");
  const passa = x => !stato.filtro || (stato.filtro === "premiati" ? x.dataset.premiato === "1" : x.dataset.categoria === stato.filtro);
  const posto = (a, b) => a.dataset.posto - b.dataset.posto;
  const ordini = {
    evidenza: posto,
    recenti: (a, b) => b.dataset.anno - a.dataset.anno || posto(a, b),
    vecchi: (a, b) => a.dataset.anno - b.dataset.anno || posto(a, b),
    nome: (a, b) => a.dataset.titolo.localeCompare(b.dataset.titolo, "it", { sensitivity: "base" }),
    premiati: (a, b) => b.dataset.premiato - a.dataset.premiato || posto(a, b)
  };
  function etichette(radice) {
    radice.querySelectorAll(".scelta").forEach(s => {
      const b = s.querySelector("[data-scelto]"), k = b.dataset.scelto;
      s.querySelectorAll(`[data-${k}]`).forEach(x => {
        const si = x.dataset[k] === stato[k]; x.setAttribute("aria-pressed", si);
        if (si) b.textContent = stato[k] && stato[k] !== "evidenza" ? x.querySelector("span").textContent.trim() : "";
      });
    });
  }
  function applica(radice, moto) {
    etichette(radice);
    radice.querySelectorAll("[data-raccolta]").forEach(r => {
      const pezzi = [...r.children], prima = new Map();
      if (moto) pezzi.forEach(x => { if (!x.hidden) prima.set(x, x.getBoundingClientRect()); });
      pezzi.sort(ordini[stato.ordine] || posto);
      // quelli nascosti in coda: la posizione nel mosaico dipende dal posto fra i visibili (css/mosaico.css)
      pezzi.sort((a, b) => !passa(a) - !passa(b));
      const uguale = pezzi.every((x, i) => x === r.children[i]);
      if (!uguale) { if (r.classList.contains("fogli")) document.body.classList.add("senza-posa"); r.append(...pezzi); }
      let n = 0;
      pezzi.forEach(x => {
        x.hidden = !passa(x);
        if (x.hidden || !x.classList.contains("foglio")) { n += !x.hidden; return; }
        x.style.left = x.style.top = ""; n++;
      });
      if (r.classList.contains("fogli")) { r.dataset.n = n; r.dataset.ordine = stato.ordine; }
      const c = r.parentElement.querySelector(".conto");
      if (c) c.textContent = `${n} ${n === 1 ? c.dataset.uno : c.dataset.molti}`;
      if (moto && !VD.fermo) pezzi.forEach(x => {
        if (x.hidden) return;
        const da = prima.get(x), a = x.getBoundingClientRect();
        x.animate(da ? [{ transform: `translate(${da.left - a.left}px,${da.top - a.top}px)` }, { transform: "none" }] : [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: VD.CURVA });
      });
      if (r.classList.contains("fogli")) mostra(pezzi.find(x => !x.hidden));
    });
  }

  // il riquadro con le informazioni segue il foglio indicato
  const riquadro = document.querySelector(".dettagli"); let visto = null;
  function mostra(g) {
    if (!g || g === visto || !riquadro) return; visto = g;
    const d = g.dataset;
    riquadro.querySelector(".dettagli-genere").textContent = d.genere;
    riquadro.querySelector("h2 span").textContent = d.titolo;
    riquadro.querySelector("h2 .asterisco").style.display = d.premio ? "" : "none";
    riquadro.querySelector(".dettagli-frase").textContent = d.frase;
    riquadro.querySelectorAll("[data-riga]").forEach(r => { r.hidden = !d[r.dataset.riga]; r.lastElementChild.textContent = d[r.dataset.riga] || ""; });
    riquadro.querySelector(".dettagli-apri").href = g.getAttribute("href");
    if (!VD.fermo && grande.matches) [...riquadro.children].forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }));
  }
  let attesa;
  document.querySelectorAll(".foglio").forEach(g => {
    // un attimo di attesa: andando verso il riquadro si passa sopra altri fogli
    g.addEventListener("pointerenter", ev => { if (ev.pointerType === "mouse" && !ev.buttons) { clearTimeout(attesa); attesa = setTimeout(mostra, 110, g); } });
    g.addEventListener("pointerleave", () => clearTimeout(attesa));
    g.addEventListener("focus", () => mostra(g));
  });

  // elenco, da computer e tablet: una riga alla volta si amplia. Col mouse al passaggio, da tastiera quando è scelta, col dito al primo tocco (il secondo apre il progetto)
  const comoda = matchMedia("(min-width:601px)");
  let riga = null, dito = false;
  const rigaDi = x => comoda.matches && x && x.closest ? x.closest("[data-vista=elenco] .cartelle a") : null;
  function amplia(r) {
    if (r === riga) return;
    if (riga) riga.classList.remove("aperta");
    riga = r; if (!r) return;
    r.classList.add("aperta");
    const im = r.querySelector("img"); if (im.sizes !== "76rem") im.sizes = "76rem"; // la fotografia riempie tutta la riga: si prende grande
  }
  document.addEventListener("pointerover", ev => { if (ev.pointerType === "mouse") amplia(rigaDi(ev.target)); });
  document.addEventListener("pointerout", ev => { if (ev.pointerType === "mouse" && !ev.relatedTarget) amplia(null); });
  document.addEventListener("focusin", ev => { if (ev.target.matches(":focus-visible")) amplia(rigaDi(ev.target)); });
  document.addEventListener("pointerdown", ev => { dito = ev.pointerType !== "mouse"; }, true);
  document.addEventListener("click", ev => {
    if (!dito || !ev.detail) return;
    const r = rigaDi(ev.target);
    if (r && r !== riga) ev.preventDefault();
    amplia(r);
  }, true);

  document.addEventListener("click", ev => {
    document.querySelectorAll(".scelta[open]").forEach(s => { if (!s.contains(ev.target)) s.open = false; });
    const b = ev.target.closest("button"); if (!b) return;
    const s = b.closest(".scelta");
    if (s) {
      if ("filtro" in b.dataset) stato.filtro = b.dataset.filtro; else stato.ordine = b.dataset.ordine;
      try { sessionStorage.setItem("vd-raccolta", JSON.stringify(stato)); } catch {}
      s.open = false; s.querySelector("summary").focus({ preventScroll: true });
      applica(document, true);
    } else if (b.parentElement.classList.contains("viste")) {
      const indice = b.closest(".indice"), lista = indice.querySelector(".cartelle");
      indice.dataset.vista = b.dataset.vista;
      b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
      if (!VD.fermo) lista.animate([{ opacity: 0, transform: "translateY(.5rem)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: VD.CURVA });
    } else if (b.classList.contains("mostra-info")) {
      b.setAttribute("aria-pressed", b.closest(".piano").classList.toggle("con-info"));
    }
  });
  applica(document);
  return { applica, chiudi: () => { const s = document.querySelector(".scelta[open]"); if (s) { s.open = false; s.querySelector("summary").focus(); } return !!s; } };
})();

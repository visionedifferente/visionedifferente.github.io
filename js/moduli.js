// «Dimmi la tua» e le prenotazioni: mandano i dati alla funzione su Cloudflare, che li scrive in Notion. «Grazie» compare solo se il salvataggio è riuscito.
(() => {
  "use strict";
  const tutti = [...document.querySelectorAll(".modulo")]; if (!tutti.length || !tutti[0].showModal) return;
  let sito = "visionedifferente", pagina = "", carte = "";

  function mostra(d) {
    document.querySelectorAll(".barra details[open]").forEach(x => { x.open = false; });
    const f = d.querySelector("form"), fatto = d.querySelector(".modulo-fatto");
    if (!fatto.hidden) { fatto.hidden = true; f.hidden = false; f.reset(); domanda(f); conta(f, 0); }
    errore(d, "");
    const c = d.querySelector(".modulo-carte"); if (c) { c.hidden = !carte; c.querySelector("b").textContent = carte; }
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function errore(d, quale) {
    const p = d.querySelector(".modulo-errore"), testi = JSON.parse(d.dataset.errori);
    d.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid"));
    p.textContent = quale ? testi[quale] || testi.altro : ""; if (!quale) return;
    if (!testi[quale] || quale === "altro") { const a = document.createElement("a"); a.href = "mailto:" + d.dataset.email; a.dataset.diretto = ""; a.textContent = d.dataset.email; p.append(" ", a, "."); }
    const campo = d.querySelector({ email: "[name=email]", consenso: "[name=consenso]", vuoto: "textarea" }[quale] || "[type=submit]");
    if (quale === "email" || quale === "consenso") campo.setAttribute("aria-invalid", "true");
    campo.focus({ preventScroll: true }); p.scrollIntoView({ block: "nearest" });
  }
  function domanda(f) { // la domanda scritta segue la scelta
    const s = f.querySelector(".campo [data-domanda]"); if (!s) return;
    const c = f.querySelector("[name=tipo]:checked"); s.textContent = (c || s).dataset.domanda;
  }
  function conta(f, passo) {
    const o = f.querySelector("output"); if (!o) return;
    const n = passo ? Math.min(10, Math.max(1, +o.textContent + passo)) : 1; o.textContent = n;
    f.querySelector("[data-passo='-1']").disabled = n === 1; f.querySelector("[data-passo='1']").disabled = n === 10;
  }
  const dispositivo = () => { const lato = Math.min(screen.width, screen.height); return matchMedia("(pointer:coarse)").matches ? (lato < 600 ? "Telefono" : "Tablet") : "Computer"; };

  async function invia(d, f) {
    const v = new FormData(f), voto = n => v.get(n) ? +v.get(n) : null, email = (v.get("email") || "").trim();
    if (d.id === "dimmi" ? !(v.get("messaggio").trim() || voto("trovare") || voto("velocita") || voto("aspetto")) : false) return errore(d, "vuoto");
    if (d.id === "dimmi" ? email && !f.email.validity.valid : !email || !f.email.validity.valid) return errore(d, "email");
    if (d.id !== "dimmi" && !v.get("consenso")) return errore(d, "consenso");
    const dati = d.id === "dimmi"
      ? { modulo: "segnala", tipo: v.get("tipo") || "", trovare: voto("trovare"), velocita: voto("velocita"), aspetto: voto("aspetto"), messaggio: v.get("messaggio"), sito, pagina: pagina || location.pathname, dispositivo: dispositivo(), schermo: `${innerWidth} × ${innerHeight}` }
      : { modulo: "prenota", progetto: v.get("progetto"), nome: v.get("nome"), pezzi: +f.querySelector("output").textContent, composizione: carte, consenso: true };
    Object.assign(dati, { email, lingua: d.dataset.lingua, ripeti: v.get("ripeti") });
    const b = f.querySelector("[type=submit]"), scritta = b.textContent; errore(d, ""); b.disabled = true; b.textContent = d.dataset.invio;
    let esito = "altro";
    try {
      const via = location.hostname === "127.0.0.1" ? "http://127.0.0.1:8787/" : d.dataset.via;
      if (via) {
        const r = await fetch(via, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dati), signal: AbortSignal.timeout(20000) }), x = await r.json();
        esito = r.ok && x.fatto === true ? "" : ["email", "consenso", "vuoto", "troppi"].includes(x.errore) ? x.errore : "altro";
      }
    } catch {}
    b.disabled = false; b.textContent = scritta;
    if (esito) return errore(d, esito);
    f.hidden = true; const fatto = d.querySelector(".modulo-fatto"); fatto.hidden = false; fatto.focus();
  }

  // prima di «Scrivimi», che altrimenti prenderebbe il collegamento
  document.addEventListener("click", ev => {
    if (ev.target.closest("[data-diretto]")) return ev.stopImmediatePropagation(); // l'indirizzo nell'errore apre la posta
    const a = ev.target.closest("[data-modulo]"); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); mostra(document.getElementById(a.dataset.modulo));
  }, true);
  tutti.forEach(d => {
    const f = d.querySelector("form"); conta(f, 0);
    d.addEventListener("click", ev => {
      if (ev.target === d || ev.target.closest(".contatto-chiudi")) return d.close();
      if (ev.target.closest("a[href^='/']")) d.close(); // la pagina privacy si apre sotto
      const p = ev.target.closest("[data-passo]"); if (p) conta(f, +p.dataset.passo);
    });
    // un voto dato per sbaglio si toglie toccandolo di nuovo
    f.querySelectorAll(".voto input").forEach(i => {
      let era = false;
      i.parentElement.addEventListener("pointerdown", () => { era = i.checked; });
      i.addEventListener("click", () => { if (era) i.checked = false; era = false; });
    });
    f.addEventListener("change", ev => { if (ev.target.name === "tipo") domanda(f); });
    f.addEventListener("submit", ev => { ev.preventDefault(); if (!f.querySelector("[type=submit]").disabled) invia(d, f); });
  });

  // da atlantico si arriva con ?modulo=dimmi&sito=atlantico&da=/componi/ oppure ?modulo=prenota-atlantico&carte=BBBBYYYL
  const q = new URLSearchParams(location.search), d = tutti.find(x => x.id === q.get("modulo"));
  if (d) {
    if (q.get("sito") === "atlantico") { sito = "atlantico"; pagina = (q.get("da") || "/").slice(0, 200); }
    if (/^[BYL]{8}$/.test(q.get("carte") || "")) carte = q.get("carte");
    history.replaceState(history.state, "", location.pathname); mostra(d);
    d.addEventListener("close", () => { sito = "visionedifferente"; pagina = ""; }, { once: true });
  }
})();

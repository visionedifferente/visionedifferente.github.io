// La scrivania: ogni indirizzo del sito è una pagina vera; qui i link la aprono come finestra senza ricaricare.
(() => {
  "use strict";
  const casa = document.getElementById("finestre"), base = document.documentElement.lang === "en" ? "/en" : "";
  const VUOTA = base + "/scrivania/", grande = matchMedia("(min-width:1024px)"), largo = matchMedia("(min-width:601px)");
  const inArrivo = new Map(); let z = 10, passo = 0;
  const tutte = () => [...casa.querySelectorAll(".finestra:not(.via)")];
  const cima = () => tutte().sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
  const trova = p => tutte().find(f => f.dataset.percorso === p);

  // sul telefono scorre la pagina intera: ogni finestra (e la scrivania) ricorda dov'era
  const punti = new Map(); let corrente;
  function segna() {
    const f = cima(), qui = f || casa, y = scrollY;
    tutte().forEach(x => { x.classList.toggle("attiva", x === f); x.classList.toggle("dietro", x !== f); });
    if (corrente && corrente !== qui) { punti.set(corrente, y); if (!largo.matches) scrollTo(0, punti.get(qui) || 0); }
    corrente = qui;
    const p = f ? f.dataset.percorso : VUOTA;
    document.title = (f || casa).dataset.pagina;
    document.querySelectorAll(".menu a").forEach(a => {
      const sez = f && f.classList.contains("scheda") ? base + "/progetti/" : p;
      a.getAttribute("href") === sez ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    const nudo = base ? p.slice(base.length) : p;
    document.querySelectorAll(".barra [data-lingua]").forEach(a => { a.href = (a.dataset.lingua === "en" ? "/en" : "") + nudo; });
  }
  function davanti(f, indirizzo = true) {
    if (cima() !== f) f.style.zIndex = ++z;
    if (indirizzo && location.pathname !== f.dataset.percorso) history.pushState({}, "", f.dataset.percorso);
    segna();
  }
  function sposta(f, x, y) {
    const W = casa.clientWidth, H = casa.clientHeight;
    f.style.left = Math.min(W - 120, Math.max(120 - f.offsetWidth, x)) + "px";
    f.style.top = Math.min(H - 60, Math.max(0, y)) + "px";
  }
  function trascina(el, inizio, muovi, fine) {
    el.addEventListener("pointerdown", ev => {
      if (ev.button || ev.target.closest(".tasto") || inizio(ev) === false) return;
      const x0 = ev.clientX, y0 = ev.clientY;
      const m = e => { if (e.pointerId === ev.pointerId) muovi(e.clientX - x0, e.clientY - y0, e); };
      const s = e => {
        if (e.pointerId !== ev.pointerId) return;
        removeEventListener("pointermove", m); removeEventListener("pointerup", s); removeEventListener("pointercancel", s); fine && fine();
      };
      addEventListener("pointermove", m); addEventListener("pointerup", s); addEventListener("pointercancel", s);
    });
  }
  function prepara(f) {
    f.style.zIndex = ++z;
    f.addEventListener("pointerdown", ev => { if (cima() !== f && !ev.target.closest("a")) davanti(f); });
    let x, y, w, h;
    const libera = () => grande.matches && !f.classList.contains("intera");
    trascina(f.querySelector(".finestra-testa"), ev => { if (!libera()) return false; ev.preventDefault(); x = f.offsetLeft; y = f.offsetTop; }, (dx, dy) => sposta(f, x + dx, y + dy));
    trascina(f.querySelector(".maniglia"), ev => { if (!libera()) return false; ev.preventDefault(); w = f.offsetWidth; h = f.offsetHeight; }, (dx, dy) => {
      f.style.width = Math.min(casa.clientWidth - f.offsetLeft, Math.max(480, w + dx)) + "px"; f.style.height = Math.min(casa.clientHeight - f.offsetTop, Math.max(300, h + dy)) + "px";
    });
    const allarga = () => { if (largo.matches) f.classList.toggle("intera"); };
    f.querySelector(".allarga").addEventListener("click", allarga);
    f.querySelector(".finestra-testa").addEventListener("dblclick", ev => { if (!ev.target.closest(".tasto")) allarga(); });
    VD.giro(f); RACCOLTA.applica(f);
  }
  function chiudi(f, indirizzo = true) {
    if (!f || f.classList.contains("via")) return;
    f.classList.add("via"); f.style.pointerEvents = "none";
    const via = () => f.remove();
    if (VD.fermo || !largo.matches) via(); else f.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(1rem) scale(.97)" }], { duration: 200, easing: "ease-in", fill: "forwards" }).onfinish = via;
    const n = cima();
    if (indirizzo) history.pushState({}, "", n ? n.dataset.percorso : VUOTA);
    segna(); if (n) n.focus({ preventScroll: true });
  }
  function entra(f, da) {
    if (VD.fermo) return;
    const r = f.getBoundingClientRect();
    if (da && da.width && largo.matches) {
      f.animate([{ transform: `translate(${da.left - r.left}px,${da.top - r.top}px) scale(${da.width / r.width},${da.height / r.height})`, transformOrigin: "0 0", opacity: .2 }, { opacity: 1, offset: .45 }, { transform: "none", transformOrigin: "0 0", opacity: 1 }], { duration: 460, easing: VD.CURVA });
    } else f.animate([{ opacity: 0, transform: "translateY(1.5rem) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: VD.CURVA });
  }
  async function prendi(p) {
    if (inArrivo.has(p)) return inArrivo.get(p);
    const lavoro = (async () => {
      const r = await fetch(p); if (!r.ok) throw new Error(r.status);
      const f = new DOMParser().parseFromString(await r.text(), "text/html").querySelector(".finestra");
      if (!f) throw new Error("senza finestra");
      return document.adoptNode(f);
    })();
    inArrivo.set(p, lavoro);
    try { return await lavoro; } finally { inArrivo.delete(p); }
  }
  async function apri(p, { da, inveceDi, indirizzo = true } = {}) {
    const c = trova(p);
    if (c) { davanti(c, indirizzo); c.focus({ preventScroll: true }); return; }
    if (inArrivo.has(p)) return;
    const attesa = document.createElement("div"); attesa.className = "attesa";
    const timer = setTimeout(() => { document.body.append(attesa); VD.lottie(attesa, "carica", true); }, 350);
    let f;
    try { f = await prendi(p); } catch { location.href = p; return; } finally { clearTimeout(timer); attesa.remove(); }
    if (inveceDi && inveceDi.isConnected) {
      f.style.cssText = inveceDi.style.cssText; f.classList.toggle("intera", inveceDi.classList.contains("intera"));
      inveceDi.replaceWith(f); prepara(f); if (!VD.fermo) f.querySelector(".finestra-corpo").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    } else {
      casa.append(f);
      if (grande.matches && tutte().length > 1) { passo = passo % 3 + 1; const u = parseFloat(getComputedStyle(document.documentElement).fontSize); f.style.left = f.offsetLeft + passo * 2 * u + "px"; f.style.top = f.offsetTop + passo * 1.25 * u + "px"; f.style.height = casa.clientHeight - f.offsetTop - u * 1.25 + "px"; }
      prepara(f); entra(f, da);
    }
    davanti(f, indirizzo); f.focus({ preventScroll: true });
  }

  let saltaClic = false;
  document.addEventListener("click", ev => {
    document.querySelectorAll(".barra details[open]").forEach(d => { const s = ev.target.closest("summary"); if (!s || !d.contains(s)) d.open = false; });
    if (ev.target.closest(".schermo-intero")) return document.fullscreenElement ? document.exitFullscreen() : VD.schermoIntero();
    const a = ev.target.closest("a"); if (!a) return;
    if (saltaClic && a.classList.contains("foglio")) { ev.preventDefault(); return; }
    if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || a.origin !== location.origin || a.closest(".lingue") || "fuori" in a.dataset) return;
    ev.preventDefault();
    if (a.hash && a.pathname === location.pathname) { const m = document.getElementById(a.hash.slice(1)); if (m) m.scrollIntoView({ behavior: VD.fermo ? "auto" : "smooth" }); return; }
    if (a.classList.contains("chiudi")) return chiudi(a.closest(".finestra"));
    if (a.pathname === VUOTA) { tutte().forEach(f => chiudi(f, false)); if (location.pathname !== VUOTA) history.pushState({}, "", VUOTA); return segna(); }
    const im = a.querySelector("img");
    apri(a.pathname, { da: im && im.getBoundingClientRect(), inveceDi: "stessa" in a.dataset ? a.closest(".finestra") : null });
  });
  addEventListener("popstate", () => {
    if (LENTE.aperta()) LENTE.chiudi();
    if (location.pathname === VUOTA) { tutte().forEach(f => chiudi(f, false)); segna(); return; }
    // sul telefono «indietro» chiude davvero la scheda che si lascia
    const m = trova(location.pathname);
    if (m && !largo.matches) tutte().forEach(f => { if (+f.style.zIndex > +m.style.zIndex) { f.classList.add("via"); f.remove(); } });
    apri(location.pathname, { indirizzo: false });
  });
  addEventListener("keydown", ev => { if (ev.key === "Escape") {
    if (document.querySelector("dialog[open]")) return;
    const m = document.querySelector(".barra details[open]"); if (m) { m.open = false; m.querySelector("summary").focus(); return; }
    if (RACCOLTA.chiudi()) return; if (LENTE.aperta()) LENTE.chiudi(); else if (tutte().length) chiudi(cima()); } });
  // cambiando impaginato, le posizioni date a mano non valgono più
  grande.addEventListener("change", () => { tutte().forEach(f => { ["left", "top", "width", "height"].forEach(k => { f.style[k] = ""; }); }); document.querySelectorAll(".foglio").forEach(g => { g.style.left = g.style.top = ""; }); });

  // i fogli sulla scrivania si spostano: seguono il puntatore senza ricalcolare la pagina, la posizione si scrive alla fine
  document.querySelectorAll(".foglio").forEach(g => {
    let x, y, px = 0, py = 0, mosso, W, H, w;
    g.draggable = false;
    trascina(g, ev => { if (!grande.matches) return false; x = g.offsetLeft; y = g.offsetTop; w = g.offsetWidth; W = g.offsetParent.clientWidth; H = g.offsetParent.clientHeight; px = py = 0; mosso = false; saltaClic = false; }, (dx, dy) => {
      if (!mosso && Math.hypot(dx, dy) < 3) return;
      if (!mosso) { mosso = true; saltaClic = true; ricorda(); g.classList.add("presa"); g.style.zIndex = ++passoFoglio; }
      px = Math.max(-w / 2, Math.min(W - w / 2, x + dx)) - x; py = Math.max(0, Math.min(H - 40, y + dy)) - y;
      g.style.translate = `${px}px ${py}px`;
    }, () => { if (mosso) { g.style.left = x + px + "px"; g.style.top = y + py + "px"; g.style.translate = ""; } g.classList.remove("presa"); setTimeout(() => { saltaClic = false; }, 0); });
  });
  let passoFoglio = 1;

  // l'invito a trascinare: solo a chi entra (dalla stanza o da fuori), non a chi gira fra le pagine. Nulla resta scritto sul dispositivo
  let spostato = false;
  function ricorda() { spostato = true; }
  try { localStorage.removeItem("vd-trascinato"); } catch {} // lo lasciavano le versioni di prima
  const entrato = document.documentElement.classList.contains("ingresso") || ((performance.getEntriesByType("navigation")[0] || {}).type === "navigate" && !document.referrer.startsWith(location.origin + "/"));
  function invito() {
    const piano = document.getElementById("piano"), g = document.querySelectorAll(".foglio")[1];
    if (spostato || !entrato) return;
    if (VD.fermo || !grande.matches || tutte().length || inArrivo.size || document.hidden) return;
    const u = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const x = g.offsetLeft + g.offsetWidth * .5, y = g.offsetTop + g.offsetHeight * .45, dx = 4.5 * u, dy = 5.5 * u;
    const m = document.createElement("div"); m.className = "invito"; m.setAttribute("aria-hidden", "true");
    m.innerHTML = "<i></i><b></b>"; m.lastChild.textContent = piano.dataset.trascina; piano.append(m);
    const t = (a, b, s) => `translate(${a}px,${b}px) scale(${s})`, tempi = { duration: 2200, easing: "linear" }, E = "cubic-bezier(.5,0,.2,1)";
    g.style.zIndex = ++passoFoglio;
    const moti = [
      m.animate([
        { transform: t(x + 5 * u, y + 9 * u, 1), opacity: 0, easing: E },
        { transform: t(x, y, 1), opacity: 1, offset: .2 },
        { transform: t(x, y, .8), opacity: 1, offset: .26, easing: E },
        { transform: t(x + dx, y + dy, .8), opacity: 1, offset: .52 },
        { transform: t(x + dx, y + dy, .8), opacity: 1, offset: .6, easing: E },
        { transform: t(x, y, .8), opacity: 1, offset: .84 },
        { transform: t(x, y, 1), opacity: 1, offset: .9 },
        { transform: t(x, y, 1), opacity: 0 }], tempi),
      g.animate([
        { transform: "none" }, { transform: "none", offset: .22 },
        { transform: "scale(1.03)", offset: .26, easing: E },
        { transform: `translate(${dx}px,${dy}px) scale(1.03) rotate(2deg)`, offset: .52 },
        { transform: `translate(${dx}px,${dy}px) scale(1.03) rotate(2deg)`, offset: .6, easing: E },
        { transform: "scale(1.03)", offset: .84 }, { transform: "none", offset: .9 }, { transform: "none" }], tempi)];
    const via = () => { removeEventListener("pointerdown", via, true); removeEventListener("keydown", via, true); moti.forEach(a => a.cancel()); m.remove(); };
    moti[0].onfinish = via; addEventListener("pointerdown", via, true); addEventListener("keydown", via, true);
  }
  setTimeout(invito, 1000);

  if ("scrollRestoration" in history && !largo.matches) history.scrollRestoration = "manual";
  const intero = document.querySelector(".schermo-intero"); if (intero && document.fullscreenEnabled && !largo.matches) intero.hidden = false;
  const ora = document.querySelector(".orologio");
  const tic = () => { ora.textContent = new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); };
  tic(); setInterval(tic, 10000);
  if (tutte().length) document.body.classList.add("senza-posa");
  tutte().forEach(prepara); segna();
})();

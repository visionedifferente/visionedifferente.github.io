// «Scrivimi»: un riquadro con le due scelte e l'indirizzo da copiare. Un mailto da solo, su molti computer, non apre nulla.
(() => {
  "use strict";
  const d = document.querySelector(".contatto"); if (!d || !d.showModal) return;
  const copia = d.querySelector(".contatto-copia"), voce = copia.querySelector("span"), prima = voce.textContent, email = d.querySelector(".contatto-email b");
  let timer;
  document.addEventListener("click", ev => {
    const a = ev.target.closest('a[href^="mailto:"]');
    if (!a || d.contains(a) || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); d.showModal();
  });
  d.addEventListener("click", ev => { if (ev.target === d || ev.target.closest(".contatto-chiudi")) d.close(); });
  d.addEventListener("close", () => { clearTimeout(timer); voce.textContent = prima; });
  copia.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(email.textContent); } catch {
      // senza il permesso di copiare, l'indirizzo resta selezionato
      getSelection().selectAllChildren(email); return;
    }
    voce.textContent = copia.dataset.fatto; clearTimeout(timer); timer = setTimeout(() => { voce.textContent = prima; }, 2500);
  });
})();

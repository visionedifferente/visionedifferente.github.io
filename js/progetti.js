// Indice dei progetti: filtri e due viste (icone, elenco).
document.addEventListener("click", ev => {
  const b = ev.target.closest(".comandi button"); if (!b) return;
  const indice = b.closest(".indice");
  b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
  const lista = indice.querySelector(".cartelle");
  const cambia = () => {
    if (b.dataset.vista) indice.dataset.vista = b.dataset.vista;
    else lista.querySelectorAll("li").forEach(li => { li.hidden = !!b.dataset.filtro && li.dataset.categoria !== b.dataset.filtro; });
  };
  cambia();
  if (!VD.fermo) lista.animate([{ opacity: 0, transform: "translateY(.5rem)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: VD.CURVA });
});

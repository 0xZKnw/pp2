const epoques = Array.from(document.querySelectorAll("#epoques button"));
let niveau = 0; // Numéro du monument sélectionné, indépendant du niveau gagné en partie.

function choisirEpoque(index) {
  // Passe de la dernière époque à la première et inversement.
  epoques[niveau].removeAttribute("aria-current");
  // Pour six étapes, le déplacement à gauche depuis zéro donne (−1 + 6) % 6, donc 5.
  niveau = (index + epoques.length) % epoques.length;
  const epoque = epoques[niveau];
  epoque.setAttribute("aria-current", "step");
  epoque.focus({ preventScroll: true });
}

for (const [index, epoque] of epoques.entries()) {
  epoque.onclick = () => choisirEpoque(index);
}

ouvrirHistoire.onclick = () => {
  // Arrête le décor du menu pendant la consultation de la carte.
  decor.pause();
  accueil.hidden = true;
  histoire.hidden = false;
  choisirEpoque(niveau);
};

retour.onclick = () => {
  // Restaure le décor et la sélection du menu principal.
  histoire.hidden = true;
  accueil.hidden = false;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    decor.play().catch(() => decor.load());
  }
  ouvrirHistoire.focus();
};

function naviguerHistoire(event) {
  // Les flèches suivent le chemin, même quand il se replie sur petit écran.
  if (event.key === "Escape" && !event.repeat) retour.click();
  if (!event.key.startsWith("Arrow")) return;
  event.preventDefault();
  if (event.key === "ArrowDown") retour.focus();
  if (event.key === "ArrowUp") epoques[niveau].focus();
  if (event.key === "ArrowLeft") choisirEpoque(niveau - 1);
  if (event.key === "ArrowRight") choisirEpoque(niveau + 1);
}

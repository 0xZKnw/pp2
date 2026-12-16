function actualiserCasesArmes(scene) {
  // Les trois icônes restent au même endroit même quand une famille est verrouillée.
  const barre = scene.inventaireArmes;
  barre.removeAll(true);
  const options = choixArmes(scene);
  for (let i = 0; i < famillesArmes.length; i++) {
    const famille = famillesArmes[i];
    const arme = scene.emplacements[famille];
    const disponible = options.some(option => option.famille === famille);
    const x = (i - 1) * 36;
    const fond = scene.add.rectangle(x, 0, 33, 28, 0x211d51);
    fond.setStrokeStyle(2, disponible ? 0xffce52 : arme ? 0x9b8cea : 0x565078);
    const image = scene.add.image(x, 0, arme?.id || famille);
    image.setScale(28 / image.width).setAlpha(arme ? 1 : .35);
    const texte = scene.add.text(x, 11, disponible ? "+" : arme ? "" : "×",
      { font: "bold 16px monospace", color: "#ffdb76", stroke: "#181335", strokeThickness: 3 }).setOrigin(.5);
    barre.add([fond, image, texte]);
  }
}

function ouvrirRecompenseArme(scene) {
  // Une récompense de boss oblige à choisir avant de reprendre le combat.
  if (scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
  const choix = choixArmes(scene);
  if (!choix.length) {
    scene.revelerLot = false;
    return;
  }
  const debut = performance.now();
  const menu = document.getElementById("arbre");
  scene.scene.pause();
  scene.revelerLot = false;
  actualiserCasesArmes(scene);
  let passer;
  menu.replaceChildren();
  const titre = document.createElement("h2");
  const type = scene.lots[0]?.type;
  titre.textContent = type === "nouvelle" ? "Nouvelle famille" : type === "evolution" ? "Amélioration d’arme" : "Récompense d’arme";
  const contenu = document.createElement("div");
  menu.append(titre, contenu);
  menu.oncancel = (event) => {
    // Échap ne contourne pas une récompense en attente.
    event.preventDefault();
  };
  menu.onkeydown = (event) => {
    // Tab et Entrée gardent leur fonctionnement natif.
    event.stopPropagation();
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    passer?.();
    const boutons = [...menu.querySelectorAll("button:enabled")];
    const pas = ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1;
    boutons[(boutons.indexOf(document.activeElement) + pas + boutons.length) % boutons.length].focus();
  };
  menu.onclose = () => {
    // Annule le rouleau avant de reprendre le combat.
    passer?.();
    scene.dureePauses += performance.now() - debut;
    scene.input.keyboard.resetKeys();
    if (!document.querySelector("dialog[open]")) scene.scene.resume();
  };
  menu.showModal();
  const lots = document.createElement("div");
  lots.id = "lots";
  contenu.append(lots);
  for (const arme of choix) {
    const carte = creerCarte(arme, scene);
    carte.dataset.armeId = arme.id;
    carte.querySelector(".categorie").textContent = scene.emplacements[arme.famille] ? "Amélioration d’arme" : "Nouvelle famille";
    carte.onclick = () => {
      // Un premier clic pendant la rotation révèle les cartes sans les accepter.
      if (lots.classList.contains("tirage")) passer();
      else if (confirmerArme(scene, arme)) {
        actualiserCasesArmes(scene);
        menu.close();
      }
    };
    lots.append(carte);
  }
  passer = animerTirage(lots, choix, scene.sound.context);
  lots.firstChild.focus();
}

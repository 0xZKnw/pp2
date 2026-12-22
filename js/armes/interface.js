function actualiserCasesArmes(scene) {
  // La première case montre l’arme de corps à corps, la seconde le pistolet, même si la famille manque.
  const barre = scene.inventaireArmes;
  barre.removeAll(true);
  const options = choixArmes(scene);
  const cases = [armeRemplacee(scene, epeeMetal), scene.emplacements.pistolet];
  for (let i = 0; i < cases.length; i++) {
    const arme = cases[i];
    const disponible = options.some(option => famillesMelee.includes(option.famille) === (i === 0));
    const x = (i - .5) * 36;
    const fond = scene.add.rectangle(x, 0, 33, 28, 0x211d51);
    fond.setStrokeStyle(2, disponible ? 0xffce52 : arme ? 0x9b8cea : 0x565078);
    const image = scene.add.image(x, 0, arme?.id || (i === 0 ? "epee" : "pistolet"));
    // Une image haute, comme la paire de haches, tient aussi dans la case.
    image.setScale(Math.min(28 / image.width, 26 / image.height)).setAlpha(arme ? 1 : .35);
    const texte = scene.add.text(x, 11, disponible ? "+" : arme ? "" : "×",
      { font: "bold 16px monospace", color: "#ffdb76", stroke: "#181335", strokeThickness: 3 }).setOrigin(.5);
    barre.add([fond, image, texte]);
  }
}

function creerCarteRecompense(scene, arme, tableau) {
  // Montre l’arme devant son décor. La forme du cadre et l’emblème indiquent sa famille.
  const bouton = document.createElement("button");
  bouton.className = "lot-arme";
  bouton.dataset.armeId = arme.id;
  bouton.dataset.famille = arme.famille;
  bouton.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const dessin = dessinerArme(scene, arme);
  dessin.className = "arme-offerte";
  // Les petites armes sont un peu agrandies, les plus longues gardent l’avantage de leur taille.
  const taille = arme.famille === "pistolet" ? 48 + dessin.width * .9 : 76 + dessin.width * .5;
  dessin.style.width = 100 * taille / largeurTableau + "%";
  const decor = document.createElement("span");
  decor.className = "tableau";
  decor.append(tableau.toile, dessin);
  const cadre = document.createElement("span");
  cadre.className = "cadre";
  cadre.append(decor);
  const embleme = document.createElement("span");
  embleme.className = "embleme";
  const gemmes = document.createElement("span");
  gemmes.className = "gemmes";
  for (let i = 0; i <= arme.rang; i++) gemmes.append(document.createElement("b"));
  const nom = document.createElement("strong");
  nom.textContent = arme.nom;
  bouton.append(cadre, embleme, gemmes, nom);

  // Le lecteur d’écran annonce avec des mots ce que l’image montre.
  let description = arme.nom + ", " + raretes[arme.rang].nom + ", famille " + armesParId.get(arme.famille).nom;
  const actuelle = armeRemplacee(scene, arme);
  if (actuelle) {
    description += ", remplace " + actuelle.nom;
    const origine = document.createElement("span");
    origine.className = "origine";
    origine.append(dessinerArme(scene, actuelle));
    cadre.after(origine);
  }
  bouton.setAttribute("aria-label", description);
  return bouton;
}

function ouvrirRecompenseArme(scene) {
  // Le coffre de départ et les récompenses de boss obligent à choisir avant de reprendre le combat.
  if (scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
  const choix = choixArmes(scene);
  if (!choix.length) {
    scene.revelerLot = false;
    return;
  }
  const debutPause = performance.now();
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const audio = scene.sound.context;
  const menu = document.getElementById("arbre");
  scene.scene.pause();
  scene.revelerLot = false;
  actualiserCasesArmes(scene);

  const toile = document.createElement("canvas");
  toile.id = "coffre-boss";
  const titre = document.createElement("h2");
  titre.textContent = "Choisis ton arme";
  const lots = document.createElement("div");
  lots.id = "lots";
  lots.className = "tirage";
  const tableaux = [];
  let meilleurRang = 0;
  for (const arme of choix) {
    const tableau = creerTableau(arme);
    const carte = creerCarteRecompense(scene, arme, tableau);
    carte.onclick = () => {
      // Attend l’ouverture du coffre avant de choisir une arme.
      if (!lots.classList.contains("tirage")) choisir(arme, carte);
    };
    tableaux.push(tableau);
    lots.append(carte);
    meilleurRang = Math.max(meilleurRang, arme.rang);
  }
  menu.replaceChildren(toile, titre, lots);
  const coffre = creerCoffre(scene, toile, meilleurRang);
  let debut = performance.now();
  let dernierTableau = -Infinity;
  let image;

  function reveler() {
    // Ouvre le coffre une seule fois et rend les cartes cliquables.
    if (!lots.classList.contains("tirage")) return;
    debut = performance.now() - coffre.ouverture;
    ouvrirCoffre(coffre);
    lots.classList.remove("tirage");
    for (let i = 0; i < choix.length; i++) sonRevelation(audio, choix[i].rang, i * .22);
  }

  function avancer(maintenant) {
    // Anime le coffre à chaque image et les décors 15 fois par seconde.
    const temps = Math.max(0, maintenant - debut);
    avancerCoffre(coffre, temps, audio);
    if (temps >= coffre.ouverture) reveler();
    dessinerCoffre(coffre);
    if (maintenant - dernierTableau > 66) {
      dernierTableau = maintenant;
      for (const tableau of tableaux) dessinerTableau(tableau, maintenant / 1000);
    }
    image = requestAnimationFrame(avancer);
  }

  function choisir(arme, carte) {
    // Équipe l’arme, laisse le temps de la voir gagner, puis rend la main au joueur.
    if (lots.classList.contains("choisi") || !confirmerArme(scene, arme)) return;
    actualiserCasesArmes(scene);
    if (reduit) return menu.close();
    lots.classList.add("choisi");
    carte.classList.add("retenue");
    const zone = carte.getBoundingClientRect();
    projeterEclats(coffre, (zone.left + zone.width / 2) / coffre.pas, (zone.top + zone.height / 2) / coffre.pas,
      90, raretes[arme.rang].couleur, 260);
    sonArmeChoisie(audio);
    setTimeout(() => menu.close(), 650);
  }

  menu.oncancel = (event) => {
    // Échap ne contourne pas une récompense en attente.
    event.preventDefault();
  };
  menu.onkeydown = (event) => {
    // Tab et Entrée gardent leur fonctionnement natif.
    event.stopPropagation();
    if (lots.classList.contains("tirage")) return event.preventDefault();
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const boutons = [...lots.children];
    const pas = ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1;
    boutons[(boutons.indexOf(document.activeElement) + pas + boutons.length) % boutons.length].focus();
  };
  menu.onclose = () => {
    // Arrête les dessins avant de reprendre le combat.
    cancelAnimationFrame(image);
    reprendrePartie(scene, debutPause);
  };
  menu.showModal();
  lots.firstChild.focus();
  if (reduit) {
    // Sans animation, le coffre est déjà ouvert et les décors restent fixes.
    reveler();
    coffre.eclats = [];
    coffre.temps = coffre.ouverture + 1000;
    dessinerCoffre(coffre);
    for (const tableau of tableaux) dessinerTableau(tableau, 2.65);
  } else {
    image = requestAnimationFrame(avancer);
  }
}

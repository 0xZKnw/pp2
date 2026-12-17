const choixMaximum = 2;

function optionsArmes(scene, type = "toutes") {
  // Propose les racines absentes et les enfants directs des armes équipées.
  const options = [];
  if (type === "nouvelle" || type === "toutes") {
    for (const famille of famillesArmes) {
      if (!scene.emplacements[famille]) options.push(armesParId.get(famille));
    }
  }
  if (type === "evolution" || type === "toutes") {
    for (const famille of famillesArmes) {
      const arme = scene.emplacements[famille];
      if (!arme) continue;
      for (const id of arme.suites) options.push(armesParId.get(id));
    }
  }
  return options;
}

function tirerOptions(choix, hasard) {
  // Tire jusqu’à deux armes différentes : d’abord une rareté disponible, puis une arme de ce rang.
  const restantes = [...choix];
  const options = [];
  while (options.length < choixMaximum && restantes.length) {
    const poids = chancesRaretesArme.map((chance, rang) =>
      restantes.some(arme => arme.rang === rang) ? chance : 0);
    const rang = tirerIndicePondere(poids, hasard);
    const groupe = restantes.filter(arme => arme.rang === rang);
    const index = Math.min(groupe.length - 1, Math.floor(hasard() * groupe.length));
    const arme = groupe[index];
    options.push(arme);
    restantes.splice(restantes.indexOf(arme), 1);
  }
  return options;
}

function offrirArme(scene) {
  // Prépare un tirage de deux propositions parmi les familles et évolutions possibles.
  if (!optionsArmes(scene).length) return;
  scene.lots.push({ type: "toutes", choix: null });
  scene.revelerLot = true;
}

function choixArmes(scene, hasard = Math.random) {
  // Chaque récompense garde ses propositions une fois tirées.
  if (!scene.lots.length) return [];
  const lot = scene.lots[0];
  let options = optionsArmes(scene, lot.type);
  if (!options.length) {
    if (lot.type === "toutes") {
      scene.lots.length = 0;
      return [];
    }
    // Une commande de test forcée bascule vers l’autre catégorie si besoin.
    lot.type = lot.type === "nouvelle" ? "evolution" : "nouvelle";
    options = optionsArmes(scene, lot.type);
    if (!options.length) {
      scene.lots.length = 0;
      return [];
    }
    lot.choix = null;
  }
  if (!lot.choix) {
    lot.choix = tirerOptions(options, hasard);
    // Si le tirage propose un élément, laisser le joueur choisir entre les deux.
    const lame = scene.emplacements.epee;
    if (lame?.id === "elementaire" && lot.choix.some(arme => arme.famille === "epee")) {
      lot.choix = lame.suites.map(id => armesParId.get(id));
    }
  }
  return lot.choix;
}

function confirmerArme(scene, arme) {
  // Vérifie de nouveau le chemin avant de consommer une seule récompense.
  if (!choixArmes(scene).includes(arme)) return false;
  scene.obtenirArme(arme);
  scene.lots.shift();
  scene.revelerLot = scene.lots.length > 0 && choixArmes(scene).length > 0;
  return true;
}

function degatsMelee(scene, arme = epeeMetal) {
  // Toute la famille de l’épée conserve Tranchant.
  if (arme.famille === "epee") return degatsLame(scene, arme);
  return arme.degats + 3 * (scene.competences?.Puissance || 0);
}

function degatsBalle(scene, arme) {
  // Partage la valeur par balle entre le tir réel et les cartes.
  return arme.degats + 3 * (scene.competences?.Puissance || 0);
}

function degatsArme(scene, arme) {
  // Choisit le calcul du jeu pour une explosion, une balle ou une frappe.
  if (arme.balle) return degatsBalle(scene, arme);
  return degatsMelee(scene, arme);
}

function detailsArme(scene, arme, multiplicateur = 1) {
  // Le tirage montre les dégâts habituels, l’inventaire ajoute les bonus en cours.
  const degats = degatsArme(scene, arme) * multiplicateur;
  if (arme.incendie) return degats + " dégâts par coup + " + arme.incendie * multiplicateur + " toutes les 0,5 s pendant 2 s.";
  if (!arme.balle) return degats + " dégâts par coup.";
  const bonus = scene.competences || {};
  let nombre = 1;
  if (arme === mitraillette && bonus["Tir croisé"]) nombre += 2;
  if (arme.famille === "pistolet") {
    if (bonus["Double détente"]) nombre++;
    if (bonus["Tir arrière"]) nombre++;
    if (bonus.Rosace) nombre += 8;
  }
  if (arme.zone) return degats + " dégâts par explosion · rayon " + arme.zone + " px · ×" + nombre;
  const balles = nombre === 1 ? "1 balle" : nombre + " balles";
  return degats + " dégâts par balle · " + balles + " par tir";
}

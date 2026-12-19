const choixMaximum = 2;

function optionsArmes(scene, type = "toutes") {
  // Propose les familles absentes et les enfants directs des armes équipées.
  const options = [];
  const melee = famillesMelee.some(famille => scene.emplacements[famille]);
  if (type === "nouvelle" || type === "toutes") {
    for (const famille of famillesArmes) {
      if (!famillesMelee.includes(famille) && !scene.emplacements[famille]) options.push(armesParId.get(famille));
    }
  }
  if (type === "evolution" || type === "toutes") {
    for (const famille of famillesArmes) {
      const arme = scene.emplacements[famille];
      if (!arme) continue;
      for (const id of arme.suites) options.push(armesParId.get(id));
    }
  }
  // Changer d’arme de corps à corps ramène au début de l’autre arbre.
  // Cet échange n’est jamais la seule proposition : le choix est obligatoire et ferait perdre une arme finale.
  // Un joueur qui n’a que le pistolet ne perd rien : les deux armes lui sont toujours proposées.
  if (type !== "evolution" && (options.length > 0 || !melee)) {
    for (const famille of famillesMelee) {
      if (!scene.emplacements[famille]) options.push(armesParId.get(famille));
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

function armeRemplacee(scene, arme) {
  // Une arme de corps à corps chasse celle que le joueur tient, même si elle vient de l’autre famille.
  if (famillesMelee.includes(arme.famille)) return scene.emplacements.epee || scene.emplacements.batte;
  return scene.emplacements[arme.famille];
}

function offrirArmeDepart(scene, hasard = Math.random) {
  // Retire une des trois armes de base au hasard et propose les deux autres.
  const absente = famillesArmes[Math.floor(hasard() * famillesArmes.length)];
  const choix = [];
  for (const famille of famillesArmes) {
    if (famille !== absente) choix.push(armesParId.get(famille));
  }
  scene.lots.push({ type: "depart", choix });
  scene.revelerLot = true;
}

function offrirArme(scene, type = "toutes") {
  // Prépare un tirage de deux propositions parmi les évolutions, le pistolet et l’autre arme de corps à corps.
  if (!optionsArmes(scene, type).length) return false;
  scene.lots.push({ type, choix: null });
  scene.revelerLot = true;
  return true;
}

function choixArmes(scene, hasard = Math.random) {
  // Chaque récompense garde ses propositions une fois tirées.
  if (!scene.lots.length) return [];
  const lot = scene.lots[0];
  if (lot.type === "depart") return lot.choix;
  let options = optionsArmes(scene, lot.type);
  if (!options.length && lot.type !== "toutes") {
    // La catégorie demandée peut être épuisée depuis le précédent choix.
    lot.type = lot.type === "nouvelle" ? "evolution" : "nouvelle";
    options = optionsArmes(scene, lot.type);
    lot.choix = null;
  }
  if (!options.length) {
    scene.lots.length = 0;
    return [];
  }
  if (!lot.choix) {
    lot.choix = tirerOptions(options, hasard);
    // Après la Lame fine, un tirage qui propose un élément laisse choisir entre le givre et le feu.
    const lame = scene.emplacements.epee;
    if (lame?.id === "fine" && lot.choix.some(arme => arme.famille === "epee")) {
      lot.choix = lame.suites.map(id => armesParId.get(id));
    }
  }
  return lot.choix;
}

function confirmerArme(scene, arme) {
  // Vérifie de nouveau le chemin avant de consommer une seule récompense.
  if (!choixArmes(scene).includes(arme)) return false;
  // La console et le partenaire en duo reprennent l’arme choisie au départ.
  if (scene.lots[0].type === "depart") scene.armeDepart = arme;
  scene.obtenirArme(arme);
  scene.lots.shift();
  scene.revelerLot = scene.lots.length > 0 && choixArmes(scene).length > 0;
  return true;
}

function degatsBalle(scene, arme) {
  // Partage la valeur par balle entre le tir réel et les cartes.
  return degatsAvecBonus(scene, arme.degats);
}

function degatsArme(scene, arme) {
  // Choisit le calcul du jeu pour une explosion, une balle ou une frappe.
  if (arme.balle) return degatsBalle(scene, arme);
  return degatsLame(scene, arme);
}

function detailsArme(scene, arme, multiplicateur = 1) {
  // L’inventaire affiche les dégâts avec les bonus en cours.
  const degats = degatsArme(scene, arme) * multiplicateur;
  if (arme.incendie) return degats + " dégâts par coup + " + arme.incendie * multiplicateur + " toutes les 0,5 s pendant 2 s.";
  if (arme.famille === "batte") return degats + " dégâts par coup, " + Math.round(degats * forceFinaleBatte) + " au troisième.";
  if (!arme.balle) return degats + " dégâts par coup.";
  const bonus = scene.competences || {};
  let nombre = 1;
  if (arme === mitraillette && bonus["Tir croisé"]) nombre += 2;
  if (arme.famille === "pistolet") {
    if (bonus["Double détente"]) nombre++;
    if (bonus["Tir arrière"]) nombre++;
    if (bonus.Rosace) nombre += 8;
  }
  let precision = "";
  if (bonus["Double détente"] || (arme === mitraillette && bonus["Tir croisé"])) precision += " · tirs doubles ou latéraux à 60 %";
  if (bonus.Rosace) precision += " · rosace à 40 %";
  if (arme.zone) return degats + " dégâts par explosion · rayon " + arme.zone + " px · ×" + nombre + precision;
  const balles = nombre === 1 ? "1 balle" : nombre + " balles";
  return degats + " dégâts par balle · " + balles + " par tir" + precision;
}

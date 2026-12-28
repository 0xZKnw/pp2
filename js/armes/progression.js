const choixMaximum = 2;
// Contenu de la seconde proposition, sur 100 tirages : 65 améliorations, 25 nouvelles armes et 10 armes de remplacement.
const chanceDeuxAmeliorations = 65;
const chanceNouvelleArme = 25;

function nouvellesArmes(scene) {
  // Propose les armes qui s’ajoutent à l’équipement sans rien remplacer.
  // L’épée et la batte partagent la même main : aucune des deux n’est nouvelle quand le joueur tient l’autre.
  const options = [];
  const melee = famillesMelee.some(famille => scene.emplacements[famille]);
  for (const famille of famillesArmes) {
    if (scene.emplacements[famille]) continue;
    if (melee && famillesMelee.includes(famille)) continue;
    options.push(armesParId.get(famille));
  }
  return options;
}

function armesRemplacement(scene) {
  // Donne l’arme de base qui ferait perdre l’épée ou la batte que le joueur tient.
  if (scene.emplacements.epee) return [armesParId.get("batte")];
  if (scene.emplacements.batte) return [armesParId.get("epee")];
  return [];
}

function ameliorationsArmes(scene) {
  // Donne les enfants directs des armes équipées.
  const options = [];
  for (const famille of famillesArmes) {
    const arme = scene.emplacements[famille];
    if (!arme) continue;
    for (const id of arme.suites) options.push(armesParId.get(id));
  }
  return options;
}

function optionsArmes(scene, type = "toutes") {
  // Réunit les propositions possibles pour une catégorie de récompense.
  if (type === "nouvelle") return nouvellesArmes(scene);
  if (type === "evolution") return ameliorationsArmes(scene);
  return [...nouvellesArmes(scene), ...ameliorationsArmes(scene)];
}

function tirerArme(choix, hasard) {
  // Chaque famille a la même chance, quel que soit son nombre de branches.
  // Une Lame élémentaire garde ainsi une chance sur deux de montrer la Lame du chaos face aux trois suites du pistolet.
  const familles = famillesArmes.filter(famille => choix.some(arme => arme.famille === famille));
  const famille = familles[Math.floor(hasard() * familles.length)];
  const groupe = choix.filter(arme => arme.famille === famille);
  return groupe[Math.floor(hasard() * groupe.length)];
}

function tirerOptions(scene, type, hasard) {
  // Montre d’abord une amélioration, puis une autre amélioration, une nouvelle arme ou plus rarement un remplacement.
  const ameliorations = type === "nouvelle" ? [] : ameliorationsArmes(scene);
  const nouvelles = type === "evolution" ? [] : nouvellesArmes(scene);
  // Le choix est obligatoire : un remplacement accompagne toujours une autre arme.
  const remplacements = type === "toutes" ? armesRemplacement(scene) : [];
  const options = [];
  while (options.length < choixMaximum) {
    const tirage = options.length > 0 ? hasard() * 100 : 0;
    let groupe = ameliorations;
    if (tirage >= chanceDeuxAmeliorations + chanceNouvelleArme && remplacements.length) groupe = remplacements;
    else if (tirage >= chanceDeuxAmeliorations && nouvelles.length) groupe = nouvelles;
    if (!groupe.length) groupe = nouvelles;
    if (!groupe.length) break;
    const arme = tirerArme(groupe, hasard);
    options.push(arme);
    groupe.splice(groupe.indexOf(arme), 1);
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
  // Prépare un tirage de deux propositions parmi les améliorations et les armes compatibles.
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
    lot.choix = tirerOptions(scene, lot.type, hasard);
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

function forceEquipement(scene) {
  // Estime les dégâts par seconde des armes contre un boss. Les compétences actives ne comptent pas.
  const bonus = scene.competences || {};
  let force = 0;
  for (const arme of scene.armesPossedees || []) {
    let degats = degatsArme(scene, arme) * 1000 / arme.delai;
    if (arme.famille === "batte") degats *= (2 + forceFinaleBatte) / 3;
    if (arme.balle) degats *= partTirBoss;
    if (arme.incendie) degats += 2 * arme.incendie; // Une brûlure agit toutes les 0,5 s.
    force += degats;
  }
  // Momentum est temporaire : seule Agilité accélère durablement les armes.
  force *= cadenceArmes({ competences: bonus });
  return force * (1 + 0.025 * (bonus.Précision || 0) + 0.05 * (bonus.Détermination || 0));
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

const touchesActives = ["A", "E", "R"];

function preparerActives(scene) {
  // Initialise les trois emplacements et l’historique de cette partie.
  scene.equipees = [];
  scene.numeroTemps = 0;
  scene.prochainSouvenir = 0;
  scene.recharges = {};
  scene.sorts = [];
  scene.historique = [];
  scene.rembobinage = false;
  scene.rage = scene.invincible = scene.tempsFige = false;
  const barre = document.querySelector("#actives");
  barre.replaceChildren();
  for (const touche of touchesActives) {
    const caseSort = document.createElement("span");
    caseSort.className = "vide";
    caseSort.innerHTML = "<i></i><kbd>" + touche + "</kbd><b></b>";
    barre.append(caseSort);
  }
  scene.casesActives = barre.children;
  scene.indicateurDash = creerIndicateurDash(barre);
  scene.reflet = document.createElement("canvas");
  scene.reflet.width = 32;
  scene.reflet.height = 48;
  scene.calque = scene.textures.createCanvas("effets-actifs", 1, 1);
  scene.effetsActifs = scene.add.image(0, 0, "effets-actifs").setOrigin(0).setScrollFactor(0).setDepth(5);
  scene.etatActives = scene.add.text(0, 0, "", {
    font: '24px "Jersey 10", monospace', color: "#fff6db",
    stroke: "#161533", strokeThickness: 5, align: "center",
  }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(6);
  scene.input.keyboard.on("keydown", (touche) => {
    // Utilise la lettre inscrite sur la touche, y compris en AZERTY.
    if (scene.joueur.aTerre || touche.repeat || scene.estMort || !scene.scene.isActive() || scene.rembobinage || scene.boss?.cinematique || scene.boss?.aBord || scene.ultime) return;
    const carte = scene.equipees[touchesActives.indexOf(touche.key.toUpperCase())];
    if (carte) lancerActive(scene, carte);
  });
}

function equiperActive(scene, carte, place) {
  // Échange deux capacités déjà équipées, ou range l’ancienne dans la réserve.
  const avant = scene.equipees.indexOf(carte);
  if (avant >= 0) scene.equipees[avant] = scene.equipees[place];
  scene.equipees[place] = carte;
  actualiserCasesActives(scene);
}

function actualiserCasesActives(scene) {
  // Met à jour les icônes et les recharges après équipement ou retrait.
  for (let i = 0; i < 3; i++) {
    const caseSort = scene.casesActives[i];
    const active = scene.equipees[i];
    caseSort.title = active?.nom || "";
    caseSort.classList.toggle("vide", !active);
    if (active) placerIcone(caseSort.firstElementChild, active.icone);
    caseSort.style.setProperty("--couleur", active ? raretes[active.rang].couleur : "");
  }
  afficherRecharges(scene);
}

function vitesseRecharge(scene) {
  // Concentration accélère aussi les recharges commencées avant le gain.
  return 1 + (scene.competences.Concentration || 0) / 10;
}

function puissanceActive(scene) {
  // Partage le bonus du prochain lancement avec la fiche du sort.
  return 1 + 0.10 * (scene.competences.Amplification || 0);
}

function secondesRestantes(scene, carte) {
  // Arrondit le décompte à la seconde supérieure.
  return Math.ceil((scene.recharges[carte.nom] || 0) / (1000 * vitesseRecharge(scene)));
}

function afficherRecharges(scene) {
  // Le voile de chaque case suit la part de recharge qui reste.
  for (let i = 0; i < 3; i++) {
    const carte = scene.equipees[i];
    if (!carte) continue;
    dessinerRecharge(scene.casesActives[i], (scene.recharges[carte.nom] || 0) / (carte.recharge * 1000));
  }
}

function dessinerRecharge(caseSort, reste) {
  // Assombrit la case selon la part restante, de 1 au lancement à 0 quand elle est prête.
  const voile = Math.ceil(100 * Math.min(1, Math.max(0, reste))) + "%";
  if (caseSort.dataset.reste === voile) return;
  caseSort.dataset.reste = voile;
  caseSort.style.setProperty("--reste", voile);
  caseSort.classList.toggle("prete", voile === "0%");
}

function distanceSort(a, b) {
  // Mesure les distances en pixels du monde.
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function cibleActive(scene, centre, exclus, rayon = Infinity, angle) {
  // Cherche le prochain ennemi sans revenir sur une cible déjà frappée.
  // On garde deux distances. Un ennemi à 10 px derrière ne doit pas masquer celui à 20 px devant.
  let cible;
  let devant;
  let distanceDevant = rayon;
  let distanceProche = rayon;
  for (const ennemi of scene.ennemis) {
    if (exclus.has(ennemi)) continue;
    // Quand la queue de Serkhât est à portée, sa carapace passe en dernier.
    if (ennemi.viseeSecondaire) continue;
    const distance = distanceSort(centre, ennemi);
    if (angle !== undefined && distance < distanceDevant && devantLeJoueur(centre, angle, ennemi)) {
      devant = ennemi;
      distanceDevant = distance;
    }
    if (distance < distanceProche) {
      cible = ennemi;
      distanceProche = distance;
    }
  }
  return devant || cible;
}

function directionActive(scene) {
  // Le dash impose sa trajectoire, puis la marche et enfin le regard du personnage.
  const joueur = scene.joueur;
  if (scene.dashRestant > 0) return Math.atan2(scene.dashY, scene.dashX);
  if (joueur.marcheX || joueur.marcheY) return Math.atan2(joueur.marcheY, joueur.marcheX);
  if (joueur.regardY) return Math.atan2(joueur.regardY, joueur.regardX);
  return joueur.flipX ? Math.PI : 0;
}

function devantLeJoueur(origine, angle, ennemi) {
  // Une projection positive place l’ennemi devant la direction choisie au lancement.
  const x = ennemi.x - origine.x;
  const y = ennemi.y - origine.y;
  return x * Math.cos(angle) + y * Math.sin(angle) > 0.000001;
}

function lancerActive(scene, carte) {
  // Fige la direction au lancement, même si le joueur tourne ensuite.
  if (scene.recharges[carte.nom] > 0) return;
  carte = activeAuNiveau(carte, scene.competences[carte.nom]);
  const joueur = scene.joueur;
  const touches = new Set();
  const nom = carte.nom;
  if (!scene.ennemis.length && ["Boule de feu", "Éclair en chaîne", "Tornade", "Vague de mammouths", "Pluie de météorites", "Trou noir"].includes(nom)) return;
  const angle = directionActive(scene);
  let cible;
  if (["Trou noir", "Pluie de météorites"].includes(nom)) {
    cible = cibleActive(scene, joueur, touches, Infinity, angle);
  }
  const sort = {
    nom, touches, cible, angle, x: joueur.x, y: joueur.y, age: 0, prochain: 0,
    carte, puissance: puissanceActive(scene),
    points: [],
  };
  if (nom === "Trou noir") {
    sort.x = cible.x;
    sort.y = cible.y;
  }
  if (nom === "Time Travel") {
    if (scene.sorts.some(voyageEnCours)) return;
    function voyageEnCours(effet) {
      // Même à très grande vitesse de recharge, une seule chronologie peut être rejouée.
      return effet.nom === "Time Travel";
    }
    memoriser(scene);
    sort.passe = scene.historique;
    scene.historique = [];
    scene.rembobinage = true;
    scene.dashRestant = 0;
    scene.telegraphes.clear();
  }
  scene.sorts.push(sort);
  scene.recharges[nom] = carte.recharge * 1000;
  sonActive(scene, carte);
}

function frapperParSort(scene, sort, cible, base) {
  // Additionne les impacts d’un même lancement, y compris les doubles de Time Travel.
  let degats = base * sort.puissance;
  if (!cible.estBoss) return blesserEnnemi(cible, degats, scene);
  if (sort.bossTouche !== cible) {
    sort.bossTouche = cible;
    sort.degatsBoss = 0;
  }
  const reste = Math.floor(cible.pvMax * 0.3) - sort.degatsBoss;
  if (reste <= 0) return;
  degats = Math.min(degats, reste / multiplicateurJoueur(scene, cible));
  const avant = cible.pv;
  blesserEnnemi(cible, degats, scene);
  sort.degatsBoss += avant - cible.pv;
}

function explosion(scene, sort, centre, rayon, degats) {
  // Parcourt une copie car un ennemi éliminé quitte la liste immédiatement.
  for (const ennemi of [...scene.ennemis]) {
    if (distanceSort(ennemi, centre) <= rayon) frapperParSort(scene, sort, ennemi, degats);
  }
}

function aspirer(scene, sort, delta, rayon, vitesse, attirerBoss = true) {
  // Le centre d’attraction ne peut pas être dépassé, même sur une image lente.
  const personnages = scene.grilleHorde || scene.ennemis.concat(scene.joueur);
  for (const ennemi of scene.ennemis) {
    const distance = distanceSort(ennemi, sort);
    if ((!attirerBoss && ennemi.estBoss) || distance <= 1 || distance > rayon) continue;
    const part = Math.min(1, vitesse * delta / 1000 / distance);
    deplacerCarre(ennemi, (sort.x - ennemi.x) * part, (sort.y - ennemi.y) * part, personnages);
  }
}

function avancerFeu(scene, sort, delta) {
  // Vérifie tout le trajet de la boule pour toucher le premier ennemi même sur une image lente.
  if (!sort.impact) {
    const dx = Math.cos(sort.angle);
    const dy = Math.sin(sort.angle);
    let pas = Math.min(delta, 1800 - (sort.age - delta)) * 0.72;
    let contact = false;
    for (const ennemi of scene.ennemis) {
      const x = ennemi.x - sort.x;
      const y = ennemi.y - sort.y;
      const devant = x * dx + y * dy;
      const ecart = Math.abs(y * dx - x * dy);
      const rayon = 14 + ennemi.displayWidth / 2;
      if (devant < 0 || ecart > rayon) continue;
      const distance = Math.max(0, devant - Math.sqrt(rayon * rayon - ecart * ecart));
      if (distance <= pas) {
        pas = distance;
        contact = true;
      }
    }
    sort.x += dx * pas;
    sort.y += dy * pas;
    if (!contact && sort.age < 1800) return true;
    sort.impact = sort.age;
    for (const ennemi of scene.ennemis) {
      if (distanceSort(sort, ennemi) <= 135) sort.touches.add(ennemi);
    }
    explosion(scene, sort, sort, 135, sort.carte.degats);
    scene.sonCombat?.("explosion");
    sort.prochain = sort.age + 500;
  }
  const fin = sort.impact + sort.carte.brulures * 500;
  while (sort.age >= sort.prochain && sort.prochain <= fin) {
    for (const cible of sort.touches) frapperParSort(scene, sort, cible, sort.carte.brulure);
    sort.prochain += 500;
  }
  return sort.age < fin;
}

function rangerParCases(ennemis, taille) {
  // Regroupe les ennemis par carré de terrain pour compter les voisins sans parcourir toute la horde.
  const cases = new Map();
  for (const ennemi of ennemis) {
    const numero = Math.floor(ennemi.x / taille) * 1000000 + Math.floor(ennemi.y / taille);
    const groupe = cases.get(numero);
    if (groupe) groupe.push(ennemi);
    else cases.set(numero, [ennemi]);
  }
  return cases;
}

function compterVoisins(cases, taille, centre) {
  // Les ennemis à moins d’une case de distance sont forcément dans les neuf cases autour du centre.
  const colonne = Math.floor(centre.x / taille);
  const ligne = Math.floor(centre.y / taille);
  let voisins = 0;
  for (let x = colonne - 1; x <= colonne + 1; x++) {
    for (let y = ligne - 1; y <= ligne + 1; y++) {
      const groupe = cases.get(x * 1000000 + y);
      if (!groupe) continue;
      for (const autre of groupe) {
        const dx = autre.x - centre.x;
        const dy = autre.y - centre.y;
        if (dx * dx + dy * dy < taille * taille) voisins++;
      }
    }
  }
  return voisins;
}

function avancerMeteores(scene, sort) {
  // Cherche les groupes devant le joueur et se rabat sur les autres si nécessaire.
  while (sort.points.length < 8 && sort.age >= sort.prochain) {
    let centre = sort.cible;
    let maximum = -1;
    const devant = scene.ennemis.filter(ennemi => devantLeJoueur(sort, sort.angle, ennemi));
    let cibles = devant;
    if (!devant.length) {
      cibles = sort.points.length ? scene.ennemis : [sort.cible];
    }
    if (cibles.every(dejaTouche)) sort.touches.clear();
    function dejaTouche(ennemi) {
      // Évite de viser huit fois le même groupe quand plusieurs sont présents.
      return sort.touches.has(ennemi);
    }
    const cases = rangerParCases(scene.ennemis, 120);
    for (const ennemi of cibles) {
      if (sort.touches.has(ennemi)) continue;
      const voisins = compterVoisins(cases, 120, ennemi);
      if (voisins > maximum) {
        centre = ennemi;
        maximum = voisins;
      }
    }
    sort.touches.add(centre);
    sort.points.push({ x: centre.x, y: centre.y, impact: sort.prochain + 620 });
    sort.prochain += 250;
  }
  for (const point of sort.points) {
    if (!point.frappe && sort.age >= point.impact) {
      explosion(scene, sort, point, 130, sort.carte.degats);
      scene.sonCombat?.("explosion");
      point.frappe = true;
    }
  }
  return sort.age < 3100;
}

function avancerOmbres(scene, sort, delta) {
  // Les trois doubles suivent le joueur et reprennent son arme actuelle.
  const arme = scene.armesPossedees.at(-1);
  sort.arme = arme;
  const vitesse = (1 + 0.15 * (scene.competences.Agilité || 0)) * (scene.rage ? 2 : 1);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + sort.age / 1500;
    const ombre = sort.points[i] ||= { attente: 0, salvesMinigun: 0, salvesSaturation: 0 };
    ombre.x = scene.joueur.x + 106 * Math.cos(angle);
    ombre.y = scene.joueur.y + 106 * Math.sin(angle);
    ombre.angle = directionEnnemiProche(scene, ombre);
    ombre.attente -= delta * vitesse;
    if (ombre.angle === undefined) {
      ombre.attente = 0;
      continue;
    }
    while (ombre.attente <= 0) {
      ombre.frappe = sort.age;
      if (!arme.balle) {
        toucherEnnemis(scene, ombre.angle - Math.PI / 4, ombre.angle + Math.PI / 4, true, arme, ombre, sort.puissance * sort.carte.partOmbre);
        ombre.attente += arme.delai || dureeCoup;
      } else {
        tirerSalve(scene, arme, ombre.angle, ombre, sort.puissance * sort.carte.partOmbre);
        ombre.attente += arme.delai;
      }
    }
  }
  return sort.age < 8000;
}

function memoriser(scene) {
  // Garde au plus 81 positions, sans conserver les objets Phaser des ennemis morts.
  const instant = { date: scene.tempsSurvie, x: scene.joueur.x, y: scene.joueur.y, pv: scene.joueur.pv, positions: new Map() };
  for (const objet of [...scene.ennemis, ...scene.projectiles]) {
    if (objet.actifLeger && !objet.sprite) continue;
    objet.numeroTemps ||= ++scene.numeroTemps;
    instant.positions.set(objet.numeroTemps, { x: objet.x, y: objet.y });
  }
  scene.historique.push(instant);
  while (instant.date - scene.historique[0].date > 4000 || scene.historique.length > 81) scene.historique.shift();
}

function trajetPasse(passe, progression) {
  // Retrouve les deux images autour de la date visée, même si les intervalles sont irréguliers.
  const date = passe[0].date + progression * (passe.at(-1).date - passe[0].date);
  let i = 0;
  while (i + 1 < passe.length && passe[i + 1].date <= date) i++;
  const avant = passe[i];
  const apres = passe[i + 1] || avant;
  // À mi-chemin entre deux dates, part vaut 0,5. Deux dates identiques ne doivent pas diviser par zéro.
  const part = (date - avant.date) / Math.max(1, apres.date - avant.date);
  return {
    x: avant.x + (apres.x - avant.x) * part,
    y: avant.y + (apres.y - avant.y) * part,
    avant, apres, part,
  };
}

function avancerTemps(scene, sort) {
  // Rejoue uniquement les positions des survivants. L’XP et les éliminations restent acquises.
  const joueur = scene.joueur;
  const passe = sort.passe;
  const age = sort.age;
  if (scene.rembobinage) {
    const instant = trajetPasse(passe, Math.max(0, 1 - age / 1500));
    for (const arme of [scene.epee, scene.lameJumelle, scene.secondeHache, ...scene.fantomes]) {
      if (arme) {
        arme.x += instant.x - joueur.x;
        arme.y += instant.y - joueur.y;
      }
    }
    for (const objet of scene.armesActives) {
      objet.image.setVisible(false);
    }
    scene.trace.clear();
    joueur.setPosition(instant.x, instant.y);
    for (const objet of [...scene.ennemis, ...scene.projectiles]) {
      const avant = instant.avant.positions.get(objet.numeroTemps);
      const apres = instant.apres.positions.get(objet.numeroTemps);
      if (avant && apres) {
        objet.setPosition(avant.x + (apres.x - avant.x) * instant.part, avant.y + (apres.y - avant.y) * instant.part);
      }
    }
    if (age < 1500) return true;
    scene.grilleHorde = null;
    scene.rembobinage = false;
    const avant = joueur.pv;
    for (const moment of passe) joueur.pv = Math.max(joueur.pv, moment.pv);
    sort.soin = joueur.pv - avant;
    dessinerBarreVie(joueur);
    sonImpact(scene);
    sort.prochain = 1500;
  }
  const fin = Math.min(1, Math.max(0, (age - 6000) / 650));
  const retour = fin * fin * (3 - 2 * fin);
  for (let i = 0; i < 6; i++) {
    const progression = Math.min(1, Math.max(0, (age - 1500 - i * 100) / 4000));
    const instant = trajetPasse(passe, progression);
    const angle = i * Math.PI / 3 + age / 580;
    const ombre = sort.points[i] ||= {};
    ombre.x = (instant.x + 120 * Math.cos(angle)) * (1 - retour) + joueur.x * retour;
    ombre.y = (instant.y + 120 * Math.sin(angle)) * (1 - retour) + joueur.y * retour;
    if (age >= sort.prochain && !retour) {
      ombre.cible = cibleActive(scene, ombre, sort.touches, 520);
      if (ombre.cible) {
        frapperParSort(scene, sort, ombre.cible, sort.carte.degatsDouble);
        ombre.flash = age;
      }
    }
  }
  if (age >= sort.prochain && !retour) {
    const note = [392, 494, 587, 784][Math.floor((sort.prochain - 1500) / 360) % 4];
    noteTirage(scene.sound.context, note, 0.24, 0.08, 0, "triangle");
    noteTirage(scene.sound.context, note * 2, 0.14, 0.04, 0.06, "square");
    sort.prochain += 360;
  }
  if (age >= 6650 && !sort.impact) detoner(scene, sort, sort.carte.degats);
  return age < 7700;
}

function detoner(scene, sort, degats) {
  // Frappe une fois chaque ennemi visible à l’instant de l’explosion.
  sort.impact = sort.age;
  sort.x = scene.joueur.x;
  sort.y = scene.joueur.y;
  for (const ennemi of [...scene.ennemis]) {
    if (Math.abs(ennemi.x - sort.x) <= scene.scale.width / 2 && Math.abs(ennemi.y - sort.y) <= scene.scale.height / 2) {
      frapperParSort(scene, sort, ennemi, degats);
    }
  }
  sonImpact(scene);
}

function avancerEclair(scene, sort) {
  // Le premier éclair vise devant le joueur. Les suivants partent de la dernière cible, à 320 px maximum.
  while (sort.age >= sort.prochain && sort.points.length < sort.carte.ciblesMax) {
    const depart = sort.points.at(-1) || sort;
    let cible;
    if (depart === sort) {
      cible = cibleActive(scene, sort, sort.touches, Infinity, sort.angle);
    } else {
      cible = cibleActive(scene, depart, sort.touches, 320);
    }
    if (!cible) break;
    sort.points.push({ x: cible.x, y: cible.y, date: sort.prochain });
    sort.touches.add(cible);
    const rebonds = sort.points.length - 1;
    const degats = sort.carte.degats - rebonds * sort.carte.perteRebond;
    frapperParSort(scene, sort, cible, cible.estBoss ? degats / 2 : degats);
    noteTirage(scene.sound.context, 360 + sort.points.length * 100, 0.18, 0.07, 0, "square");
    sort.prochain += 145;
  }
  return sort.age < sort.prochain + 500;
}

function avancerSort(scene, sort, delta) {
  // Chaque branche renvoie vrai tant qu’il reste un effet à jouer.
  const age = sort.age;
  const dx = Math.cos(sort.angle);
  const dy = Math.sin(sort.angle);
  switch (sort.nom) {
    case "Boule de feu":
      return avancerFeu(scene, sort, delta);
    case "Nova de glace":
      if (!sort.impact) {
        sort.impact = age;
        for (const ennemi of scene.ennemis) {
          if (distanceSort(sort, ennemi) <= 265) ennemi.gelFin = scene.tempsSurvie + sort.carte.duree;
        }
      }
      return age < sort.carte.duree + 100;
    case "Éclair en chaîne":
      return avancerEclair(scene, sort);
    case "Tornade":
      sort.x += dx * delta * 0.34;
      sort.y += dy * delta * 0.34;
      aspirer(scene, sort, delta, 160, 450, false);
      if (age >= sort.prochain) {
        explosion(scene, sort, sort, 115, sort.carte.degats);
        sort.prochain += 200;
      }
      return age < 2600;
    case "Vague de mammouths":
      sort.x += dx * delta * 0.52;
      sort.y += dy * delta * 0.52;
      for (const ennemi of [...scene.ennemis]) {
        const x = ennemi.x - sort.x;
        const y = ennemi.y - sort.y;
        // Mesure la position dans le sens de la marche du troupeau et sur le côté.
        const avance = x * dx + y * dy;
        const cote = y * dx - x * dy;
        if (Math.abs(avance) > 65 || Math.abs(cote) > 160 || sort.touches.has(ennemi)) continue;
        sort.touches.add(ennemi);
        ennemi.reculX = dx * 610;
        ennemi.reculY = dy * 610;
        ennemi.reculRestant = 350;
        ennemi.projection = 0;
        frapperParSort(scene, sort, ennemi, sort.carte.degats);
      }
      return age < 2100;
    case "Pluie de météorites":
      return avancerMeteores(scene, sort);
    case "Berserker":
      return age < sort.carte.duree;
    case "Égide":
      return age < sort.carte.duree;
    case "Trou noir":
      if (age < 3000) aspirer(scene, sort, delta, 340, 310);
      else if (!sort.impact) {
        sort.impact = age;
        explosion(scene, sort, sort, 280, sort.carte.degats);
        scene.sonCombat?.("explosion");
      }
      return age < 3800;
    case "Armée d’ombres":
      return avancerOmbres(scene, sort, delta);
    case "Arrêt du temps":
      return age < sort.carte.duree;
    case "Apocalypse":
      if (age >= 2300 && !sort.impact) detoner(scene, sort, sort.carte.degats);
      return age < 3400;
    case "Time Travel":
      return avancerTemps(scene, sort);
  }
}

function avancerActives(scene, delta) {
  // Utilise le temps de jeu, qui s’arrête pendant les menus et le tirage.
  const vitesse = vitesseRecharge(scene);
  for (const nom in scene.recharges) {
    scene.recharges[nom] = Math.max(0, scene.recharges[nom] - delta * vitesse);
  }
  afficherRecharges(scene);
  if (!scene.rembobinage && scene.tempsSurvie >= scene.prochainSouvenir) {
    memoriser(scene);
    scene.prochainSouvenir = scene.tempsSurvie + 50;
  }
  if (!scene.sorts.length) return;
  scene.rage = scene.invincible = scene.tempsFige = false;
  // Déterminer le bonus avant de calculer les dégâts évite que l’ordre des sorts change le résultat.
  for (const sort of scene.sorts) {
    if (sort.nom === "Berserker" && sort.age + delta < sort.carte.duree) scene.rage = true;
  }
  for (let i = scene.sorts.length - 1; i >= 0; i--) {
    const sort = scene.sorts[i];
    sort.age += delta;
    if (!avancerSort(scene, sort, delta)) {
      scene.sorts.splice(i, 1);
      continue;
    }
    if (sort.nom === "Égide" || sort.nom === "Time Travel") scene.invincible = true;
    if (sort.nom === "Arrêt du temps") scene.tempsFige = true;
  }
}

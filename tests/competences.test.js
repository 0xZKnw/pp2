const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("competences/gacha", "competences/competences");
const tirer = runInNewContext(source + "\ntirerCompetences");

function hasardFixe(valeur) {
  // Remplace le hasard par une valeur connue pour reproduire le tirage.
  return function () {
    // Renvoie la même valeur à chaque appel du jeu.
    return valeur;
  };
}

test("les 10 000 tickets respectent les probabilités par carte pour chaque arme", () => {
  // Contrôle la première carte sans bonus puis avec Bénédiction.
  for (const arme of ["epee", "pistolet", "minigun"]) {
    for (const bonus of [0, 1]) {
      const compte = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 10000; i++) {
        const [carte] = tirer(arme, { Bénédiction: bonus }, hasardFixe((i + 0.5) / 10000));
        compte[carte.rang]++;
      }
      assert.deepEqual(compte, bonus ? [3589, 3300, 2200, 750, 140, 21] : [3600, 3300, 2200, 750, 130, 20]);
    }
  }
});

test("Dash prolongé quitte le tirage à trois prises", () => {
  // Contrôle le plafond du dash dans les tirages rares.
  const nom = "Dash prolongé";
  for (const niveau of [2, 3, 4]) {
    const offres = new Set();
    for (let i = 0; i < 100; i++) {
      const valeurs = [0.8, i / 100];
      const cartes = tirer("epee", { [nom]: niveau }, () => valeurs.shift() ?? 0);
      offres.add(cartes[0].nom);
    }
    assert.equal(offres.has(nom), niveau < 3);
  }
});

test("le tirage est épuisé une fois tous les plafonds atteints", () => {
  // Vérifie chaque famille et la réapparition des boosts après 1 000 prises.
  const { boosts, passives, actives, capacites } = runInNewContext(source + "\n({ boosts, passives, actives, capacites })");
  const prises = {};
  for (const carte of boosts) {
    assert.ok(carte.rang >= 0 && carte.rang <= 4 && carte.gain > 0);
    prises[carte.nom] = 1000;
  }
  for (const carte of [...passives, ...actives, ...capacites]) {
    assert.ok(carte.rang >= 2 && carte.rang <= 5 && !carte.gain && carte.effet);
    prises[carte.nom] = carte.niveauMax;
  }
  const stat = tirer("epee", prises, hasardFixe(0));
  assert.equal(stat.length, 0);
});

test("les cartes de chaque famille progressent sur trois niveaux sans doublon", () => {
  // Une offre ne contient que les cartes accessibles à cette arme.
  const jeu = runInNewContext(source + "\n({ passives, capacites, regrouperCompetences, decrireEffet })");
  assert.equal(jeu.passives.length, 12);
  for (const arme of ["epee", "batte", "pistolet"]) {
    const cartes = jeu.capacites.filter(c => c.arme === arme);
    assert.equal(cartes.length, 6);
    for (const carte of [...cartes, ...jeu.passives]) {
      const textes = new Set();
      for (let niveau = 0; niveau <= 3; niveau++) {
        const niveaux = { [carte.nom]: niveau };
        const offres = jeu.regrouperCompetences(arme, niveaux).flat();
        assert.equal(offres.includes(carte), niveau < 3, carte.nom);
        if (niveau) textes.add(jeu.decrireEffet(carte, niveau));
      }
      assert.equal(textes.size, 3);
    }
    for (let i = 0; i < 500; i++) {
      const choix = tirer(arme, {});
      assert.equal(new Set(choix.map(c => c.nom)).size, 3);
      assert.ok(choix.every(c => !c.arme || c.arme === arme));
    }
  }
  const offres = jeu.regrouperCompetences("pistolet", { "Tir lointain": 1 }).flat();
  assert.ok(!offres.some(c => c.nom === "À bout portant"));
  const magnetisme = jeu.regrouperCompetences("pistolet", {})[4].find(c => c.nom === "Magnétisme");
  assert.deepEqual([...magnetisme.valeurs], [50, 40, 30]);
});

function creerScene() {
  // Prépare une partie sans navigateur pour tester les déplacements.
  const sourceJeu = source + lireScripts(
    "ennemis/bestiaire", "ennemis/vagues", "ennemis/combat",
    "ennemis/opti", "joueur/deplacements", "jeu"
  );
  const scene = {
    joueur: { x: 100, y: 100, displayWidth: 24, displayHeight: 24 },
    prairie: { width: 960, height: 540 },
    ennemis: [],
    competences: { Sprint: 1 },
    touches: {},
    tempsSurvie: 0,
    indicateurDash: {},
    rechargeDash: 4000,
    prochainDash: 0,
    dashRestant: 0,
    sons: [],
  };
  for (const touche of ["Z", "Q", "S", "D", "UP", "LEFT", "DOWN", "RIGHT", "SHIFT"]) {
    scene.touches[touche] = { isDown: false };
  }

  function touchePressee(touche) {
    // Simule une nouvelle pression de Maj pour cette image.
    return touche.isDown;
  }

  function enregistrerRecharge(losange, reste) {
    // Retient la part de recharge transmise au losange du dash.
    scene.reste = reste;
  }

  const contexte = {
    window: {},
    document: { querySelector: Object },
    Phaser: { Input: { Keyboard: { JustDown: touchePressee } } },
    enregistrerRecharge,
    sonDash: "dash",
    jouerSon(son) {
      // Retient le bruitage demandé sans lire de fichier audio.
      scene.sons.push(son);
    },
  };
  scene.update = runInNewContext(sourceJeu + "\ndessinerRecharge = enregistrerRecharge; dessinerBarreVie = Object; update", contexte);
  return scene;
}

test("Sprint conserve la distance du dash et sa recharge de quatre secondes", () => {
  // Vérifie la direction conservée et les deux côtés du délai de recharge.
  const scene = creerScene();
  scene.touches.D.isDown = true;
  scene.touches.SHIFT.isDown = true;
  scene.update(100, 50);
  assert.equal(scene.joueur.x, 150);
  scene.touches.D.isDown = false;
  scene.touches.SHIFT.isDown = false;
  scene.update(170, 70);
  assert.equal(scene.joueur.x, 220);
  scene.update(2100, 16);
  assert.equal(scene.reste, 0.5);
  scene.touches.D.isDown = true;
  scene.touches.SHIFT.isDown = true;
  scene.update(4099, 100);
  assert.equal(scene.joueur.x, 246.4);
  assert.equal(scene.prochainDash, 4100);
  scene.touches.SHIFT.isDown = false;
  scene.update(4099, 0);
  scene.touches.SHIFT.isDown = true;
  scene.update(4100, 120);
  assert.equal(scene.joueur.x, 366.4);
});

test("le personnage court à partir de 30 % de vitesse en plus", () => {
  // Une prise de Sprint ajoute 10 %. La course commence donc à la troisième.
  for (const [nombre, court] of [[0, false], [1, false], [2, false], [3, true], [4, true]]) {
    for (const touches of ["D", "Z", "SQ"]) {
      const scene = creerScene();
      scene.competences = { Sprint: nombre };
      for (const touche of touches) scene.touches[touche].isDown = true;
      scene.update(1000, 16);
      assert.equal(scene.joueur.court, court);
    }
  }
});

test("la carte continue dans les quatre directions au-delà de l’ancien écran", () => {
  // Traverse chaque ancienne limite et vérifie que la prairie reste alignée sur la carte.
  for (const [touche, x, y] of [["Q", -1100, 100], ["D", 1300, 100], ["Z", 100, -1100], ["S", 100, 1300]]) {
    const scene = creerScene();
    scene.competences = {};
    scene.touches[touche].isDown = true;
    for (let i = 0; i < 50; i++) {
      scene.update(i * 100, 100);
    }
    assert.equal(scene.joueur.x, x);
    assert.equal(scene.joueur.y, y);
    assert.equal(scene.prairie.tilePositionX, x - 480);
    assert.equal(scene.prairie.tilePositionY, y - 270);
  }
});

test("la prairie reste alignée quand on franchit un raccord ou change de fenêtre", () => {
  // Contrôle le décalage sur plusieurs répétitions de la texture, y compris à gauche du départ.
  const scene = creerScene();
  for (const taille of [360, 961, 2560]) {
    scene.prairie.width = taille;
    for (const x of [-4097, -2048, -1, 0, 2047, 2048, 4097]) {
      scene.joueur.x = x;
      scene.update(0, 16);
      const centre = scene.prairie.tilePositionX + taille / 2;
      assert.ok(Math.abs(centre - x) <= 0.5);
    }
  }
});

test("Recharge rapide et Dash prolongé fonctionnent seuls et ensemble", () => {
  // Vérifie la distance en diagonale et la date du prochain dash.
  for (const [bonus, distance, delai] of [
    [{}, 120, 4000],
    [{ "Recharge rapide": 4, "Dash prolongé": 3 }, 240, 4000 / 1.4],
    [{ "Recharge rapide": 2, "Dash prolongé": 2 }, 200, 4000 / 1.2],
    [{ "Recharge rapide": 3, "Dash prolongé": 3 }, 240, 4000 / 1.3],
    [{ "Recharge rapide": 1 }, 120, 4000 / 1.1],
    [{ "Dash prolongé": 1 }, 160, 4000],
    [{ "Recharge rapide": 1, "Dash prolongé": 1 }, 160, 4000 / 1.1],
  ]) {
    const scene = creerScene();
    scene.competences = bonus;
    scene.touches.Q.isDown = true;
    scene.touches.Z.isDown = true;
    scene.touches.SHIFT.isDown = true;
    scene.update(500, 400);
    const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
    assert.ok(Math.abs(trajet - distance) < 0.000001);
    assert.equal(scene.prochainDash, 500 + delai);
  }
});

test("une file d’ennemis repousse doucement le joueur sans se superposer", () => {
  // Un ennemi au contact fait reculer le joueur de 1,8 pixel en un dixième de seconde.
  const scene = creerScene();
  scene.ennemis = [
    { x: 124, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 150, y: 100, displayWidth: 20, displayHeight: 20 },
  ];
  scene.update(100, 100);
  assert.equal(scene.joueur.x, 98.2);
  assert.equal(scene.ennemis[0].x, 124);
  assert.equal(scene.ennemis[1].x, 146);
});

test("le dash pousse l’ennemi devant le joueur dans les quatre directions", () => {
  // Vérifie la largeur et la hauteur du personnage avec un dash en une seule image.
  for (const [touche, x, y] of [["D", 1, 0], ["Q", -1, 0], ["Z", 0, -1], ["S", 0, 1]]) {
    for (const [largeur, hauteur] of [[64, 96], [24, 24]]) {
      const scene = creerScene();
      scene.joueur.displayWidth = largeur;
      scene.joueur.displayHeight = hauteur;
      scene.competences = { "Dash prolongé": 1 };
      scene.touches[touche].isDown = true;
      scene.touches.SHIFT.isDown = true;
      scene.ennemis.push({ x: 100 + x * 90, y: 100 + y * 90, displayWidth: 20, displayHeight: 20 });
      scene.update(180, 180);
      const ecart = (x === 0 ? hauteur : largeur) / 2 + 12;
      assert.equal(scene.joueur.x, 100 + x * 160);
      assert.equal(scene.joueur.y, 100 + y * 160);
      assert.equal(scene.ennemis[0].x, scene.joueur.x + x * ecart);
      assert.equal(scene.ennemis[0].y, scene.joueur.y + y * ecart);
    }
  }
});

test("un groupe de vingt ennemis reste séparé pendant la poursuite", () => {
  // Sur main, prolonge la poursuite avec des durées d’image variables et des dashs.
  const complet = process.env.CIBLE === "main";
  const durees = [8, 16, 33, 50, 100];
  const nombreImages = complet ? 18000 : 600;
  let temps = 0;
  const scene = creerScene();
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI / 10;
    scene.ennemis.push({
      x: 100 + Math.cos(angle) * 220,
      y: 100 + Math.sin(angle) * 220,
      displayWidth: 20, displayHeight: 20,
    });
  }
  const groupe = scene.ennemis.concat(scene.joueur);
  for (let image = 0; image < nombreImages; image++) {
    const phase = image % 600;
    scene.touches.Q.isDown = phase >= 200 && phase < 400;
    scene.touches.S.isDown = phase >= 300;
    scene.touches.SHIFT.isDown = complet && image % 127 === 0;
    const delta = complet ? durees[image % durees.length] : 16;
    scene.update(temps, delta);
    temps += delta;
    for (let i = 0; i < groupe.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = groupe[i];
        const b = groupe[j];
        const ecart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        const minimum = (a.displayWidth + b.displayWidth) / 2 + 2;
        assert.ok(ecart >= minimum - 0.000001, "Contact incorrect à l’image " + image);
      }
    }
  }
});

test("la marche pousse toute une file, dans les deux ordres de parcours", () => {
  // Essaie chaque longueur de file possible à gauche et à droite du joueur.
  for (const sens of [-1, 1]) {
    for (let nombre = 1; nombre <= 20; nombre++) {
      for (const inverse of [false, true]) {
        const scene = creerScene();
        scene.competences = {};
        scene.touches.D.isDown = sens === 1;
        scene.touches.Q.isDown = sens === -1;
        for (let i = 0; i < nombre; i++) {
          scene.ennemis.push({ x: 100 + sens * (24 + i * 22), y: 100, displayWidth: 20, displayHeight: 20 });
        }
        if (inverse) {
          scene.ennemis.reverse();
        }
        scene.update(100, 100);
        assert.equal(scene.joueur.x, 100 + sens * 24);
        if (inverse) {
          scene.ennemis.reverse();
        }
        for (let i = 0; i < nombre; i++) {
          assert.equal(scene.ennemis[i].x, scene.joueur.x + sens * (24 + i * 22));
        }
      }
    }
  }
});

test("les poussées opposées s’annulent et un ennemi éloigné ne pousse pas", () => {
  // Le joueur reste au centre puis peut s’échapper vers le haut.
  const scene = creerScene();
  scene.ennemis = [
    { x: 76, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 124, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 100, y: 200, displayWidth: 20, displayHeight: 20 },
  ];
  scene.update(100, 100);
  assert.equal(scene.joueur.x, 100);
  assert.equal(scene.joueur.y, 100);
  scene.touches.Z.isDown = true;
  scene.update(200, 100);
  assert.ok(scene.joueur.y < 100);
  assert.equal(scene.ennemis[0].x, 76);
  assert.equal(scene.ennemis[1].x, 124);
});

test("Sprint donne la même vitesse en ligne droite et en diagonale", () => {
  // Compare une seconde de marche avec et sans cumul de Sprint.
  for (const [nombre, vitesse] of [[0, 240], [1, 264], [4, 336]]) {
    for (const touches of ["D", "Q", "Z", "S", "ZD", "ZQ", "SD", "SQ"]) {
      const scene = creerScene();
      scene.competences = { Sprint: nombre };
      for (const touche of touches) scene.touches[touche].isDown = true;
      scene.update(1000, 1000);
      const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
      assert.ok(Math.abs(trajet - vitesse) < 0.000001);
    }
  }
});

test("les quatre prises de Sprint deviennent progressivement plus rares", () => {
  // Le catalogue garde son rang initial pour les nouvelles parties.
  const groupes = runInNewContext(source + "\nregrouperCompetences");
  for (const Sprint of [0, 1, 2, 3, 4, 0]) {
    const rangs = groupes("epee", { Sprint, Ruée: 3 });
    const carte = rangs.flat().find(c => c.nom === "Sprint");
    assert.equal(carte?.rang, Sprint === 4 ? undefined : Sprint);
    assert.ok(!rangs.flat().some(c => c.nom === "Ruée"));
  }
});

test("Ruée accélère le dash sans changer sa distance ni sa recharge", () => {
  // Vérifie la distance à 40 ms puis à la fin du dash dans les huit directions.
  for (const [nombre, avance] of [[0, 40], [1, 46], [3, 58]]) {
    for (const touches of ["D", "Q", "Z", "S", "ZD", "ZQ", "SD", "SQ"]) {
      const scene = creerScene();
      scene.competences = { Ruée: nombre };
      for (const touche of touches) scene.touches[touche].isDown = true;
      scene.touches.SHIFT.isDown = true;
      scene.update(100, 40);
      assert.equal(scene.dashRestant, 120 - avance);
      assert.equal(scene.prochainDash, 4100);
      scene.touches.SHIFT.isDown = false;
      scene.update(180, 80);
      const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
      assert.ok(Math.abs(trajet - 120) < 0.000001);
      assert.equal(scene.dashRestant, 0);
    }
  }
});

test("le dash joue un seul son et garde sa pose jusqu’au dernier pixel", () => {
  // Maintient Maj, relâche la direction en plein dash, puis repart en marchant.
  const scene = creerScene();
  scene.touches.SHIFT.isDown = true;
  scene.update(50, 16);
  assert.deepEqual(scene.sons, []);
  scene.touches.D.isDown = true;
  scene.update(100, 50);
  assert.equal(scene.joueur.enDash, true);
  assert.deepEqual(scene.sons, ["dash"]);
  scene.touches.D.isDown = false;
  scene.update(170, 70);
  assert.equal(scene.dashRestant, 0);
  assert.equal(scene.joueur.enDash, true);
  scene.touches.D.isDown = true;
  scene.update(186, 16);
  assert.equal(scene.joueur.enDash, false);
  assert.deepEqual(scene.sons, ["dash"]);
});

test("Réflexes prolonge la protection et Seconde vie ne sauve qu’une fois", () => {
  // Inflige deux coups mortels séparés par la durée de protection.
  const frapper = runInNewContext(source + lireScripts("ennemis/combat") + "\ninfligerDegatsJoueur");
  const scene = { competences: { Réflexes: 1, "Seconde vie": 1 } };
  const joueur = { x: 0, y: 0, pv: 15, pvMax: 120 };
  frapper(joueur, 15, 0, 0, 100, scene);
  assert.deepEqual([joueur.pv, joueur.prochainDegat], [30, 700]);
  frapper(joueur, 150, 0, 0, 1100, scene);
  assert.equal(joueur.pv, 0);
});

test("Bastion absorbe les dégâts après Carapace et se recharge après 12 s", () => {
  // Un nouveau coup réinitialise le délai.
  const jeu = runInNewContext(source + lireScripts("ennemis/combat") + "\n({avancerPassifs,infligerDegatsJoueur})");
  const joueur = { pv: 100, pvMax: 100 };
  const scene = { competences: { Carapace: 3, Bastion: 2 }, joueur };
  jeu.avancerPassifs(scene, 12000);
  assert.equal(joueur.bouclier, 20);
  jeu.infligerDegatsJoueur(joueur, 50, 0, 0, 0, scene);
  assert.equal(joueur.pv, 76);
  jeu.avancerPassifs(scene, 11999);
  assert.equal(joueur.bouclier, 0);
});

test("Chronos ralentit les projectiles et se cumule avec Givre après une immobilisation", () => {
  // Suit une cible pendant la fin de Balle lourde, puis de Givre.
  const scene = creerScene();
  scene.competences = { Chronos: 3 };
  scene.joueur.tempsChronos = 15000;
  const cible = { x: 500, y: 100, displayWidth: 20, displayHeight: 20, vitesse: 100,
    arretRestant: 400, givreRestant: 2000 };
  const tir = { x: 900, y: 100, vx: -100, vy: 0, displayWidth: 8, displayHeight: 8, distanceParcourue: 0 };
  scene.ennemis = [cible];
  scene.projectiles = [tir];
  scene.update(400, 400);
  assert.deepEqual([cible.x, tir.x], [500, 880]);
  scene.update(2000, 1600);
  assert.deepEqual([cible.x, tir.x], [460, 800]);
  scene.update(3000, 1000);
  assert.deepEqual([cible.x, tir.x], [410, 750]);
});

test("Élan accélère la sortie du dash et Esquive protège ses premières millisecondes", () => {
  // Pousse un ennemi pendant deux images puis subit le contact dès l’arrêt.
  const scene = creerScene();
  scene.competences = { Élan: 1, Esquive: 1 };
  Object.assign(scene.joueur, { pv: 90, pvMax: 100, prochainDegat: 0 });
  scene.ennemis = [{ x: 124, y: 100, displayWidth: 20, displayHeight: 20 }];
  scene.touches.D.isDown = true;
  scene.touches.SHIFT.isDown = true;
  scene.update(60, 60);
  assert.equal(scene.joueur.pv, 90);
  scene.touches.SHIFT.isDown = false;
  scene.update(120, 60);
  assert.equal(scene.joueur.pv, 90);
  assert.ok(scene.joueur.finElan > scene.tempsSurvie);
  scene.update(150, 30);
  assert.equal(scene.joueur.pv, 80);
});

test("chaque compétence a une icône distincte dans la planche de 24 px", () => {
  // Contrôle toutes les cases et les dimensions réelles du PNG.
  const png = readFileSync("assets/images/rouleaux.png");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [240, 168]);
  const cartes = runInNewContext(source + "\ncatalogue");
  const indices = new Set();
  for (const carte of cartes) {
    assert.ok(Number.isInteger(carte.icone) && carte.icone >= 0 && carte.icone < 65);
    indices.add(carte.icone);
  }
  assert.equal(indices.size, 58);
  assert.ok(!cartes.some(carte => carte.nom === "Grande lame"));
  assert.equal(cartes.length, indices.size);
});

test("les cartes affichent leur catégorie et leur arme liée, sans symbole décoratif", () => {
  // Vérifie les libellés du choix : catégorie gacha d'abord, arme liée seulement quand il y en a une.
  const { familleCarte, lienCarte, catalogue } = runInNewContext(source + "\n({ familleCarte, lienCarte, catalogue })");
  const parNom = new Map(catalogue.map((carte) => [carte.nom, carte]));
  assert.equal(familleCarte(parNom.get("Sprint")), "Statistiques");
  assert.equal(lienCarte(parNom.get("Sprint")), "");
  assert.equal(familleCarte(parNom.get("Encerclement")), "Capacités d'armes");
  assert.equal(lienCarte(parNom.get("Encerclement")), "Batte");
  assert.equal(familleCarte(parNom.get("Onde de choc")), "Capacités d'armes");
  assert.equal(lienCarte(parNom.get("Onde de choc")), "Épée");
  assert.equal(familleCarte(parNom.get("Réflexes")), "Statistiques");
  assert.equal(familleCarte({ id: "pistolet", nom: "Pistolet" }), "Arme");
  for (const carte of catalogue) {
    assert.ok(!familleCarte(carte).includes("∞"), carte.nom);
  }
});

test("une carte plus rare finit toujours après une carte moins rare", () => {
  // Compare les durées des six rangs en tenant compte du décalage entre les trois colonnes.
  const durees = runInNewContext(lireScripts("competences/tirage") + "\ndureesTirage");
  assert.equal(durees.length, 6);
  assert.ok(durees[0] > 0 && durees[0] + 170 <= 400);
  for (let rang = 1; rang < durees.length; rang++) {
    assert.ok(durees[rang - 1] + 170 < durees[rang]);
  }
});

test("les trois rouleaux freinent sans reculer et arrivent exactement sur la carte tirée", () => {
  // Vérifie chaque milliseconde des six durées pour les trois emplacements.
  const { positionRouleau, dureesTirage } = runInNewContext(
    lireScripts("competences/tirage") + "\n({ positionRouleau, dureesTirage })"
  );
  for (const base of dureesTirage) {
    const crans = Math.ceil(base / 82);
    for (const decalage of [0, 85, 170]) {
      const duree = base + decalage;
      let avant = positionRouleau(crans, 0);
      assert.equal(avant, crans);
      let vitesse = Infinity;
      for (let t = 1; t <= duree; t++) {
        const position = positionRouleau(crans, t / duree);
        assert.ok(position >= 0 && position < avant);
        assert.ok(avant - position <= vitesse + 1e-10);
        vitesse = avant - position;
        avant = position;
      }
      assert.equal(avant, 0);
    }
  }
});

test("chaque arme possédée débloque ses six capacités dans le même tirage", () => {
  // Compare les quatre inventaires possibles avec l’épée de départ.
  const capacites = runInNewContext(source + "\ncapacites");
  for (const armes of [["epee"], ["epee", "pistolet"], ["epee", "minigun"], ["epee", "pistolet", "minigun"]]) {
    const vues = new Set();
    for (const rang of [0.8, 0.96, 0.997, 0.9999]) {
      for (let i = 0; i < 100; i++) {
        const valeurs = [rang, i / 100, rang, 0, rang, 0];
        const cartes = tirer(armes, {}, () => valeurs.shift());
        for (const carte of cartes) {
          if (carte.categorie === "capaciteArme") vues.add(carte.nom);
        }
      }
    }
    const attendues = capacites.filter(carte => armes.includes(carte.arme));
    assert.deepEqual(vues, new Set(attendues.map(carte => carte.nom)));
  }
});

test("les cartes décrivent chaque gain et le cumul exact des boosts", () => {
  // Vérifie le texte final du tirage et le cumul affiché dans l’inventaire.
  const { catalogue, decrireEffet } = runInNewContext(source + "\n({ catalogue, decrireEffet })");
  for (const carte of catalogue) {
    const description = decrireEffet(carte, 1);
    assert.ok(description.length > 10);
    assert.doesNotMatch(description, /undefined|NaN|\{n\}/);
    if (carte.gain) assert.ok(decrireEffet(carte, 3).includes(String(carte.gain * 3)), carte.nom);
    if (carte.recharge) assert.ok(description.includes(carte.recharge + " s"));
  }
});

test("chaque carte résume son effet en une phrase courte à tous ses niveaux", () => {
  // Le choix montre cette phrase sous le nom. L’effet complet reste dans l’inventaire.
  const { catalogue, resumerEffet } = runInNewContext(source + "\n({ catalogue, resumerEffet })");
  for (const carte of catalogue) {
    for (let niveau = 1; niveau <= (carte.gain ? 1 : 3); niveau++) {
      const phrase = resumerEffet(carte, niveau);
      assert.ok(phrase.length > 5 && phrase.length <= 42, carte.nom + " : " + phrase);
      assert.doesNotMatch(phrase, /undefined|NaN|[{}.]$|\{/, carte.nom + " : " + phrase);
    }
  }
});

test("les huit touches de direction se combinent sans doubler la vitesse", () => {
  // Un bit par touche donne les 256 claviers possibles, y compris les oppositions.
  const noms = ["Z", "UP", "S", "DOWN", "Q", "LEFT", "D", "RIGHT"];
  const scene = creerScene();
  scene.competences = {};
  for (let masque = 0; masque < 256; masque++) {
    for (let i = 0; i < noms.length; i++) {
      scene.touches[noms[i]].isDown = Boolean(masque & (1 << i));
    }
    const x = Number(Boolean(masque & 192)) - Number(Boolean(masque & 48));
    const y = Number(Boolean(masque & 12)) - Number(Boolean(masque & 3));
    scene.joueur.x = 0;
    scene.joueur.y = 0;
    scene.update(100 * masque, 100);
    assert.equal(Math.sign(scene.joueur.x), x);
    assert.equal(Math.sign(scene.joueur.y), y);
    const distance = Math.hypot(scene.joueur.x, scene.joueur.y);
    assert.ok(Math.abs(distance - (x || y ? 24 : 0)) < 1e-9);
  }
});

test("deux tirages consécutifs varient même avec un hasard constant", () => {
  // Les trois cartes communes viennent de sortir, le jeu renouvelle les propositions.
  const { creerEtatGacha, noterOffreGacha } = runInNewContext(source + "\n({ creerEtatGacha, noterOffreGacha })");
  const etat = creerEtatGacha();
  const premier = tirer("epee", {}, hasardFixe(0), etat);
  noterOffreGacha(etat, premier);
  const suivant = tirer("epee", { Sprint: 1 }, hasardFixe(0), etat);
  assert.equal(suivant.length, 3);
  assert.ok(suivant.every(carte => !etat.derniereOffre.includes(carte.nom)));
  assert.ok(suivant.some(carte => !carte.gain));
  assert.deepEqual(Array.from(creerEtatGacha().derniereOffre), []);
});

test("chaque bonus plafonné disparaît dès sa dernière prise", () => {
  // Les limites s’appliquent à toutes les familles d’armes.
  const { boosts, regrouperCompetences } = runInNewContext(source + "\n({ boosts, regrouperCompetences })");
  for (const carte of boosts) {
    if (!carte.niveauMax) continue;
    for (const decalage of [-1, 0, 1]) {
      const niveaux = { [carte.nom]: carte.niveauMax + decalage };
      const choix = regrouperCompetences(["epee", "pistolet", "minigun"], niveaux).flat();
      assert.equal(choix.some(c => c.nom === carte.nom), decalage < 0, carte.nom);
    }
  }
});

test("les 13 actives progressent à rareté constante et quittent les tirages au niveau 3", () => {
  // Vérifie chaque palier et son texte à partir du catalogue utilisé en partie.
  const jeu = runInNewContext(source + "\n({actives, activeAuNiveau, regrouperCompetences, decrireEffet})");
  assert.equal(jeu.actives.length, 13);
  for (const carte of jeu.actives) {
    const descriptions = new Set();
    let precedente;
    for (let niveau = 1; niveau <= 3; niveau++) {
      const groupes = jeu.regrouperCompetences("epee", { [carte.nom]: niveau - 1 });
      assert.ok(groupes[carte.rang].includes(carte), carte.nom);
      const active = jeu.activeAuNiveau(carte, niveau);
      for (const stat of Object.keys(carte.paliers)) {
        assert.ok(active[stat] > (precedente?.[stat] ?? 0), carte.nom + " " + stat);
      }
      descriptions.add(jeu.decrireEffet(carte, niveau));
      precedente = active;
    }
    assert.equal(descriptions.size, 3, carte.nom);
    const pool = jeu.regrouperCompetences("epee", { [carte.nom]: 3 }).flat();
    assert.ok(!pool.some(c => c.nom === carte.nom), carte.nom);
  }
});

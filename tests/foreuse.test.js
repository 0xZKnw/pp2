const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

// Garde les règles du combat et remplace uniquement les dessins et les particules.
const source = lireScripts("ennemis/bestiaire", "ennemis/vagues", "ennemis/combat", "boss/boss", "boss/foreuse");
const jeu = runInNewContext(source + `
  semerTerre = gerbeTerre = couronneTerre = dessinerAttaqueForeuse = placerSurChenilles = Object;
  ({ imageCap, tournerVers, preparerAttaqueForeuse, avancerAttaqueForeuse, dureePhaseForeuse, blesserEnnemi,
    degagerJoueurForeuse, choisirAttaqueForeuse, viserForeuse, FOREUSE_REPRISES, PLONGEE_RAYON, RUEE_DEMI_LARGEUR,
    ROCHER_RAYON, ROCHER_MECHE })`, { animerCercle: Object });

function rencontre(type, joueurX, joueurY, options = {}) {
  // Place la machine en (0, 0) et prépare l’attaque demandée vers le joueur.
  const joueur = { x: joueurX, y: joueurY, pv: 1000, prochainDegat: 0, displayWidth: 64, displayHeight: 96 };
  const projectiles = [];
  const foreuse = {
    x: 0, y: 0, displayWidth: 180, displayHeight: 150, estBoss: true, foreuse: true, solide: true, pv: 2100, pvMax: 2100,
    phase2: Boolean(options.phase2), cap: 0, sprite: { setVisible: Object },
    dernieresAttaques: [],
  };
  const scene = {
    joueur, projectiles, boss: foreuse, ennemis: [foreuse], competences: {}, sonCombat: Object,
    vague: { numero: options.vague || 15, miniBoss: true }, cameras: { main: { shake: Object, flash: Object } },
    tweens: { add: Object },
    add: {
      image(x, y, image) {
        // Garde la position et l’image du projectile sans créer d’objet Phaser.
        const foret = { x, y, image };
        foret.setDepth = foret.setRotation = foret.setScale = () => foret;
        return foret;
      },
    },
  };
  jeu.preparerAttaqueForeuse(scene, foreuse, type, options.motif || "eventail");
  foreuse.attaque.reprises = options.reprises || 0;
  // Une durée fixe remplace le tirage, pour que la machine ait toujours le temps d’atteindre le joueur.
  foreuse.attaque.poursuite = 1500;
  return { scene, joueur, foreuse };
}

test("chaque combat tire un boss de son époque, même si le précédent était identique", () => {
  // Parcourt les probabilités par pas de 1 % pour les deux types de combat.
  const lancer = runInNewContext(source + `
    demarrerForeuse = () => "foreuse";
    demarrerColosse = () => "colosse";
    var demarrerStanley = () => "stanley";
    var demarrerSpinosaure = () => "spinosaure";
    var demarrerChevalier = () => "chevalier";
    var demarrerAlpha = () => "mammouth";
    retirerEnnemisSansXp = scene => { scene.ennemis.length = 0; };
    (scene, valeur) => {
      Math.random = () => valeur;
      return demarrerBoss(scene);
    }`);
  const tous = { stanley: 20, mammouth: 20, foreuse: 20, colosse: 20, chevalier: 20 };
  const repartition = {
    moderne: { stanley: 100 }, prehistoire: { mammouth: 100 }, "moyen-age": { chevalier: 100 },
    industrie: { foreuse: 50, colosse: 50 }, antiquite: tous, jurassique: { spinosaure: 100 },
  };
  for (const [epoque, attendu] of Object.entries(repartition)) {
    const scene = {};
    for (const numero of [5, 10]) {
      scene.vague = { numero, epoque, boss: numero === 10, miniBoss: numero === 5 };
      const passages = {};
      for (let i = 0; i < 100; i++) {
        scene.ennemis = ["survivant"];
        const nom = lancer(scene, i / 100);
        passages[nom] = (passages[nom] || 0) + 1;
        assert.equal(scene.ennemis.length, 0);
      }
      assert.deepEqual(passages, attendu);
    }
  }
});

test("la démo met la première vague de côté puis lance la Foreuse", () => {
  // Garde les espèces déjà entrées pour les rendre après la victoire.
  const lancer = runInNewContext(source + `
    demarrerForeuse = () => "foreuse";
    retirerEnnemisSansXp = scene => { scene.ennemis.length = 0; };
    demarrerBoss`);
  const scene = { bossDemo: true, vague: { numero: 1, restants: ["rat"] }, ennemis: [{ espece: "pigeon" }] };
  assert.equal(lancer(scene), "foreuse");
  assert.deepEqual(scene.vague.restants, ["rat", "pigeon"]);
  assert.equal(scene.ennemis.length, 0);
});

test("les neuf vues suivent les 360 directions à moins de 12 degrés près", () => {
  // Recalcule la direction montrée par la vue choisie, retournée ou non.
  for (let degres = 0; degres < 360; degres++) {
    const cap = degres * Math.PI / 180;
    const vue = jeu.imageCap(cap);
    assert.ok(vue.ligne >= 0 && vue.ligne <= 8);
    const inclinaison = (vue.ligne * 22.5 - 90) * Math.PI / 180;
    const x = Math.cos(inclinaison) * (vue.retournee ? -1 : 1);
    const accord = x * Math.cos(cap) + Math.sin(inclinaison) * Math.sin(cap);
    assert.ok(accord > Math.cos(12 * Math.PI / 180), "angle " + degres);
  }
});

test("la machine tourne par le côté le plus court", () => {
  // Passe de 170 à -170 degrés : 20 degrés suffisent, sans repasser par zéro.
  const depart = 170 * Math.PI / 180;
  const cible = -170 * Math.PI / 180;
  assert.ok(jeu.tournerVers(depart, cible, 0.1) > depart);
  assert.equal(jeu.tournerVers(depart, cible, 1), cible);
});

test("la ruée blesse une fois dans le couloir annoncé, à toutes les cadences", () => {
  // Essaie des images courtes et très longues, dans le couloir, sur son bord, à côté et derrière.
  for (const phase2 of [false, true]) {
    for (const pas of [1, 16, 100, 3000]) {
      for (const [x, y, touche] of [[300, 0, true], [755, 0, true], [765, 0, false], [300, 69, true], [300, 71, false], [-40, 0, false]]) {
        const { scene, joueur, foreuse } = rencontre("ruee", 300, 0, { phase2 });
        Object.assign(joueur, { x, y });
        for (let temps = 0; temps < 3000 && foreuse.attaque; temps += pas) {
          jeu.avancerAttaqueForeuse(scene, foreuse, pas, 1000 + temps);
        }
        assert.equal(joueur.pv, touche ? 969 : 1000, [phase2, pas, x, y].join(" "));
        assert.ok(Math.abs(foreuse.x - 640) < 0.001);
        assert.ok(foreuse.solide);
      }
    }
  }
});

test("la ruée ne blesse personne pendant son annonce", () => {
  // Laisse le joueur immobile devant la mèche jusqu’à la dernière milliseconde.
  const { scene, joueur, foreuse } = rencontre("ruee", 150, 0);
  jeu.avancerAttaqueForeuse(scene, foreuse, 899, 1000);
  assert.equal(foreuse.attaque.phase, "annonce");
  assert.equal(joueur.pv, 1000);
});

test("sous terre, la Foreuse ne peut pas être touchée et ressort au centre du cercle", () => {
  // Frappe à chaque phase de la plongée avec la vraie fonction de dégâts.
  const toucher = runInNewContext(source + "\nencaisserCoupBoss = Object; blesserEnnemi", { multiplicateurJoueur: () => 1 });
  const { scene, joueur, foreuse } = rencontre("plongee", 300, 40);
  const protections = {};
  for (let temps = 0; foreuse.attaque; temps += 16) {
    const avant = foreuse.pv;
    toucher(foreuse, 1, scene);
    protections[foreuse.attaque.phase] = foreuse.pv === avant;
    if (foreuse.attaque.phase === "verrou") assert.ok(Math.hypot(foreuse.x - 300, foreuse.y - 40) < 0.001);
    jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000 + temps);
  }
  assert.deepEqual(protections, { annonce: false, poursuite: true, verrou: true, sortie: true, retour: false });
  // 28 dégâts à la première apparition du Colosse, 20 % de plus dix vagues après.
  assert.equal(joueur.pv, 1000 - 34);
  assert.ok(foreuse.solide && !foreuse.sousTerre);
});

test("la marche suffit pour quitter le cercle de sortie, même en surchauffe", () => {
  // À 240 pixels par seconde, partir du centre dès l’annonce doit mener hors du rayon.
  for (const phase2 of [false, true]) {
    const duree = jeu.dureePhaseForeuse({ phase2 }, { type: "plongee", phase: "verrou" });
    assert.ok(240 * duree / 1000 > jeu.PLONGEE_RAYON);
    const { scene, joueur, foreuse } = rencontre("plongee", 200, 0, { phase2 });
    for (let temps = 0; foreuse.attaque; temps += 16) {
      if (foreuse.attaque.phase === "verrou") joueur.x += 240 * 16 / 1000;
      jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000 + temps);
    }
    assert.equal(joueur.pv, 1000);
  }
});

test("le tir lance trois mèches, puis cinq en surchauffe, sur les lignes annoncées", () => {
  // Vérifie le nombre, l’image, la direction centrale et la longue portée.
  for (const [phase2, nombre, image] of [[false, 3, "foret"], [true, 5, "foret-surchauffe"]]) {
    const { scene, foreuse } = rencontre("forets", 0, 400, { phase2 });
    const annoncees = foreuse.attaque.directions.slice();
    while (foreuse.attaque) jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
    assert.equal(scene.projectiles.length, nombre);
    for (let i = 0; i < nombre; i++) {
      const foret = scene.projectiles[i];
      assert.equal(foret.image, image);
      assert.ok(Math.abs(foret.vx - annoncees[i].x * 430) < 0.001 && Math.abs(foret.vy - annoncees[i].y * 430) < 0.001);
      assert.deepEqual([foret.portee, foret.degats, foret.vapeurBoss], [1000, 17, true]);
    }
    assert.ok(Math.abs(scene.projectiles[(nombre - 1) / 2].vx) < 0.001);
  }
});

test("la rafale et la couronne changent la forme du tir", () => {
  // La rafale vise de nouveau le joueur avant chaque mèche. La couronne couvre régulièrement tout le tour.
  const { scene, joueur, foreuse } = rencontre("forets", 400, 0, { motif: "rafale", reprises: 2 });
  for (const [x, y] of [[0, 400], [-400, 0]]) {
    const avant = scene.projectiles.length;
    Object.assign(joueur, { x, y });
    while (scene.projectiles.length === avant) jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
    while (foreuse.attaque.phase === "actif") jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
  }
  while (foreuse.attaque) jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
  assert.deepEqual(scene.projectiles.map(tir => [Math.round(tir.vx), Math.round(tir.vy)]), [[430, 0], [0, 430], [-430, 0]]);
  for (const [phase2, nombre] of [[false, 8], [true, 10]]) {
    const couronne = rencontre("forets", 400, 0, { motif: "couronne", phase2 }).foreuse.attaque.directions;
    assert.equal(couronne.length, nombre);
    for (let i = 1; i < nombre; i++) {
      const produit = couronne[i].x * couronne[i - 1].x + couronne[i].y * couronne[i - 1].y;
      assert.ok(Math.abs(Math.acos(produit) - 2 * Math.PI / nombre) < 0.000001);
    }
  }
});

test("le tirage ne répète jamais la dernière attaque et ne suit aucun cycle", () => {
  // Relève 4 000 tirages près et loin, puis vérifie que chaque attaque peut suivre les trois autres.
  for (const distance of [200, 800]) {
    const boss = { dernieresAttaques: [] };
    const nombre = {};
    const suites = new Set();
    for (let i = 0; i < 4000; i++) {
      const type = jeu.choisirAttaqueForeuse(boss, distance);
      const derniere = boss.dernieresAttaques[0];
      assert.notEqual(type, derniere);
      if (derniere) suites.add(derniere + ">" + type);
      nombre[type] = (nombre[type] || 0) + 1;
      boss.dernieresAttaques = [type, derniere];
    }
    assert.equal(suites.size, 12);
    for (const type of ["ruee", "plongee", "forets", "eboulement"]) assert.ok(nombre[type] > 500, type);
  }
});

test("une attaque répétée vise la nouvelle position et laisse le temps de s’écarter", () => {
  // Déplace le joueur pendant la première ruée, puis lit l’annonce suivante.
  const { scene, joueur, foreuse } = rencontre("ruee", 300, 0, { phase2: true, reprises: 1 });
  while (!foreuse.attaque.reprise) {
    Object.assign(joueur, { x: 640, y: 500 });
    jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
  }
  assert.equal(foreuse.attaque.phase, "annonce");
  assert.ok(Math.abs(foreuse.attaque.angle - Math.PI / 2) < 0.1);
  assert.ok(foreuse.solide && !foreuse.sousTerre && !foreuse.attaque.touche);
  assert.ok(240 * jeu.dureePhaseForeuse(foreuse, foreuse.attaque) / 1000 > 1.5 * jeu.RUEE_DEMI_LARGEUR);
  while (foreuse.attaque) jeu.avancerAttaqueForeuse(scene, foreuse, 16, 1000);
  assert.ok(foreuse.y > 600);
});

test("l’éboulement touche un joueur immobile et laisse le temps de marcher hors d’un cercle", () => {
  // Un cercle laisse 900 ms, donc bien plus que le temps de marcher jusqu’à son bord.
  assert.ok(240 * jeu.ROCHER_MECHE / 1000 > 2.5 * jeu.ROCHER_RAYON);
  for (const [phase2, nombre] of [[false, 6], [true, 9]]) {
    for (const pas of [16, 100, 5000]) {
      const { scene, joueur, foreuse } = rencontre("eboulement", 300, 0, { phase2 });
      const attaque = foreuse.attaque;
      while (foreuse.attaque) jeu.avancerAttaqueForeuse(scene, foreuse, pas, 1000);
      assert.equal(attaque.rochers.length, nombre);
      assert.ok(attaque.rochers.every(rocher => rocher.tombe));
      assert.equal(joueur.pv, 1000 - 22);
    }
  }
});

test("un joueur pris sous la machine glisse vers le bord le plus proche", () => {
  // Part du centre décalé de chaque côté et vérifie la sortie complète.
  for (const [x, y, axe, sens] of [[60, 0, "x", 1], [-60, 0, "x", -1], [0, 60, "y", 1], [0, -60, "y", -1]]) {
    const { scene, joueur, foreuse } = rencontre("ruee", 300, 0);
    Object.assign(joueur, { x, y });
    for (let i = 0; i < 60; i++) jeu.degagerJoueurForeuse(scene, foreuse, 16);
    assert.equal(joueur[axe], sens * (axe === "x" ? 124 : 125));
  }
});

test("chaque étape possède ses images et chaque bruitage son fichier WAV", () => {
  // Lit les dimensions dans les PNG et relie sons.js à index.html.
  for (const [image, largeur, hauteur] of [["foreuse", 1408, 2112], ["foreuse-surchauffe", 1408, 2112],
    ["foret", 384, 48], ["foret-surchauffe", 384, 48], ["meche-foreuse-surchauffe", 768, 96]]) {
    const png = readFileSync("assets/images/" + image + ".png");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [largeur, hauteur]);
  }
  const page = readFileSync("index.html", "utf8");
  const sons = lireScripts("sons");
  const demandes = new Set(lireScripts("boss/foreuse").match(/foreuse(?=[A-Z])\w+(?=")/g));
  assert.equal(demandes.size, 10);
  for (const nom of demandes) {
    const id = "foreuse-" + nom.slice(7).toLowerCase();
    assert.ok(sons.includes(nom + ': document.getElementById("' + id + '")'));
    assert.ok(page.includes('id="' + id + '" src="assets/audio/' + id + '.wav"'));
    assert.equal(readFileSync("assets/audio/" + id + ".wav").toString("latin1", 0, 4), "RIFF");
  }
});

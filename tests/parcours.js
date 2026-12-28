// Chrome ouvre directement index.html. Le canal de débogage reste local au processus.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { setTimeout: attendre } = require("node:timers/promises");

const profil = mkdtempSync(join(tmpdir(), "survecrasement-"));
const chrome = spawn(process.env.CHROME || "google-chrome", [
  "--headless", "--disable-gpu", "--no-first-run", "--mute-audio", "--remote-debugging-pipe",
  "--user-data-dir=" + profil, "about:blank",
], { stdio: ["ignore", "ignore", "inherit", "pipe", "pipe"] });

let sessionId;
let numero = 0;
let tampon = "";
const reponses = new Map();
const erreurs = [];

chrome.stdio[4].setEncoding("utf8");
chrome.stdio[4].on("data", (texte) => {
  // Chrome peut livrer plusieurs réponses ou une partie de réponse à la fois.
  tampon += texte;
  const messages = tampon.split("\0");
  tampon = messages.pop();
  for (const message of messages) {
    const resultat = JSON.parse(message);
    if (resultat.method === "Runtime.exceptionThrown") {
      erreurs.push(resultat.params.exceptionDetails);
    }
    if (reponses.has(resultat.id)) {
      reponses.get(resultat.id)(resultat);
      reponses.delete(resultat.id);
    }
  }
});

async function envoyer(method, params = {}) {
  // Associe chaque commande à sa réponse grâce à un numéro unique.
  const id = ++numero;
  const reponse = await new Promise((resolve) => {
    // Mémorise le destinataire avant d’envoyer la commande à Chrome.
    reponses.set(id, resolve);
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
  assert.ifError(reponse.error);
  return reponse.result;
}

async function lire(expression) {
  // Exécute une action ou lit une valeur dans la vraie page du jeu.
  const resultat = await envoyer("Runtime.evaluate", { expression, returnByValue: true });
  assert.ifError(resultat.exceptionDetails);
  return resultat.result.value;
}

// Nombre d’images de jeu calculées pour chaque image affichée.
let vitesse = 1;

async function accelerer(facteur) {
  // Calcule des images de jeu en plus entre deux affichages. Chacune garde sa durée normale :
  // les collisions et les attaques suivent donc les mêmes règles qu’à vitesse réelle.
  vitesse = facteur;
  await lire(`{
    const { game } = partieTest;
    window.vitesseJeu = ${facteur};
    if (!window.pasNormal) {
      const rendu = game.scene.render;
      let avance = 0;
      window.pasNormal = game.loop.callback;
      game.loop.callback = (temps, delta) => {
        // Le menu, la pause et les tirages gardent leur rythme réel.
        game.scene.render = () => {};
        // Sur une machine lente, une image ne dépasse pas un dixième de seconde de jeu,
        // pour ne jamais sauter une étape courte entre deux vérifications.
        for (let i = 1; i < vitesseJeu && (i + 1) * delta <= 100 && partieTest.scene.isActive(); i++) {
          pasNormal(temps + avance, delta);
          avance += delta;
        }
        game.scene.render = rendu;
        pasNormal(temps + avance, delta);
      };
    }
    true;
  }`);
}

async function verifier(expression) {
  // Attend que Phaser ait terminé la transition, avec une limite de dix secondes.
  for (let essai = 0; essai < 100 * vitesse; essai++) {
    assert.deepEqual(erreurs, []);
    if (await lire(expression)) {
      return;
    }
    await attendre(100 / vitesse);
  }
  assert.fail("État attendu dans Chrome : " + expression);
}

async function clic(id) {
  // Les combats individuels se lancent depuis leur propre écran.
  if (id.endsWith("-demo")) await clic("ouvrir-tests-boss");
  const bouton = 'document.getElementById("' + id + '")';
  await verifier(bouton + '?.offsetWidth && !' + bouton + '.disabled');
  await lire(bouton + '.click()');
}

async function verifierEpee() {
  // Immobilise deux ennemis hors de portée et change la cible sans toucher à la souris.
  await verifier('partieTest.epee.texture.key === "epee" && partieTest.epee.width === 58');
  await lire(`partieTest.prochainSpawnEnnemi = Infinity;
    for (const ennemi of partieTest.ennemis.splice(2)) {
      ennemi.destroy();
    }
    window.ciblesTest = partieTest.ennemis;
    ciblesTest[0].setPosition(0, -700);
    ciblesTest[1].setPosition(800, 0);
    ciblesTest[0].vitesse = 0;
    ciblesTest[1].vitesse = 0;`);
  await verifier('partieTest.visee < 0 && partieTest.epee.depth < partieTest.joueur.depth');
  assert.ok(await lire('partieTest.prairie.depth < partieTest.trace.depth && partieTest.trace.depth < partieTest.epee.depth'));
  await lire('ciblesTest[1].x = 650');
  await verifier('partieTest.visee === 0 && partieTest.epee.depth > partieTest.joueur.depth');
  await lire('partieTest.competences["Lame jumelle"] = 1');
  await verifier('partieTest.lameJumelle?.visible');
  await verifier('partieTest.epee.visible && partieTest.lameJumelle.visible');
  await lire('delete partieTest.competences["Lame jumelle"]; partieTest.lameJumelle.destroy(); partieTest.lameJumelle = null');
  // La main tient la lame à 28 pixels de l’épaule et les trois coups ouvrent leurs entailles.
  await verifier('partieTest.corpsJoueur.visible && !partieTest.joueur.visible && partieTest.bras.visible && partieTest.secondBras.visible && partieTest.secondBras.texture.key === "joueur-second-bras" && Math.abs(Math.hypot(partieTest.epee.x - partieTest.bras.x, partieTest.epee.y - partieTest.bras.y) - 28) < 0.001');
  for (const coup of [0, 1, 2]) {
    await verifier(`partieTest.coupCombo === ${coup} && partieTest.entailles.some(entaille => entaille.visible)`);
  }
  await lire('window.sensInitial = partieTest.sensCoup');
  await verifier('partieTest.sensCoup !== window.sensInitial');

  await lire(`{
    const scene = partieTest;
    creerEnnemi(scene, colosse, 76, 0);
    const cible = scene.ennemis.at(-1);
    cible.vitesse = 0;
    cible.porteeTir = 0;
    window.chocTest = null;
    function observerChoc() {
      // Capture le premier contact avant que le flash disparaisse entre deux lectures de Chrome.
      const flash = scene.flashs.find(f => f.cible === cible.sprite);
      if (!flash?.image.visible) return;
      const reduit = scene.decors.mouvementReduit.matches;
      window.chocTest = [
        cible.pvMax - cible.pv, flash.image.width === cible.sprite.frame.cutWidth,
        scene.impacts.some(choc => choc.id === "epee"),
        reduit ? scene.arretImpact === 0 : scene.arretImpact > 0,
        scene.cameras.main.shakeEffect.isRunning === !reduit,
      ];
      scene.events.off("postupdate", observerChoc);
      scene.ennemis.splice(scene.ennemis.indexOf(cible), 1);
      cible.destroy();
    }
    scene.events.on("postupdate", observerChoc);
    true;
  }`);
  await verifier('window.chocTest && partieTest.flashs.every(f => !f.image.visible) && !partieTest.arretImpact');
  assert.deepEqual(await lire('chocTest'), [30, true, true, true, true]);
  await verifier('sonsCombat.lame.currentTime > 0 && !sonsCombat.lame.error && sonsCombat.lame.playbackRate === 1');
  await verifier('sonsCombat.impact.currentTime > 0 && !sonsCombat.impact.error');

  const impacts = await lire(`(() => {
    // Compare deux coups sur une cible résistante avec des tirs devant et derrière.
    const cible = partieTest.add.rectangle(70, 0, 20, 20);
    cible.pv = 100;
    const test = {
      joueur: { x: 0, y: 0 }, visee: 0, ennemis: [cible], competences: {},
      projectiles: [partieTest.add.rectangle(70, 0, 10, 10),
        partieTest.add.rectangle(-70, 0, 10, 10), partieTest.add.rectangle(80, 0, 10, 10)],
    };
    toucherEnnemis(test, -1, 1);
    const bilan = [cible.pv, test.projectiles.length, cible.reculX];
    test.coupLame = 1;
    test.competences = { Puissance: 3 };
    toucherEnnemis(test, -1, 1);
    bilan.push(cible.pv, test.projectiles.length, test.projectiles[1].x, cible.reculX, cible.reculY, cible.reculRestant);
    for (let niveau = 2; niveau <= 3; niveau++) {
      cible.pv = 100;
      test.coupLame++;
      test.competences.Puissance = niveau;
      toucherEnnemis(test, -1, 1);
      bilan.push(cible.reculX);
    }
    cible.destroy();
    test.ennemis = [];
    for (const tir of test.projectiles) tir.destroy();
    return bilan;
  })()`);
  assert.deepEqual(impacts, [70, 3, 240, 35, 3, -70, 240, 0, 180, 240, 240]);

  const pointe = await lire(`(() => {
    // Mesure la pointe sur le dessin Phaser puis place une cible juste au bord de chaque lame.
    const jeu = partieTest;
    const scene = {
      joueur: jeu.joueur, corpsJoueur: jeu.corpsJoueur, epee: jeu.epee, bras: jeu.bras, secondBras: jeu.secondBras,
      visee: 0, faceCorps: 0, coupLame: 0, tempsCoup: 250, sensCoup: 1, coupCombo: 0, competences: {},
    };
    const cible = jeu.add.rectangle(0, 0, 16, 16);
    cible.sprite = jeu.add.image(0, 0, "rat", 0).setScale(1.5);
    cible.espece = bestiaire.find(type => type.image === "rat");
    scene.ennemis = [cible];
    const bilan = [];
    for (const id of ["epee", "longue", "claymore", "espadon"]) {
      scene.lameEquipee = armesParId.get(id);
      scene.epee.setTexture(id).setOrigin(13.5 / scene.epee.width, .5);
      placerEpeesPourTest();
      const pointeX = scene.epee.x + (scene.epee.width - scene.epee.displayOriginX) * scene.epee.scaleX;
      for (const ecart of [10, 48]) {
        cible.pv = 300;
        scene.coupLame++;
        cible.setPosition(pointeX + ecart, scene.epee.y);
        cible.sprite.setPosition(cible.x, cible.y);
        avancerCombo(scene, 1, false);
        bilan.push(cible.pv);
        scene.tempsCoup = 250;
      }
    }
    function placerEpeesPourTest() {
      // Reproduit la posture à mi-coup sans déplacer le joueur de la partie.
      const posture = postureDuCoup(scene, 250);
      placerEpees(scene, false);
      tenirLame(scene, posture);
    }
    scene.epee.setTexture("epee").setOrigin(13.5 / 58, .5).setScale(2);
    cible.sprite.destroy();
    cible.destroy();
    return bilan;
  })()`);
  assert.deepEqual(pointe, [270, 300, 235, 300, 212, 300, 168, 300]);

  const tours = await lire(`(() => {
    // Place une cible Phaser à chaque degré, à 90 pixels de la main centrale.
    const scene = {
      add: partieTest.add, events: new Phaser.Events.EventEmitter(),
      joueur: { x: 0, y: 0 }, ennemis: [], competences: { Excalibur: 1 },
    };
    creerDansLeJeu(scene);
    for (let degre = 0; degre < 360; degre++) {
      const a = degre * Math.PI / 180;
      const cible = scene.add.rectangle(90 * Math.cos(a), 90 * Math.sin(a), 2, 2);
      scene.ennemis.push(cible);
    }
    const touches = [];
    for (let tour = 0; tour < 2; tour++) {
      for (const cible of scene.ennemis) cible.pv = 10000;
      for (let i = 0; i < 20; i++) {
        scene.trace.clear();
        animerEpee(scene, 25);
      }
      touches.push(scene.ennemis.filter(cible => cible.pv < 10000).length);
    }
    for (const objet of [...scene.ennemis, scene.epee, scene.trace, scene.etincelles]) objet.destroy();
    return touches;
  })()`);
  assert.deepEqual(tours, [360, 360]);

  const bonus = await lire(`(() => {
    // Isole les effets de l’épée de la vague aléatoire.
    const scene = {
      cameras: { main: { worldView: new Phaser.Geom.Rectangle(-320, -240, 640, 480) } },
      add: partieTest.add, tweens: partieTest.tweens,
      joueur: { x: 0, y: 0, pv: 95, pvMax: 100 }, competences: {},
      scale: { width: 200, height: 200 }, input: { activePointer: { x: 200, y: 100 } },
      events: new Phaser.Events.EventEmitter(), ennemis: [], projectiles: [], cristaux: [],
    };
    creerDansLeJeu(scene);
    const cible = scene.add.rectangle(135, 0, 10, 10);
    cible.pv = 100;
    scene.ennemis.push(cible);
    toucherEnnemis(scene, 0, 0);
    const bilan = [cible.pv];
    scene.lameEquipee = { ...epeeMetal, portee: 115 };
    toucherEnnemis(scene, 0, 0);
    bilan.push(cible.pv);
    scene.lameEquipee = epeeMetal;
    cible.x = 220;
    scene.tempsSurvie = 0;
    scene.projectiles.push(scene.add.rectangle(70, 0, 10, 10));
    toucherEnnemis(scene, 0, 0);
    bilan.push(scene.projectiles.length, scene.tirsAllies.length);
    avancerTirs(scene, 320);
    bilan.push(cible.pv, scene.tirsAllies.length);
    scene.competences.Agilité = 1;
    scene.competences["Onde de choc"] = 1;
    animerEpee(scene, 1000);
    bilan.push(scene.tempsCoup, scene.tirsAllies.length);
    animerEpee(scene, 100);
    bilan.push(scene.tirsAllies.length);
    avancerTirs(scene, 500);
    bilan.push(cible.pv);
    scene.competences.Vampire = 1;
    scene.competences["Lames fantômes"] = 1;
    cible.x = -90;
    cible.pv = 3;
    animerEpee(scene, 1);
    bilan.push(scene.fantomes.length, scene.ennemis.length);
    for (let i = 2; i <= 21; i++) {
      const ennemi = scene.add.rectangle(70, 0, 10, 10);
      ennemi.pv = 10;
      scene.ennemis.push(ennemi);
      blesserEnnemi(ennemi, 30, scene);
      if (i === 19 || i === 20 || i === 21) {
        bilan.push(scene.joueur.pv);
      }
    }
    for (const objet of [...scene.projectiles, ...scene.cristaux, ...scene.fantomes, scene.epee, scene.trace, scene.etincelles]) {
      objet.destroy();
    }
    return bilan;
  })()`);
  assert.deepEqual(bonus, [100, 70, 1, 0, 70, 0, 150, 0, 1, 61, 2, 0, 95, 97, 97]);

  const vieElite = await lire(`{
    // Maintient la cible dans la lame pendant plusieurs images de chaque balayage.
    const cible = partieTest.add.rectangle(70, 0, 20, 20);
    cible.espece = creerElite(rat);
    cible.pv = cible.pvMax = statsInfini(cible.espece, 1).pvMax;
    const test = {
      ennemis: [cible], joueur: { x: 0, y: 0 }, visee: 0, sensCoup: 1,
      coupCombo: 0, coupLame: 0, tempsCoup: 0, competences: {},
      add: partieTest.add, tweens: partieTest.tweens, cristaux: [],
    };
    const vie = [];
    for (let coup = 0; coup < 6; coup++) {
      for (let image = 0; image < 50; image++) avancerCombo(test, 10, false);
      vie.push(cible.pv);
    }
    viderCombat(test.cristaux);
    vie;
  }`);
  assert.deepEqual(vieElite, [150, 120, 90, 60, 30, 0]);

  const survivants = await lire(`(() => {
    // Utilise quatre carrés indépendants de la vague aléatoire du jeu.
    const devant = partieTest.add.rectangle(70, 0, 20, 20);
    const cote = partieTest.add.rectangle(50, 50, 20, 20);
    const derriere = partieTest.add.rectangle(-70, 0, 20, 20);
    const loin = partieTest.add.rectangle(130, 0, 20, 20);
    devant.pv = 30;
    cote.pv = 15;
    derriere.pv = 30;
    loin.pv = 25;
    const test = {
      ennemis: [devant, cote, derriere, loin],
      joueur: { x: 0, y: 0 },
      visee: 0,
      tweens: partieTest.tweens,
      add: partieTest.add,
      cristaux: [],
    };
    toucherEnnemis(test, -Math.PI / 3, Math.PI / 3);
    const positions = [];
    for (const ennemi of test.ennemis) {
      positions.push(ennemi.x);
      ennemi.destroy();
    }
    const nombre = test.cristaux.length;
    for (const cristal of test.cristaux) {
      cristal.destroy();
    }
    return { positions, nombre };
  })()`);
  assert.deepEqual(survivants, { positions: [-70, 130], nombre: 2 });
}

async function verifierCapacites() {
  // Utilise de vraies balles Phaser sur des cibles isolées des vagues de la partie.
  const bilan = await lire(`(() => {
    // Mesure les salves et les dégâts, y compris après un changement d’arme.
    const add = partieTest.add;
    const cible = add.rectangle(100, 0, 10, 10);
    cible.pv = cible.pvMax = 500;
    const scene = {
      cameras: { main: { worldView: new Phaser.Geom.Rectangle(-320, -240, 640, 480) } },
      joueur: { x: 0, y: 0, arme: "pistolet" }, ennemis: [cible],
      armeTir: add.image(0, 0, "pistolet"), etincelles: add.graphics(), add, tirsAllies: [], attenteTir: 0,
      competences: { Puissance: 4, Agilité: 4 },
    };
    const objet = { arme: pistolet, image: scene.armeTir, attente: 0 };
    scene.armesActives = [objet];
    animerArmes(scene, 0);
    const valeurs = [scene.tirsAllies.length, objet.attente];
    objet.arme = mitraillette;
    avancerTirs(scene, 1200);
    valeurs.push(cible.pv, scene.tirsAllies.length);
    scene.competences.Traque = 3;
    animerArmes(scene, 375 / 1.6);
    valeurs.push(scene.tirsAllies.length, objet.attente, scene.tirsAllies[0].rayon);
    const autre = add.rectangle(180, 0, 10, 10);
    autre.pv = 500;
    scene.ennemis.push(autre);
    avancerTirs(scene, 120);
    avancerTirs(scene, 280);
    valeurs.push(cible.pv, autre.pv);
    avancerTirs(scene, 1200);
    valeurs.push(scene.tirsAllies.length);
    cible.destroy();
    autre.destroy();
    scene.armeTir.destroy();
    scene.etincelles.destroy();
    return valeurs;
  })()`);
  assert.deepEqual(bilan, [1, 375 / 1.6, 464, 0, 1, 100 / 1.6, 2, 447, 500, 0]);
}

async function verifierCombinaisons() {
  // Teste chaque arme avec les effets qui modifient les trajectoires et les impacts.
  const bilan = await lire(`(() => {
    // Réutilise les objets Phaser dans une scène de test sans ennemis aléatoires.
    const add = partieTest.add;
    const a = add.rectangle(70, 0, 10, 10);
    const b = add.rectangle(-70, 0, 10, 10);
    a.pv = a.pvMax = b.pv = b.pvMax = 500;
    const scene = {
      cameras: { main: { worldView: new Phaser.Geom.Rectangle(-320, -240, 640, 480) } },
      add, tweens: partieTest.tweens, events: new Phaser.Events.EventEmitter(),
      joueur: { x: 0, y: 0, pv: 30, pvMax: 100, displayWidth: 64, displayHeight: 96 }, ennemis: [a, b],
      competences: { "Onde de choc": 1 },
    };
    creerDansLeJeu(scene);
    lancerVagues(scene);
    lancerVagues(scene);
    const avant = scene.tirsAllies.length;
    animerEpee(scene, 250);
    const mesures = { epee: [a.pv, b.pv, b.reculRestant, scene.tirsAllies.length] };
    const onde = scene.tirsAllies[0];
    mesures.onde = [avant, onde.imageOnde, onde.rotation, onde.rayon];
    scene.ennemis = [];
    avancerTirs(scene, 48);
    mesures.onde.push(onde.imageOnde, onde.x);
    const vue = scene.cameras.main.worldView;
    vue.setTo(-960, -540, 1920, 1080);
    scene.competences = {};
    tirerSalve(scene, pistolet, 0);
    tirerSalve(scene, mitraillette, Math.PI);
    tirerSalve(scene, rpg, 0);
    avancerTirs(scene, 1400);
    mesures.portee = [onde.x, scene.tirsAllies.length];
    vue.setTo(-760, -540, 1920, 1080);
    avancerTirs(scene, 600);
    // Deux vagues obliques de Tempête restent à droite avec l’onde et les deux tirs.
    mesures.portee.push(onde.x, scene.tirsAllies.length);
    avancerTirs(scene, 650);
    mesures.portee.push(scene.tirsAllies.length, scene.tirsAllies[0]?.roquette);
    avancerTirs(scene, 56);
    vue.setTo(-320, -240, 640, 480);
    mesures.onde.push(scene.tirsAllies.length);
    scene.ennemis = [a, b];

    scene.tempsSurvie = 0;
    scene.competences = { "Tir lointain": 3, "Balle temporelle": 3 };
    a.pv = 500;
    a.setPosition(350, 0);
    b.setPosition(350, 160);
    tirerSalve(scene, pistolet, 0);
    avancerTirs(scene, 700);
    mesures.impact = [a.pv, scene.tirsAllies.length];
    scene.tempsSurvie = 1000;
    avancerPassifs(scene, 1000);
    mesures.impact.push(a.pv);
    for (const objet of [a, b, scene.epee, scene.trace, scene.etincelles, ...scene.tirsAllies]) objet.destroy();
    return mesures;
  })()`);
  assert.deepEqual(bilan, {
    epee: [470, 500, null, 1],
    onde: [0, 0, 0, 36, 1, 24, 0],
    portee: [724, 4, 1024, 3, 1, true],
    impact: [465, 0, 444],
  });
}

async function appuyer(key, code, numero) {
  // Envoie une pression et un relâchement du clavier à Chrome.
  for (const type of ["keyDown", "keyUp"]) {
    await envoyer("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: numero,
      text: key === "Enter" && type === "keyDown" ? "\r" : "" });
  }
}

async function verifierIntro() {
  // Lance puis passe l’intro avec Entrée sans activer le menu placé derrière.
  assert.ok(await lire('document.querySelector("#menu").inert'));
  assert.ok(await lire('document.querySelector("#intro p").checkVisibility()'));
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  await appuyer("Enter", "Enter", 13);
  await verifier('document.querySelector("#intro video").currentTime > 0.5');
  assert.equal(await lire('document.querySelector("#intro video").muted'), false);
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  await appuyer("Enter", "Enter", 13);
  await verifier('!document.querySelector("#intro") && document.activeElement.id === "ouvrir-histoire"');
  assert.ok(await lire("videoIntro.paused"));
  await verifier("!musiqueMenu.paused && musiqueMenu.currentTime > 0");
  assert.ok(await lire('document.querySelector("#histoire").hidden'));
}

async function verifierNavigationParametres() {
  // Depuis Commandes, les deux derniers boutons occupent la même ligne.
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("document.activeElement === reinitialiser");
  await appuyer("ArrowRight", "ArrowRight", 39);
  await verifier("document.activeElement === retourParametres");
  await appuyer("ArrowLeft", "ArrowLeft", 37);
  await verifier("document.activeElement === reinitialiser");
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("document.activeElement === volumeMusique");
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier("document.activeElement === reinitialiser");
}

async function verifierParametres() {
  // Règle chaque volume au clavier sans modifier l’autre, puis revient à l’accueil.
  await appuyer("ArrowUp", "ArrowUp", 38);
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement.id === "ouvrir-parametres"');
  await appuyer("Enter", "Enter", 13);
  await verifier("document.activeElement === volumeMusique");
  await appuyer("ArrowRight", "ArrowRight", 39);
  assert.ok(await lire("musiqueMenu.volume === 0.4 && sonClic.volume === 0.45"));
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("document.activeElement === volumeSons");
  await appuyer("Home", "Home", 36);
  assert.ok(await lire("[...Object.values(sonsCombat), ...Object.values(sonsChevalier).flat()].every(son => son.volume === 0)"));
  assert.ok(await lire("sonClic.volume === 0 && sonParadoxe.volume === 0 && sonPassageEpoque.volume === 0 && sonSurvol.volume === 0 && musiqueMenu.volume === 0.4"));
  await appuyer("ArrowRight", "ArrowRight", 39);
  assert.ok(await lire("[...Object.values(sonsCombat), ...Object.values(sonsChevalier).flat()].every(son => son.volume === 0.05)"));
  assert.ok(await lire("sonClic.volume === 0.05 && sonPassageEpoque.volume === 0.05 && sonSurvol.volume > 0"));
  if (await lire("document.fullscreenEnabled")) {
    await appuyer("ArrowDown", "ArrowDown", 40);
    await verifier("document.activeElement === pleinEcranMenu");
    await appuyer("Enter", "Enter", 13);
    await verifier('document.fullscreenElement && pleinEcranMenu.getAttribute("aria-pressed") === "true"');
  }
  // Désactive les nombres de dégâts. Réinitialiser doit les rétablir plus bas.
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.activeElement === degatsMenu && degatsMenu.getAttribute("aria-pressed") === "true"');
  await appuyer("Enter", "Enter", 13);
  await verifier('!affichageDegats && degatsMenu.getAttribute("aria-pressed") === "false"');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("document.activeElement === ouvrirCommandes");
  await appuyer("Enter", "Enter", 13);
  await verifier("!commandes.hidden && parametres.hidden");
  await clic("retour-commandes");
  await verifierNavigationParametres();
  await appuyer("Enter", "Enter", 13);
  await verifier('!document.fullscreenElement && pleinEcranMenu.getAttribute("aria-pressed") === "false"');
  assert.ok(await lire("musiqueMenu.volume === 0.35 && sonClic.volume === 0.45 && sonPassageEpoque.volume === 0.45 && sonSurvol.volume === 0.35"));
  assert.ok(await lire('affichageDegats && degatsMenu.getAttribute("aria-pressed") === "true"'));
  await appuyer("Escape", "Escape", 27);
  await verifier('parametres.hidden && document.activeElement.id === "ouvrir-parametres"');
}

async function prendreRecompenseBoss() {
  // Termine les rouleaux puis sélectionne la première carte.
  await verifier('partieTest.boss === null && document.querySelector("#arbre[open] #lots button")');
  await verifier('document.querySelector("#lots:not(.tirage) button")');
  await lire('document.querySelector("#lots button").click()');
  await verifier("partieTest.scene.isActive() && !partieTest.lots.length");
}

async function verifierDemoSpinosaure() {
  // Suit les attaques, le changement de phase et le retour à la vague après le duel.
  await clic("ouvrir-spinosaure-demo");
  await verifier('window.partieTest?.boss?.spinosaure && partieTest.boss.etat === "arrivee"');
  assert.equal(await lire("partieTest.prairie.texture.key"), "sol-jurassique");
  assert.ok(await lire('partieTest.textures.get("spinosaure").has(132) && partieTest.boss.sprite.texture.key === "pose-spino"'));
  assert.ok(await lire('partieTest.textures.get("attaques-spinosaure").has(59) && partieTest.textures.exists("epine-spinosaure")'));
  await verifier('partieTest.boss.eau.visible && !partieTest.ennemis.includes(partieTest.boss)');
  await verifier('partieTest.boss.age > 3850 && partieTest.boss.retardCorps > 45 && partieTest.boss.sprite.isCropped');
  await verifier('document.getElementById("spino-percee").currentTime > 0');
  await verifier('document.getElementById("spinosaure-cri").currentTime > 0');
  await verifier('partieTest.boss.attaque?.type === "morsure" && !partieTest.boss.effet.visible');
  await verifier("partieTest.joueur.pv < partieTest.joueur.pvMax");
  await lire("partieTest.invincible = true; blesserEnnemi(partieTest.boss, Infinity, partieTest)");
  await verifier('partieTest.boss.etat === "enrage" && partieTest.boss.croissance > 0 && partieTest.boss.croissance < 1');
  assert.ok(await lire('partieTest.boss.pv === partieTest.boss.pvMax / 2'));
  await verifier('sonsCombat.spinoMue.currentTime > 0 && !sonsCombat.spinoMue.paused');
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && sonsCombat.spinoMue.paused");
  await appuyer("Escape", "Escape", 27);
  await verifier("!pause.open && !sonsCombat.spinoMue.paused");
  await verifier('partieTest.boss.etat === "rugissement" && document.getElementById("spinosaure-rage").currentTime > 0');
  await verifier('partieTest.boss.poussee?.reste === 0 && partieTest.boss.croissance === 1');
  await verifier('partieTest.boss.attaque?.type === "tourbillon" && partieTest.boss.eau.visible && partieTest.boss.nuit.alpha > 0.6');
  await verifier('partieTest.boss.phase2 && partieTest.boss.attaque?.type === "griffes" && partieTest.boss.effet.visible');
  await verifier('partieTest.boss.attaque?.type === "etau" && partieTest.boss.epines.visible && partieTest.boss.nuit.alpha > 0.6');
  await verifier('partieTest.boss.attaque?.type === "plongee" && partieTest.boss.sousTerre && partieTest.boss.percee > 0 && partieTest.boss.sprite.isCropped');
  await verifier('partieTest.boss.epines.visible && partieTest.boss.epines.length === 16');
  await verifier('partieTest.boss.etat === "marche"');
  await lire("window.nuitSpino = partieTest.boss.nuit; blesserEnnemi(partieTest.boss, Infinity, partieTest)");
  await verifier('partieTest.boss?.etat === "vaincu"');
  await prendreRecompenseBoss();
  await verifier("!nuitSpino.active && partieTest.ennemis.length > 0");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierDemoForeuse() {
  // Suit dans la démo l’entrée de la Foreuse, sa plongée, sa surchauffe et sa mort.
  await clic("ouvrir-boss-demo");
  await verifier('partieTest.bossDemo && partieTest.boss?.etat === "arrivee"');
  await lire("partieTest.invincible = true");
  assert.ok(await lire('!partieTest.cartes && partieTest.prairie.texture.key === "sol-industrie"'));
  assert.ok(await lire('!partieTest.children.getByName("annonce-vague")'));
  assert.ok(await lire("partieTest.vague.restants.length === partieTest.vague.total"));
  await verifier('partieTest.boss?.foreuse && partieTest.boss.etape === "approche" && partieTest.boss.sousTerre');
  await verifier('partieTest.boss.etape === "dressee" && partieTest.boss.sprite.visible && partieTest.boss.sprite.isCropped');
  assert.ok(await lire('sonsCombat.foreuseJaillit.currentTime > 0 && !sonsCombat.foreuseJaillit.error'));
  await verifier('partieTest.boss.etat === "attaque"');
  assert.ok(await lire("partieTest.chronoVague.hidden && partieTest.alerteVague.hidden"));
  assert.equal(await lire("partieTest.ennemis.length"), 1);
  // Les attaques sont tirées au sort : le parcours impose celles qu’il veut regarder.
  for (const motif of ["eventail", "couronne", "rafale"]) {
    await verifier('!partieTest.boss.sousTerre');
    await lire(`partieTest.projectiles.length = 0; preparerAttaqueForeuse(partieTest, partieTest.boss, "forets", "${motif}")`);
    await verifier("partieTest.projectiles.some(tir => tir.texture.key === 'foret')");
  }
  assert.deepEqual(await lire("[partieTest.boss.pvMax, partieTest.boss.hudNom.text, partieTest.boss.sprite.isCropped]"), [1200, "FOREUSE TITAN", false]);
  await lire('preparerAttaqueForeuse(partieTest, partieTest.boss, "eboulement")');
  await verifier("partieTest.boss.attaque?.rochers.some(rocher => rocher.tombe)");
  await lire('preparerAttaqueForeuse(partieTest, partieTest.boss, "plongee")');
  await verifier('partieTest.boss.attaque?.phase === "poursuite"');
  assert.equal(await lire("const pvForeuse = partieTest.boss.pv; blesserEnnemi(partieTest.boss, 500, partieTest); pvForeuse - partieTest.boss.pv"), 0);
  await verifier("!partieTest.boss.sousTerre");
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - partieTest.boss.pvMax / 2, partieTest)");
  await verifier('partieTest.boss.phase2 && partieTest.boss.etat === "attaque" && partieTest.boss.sprite.texture.key === "foreuse-surchauffe"');
  await verifier("!partieTest.boss.sousTerre");
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv, partieTest)");
  await verifier("partieTest.boss.mechePlantee");
  await prendreRecompenseBoss();
  await verifier("partieTest.vague.numero === 1 && partieTest.ennemis.length > 0");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierBossVagues() {
  // Suit le Colosse à la vague 5 en Normal, Stanley à la vague 15, puis le Mammouth alpha à la vague 20.
  await clic("infini");
  await clic("normal");
  await verifier("window.partieTest && !partieTest.bossDemo && Boolean(partieTest.vague)");
  // Le parcours impose le mini-boss qu’il veut regarder, car le jeu le tire au sort.
  await lire('window.tirage = tirerBoss; tirerBoss = () => "colosse"; true');
  await lire("retirerEnnemisSansXp(partieTest); commencerVague(partieTest, 5); true");
  await verifier('partieTest.boss?.etat === "arrivee" && !partieTest.boss.foreuse');
  await verifier('partieTest.boss.etape === "aeronef" && partieTest.boss.sprite.visible && partieTest.boss.sprite.y > partieTest.boss.aeronef.y');
  await verifier('partieTest.boss.etat === "attaque"');
  assert.ok(await lire("partieTest.chronoVague.hidden && partieTest.alerteVague.hidden"));
  assert.equal(await lire("partieTest.ennemis.length"), 1);
  await verifier("Number.isFinite(partieTest.boss.attaque.directionX) && Number.isFinite(partieTest.boss.attaque.directionY)");
  assert.ok(await lire('partieTest.textures.get("colosse-cuivre").has(103) && partieTest.boss.poing.texture.key === "poing-cuivre"'));
  const saut = await lire(`(() => {
    // Atteint l’épaule en hauteur avec la pointe, puis repasse au même endroit dans le même coup.
    const scene = partieTest;
    const boss = scene.boss;
    const depart = boss.sprite.y;
    const pv = boss.pv;
    boss.sprite.y -= 140;
    const origine = { x: boss.sprite.x - 225, y: boss.sprite.y - 60 };
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, origine);
    toucherEnnemis(scene, 0, 0, false, null, origine);
    boss.sprite.y = depart;
    return pv - boss.pv;
  })()`);
  assert.equal(saut, 30);
  await verifier('sonsCombat.lame.currentTime > 0 && !sonsCombat.lame.error');
  // À mi-vie, le cri interrompt le coup de poing avant la reprise du combat.
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - 600, partieTest)");
  await verifier('partieTest.boss?.etat === "enrage" && partieTest.boss.phase2');
  await verifier('partieTest.boss?.etat === "attaque" && partieTest.boss.phase2');
  assert.ok(await lire('partieTest.boss.sprite.texture.key === "colosse-surchauffe" && partieTest.boss.poing.texture.key === "poing-surchauffe"'));
  const tirs = await lire(`(() => {
    // Mesure la collision après rotation du projectile, indépendamment de la longueur de sa traînée.
    const scene = partieTest;
    const projectiles = [];
    tirerVapeurBoss({ add: scene.add, projectiles }, scene.boss, { directions: [{ x: 0, y: 1 }] });
    const tir = projectiles[0];
    const zone = zoneTouchee(tir);
    const resultat = [tir.frame.name, zone.width, zone.height, zone.centerX === tir.x, zone.centerY === tir.y];
    tir.destroy();
    return resultat;
  })()`);
  assert.deepEqual(tirs, [8, 36, 36, true, true]);
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv, partieTest)");
  await verifier('partieTest.boss?.etat === "vaincu"');
  await prendreRecompenseBoss();
  await verifier("partieTest.ennemis.length > 0");
  // L’arrivée de Stanley retire les survivants, puis sa défaite retire ses soldats.
  await lire("partieTest.invincible = true; window.temoins = partieTest.ennemis.slice(); true");
  await lire('partieTest.grilleHorde = null; tirerBoss = () => "stanley"; partieTest.mondes[2] = "moderne"; commencerVague(partieTest, 15); tirerBoss = tirage; true');
  assert.deepEqual(await lire("[partieTest.boss.stanley, partieTest.boss.pvMax === vieBoss(partieTest, 0), partieTest.ennemis.length]"), [true, true, 0]);
  await lire("partieTest.boss.age = 7500");
  await verifier('partieTest.boss.etat === "combat" && partieTest.ennemis.length === 1');
  await lire("blesserEnnemi(partieTest.boss, 100000, partieTest)");
  await verifier("partieTest.ennemis.some(ennemi => ennemi.soldatStanley)");
  await lire("blesserEnnemi(partieTest.boss, 100000, partieTest, true)");
  await verifier('partieTest.boss?.etat === "vaincu" && !partieTest.ennemis.some(ennemi => ennemi.soldatStanley)');
  assert.ok(await lire("partieTest.ennemis.length === 0 && temoins.every(ennemi => !ennemi.active)"));
  // La défaite dure huit secondes : l’annonce du niveau et le tirage ont leur propre délai.
  await verifier('!document.querySelector("#montee-niveau").hidden');
  await verifier('document.querySelector("#choix:not(.tirage) button")');
  await lire('document.querySelector("#choix button").click()');
  await prendreRecompenseBoss();
  await verifier("partieTest.vague.numero === 16");
  // Le deuxième Mammouth alpha remplace toute la vague 20 et sa mort lance la vague 21.
  assert.ok(await lire(`{
    const scene = partieTest;
    const survivants = scene.ennemis.slice();
    const cristaux = scene.cristaux.length;
    const bilan = scene.totalEliminations;
    scene.mondes[3] = "prehistoire";
    commencerVague(scene, 20);
    survivants.every(e => !e.active) && scene.cristaux.length === cristaux &&
      scene.totalEliminations === bilan && scene.prochainSpawnEnnemi === Infinity;
  }`));
  await verifier('partieTest.boss?.etat === "attaque"');
  const epoque20 = await lire("partieTest.vague.epoque");
  assert.ok(await lire("partieTest.boss.pvMax === vieBoss(partieTest, 0) && partieTest.boss.pvMax > 1200"));
  assert.ok(await lire('partieTest.textures.get("mammouth-alpha").has(39) && partieTest.textures.get("mammouth-alpha-face").has(15)'));
  await verifier('!partieTest.boss.sousTerre');
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - partieTest.boss.pvMax / 2, partieTest)");
  await verifier('partieTest.ennemis.filter(e => e.espece?.image === "mammouth").length === 4');
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv, partieTest)");
  // Isole la récompense des cristaux laissés au sol par les soldats ou le troupeau.
  await verifier("Boolean(partieTest.boss?.recompense)");
  await lire("viderCombat(partieTest.cristaux); partieTest.xp = 0");
  // Les derniers orbes sont crédités avant le choix de compétence et le tirage d’arme.
  await verifier('document.querySelector("#choix:not(.tirage) button")');
  const gain = await lire("56 * (1 + .05 * (partieTest.competences.Savoir || 0))");
  assert.equal(await lire("partieTest.xp"), Math.round((gain - 50) * 10) / 10);
  await lire('document.querySelector("#choix button").click()');
  await prendreRecompenseBoss();
  await verifier("partieTest.vague.numero === 21 && partieTest.ennemis.length > 0 && !partieTest.boss");
  assert.notEqual(await lire("partieTest.vague.epoque"), epoque20);
  assert.ok(await lire("partieTest.ennemis.every(e => e.espece.epoque === partieTest.vague.epoque)"));
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierDemoChevalier() {
  // Joue chaque coup du chevalier, ses deux grandes attaques puis sa défaite en pleine pluie d’épées.
  await clic("ouvrir-chevalier-demo");
  await verifier('partieTest.chevalierDemo && partieTest.boss?.chevalier && partieTest.boss.etat === "arrivee"');
  assert.equal(await lire("partieTest.prairie.texture.key"), "sol-moyen-age");
  await lire("partieTest.joueur.pv = partieTest.joueur.pvMax = 100000");
  for (const [image, fin] of [["chevalier-ecarlate", 103], ["chevalier-ecarlate-rage", 103], ["croissant-ecarlate", 7], ["entaille-ecarlate", 4], ["lame-titanesque", 3]]) {
    assert.ok(await lire(`partieTest.textures.get("${image}").has(${fin})`), image);
  }
  assert.ok(await lire('partieTest.textures.exists("epee-celeste")'));
  await verifier('partieTest.boss.etat === "repos" && partieTest.ennemis.length === 1');
  for (const coup of ["estocade", "taillade", "lames", "chute", "cyclone"]) {
    await lire(`partieTest.boss.hauteurSaut = 0; preparerCoupChevalier(partieTest, partieTest.boss, "${coup}")`);
    // Le croissant central des lames peut déjà avoir atteint le joueur.
    const tirs = coup === "lames" ? 4 : 0;
    await verifier(`partieTest.boss.attaque?.type === "${coup}" && partieTest.boss.attaque.phase !== "annonce" && partieTest.projectiles.length >= ${tirs}`);
    await verifier(`partieTest.boss.attaque?.type !== "${coup}" || partieTest.boss.attaque.phase === "retour"`);
  }
  assert.ok(await lire("Object.values(sonsChevalier).flat().every(son => !son.error)"));
  assert.ok(await lire('["annonce", "estocade", "taillade-1", "lames", "impact", "cyclone", "cri"].every(nom => sonsChevalier[nom][0].currentTime > 0)'));
  // Son corps mince compte, pas sa longue lame.
  await verifier('partieTest.boss.hauteurSaut === 0');
  assert.deepEqual(await lire("{ const zone = zoneTouchee(partieTest.boss); [zone.width, zone.height]; }"), [128, 208]);
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - 1200, partieTest)");
  await verifier('partieTest.boss.etat === "enrage" && partieTest.boss.phase2');
  // Comme le Colosse, il ne perd aucun point de vie pendant son cri.
  assert.ok(await lire("{ const pv = partieTest.boss.pv; blesserEnnemi(partieTest.boss, 100, partieTest); partieTest.boss.pv === pv; }"));
  await verifier('partieTest.boss.attaque?.type === "titan" && partieTest.boss.attaque.phase === "actif" && partieTest.boss.poing.visible');
  assert.equal(await lire("partieTest.boss.sprite.texture.key"), "chevalier-ecarlate-rage");
  await verifier("!musiqueChevalier2.son.paused && musiqueChevalier2.son.currentTime > 0 && musiqueChevalier1.son.paused");
  await lire("partieTest.boss.attaque.temps = COUPS_CHEVALIER.titan.actif");
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - 480, partieTest)");
  await verifier('partieTest.boss.attaque?.type === "jugement" && partieTest.boss.epees.length >= 7');
  await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv, partieTest)");
  assert.ok(await lire('partieTest.boss.etat === "vaincu" && partieTest.boss.epees.length === 0'));
  await prendreRecompenseBoss();
  await verifier("partieTest.boss === null && partieTest.ennemis.length > 0");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierDemoStanley() {
  // Suit le colonnel de sa pose en V à sa chute, avec sa roquette, son armure et ses parachutistes.
  await clic("ouvrir-stanley-demo");
  await verifier('partieTest.boss?.stanley && partieTest.boss.etat === "arrivee"');
  assert.equal(await lire("partieTest.prairie.texture.key"), "sol-moderne");
  await lire("partieTest.joueur.pv = partieTest.joueur.pvMax = 100000");
  for (const [image, fin] of [["stanley", 127], ["stanley-combat", 79], ["stanley-mitrailleuse", 51], ["stanley-rpg", 25],
    ["stanley-tube", 25], ["stanley-carapace", 19], ["stanley-armes", 1], ["stanley-balle", 7], ["stanley-roquette", 7], ["parachute", 15], ["fantassin", 47]]) {
    assert.ok(await lire(`partieTest.textures.get("${image}").has(${fin})`), image);
  }
  // Passe les premières poses, déjà réglées par STANLEY_INTRO.
  await lire("partieTest.boss.age = Math.max(partieTest.boss.age, 7500)");
  await verifier('partieTest.boss.etat === "combat" && partieTest.ennemis.length === 1');
  await verifier("!musiqueStanley1.son.paused && musiqueStanley1.son.currentTime > 0 && musiqueStanley2.son.paused");
  await verifier('partieTest.projectiles.some(tir => tir.texture.key === "stanley-balle")');
  await lire("partieTest.boss.attenteVerrou = 0; partieTest.prochainDash = 0");
  await verifier("partieTest.boss.verrou");
  await verifier("partieTest.projectiles.some(tir => tir.teleguide && tir.verrouillee)");
  await verifier("!partieTest.projectiles.some(tir => tir.teleguide)");
  // Un coup énorme s’arrête à mi-vie. L’armure arrive sans immobiliser le joueur.
  await lire("blesserEnnemi(partieTest.boss, 100000, partieTest)");
  await verifier('partieTest.boss.etat === "blindage" && partieTest.boss.pv === 1000');
  await lire("window.departStanley = partieTest.joueur.x; partieTest.touches.LEFT.isDown = true");
  await verifier("partieTest.joueur.x < departStanley - 40");
  await lire("partieTest.touches.LEFT.isDown = false; blesserEnnemi(partieTest.boss, 100, partieTest, true)");
  assert.equal(await lire("partieTest.boss.pv"), 1000);
  await verifier('partieTest.boss.etat === "carapace"');
  await verifier("!musiqueStanley2.son.paused && musiqueStanley2.son.currentTime > 0 && musiqueStanley1.son.paused");
  // Sous la carapace, un tir ricoche alors qu’un coup de mêlée blesse.
  assert.ok(await lire("{ const pv = partieTest.boss.pv; blesserEnnemi(partieTest.boss, 50, partieTest); partieTest.boss.pv === pv; }"));
  assert.ok(await lire("{ const pv = partieTest.boss.pv; blesserEnnemi(partieTest.boss, 50, partieTest, true); partieTest.boss.pv < pv; }"));
  await verifier("partieTest.ennemis.length > 1");
  assert.ok(await lire('Object.keys(sonsCombat).filter(nom => nom.startsWith("stanley")).every(nom => !sonsCombat[nom].error)'));
  // Sa mort emporte aussitôt tous les soldats, même encore en l’air.
  await lire("blesserEnnemi(partieTest.boss, 100000, partieTest, true)");
  await verifier('partieTest.boss.etat === "vaincu" && partieTest.ennemis.length === 0 && partieTest.boss.parachutistes.length === 0');
  await prendreRecompenseBoss();
  await verifier("partieTest.boss === null && partieTest.ennemis.length > 0");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierDecors(epoque) {
  // Vérifie la planche dans Phaser et son ordre de dessin pendant une vraie partie.
  await verifier(`partieTest.decors.epoque === "${epoque}"`);
  assert.ok(await lire('partieTest.textures.get("decors").getFrameNames().length === 224'));
  assert.ok(await lire('partieTest.textures.get("herbes").getFrameNames().length === 3072'));
  if (await lire("partieTest.decors.mouvementReduit.matches")) return;
  await verifier(`partieTest.decors.images.some(image => image.visible && image.alpha > 0
    && image.depth > partieTest.prairie.depth && image.depth < partieTest.trace.depth && !image.body)`);
  await lire("window.posesTest = partieTest.decors.images.map(image => image.frame.name)");
  // Le désert garde ses plantes violettes tant qu’Anubis n’a pas ramené le soleil.
  const desert = epoque === "antiquite" ? "decors-nuit" : "decors";
  const texture = ["moyen-age", "prehistoire", "jurassique"].includes(epoque) ? "herbes" : desert;
  await verifier(`partieTest.decors.images.some((image, i) => image.visible
    && image.texture.key === "${texture}" && image.frame.name !== posesTest[i])`);
}

async function verifierDemoAnubis() {
  // Suit Anubis de son lever de soleil à sa décapitation, en sautant les longues attentes.
  await clic("ouvrir-anubis-demo");
  await verifier('partieTest.boss?.anubis && partieTest.boss.etat === "arrivee"');
  await lire("partieTest.joueur.pv = partieTest.joueur.pvMax = 100000");
  await lire("partieTest.boss.etatTemps = 2960");
  await verifier('document.querySelector("#carte-anubis")?.offsetWidth === innerWidth');
  await lire("partieTest.boss.etatTemps = 8700");
  await verifier('!document.querySelector("#carte-anubis")');
  await verifier('partieTest.boss.etat === "combat" && partieTest.ennemis.length === 1');
  await verifier("!musiqueAnubis1.son.paused && musiqueAnubis1.son.currentTime > 0 && musiqueAnubis2.son.paused && musiqueDesert.son.paused");
  // Sa première barre tombe à zéro : il simule sa mort, fend le titre et revient sur le Sphinx.
  await lire("blesserEnnemi(partieTest.boss, 100000, partieTest)");
  await verifier('partieTest.boss.etat === "fausseMort" && partieTest.ennemis.length === 0');
  await verifier('partieTest.boss.etat === "venueSphinx"');
  await verifier('partieTest.boss.etat === "poursuite" && partieTest.boss.sphinx.demi > 0');
  await verifier("!musiqueAnubis2.son.paused && musiqueAnubis2.son.currentTime > 0 && musiqueAnubis1.son.paused");
  // Le Sphinx avance, et un coup ne peut pas blesser Anubis pendant la poursuite.
  await lire("window.departSphinx = partieTest.boss.sphinx.y; partieTest.touches.DOWN.isDown = true");
  await verifier("partieTest.boss.sphinx.y > departSphinx + 40");
  await lire("partieTest.touches.DOWN.isDown = false; partieTest.boss.rangAttaque = 99; partieTest.boss.etatTemps = 44900");
  await verifier('partieTest.boss.etat === "saisie"');
  await verifier('partieTest.boss.etat === "exil"');
  await verifier('partieTest.boss.etat === "jugement"');
  assert.equal(await lire("partieTest.boss.ankhsRestants"), 3);
  // De loin, le bouclier renvoie le coup. De près, chaque coup coûte un ankh.
  await lire("frapperAnubisEpuise(partieTest, partieTest.boss)");
  assert.equal(await lire("partieTest.boss.ankhsRestants"), 3);
  for (const reste of [2, 1, 0]) {
    await lire("partieTest.joueur.setPosition(partieTest.boss.x + 10, partieTest.boss.y + 190); 0");
    await verifier(`partieTest.boss.ankhsRestants === ${reste}`);
    if (reste) await verifier('partieTest.boss.etat === "jugement"');
  }
  await verifier('partieTest.boss.etat === "execution"');
  assert.ok(await lire('Object.keys(sonsCombat).filter(nom => nom.startsWith("anubis")).every(nom => !sonsCombat[nom].error)'));
  await lire("partieTest.boss.etatTemps = 5800");
  await prendreRecompenseBoss();
  await verifier("partieTest.boss === null && partieTest.ennemis.length > 0 && partieTest.cameras.main.zoom === 1");
  await verifier("!musiqueDesert.son.paused && musiqueAnubis2.son.paused");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
  await verifier("musiquesPartie.every(musique => musique.son.paused && !musique.son.error)");
}

async function verifierCoffreDepart() {
  // Ouvre le vrai coffre, prend le pistolet, puis vérifie qu’aucune lame n’est tenue ni ne frappe.
  await lire(`window.departEpee = offrirArmeDepart;
    offrirArmeDepart = scene => coffreDepart(scene, () => .4);
    true`);
  await clic("infini");
  await clic("normal");
  await verifier('document.querySelectorAll("#arbre[open] #lots button").length === 2');
  assert.ok(await lire('partieTest.scene.isPaused() && partieTest.armesPossedees.length === 0 && partieTest.lots[0].type === "depart"'));
  assert.equal(await lire('[...document.querySelectorAll("#lots button")].map(bouton => bouton.dataset.armeId).join()'), "epee,pistolet");
  assert.ok(await lire(`(() => {
    // Un clic et une flèche pendant la chute ne doivent pas ouvrir le coffre.
    const bouton = document.querySelector("#lots.tirage button");
    if (!bouton) return matchMedia("(prefers-reduced-motion: reduce)").matches;
    bouton.click();
    bouton.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    return !!document.querySelector("#lots.tirage");
  })()`));
  await verifier('document.querySelector("#lots:not(.tirage) button")');
  await lire(`document.querySelector('#lots button[data-arme-id="pistolet"]')?.click()`);
  await verifier("partieTest.scene.isActive() && !partieTest.lots.length");
  assert.ok(await lire("pistoletSeul(partieTest) && partieTest.armeDepart === pistolet && !partieTest.lameEquipee"));
  await verifier("partieTest.tirsAllies.length > 0 && !partieTest.epee.visible && !partieTest.bras.visible");
  assert.equal(await lire("partieTest.coupLame"), 0);
  // La console rend l’arme choisie dans le coffre, sans le rouvrir.
  await lire("reinitialiserArmes(partieTest); true");
  assert.ok(await lire('partieTest.armesPossedees.map(arme => arme.id).join() === "pistolet" && !partieTest.lots.length'));
  await lire("offrirArmeDepart = departEpee; true");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open");
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierEnfer() {
  // Lance Enfer au clavier et simule les paliers sans attendre une minute.
  await lire('document.querySelector("#ouvrir-parametres").focus()');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement === ouvrirGuide');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement === ouvrirArsenal');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement.id === "infini"');
  await appuyer("Enter", "Enter", 13);
  await verifier('document.activeElement.id === "normal"');
  await appuyer("Escape", "Escape", 27);
  await verifier('difficulte.hidden && document.activeElement === infini');
  await appuyer("Enter", "Enter", 13);
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.activeElement.id === "enfer"');
  await verifier("musiqueMenu.loop && !musiqueMenu.paused && musiqueMenu.currentTime > 0");
  await verifier("sonSurvol.currentTime > 0");
  // Enfer ajoute 10 renforts par seconde de jeu. Sur une machine lente, les vérifications suivantes
  // durent plusieurs secondes : on fige l’horloge d’Enfer jusqu’au bilan pour garder la horde de 100.
  await lire("window.avancerApparitionsJeu = avancerApparitions; avancerApparitions = () => {}; true");
  await appuyer("Enter", "Enter", 13);
  await verifier('window.partieTest?.enfer && partieTest.scene.isActive()');
  if (!(await lire("Boolean(window.chuteVerifiee)"))) {
    // La première partie montre la chute d’arrivée, puis le joueur retrouve son corps et son épée.
    await verifier("partieTest.chuteTemporelle && !partieTest.corpsJoueur.visible");
    await verifier("!partieTest.chuteTemporelle && partieTest.corpsJoueur.visible && partieTest.epee.visible");
    // Les parties suivantes commencent sans chute pour garder le rythme des autres vérifications.
    await lire("window.chuteVerifiee = true; lancerChuteTemporelle = scene => { scene.chuteTemporelle = false; }; true");
  }
  assert.equal(await lire('partieTest.textures.exists("prairie")'), false);
  await verifierDecors("moderne");
  assert.ok(await lire("partieTest.chronoVague.hidden && partieTest.alerteVague.hidden"));
  assert.ok(await lire('!partieTest.cartes && partieTest.prairie.texture.key === "sol-moderne"'));
  await appuyer("c", "KeyC", 67);
  assert.ok(await lire('!document.querySelector("#terminal").open'));
  await verifier("sonClic.currentTime > 0");
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  assert.ok(await lire(`partieTest.ennemis.every(ennemi => {
    // Le dessin suit sa zone de collision et utilise une vraie image de la planche.
    const sprite = ennemi.sprite;
    const type = ennemi.espece;
    return sprite.texture.key === type.image && sprite.frame.name !== "__BASE"
      && sprite.x === ennemi.x && sprite.y === ennemi.y - ennemi.hauteur && !ennemi.visible;
  })`));
  for (const [image, fin] of [["rat", 47], ["colosse", 15], ["tireur", 15], ["explosion-tank", 9]]) {
    assert.ok(await lire(`partieTest.textures.get("${image}").has(${fin})`));
  }
  // Contrôle le décodage des PNG locaux et la découpe du gant, y compris après une relance.
  const tailles = await lire(`[...catalogueArmes.map(arme => arme.id), ...catalogueArmes.filter(arme => arme.balle).map(arme => arme.balle),
    "balle", "balleRapide", "balleSniper", "missile", "roquette"].map(nom => {
      // La texture de remplacement de Phaser ne doit pas masquer une image manquante.
      if (!partieTest.textures.exists(nom)) return null;
      const image = partieTest.textures.get(nom).getSourceImage();
      return [nom, image.naturalWidth || image.width, image.naturalHeight || image.height];
    })`);
  for (const [nom, largeur, hauteur] of tailles) {
    assert.ok(largeur > 0 && hauteur > 0, nom);
  }
  assert.deepEqual(await lire(`{
    const gant = partieTest.textures.getFrame("poings", "gant");
    [gant.cutX, gant.cutY, gant.cutWidth, gant.cutHeight];
  }`), [31, 0, 20, 19]);
  assert.ok(await lire(`bestiaire.every(type => {
    // Vérifie chaque planche, même si le tirage de cette partie ne la montre pas.
    const texture = partieTest.textures.get(type.image);
    const mort = partieTest.anims.get("mort-" + type.image);
    let debutMort = 16;
    if (type.charge || type.melee || type.attaque === "couteau") debutMort = 32;
    if (type.image === "rat" || type.melee?.debut === 32) debutMort = 48;
    if (type.tunnel) debutMort = 56;
    return texture.key === type.image && texture.has(debutMort - 1)
      && mort.frames.length === 16 && mort.frames.every((pose, i) => Number(pose.frame.name) === debutMort + i);
  }) && partieTest.textures.exists("caillou") && partieTest.textures.get("terre-mineur").has(7) && partieTest.textures.get("orbe").has(2) && partieTest.textures.get("impact-mammouth").has(11)`));
  const vuesRat = await lire(`(() => {
    // Change la direction sans déplacer le rat pour comparer les lignes à pose égale.
    const sprite = partieTest.add.image(0, 0, "rat", 0);
    const rat = { ...typesEnnemis[1], typeNom: "Rapide", x: 0, y: 0, pose: 0, sprite };
    const vues = [];
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      animerEnnemis([rat], { x, y });
      vues.push([Number(sprite.frame.name), sprite.flipX]);
    }
    sprite.destroy();
    return vues;
  })()`);
  assert.deepEqual(vuesRat, [[0, false], [0, true], [16, false], [32, false]]);
  const tirSniper = await lire(`(() => {
    // Vérifie la balle en vol puis son changement de direction après un renvoi.
    const scene = { add: partieTest.add, projectiles: [], tirsAllies: [], ennemis: [{ x: 100, y: 0 }] };
    tirerProjectile(scene, { typeNom: "Tireur", x: 0, y: 0, cibleX: 0, cibleY: 100, degats: 15 });
    const tir = scene.projectiles.pop();
    const bilan = [tir.texture.key, tir.displayWidth, tir.displayHeight, tir.angle, tir.vy, tir.degats];
    renvoyerTir(scene, tir);
    bilan.push(tir.texture.key, tir.angle);
    tir.destroy();
    return bilan;
  })()`);
  assert.deepEqual(tirSniper, ["balleSniper", 12, 12, 90, 273, 15, "balle", 0]);
  const tirTank = await lire(`(() => {
    // Le tank doit attendre et garder la cible initiale si le joueur se décale.
    const explosionsAvant = new Set(partieTest.children.list);
    const type = typesEnnemis.find(type => type.nom === "Standard");
    const tank = { ...type, typeNom: type.nom, x: 0, y: 0, prochainTir: 0, viseeRestante: 0 };
    const joueur = { x: 390, y: 0, pv: 100, prochainDegat: 0 };
    const scene = {
      cameras: { main: { worldView: new Phaser.Geom.Rectangle(-320, -240, 640, 480) } },
      add: partieTest.add, tweens: partieTest.tweens, telegraphes: partieTest.telegraphes,
      joueur, projectiles: [], ennemis: [], tirsAllies: [], competences: {},
    };
    deplacerEnnemis([tank], joueur, 16, [], scene, 0);
    joueur.y = 200;
    deplacerEnnemis([tank], joueur, 1099, [], scene, 1099);
    const avant = scene.projectiles.length;
    deplacerEnnemis([tank], joueur, 1, [], scene, 1100);
    const tir = scene.projectiles[0];
    const resultat = [avant, tir.texture.key, tir.cibleY, tank.prochainTir];
    mettreAJourProjectiles(scene, 100, 1200);
    const premierPas = tir.x;
    mettreAJourProjectiles(scene, 100, 1300);
    resultat.push(tir.x - premierPas > premierPas);
    // Une esquive de 120 pixels sort de la zone. À 60 pixels, un seul impact est attendu.
    joueur.y = 120;
    mettreAJourProjectiles(scene, 1000, 2300);
    resultat.push(joueur.pv, scene.projectiles.length);
    joueur.y = 60;
    tirerProjectile(scene, tank);
    mettreAJourProjectiles(scene, 1000, 3300);
    resultat.push(joueur.pv, scene.projectiles.length);
    // Vérifie aussi le renvoi d’une image Phaser au lieu d’un simple carré.
    const cible = scene.add.rectangle(100, 0, 20, 20);
    cible.pv = 50;
    scene.ennemis.push(cible);
    tirerProjectile(scene, tank);
    renvoyerTir(scene, scene.projectiles.pop());
    avancerTirs(scene, 250);
    resultat.push(cible.pv, scene.tirsAllies.length);
    // Les deux impacts et le missile renvoyé doivent jouer la même animation.
    window.impactsTest = partieTest.children.list.filter(objet => !explosionsAvant.has(objet) && objet.texture?.key === "explosion-tank");
    resultat.push(impactsTest.length);
    cible.destroy();
    return resultat;
  })()`);
  assert.deepEqual(tirTank, [0, "missile", 0, 4200, true, 100, 0, 75, 0, 25, 0, 3]);
  await verifier('impactsTest.every(e => !e.active)');
  const bilan = await lire(`(() => {
    // Mesure la limite, les dégâts conservés et les PV d’un renfort.
    const scene = partieTest;
    // L’épée frappe seule pendant les vérifications : la cible doit être un ennemi encore intact.
    const cible = scene.ennemis.find(ennemi => !ennemi.espece.allure && ennemi.pv === ennemi.pvMax);
    const bases = { Standard: 100, Rapide: 20, Tireur: 40 };
    const base = bases[cible.typeNom];
    // Sans renforts, les survivants et les ennemis éliminés forment toujours la horde de départ.
    const valeurs = [scene.ennemis.length + scene.totalEliminations, cible.pv - base];
    cible.pv -= 5;
    avancerEnfer(scene, 29999 - scene.tempsEnfer);
    valeurs.push(scene.ennemis.length, cible.pv - base);
    avancerEnfer(scene, 1);
    valeurs.push(cible.pv - base, cible.pvMax - base);
    scene.ennemis.pop().destroy();
    avancerEnfer(scene, 30000);
    const renfort = scene.ennemis.at(-1);
    const bonus = renfort.espece.allure ? 0 : 20;
    valeurs.push(scene.ennemis.length, renfort.pv - bases[renfort.typeNom] - bonus, cible.pv - base);
    // Simule une partie où Vampire s’est déclenché une fois.
    scene.competences.Vampire = 1;
    scene.eliminations = 15;
    scene.tempsSurvie = 127500;
    scene.niveau = 2;
    const avant = scene.totalEliminations;
    for (const ennemi of scene.ennemis.slice(0, 6)) {
      blesserEnnemi(ennemi, ennemi.pv, scene);
    }
    declencherMort(scene);
    valeurs.push(scene.totalEliminations - avant, scene.eliminations);
    return valeurs;
  })()`);
  assert.deepEqual(bilan, [100, 0, 180, -5, 5, 10, 180, 0, 15, 6, 1]);
  // Les parties suivantes retrouvent les vrais renforts.
  await lire("avancerApparitions = avancerApparitionsJeu; true");
  await verifier('finPartie.open');
  assert.ok(await lire('finPartie.open && document.querySelector("#competences-fin").textContent.includes("Vampire")'));
  assert.deepEqual(await lire('Array.from(document.querySelectorAll("#bilan dd"), caseBilan => caseBilan.textContent)'),
    ["02:07", String(await lire("partieTest.totalEliminations")), "2"]);
  await appuyer("Enter", "Enter", 13);
  await verifier('partieTest.enfer && !partieTest.estMort && partieTest.ennemis.every(e => e.pv === typesEnnemis.find(t => t.nom === e.typeNom).pvEnfer)');
  assert.ok(await lire("!finPartie.open && partieTest.tempsSurvie < 127500 && partieTest.totalEliminations === 0"));
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("#pause").open && partieTest.scene.isPaused()');
  const tempsPause = await lire("partieTest.tempsSurvie");
  await appuyer("ArrowDown", "ArrowDown", 40);
  await appuyer("Enter", "Enter", 13);
  await verifier("pause.open && document.activeElement === volumeMusique");
  await clic("ouvrir-commandes");
  await verifier("!commandes.hidden && partieTest.scene.isPaused() && musiqueMenu.paused");
  await appuyer("Escape", "Escape", 27);
  await verifier("!parametres.hidden && document.activeElement === ouvrirCommandes");
  await verifierNavigationParametres();
  await appuyer("ArrowRight", "ArrowRight", 39);
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier("document.activeElement === ouvrirCommandes");
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open && document.activeElement === parametresPause");
  assert.equal(await lire("partieTest.tempsSurvie"), tempsPause);
  await appuyer("ArrowDown", "ArrowDown", 40);
  await appuyer("Enter", "Enter", 13);
  await verifier('!document.querySelector("#menu").hidden');
}

async function verifierActives() {
  // Améliore la Nova avant de remplir la barre, vérifie la réserve et échange deux touches en pause.
  await lire(`window.numeroActive = 0;
    tirerCompetences = function () {
      // La troisième récompense propose le niveau 2 de Nova de glace.
      return [actives[[0, 1, 1, 2, 3][numeroActive++]], boosts[0], boosts[1]];
    };
    partieTest.proposerCompetences(5);`);
  await verifier('partieTest.scene.isPaused() && document.querySelector("#choix button")');
  for (let i = 0; i < 5; i++) {
    assert.ok(await lire('!document.querySelector("#choix .carte-arme")'));
    assert.equal(await lire('document.querySelector("#choix button:first-child .palier")?.textContent || ""'), i === 2 ? "Niv. 2" : "");
    if (i === 2) assert.match(await lire('document.querySelector("#choix button").getAttribute("aria-description")'), /1,6 s/);
    await verifier('document.querySelector("#choix:not(.tirage) button")');
    await lire('document.querySelector("#choix button").click()');
  }
  await lire("tirerCompetences = tirageInitial; true");
  await verifier("partieTest.scene.isActive()");
  assert.deepEqual(await lire("partieTest.equipees.map(c => c.nom)"), ["Boule de feu", "Nova de glace", "Éclair en chaîne"]);
  await appuyer("e", "KeyE", 69);
  await verifier('partieTest.recharges["Nova de glace"] > 0 && partieTest.sorts.length === 1');
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isPaused() && document.querySelectorAll("#capacites button").length === 4');
  const recharge = await lire('partieTest.recharges["Nova de glace"]');
  // Une amélioration ne rallonge pas un gel en cours et ne rend pas la touche disponible.
  assert.deepEqual(await lire(`(() => {
    const scene = partieTest;
    scene.ajouterRecompense(actives[1]);
    scene.ajouterRecompense(actives[1]);
    return [scene.competences["Nova de glace"], scene.sorts[0].carte.duree,
      scene.recharges["Nova de glace"], scene.equipees.indexOf(actives[1])];
  })()`), [3, 1600, recharge, 1]);
  await lire('document.querySelector("#capacites button").click()');
  assert.equal(await lire('document.querySelector("#capacites small").textContent'), "130 dégâts");
  assert.match(await lire('document.querySelector("#fiche p").textContent'), /70 dégâts.*6 brûlures de 10/);
  assert.equal(await lire('document.querySelector("#fiche .valeurs").textContent'), "Recharge 6 s · Total 130 dégâts");
  assert.equal(await lire('statistiquesObjet(partieTest, actives[4])'), "140 dégâts par cible · Recharge 15 s");
  await lire('document.querySelectorAll("#capacites button")[3].click()');
  await appuyer("a", "KeyA", 65);
  assert.equal(await lire('partieTest.equipees[0].nom'), "Tornade");
  await lire(`document.querySelectorAll("#capacites button")[1].click();
    document.querySelector('[aria-label="Nova de glace sur A"]').click();`);
  assert.deepEqual(await lire("partieTest.equipees.map(c => c.nom)"), ["Nova de glace", "Tornade", "Éclair en chaîne"]);
  assert.equal(await lire('partieTest.recharges["Nova de glace"]'), recharge);
  assert.equal(await lire('document.querySelector(".affectation [aria-pressed=true]").textContent'), "A");
  assert.equal(await lire('document.querySelectorAll("#capacites b:not(:empty)").length'), 3);
  await lire(`partieTest.competences.Amplification = 2;
    partieTest.competences.Concentration = 5;
    document.querySelector("#capacites button").click();`);
  assert.match(await lire('document.querySelector("#fiche p").textContent'), /84 dégâts.*6 brûlures de 12/);
  assert.equal(await lire('document.querySelector("#fiche .valeurs").textContent'), "Recharge 4 s · Total 156 dégâts");
  assert.equal(await lire('statistiquesObjet(partieTest, actives[4])'), "168 dégâts par cible · Recharge 10 s");
  await lire('delete partieTest.competences.Amplification; delete partieTest.competences.Concentration');
  await appuyer("i", "KeyI", 73);
  await verifier("partieTest.scene.isActive()");
  await appuyer("a", "KeyA", 65);
  await attendre(80);
  assert.equal(await lire("partieTest.sorts.length"), 1);

  // Lance la tornade à l’arrêt après avoir tourné le regard vers le haut.
  const haut = { key: "ArrowUp", code: "ArrowUp", windowsVirtualKeyCode: 38 };
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", ...haut });
  await verifier("partieTest.joueur.regardY === -1");
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", ...haut });
  await verifier("partieTest.joueur.marcheY === 0");
  await appuyer("e", "KeyE", 69);
  await verifier('partieTest.sorts.some(s => s.nom === "Tornade" && s.angle === -Math.PI / 2 && s.y < partieTest.joueur.y)');
}

async function verifierProjectilesElites() {
  // Compare chaque tir ordinaire à son équivalent élite dans Phaser.
  assert.ok(await lire(`{
    const scene = { add: partieTest.add, projectiles: [] };
    for (const type of bestiaire) {
      if (!type.porteeTir || (type.charge && !type.salve && type.attaque !== "rafale")) continue;
      for (const espece of [type, creerElite(type)]) {
        const ennemi = { espece, typeNom: type.nom, x: 0, y: 0, cibleX: 120, cibleY: 0, porteeTir: type.porteeTir };
        if (type.salve) lancerSalve(scene, ennemi);
        else tirerProjectile(scene, ennemi);
      }
      const nombre = type.salve || 1;
      for (let i = 0; i < nombre; i++) {
        const normal = scene.projectiles[i];
        const elite = scene.projectiles[i + nombre];
        if (type.attaque === "pierre") {
          if (normal.displayWidth !== 21 || elite.displayWidth !== 42 ||
              normal.displayHeight !== 21 || elite.displayHeight !== 42) throw Error("Taille des pierres");
          for (const pierre of [normal, elite]) {
            const bord = pierre.x + pierre.displayWidth / 2 + 3;
            const joueur = { x: bord + 1, y: pierre.y, displayWidth: 16, displayHeight: 16, pv: 100, prochainDegat: 0 };
            const essai = { joueur, projectiles: [pierre] };
            pierre.degats = 15;
            if (mettreAJourProjectiles(essai, 0, 0)) throw Error("Impact hors de la pierre");
            joueur.x = bord;
            if (!mettreAJourProjectiles(essai, 0, 0)) throw Error("Bord de la pierre ignoré");
          }
          scene.projectiles.length = 0;
          continue;
        }
        if (Math.abs(elite.displayWidth / normal.displayWidth - 1.35) > 0.001 ||
            Math.abs(elite.displayHeight / normal.displayHeight - 1.35) > 0.001 ||
            elite.width !== normal.width || elite.height !== normal.height) throw Error(type.image);
      }
      viderCombat(scene.projectiles);
    }
    true;
  }`));
}

async function verifierElite() {
  // Contrôle la résistance et l’apparence de l’élite dans Phaser.
  assert.ok(await lire(`{
    const scene = partieTest;
    // Les premières vagues n’ont pas d’élite : le test en ajoute une.
    creerEnnemi(scene, creerElite(bestiaire.find(type => type.image === "rat")), scene.joueur.x + 400, scene.joueur.y);
    const elite = scene.ennemis.at(-1);
    if (!elite.espece.elite || elite.couronne) throw Error("Apparence de l’élite");
    if (scene.ennemis.some(e => e.hud)) throw Error("Jauge ordinaire");
    for (let i = 0; i < 5; i++) blesserEnnemi(elite, 30, scene);
    elite.pv > 0;
  }`));
}

async function partie(nombre) {
  // Vérifie l’inventaire initial, la conservation du tirage et les améliorations.
  await lire('window.anciennePartie = window.partieTest?.competences; true');
  await clic("infini");
  await verifier('!difficulte.hidden && !infini.offsetWidth && !musiqueMenu.paused');
  await clic("retour-difficulte");
  await verifier('difficulte.hidden && document.activeElement === infini');
  await clic("infini");
  await clic("normal");
  await verifier('window.partieTest?.competences !== window.anciennePartie && partieTest.cristaux');
  assert.equal(await lire("partieTest.enfer"), false);
  assert.ok(await lire("partieTest.ennemis.length === partieTest.vague.total"));
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  await verifier('partieTest.prairie.width === innerWidth && partieTest.prairie.height === innerHeight');
  assert.ok(await lire('partieTest.prairie.texture.key === "sol-" + partieTest.vague.epoque'));
  assert.ok(await lire('epoquesCartes.every(nom => partieTest.textures.exists("sol-" + nom) && partieTest.textures.get("sol-" + nom).getSourceImage().naturalWidth === 2048)'));
  await verifierDecors(await lire("partieTest.vague.epoque"));
  assert.deepEqual(await lire('[partieTest.niveau, partieTest.xp, partieTest.cristaux.length]'), [1, 0, 0]);
  assert.ok(await lire('!document.getElementById("ouvrir")'));
  if (nombre === 1) {

    await verifierProjectilesElites();
    await verifierElite();
    await verifierCharges();
    // Force 30 points de danger en ennemis de contact modernes.
    await lire(`viderCombat(partieTest.ennemis);
      partieTest.mondes = [];
      partieTest.vague = creerVague(1, () => 0, partieTest.mondes);
      faireEntrerVague(partieTest);`);
    assert.equal(await lire("partieTest.ennemis.length"), 12);
    await verifierEpee();
    await verifierCapacites();
    await verifierCombinaisons();
  }
  await appuyer("i", "KeyI", 73);
  await verifier('document.querySelector("dialog").open && document.querySelector("#armes canvas")?.width > 0');
  assert.equal(await lire('document.querySelector("#armes small").textContent'), "30 dégâts");
  assert.doesNotMatch(await lire('document.querySelector("#personnage").textContent'), /Vitesse|Expérience|Dégâts/);
  assert.equal(await lire('document.querySelector("#fiche .valeurs").textContent'), "Cadence 2 / s · Portée 89 px");
  assert.ok(await lire('!document.querySelector("#passifs button, #capacites button")'));
  assert.ok(await lire(`{
    const panneau = document.querySelector("dialog");
    const portrait = document.querySelector(".portrait");
    panneau.offsetWidth === innerWidth && panneau.offsetHeight === innerHeight &&
      panneau.scrollWidth === innerWidth && panneau.scrollHeight === innerHeight &&
      portrait.offsetWidth > 0 && portrait.offsetHeight > 0;
  }`));
  assert.ok(await lire('document.querySelector("#basculer").hidden'));
  await verifier('partieTest.scene.isPaused()');
  const tempsPause = await lire("partieTest.tempsCoup");
  await attendre(100);
  assert.equal(await lire("partieTest.tempsCoup"), tempsPause);
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isActive()');

  await lire(`window.tirageInitial = tirerCompetences;
    tirerCompetences = function (arme, niveaux) {
      // Vérifie soit les prises cumulées, soit trois raretés aux durées distinctes.
      if (${nombre} === 26) {
        const ordre = ["Sprint", "Puissance", "Aimant", "Ruée", "Agilité"];
        const disponibles = regrouperCompetences(arme, niveaux).flat();
        const premiere = ordre.map(nom => disponibles.find(c => c.nom === nom)).find(Boolean);
        if (!premiere) return [boosts[5], boosts[1], boosts[6]];
        return [premiere, ...disponibles.filter(c => c !== premiere).slice(0, 2)];
      }
      return [boosts[0], boosts.find(carte => carte.nom === "Bénédiction"),
        passives.find(carte => carte.nom === "Chronos")];
    };`);
  const pvRestants = await lire(`(() => {
    // Relève les PV de chaque cible après chaque impact de 30 dégâts.
    const scene = partieTest;
    const cibles = [];
    for (const type of typesEnnemis) {
      const cible = scene.add.rectangle(85, cibles.length * 25 - 25, type.taille, type.taille);
      cible.pv = type.pvMax;
      cibles.push(cible);
    }
    const vague = scene.ennemis;
    scene.ennemis = cibles.slice();
    scene.visee = 0;
    const bilan = [];
    for (let i = 0; i < 12; i++) {
      scene.coupLame++;
      toucherEnnemis(scene, -Math.PI / 3, Math.PI / 3);
      bilan.push([cibles[0].pv, cibles[1].pv, cibles[2].pv]);
    }
    scene.ennemis = vague;
    return bilan;
  })()`);
  assert.deepEqual(pvRestants, [
    [330, 0, 40], [300, 0, 10], [270, 0, 0], [240, 0, 0],
    [210, 0, 0], [180, 0, 0], [150, 0, 0], [120, 0, 0],
    [90, 0, 0], [60, 0, 0], [30, 0, 0], [0, 0, 0],
  ]);
  await verifier('partieTest.cristaux.length === 3 && partieTest.xp === 0');
  assert.ok(await lire("partieTest.cristaux.every(c => c.points === 2)"));
  await lire(`for (let i = 0; i < 12; i++) deposerCristal(partieTest, 85, 0);
    partieTest.joueur.x = 45;`);
  await verifier('partieTest.niveau === 2 && document.querySelector("dialog").open');
  assert.deepEqual(await lire('[partieTest.cristaux.length, partieTest.xp, partieTest.seuil]'), [0, 0, 50]);
  await verifier('partieTest.scene.isPaused()');
  // L’annonce du niveau précède le tirage et couvre l’écran.
  assert.equal(await lire('document.querySelector("#montee-niveau").textContent'), "Niveau 2");
  assert.ok(await lire('document.querySelector("#montee-niveau").getBoundingClientRect().width >= innerWidth - 1'));
  await verifier('!document.querySelector("#montee-niveau:not([hidden])")');
  const propositions = await lire('document.querySelector("#choix").innerText');
  assert.equal(await lire('document.querySelector("#titre").textContent'), "Choisis une compétence");
  assert.ok(await lire('document.querySelector("#montee-niveau").hidden'));
  assert.equal(await lire('document.querySelectorAll("#choix button").length'), 3);
  assert.equal(await lire('getComputedStyle(document.querySelector("dialog")).backgroundColor'), "rgba(0, 0, 0, 0)");
  assert.ok(await lire('["#vie", "#actives"].every(id => getComputedStyle(document.querySelector(id)).visibility === "hidden")'));
  const mouvementReduit = await lire('matchMedia("(prefers-reduced-motion: reduce)").matches');
  if (mouvementReduit) {
    assert.equal(await lire('getComputedStyle(document.querySelector("#choix")).animationName'), "none");
    assert.equal(await lire('document.querySelectorAll("#choix .tourne").length'), 0);
  } else if (nombre === 1) {
    assert.ok(await lire(`(() => {
      // Les touches et le clic doivent laisser la carte mythique se révéler à son rythme.
      const carte = document.querySelector("#choix button");
      for (const key of ["ArrowRight", "Enter", " ", "i"]) {
        carte.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      }
      carte.click();
      return !!document.querySelector("#choix.tirage .tourne") && !document.querySelector("#choix").hidden;
    })()`));
    await verifier('document.querySelector("#choix button.revele") && document.querySelectorAll("#choix .tourne").length === 2');
    await verifier('document.querySelector("#choix button:nth-child(2).revele") && document.querySelector("#choix .tourne")');
    await verifier('document.querySelectorAll("#choix .revele").length === 3');
    assert.ok(await lire('!document.querySelector("#choix.tirage")'));
  }
  if (nombre === 1) {
    // Vérifie les décors et les noms une fois les trois cartes révélées.
    assert.equal(await lire('document.querySelectorAll("#choix .decor-arme").length'), 3);
    assert.match(await lire('document.querySelector("#choix button").getAttribute("aria-label")'), /Statistiques/);
    assert.equal(await lire('document.querySelectorAll("#choix button")[0].dataset.categorie'), "boostStat");
    assert.equal(await lire('document.querySelectorAll("#choix .bande").length'), 3);
  }
  await verifier('!document.querySelector("#choix.tirage")');
  if (nombre === 1) await lire('tirerCompetences = tirageInitial; true');
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("dialog").open && !document.querySelector("#choix").hidden');
  for (const [touche, numero, carte] of [["ArrowLeft", 37, 3], ["ArrowDown", 40, 1], ["ArrowRight", 39, 2], ["ArrowUp", 38, 1], ["ArrowRight", 39, 2]]) {
    await appuyer(touche, touche, numero);
    await verifier('document.activeElement === document.querySelector("#choix button:nth-child(' + carte + ')")');
  }
  // La souris reprend la sélection des flèches, puis les flèches reprennent celle de la souris.
  const enSurbrillance = `[...document.querySelectorAll("#choix button")].map(carte => {
    return getComputedStyle(carte).filter.includes("255, 246, 219");
  })`;
  const survol = await lire(`{
    const zone = document.querySelector("#choix button:nth-child(3)").getBoundingClientRect();
    ({ x: zone.x + zone.width / 2, y: zone.y + zone.height / 2 });
  }`);
  await envoyer("Input.dispatchMouseEvent", { type: "mouseMoved", ...survol });
  await verifier('document.activeElement === document.querySelector("#choix button:nth-child(3)")');
  assert.deepEqual(await lire(enSurbrillance), [false, false, true]);
  await appuyer("ArrowLeft", "ArrowLeft", 37);
  await verifier('document.activeElement === document.querySelector("#choix button:nth-child(2)")');
  assert.deepEqual(await lire(enSurbrillance), [false, true, false]);
  await appuyer("i", "KeyI", 73);
  await verifier('!document.querySelector("#acquises").hidden');
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("dialog").open && document.querySelector("#choix button")?.offsetWidth');
  assert.ok(await lire('document.activeElement === document.querySelector("#choix button:nth-child(2)")'));
  assert.equal(await lire('document.querySelector("#choix").innerText'), propositions);
  assert.equal(await lire('getComputedStyle(document.querySelector("#choix button")).animationName'), "none");
  if (nombre === 1) {
    // Au retour de l’inventaire, seul le symbole gagné doit rester sur chaque paysage.
    assert.equal(await lire('document.querySelectorAll("#choix .jackpot").length'), 2);
    for (const rang of [4, 5]) {
      const carte = '#choix [data-rang="' + rang + '"]';
      assert.equal(await lire(`getComputedStyle(document.querySelector('${carte} .decor-arme')).opacity`), "1");
      assert.deepEqual(await lire(`[...document.querySelectorAll('${carte} .bande span')].slice(0, 3).map(symbole => {
        // Compare les deux voisins au symbole central.
        return getComputedStyle(symbole).visibility;
      })`), ["hidden", "visible", "hidden"]);
    }
    assert.equal(await lire('document.querySelectorAll("#choix i, #choix .revele").length'), 0);
  }
  assert.ok(await lire(`[...document.querySelectorAll("#choix .bande")].every(bande => {
    // Le deuxième symbole reste centré après la fin de la rotation.
    const symbole = bande.children[1].getBoundingClientRect();
    const fenetre = bande.parentElement.getBoundingClientRect();
    return Math.abs(symbole.left + symbole.right - fenetre.left - fenetre.right) < 2
      && Math.abs(symbole.top + symbole.bottom - fenetre.top - fenetre.bottom) < 2;
  })`));
  for (let i = 0; i < nombre; i++) {
    await verifier('document.querySelector("#choix button")?.offsetWidth');
    assert.equal(await lire("partieTest.competences.Sprint || 0"), Math.min(i, 4));
    await verifier('document.querySelector("#choix:not(.tirage) button")');
    await lire('document.querySelector("#choix button").click()');
    if (i === 0 && nombre === 26) {
      await verifier('partieTest.scene.isActive()');
      // Regroupe les 25 paliers suivants pour vérifier les choix en attente.
      // Ils coûtent 7 250 XP : 1 812 cristaux jaunes de 4 points et un bleu de 2 points.
      await lire(`for (let i = 0; i <= 1812; i++) {
        deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y, i < 1812);
      }`);
      await verifier('partieTest.niveau === 27 && partieTest.scene.isPaused()');
    }
  }
  await verifier('!document.querySelector("dialog").open && partieTest.scene.isActive()');
  assert.ok(await lire('["#vie", "#actives"].every(id => getComputedStyle(document.querySelector(id)).visibility === "visible")'));
  await appuyer("i", "KeyI", 73);
  await verifier('document.querySelector("#passifs button")?.offsetWidth');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.querySelector("#fiche h3").textContent === "Sprint"');
  if (nombre === 26) {
    assert.equal(await lire('document.querySelectorAll("#passifs button").length'), 5);
    assert.equal(await lire('partieTest.competences.Sprint'), 4);
    assert.equal(await lire('partieTest.competences.Puissance'), 10);
    assert.match(await lire('document.querySelector("#acquises").innerText'), /×4\/4.*\+40 % de vitesse/s);
    assert.equal(await lire("partieTest.xp"), 0);
  }
  const effet = await lire('document.querySelector("#fiche p").textContent');
  await clic("fermer");
  await verifier('partieTest.scene.isActive()');
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("#pause").open && partieTest.scene.isPaused()');
  assert.ok((await lire('document.querySelector("#recap").textContent')).includes(effet));
  await appuyer("Escape", "Escape", 27);
  await verifier('partieTest.scene.isActive()');
  if (nombre === 26) {
    await lire(`for (let i = 0; i < 275; i++) {
      deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y);
    }`);
    await verifier('partieTest.niveau === 28 && document.querySelector("#choix:not(.tirage) button")?.offsetWidth');
    await lire("tirerCompetences = tirageInitial; true");
    await appuyer("ArrowRight", "ArrowRight", 39);
    await appuyer("Enter", "Enter", 13);
    await verifier('partieTest.scene.isActive()');
    assert.deepEqual(await lire('[partieTest.joueur.pv, partieTest.joueur.pvMax]'), [110, 110]);
  }
  if (nombre === 1) {
    await verifier('partieTest.scene.isActive()');
    await verifierActives();
    await lire(`deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y);
      declencherMort(partieTest);`);
    await verifier('finPartie.open');
    assert.deepEqual(await lire('[partieTest.xp, partieTest.cristaux.length]'), [0, 1]);
    await lire(`for (const contexte of [partieTest.prairie.context, partieTest.prairie.fillContext]) {
      contexte.getImageData = function () {
        // Simule le refus de Zen de relire une toile contenant une image locale.
        throw new DOMException("Lecture interdite", "SecurityError");
      };
    }
    boutonsFin[0].click();`);
    await verifier('!partieTest.estMort && partieTest.niveau === 1 && partieTest.cristaux.length === 0');
    await verifier('partieTest.cameras.main.zoom === 1 && partieTest.tempsSurvie > 0');
    assert.deepEqual(await lire('[partieTest.equipees, partieTest.recharges, partieTest.sorts]'), [[], {}, []]);
    assert.deepEqual(await lire('[partieTest.xp, partieTest.joueur.pv, partieTest.competences]'), [0, 100, {}]);
    assert.ok(await lire("partieTest.armesPossedees.length === 1 && partieTest.armesPossedees[0] === epeeMetal"));
    await verifierBatte();
    await verifierProgressionArmes();
    await verifierVagues();
    await verifierLimitesCartes();
    await verifierTerminal();
  }
  await appuyer("Escape", "Escape", 27);
  // La fenêtre HTML peut s’ouvrir avant que Phaser ait suspendu la scène.
  await verifier("pause.open && partieTest.scene.isPaused()");
  await clic("parametres-pause");
  await clic("ouvrir-commandes");
  await clic("retour-commandes");
  await clic("retour-parametres");
  assert.ok(await lire("pause.open && partieTest.scene.isPaused()"));
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
  await verifier("!musiqueMenu.paused && musiqueMenu.currentTime > 0");
}

async function ouvrirTerminal() {
  // Le champ peut recevoir le clavier avant que Phaser ait mis la partie en pause.
  await appuyer("c", "KeyC", 67);
  await verifier('partieTest.scene.isPaused() && document.activeElement.id === "commande"');
}

async function verifierTerminal() {
  // Attribue des cartes au clavier sans consommer de niveau ni lancer de sort.
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", key: "c", code: "KeyC", text: "c", windowsVirtualKeyCode: 67 });
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", key: "c", code: "KeyC", windowsVirtualKeyCode: 67 });
  await verifier('partieTest.scene.isPaused() && document.activeElement.id === "commande"');
  assert.equal(await lire("document.activeElement.value"), "");
  const temps = await lire("partieTest.tempsSurvie");
  await envoyer("Input.insertText", { text: "/help" });
  await appuyer("Enter", "Enter", 13);
  const aide = await lire('document.querySelector("#terminal output").innerText');
  assert.match(aide, /\/help/);
  const noms = await lire('[...catalogueArmes, ...catalogue].map(carte => carte.nom.toLowerCase())');
  assert.ok(aide.includes("/give all —"));
  assert.ok(aide.includes("/deny —"));
  assert.ok(aide.includes("/invincible —"));
  const commandes = aide.split("\n").filter(ligne => ligne.startsWith("/give ") && !ligne.startsWith("/give <") && !ligne.startsWith("/give all —"));
  assert.deepEqual(commandes.map(ligne => ligne.split("·")[0].trim().slice(6)).sort(), noms.sort());
  assert.ok(await lire(`{
    const sortie = document.querySelector("#terminal output");
    sortie.scrollTop = sortie.scrollHeight;
    sortie.scrollTop > 0 && sortie.getBoundingClientRect().bottom <= innerHeight;
  }`));
  assert.equal(await lire('partieTest.competences.Tornade'), undefined);
  // Le mini-boss précédent peut avoir donné une deuxième famille.
  await envoyer("Input.insertText", { text: "/resetarmes" });
  await appuyer("Enter", "Enter", 13);
  assert.deepEqual(await lire("partieTest.armesPossedees.map(arme => arme.id)"), ["epee"]);
  for (const nom of ["mammouths", "katana", "katana", "vitalite", "dash prolongé", "dash prolongé", "dash prolongé", "dash prolongé"]) {
    await envoyer("Input.insertText", { text: "/give " + nom });
    await appuyer("Enter", "Enter", 13);
  }
  assert.equal(await lire('document.querySelector("#terminal output").textContent'), "Dash prolongé au maximum.");
  assert.equal(await lire("partieTest.tempsSurvie"), temps);
  // Le test précédent a déjà placé Arrêt du temps sur A.
  assert.deepEqual(await lire("partieTest.equipees.map(c => c.nom)"), ["Arrêt du temps", "Vague de mammouths"]);
  assert.deepEqual(await lire('partieTest.armesPossedees.map(arme => arme.id)'), ["katana"]);
  assert.deepEqual(await lire('[partieTest.niveau, partieTest.joueur.pvMax, partieTest.competences["Dash prolongé"]]'), [1, 110, 3]);
  // Un numéro invalide conserve la pause et la vague en cours.
  await lire('document.getElementById("numero-vague").value = "0"');
  await clic("lancer-vague");
  assert.ok(await lire('document.getElementById("terminal").open && partieTest.vague.numero === 102'));
  await lire('document.getElementById("numero-vague").value = "16"');
  await clic("lancer-vague");
  await verifier('partieTest.scene.isActive() && !document.querySelector("dialog[open]")');
  assert.deepEqual(await lire('[partieTest.vague.numero, partieTest.vague.danger, partieTest.niveau, partieTest.joueur.pvMax]'), [16, 165, 1, 110]);
  await verifier("!partieTest.chronoVague.hidden && partieTest.alerteVague.hidden");
  assert.ok(await lire('partieTest.ennemis.length === partieTest.vague.total && partieTest.projectiles.length === 0'));
  await appuyer("e", "KeyE", 69);
  await verifier('partieTest.sorts.some(sort => sort.nom === "Vague de mammouths")');

  // Remplit deux fois l’inventaire pour vérifier que les bonus ne se cumulent pas.
  await ouvrirTerminal();
  for (let i = 0; i < 2; i++) {
    await envoyer("Input.insertText", { text: "/give all" });
    await appuyer("Enter", "Enter", 13);
    assert.ok(await lire("partieTest.armesPossedees.some(arme => arme.famille === \"pistolet\")"));
    assert.ok(await lire("catalogue.every(carte => !compatiblePassif(carte, partieTest.competences) || partieTest.competences[carte.nom] > 0)"));
    assert.ok(await lire("partieTest.armesPossedees.length === 2"));
    assert.deepEqual(await lire('[partieTest.joueur.pvMax, partieTest.competences["Dash prolongé"], partieTest.competences.Sprint]'), [110, 3, 1]);
  }
  await appuyer("Escape", "Escape", 27);
  await verifier("partieTest.scene.isActive()");
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isPaused() && document.querySelector("dialog").open && document.querySelectorAll("#capacites button").length === actives.length');
  await lire('document.querySelector("#capacites button").click()');
  assert.ok(await lire('document.querySelectorAll(".affectation button").length === touchesActives.length'));
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isActive() && !document.querySelector("dialog[open]")');
  await verifierRetraitInventaire();
}

async function verifierRetraitInventaire() {
  // Vérifie que la lame de départ attaque encore après deux remises à zéro.
  await ouvrirTerminal();
  await envoyer("Input.insertText", { text: "/invincible" });
  await appuyer("Enter", "Enter", 13);
  assert.ok(await lire("partieTest.invincibleTerminal"));
  const progression = await lire("[partieTest.niveau, partieTest.xp, partieTest.vague.numero]");
  for (const commande of ["/deny", "/deny"]) {
    await envoyer("Input.insertText", { text: commande });
    await appuyer("Enter", "Enter", 13);
    assert.deepEqual(await lire("[partieTest.armesPossedees.map(arme => arme.id), partieTest.competences, partieTest.equipees, partieTest.sorts, partieTest.recharges]"), [["epee"], {}, [], [], {}]);
    assert.deepEqual(await lire("[partieTest.niveau, partieTest.xp, partieTest.vague.numero]"), progression);
    assert.equal(await lire("partieTest.joueur.pvMax"), 100);
  }
  await appuyer("Escape", "Escape", 27);
  await verifier("partieTest.scene.isActive() && partieTest.epee.visible");
  await attendre(200);
  assert.ok(await lire("partieTest.tempsCoup > 0 && !partieTest.tirsAllies.length && !partieTest.fantomes.length"));
  await ouvrirTerminal();
  const impact = "infligerDegatsJoueur(partieTest.joueur, 5, 0, 0, partieTest.tempsSurvie, partieTest); partieTest.joueur.pv";
  const pv = await lire("partieTest.joueur.pv");
  assert.equal(await lire(impact), pv);
  await envoyer("Input.insertText", { text: "/invincible" });
  await appuyer("Enter", "Enter", 13);
  assert.equal(await lire(impact), pv - 5);
  await envoyer("Input.insertText", { text: "/arme pistolet" });
  await appuyer("Enter", "Enter", 13);
  await appuyer("Escape", "Escape", 27);
  await verifier("partieTest.scene.isActive() && partieTest.armesActives.length === 1 && partieTest.epee.visible");
  await lire('donnerObjet(partieTest, "/resetarmes")');
  await verifier("partieTest.epee.visible && partieTest.lameEquipee === epeeMetal");
}

async function verifierLimitesCartes() {
  // Lit le niveau et la phrase courte des cartes sans changer les compétences du joueur.
  const limites = await lire(`{
    const scene = { competences: { "Dash prolongé": 2 } };
    const lignes = [];
    for (const nom of ["Dash prolongé", "Sprint", "Carapace", "Vampire"]) {
      const carte = boosts.concat(passives).find(c => c.nom === nom);
      const bouton = creerCarte(carte, scene);
      lignes.push([bouton.querySelector(".palier")?.textContent || "", bouton.querySelector(".effet").textContent]);
    }
    lignes;
  }`);
  assert.deepEqual(limites, [
    ["Niv. 3", "Dash plus long"], ["", "+10 % de vitesse"], ["", "−4 % de dégâts reçus"], ["", "+2 PV toutes les 20 éliminations"],
  ]);
}

async function verifierChronoVague() {
  // Contrôle le format, la couleur et la durée des alertes sans faire avancer le combat.
  const affichages = await lire(`{
    const chrono = partieTest.chronoVague;
    const alerte = partieTest.alerteVague;
    const scene = { chronoVague: chrono, alerteVague: alerte, tempsSurvie: 0 };
    const lignes = [];
    for (const [numero, temps] of [[2, 64000], [2, 57000.00000001], [2, 10000], [4, 10001], [4, 10000], [4, 8000], [9, 10000], [14, 3000]]) {
      if (scene.vague?.numero !== numero) scene.vague = { numero };
      scene.prochainSpawnEnnemi = temps;
      afficherChronoVague(scene);
      lignes.push([chrono.textContent, chrono.className, alerte.hidden ? "" : alerte.textContent]);
      if (chrono.getBoundingClientRect().right >= partieTest.indicateurVague.getBoundingClientRect().left) throw Error("Chrono décalé");
    }
    lignes;
  }`);
  assert.deepEqual(affichages, [
    ["1 : 04", "", ""], ["0 : 57", "", ""], ["0 : 10", "", ""], ["0 : 11", "", ""],
    ["0 : 10", "mini-boss", "Il reste 10 secondes avant le mini-boss"],
    ["0 : 08", "mini-boss", ""],
    ["0 : 10", "boss", "Il reste 10 secondes avant le boss"],
    ["0 : 03", "mini-boss", "Il reste 3 secondes avant le mini-boss"],
  ]);
}

async function verifierVagues() {
  // Accélère les combats en gardant les apparitions et les éliminations du jeu.
  // La vie se lit au-dessus de l’expérience, dans une barre de même taille.
  assert.ok(await lire(`{
    const vie = document.querySelector("#vie").getBoundingClientRect();
    const experience = document.querySelector("#experience").getBoundingClientRect();
    vie.width === experience.width && vie.height === experience.height && vie.left === experience.left && vie.bottom < experience.top;
  }`));
  assert.ok(await lire(`{
    const titre = document.querySelector("#vague").getBoundingClientRect();
    !document.querySelector("#inventaire, header button") &&
      Math.abs(titre.left + titre.width / 2 - innerWidth / 2) < 1;
  }`));
  await verifier('!partieTest.children.getByName("annonce-vague")');
  await verifierChronoVague();
  // Vérifie que le Colosse arrive seul et que les cristaux au sol restent disponibles.
  await lire('window.tirage = tirerBoss; tirerBoss = () => "colosse"; true');
  assert.ok(await lire(`{
    const scene = partieTest;
    retirerEnnemisSansXp(scene);
    commencerVague(scene, 3);
    const epoque = scene.vague.epoque;
    const anciens = scene.ennemis.slice();
    scene.tempsSurvie = scene.prochainSpawnEnnemi - 1;
    avancerApparitions(scene, 0);
    if (scene.vague.numero !== 3) throw Error("Vague en avance");
    scene.tempsSurvie++;
    avancerApparitions(scene, 0);
    if (scene.vague.numero !== 4 || scene.ennemis.length !== anciens.length + scene.vague.total ||
        !anciens.every(e => scene.ennemis.includes(e))) throw Error("Superposition");
    // Les survivants de la vague 3 ne doivent pas retenir la vague 5.
    for (const cible of scene.ennemis.slice(anciens.length)) {
      for (let i = 0; i < 5 && cible.pv > 0; i++) blesserEnnemi(cible, cible.pvMax, scene);
    }
    const survivants = anciens;
    deposerCristal(scene, 800, 0);
    const cristal = scene.cristaux.at(-1);
    const nombre = scene.cristaux.length;
    const bilan = scene.totalEliminations;
    const tir = scene.add.image(0, 0, "balleSniper");
    scene.projectiles.push(tir);
    avancerApparitions(scene, 0);
    scene.tempsSurvie += 60000;
    avancerApparitions(scene, 0);
    const chef = scene.boss;
    if (scene.vague.numero !== 5 || !chef || chef.sprite.texture.key !== "colosse-cuivre" || scene.vague.epoque !== epoque || scene.prochainSpawnEnnemi !== Infinity ||
        scene.ennemis.length || scene.projectiles.length || tir.active ||
        survivants.some(e => e.active) || scene.cristaux.length !== nombre ||
        !cristal.active || scene.totalEliminations !== bilan) throw Error("Arrivée du mini-boss");
    viderCombat(scene.projectiles);
    for (let i = 0; i < 100 && !scene.ennemis.includes(chef); i++) mettreAJourBoss(scene, 100, i * 100);
    if (!scene.ennemis.includes(chef) || !chef.hud.visible || chef.pvMax !== 1200) throw Error("Colosse absent");
    const armeTest = { arme: pistolet, image: scene.add.image(0, 0, "pistolet"), attente: 0 };
    const combat = {
      add: scene.add, boss: chef, ennemis: [chef], joueur: scene.joueur, competences: {},
      armesActives: [armeTest], tirsAllies: [], etincelles: scene.etincelles, cameras: scene.cameras,
    };
    animerArmes(combat, 1);
    if (combat.tirsAllies.length !== 1) throw Error("Tir initial absent");
    blesserEnnemi(chef, chef.pvMax / 2, scene);
    if (!chef.phase2 || chef.etat !== "enrage") throw Error("Transformation du mini-boss");
    avancerTirs(combat, 600);
    if (combat.tirsAllies.length || chef.pv !== chef.pvMax / 2) throw Error("Balle en vol pendant le cri");
    for (let i = 0; i < 24; i++) {
      animerArmes(combat, 100);
      blesserEnnemi(chef, 1000, scene);
      if (combat.tirsAllies.length || chef.pv !== chef.pvMax / 2) throw Error("Protection du Colosse");
      mettreAJourBoss(scene, 100, i * 100);
    }
    animerArmes(combat, 1);
    if (combat.tirsAllies.length !== 1) throw Error("Reprise du pistolet");
    viderCombat(combat.tirsAllies);
    armeTest.image.destroy();
    if (chef.sprite.texture.key !== "colosse-surchauffe") throw Error("Seconde forme absente");
    scene.joueur.pv = 20;
    const xp = scene.xp;
    blesserEnnemi(chef, chef.pv, scene);
    // Même après une élimination hors champ, le cercle doit être centré sur le joueur.
    const vue = scene.cameras.main.worldView;
    chef.y = vue.top - 500;
    for (let i = 0; i < 30 && !chef.recompense; i++) mettreAJourBoss(scene, 100, i * 100);
    const bonus = chef.recompense;
    const jaunes = bonus.orbes.filter(o => o.dessin.texture.key === "cristal-jaune");
    if (bonus.orbes.length !== 48 || jaunes.length !== 8) throw Error("Couleurs des orbes");
    if (!bonus.orbes.every(o => o.dessin.x === chef.x && o.dessin.y === chef.y)) throw Error("Départ des orbes");
    mettreAJourBoss(scene, 350, 2550);
    if (!bonus.orbes.every(o => o.dessin.y > bonus.y && o.dessin.y < scene.joueur.y)) throw Error("Trajet des orbes");
    mettreAJourBoss(scene, 450, 3000);
    const rayon = Math.min(185, vue.width * 0.42, vue.height * 0.27);
    for (const orbe of bonus.orbes) {
      const distance = Math.hypot(orbe.dessin.x - scene.joueur.x, orbe.dessin.y - scene.joueur.y);
      if (distance < rayon * 0.63 || distance > rayon + 0.01) throw Error("Dispersion des orbes");
    }
    if (scene.joueur.pv !== 20 || scene.xp !== xp) throw Error("Récompense trop tôt");
    mettreAJourBoss(scene, 700, 3700);
    if (scene.joueur.pv !== scene.joueur.pvMax || scene.xp <= xp || scene.xp >= xp + 28) throw Error("Collecte");
    mettreAJourBoss(scene, 600, 4300);
    avancerApparitions(scene, 0);
    scene.vague.numero === 6 && scene.vague.epoque !== epoque && scene.ennemis.length === scene.vague.total &&
      scene.xp === xp + 28 && !bonus.coeur.active && bonus.orbes.every(o => !o.dessin.active);
  }`));
  await lire("tirerBoss = tirage; true");
  await prendreRecompenseBoss();
  await verifier('!partieTest.children.getByName("annonce-vague")');
  for (const [numero, danger] of [[1, 30], [2, 35], [101, 1440]]) {
    if (numero === 101) {
      // La première transition de décor se produit à la vague 6.
      await verifier('partieTest.cartes.epoque === partieTest.vague.epoque && !partieTest.cartes.destination');
      await lire("retirerEnnemisSansXp(partieTest); commencerVague(partieTest, 6); true");
      await verifier("partieTest.cartes.destination === partieTest.vague.epoque && partieTest.cartes.image.visible");
      assert.ok(await lire('partieTest.cartes.image.depth < partieTest.trace.depth && partieTest.cartes.toile.width === innerWidth'));
      await verifier("sonPassageEpoque.currentTime > 0 && !sonPassageEpoque.error");
      await verifier('partieTest.prairie.texture.key === "sol-" + partieTest.vague.epoque && !partieTest.cartes.image.visible');
      await verifierDecors(await lire("partieTest.vague.epoque"));
    }
    const fin = await lire(`{
      const scene = partieTest;
      if (${numero} !== 2) {
        viderCombat(scene.ennemis);
        commencerVague(scene, ${numero});
      }
      const tous = scene.ennemis.length === scene.vague.total && Number.isFinite(scene.prochainSpawnEnnemi);
      const memeEpoque = scene.ennemis.every(e => e.espece.epoque === scene.vague.epoque);
      const vue = scene.cameras.main.worldView;
      const horsChamp = scene.ennemis.every(ennemi => {
        // Vérifie le dessin entier et pas seulement le centre de la collision.
        const b = ennemi.sprite.getBounds();
        return b.right < vue.left || b.left > vue.right || b.bottom < vue.top || b.top > vue.bottom;
      });
      // Évite de créer des centaines de cristaux dans le test de la vague 101.
      for (const cible of scene.ennemis.splice(35)) cible.destroy();
      for (const cible of scene.ennemis.slice()) {
        const coups = cible.espece.elite ? 5 : 1;
        for (let i = 1; i <= coups; i++) {
          if (blesserEnnemi(cible, cible.pvMax, scene) !== (i === coups)) throw Error("Résistance de la cible");
        }
      }
      const bilan = [scene.indicateurVague.textContent, scene.ennemis.length,
        scene.prochainSpawnEnnemi === scene.tempsSurvie + pauseApresVague(${numero}),
        tous, horsChamp, memeEpoque, scene.vague.restants.length === 0,
        scene.children.getByName("annonce-vague")?.text, scene.vague.danger];
      // La vague suivante attend la fin de la pause.
      avancerApparitions(scene, 0);
      if (scene.ennemis.length) throw Error("Pause ignorée");
      scene.prochainSpawnEnnemi = scene.tempsSurvie;
      avancerApparitions(scene, 0);
      const complete = scene.ennemis.length === scene.vague.total;
      if (${numero} === 101) {
        for (const cible of scene.ennemis.splice(4)) cible.destroy();
      }
      bilan.push(complete && scene.indicateurVague.textContent === "Vague ${numero + 1}" &&
        scene.children.getByName("annonce-vague")?.text === "VAGUE ${numero + 1}");
      bilan;
    }`);
    assert.deepEqual(fin, ["Vague " + numero, 0, true, true, true, true, true, "VAGUE " + numero, danger, true]);
  }
}

async function verifierBatte() {
  // Donne trois vrais coups à une cible résistante, puis rend l’épée.
  assert.deepEqual(await lire("[0, .49, .5, .99].map(valeur => tirageDepart(() => valeur).id)"), ["epee", "epee", "batte", "batte"]);
  await lire(`{
    const scene = partieTest;
    scene.prochainSpawnEnnemi = Infinity;
    window.avantBatte = scene.ennemis.splice(0);
    scene.obtenirArme(armesParId.get("batte"));
    creerEnnemi(scene, colosse, scene.joueur.x + 80, scene.joueur.y);
    const cible = scene.ennemis.at(-1);
    cible.vitesse = cible.porteeTir = 0;
    cible.pv = cible.pvMax = 100000;
    window.cibleBatte = cible;
    window.distancesBatte = [];
    window.imagesBatte = new Set();
    function suivreBatte() {
      // Note la planche affichée et la distance atteinte à la fin de chaque recul.
      for (const entaille of scene.entailles) if (entaille.visible) imagesBatte.add(entaille.texture.key);
      if (cible.reculRestant > 0) window.reculBatte = true;
      else if (window.reculBatte) {
        window.reculBatte = false;
        distancesBatte.push(Math.round(cible.x - scene.joueur.x - 80));
        cible.setPosition(scene.joueur.x + 80, scene.joueur.y);
      }
      if (distancesBatte.length === 3) scene.events.off("postupdate", suivreBatte);
    }
    scene.events.on("postupdate", suivreBatte);
    true;
  }`);
  await verifier("distancesBatte.length === 3");
  const distances = await lire("distancesBatte");
  assert.ok(distances[0] < 60 && distances[1] < 60 && distances[2] > 130, distances.join(", "));
  assert.deepEqual(await lire("[...imagesBatte].sort()"), ["souffle-batte", "souffle-batte-final"]);
  assert.equal(await lire("cibleBatte.pvMax - cibleBatte.pv"), 45 + 45 + 68);
  await lire(`partieTest.ennemis.splice(0)[0].destroy(); partieTest.ennemis.push(...avantBatte); partieTest.obtenirArme(epeeMetal); true`);
}

async function verifierProgressionArmes() {
  // Parcourt le chemin principal avec une récompense par étape.
  await lire("partieTest.prochainSpawnEnnemi = Infinity; window.ciblesTest = partieTest.ennemis; partieTest.ennemis = []; true");
  for (const id of ["aiguisee", "katana", "double", "laser"]) {
    const hasard = id === "aiguisee" ? .1 : .9999;
    await lire(`offrirArme(partieTest); choixArmes(partieTest, () => ${hasard}); true`);
    await verifier('document.querySelector("#arbre[open] #lots button") && document.querySelectorAll("#lots button").length === 2 && [...document.querySelectorAll("#lots button")].every(b => b.textContent === armesParId.get(b.dataset.armeId).nom) && document.querySelectorAll("#lots .decor-arme").length === 2');
    // Échap et T ne ferment pas une récompense en attente.
    await appuyer("Escape", "Escape", 27);
    await appuyer("t", "KeyT", 84);
    await verifier('document.querySelector("#arbre[open]") && partieTest.scene.isPaused()');
    await verifier('document.querySelector("#lots:not(.tirage) button")');
    await lire(`document.querySelector('#lots button[data-arme-id="${id}"]').click()`);
    await verifier('partieTest.scene.isActive() && partieTest.lameEquipee.id === "' + id + '"');
  }
  for (const id of ["double", "laser"]) {
    const pv = await lire(`(() => {
      // Deux cibles opposées et un passage répété du même coup sur les deux.
      const scene = partieTest;
      scene.obtenirArme(armesParId.get("${id}"));
      scene.competences.Puissance = 3;
      const cibles = [-70, 70].map(x => scene.add.rectangle(scene.joueur.x + x, scene.joueur.y, 6, 6));
      for (const cible of cibles) cible.pv = 200;
      scene.ennemis = cibles;
      toucherEnnemis(scene, 0, 0);
      toucherEnnemis(scene, 0, 0);
      scene.ennemis = [];
      const resultat = cibles.map(cible => cible.pv);
      for (const cible of cibles) cible.destroy();
      return resultat;
    })()`);
    assert.deepEqual(pv, id === "double" ? [140, 140] : [114, 114]);
  }
  // Hors récompense, T n’ouvre plus d’arbre et la barre des armes n’a pas de zone cliquable.
  await appuyer("t", "KeyT", 84);
  await verifier('partieTest.scene.isActive() && !document.querySelector("dialog[open]")');
  await lire('partieTest.obtenirArme(armesParId.get("batte")); partieTest.obtenirArme(armesParId.get("katana")); partieTest.obtenirArme(pistolet); partieTest.obtenirArme(rpg); partieTest.ennemis = ciblesTest; true');
  // La batte a laissé la main au katana, sans devenir une arme flottante.
  assert.deepEqual(await lire("[partieTest.armesPossedees.map(arme => arme.id), partieTest.armesActives.length]"), [["katana", "rpg"], 1]);
  assert.ok(await lire(`(() => {
    // Une évolution supprime les tirs de la version précédente et conserve l’ordre des familles.
    const scene = partieTest;
    scene.obtenirArme(pistolet);
    tirerSalve(scene, pistolet, 0);
    const ancien = scene.tirsAllies.at(-1);
    scene.obtenirArme(rpg);
    scene.obtenirArme(armesParId.get("marteau"));
    const marteau = scene.lameEquipee.id === "marteau" && scene.epee.texture.key === "marteau" && !scene.emplacements.epee;
    scene.obtenirArme(armesParId.get("katana"));
    return marteau && !ancien.active && !scene.tirsAllies.includes(ancien) && !scene.emplacements.batte &&
      scene.armesActives.length === 1 && scene.armesActives[0].arme === rpg;
  })()`));
  const explosion = await lire(`(() => {
    // Mesure la zone réelle du RPG et le diamètre de l’animation au bord de la zone.
    const add = partieTest.add;
    const cibles = [];
    for (const x of [0, 74, 75]) {
      const cible = add.rectangle(x, 0, 6, 6);
      cible.pv = 200;
      cibles.push(cible);
    }
    const scene = { add, ennemis: cibles, impacts: [], tweens: partieTest.tweens };
    const sons = [];
    scene.sonCombat = (nom) => {
      // Vérifie que le RPG déclenche un seul son pour toute la zone.
      sons.push(nom);
    };
    explosionRpg(scene, cibles[0]);
    window.explosionTest = partieTest.children.list.find(o => o.texture?.key === "explosion-tank");
    const resultat = [explosionTest.displayWidth, scene.impacts.length, sons];
    for (const cible of cibles) {
      resultat.push(cible.pv);
      cible.destroy();
    }
    return resultat;
  })()`);
  assert.deepEqual(explosion, [148, 1, ["roquette"], 110, 110, 200]);
  await verifier("!explosionTest.active");
  // Les doubles suivent le dernier objet et la croix des compétences reste entière en bas à droite.
  await lire("lancerActive(partieTest, actives[9])");
  await verifier("partieTest.sorts[0]?.points.length === 3 && partieTest.sorts[0].arme === rpg");
  assert.ok(await lire(`(() => {
    // Les trois compétences et le dash tiennent dans la moitié basse, à droite de l’écran.
    const losanges = [...document.querySelector("#actives").children];
    return losanges.length === 4 && losanges.every(losange => {
      const zone = losange.getBoundingClientRect();
      return zone.width > 0 && zone.left > 180 && zone.right <= innerWidth && zone.top > innerHeight / 2 && zone.bottom <= innerHeight;
    });
  })()`));
  await lire('delete partieTest.competences.Puissance; Object.assign(partieTest.competences, { Affûtage: 1, "Onde de choc": 1 }); true');
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isPaused() && document.querySelector("#armes").textContent.includes("Katana")');
  assert.ok(await lire('document.querySelectorAll("#armes button").length === 2'));
  assert.ok(await lire(`[...document.querySelectorAll("#armes button")].every((bouton, index) => {
    // Vérifie chaque aperçu dans l’ordre d’acquisition, sans modifier l’équipement.
    bouton.click();
    const dessin = document.querySelector(".silhouette canvas");
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return dessin.offsetWidth > 0 && dessin.classList.contains(partieTest.armesPossedees[index].id)
      && dessin.width === 16 * 60 && getComputedStyle(dessin).animationName === (reduit ? "none" : "respiration-equipee");
  })`));
  assert.match(await lire('document.querySelector("#passifs").textContent'), /Affûtage.*Onde de choc/);
  await lire('document.querySelector("#passifs button").click()');
  assert.ok(await lire('document.querySelector(".silhouette canvas.repos")'));
  assert.match(await lire('document.querySelector("#fiche").textContent'), /Affûtage.*Épée.*8/s);
  const attente = await lire("partieTest.armesActives[0].attente");
  await attendre(150);
  assert.equal(await lire("partieTest.armesActives[0].attente"), attente);
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isActive()');
  await lire('declencherMort(partieTest)');
  assert.ok(await lire('partieTest.armesActives.every(o => !o.image.visible)'));
  await verifier('finPartie.open');
  await appuyer("Enter", "Enter", 13);
  await verifier('!partieTest.estMort && partieTest.armesPossedees.length === 1 && !partieTest.armesActives.length');
  // Traverse une cible résistante avec le clavier, sans déplacer l’ennemi figé.
  await lire(`equiperActive(partieTest, actives[10], 0);
    window.cibleFigee = partieTest.ennemis[0];
    cibleFigee.pv = cibleFigee.pvMax = 100000;`);
  await appuyer("a", "KeyA", 65);
  await verifier('partieTest.tempsFige && partieTest.etatActives.text.includes("Temps figé")');
  await verifier("!sonParadoxe.paused && sonParadoxe.currentTime > 0 && !sonParadoxe.error");
  // Place la cible après l’activation pour exclure le déplacement entre deux commandes Chrome.
  await lire("cibleFigee.setPosition(100, 0); true");
  const droite = { key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 };
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", ...droite });
  await verifier("partieTest.joueur.x > 170");
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", ...droite });
  assert.deepEqual(await lire("[cibleFigee.x, cibleFigee.y, partieTest.joueur.pv, partieTest.tempsFige]"), [100, 0, 100, true]);
  // Le dash de retour traverse la même cible. La lame peut toujours la toucher.
  await lire("partieTest.joueur.x = 160; true");
  const gauche = { key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 };
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", ...gauche });
  const maj = { key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 };
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", ...maj });
  await verifier("partieTest.prochainDash > 0 && partieTest.joueur.x < 45");
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", ...maj });
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", ...gauche });
  await verifier("cibleFigee.pv < cibleFigee.pvMax");
  assert.ok(await lire("cibleFigee.x === 100 && partieTest.tempsFige"));
  await lire('partieTest.sorts[0].age = 4999; true');
  await verifier('!partieTest.tempsFige && partieTest.etatActives.text === ""');
}

async function verifierCharges() {
  // Fait charger chaque espèce avec tous les scripts chargés, comme dans une vraie vague.
  const bilan = await lire(`(() => {
    const scene = partieTest;
    retirerEnnemisSansXp(scene);
    scene.prochainSpawnEnnemi = Infinity;
    const especes = bestiaire.filter(type => type.dureeRuee);
    for (const type of especes) {
      const ennemi = creerEnnemi(scene, type, scene.joueur.x + 300, scene.joueur.y + 40 * scene.ennemis.length);
      ennemi.pv = ennemi.pvMax = 100000;
      ennemi.cibleX = ennemi.x + 100;
      ennemi.cibleY = ennemi.y;
      ennemi.ruee = type.dureeRuee;
    }
    return especes.length;
  })()`);
  assert.equal(bilan, 3);
  await verifier("partieTest.ennemis.every(ennemi => !(ennemi.ruee > 0))");
  assert.deepEqual(erreurs, []);
  await lire("retirerEnnemisSansXp(partieTest); true");
}

async function mesurerPartieLongue() {
  // Joue quatre minutes en images fixes de 16,67 ms : d’abord avec le pistolet, puis avec tout l’inventaire.
  await envoyer("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await clic("infini");
  await clic("normal");
  await verifier("window.partieTest?.joueur && partieTest.cristaux");
  await lire(`{
    const scene = partieTest;
    let graine = 1;
    Math.random = () => {
      // Le même hasard à chaque lancement rend les deux versions comparables.
      graine = (graine * 1664525 + 1013904223) % 4294967296;
      return graine / 4294967296;
    };
    scene.proposerCompetences = () => {
      // Les montées de niveau ne doivent pas mettre la mesure en pause.
    };
    ouvrirRecompenseArme = () => {
      // Les armes gagnées contre un boss non plus.
      scene.revelerLot = false;
      scene.lots.length = 0;
    };
    scene.game.loop.stop();
    let temps = performance.now();
    window.jouerImages = async (nombre) => {
      // Le joueur tourne en rond, reste en vie et lance ses sorts dès qu’ils sont prêts.
      const durees = [];
      for (let i = 0; i < nombre; i++) {
        scene.joueur.pv = scene.joueur.pvMax = 100000;
        const sens = Math.floor(scene.tempsSurvie / 1500) % 4;
        scene.touches.D.isDown = sens === 0;
        scene.touches.S.isDown = sens === 1;
        scene.touches.Q.isDown = sens === 2;
        scene.touches.Z.isDown = sens === 3;
        for (const carte of scene.equipees) {
          if (carte && !scene.rembobinage) lancerActive(scene, carte);
        }
        const debut = performance.now();
        scene.game.step(temps += 16.667, 16.667);
        durees.push(performance.now() - debut);
        await new Promise(requestAnimationFrame);
      }
      durees.sort((a, b) => a - b);
      return {
        vague: scene.vague.numero, ennemis: scene.ennemis.length, cristaux: scene.cristaux.length,
        objetsPhaser: scene.children.length, interpolations: scene.tweens.getTweens().length,
        memoireMo: Math.round(performance.memory.usedJSHeapSize / 1e6),
        medianeMs: +durees[nombre >> 1].toFixed(1), p95Ms: +durees[Math.floor(nombre * 0.95)].toFixed(1),
      };
    };
    donnerObjet(scene, "/give pistolet");
    retirerEnnemisSansXp(scene);
    commencerVague(scene, 61);
    true;
  }`);
  for (let minute = 0; minute < 4; minute += 0.5) {
    if (minute === 2) await lire("remplirInventaire(partieTest); true");
    const resultat = await envoyer("Runtime.evaluate", { expression: "jouerImages(1800)", returnByValue: true, awaitPromise: true });
    assert.ifError(resultat.exceptionDetails);
    console.log({ minute: minute + 0.5, ...resultat.result.value });
  }
  assert.deepEqual(erreurs, []);
}

async function mesurerRendu() {
  // Mesure la boucle Phaser entière sur une foule dense, sans mort ni montée de niveau.
  await clic("infini");
  await clic("normal");
  await verifier("window.partieTest?.joueur && partieTest.cristaux");
  await lire(`{
    const scene = partieTest;
    retirerEnnemisSansXp(scene);
    scene.vague.total = 1600;
    scene.prochainSpawnEnnemi = Infinity;
    scene.joueur.setPosition(0, 0);
    scene.joueur.prochainDegat = Infinity;
    const rat = bestiaire.find(type => type.image === "rat");
    for (let i = 0; i < 1600; i++) {
      const ennemi = creerEnnemi(scene, rat, (i % 40 - 20) * 26, Math.floor(i / 40) * 26 - 520);
      ennemi.pv = ennemi.pvMax = 100000;
    }
    window.mesures = [];
    let debut;
    scene.game.events.on("prestep", () => {
      // Commence avant les déplacements.
      debut = performance.now();
    });
    scene.game.events.on("postrender", () => {
      // Termine après le dessin du jeu.
      if (debut !== undefined) mesures.push([debut, performance.now() - debut]);
    });
    true;
  }`);
  await verifier("mesures.length >= 200");
  const mesures = await lire("mesures.slice(30, 200)");
  const durees = mesures.map(m => m[1]).sort((a, b) => a - b);
  const fps = 169000 / (mesures[169][0] - mesures[0][0]);
  assert.equal(await lire("partieTest.ennemis.length"), 1600);
  assert.deepEqual(erreurs, []);
  console.log({ fps: +fps.toFixed(1), medianeMs: +durees[85].toFixed(2), p95Ms: +durees[161].toFixed(2) });
}

async function mesurerFoule() {
  // Compare le calcul des mêmes déplacements et tirs dans Chrome, sans le coût de l’affichage.
  await clic("infini");
  await clic("normal");
  await verifier("window.partieTest?.joueur && partieTest.cristaux");
  for (const nombre of [180, 800, 1600, 3200]) {
    const resultat = await lire(`(() => {
      // Un groupe compact avance pendant 120 images simulées à 60 images par seconde.
      const scene = partieTest;
      retirerEnnemisSansXp(scene);
      scene.vague.total = ${nombre};
      scene.joueur.setPosition(0, 0);
      scene.groupeHorde = 0;
      scene.tempsSurvie = 0;
      scene.cameras.main.setZoom(1).centerOn(0, 0);
      const rat = bestiaire.find(type => type.image === "rat");
      const largeur = Math.ceil(Math.sqrt(${nombre}));
      for (let i = 0; i < ${nombre}; i++) {
        creerEnnemi(scene, rat, (i % largeur - largeur / 2) * 32, Math.floor(i / largeur) * 32 + 40);
      }
      const temps = [];
      const joueur = scene.joueur;
      const tir = { x: 0, y: -100, rayon: 3 };
      const trajet = new Phaser.Geom.Line(0, -110, 0, -100);
      for (let i = 0; i < 140; i++) {
        const debut = performance.now();
        const grille = preparerCollisions(scene);
        const proches = grille.horde ? actualiserHorde(scene, 16.67, grille) : scene.ennemis;
        deplacerEnnemis(proches, joueur, 16.67, grille, scene, i * 16.67);
        animerEnnemis(proches, joueur, 16.67);
        for (let j = 0; j < 32; j++) verifierTrajet(scene, tir, trajet);
        if (i >= 20) temps.push(performance.now() - debut);
      }
      temps.sort((a, b) => a - b);
      return { ennemis: ${nombre}, medianeMs: +temps[60].toFixed(2), p95Ms: +temps[113].toFixed(2),
        positions: Math.round(scene.ennemis.reduce((s, e) => s + e.y, 0)) };
    })()`);
    console.log(resultat);
  }
  assert.deepEqual(erreurs, []);
}

async function verifierVotesDuo(hote, invite) {
  // Deux niveaux successifs, un accord puis un désaccord avec l’autre ordre de vote.
  await lire(`window.tirageSolo = tirerCompetences;
    tirerCompetences = () => catalogue.filter(carte => ["Sprint", "Vitalité", "Puissance"].includes(carte.nom));
    duoTest.proposerCompetences(2);`);
  const cartes = '[...document.querySelectorAll("#choix button strong")].map(b => b.textContent)';
  for (const id of [hote, invite]) {
    sessionId = id;
    await verifier('liaison.vote?.id === 1 && !document.querySelector("#choix").classList.contains("tirage")');
    assert.deepEqual(await lire(cartes), ["Sprint", "Vitalité", "Puissance"]);
  }
  await lire('document.querySelector("#choix").children[1].click()');
  sessionId = hote;
  await verifier('document.querySelector("#choix").children[1].querySelector(".vote-j2") !== null');
  await lire('document.querySelector("#choix").children[1].click()');
  sessionId = invite;
  await verifier('document.querySelector("#statut-vote").textContent === "Choix commun · Vitalité"');
  for (const id of [invite, hote]) {
    sessionId = id;
    await verifier('liaison.vote?.id === 2 && !document.querySelector("#choix").classList.contains("tirage")');
  }
  assert.deepEqual(await lire("duoTest.membres.map(m => m.pvMax)"), [110, 110]);
  await lire('document.querySelector("#choix").children[0].click()');
  sessionId = invite;
  await verifier('document.querySelector("#choix").children[0].querySelector(".vote-j1") !== null');
  await lire('document.querySelector("#choix").children[2].click()');
  await verifier('document.querySelector("#choix .retenue") !== null');
  const resultat = await lire("liaison.vote.resultat");
  assert.ok([0, 2].includes(resultat));
  sessionId = hote;
  assert.equal(await lire("liaison.vote.resultat"), resultat);
  await verifier("!liaison.vote && duoTest.scene.isActive()");
  await lire("tirerCompetences = tirageSolo");
  const bonus = resultat === 0 ? "Sprint" : "Puissance";
  assert.deepEqual(await lire("duoTest.competences"), { "Vitalité": 1, [bonus]: 1 });
  assert.ok(await lire("duoTest.autre.competences === duoTest.competences"));
}

async function verifierCamerasDuo(hote, invite) {
  // Le monstre et le cristal de J2 sont loin de l’écran de J1.
  await lire(`duoTest.autre.joueur.setPosition(1700, 600);
    window.ratDuo = creerEnnemi(duoTest, rat, 1900, 600);
    ratDuo.vitesse = 0;
    deposerCristal(duoTest, 1700, 800);`);
  await verifier("duoTest.cameras.main.midPoint.x === 0 && ratDuo.sprite.visible");
  sessionId = invite;
  await verifier("liaison.scene.cameras.main.midPoint.x === 1700");
  await verifier('liaison.scene.imagesDuo.some(o => o.visible && o.texture.key === "cristal")');
  await lire(`window.flashSurRat = false;
    void liaison.scene.events.on("postupdate", () => {
      // Capture le flash même s’il dure moins que l’intervalle entre deux contrôles.
      for (const f of liaison.scene.flashs) {
        if (f.image.visible && f.cible?.texture.key === "rat" && f.image.x === f.cible.x && f.image.y === f.cible.y) {
          window.flashSurRat = true;
        }
      }
    });`);
  sessionId = hote;
  await lire("blesserEnnemi(ratDuo, 1, duoTest)");
  sessionId = invite;
  await verifier("flashSurRat");
  await verifier("liaison.scene.flashs.every(f => !f.image.visible)");
  sessionId = hote;
  await lire("retirerEnnemisSansXp(duoTest); void duoTest.autre.joueur.setPosition(78, 0)");
}

async function verifierCoop() {
  // Les deux fichiers locaux utilisent le même salon public, même quand WebRTC est indisponible.
  const relaisSeul = process.argv.includes("--relais");
  const hote = sessionId;
  if (relaisSeul) await lire("window.RTCPeerConnection = undefined");
  await clic("infini");
  await clic("coop");
  await clic("creer-salon");
  await verifier('!codeHote.hidden && /^[0-9]{6}$/.test(codeHote.textContent)');
  const code = await lire("codeHote.textContent");
  sessionId = undefined;
  const onglet = await envoyer("Target.createTarget", { url: "about:blank", newWindow: true });
  const invite = await envoyer("Target.attachToTarget", { targetId: onglet.targetId, flatten: true });
  sessionId = invite.sessionId;
  await envoyer("Runtime.enable");
  await envoyer("Page.navigate", { url: pathToFileURL(join(process.cwd(), "index.html")).href });
  await verifier('document.querySelector("#infini")?.disabled === false');
  if (relaisSeul) await lire("window.RTCPeerConnection = undefined");
  await appuyer("Escape", "Escape", 27);
  await clic("infini");
  await clic("coop");
  await clic("rejoindre-salon");
  await lire('codeSalon.value = "01234"');
  assert.equal(await lire("codeSalon.checkValidity()"), false);
  await lire('codeSalon.value = "' + code + '"; invitationSalon.requestSubmit()');
  await verifier('liaison?.scene?.imagesDuo?.length > 0');
  assert.equal(await lire("liaison.relais.readyState === WebSocket.OPEN"), true);
  if (relaisSeul) assert.equal(await lire("!!liaison.rtc"), false);
  sessionId = hote;
  await verifier("liaison?.pret");
  if (relaisSeul) {
    assert.equal(await lire("!!liaison.rtc"), false);
  } else {
    await verifier('liaison.direct?.readyState === "open" && liaison.rtc.connectionState === "connected"');
  }
  await lire(`window.duoTest = liaison.scene;
    retirerEnnemisSansXp(duoTest);
    duoTest.prochainSpawnEnnemi = Infinity;`);
  await verifierCamerasDuo(hote, invite.sessionId);
  await verifierVotesDuo(hote, invite.sessionId);
  await lire("duoTest.joueur.pv = 0");
  await verifier("duoTest.joueur.aTerre");
  sessionId = invite.sessionId;
  await verifier('messageDuo.textContent.includes("Maintiens F")');
  await envoyer("Input.dispatchKeyEvent", { type: "keyDown", key: "f", code: "KeyF", windowsVirtualKeyCode: 70 });
  await verifier('viesDuo[0].lastElementChild.value === 33');
  await envoyer("Input.dispatchKeyEvent", { type: "keyUp", key: "f", code: "KeyF", windowsVirtualKeyCode: 70 });
  await appuyer("Escape", "Escape", 27);
  await verifier("pause.open");
  sessionId = hote;
  await verifier("duoTest.scene.isPaused()");
  sessionId = invite.sessionId;
  await clic("reprendre");
  sessionId = hote;
  await verifier("duoTest.scene.isActive()");
  if (!relaisSeul) {
    const stats = await envoyer("Runtime.evaluate", {
      expression: 'liaison.rtc.getStats().then(stats => [...stats.values()].some(s => s.type === "data-channel" && s.messagesSent > 0 && s.messagesReceived > 0))',
      awaitPromise: true, returnByValue: true,
    });
    assert.equal(stats.result.value, true);
    const avant = await lire("liaison.dernierRecu");
    await lire("liaison.rtc.close()");
    await verifier("liaison.dernierRecu > " + (avant + 3));
    sessionId = invite.sessionId;
    const image = await lire("liaison.dernierRecu");
    await verifier("liaison.dernierRecu > " + (image + 3));
    sessionId = hote;
  }
  // Après sa dernière chute, J2 regarde J1 sans déplacer la silhouette restée au sol.
  await lire("duoTest.autre.joueur.releve = true; duoTest.autre.joueur.pv = 0");
  sessionId = invite.sessionId;
  await verifier('liaison.scene.cameras.main.midPoint.x === 0 && liaison.scene.imagesDuo.some(o => o.visible && o.texture.key === "joueur-genou" && o.x === 78)');
  sessionId = hote;
  await lire("duoTest.joueur.pv = 0");
  await verifier("finPartie.open && !boutonsFin[0].offsetWidth");
  sessionId = invite.sessionId;
  await verifier('finPartie.open && document.querySelector("#mode-fin").textContent === "Infini · Coop"');
  await appuyer("Escape", "Escape", 27);
  await verifier("!menu.hidden && !liaison");
  sessionId = hote;
  await appuyer("Escape", "Escape", 27);
  await verifier("!menu.hidden && !liaison");
  assert.deepEqual(erreurs, []);
  console.log(relaisSeul ? "Relais seul validé." : "WebRTC puis retour au relais validés.");
  console.log("Caméras, flash, votes, réanimation, pause et bilan à deux validés.");
}

async function tester() {
  // Ouvre le jeu sans serveur, vérifie les dimensions puis rejoue sur chaque écran.
  const onglet = await envoyer("Target.createTarget", { url: "about:blank" });
  const session = await envoyer("Target.attachToTarget", { targetId: onglet.targetId, flatten: true });
  sessionId = session.sessionId;
  await envoyer("Runtime.enable");
  await envoyer("Page.navigate", { url: pathToFileURL(join(process.cwd(), "index.html")).href });
  await verifier('document.querySelector("#infini")?.disabled === false');
  await lire(`const creerDansLeJeu = creerEpee;
    creerEpee = function (scene) {
      // Garde la scène accessible au test sans ajouter de variable au jeu publié.
      window.partieTest = scene;
      creerDansLeJeu(scene);
    };
    window.tirageDepart = tirerArmeDepart;
    tirerArmeDepart = function () {
      // Les mesures de l’épée demandent toujours la même arme de départ.
      return epeeMetal;
    };
    window.coffreDepart = offrirArmeDepart;
    offrirArmeDepart = function (scene) {
      // Seul verifierCoffreDepart ouvre le vrai coffre. Les autres parties commencent avec l’épée.
      scene.armeDepart = epeeMetal;
      scene.obtenirArme(epeeMetal);
    };`);
  await verifierIntro();
  if (process.argv.includes("--coop")) return verifierCoop();
  if (process.argv.includes("--mesure-rendu")) return mesurerRendu();
  if (process.argv.includes("--mesure")) return mesurerFoule();
  if (process.argv.includes("--mesure-longue")) return mesurerPartieLongue();
  // Un mouvement de souris affiche la flèche, la navigation au clavier la masque.
  await envoyer("Input.dispatchMouseEvent", { type: "mouseMoved", x: 16, y: 80 });
  await verifier('getComputedStyle(accueil).cursor.includes("curseur.svg")');
  assert.ok(await lire('getComputedStyle(ouvrirHistoire).cursor.includes("curseur-main.svg")'));
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.activeElement === infini');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.activeElement === ouvrirArsenal');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement === infini');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement === ouvrirHistoire');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement.id === "ouvrir-credits"');
  await appuyer("ArrowLeft", "ArrowLeft", 37);
  await verifier("document.activeElement === ouvrirTestsBoss");
  await appuyer("Enter", "Enter", 13);
  await verifier("accueil.hidden && !testsBoss.hidden && document.activeElement === demos[0]");
  await appuyer("ArrowRight", "ArrowRight", 39);
  await verifier('document.activeElement.id === "ouvrir-stanley-demo"');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier('document.activeElement.id === "ouvrir-boss-demo"');
  await appuyer("Escape", "Escape", 27);
  await verifier("testsBoss.hidden && document.activeElement === ouvrirTestsBoss");
  await appuyer("ArrowRight", "ArrowRight", 39);
  await verifier('document.activeElement === ouvrirCredits');
  assert.equal(await lire("getComputedStyle(ouvrirCredits).cursor"), "none");
  await envoyer("Input.dispatchMouseEvent", { type: "mouseMoved", x: 17, y: 80 });
  await verifier('getComputedStyle(ouvrirCredits).cursor.includes("curseur-main.svg")');
  await appuyer("Enter", "Enter", 13);
  await verifier('!credits.hidden && accueil.hidden && !musiqueMenu.paused');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("generique.scrollTop > 0");
  await appuyer("Escape", "Escape", 27);
  await verifier("credits.hidden && document.activeElement === ouvrirCredits");
  await clic("ouvrir-credits");
  assert.equal(await lire("generique.scrollTop"), 0);
  await clic("retour-credits");
  // Le passage de l’usine garde la même vitesse que le reste du décor.
  await lire("decor.currentTime = 73");
  await verifier('!decor.seeking && decor.currentTime > 73 && decor.playbackRate === 1');
  await clic("ouvrir-histoire");
  await verifier('decor.paused && document.activeElement === epoques[0]');
  assert.equal(await lire("epoques.length"), 6);
  await appuyer("ArrowRight", "ArrowRight", 39);
  await verifier('document.activeElement === epoques[1]');
  assert.equal(await lire('document.querySelector("#epoques [aria-current]").textContent'), "Révolution industrielle");
  await appuyer("ArrowLeft", "ArrowLeft", 37);
  await appuyer("ArrowLeft", "ArrowLeft", 37);
  await verifier('document.activeElement === epoques[5]');
  await appuyer("Escape", "Escape", 27);
  await verifier('histoire.hidden && document.activeElement === ouvrirHistoire');
  await verifier('!decor.paused && decor.playbackRate === 1');
  await clic("ouvrir-histoire");
  await clic("retour");
  // Les trois arbres sont chargés, un seul est visible à la fois.
  await clic("ouvrir-arsenal");
  await verifier('!arsenal.hidden && accueil.hidden && decor.paused && document.activeElement === retourArsenal');
  assert.equal(await lire('document.querySelectorAll("#arbres-armes .famille-arme").length'), 3);
  assert.equal(await lire('document.querySelectorAll("#arbres-armes .carte-arsenal").length'), await lire("catalogueArmes.length"));
  await verifier('document.querySelectorAll("#arbres-armes .icone-arme.chargee").length === catalogueArmes.length');
  assert.deepEqual(await lire('[...document.querySelectorAll("#arbres-armes [data-famille=epee] .carte-arsenal")].map(carte => carte.dataset.arme)'),
    ["epee", "aiguisee", "katana", "double", "laser", "fine", "givre", "feu", "elementaire", "chaos", "longue", "claymore", "espadon", "langue"]);
  assert.deepEqual(await lire('[...document.querySelectorAll("#arbres-armes [data-famille=batte] .carte-arsenal")].map(carte => carte.dataset.arme)'),
    ["batte", "hache", "bipenne", "berserker", "doublehache", "masse", "massue", "marteau", "mjolnir", "tonfa", "matraque", "tonfadente", "poings"]);
  assert.deepEqual(await lire('[...document.querySelectorAll("#arbres-armes [data-famille=pistolet] .carte-arsenal")].map(carte => carte.dataset.arme)'),
    ["pistolet", "mp5", "assaut", "mitrailleuse", "minigun", "explosif", "grenade", "rpg", "magma", "magnum", "carabine", "precision", "antimateriel"]);
  assert.ok(await lire(`[...document.querySelectorAll("#arbres-armes .carte-arsenal")].every(carte => {
    const arme = armesParId.get(carte.dataset.arme);
    const icone = carte.querySelector("canvas");
    return carte.querySelector("strong").textContent === arme.nom
      && !carte.textContent.includes(raretes[arme.rang].nom)
      && carte.getAttribute("aria-label") === arme.nom + ", " + raretes[arme.rang].nom
      && carte.querySelector(".decor-arme").width === largeurTableau
      && carte.getAttribute("aria-description") === arme.effet
      && icone.width > 1 && icone.height > 1;
  })`));
  for (const famille of ["batte", "pistolet", "epee"]) {
    await appuyer("ArrowRight", "ArrowRight", 39);
    assert.deepEqual(await lire('[...document.querySelectorAll(".famille-arme:not([hidden])")].map(a => a.dataset.famille)'), [famille]);
    assert.equal(await lire('document.querySelector(".carte-arsenal.selectionnee").dataset.arme'), famille);
  }
  await lire('document.querySelector("#arbres-armes .carte-arsenal[data-arme=katana]").click()');
  await verifier('document.querySelector("#detail-arsenal video")?.videoWidth > 0 && document.querySelector("#detail-arsenal video").currentSrc.endsWith("/katana.webm")');
  assert.ok(await lire('!document.querySelector("#detail-arsenal video").controls'));
  assert.ok(await lire('document.querySelector("#arbres-armes .carte-arsenal[data-arme=katana]").classList.contains("selectionnee") && document.querySelector("#arbres-armes .carte-arsenal[data-arme=givre]").classList.contains("hors-chemin") && document.querySelector("#detail-arsenal").textContent.includes("Épée aiguisée") && document.querySelector("#detail-arsenal .carte-fiche[data-famille=epee] .arme-offerte")'));
  await appuyer("Escape", "Escape", 27);
  await verifier('arsenal.hidden && !accueil.hidden && document.activeElement === ouvrirArsenal && !decor.paused');
  assert.ok(await lire('!document.querySelector("#detail-arsenal video")'));
  await clic("ouvrir-arsenal");
  await appuyer("Enter", "Enter", 13);
  await verifier('arsenal.hidden && document.activeElement === ouvrirArsenal');
  const complet = process.argv.includes("--complet");
  const ecrans = complet ? [[360, 640], [844, 390], [1920, 1080]] : [[1200, 720]];
  for (const [width, height] of ecrans) {
    console.log("Vérification", width, height);
    await envoyer("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await verifier('document.querySelector("#jeu canvas").width === innerWidth && document.querySelector("#jeu canvas").height === innerHeight');
    // Le guide reste consultable au clavier sur chaque format d’écran.
    await clic("ouvrir-guide");
    for (const nombre of [30, 13, 15]) {
      assert.equal(await lire("fichesGuide.querySelectorAll('button').length"), nombre);
      await verifier(`[...fichesGuide.children].every(groupe => {
        const rangs = [...groupe.querySelectorAll("button")].map(b => catalogue.find(c => c.nom === b.textContent).rang);
        return rangs.every((rang, i) => !i || rang >= rangs[i - 1]);
      })`);
      await verifier("fichesGuide.scrollWidth <= fichesGuide.clientWidth && fichesGuide.clientHeight > 0");
      await verifier("detailGuide.querySelectorAll('p').length >= 3 && !detailGuide.innerText.includes('undefined')");
      await appuyer("ArrowDown", "ArrowDown", 40);
      await verifier("detailGuide.querySelector('h3').textContent === fichesGuide.querySelectorAll('button')[1].textContent");
      await appuyer("ArrowRight", "ArrowRight", 39);
    }
    await appuyer("Escape", "Escape", 27);
    await verifier("guide.hidden && document.activeElement === ouvrirGuide");
    await verifierEnfer();
    if (width === ecrans[0][0]) await verifierCoffreDepart();
    if (complet && width === 360) {
      await envoyer("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    }
    await partie(complet ? 26 : 1);
    if (complet) {
      await partie(1);
    }
    if (complet && width === 360) await envoyer("Emulation.setEmulatedMedia", { features: [] });
  }
  if (!complet) {
    // Les combats de boss durent surtout le temps de leurs animations.
    await accelerer(3);
    for (const nom of ["colosse", "mammouth"]) {
      await clic("ouvrir-" + nom + "-demo");
      await verifier('partieTest.bossDemo === "ouvrir-' + nom + '-demo" && partieTest.boss?.etat === "arrivee"');
      assert.equal(await lire("partieTest.prairie.texture.key"), nom === "mammouth" ? "sol-prehistoire" : "sol-industrie");
      await lire("partieTest.invincible = true");
      await verifier('partieTest.boss.etat === "attaque"');
      if (nom === "mammouth") {
        await verifier('partieTest.boss.sprite.texture.key === "mammouth-alpha-face"');
        await verifier('partieTest.boss.mammouthAlpha && partieTest.ennemis.length === 1');
        await verifier('partieTest.boss.attaque.type === "saut" && partieTest.boss.sousTerre');
        await verifier('partieTest.boss.etat === "repos" && !partieTest.boss.sousTerre');
        assert.equal(await lire(`(() => {
          // Frappe le mammouth au sol avec la même lame que dans le combat du Colosse.
          const scene = partieTest;
          const boss = scene.boss;
          const pv = boss.pv;
          scene.coupLame++;
          toucherEnnemis(scene, 0, 0, false, null, { x: boss.x - 225, y: boss.y - 60 });
          return pv - boss.pv;
        })()`), 30);
        await verifier('partieTest.boss.attaque.souffle');
        await verifier('partieTest.boss.etat === "repos" && partieTest.boss.attaque.type === "glace"');
        await lire("blesserEnnemi(partieTest.boss, partieTest.boss.pv - 1350, partieTest)");
        await verifier('partieTest.boss.etat === "enrage" && partieTest.boss.attaque.type === "appel"');
        assert.ok(await lire(`{
          const scene = partieTest;
          const pv = scene.boss.pv;
          scene.joueur.x = scene.boss.x + 150;
          scene.joueur.y = scene.boss.y;
          const sons = [];
          const sonCombat = scene.sonCombat;
          scene.sonCombat = nom => sons.push(nom);
          scene.coupLame++;
          toucherEnnemis(scene, 0, 0, false, null, { x: scene.boss.x - 225, y: scene.boss.y });
          scene.sonCombat = sonCombat;
          blesserEnnemi(scene.boss, 100, scene);
          scene.boss.pv === pv && sons.length === 0;
        }`));
        await verifier('partieTest.boss.etat === "enrage" && partieTest.joueur.x - partieTest.boss.x >= 359');
        await verifier('partieTest.ennemis.filter(e => e.espece?.image === "mammouth").length === 4');
        await lire(`for (const e of partieTest.ennemis.slice()) {
          if (!e.estBoss) blesserEnnemi(e, e.pv, partieTest);
        }
        blesserEnnemi(partieTest.boss, 50, partieTest)`);
        await verifier('partieTest.boss.etat === "attaque" && partieTest.boss.attaque.type !== "appel"');
        assert.equal(await lire("partieTest.ennemis.length"), 1);
      } else {
        await verifier('partieTest.boss.sprite.texture.key === "colosse-cuivre"');
      }
      await appuyer("Escape", "Escape", 27);
      await verifier("pause.open");
      await clic("retour-menu");
      await verifier('!document.querySelector("#menu").hidden');
    }
    await verifierDemoSpinosaure();
    await verifierDemoForeuse();
    await verifierBossVagues();
    await verifierDemoChevalier();
    await verifierDemoStanley();
    await verifierDemoAnubis();
    await accelerer(1);
  }
  // Après une partie, les flèches doivent à nouveau fonctionner sur les curseurs.
  await verifierParametres();
  assert.deepEqual(erreurs, []);
}

// Le parcours complet rejoue les transitions des vagues sur trois écrans.
const limite = setTimeout(() => {
  // Fait échouer le contrôle si Chrome ne répond plus. Le parcours dure près de cinq minutes sur GitHub.
  console.error("Parcours arrêté : la limite de temps est dépassée.");
  process.exitCode = 1;
  chrome.kill();
}, process.argv.includes("--mesure-longue") ? 900000 : 420000);

chrome.on("close", () => {
  // Supprime uniquement le profil temporaire de ce test.
  clearTimeout(limite);
  if (reponses.size > 0) {
    process.exitCode = 1;
  }
  rmSync(profil, { recursive: true, force: true });
});

tester().finally(() => {
  // Arrête le navigateur de test même si une vérification échoue.
  chrome.kill();
});

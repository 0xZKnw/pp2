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
  "--headless", "--disable-gpu", "--no-first-run", "--remote-debugging-pipe",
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

async function verifier(expression) {
  // Attend que Phaser ait terminé la transition, avec une limite de dix secondes.
  for (let essai = 0; essai < 100; essai++) {
    assert.deepEqual(erreurs, []);
    if (await lire(expression)) {
      return;
    }
    await attendre(100);
  }
  assert.fail("État attendu dans Chrome : " + expression);
}

async function clic(id) {
  // Clique sur un bouton visible et actif.
  const bouton = 'document.getElementById("' + id + '")';
  await verifier(bouton + '?.offsetWidth && !' + bouton + '.disabled');
  await lire(bouton + '.click()');
}

async function verifierEpee() {
  // Immobilise deux ennemis hors de portée et change la cible sans toucher à la souris.
  await verifier('partieTest.epee.texture.key === "epee" && partieTest.epee.width === 51');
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
  await appuyer("2", "Digit2", 50);
  await verifier('partieTest.joueur.arme === "pistolet"');
  await verifier('partieTest.tirsAllies.length >= 2');
  assert.equal(await lire('partieTest.tirsAllies[1].direction'), 0);
  await lire('ciblesTest[1].x = 900');
  await appuyer("3", "Digit3", 51);
  await verifier('partieTest.tirsAllies.some(tir => tir.degats === 10 && tir.direction === -Math.PI / 2)');
  await lire('partieTest.ennemis = []; true');
  await verifier('partieTest.tirsAllies.length === 0 && partieTest.attenteTir <= 0');
  await lire('partieTest.ennemis = ciblesTest; true');
  await verifier('partieTest.tirsAllies.length > 0');
  await appuyer("1", "Digit1", 49);
  await verifier('partieTest.epee.visible');
  await lire('window.sensInitial = partieTest.sensCoup');
  await verifier('partieTest.sensCoup !== window.sensInitial');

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
    test.competences = { Tranchant: 1, Knockback: 1 };
    toucherEnnemis(test, -1, 1);
    bilan.push(cible.pv, test.projectiles.length, test.projectiles[1].x, cible.reculX, cible.reculY, cible.reculRestant);
    for (let niveau = 2; niveau <= 3; niveau++) {
      cible.pv = 100;
      test.competences.Knockback = niveau;
      toucherEnnemis(test, -1, 1);
      bilan.push(cible.reculX);
    }
    cible.destroy();
    test.ennemis = [];
    test.competences["Contre-attaque"] = 1;
    test.competences.Excalibur = 1;
    test.tempsCoup = 0;
    test.sensCoup = 1;
    test.scale = partieTest.scale;
    test.input = partieTest.input;
    test.epee = partieTest.epee;
    test.trace = partieTest.trace;
    animerEpee(test, 500);
    bilan.push(test.projectiles.length);
    return bilan;
  })()`);
  assert.deepEqual(impacts, [70, 3, 240, 25, 3, -70, 360, 0, 180, 480, 600, 0]);

  const bonus = await lire(`(() => {
    // Isole les effets de l’épée de la vague aléatoire.
    const scene = {
      add: partieTest.add, tweens: partieTest.tweens, barreVie: partieTest.add.graphics(),
      joueur: { x: 0, y: 0, pv: 99, pvMax: 100 }, competences: {},
      scale: { width: 200, height: 200 }, input: { activePointer: { x: 200, y: 100 } },
      events: new Phaser.Events.EventEmitter(), ennemis: [], projectiles: [], cristaux: [],
    };
    creerDansLeJeu(scene);
    const cible = scene.add.rectangle(135, 0, 10, 10);
    cible.pv = 100;
    scene.ennemis.push(cible);
    toucherEnnemis(scene, 0, 0);
    const bilan = [cible.pv];
    scene.competences["Grande lame"] = 1;
    toucherEnnemis(scene, 0, 0);
    bilan.push(cible.pv);
    cible.x = 220;
    scene.competences["Contre-attaque"] = 1;
    scene.competences.Knockback = 3;
    scene.projectiles.push(scene.add.rectangle(70, 0, 10, 10));
    toucherEnnemis(scene, 0, 0);
    bilan.push(scene.projectiles.length, scene.tirsAllies.length);
    avancerTirs(scene, 320);
    bilan.push(cible.pv, scene.tirsAllies.length);
    scene.competences.Agilité = 1;
    scene.competences["Onde de choc"] = 1;
    animerEpee(scene, 1000);
    bilan.push(scene.tempsCoup, scene.tirsAllies.length);
    animerEpee(scene, 50);
    bilan.push(scene.tirsAllies.length);
    avancerTirs(scene, 500);
    bilan.push(cible.pv);
    scene.competences.Vampire = 1;
    scene.competences["Lames fantômes"] = 1;
    cible.x = -90;
    animerEpee(scene, 1);
    bilan.push(scene.fantomes.length, scene.ennemis.length);
    for (let i = 2; i <= 10; i++) {
      const ennemi = scene.add.rectangle(70, 0, 10, 10);
      ennemi.pv = 10;
      scene.ennemis.push(ennemi);
      blesserEnnemi(ennemi, 30, scene);
      if (i === 4 || i === 5 || i === 10) {
        bilan.push(scene.joueur.pv);
      }
    }
    for (const objet of [...scene.cristaux, ...scene.fantomes, scene.epee, scene.trace, scene.barreVie]) {
      objet.destroy();
    }
    return bilan;
  })()`);
  assert.deepEqual(bonus, [100, 70, 0, 1, 40, 0, 200, 0, 1, 10, 2, 0, 99, 100, 100]);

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

async function verifierParametres() {
  // Règle chaque volume au clavier sans modifier l’autre, puis revient à l’accueil.
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement.id === "ouvrir-parametres"');
  await appuyer("Enter", "Enter", 13);
  await verifier("document.activeElement === volumeMusique");
  await appuyer("ArrowRight", "ArrowRight", 39);
  assert.ok(await lire("musiqueMenu.volume === 0.4 && sonClic.volume === 0.45"));
  await appuyer("ArrowDown", "ArrowDown", 40);
  await verifier("document.activeElement === volumeSons");
  await appuyer("Home", "Home", 36);
  assert.ok(await lire("sonClic.volume === 0 && sonSurvol.volume === 0 && musiqueMenu.volume === 0.4"));
  await appuyer("ArrowRight", "ArrowRight", 39);
  assert.ok(await lire("sonClic.volume === 0.05 && sonSurvol.volume > 0"));
  await appuyer("Escape", "Escape", 27);
  await verifier('parametres.hidden && document.activeElement.id === "ouvrir-parametres"');
}

async function verifierEnfer() {
  // Lance Enfer au clavier et simule les paliers sans attendre une minute.
  await lire('document.querySelector("#ouvrir-parametres").focus()');
  await appuyer("ArrowUp", "ArrowUp", 38);
  await verifier('document.activeElement.id === "enfer"');
  await verifier("musiqueMenu.loop && !musiqueMenu.paused && musiqueMenu.currentTime > 0");
  await verifier("sonSurvol.currentTime > 0");
  await appuyer("Enter", "Enter", 13);
  await verifier('window.partieTest?.enfer && partieTest.scene.isActive()');
  await verifier("sonClic.currentTime > 0");
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  assert.ok(await lire(`partieTest.ennemis.every(ennemi => {
    // Le dessin suit sa zone de collision et utilise une vraie image de la planche.
    const sprite = ennemi.sprite;
    const type = typesEnnemis.find(type => type.nom === ennemi.typeNom);
    return sprite.texture.key === type.image && sprite.frame.name !== "__BASE"
      && sprite.x === ennemi.x && sprite.y === ennemi.y && !ennemi.visible;
  })`));
  for (const [image, fin] of [["rat", 47], ["colosse", 15], ["tireur", 15], ["explosion-tank", 9]]) {
    assert.ok(await lire(`partieTest.textures.get("${image}").has(${fin})`));
  }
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
    const type = typesEnnemis.find(type => type.nom === "Standard");
    const tank = { ...type, typeNom: type.nom, x: 0, y: 0, prochainTir: 0, viseeRestante: 0 };
    const joueur = { x: 390, y: 0, pv: 100, prochainDegat: 0 };
    const scene = {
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
    window.impactsTest = partieTest.children.list.filter(objet => objet.texture?.key === "explosion-tank");
    resultat.push(impactsTest.length);
    cible.destroy();
    return resultat;
  })()`);
  assert.deepEqual(tirTank, [0, "missile", 0, 4200, true, 100, 0, 75, 0, 25, 0, 3]);
  await verifier('impactsTest.every(e => !e.active)');
  const bilan = await lire(`(() => {
    // Mesure la limite, les dégâts conservés et les PV d’un renfort.
    const scene = partieTest;
    const cible = scene.ennemis[0];
    const bases = { Standard: 100, Rapide: 20, Tireur: 40 };
    const base = bases[cible.typeNom];
    const valeurs = [scene.ennemis.length, cible.pv - base];
    cible.pv -= 5;
    avancerEnfer(scene, 29999 - scene.tempsEnfer);
    valeurs.push(scene.ennemis.length, cible.pv - base);
    avancerEnfer(scene, 1);
    valeurs.push(cible.pv - base, cible.pvMax - base);
    scene.ennemis.pop().destroy();
    avancerEnfer(scene, 30000);
    const renfort = scene.ennemis.at(-1);
    valeurs.push(scene.ennemis.length, renfort.pv - bases[renfort.typeNom], cible.pv - base);
    // Simule une partie où Vampire s’est déclenché une fois.
    scene.competences.Vampire = 1;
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
  assert.deepEqual(bilan, [100, 0, 180, -5, 5, 10, 180, 20, 15, 6, 1]);
  assert.ok(await lire('finPartie.open && document.querySelector("#competences-fin").textContent.includes("Vampire")'));
  assert.deepEqual(await lire('Array.from(document.querySelectorAll("#bilan dd"), caseBilan => caseBilan.textContent)'),
    ["02:07", String(await lire("partieTest.totalEliminations")), "2"]);
  await appuyer("Enter", "Enter", 13);
  await verifier('partieTest.enfer && !partieTest.estMort && partieTest.ennemis.every(e => e.pv === typesEnnemis.find(t => t.nom === e.typeNom).pvEnfer)');
  assert.ok(await lire("!finPartie.open && partieTest.tempsSurvie < 127500 && partieTest.totalEliminations === 0"));
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("#pause").open && partieTest.scene.isPaused()');
  await appuyer("ArrowDown", "ArrowDown", 40);
  await appuyer("Enter", "Enter", 13);
  await verifier('!document.querySelector("#menu").hidden');
}

async function partie(nombre) {
  // Vérifie l’inventaire initial, la conservation du tirage et les améliorations.
  await lire('window.anciennePartie = document.querySelector("#inventaire").onclick; true');
  await clic("infini");
  await verifier('document.querySelector("#inventaire").onclick !== window.anciennePartie && partieTest.cristaux');
  assert.equal(await lire("partieTest.enfer"), false);
  assert.equal(await lire("partieTest.ennemis.length"), 4);
  assert.ok(await lire("musiqueMenu.paused && musiqueMenu.currentTime === 0"));
  await verifier('partieTest.prairie.width === innerWidth && partieTest.prairie.height === innerHeight');
  assert.equal(await lire("partieTest.prairie.texture.key"), "prairie");
  assert.deepEqual(await lire('[partieTest.niveau, partieTest.xp, partieTest.cristaux.length]'), [1, 0, 0]);
  assert.ok(await lire('!document.getElementById("ouvrir")'));
  if (nombre === 1) {
    await appuyer("c", "KeyC", 67);
    await attendre(100);
    assert.ok(await lire('!document.querySelector("dialog").open'));
    await lire(`for (let i = 0; i < 30; i++) {
      ajouterEnnemi(partieTest);
    }`);
    assert.equal(await lire("partieTest.ennemis.length"), 26);
    await verifierEpee();
  }
  await appuyer("i", "KeyI", 73);
  await verifier('document.querySelector("dialog").open && !document.querySelector("#acquises strong")');
  assert.ok(await lire('document.querySelector("#basculer").hidden'));
  await verifier('partieTest.scene.isPaused()');
  const tempsPause = await lire("partieTest.tempsCoup");
  await attendre(100);
  assert.equal(await lire("partieTest.tempsCoup"), tempsPause);
  await appuyer("i", "KeyI", 73);
  await verifier('partieTest.scene.isActive()');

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
  await lire('partieTest.joueur.x = 45');
  await verifier('partieTest.niveau === 2 && document.querySelector("dialog").open');
  assert.deepEqual(await lire('[partieTest.cristaux.length, partieTest.xp, partieTest.seuil]'), [0, 0, 40]);
  await verifier('partieTest.scene.isPaused()');
  const propositions = await lire('document.querySelector("#choix").innerText');
  assert.equal(await lire('document.querySelectorAll("#choix button").length'), 3);
  const mouvementReduit = await lire('matchMedia("(prefers-reduced-motion: reduce)").matches');
  const delais = await lire(`Array.from(document.querySelectorAll("#choix button"), bouton => {
    // Relève le délai de chaque carte, même si son animation est terminée.
    const style = getComputedStyle(bouton);
    return style.animationName === "none" ? null : style.animationDelay;
  })`);
  assert.deepEqual(delais, mouvementReduit ? [null, null, null] : ["0s", "0.08s", "0.16s"]);
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("dialog").open && !document.querySelector("#choix").hidden');
  await appuyer("i", "KeyI", 73);
  await verifier('!document.querySelector("#acquises").hidden');
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("dialog").open && document.querySelector("#choix button")?.offsetWidth');
  assert.equal(await lire('document.querySelector("#choix").innerText'), propositions);
  assert.equal(await lire('getComputedStyle(document.querySelector("#choix button")).animationName'), "none");
  for (let i = 0; i < nombre; i++) {
    await verifier('document.querySelector("#choix button")?.offsetWidth');
    assert.equal(await lire('document.querySelector("#palier").textContent'), "Niveau " + (i + 2));
    await lire('document.querySelector("#choix button").click()');
    if (i === 0 && nombre === 26) {
      await verifier('partieTest.scene.isActive()');
      // Regroupe les 25 paliers suivants pour vérifier les choix en attente.
      await lire(`for (let i = 0; i < 400; i++) {
        deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y);
      }`);
      await verifier('partieTest.niveau === 27 && partieTest.scene.isPaused()');
    }
  }
  await verifier('!document.querySelector("dialog").open && partieTest.scene.isActive()');
  await clic("inventaire");
  await verifier('document.querySelector("#acquises strong")?.offsetWidth');
  if (nombre === 26) {
    assert.equal(await lire('document.querySelectorAll("#acquises strong").length'), 14);
    assert.equal(await lire('document.querySelector("#acquises").innerText.match(/3\\/3/g)?.length'), 6);
    assert.equal(await lire("partieTest.xp"), 0);
    await lire(`for (let i = 0; i < 29; i++) {
      deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y);
    }`);
  }
  const bilan = await lire('document.querySelector("#acquises").textContent');
  await clic("fermer");
  await verifier('partieTest.scene.isActive()');
  await appuyer("Escape", "Escape", 27);
  await verifier('document.querySelector("#pause").open && partieTest.scene.isPaused()');
  assert.equal(await lire('document.querySelector("#recap").textContent'), bilan);
  await appuyer("Escape", "Escape", 27);
  await verifier('partieTest.scene.isActive()');
  if (nombre === 26) {
    await verifier('partieTest.niveau === 28 && !document.querySelector("dialog").open');
  }
  if (nombre === 1) {
    await verifier('partieTest.scene.isActive()');
    await lire(`deposerCristal(partieTest, partieTest.joueur.x, partieTest.joueur.y);
      declencherMort(partieTest);`);
    await attendre(100);
    assert.deepEqual(await lire('[partieTest.xp, partieTest.cristaux.length]'), [0, 1]);
    await appuyer("Enter", "Enter", 13);
    await verifier('!partieTest.estMort && partieTest.niveau === 1 && partieTest.cristaux.length === 0');
    assert.deepEqual(await lire('[partieTest.xp, partieTest.joueur.pv, partieTest.competences]'), [0, 100, {}]);
  }
  await clic("quitter");
  await verifier('document.querySelector("#pause").open');
  await clic("retour-menu");
  await verifier('!document.querySelector("#menu").hidden');
  await verifier("!musiqueMenu.paused && musiqueMenu.currentTime > 0");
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
    };`);
  await verifierIntro();
  await clic("ouvrir-histoire");
  await clic("retour");
  const complet = process.argv.includes("--complet");
  const ecrans = complet ? [[360, 640], [844, 390], [1920, 1080]] : [[1200, 720]];
  for (const [width, height] of ecrans) {
    console.log("Vérification", width, height);
    await envoyer("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await verifier('document.querySelector("canvas").width === innerWidth && document.querySelector("canvas").height === innerHeight');
    await verifierEnfer();
    await partie(complet ? 26 : 1);
    if (complet) {
      await partie(1);
    }
  }
  // Après une partie, les flèches doivent à nouveau fonctionner sur les curseurs.
  await verifierParametres();
  assert.deepEqual(erreurs, []);
}

const limite = setTimeout(() => {
  // Fait échouer le contrôle si Chrome ne répond plus.
  process.exitCode = 1;
  chrome.kill();
}, 90000);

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

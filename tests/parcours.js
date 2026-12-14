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
  // Déplace la souris sans cliquer et contrôle les objets réellement affichés par Phaser.
  await verifier('partieTest.epee.texture.key === "epee" && partieTest.epee.width === 51');
  const [x, y] = await lire('[innerWidth / 2, innerHeight / 2]');
  await envoyer("Input.dispatchMouseEvent", { type: "mouseMoved", x, y: y - 100 });
  await verifier('partieTest.visee < 0 && partieTest.epee.depth < partieTest.joueur.depth');
  assert.ok(await lire('partieTest.grille.depth < partieTest.trace.depth && partieTest.trace.depth < partieTest.epee.depth'));
  await envoyer("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + 120, y });
  await verifier('partieTest.epee.depth > partieTest.joueur.depth');
  await lire('window.sensInitial = partieTest.sensCoup');
  await verifier('partieTest.sensCoup !== window.sensInitial');

  const survivants = await lire(`(() => {
    // Utilise quatre carrés indépendants de la vague aléatoire du jeu.
    const devant = partieTest.add.rectangle(70, 0, 20, 20);
    const cote = partieTest.add.rectangle(50, 50, 20, 20);
    const derriere = partieTest.add.rectangle(-70, 0, 20, 20);
    const loin = partieTest.add.rectangle(130, 0, 20, 20);
    const test = {
      ennemis: [devant, cote, derriere, loin],
      joueur: { x: 0, y: 0 },
      visee: 0,
      tweens: partieTest.tweens,
    };
    toucherEnnemis(test, -Math.PI / 3, Math.PI / 3);
    const positions = [];
    for (const ennemi of test.ennemis) {
      positions.push(ennemi.x);
      ennemi.destroy();
    }
    return positions;
  })()`);
  assert.deepEqual(survivants, [-70, 130]);
}

async function partie(nombre) {
  // Vérifie l’inventaire initial, la conservation du tirage et les améliorations.
  await lire('window.anciennePartie = document.querySelector("#inventaire").onclick; true');
  await clic("infini");
  await verifier('document.querySelector("#inventaire").onclick !== window.anciennePartie && !document.getElementById("ouvrir").disabled');
  if (nombre === 1) {
    await verifierEpee();
  }
  await clic("inventaire");
  await verifier('document.querySelector("dialog").open && !document.querySelector("#acquises strong")');
  const tempsPause = await lire("partieTest.tempsCoup");
  await attendre(100);
  assert.equal(await lire("partieTest.tempsCoup"), tempsPause);
  await clic("basculer");
  const propositions = await lire('document.querySelector("#choix").innerText');
  assert.equal(await lire('document.querySelectorAll("#choix button").length'), 3);
  await clic("basculer");
  await clic("basculer");
  assert.equal(await lire('document.querySelector("#choix").innerText'), propositions);
  for (let i = 0; i < nombre; i++) {
    if (i > 0) {
      await clic("ouvrir");
    }
    await verifier('document.querySelector("#choix button")?.offsetWidth');
    await lire('document.querySelector("#choix button").click()');
    await verifier('!document.querySelector("dialog").open');
  }
  await clic("inventaire");
  await verifier('document.querySelector("#acquises strong")?.offsetWidth');
  if (nombre === 15) {
    assert.equal(await lire('document.querySelectorAll("#acquises strong").length'), 5);
    assert.equal(await lire('document.querySelector("#acquises").innerText.match(/3\\/3/g)?.length'), 5);
    assert.ok(await lire('document.querySelector("#ouvrir").disabled'));
  }
  await clic("fermer");
  await clic("quitter");
  await verifier('!document.querySelector("#menu").hidden');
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
  await clic("ouvrir-histoire");
  await clic("retour");
  const complet = process.argv.includes("--complet");
  const ecrans = complet ? [[360, 640], [844, 390], [1920, 1080]] : [[1200, 720]];
  for (const [width, height] of ecrans) {
    console.log("Vérification", width, height);
    await envoyer("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await verifier('document.querySelector("canvas").width === innerWidth && document.querySelector("canvas").height === innerHeight');
    await partie(complet ? 15 : 1);
    if (complet) {
      await partie(1);
    }
  }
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

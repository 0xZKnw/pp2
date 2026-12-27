const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

function objetFactice() {
  // Remplace un objet Phaser : chaque réglage renvoie l’objet pour permettre les enchaînements.
  const objet = { visible: true, detruit: false };
  for (const nom of ["setOrigin", "setDepth", "setScale", "setFlipX", "setStrokeStyle", "clear", "fillStyle",
    "lineStyle", "fillEllipse", "strokeEllipse", "fillRect"]) {
    objet[nom] = () => objet;
  }
  objet.setTexture = cle => {
    // Retient l’image affichée, pour suivre les poses du joueur.
    objet.texture = cle;
    return objet;
  };
  objet.setVisible = valeur => {
    // Retient la visibilité demandée par la chute.
    objet.visible = valeur;
    return objet;
  };
  objet.destroy = () => {
    // Marque l’objet comme retiré de la scène.
    objet.detruit = true;
  };
  return objet;
}

function preparer(animationsReduites) {
  // Charge la chute avec une fausse scène qui garde les animations sans les jouer.
  const sons = [];
  const contexte = {
    matchMedia: () => ({ matches: animationsReduites }),
    jouerSon: son => sons.push(son),
    sonChute: "chute",
    sonImpactSol: "impact",
    poussiereImpact: () => {},
    dessinerFissures: () => {},
  };
  const lancer = runInNewContext(lireScripts("joueur/chute-temporelle") + "\nlancerChuteTemporelle", contexte);
  const animations = [];
  const scene = {
    joueur: { x: 0, y: 0, flipX: false },
    corpsJoueur: objetFactice(),
    epee: objetFactice(),
    bras: objetFactice(),
    secondBras: objetFactice(),
    cameras: { main: { height: 720, zoom: 2, shake: () => {}, setZoom: () => {}, zoomTo: () => {} } },
    sonCombat: nom => sons.push(nom),
    add: {
      rectangle(x, y, largeur, hauteur) {
        // Garde les dimensions des trois couches du rayon.
        return Object.assign(objetFactice(), { x, y, largeur, hauteur });
      },
      graphics: objetFactice,
      ellipse: objetFactice,
      image(x, y) {
        // La silhouette doit garder son point de départ pour le test.
        return Object.assign(objetFactice(), { x, y });
      },
    },
    tweens: { add: reglage => animations.push(reglage), addCounter: reglage => animations.push(reglage) },
  };
  return { lancer, scene, animations, sons };
}

test("la chute cache le joueur, le pose à genou, puis lui rend la main", () => {
  // L’animation de chute est celle qui fait descendre la silhouette jusqu’au joueur.
  const { lancer, scene, animations, sons } = preparer(false);
  lancer(scene);
  assert.equal(scene.chuteTemporelle, true);
  assert.equal(scene.corpsJoueur.visible, false);
  assert.equal(scene.epee.visible, false);
  assert.deepEqual(sons, ["chute"]);
  const chute = animations.find(reglage => reglage.y === scene.joueur.y + 48);
  assert.ok(chute.targets.y < -180, "les pieds partent au-dessus du bord de l’écran");
  chute.onComplete();
  assert.equal(chute.targets.texture, "joueur-genou");
  assert.equal(scene.chuteTemporelle, true, "le joueur reste bloqué pendant qu’il est à genou");
  assert.deepEqual(sons, ["chute", "impact", "explosion"]);
  const releve = animations.find(reglage => reglage.yoyo);
  releve.onStart();
  assert.equal(releve.targets.texture, "joueur-attente");
  releve.onComplete();
  assert.equal(scene.chuteTemporelle, false);
  assert.equal(releve.targets.detruit, true);
  for (const objet of [scene.corpsJoueur, scene.epee, scene.bras, scene.secondBras]) {
    assert.equal(objet.visible, true);
  }
});

test("avec les animations réduites, le joueur apparaît tout de suite", () => {
  // Une chute interrompue par un retour au menu ne doit pas bloquer la partie suivante.
  const { lancer, scene, animations, sons } = preparer(true);
  scene.chuteTemporelle = true;
  lancer(scene);
  assert.equal(scene.chuteTemporelle, false);
  assert.equal(scene.corpsJoueur.visible, true);
  assert.equal(animations.length, 0);
  assert.equal(sons.length, 0);
});

test("le rayon couvre le haut de la caméra après un recul et un décentrage", () => {
  const { lancer, scene, animations } = preparer(false);
  lancer(scene);
  const bandes = animations.find(a => Array.isArray(a.targets)).targets;
  const cadran = animations.find(a => a.onUpdate);
  for (const [height, zoom, top] of [[540, 1, -320], [1080, 0.75, -1150], [1440, 1.5, -1070]]) {
    Object.assign(scene.cameras.main, { height, zoom, worldView: { top } });
    cadran.onUpdate({ getValue: () => 450 });
    for (const bande of bandes) assert.ok(bande.y - bande.hauteur * bande.scaleY < top);
  }
});

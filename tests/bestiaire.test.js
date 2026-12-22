const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("ennemis/opti", "ennemis/bestiaire", "ennemis/vagues", "ennemis/combat");
const { bestiaire, choisirEspece, creerEnnemi, deplacerEnnemis, animerEnnemis, mettreAJourProjectiles, avancerEnfer, blesserEnnemi, verifierContactEnnemis } =
  runInNewContext(source + "\n({ bestiaire, choisirEspece, creerEnnemi, deplacerEnnemis, animerEnnemis, mettreAJourProjectiles, avancerEnfer, blesserEnnemi, verifierContactEnnemis })", { deposerCristal: Object });

function objet(x, y, cle, numero) {
  // Remplace les objets graphiques de Phaser pour tester les calculs sans écran.
  return {
    x, y, texture: { key: cle }, frame: { name: numero }, width: 14, height: 14,
    displayWidth: 16, displayHeight: 16,
    setPosition(x, y) {
      // Mémorise le centre de l’image.
      this.x = x;
      this.y = y;
    },
    setFrame(numero) {
      // Mémorise la pose affichée.
      this.frame.name = numero;
    },
    setAlpha: Object, setTint: Object, setRotation: Object, setDepth: Object.prototype.valueOf, setScale: Object.prototype.valueOf,
    setVisible: Object.prototype.valueOf, once: Object, play: Object, destroy: Object,
  };
}

function rencontre(image, distance, options = {}) {
  // Place un seul ennemi face à un joueur immobile dans le mode choisi.
  const scene = {
    add: { image: objet, rectangle: objet, sprite: objet },
    telegraphes: { clear: Object, lineStyle: Object, strokeCircle: Object, lineBetween: Object, fillStyle: Object, fillCircle: Object, fillEllipse: Object, fillPoints: Object },
    ennemis: [], projectiles: [], tempsSurvie: 0,
    joueur: { ...objet(distance, 0), pv: 100, prochainDegat: 0 },
    ...options,
  };
  const type = bestiaire.find(type => type.image === image);
  const ennemi = creerEnnemi(scene, type, 0, 0);
  function avancer(delta) {
    // Joue une étape avec les mêmes collisions et animations que dans le jeu.
    scene.tempsSurvie += delta;
    deplacerEnnemis(scene.ennemis, scene.joueur, delta, [ennemi, scene.joueur], scene, scene.tempsSurvie);
    animerEnnemis(scene.ennemis, scene.joueur, delta);
  }
  return { scene, ennemi, avancer };
}

test("les 31 espèces couvrent six époques et sont toutes accessibles par tirage", () => {
  // Parcourt toutes les cases de chaque rôle et les seize poses de déplacement.
  assert.equal(new Set(bestiaire.map(type => type.image)).size, 31);
  assert.equal(bestiaire.find(type => type.image === "colosse").epoque, "moderne");
  assert.equal(bestiaire.find(type => type.image === "mineur").epoque, "industrie");
  const policier = bestiaire.find(type => type.image === "policier");
  assert.equal(policier?.epoque, "moderne");
  assert.equal(policier.nom, "Standard");
  assert.equal(policier.pvMax, 360);
  assert.equal(policier.porteeTir, 0);
  assert.equal(bestiaire.find(type => type.image === "lanceur").epoque, "prehistoire");
  assert.ok(!bestiaire.some(type => ["loup", "raton", "toxique", "squelette", "chauvesouris"].includes(type.image)));
  for (const epoque of ["moderne", "industrie", "moyen-age", "antiquite", "prehistoire", "jurassique"]) {
    assert.equal(bestiaire.filter(type => type.epoque === epoque).length, epoque === "moderne" ? 6 : 5);
  }
  for (const type of bestiaire) {
    const groupe = bestiaire.filter(candidat => candidat.nom === type.nom);
    assert.equal(choisirEspece(type, (groupe.indexOf(type) + 0.5) / groupe.length), type);
    const { ennemi } = rencontre(type.image, 100);
    for (let pose = 0; pose < 16; pose++) {
      ennemi.pose = pose;
      animerEnnemis([ennemi], { x: 0, y: 100 });
      assert.equal(ennemi.sprite.frame.name, type.image === "rat" ? pose + 16 : pose);
    }
  }
});

test("les salves visent la position annoncée et expirent même en cas d’esquive", () => {
  // Vérifie chaque direction, le délai de charge et le nettoyage des orbes.
  for (const [image, delai, nombre, frame] of [["spectre", 850, 3, 0], ["anubis", 1100, 8, 1], ["dilopho", 1000, 5, 2]]) {
    const { scene, ennemi, avancer } = rencontre(image, 150);
    avancer(delai - 1);
    assert.equal(ennemi.sprite.frame.name, 23);
    assert.equal(scene.projectiles.length, 0);
    scene.joueur.y = 600;
    avancer(1);
    assert.equal(scene.projectiles.length, nombre);
    const directions = new Set();
    for (const tir of scene.projectiles) {
      assert.equal(tir.frame.name, frame);
      assert.ok(Math.abs(Math.hypot(tir.vx, tir.vy) - 205) < 0.001);
      directions.add(Math.atan2(tir.vy, tir.vx));
    }
    assert.equal(directions.size, nombre);
    assert.ok(directions.has(0));
    const duree = Math.floor((ennemi.porteeTir + 145) * 1000 / 205);
    mettreAJourProjectiles(scene, duree, delai + duree);
    assert.equal(scene.projectiles.length, nombre);
    mettreAJourProjectiles(scene, 1, delai + duree + 1);
    assert.equal(scene.projectiles.length, 0);
    assert.equal(scene.joueur.pv, 100);
  }
});

test("le séisme atteint le bord une seule fois et respecte l’invulnérabilité", () => {
  // Quitte le cercle à la dernière milliseconde ou reste à sa limite.
  for (const [distance, protection, pv] of [[110, 0, 75], [111, 0, 100], [110, 951, 100]]) {
    const { scene, avancer } = rencontre("mammouth", 110);
    avancer(949);
    assert.equal(scene.joueur.pv, 100);
    scene.joueur.x = 110 + distance;
    scene.joueur.prochainDegat = protection;
    avancer(1);
    avancer(510);
    assert.equal(scene.joueur.pv, pv);
  }
});

test("les ruées gardent leur cible et s’arrêtent devant un obstacle", () => {
  // Simule une esquive et un blocage avec une dernière image plus longue que la ruée.
  for (const [image, delai] of [["mimique", 500], ["smilodon", 600]]) {
    for (const esquive of [true, false]) {
      const { scene, ennemi, avancer } = rencontre(image, 120);
      const coins = [];
      scene.telegraphes.fillPoints = (points) => {
        // Relève les coins du couloir annoncé avant la ruée.
        for (const point of points) coins.push([point.x, point.y]);
      };
      avancer(delai);
      assert.deepEqual(coins, [[0, 54], [120, 54], [120, -54], [0, -54]]);
      if (esquive) scene.joueur.y = 200;
      avancer(140);
      assert.equal(ennemi.x, 60);
      assert.equal(ennemi.sprite.y, image === "mimique" ? -28 : 0);
      avancer(200);
      assert.equal(ennemi.x, esquive ? 120 : 102);
      assert.equal(ennemi.sprite.y, 0);
    }
  }
});

test("une vitesse nulle immobilise aussi les espèces qui accélèrent ou contournent le joueur", () => {
  // La visée automatique doit rester horizontale face à une cible fixe.
  for (const image of ["drone", "raptor", "scarabee"]) {
    const { ennemi, avancer } = rencontre(image, 650);
    ennemi.vitesse = 0;
    avancer(100);
    assert.deepEqual([ennemi.x, ennemi.y], [0, 0]);
  }
});

test("les 15 ennemis simples poursuivent sans tir et progressent tous en Infini normal", () => {
  // Teste chaque espèce après 100 vagues ou 10 minutes, y compris au passage d’un palier.
  const simples = bestiaire.filter(type => type.allure);
  assert.equal(simples.length, 15);
  assert.equal(simples.filter(type => type.allure === "lente").length, 8);
  for (const type of simples) {
    assert.equal(type.attaque, ["gobelin", "fantassin"].includes(type.image) ? "couteau" : undefined);
    assert.equal(type.porteeTir, undefined);
    assert.equal(type.vitesse < 130, type.allure === "lente");
    for (const enfer of [false, true]) {
      const { scene, ennemi, avancer } = rencontre(type.image, 300, {
        enfer, tempsEnfer: 600000, prochainSpawnEnnemi: Infinity,
        vague: enfer ? null : { numero: 101, elimines: 0, total: 1550 },
        tweens: { add: Object }, totalEliminations: 0,
      });
      if (enfer) avancerEnfer(scene, 30000);
      avancer(1000);
      assert.equal(ennemi.x, type.vitesse);
      assert.equal(ennemi.y, 0);
      assert.equal(scene.projectiles.length, 0);
      if (!enfer) {
        const base = type.infini || type;
        assert.ok(ennemi.pv > base.pvMax);
        assert.ok(ennemi.degats > base.degats);
        blesserEnnemi(ennemi, 30, scene);
        assert.ok(ennemi.pv > 0);
        continue;
      }
      assert.equal(ennemi.pv, 20);
      assert.equal(blesserEnnemi(ennemi, 30, scene), true);
      assert.equal(scene.ennemis.length, 0);
      assert.equal(scene.totalEliminations, 1);
    }
  }
});

test("le drone verrouille à 560 pixels et tire cinq balles espacées de 125 ms", () => {
  // Sort de la ligne de tir après le verrouillage et vérifie aussi le rattrapage d’une image lente.
  for (const delais of [[650, 124, 1, 125, 125, 125], [1150]]) {
    const { scene, ennemi, avancer } = rencontre("drone", 560);
    let temps = 0;
    for (const delta of delais) {
      avancer(delta);
      temps += delta;
      scene.joueur.y = 500;
      assert.equal(scene.projectiles.length, 1 + Math.floor((temps - 650) / 125));
      assert.equal(ennemi.x, 0);
    }
    for (const tir of scene.projectiles) {
      assert.equal(tir.texture.key, "balleRapide");
      assert.equal(tir.vx, 360);
      assert.equal(tir.vy, 0);
    }
    mettreAJourProjectiles(scene, 1100, 2250);
    assert.equal(scene.joueur.pv, 100);
    scene.joueur.y = 0;
    avancer(100);
    assert.equal(scene.projectiles.length, 5);
  }
  const { scene, ennemi, avancer } = rencontre("drone", 573);
  avancer(100);
  assert.equal(ennemi.x, 13);
  avancer(649);
  assert.equal(scene.projectiles.length, 0);
  avancer(1);
  assert.equal(scene.projectiles.length, 1);
});

test("le tricératops encaisse, baisse les cornes puis charge la position annoncée", () => {
  // Compare une esquive à une collision, avec un joueur qui change de côté.
  for (const esquive of [true, false]) {
    const { scene, ennemi, avancer } = rencontre("triceratops", 280);
    assert.equal(ennemi.typeNom, "Standard");
    assert.equal(ennemi.pv, 360);
    assert.equal(blesserEnnemi(ennemi, 30, scene), false);
    avancer(899);
    assert.equal(ennemi.x, 0);
    assert.equal(ennemi.sprite.frame.name, 23);
    if (esquive) scene.joueur.x = -100;
    avancer(1);
    avancer(210);
    assert.equal(ennemi.x, 140);
    assert.equal(ennemi.sprite.frame.name, 28);
    assert.equal(ennemi.sprite.flipX, false);
    avancer(210);
    // Le carré du tricératops mesure 30 pixels, celui du joueur de ce test 16.
    assert.equal(ennemi.x, esquive ? 280 : 255);
    assert.equal(scene.projectiles.length, 0);
    verifierContactEnnemis(scene.joueur, scene.ennemis, scene.tempsSurvie, scene);
    assert.equal(scene.joueur.pv, esquive ? 100 : 75);
  }
});

test("le mammouth s’élève de 88 pixels sans blesser en vol et retombe au sol", () => {
  // Vérifie la préparation, le sommet et la réception sur une cible au contact.
  const { scene, ennemi, avancer } = rencontre("mammouth", 18);
  avancer(350);
  assert.equal(ennemi.hauteur, 0);
  avancer(300);
  assert.equal(ennemi.sprite.y, -88);
  assert.equal(ennemi.y, 0);
  assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 650, scene), false);
  assert.equal(scene.joueur.pv, 100);
  avancer(300);
  assert.equal(ennemi.sprite.y, 0);
  assert.equal(scene.joueur.pv, 75);
  assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 950, scene), false);
});

test("la bascule après un impact laisse la cible au sol et revient au repos", () => {
  // Suit le dessin et la position de collision à chaque milliseconde dans les deux sens.
  for (const sens of [-1, 1]) {
    for (const lourd of [false, true]) {
      const { ennemi, scene } = rencontre("cromagnon", 100);
      scene.joueur.scene = scene;
      ennemi.choc = { debut: 0, angle: sens === 1 ? 0 : Math.PI, lourd };
      for (let t = 0; t <= 170; t++) {
        scene.tempsSurvie = t;
        animerEnnemis([ennemi], scene.joueur, 1);
        assert.equal(ennemi.x, 0);
        assert.equal(ennemi.y, 0);
        assert.equal(ennemi.hauteur, 0);
        assert.ok(ennemi.sprite.y <= 0 && ennemi.sprite.y >= -12);
        if (t === 35) {
          assert.ok(ennemi.sprite.angle * sens > 20);
          assert.ok(ennemi.sprite.y < 0);
        }
      }
      assert.equal(ennemi.choc, null);
      assert.equal(ennemi.sprite.y, 0);
      assert.equal(ennemi.sprite.angle, 0);
    }
  }
});

test("les ailes battent à l’arrêt et les marcheurs suivent leur déplacement réel", () => {
  // Le scarabée regarde à gauche quand il avance à gauche, même si sa cible passe à droite.
  const { ennemi } = rencontre("scarabee", 100);
  ennemi.x = -5;
  animerEnnemis([ennemi], { x: 100, y: 0 }, 42);
  assert.equal(ennemi.sprite.flipX, true);
  const drone = rencontre("drone", 250).ennemi;
  animerEnnemis([drone], { x: 100, y: 0 }, 42);
  assert.equal(drone.sprite.frame.name, 1);
  animerEnnemis([drone], { x: 100, y: 0, scene: { tempsFige: true } }, 42);
  assert.equal(drone.sprite.frame.name, 1);
  assert.ok(bestiaire.some(type => type.image === "gobelin" && type.epoque === "moyen-age"));
  assert.ok(!bestiaire.some(type => type.image === "slime"));
});

test("chaque trait annoncé suit son projectile, y compris après une esquive", () => {
  // Compare les vecteurs dessinés aux vitesses réelles dans les quatre directions.
  for (const [image, nombre] of [["spectre", 3], ["anubis", 8], ["dilopho", 5], ["archer", 1], ["lanceur", 1]]) {
    for (const [x, y] of [[120, 0], [-120, 0], [0, 120], [0, -120]]) {
      const { scene, ennemi, avancer } = rencontre(image, x);
      scene.joueur.y = y;
      const traits = [];
      scene.telegraphes.lineBetween = (x1, y1, x2, y2) => {
        // Enregistre les extrémités du trait avant le départ.
        traits.push([x1, y1, x2, y2]);
      };
      avancer(ennemi.espece.charge - 1);
      assert.equal(traits.length, nombre);
      assert.equal(scene.projectiles.length, 0);
      scene.joueur.x = 800;
      scene.joueur.y = 600;
      avancer(1);
      assert.equal(scene.projectiles.length, nombre);
      for (let i = 0; i < nombre; i++) {
        const [x1, y1, x2, y2] = traits[i];
        const tir = scene.projectiles[i];
        assert.ok(Math.abs((x2 - x1) * tir.vy - (y2 - y1) * tir.vx) < 0.000001);
        assert.ok(x2 * tir.vx + y2 * tir.vy > 0);
        assert.ok(Math.abs(Math.hypot(x2, y2) - tir.portee) < 0.000001);
        if (image === "lanceur") assert.equal(tir.texture.key, "caillou");
        if (image === "archer") assert.equal(tir.texture.key, "fleche-archer");
      }
    }
  }
});

test("le gobelin ramène le bras, frappe au contact et retire la lame", () => {
  // Le dessin déborde du rectangle sans toucher à distance ni répéter les dégâts.
  const { scene, ennemi, avancer } = rencontre("gobelin", 40);
  ennemi.vitesse = 0;
  avancer(16);
  assert.equal(ennemi.sprite.frame.name, 18);
  assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 16, scene), false);
  scene.joueur.x = 18;
  avancer(16);
  assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 32, scene), true);
  assert.equal(ennemi.sprite.frame.name, 25);
  avancer(70);
  assert.equal(ennemi.sprite.frame.name, 27);
  assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 102, scene), false);
  avancer(140);
  assert.equal(ennemi.sprite.frame.name, 31);
  assert.equal(scene.joueur.pv, 96);
  assert.equal(ennemi.x, 0);
});

test("le chevalier frappe sans cercle autour de la position visée", () => {
  // Compare le bord et un point situé un pixel plus loin.
  for (const [ecart, pv] of [[42, 82], [43, 100]]) {
    const { scene, avancer } = rencontre("chevalier", 18);
    scene.telegraphes.fillCircle = assert.fail;
    scene.telegraphes.strokeCircle = assert.fail;
    scene.telegraphes.lineBetween = assert.fail;
    avancer(619);
    assert.equal(verifierContactEnnemis(scene.joueur, scene.ennemis, 619, scene), false);
    scene.joueur.x += ecart;
    avancer(1);
    assert.equal(scene.joueur.pv, pv);
    assert.equal(scene.projectiles.length, 0);
  }
});

test("le bouclier, la pioche, la massue et les cornes ne touchent qu’à la dixième pose et restent esquivables", () => {
  // Essaie chaque milliseconde de la préparation, puis le passage à l’impact en une ou deux étapes.
  for (const [image, debut, duree, degats] of [["policier", 16, 65, 25], ["mineur", 16, 55, 4], ["cromagnon", 16, 50, 4], ["triceratops", 32, 60, 25]]) {
    const impact = 9 * duree;
    for (let instant = 1; instant <= impact; instant++) {
      const { scene, ennemi, avancer } = rencontre(image, 18);
      avancer(instant);
      assert.equal(verifierContactEnnemis(scene.joueur, [ennemi], instant, scene), false);
      if (instant < impact) {
        assert.equal(scene.joueur.pv, 100);
        avancer(impact - instant);
      }
      assert.equal(ennemi.sprite.frame.name, debut + 9);
      assert.equal(scene.joueur.pv, 100 - degats);
      scene.joueur.prochainDegat = 0;
      avancer(7 * duree);
      assert.equal(scene.joueur.pv, 100 - degats);
    }
    for (const cote of ["derrière", "trop loin"]) {
      const { scene, ennemi, avancer } = rencontre(image, 28);
      avancer(impact - 1);
      // Le coup porte à 10 pixels au-delà du contact, qui dépend de la taille de l’ennemi.
      scene.joueur.x = cote === "derrière" ? -18 : (16 + ennemi.displayWidth) / 2 + 13;
      avancer(2);
      assert.equal(scene.joueur.pv, 100);
    }
  }
});

test("le mineur laisse une piste puis frappe seulement si le joueur reste près de la sortie", () => {
  // Vérifie chaque transition du tunnel, une esquive et les deux côtés du joueur.
  for (const sens of [-1, 1]) {
    for (const esquive of [false, true]) {
      const { scene, ennemi, avancer } = rencontre("mineur", sens * 218);
      avancer(319);
      assert.equal(ennemi.sprite.frame.name, 39);
      avancer(411);
      assert.equal(ennemi.x, sens * 100);
      assert.equal(ennemi.galerie.mottes.length, 7);
      assert.equal(blesserEnnemi(ennemi, 30, scene), false);
      assert.equal(ennemi.pv, 15);
      avancer(210);
      if (esquive) scene.joueur.y = 90;
      avancer(200);
      assert.equal(ennemi.sousTerre, false);
      assert.equal(ennemi.sprite.frame.name, 40);
      assert.equal(ennemi.x, sens * 200);
      assert.equal(ennemi.y, 0);
      avancer(320);
      assert.equal(ennemi.galerie, null);
      avancer(494);
      assert.equal(scene.joueur.pv, 100);
      avancer(1);
      assert.equal(scene.joueur.pv, esquive ? 100 : 96);
    }
  }
});

test("le tunnel tourne avec le joueur et disparaît si le mineur tombe à la sortie", () => {
  // Contrôle le virage puis chaque motte encore présente lors du coup fatal.
  const { scene, ennemi, avancer } = rencontre("mineur", 218, { totalEliminations: 0 });
  avancer(600);
  scene.joueur.y = 95;
  avancer(340);
  assert.ok(ennemi.y > 0);
  avancer(200);
  const mottes = ennemi.galerie.mottes;
  let retirees = 0;
  for (const motte of mottes) {
    motte.destroy = () => {
      // Compte les dessins retirés du terrain.
      retirees++;
    };
  }
  assert.ok(mottes.length > 0);
  assert.equal(blesserEnnemi(ennemi, 30, scene), true);
  assert.equal(retirees, mottes.length);
  assert.equal(ennemi.galerie, null);
});

test("le lanceur de pierres arme son bras à 480 pixels et touche avec un seul caillou", () => {
  // Contrôle la limite de portée, la libération de la pierre et sa disparition à l’impact.
  const { scene, ennemi, avancer } = rencontre("lanceur", 481);
  avancer(10);
  assert.equal(ennemi.viseeRestante, 0);
  scene.joueur.x = ennemi.x + 480;
  avancer(899);
  assert.equal(ennemi.sprite.frame.name, 23);
  assert.equal(scene.projectiles.length, 0);
  avancer(1);
  assert.equal(ennemi.sprite.frame.name, 24);
  assert.equal(scene.projectiles.length, 1);
  for (let i = 0; i < 25; i++) mettreAJourProjectiles(scene, 100, 910 + i * 100);
  assert.equal(scene.joueur.pv, 85);
  assert.equal(scene.projectiles.length, 0);
});

test("la flèche et le caillou partent des mains sans dépasser la cible à bout portant", () => {
  // Parcourt toutes les distances entières de zéro à la portée de visée dans les deux sens.
  for (const [image, depart, portee] of [["archer", 34, 510], ["lanceur", 29, 480]]) {
    for (let x = -portee; x <= portee; x++) {
      const { scene, ennemi, avancer } = rencontre(image, x);
      avancer(ennemi.espece.charge);
      const tir = scene.projectiles[0];
      assert.equal(tir.x, Math.max(-depart, Math.min(depart, x)));
      assert.equal(tir.distanceParcourue, Math.abs(tir.x));
      assert.equal(tir.portee, portee + 145);
    }
  }
});

test("le choc du bouclier apparaît une fois à l’impact et disparaît à la fin de l’animation", () => {
  // Vérifie l’effet au contact et son absence après une esquive.
  for (const esquive of [false, true]) {
    const { scene, avancer } = rencontre("policier", 18);
    const effets = [];
    let terminer;
    let detruit = false;
    scene.add.sprite = (x, y, cle) => {
      // Enregistre le dessin demandé à Phaser.
      const effet = objet(x, y, cle, 0);
      effets.push(effet);
      effet.once = (nom, action) => {
        // Simule la fin de la dernière pose.
        assert.equal(nom, "animationcomplete");
        terminer = action;
      };
      effet.destroy = () => {
        // Vérifie le retrait du dessin.
        detruit = true;
      };
      return effet;
    };
    avancer(584);
    assert.equal(effets.length, 0);
    if (esquive) scene.joueur.x = 100;
    avancer(1);
    avancer(100);
    assert.equal(effets.length, esquive ? 0 : 1);
    if (!esquive) {
      assert.equal(effets[0].texture.key, "coup-bouclier");
      terminer();
      assert.equal(detruit, true);
    }
  }
});

test("en Normal, chaque tireur entre dans le champ avant de viser", () => {
  // Contrôle le bord droit et le premier pixel visible sur un écran de 360 pixels.
  for (const type of bestiaire.filter(type => type.nom === "Tireur" || type.image === "colosse")) {
    const { scene, ennemi, avancer } = rencontre(type.image, 180, {
      vague: { numero: 1 }, cameras: { main: { width: 360, height: 640 } },
    });
    avancer(16);
    assert.equal(ennemi.viseeRestante, 0, type.image);
    assert.ok(ennemi.x > 0);
    scene.joueur.x = ennemi.x + 179;
    avancer(16);
    assert.ok(ennemi.viseeRestante > 0, type.image);
  }
});

test("L’automate et le fantassin encaissent trois coups et le mineur deux à la première vague", () => {
  // Compare les trois renforts à leur version en Enfer.
  for (const [image, pv, degats] of [["automate", 90, 8], ["mineur", 45, 12], ["fantassin", 80, 12]]) {
    const { ennemi } = rencontre(image, 300, { vague: { numero: 1 } });
    assert.deepEqual([ennemi.pv, ennemi.degats], [pv, degats]);
    const enfer = rencontre(image, 300, { enfer: true, tempsEnfer: 0 });
    assert.deepEqual([enfer.ennemi.pv, enfer.ennemi.degats], [20, 4]);
  }
});

test("Seuls le sniper, le tank et l’archer gagnent de la portée en Infini normal", () => {
  // Vérifie chaque limite et la distance réellement parcourue par les flèches.
  const portees = { tireur: 800, colosse: 660, archer: 640 };
  for (const type of bestiaire) {
    const portee = portees[type.image] || type.porteeTir || 0;
    const { scene, ennemi, avancer } = rencontre(type.image, portee + 1, { vague: { numero: 1 } });
    assert.equal(ennemi.porteeTir, portee);
    assert.equal(rencontre(type.image, 600, { enfer: true }).ennemi.porteeTir, type.porteeTir || 0);
    if (!portees[type.image]) continue;
    avancer(1);
    assert.equal(ennemi.viseeRestante, 0);
    scene.joueur.x = ennemi.x + portee;
    avancer(1);
    assert.ok(ennemi.viseeRestante > 0);
    avancer(ennemi.viseeRestante);
    assert.equal(scene.projectiles.length, 1);
    if (type.image === "archer") assert.equal(scene.projectiles[0].portee, 785);
  }
});

test("la vapeur du colosse effleure le buste sans toucher les coins du joueur", () => {
  // Avec une boule de rayon 8 et un buste de rayon 12, la limite est à 20 pixels.
  for (const distance of [19, 20, 21, 40]) {
    const joueur = { x: 0, y: 0, displayWidth: 64, displayHeight: 96, pv: 100, prochainDegat: 0 };
    const vapeur = objet(0, distance, "boule-vapeur", 0);
    Object.assign(vapeur, { vx: 0, vy: 0, distanceParcourue: 0, vapeurBoss: true, rayonNoyau: 8, premiereImage: 0, degats: 14 });
    const scene = { joueur, projectiles: [vapeur] };
    assert.equal(mettreAJourProjectiles(scene, 16, 1000), distance <= 20);
    assert.equal(joueur.pv, distance <= 20 ? 86 : 100);
    assert.equal(scene.projectiles.length, distance <= 20 ? 0 : 1);
  }
});

test("le mammouth saute sur la cible annoncée, même après une esquive en diagonale", () => {
  // Compare chaque découpage possible du saut en deux images, au pixel près.
  for (let instant = 1; instant <= 950; instant++) {
    const { scene, ennemi, avancer } = rencontre("mammouth", -160);
    scene.joueur.y = 120;
    avancer(instant);
    const vol = Math.max(0, instant - 350) / 600;
    assert.ok(Math.abs(ennemi.x + 160 * vol) < 0.000001);
    assert.ok(Math.abs(ennemi.y - 120 * vol) < 0.000001);
    if (instant < 950) {
      scene.joueur.x = 0;
      scene.joueur.y = 0;
      avancer(1000 - instant);
      assert.equal(scene.joueur.pv, 100);
    } else {
      assert.equal(scene.joueur.pv, 75);
      assert.ok(Math.hypot(scene.joueur.x - ennemi.x, scene.joueur.y - ennemi.y) > 0);
    }
    assert.equal(ennemi.x, -160);
    assert.equal(ennemi.y, 120);
    assert.equal(ennemi.hauteur, 0);
  }
});

test("le mammouth franchit la horde et ne bloque pas le joueur pendant le saut", () => {
  // Passe sous le mammouth au sommet de sa trajectoire et vérifie la limite de déclenchement.
  const deplacer = runInNewContext(source + "\ndeplacerCarre");
  const { scene, ennemi, avancer } = rencontre("mammouth", 280);
  avancer(650);
  assert.equal(ennemi.x, 140);
  deplacer(scene.joueur, -280, 0, [ennemi], true);
  assert.equal(scene.joueur.x, 0);
  assert.equal(ennemi.x, 140);
  avancer(300);
  assert.equal(scene.joueur.pv, 100);
  assert.equal(ennemi.x, 280);
  const loin = rencontre("mammouth", 281);
  loin.avancer(1);
  assert.equal(loin.ennemi.viseeRestante, 0);
});

test("à la vague 998, aucune espèce ne tombe en un coup de base", () => {
  // Compare les 31 espèces à leur première vague, puis applique les 30 dégâts de l’épée.
  for (const type of bestiaire) {
    const { scene, ennemi } = rencontre(type.image, 100, { vague: { numero: 998 } });
    const base = type.infini || type;
    assert.ok(ennemi.degats > base.degats, type.image);
    assert.ok(ennemi.pv > base.pvMax, type.image);
    assert.equal(blesserEnnemi(ennemi, 30, scene), false);
    assert.ok(ennemi.pv > 0, type.image);
  }
});

test("chaque tir ennemi touche le corps du joueur, mais pas le vide autour de lui", () => {
  // Essaie les quatre images de tir à leur taille en jeu, de face, sur les côtés et dans les coins.
  for (const [cle, largeur, hauteur] of [["orbe", 14, 14], ["fleche-archer", 20, 8], ["caillou", 21, 21], ["balleSniper", 12, 12]]) {
    const rayon = Math.min(largeur, hauteur) / 2;
    for (const [x, y, attendu] of [
      [0, 0, true], [14 + rayon, 0, true], [0, 34 + rayon, true], [0, -34 - rayon, true],
      [16 + rayon, 0, false], [-16 - rayon, 0, false], [0, 36 + rayon, false],
      [14 + rayon, 34 + rayon, false], [-14 - rayon, -34 - rayon, false],
    ]) {
      const joueur = { x: 0, y: 0, displayWidth: 64, displayHeight: 96, pv: 100, prochainDegat: 0 };
      const tir = Object.assign(objet(x, y, cle, 0), { displayWidth: largeur, displayHeight: hauteur, vx: 0, vy: 0, distanceParcourue: 0, degats: 10 });
      const scene = { joueur, projectiles: [tir] };
      assert.equal(mettreAJourProjectiles(scene, 16, 1000), attendu, cle + " en " + x + ", " + y);
      assert.equal(joueur.pv, attendu ? 90 : 100);
    }
  }
});

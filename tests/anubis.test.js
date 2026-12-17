const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

const code = lireScripts("boss/anubis-effets", "boss/anubis-titre", "boss/anubis-cinematique", "boss/anubis", "boss/anubis-sphinx", "boss/anubis-charge", "boss/anubis-jugement");
const jeu = runInNewContext(code + `
  // Le test suit les règles du combat sans dessin ni son.
  ({
    tirerTrou, vagueTouche, vagueApproche, rayonTouche, vitesseSphinx, vueSphinx, frapperAnubisEpuise,
    SPHINX_ATTAQUES, SPHINX_DUREE, SPHINX_PLEINE_VITESSE, ANUBIS_MANCHES, ANUBIS_SALVES, ANUBIS_AUBE, ANUBIS_AUBE_CINE, ANUBIS_CARTE, ANUBIS_ELANS, VAGUE_EPAISSEUR, VAGUE_TOLERANCE,
  })`);
const VITESSE_JOUEUR = 240;

test("en phase 3, un joueur qui marche a le temps de rejoindre chaque passage", () => {
  // Tire des milliers de passages et mesure la marche nécessaire entre deux vagues.
  for (const demi of [150, 320, 640]) {
    for (const manche of jeu.ANUBIS_MANCHES) {
      const limite = demi - manche.trou / 2 - 30;
      const ecart = Math.min(0.72 * VITESSE_JOUEUR * manche.intervalle / 1000, limite);
      let centre = 0;
      for (let i = 0; i < 3000; i++) {
        const suivant = jeu.tirerTrou(centre, ecart, limite);
        assert.ok(Math.abs(suivant) <= limite + 0.001, "le passage reste dans le couloir");
        assert.ok(Math.abs(suivant - centre) <= VITESSE_JOUEUR * manche.intervalle / 1000, "le passage est trop loin");
        centre = suivant;
      }
    }
  }
});

test("les manches se resserrent et Anubis est projeté de plus en plus loin", () => {
  // Compare chaque manche à la précédente.
  for (let i = 1; i < jeu.ANUBIS_MANCHES.length; i++) {
    assert.ok(jeu.ANUBIS_MANCHES[i].trou < jeu.ANUBIS_MANCHES[i - 1].trou);
    assert.ok(jeu.ANUBIS_MANCHES[i].intervalle < jeu.ANUBIS_MANCHES[i - 1].intervalle);
  }
  assert.ok(jeu.ANUBIS_ELANS[1] > jeu.ANUBIS_ELANS[0]);
});

test("une vague blesse dans le sable et jamais dans son passage", () => {
  // Le point est donné au milieu de la vague, à gauche, au centre puis au bord du trou.
  const vague = { horizontale: false, position: 500, age: 1000, portee: 2000, parcours: 400, debut: -600, fin: 600, trous: [{ centre: 0, taille: 200 }] };
  assert.equal(jeu.vagueTouche(vague, -300, 500), true);
  assert.equal(jeu.vagueTouche(vague, 0, 500), false);
  assert.equal(jeu.vagueTouche(vague, 100 + jeu.VAGUE_TOLERANCE - 1, 500), false);
  assert.equal(jeu.vagueTouche(vague, -300, 500 + jeu.VAGUE_EPAISSEUR + 1), false);
  assert.equal(jeu.vagueTouche({ ...vague, age: 100 }, -300, 500), false);
});

test("la musique d’Anubis démarre quand son nom se fige sur la carte de titre", () => {
  // Le son de pose du titre et le début de la musique tombent au même instant.
  for (const aube of [jeu.ANUBIS_AUBE, jeu.ANUBIS_AUBE_CINE]) {
    assert.equal(aube.musique, aube.carte + jeu.ANUBIS_CARTE.forme - 250);
    // Après la carte, la descente et la pose gardent le même rythme avec ou sans cinématique.
    for (const cle of ["descente", "pose", "fin"]) assert.equal(aube[cle] - aube.carte, jeu.ANUBIS_AUBE[cle] - jeu.ANUBIS_AUBE.carte, cle);
  }
});

test("en phase 1, un joueur qui marche a le temps de rejoindre le passage suivant d’une salve", () => {
  // Deux passages voisins sont tirés à moins de 190 pixels l’un de l’autre, et la furie garde le même écart.
  for (const salve of Object.values(jeu.ANUBIS_SALVES)) {
    for (const intervalle of salve.intervalle) assert.ok(190 / VITESSE_JOUEUR * 1000 < intervalle * 0.85, intervalle + " ms");
    assert.equal(salve.intervalle[1], salve.intervalle[0]);
    assert.ok(salve.vitesse[1] > salve.vitesse[0] && salve.vitesse[1] <= salve.vitesse[0] * 1.08);
  }
});

test("Anubis ne relance des vagues qu’une fois les précédentes passées derrière le joueur", () => {
  // La même vague est devant, puis derrière le joueur, dans les deux sens.
  const joueur = { x: 0, y: 500 };
  assert.equal(jeu.vagueApproche({ horizontale: false, sens: 1, position: 100 }, joueur), true);
  assert.equal(jeu.vagueApproche({ horizontale: false, sens: 1, position: 600 }, joueur), false);
  assert.equal(jeu.vagueApproche({ horizontale: true, sens: -1, position: 400 }, joueur), true);
  assert.equal(jeu.vagueApproche({ horizontale: true, sens: -1, position: -100 }, joueur), false);
});

test("un rayon ne blesse qu’une fois allumé", () => {
  // Teste le même point avant, pendant et après le tir.
  const rayon = { x: 0, y: 0, angle: 0, longueur: 1000, largeur: 34, annonce: 640, duree: 340 };
  assert.equal(jeu.rayonTouche({ ...rayon, age: 600 }, 300, 0), false);
  assert.equal(jeu.rayonTouche({ ...rayon, age: 700 }, 300, 0), true);
  assert.equal(jeu.rayonTouche({ ...rayon, age: 700 }, 300, 60), false);
  assert.equal(jeu.rayonTouche({ ...rayon, age: 1000 }, 300, 0), false);
});

test("le Sphinx accélère sans jamais dépasser le joueur et garde sa vitesse maximale quinze secondes", () => {
  // Parcourt toute la poursuite, avec et sans amélioration de vitesse.
  assert.ok(jeu.SPHINX_DUREE - jeu.SPHINX_PLEINE_VITESSE >= 15000);
  for (const vitesse of [VITESSE_JOUEUR, VITESSE_JOUEUR * 1.45]) {
    let precedente = 0;
    for (let temps = 0; temps <= jeu.SPHINX_DUREE; temps += 100) {
      const actuelle = jeu.vitesseSphinx(temps, vitesse);
      assert.ok(actuelle >= precedente - 0.001 && actuelle <= vitesse + 0.001, temps + " ms : " + actuelle);
      precedente = actuelle;
    }
    assert.equal(jeu.vitesseSphinx(jeu.SPHINX_PLEINE_VITESSE, vitesse), vitesse);
  }
  // Aucune attaque ne commence trop tard pour se terminer avant la chute.
  assert.ok(jeu.SPHINX_ATTAQUES.at(-1)[0] + 3100 < jeu.SPHINX_DUREE);
});

test("la caméra recule sur un petit écran pour montrer Anubis et garder de la place", () => {
  // Sous les piques, à 572 pixels du haut, il doit rester au moins 350 pixels au joueur.
  for (const [width, height] of [[1920, 950], [1280, 720], [1366, 620], [420, 860]]) {
    const vue = jeu.vueSphinx({ scale: { width, height } });
    assert.ok(vue.zoom <= 1 && vue.hauteur >= 1079, width + "×" + height);
  }
});

test("de loin, le bouclier renvoie le coup sans coûter d’ankh", () => {
  // Deux coups rapprochés ne produisent qu’un seul ricochet.
  let sons = 0;
  const boss = { bouclierOuvert: false, age: 1000, prochainRicochet: 0, x: 0, y: 0, ankhsRestants: 3, grains: [] };
  const scene = { joueur: { x: 0, y: 600 }, sonCombat: () => sons++ };
  jeu.frapperAnubisEpuise(scene, boss);
  jeu.frapperAnubisEpuise(scene, boss);
  assert.equal(boss.ankhsRestants, 3);
  assert.equal(sons, 1);
});

test("chaque image et chaque son d’Anubis existe", () => {
  // Compare les noms utilisés par la page et le chargement aux vrais fichiers.
  const page = readFileSync("index.html", "utf8");
  const sons = [...page.matchAll(/<audio id="(anubis-[^"]+)"[^>]*src="([^"]+)"/g)];
  assert.equal(sons.length, 25);
  for (const [, nom, chemin] of sons) assert.ok(existsSync(chemin), nom);
  const images = new Set([...code.matchAll(/"((?:anubis|sphinx)-[a-z-]+)"/g)].map((trouve) => trouve[1]));
  // Le masque est fabriqué pendant le jeu.
  images.delete("anubis-masque");
  assert.ok(images.size >= 12);
  for (const image of images) assert.ok(existsSync("assets/images/" + image + ".png"), image);
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

test("la fin d’image respecte la mort, le rembobinage et la disparition du dernier sort", () => {
  // Remplace les dessins par un journal pour vérifier leur ordre sans dépendre de la vitesse de Phaser.
  const appels = [];
  const contexte = { window: {}, document: { querySelector: Object } };
  const combat = ["animerEpee", "animerArmes", "dessinerTirs", "animerImpacts"];
  const suite = ["ramasserCristaux", "animerMarche", "choisirPosture", "dessinerCorps", "tenirLame", "animerEntailles"];
  for (const nom of ["animerDecors", ...combat, "dessinerActives", "animerDegats", ...suite]) {
    contexte[nom] = () => {
      // Note un appel, même si une erreur entraîne deux passages sur la même image.
      appels.push(nom);
    };
  }
  const terminer = runInNewContext(readFileSync("js/jeu.js", "utf8") + "\nterminerImage", contexte);
  for (const estMort of [true, false]) {
    for (const rembobinage of [true, false]) {
      for (const visible of [true, false]) {
        for (const actif of [true, false]) {
          appels.length = 0;
          const effetsActifs = {
            visible,
            setVisible(valeur) {
              // Imite la visibilité du calque de Phaser.
              this.visible = valeur;
            },
          };
          const scene = {
            estMort, rembobinage, effetsActifs, sorts: actif ? [{}] : [],
            etincelles: { clear: Object }, trace: { clear: Object },
            joueur: { enDash: false },
          };
          terminer.call(scene, 100, 16);
          const attendus = [];
          if (!estMort) attendus.push("animerDecors");
          if (!estMort && !rembobinage) attendus.push(...combat);
          if (actif || visible) attendus.push("dessinerActives");
          attendus.push("animerDegats");
          if (!estMort) attendus.push(...suite);
          assert.deepEqual(appels, attendus);
          assert.equal(effetsActifs.visible, actif);
        }
      }
    }
  }
});

test("une zone touche son bord et ne saute aucune cible éliminée", () => {
  // Trois ennemis meurent pendant la boucle. Celui placé juste après la limite doit rester intact.
  const source = readFileSync("js/ennemis.js", "utf8");
  const toucher = runInNewContext(source + "\nblesserDansRayon", {
    deposerCristal: Object,
  });
  const scene = {
    totalEliminations: 0, tweens: { add: Object },
    ennemis: [0, 4, 5, 6].map(x => ({ x, y: 0, pv: 10 })),
  };
  toucher(scene, { x: 0, y: 0 }, 5, 10);
  assert.equal(scene.totalEliminations, 3);
  assert.deepEqual(scene.ennemis, [{ x: 6, y: 0, pv: 10 }]);
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

test("la fin d’image respecte la mort, le rembobinage et la disparition du dernier sort", () => {
  // Remplace les dessins par un journal pour vérifier leur ordre sans dépendre de la vitesse de Phaser.
  const appels = [];
  const contexte = { window: {}, document: { querySelector: Object } };
  const combat = ["animerEpee", "animerArmes", "dessinerUnique", "dessinerTirs", "animerImpacts"];
  const suite = ["ramasserCristaux", "animerMarche", "choisirPosture", "dessinerCorps", "tenirLame", "animerEntailles"];
  for (const nom of ["animerDecors", ...combat, "dessinerActives", "animerDegats", ...suite]) {
    contexte[nom] = () => {
      // Note un appel, même si une erreur entraîne deux passages sur la même image.
      appels.push(nom);
    };
  }
  const terminer = runInNewContext(lireScripts("jeu") + "\nterminerImage", contexte);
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

test("la pause de choc est retirée une fois à la survie et au mouvement de l’épée", () => {
  // Répartit la pause sur des images de 1 à 50 ms, notamment quand la reprise tombe en pleine image.
  const contexte = {
    window: {}, document: { querySelector: Object },
    preparerCollisions: Array, repousserJoueur: Object, animerEnnemis: Object,
    verifierContactEnnemis: aucunDegat, mettreAJourProjectiles: aucunDegat,
    animerDecors: Object, animerArmes: Object, dessinerUnique: Object, dessinerTirs: Object, animerImpacts: Object,
    animerDegats: Object, ramasserCristaux: Object, animerMarche: Object, choisirPosture: Object,
    dessinerCorps: Object, tenirLame: Object, animerEntailles: Object,
    animerEpee(scene, delta) {
      // Mesure la durée réellement transmise à l’arme.
      scene.tempsCoup += delta;
    },
  };
  function aucunDegat() {
    // Aucune attaque adverse pendant la mesure.
    return false;
  }
  const jeu = runInNewContext(lireScripts("competences/competences", "ennemis/vagues", "jeu") + `
    lireDirection = Object;
    actualiserDash = Object;
    ({ update, terminerImage })`, contexte);
  for (const duree of [35, 40]) {
    for (let pas = 1; pas <= 50; pas++) {
      const scene = {
        tempsSurvie: 0, tempsCoup: 0, dureePauses: 17, arretImpact: duree, tempsFige: true,
        competences: {}, touches: { x: 0, y: 0 }, joueur: {}, prairie: {}, trace: { clear: Object }, etincelles: { clear: Object },
        effetsActifs: {}, sorts: [],
      };
      for (let temps = pas; temps <= 100; temps += pas) {
        jeu.update.call(scene, temps, pas);
        jeu.terminerImage.call(scene, temps, pas);
        assert.equal(scene.tempsSurvie, Math.max(0, temps - duree));
        assert.equal(scene.tempsCoup, scene.tempsSurvie);
        assert.equal(scene.dureePauses, 17 + Math.min(duree, temps));
        assert.equal(scene.arretImpact, Math.max(0, duree - temps));
      }
    }
  }
});

test("une zone touche son bord et ne saute aucune cible éliminée", () => {
  // Trois ennemis meurent pendant la boucle. Celui placé juste après la limite doit rester intact.
  const source = lireScripts("ennemis/combat");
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

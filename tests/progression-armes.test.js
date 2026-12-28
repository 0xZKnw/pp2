const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts(
  "competences/gacha", "competences/competences", "armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/batte",
  "armes/pistolet", "armes/mitraillette", "armes/rpg", "armes/catalogue", "armes/progression", "armes/tableaux"
);
const jeu = runInNewContext(source + "({famillesArmes, catalogueArmes, armesParId, fichierImageArme, verifierArbres, offrirArme, choixArmes, confirmerArme, detailsArme, regrouperCompetences, epeeMetal, tableauxArmes, couchesTableau})");

function partie() {
  // Remplace les objets graphiques par leurs définitions pour isoler les décisions.
  return {
    emplacements: { epee: jeu.armesParId.get("epee") }, lots: [],
    obtenirArme(arme) {
      // Remplace une seule case. Une arme de corps à corps chasse l’autre.
      if (arme.famille !== "pistolet") {
        delete this.emplacements.epee;
        delete this.emplacements.batte;
      }
      this.emplacements[arme.famille] = arme;
    }
  };
}

test("une arme de corps à corps chasse l’autre et ramène au début de son arbre", () => {
  // Passe par la vraie fonction du jeu, avec des images Phaser réduites au minimum.
  const projectile = runInNewContext(source + lireScripts("armes/projectile") + `
    ({ preparerArmes, tirerArmeDepart, armesParId, optionsArmes })`, {
    document: { querySelector: () => ({ style: { setProperty() {} } }) },
  });
  function image(x, y, id) {
    // Retient la texture et sa destruction.
    return { id, width: 51, setTexture(nom) { this.id = nom; return this; }, setOrigin() { return this; }, setScale() { return this; },
      setDepth() { return this; }, setVisible() { return this; }, destroy() { this.detruite = true; } };
  }
  assert.equal(projectile.tirerArmeDepart(() => 0).id, "epee");
  assert.equal(projectile.tirerArmeDepart(() => .499).id, "epee");
  assert.equal(projectile.tirerArmeDepart(() => .5).id, "batte");
  assert.equal(projectile.tirerArmeDepart(() => .999).id, "batte");
  for (const depart of ["epee", "batte"]) {
    const autre = depart === "epee" ? "batte" : "epee";
    const scene = {
      armeDepart: projectile.armesParId.get(depart), joueur: {}, epee: image(), fantomes: [], tirsAllies: [], coupLame: 0,
      textures: { get: () => ({ has: () => true }) },
      add: { image, container: () => ({ setScrollFactor() { return this; }, setDepth() { return this; } }) },
    };
    const ids = () => scene.armesPossedees.map(arme => arme.id).join(",");
    projectile.preparerArmes(scene);
    assert.equal(ids(), depart);
    scene.obtenirArme(projectile.armesParId.get("pistolet"));
    scene.obtenirArme(projectile.armesParId.get(projectile.armesParId.get(depart).suites[0]));
    const fantome = image();
    scene.fantomes.push(fantome);
    // Un tirage ne propose jamais l’autre arme de corps à corps. La console peut encore l’équiper.
    assert.ok(!projectile.optionsArmes(scene).some(arme => arme.id === autre));
    scene.obtenirArme(projectile.armesParId.get(autre));
    assert.equal(ids(), autre + ",pistolet");
    assert.equal(scene.lameEquipee.id, autre);
    assert.equal(scene.epee.id, autre);
    assert.equal(scene.armesActives.length, 1);
    assert.equal(fantome.detruite, true);
    for (const id of projectile.armesParId.get(autre).suites) {
      assert.ok(projectile.optionsArmes(scene).some(arme => arme.id === id));
    }
    assert.ok(!projectile.optionsArmes(scene).some(arme => arme.id === depart));
  }
});

test("le coffre de départ propose deux des trois armes de base", () => {
  // Chaque tirage retire une seule famille. La console reprend ensuite l’arme choisie.
  const projectile = runInNewContext(source + lireScripts("armes/projectile") + `
    ({ preparerArmes, offrirArmeDepart, choixArmes, confirmerArme, optionsArmes, pistoletSeul, armesParId, reinitialiserArmes })`, {
    document: { querySelector: () => ({ style: { setProperty() {} } }) },
  });
  function image() {
    // Image Phaser réduite à ce que les armes utilisent.
    return { width: 30, setTexture() { return this; }, setOrigin() { return this; }, setScale() { return this; },
      setDepth() { return this; }, setVisible() { return this; }, destroy() {} };
  }
  const paires = [];
  for (const hasard of [0, .4, .8]) {
    const scene = { lots: [] };
    projectile.offrirArmeDepart(scene, () => hasard);
    paires.push(scene.lots[0].choix.map(arme => arme.id).join(","));
    assert.equal(scene.revelerLot, true);
  }
  assert.deepEqual(paires, ["batte,pistolet", "epee,pistolet", "epee,batte"]);

  const scene = {
    armeDepart: null, joueur: {}, epee: image(), fantomes: [], tirsAllies: [], coupLame: 0,
    textures: { get: () => ({ has: () => true }) },
    add: { image, container: () => ({ setScrollFactor() { return this; }, setDepth() { return this; } }) },
  };
  projectile.preparerArmes(scene);
  assert.equal(scene.armesPossedees.length, 0);
  assert.equal(scene.lots[0].type, "depart");
  const pistolet = projectile.armesParId.get("pistolet");
  scene.lots[0].choix = [projectile.armesParId.get("epee"), pistolet];
  assert.ok(projectile.confirmerArme(scene, pistolet));
  assert.equal(scene.armeDepart, pistolet);
  assert.equal(scene.lots.length, 0);
  assert.ok(projectile.pistoletSeul(scene));
  // Sans arme de corps à corps, l’épée et la batte restent proposées même quand le pistolet est au bout.
  assert.equal(projectile.optionsArmes(scene).map(arme => arme.id).sort().join(), "batte,epee,explosif,magnum,mp5");
  scene.obtenirArme(projectile.armesParId.get("antimateriel"));
  assert.equal(projectile.optionsArmes(scene).map(arme => arme.id).sort().join(), "batte,epee");
  // Dès qu’il tient une lame, il frappe de nouveau au corps à corps.
  scene.obtenirArme(projectile.armesParId.get("batte"));
  assert.ok(!projectile.pistoletSeul(scene));
  projectile.reinitialiserArmes(scene);
  assert.equal(scene.armesPossedees.map(arme => arme.id).join(), "pistolet");
});

test("Stanley perd sa carapace face au pistolet seulement si le joueur n’a ni épée ni batte", () => {
  // Les balles ricochent dès que le joueur porte aussi une arme de corps à corps.
  const sources = lireScripts("boss/stanley", "armes/pistolet", "ennemis/combat");
  const jeu = runInNewContext(sources + "\n({ stanleyVulnerable, pistoletSeul })");
  const boss = { etat: "carapace", pv: 900, pvMax: 2000 };
  const pistolet = jeu.pistoletSeul({ lameEquipee: null, emplacements: { pistolet: {} } });
  const avecEpee = jeu.pistoletSeul({ lameEquipee: { id: "epee" }, emplacements: { pistolet: {}, epee: {} } });
  assert.equal(jeu.stanleyVulnerable(boss, false || pistolet), true);
  assert.equal(jeu.stanleyVulnerable(boss, false || avecEpee), false);
});

test("une arme de remplacement sort rarement et jamais seule", () => {
  // Essaie chaque arme de corps à corps, avec et sans pistolet, sur tout l’éventail du hasard.
  for (const arme of jeu.catalogueArmes) {
    if (arme.famille === "pistolet") continue;
    const autre = arme.famille === "epee" ? "batte" : "epee";
    for (const pistolet of [undefined, "pistolet", "antimateriel"]) {
      let remplacements = 0;
      for (let i = 0; i < 20; i++) {
        const scene = partie();
        scene.emplacements = { [arme.famille]: arme };
        if (pistolet) scene.emplacements.pistolet = jeu.armesParId.get(pistolet);
        // Sans amélioration ni nouvelle arme, aucun choix ne force à perdre une arme finale.
        if (!jeu.offrirArme(scene)) continue;
        const choix = jeu.choixArmes(scene, () => i / 20);
        assert.notEqual(choix[0].famille, autre);
        if (choix[1]?.id === autre) remplacements++;
      }
      assert.ok(remplacements <= 2, arme.id + " : " + remplacements);
    }
  }
});

test("la seconde proposition est surtout une amélioration, parfois une nouvelle arme, rarement un remplacement", () => {
  // Avec l’épée seule, la nouvelle arme est le pistolet et le remplacement est la batte.
  const bilan = { ameliorations: 0, pistolet: 0, batte: 0 };
  let tour = 0;
  for (let i = 0; i < 1000; i++) {
    const scene = partie();
    jeu.offrirArme(scene);
    const choix = jeu.choixArmes(scene, () => {
      // Parcourt régulièrement toutes les valeurs, sans dépendre du vrai hasard.
      tour = (tour + .61803398875) % 1;
      return tour;
    }).map(arme => arme.id);
    assert.equal(choix.length, 2);
    assert.notEqual(choix[0], choix[1]);
    assert.ok(["aiguisee", "fine", "longue"].includes(choix[0]));
    if (choix[1] in bilan) bilan[choix[1]]++;
    else bilan.ameliorations++;
  }
  assert.ok(bilan.ameliorations > 600 && bilan.ameliorations < 700, JSON.stringify(bilan));
  assert.ok(bilan.pistolet > 200 && bilan.pistolet < 300, JSON.stringify(bilan));
  assert.ok(bilan.batte > 60 && bilan.batte < 140, JSON.stringify(bilan));
});

test("un lot garde ses propositions même si le hasard change ensuite", () => {
  const scene = partie();
  jeu.offrirArme(scene);
  const choix = jeu.choixArmes(scene, () => .1).map(arme => arme.id).join(",");
  assert.equal(choix, "aiguisee,fine");
  assert.equal(jeu.choixArmes(scene, () => .99).map(arme => arme.id).join(","), choix);
});

test("les branches du pistolet ne cachent pas la suite de l’arme de corps à corps", () => {
  // La Lame élémentaire a une seule suite, le pistolet de base en a trois.
  let vues = 0;
  let graine = 1;
  for (let i = 0; i < 1000; i++) {
    const scene = partie();
    scene.emplacements = { epee: jeu.armesParId.get("elementaire"), pistolet: jeu.armesParId.get("pistolet") };
    jeu.offrirArme(scene);
    const choix = jeu.choixArmes(scene, () => {
      // Ce hasard rejoue toujours la même suite, sans lien entre deux valeurs voisines.
      graine = graine * 48271 % 2147483647;
      return graine / 2147483647;
    });
    if (choix.some(arme => arme.id === "chaos")) vues++;
  }
  assert.ok(vues > 650, "Lame du chaos proposée " + vues + " fois sur 1000");
});

test("chaque choix consomme un seul lot et les tirages s’arrêtent quand tout est terminé", () => {
  // Deux tirages successifs : la branche choisie remplace l’arme et interdit l’autre.
  const scene = partie();
  jeu.offrirArme(scene);
  jeu.choixArmes(scene, () => .5);
  assert.ok(jeu.confirmerArme(scene, jeu.armesParId.get("fine")));
  assert.equal(scene.emplacements.epee.id, "fine");
  assert.equal(scene.lots.length, 0);
  assert.equal(jeu.confirmerArme(scene, jeu.armesParId.get("fine")), false);
  jeu.offrirArme(scene);
  const choix = jeu.choixArmes(scene).map(arme => arme.id);
  assert.equal(choix.includes("katana"), false);
  assert.equal(choix.length, 2);
  assert.equal(jeu.confirmerArme(scene, jeu.armesParId.get("katana")), false);
  assert.equal(scene.lots.length, 1);
  // Quand les trois familles sont au bout de leur arbre, plus aucun tirage n’est proposé.
  scene.emplacements = {
    epee: jeu.armesParId.get("laser"), batte: jeu.armesParId.get("mjolnir"),
    pistolet: jeu.armesParId.get("magma"),
  };
  scene.lots = [];
  jeu.offrirArme(scene);
  assert.equal(scene.lots.length, 0);
});

test("une catégorie forcée bascule si elle est épuisée", () => {
  // Toutes les familles sont présentes : /nouvelle doit proposer des évolutions.
  const scene = partie();
  scene.emplacements.batte = jeu.armesParId.get("batte");
  scene.emplacements.pistolet = jeu.armesParId.get("pistolet");
  scene.lots.push({ type: "nouvelle", choix: null });
  const choix = jeu.choixArmes(scene, () => 0).map(arme => arme.id);
  assert.equal(scene.lots[0].type, "evolution");
  assert.equal(choix.join(","), "aiguisee,fine");
});

test("les arbres refusent les cycles, doublons, liens cassés et nœuds isolés", () => {
  // Injecte chaque erreur dans une copie du catalogue.
  for (const suites of [["epee"], ["absente"], ["givre", "givre"], ["batte"], []]) {
    const index = new Map(jeu.armesParId);
    index.set("epee", { famille: "epee", suites });
    assert.throws(() => jeu.verifierArbres(["epee", "batte", "pistolet"], index));
  }
  assert.throws(() => runInNewContext(source.replace('id: "double"', 'id: "katana"')), /en double/);
});

test("chaque famille possède au moins deux branches jouables et des images existantes", () => {
  // Contrôle la structure minimale des arbres et la présence de chaque PNG local.
  for (const famille of jeu.famillesArmes) {
    const branches = jeu.catalogueArmes.filter(arme => arme.famille === famille && arme.suites.length === 0);
    assert.ok(branches.length >= 2, famille + " doit avoir au moins deux branches finales");
  }
  for (const arme of jeu.catalogueArmes) {
    assert.ok(existsSync(jeu.fichierImageArme(arme)), "Image absente pour " + arme.id);
    const texte = jeu.detailsArme({ competences: {} }, arme);
    assert.ok(texte.includes("dégâts"), "Description invalide pour " + arme.id);
  }
});

test("chaque fiche possède un aperçu et chaque arme à distance son propre projectile", () => {
  // Les vidéos et les sprites doivent rester accessibles sans serveur.
  const projectiles = new Set();
  for (const arme of jeu.catalogueArmes) {
    assert.ok(existsSync("assets/apercus/" + arme.id + ".webm"), arme.id);
    if (!arme.balle) continue;
    assert.ok(!projectiles.has(arme.balle), arme.id);
    assert.ok(existsSync("assets/images/" + arme.balle + ".png"), arme.balle);
    projectiles.add(arme.balle);
  }
});

test("chaque arme a son propre décor de récompense, fait de couches existantes", () => {
  // Une arme ajoutée au catalogue sans tableau bloquerait l’ouverture du coffre.
  const decors = new Set();
  for (const arme of jeu.catalogueArmes) {
    const tableau = jeu.tableauxArmes[arme.id];
    assert.ok(tableau, "Décor absent pour " + arme.id);
    for (const [nom] of tableau.couches) assert.ok(jeu.couchesTableau[nom], "Couche inconnue : " + nom);
    decors.add(JSON.stringify(tableau));
  }
  assert.equal(decors.size, jeu.catalogueArmes.length);
  assert.equal(Object.keys(jeu.tableauxArmes).length, jeu.catalogueArmes.length);
});

test("le tirage de compétences exclut les armes et conserve les compatibilités après évolution", () => {
  // Vérifie que Katana double et Épée laser double gardent les compétences d’épée.
  for (const id of ["aiguisee", "katana", "double", "laser", "givre", "batte", "marteau", "poings"]) {
    const arme = jeu.armesParId.get(id);
    const groupes = jeu.regrouperCompetences(arme.compatibilites, {});
    const cartes = groupes.flat();
    assert.equal(cartes.some(carte => carte.id), false);
    assert.equal(cartes.filter(c => c.arme === arme.famille).length, 6);
    assert.ok(cartes.every(c => !c.arme || c.arme === arme.famille));
  }
  for (const id of ["minigun", "rpg", "antimateriel"]) {
    const cartes = jeu.regrouperCompetences(jeu.armesParId.get(id).compatibilites, {}).flat();
    assert.ok(cartes.some(carte => carte.nom === "Traque"));
  }
});

test("les outils de l’Arsenal calculent correctement les lignées et écarts", () => {
  // Isole les fonctions d’analyse sans dépendre du DOM du navigateur.
  const arsenal = runInNewContext(
    source + lireScripts("interface/arsenal") + "\n({ detailsStatsArsenal, collecterCheminArsenal, parentsArsenal })",
    { document: { getElementById: () => null }, window: {}, ouvrirArsenal: {}, retourArsenal: {} }
  );
  const katana = jeu.armesParId.get("katana");
  const chemin = arsenal.collecterCheminArsenal(katana);
  assert.deepEqual([...chemin].sort(), ["aiguisee", "double", "epee", "katana", "laser"]);
  assert.equal(chemin.has("givre"), false);
  // La Lame élémentaire remonte par ses deux parents jusqu’à l’épée.
  const elementaire = arsenal.collecterCheminArsenal(jeu.armesParId.get("elementaire"));
  assert.deepEqual([...elementaire].sort(), ["chaos", "elementaire", "epee", "feu", "fine", "givre"]);
  assert.equal(arsenal.parentsArsenal.get("elementaire").map(arme => arme.id).join(), "givre,feu");
  const statsLaser = arsenal.detailsStatsArsenal(jeu.armesParId.get("laser"));
  assert.ok(statsLaser.includes("Double lame"));
  // Même la dernière lame élémentaire reste plus courte que la première épée longue.
  const longues = ["longue", "claymore", "espadon", "langue"];
  for (const arme of jeu.catalogueArmes.filter(a => a.famille === "epee")) {
    assert.equal(arsenal.detailsStatsArsenal(arme).includes("Longue portée"), longues.includes(arme.id), arme.nom);
  }
  // L’Arsenal ne donne aucun chiffre : ni dégâts, ni cadence, ni portée.
  for (const arme of jeu.catalogueArmes) {
    assert.ok(!arsenal.detailsStatsArsenal(arme).some(texte => /\d/.test(texte)), arme.id);
  }
});

test("chaque famille offre trois chemins dont les dégâts par seconde augmentent", () => {
  for (const id of jeu.famillesArmes) {
    assert.equal(jeu.armesParId.get(id).suites.length, 3);
  }
  for (const arme of jeu.catalogueArmes) {
    for (const id of arme.suites) {
      const suite = jeu.armesParId.get(id);
      assert.ok(suite.degats / suite.delai > arme.degats / arme.delai, id);
    }
  }
});

test("les tirs de précision perdent de la puissance dans l’ordre des cibles traversées", () => {
  // La grille livre les ennemis dans le désordre, y compris à très courte distance.
  const impacts = [];
  const toucher = runInNewContext(lireScripts("armes/epee") + "\ntoucherEnLigne", {
    blesserEnnemi(ennemi, degats) {
      // Relève la position et les dégâts réellement transmis au combat.
      impacts.push([ennemi.x, degats]);
      return true;
    },
  });
  for (const [id, degats] of [["carabine", [68, 37]], ["precision", [116, 64, 35]], ["antimateriel", [190, 105, 58, 32]]]) {
    const arme = jeu.armesParId.get(id);
    const tir = { arme, degats: arme.degats, traverses: new Set() };
    const touches = [4, 2, 1, 5, 3].map(x => ({ ennemi: { x }, entree: x / 5 }));
    impacts.length = 0;
    assert.equal(toucher({}, tir, touches), true);
    assert.deepEqual(impacts, degats.map((valeur, i) => [i + 1, valeur]));
    assert.equal(tir.traverses.size, degats.length);
  }
});

test("chaque parcours offre quatre évolutions après l’arme de départ", () => {
  // Vérifie chaque chemin, même lorsque deux branches se rejoignent.
  function parcourir(id, chemin) {
    // Compte les changements d’arme indépendamment de leur rareté.
    const arme = jeu.armesParId.get(id);
    if (!arme.suites.length) assert.equal(chemin.length, 4, [...chemin, id].join(" → "));
    for (const suite of arme.suites) parcourir(suite, [...chemin, id]);
  }
  for (const famille of jeu.famillesArmes) parcourir(famille, []);
});

test("les dégâts et les deux effets visuels utilisent le rayon de chaque explosif", () => {
  const rayons = [];
  const explosion = runInNewContext(source + "\nexplosionRpg", {
    blesserDansRayon: (_, cible, rayon) => rayons.push(rayon),
    exploserMissile: (_, cible, rayon) => rayons.push(rayon),
    noterImpact: (_, cible, angle, id, rayon) => rayons.push(rayon),
  });
  for (const id of ["explosif", "grenade", "rpg", "magma"]) {
    const arme = jeu.armesParId.get(id);
    explosion({}, {}, 1, arme.degats, arme.zone);
  }
  assert.deepEqual(rayons, [36, 36, 36, 58, 58, 58, 74, 74, 74, 90, 90, 90]);
});

test("après la Lame fine, le tirage permet de choisir le givre ou le feu, qui mènent tous deux à la Lame élémentaire", () => {
  for (const id of ["feu", "givre"]) {
    const scene = partie();
    scene.emplacements.epee = jeu.armesParId.get("fine");
    jeu.offrirArme(scene);
    assert.equal(jeu.choixArmes(scene, () => .999).map(a => a.id).join(","), "givre,feu");
    assert.ok(jeu.confirmerArme(scene, jeu.armesParId.get(id)));
    assert.equal(scene.emplacements.epee.id, id);
    assert.deepEqual([...scene.emplacements.epee.suites], ["elementaire"]);
  }
});

test("chaque arme mythique demande au moins trois améliorations depuis l’arme de base", () => {
  // Compte les évolutions du plus court chemin entre la racine de la famille et chaque arme.
  for (const famille of jeu.famillesArmes) {
    const etapes = new Map([[famille, 0]]);
    const file = [famille];
    while (file.length) {
      const arme = jeu.armesParId.get(file.shift());
      for (const id of arme.suites) {
        if (etapes.has(id)) continue;
        etapes.set(id, etapes.get(arme.id) + 1);
        file.push(id);
      }
    }
    for (const [id, nombre] of etapes) {
      // Le pistolet sera revu plus tard.
      if (jeu.armesParId.get(id).rang === 5 && famille !== "pistolet") assert.ok(nombre >= 4, id + " : " + nombre);
    }
  }
});

test("une nouvelle frappe renouvelle le feu sans cumul ni retard", () => {
  const { enflammer, avancerIncendies } = runInNewContext(source + "({enflammer, avancerIncendies})", {
    blesserEnnemi(cible, degats) { cible.pv -= degats; return false; }
  });
  const cible = { pv: 100 };
  const scene = { ennemis: [cible], impacts: [], sonCombat: () => assert.fail("La brûlure doit rester silencieuse") };
  enflammer(cible, 18);
  avancerIncendies(scene, 450);
  assert.equal(cible.pv, 100);
  enflammer(cible, 18);
  avancerIncendies(scene, 50);
  assert.equal(cible.pv, 82);
  avancerIncendies(scene, 2000);
  assert.equal(cible.pv, 28);
  assert.equal(cible.incendie, null);
  assert.equal(scene.impacts.length, 0);
});

test("la console ne propose que les récompenses disponibles pour chaque équipement", () => {
  // Essaie chaque arme de chaque famille, y compris une case vide.
  const terminal = lireScripts("interface/terminal");
  const donner = runInNewContext(source + terminal + "\ndonnerObjet");
  const familles = jeu.famillesArmes.map(famille => [
    null, ...jeu.catalogueArmes.filter(arme => arme.famille === famille),
  ]);
  for (const epee of familles[0]) {
    for (const batte of familles[1]) {
      // Le joueur tient toujours une seule des deux armes de corps à corps.
      if (Boolean(epee) === Boolean(batte)) continue;
      for (const pistolet of familles[2]) {
        const armes = [epee, batte, pistolet];
        const nouvelle = !pistolet;
        const evolution = armes.some(arme => arme && arme.suites.length > 0);
        for (const [commande, type, possible] of [
          ["/roll", "toutes", nouvelle || evolution],
          ["/nouvelle", "nouvelle", nouvelle],
          ["/evolution", "evolution", evolution],
        ]) {
          const scene = { emplacements: { epee, batte, pistolet }, lots: [], revelerLot: false };
          const message = donner(scene, commande);
          assert.equal(scene.revelerLot, possible);
          assert.equal(scene.lots.length, possible ? 1 : 0);
          if (possible) {
            assert.equal(scene.lots[0].type, type);
            assert.equal(scene.lots[0].choix, null);
            assert.match(message, /^1 récompense/);
          } else {
            assert.equal(message, "Aucune option disponible.");
          }
        }
      }
    }
  }
});

test("Puissance augmente proportionnellement toutes les armes et chaque évolution gagne en dégâts par seconde", () => {
  // Compare toutes les branches avec et sans bonus cumulés.
  const degats = runInNewContext(source + "\ndegatsArme");
  for (const arme of jeu.catalogueArmes) {
    assert.equal(degats({ competences: { Puissance: 10 } }, arme), Math.round(arme.degats * 1.5), arme.nom);
    const scene = { competences: { Puissance: 6, Tranchant: 5, Agilité: 4 } };
    for (const id of arme.suites) {
      const suite = jeu.armesParId.get(id);
      assert.ok(degats(scene, suite) / suite.delai > degats(scene, arme) / arme.delai, id);
    }
  }
});

test("Traque accélère la balle du Minigun sans dupliquer les tirs", () => {
  // Reproduit une dixième salve avec les compétences qui ajoutent des projectiles.
  const projectile = lireScripts("armes/projectile");
  const scene = {
    joueur: { x: 0, y: 0 }, tirsAllies: [], salvesSaturation: 9,
    competences: { Traque: 3 },
    add: {
      image() {
        // Remplace uniquement le dessin Phaser par une balle sans texture.
        return { setRotation() { return this; } };
      },
    },
  };
  const minigun = runInNewContext(source + projectile + "\n({ tirerSalve, mitraillette })");
  minigun.tirerSalve(scene, minigun.mitraillette, 0);
  assert.equal(scene.tirsAllies.length, 1);
  assert.equal(scene.tirsAllies[0].vitesseTraque, 1.75);
  assert.equal(scene.tirsAllies[0].degats, 14);
});

test("la force de l’équipement suit les armes, les cartes et la réduction des tirs", () => {
  // Les PV des boss en dépendent : chaque arme ou carte utile doit la faire monter.
  const force = runInNewContext(source + "forceEquipement", { partTirBoss: 0.65 });
  const armes = (...noms) => noms.map(nom => jeu.armesParId.get(nom));
  assert.equal(force({ armesPossedees: [] }), 0);
  assert.equal(force({ armesPossedees: armes("epee") }), 60);
  assert.ok(Math.abs(force({ armesPossedees: armes("pistolet") }) - 52) < 0.01);
  assert.ok(Math.abs(force({ armesPossedees: armes("epee", "pistolet") }) - 112) < 0.01);
  for (const nom of ["Puissance", "Agilité", "Précision", "Détermination"]) {
    assert.ok(force({ armesPossedees: armes("chaos"), competences: { [nom]: 1 } }) > force({ armesPossedees: armes("chaos") }), nom);
  }
  assert.ok(force({ armesPossedees: armes("langue") }) > force({ armesPossedees: armes("espadon") }));
});

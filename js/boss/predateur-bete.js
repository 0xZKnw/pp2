// Le Prédateur : un seul grand sprite de profil, animé dessin par dessin comme le joueur.
// Il attaque depuis un côté du nid. Ses attaques gardent les zones, les temps et les dégâts de predateur-colosse.js.
// Les distances sont en pixels du jeu, depuis le milieu de ses pieds, quand il regarde vers la droite.
const BETE = {
  echelle: 2, case: [1120, 558], pieds: [468, 486],
  gueule: { x: 734, y: -84 }, plantee: { x: 750, y: -30 }, griffe: 440, pied: 266, museau: 800, haut: 930, foret: 1392, // Où tombent ses crocs, ses griffes et son pied, puis la hauteur de sa tête dressée et la demi-largeur de la forêt.
  foulee: { marche: 27, course: 76.25, laboure: 76.25 }, // Chemin parcouru pendant un dessin : ses pieds ne glissent pas.
  dehors: 2350, recul: 1080, // Distance du centre du nid où il est caché, puis distance à laquelle il rugit devant le joueur.
};
const BETE_ENTREE = { pas: [120, 780, 1440], marche: 1500, chemin: 1420, vitesse: 500 }; // Ses trois pas dans le noir, puis sa marche hors de la forêt : départ en millisecondes, distance en pixels et vitesse en pixels par seconde.
const BETE_AFFUT = { sortie: 850, feuilles: 1050, retour: 1450, arrive: 2350, fin: 2600, loin: 1010 }; // Il sort, les feuilles bougent de l’autre côté, il revient, puis il attend un instant. En millisecondes, puis en pixels.
const BETE_AVANCE = 0.55; // Il mord là où le joueur sera dans ce temps, en secondes, s’il continue tout droit.
const BETE_DELAI = 100; // Temps ajouté à cette morsure, en millisecondes.
const BETE_BOND = { envol: 560, suit: 500, fige: 950, chute: 130, rx: 270, ry: 140, haut: 1900 }; // Durées en millisecondes, zone écrasée et hauteur du bond en pixels.
// Avant sa furie, il chasse : il guette, feinte et coupe la route du joueur. Ensuite, il frappe sans s’arrêter.
const BETE_CYCLES = { froid: ["affut", "canopee", "queue", "charge", "etau"], furie: ["eventre", "bonds", "bourrasque", "crache", "lacere", "pietine", "ruee", "carnage", "tempete"] };
const BETE_SURSAUT = 900; // À mi-vie, il s’arrache à son attaque pendant cette durée, puis il hurle.
const BETE_TRANCHEE = { suit: 350, fige: 800, demi: 105, pente: 0.34, retard: 620, eclat: 72, machoire: 118 }; // Sa gueule ouvre le nid en biais. La tranchée explose après ce retard, sur une bande plus étroite. machoire : distance entre son museau et sa mâchoire plantée.
const BETE_BOURRASQUE = { debut: 700, vagues: 3, ecart: 1450, annonce: 1000, vol: 460, couloirs: 7, large: 132, demi: 60 }; // Des troncs traversent le nid dans des couloirs annoncés au sol.
const BETE_CRACHE = { arrache: 760, salves: [1150, 1950, 2750], autour: 5, rayon: 250, fin: 3400 }; // Il mord la terre et recrache des pierres autour du joueur. Entre deux pierres, il y a toujours la place de passer.
const BETE_QUEUE = { demi: 190, retrait: 200, coup: 140 }; // Demi-hauteur de la bande balayée, place de ses pieds, durée où elle blesse.

function installerBete(scene, boss) {
  // Installe le grand sprite, caché à gauche du nid.
  const image = scene.add.image(boss.arene.x, boss.arene.y, "").setScale(BETE.echelle).setDepth(-0.52).setVisible(false);
  boss.colosse = {
    tete: { x: boss.arene.x, y: boss.arene.y },
    bete: { image, x: boss.arene.x - BETE.dehors, y: boss.arene.y + 150, sens: 1, chemin: 0, geste: "fixe", rang: 0, cache: 1, haut: 0, elan: { x: 0, y: 0 } },
    fond: scene.add.graphics().setDepth(-0.56), foudres: [], chutes: [], suite: [], rang: 0, rochers: [], blessure: 0,
  };
  planterPalmiers(scene, boss.arene);
  boss.centre.x = scene.joueur.x;
  boss.centre.y = scene.joueur.y;
}

function montrerBete(bete, geste, rang) {
  // Choisit un dessin d’un geste. Un geste qui se répète recommence après son dernier dessin.
  const nombre = BETE_GESTES[geste].images.length;
  bete.geste = geste;
  bete.rang = ((rang % nombre) + nombre) % nombre;
}

function dessinsBete(geste, parties) {
  // Donne les rangs des dessins des parties demandées, dans l’ordre. Sans partie, donne tout le geste.
  const { images, parties: places } = BETE_GESTES[geste];
  if (!parties.length) return images.map((image, rang) => rang);
  const rangs = [];
  for (const partie of parties) {
    const [debut, fin] = places[partie];
    for (let rang = debut; rang < fin; rang++) rangs.push(rang);
  }
  return rangs;
}

function dureeBete(geste, ...parties) {
  // Additionne la durée des dessins demandés, en millisecondes.
  let total = 0;
  for (const rang of dessinsBete(geste, parties)) total += BETE_GESTES[geste].durees[rang];
  return total;
}

function jouerBete(bete, geste, temps, ...parties) {
  // Joue des parties d’un geste à la suite, puis garde le dernier dessin. Renvoie vrai quand ils sont tous passés.
  const { durees } = BETE_GESTES[geste];
  const rangs = dessinsBete(geste, parties);
  let i = 0;
  while (i < rangs.length - 1 && temps >= durees[rangs[i]]) {
    temps -= durees[rangs[i]];
    i++;
  }
  montrerBete(bete, geste, rangs[i]);
  return i === rangs.length - 1 && temps >= durees[rangs[i]];
}

function repeterBete(bete, geste, temps, ...parties) {
  // Répète une partie d’un geste en boucle.
  jouerBete(bete, geste, temps % dureeBete(geste, ...parties), ...parties);
}

function armerBete(bete, geste, temps) {
  // Il prend son élan, puis tient la pose en frémissant jusqu’au coup.
  const elan = dureeBete(geste, "arme");
  if (temps < elan) jouerBete(bete, geste, temps, "arme");
  else repeterBete(bete, geste, temps - elan, "attend");
}

function avancerPattes(scene, bete, geste, distance) {
  // Change de dessin selon le chemin parcouru. Chaque pied qui se pose s’entend et soulève de la terre.
  const rode = geste === "marche" && !scene.boss.finale;
  const avant = Math.floor(bete.chemin / BETE.foulee[geste]);
  bete.chemin += distance;
  const rang = Math.floor(bete.chemin / BETE.foulee[geste]);
  montrerBete(bete, rode ? "rode" : geste, rang);
  if (rang === avant || rang % 8 !== 0) return;
  // Quand il rôde, on entend à peine ses pas.
  if (rode) return void scene.sonCombat?.("predateurPas", 0.4);
  scene.sonCombat?.("predateurPas", geste !== "marche" ? 0.5 : 0.62);
  scene.cameras.main.shake(90, geste !== "marche" ? 0.006 : 0.003);
  semerGrains(scene.boss, bete.x + bete.sens * 120, bete.y, 7, { couleurs: PREDATEUR_TERRES, force: 200, gravite: 420, etendue: 70, duree: 480, taille: 10 });
}

function patienterBete(boss) {
  // Il attend. Froid, il fixe le joueur sans bouger. Furieux, il se tapit, claque des mâchoires et montre ses griffes.
  const { bete } = boss.colosse;
  if (!boss.finale) return repeterBete(bete, "fixe", boss.age);
  if (boss.age - (bete.attendu ?? -999) > 200) bete.debutAttente = boss.age;
  bete.attendu = boss.age;
  const t = boss.age - bete.debutAttente;
  const duree = dureeBete("guet");
  if (t < duree) jouerBete(bete, "guet", t);
  else repeterBete(bete, "attente", t - duree);
}

function deplacerBete(scene, boss, x, y, reste, delta) {
  // Marche ou court vers un point pour y être dans « reste » millisecondes. Renvoie vrai quand il y est.
  const { bete } = boss.colosse;
  const dx = x - bete.x;
  const dy = y - bete.y;
  const distance = Math.hypot(dx, dy);
  // Un écart minuscule ne le fait pas piétiner.
  if (distance < (bete.marche ? 4 : 46)) {
    bete.marche = false;
    return true;
  }
  bete.marche = true;
  const vitesse = Math.max(320, Math.min(2700, distance / Math.max(0.12, reste / 1000)));
  const pas = Math.min(distance, vitesse * delta / 1000);
  bete.x += dx / distance * pas;
  bete.y += dy / distance * pas;
  avancerPattes(scene, bete, vitesse > 760 ? "course" : "marche", dx * bete.sens < 0 ? -pas : pas);
  return false;
}

function bondirBete(bete, geste, x, y, p) {
  // Couvre d’un bond les derniers pixels avant le coup. p va de 0 à 1.
  geste.depart ??= { x: bete.x, y: bete.y };
  bete.x = geste.depart.x + (x - geste.depart.x) * p * p;
  bete.y = geste.depart.y + (y - geste.depart.y) * p * p;
}

function guetterBete(scene, boss, reste, delta) {
  // Reste sur le bord du nid, la tête vers le joueur, et respire.
  const { bete } = boss.colosse;
  const { arene } = boss;
  const y = Math.max(arene.y - 120, Math.min(arene.y + 300, scene.joueur.y - 10));
  const x = Math.min((scene.joueur.x - arene.x) * bete.sens - 960, -760);
  if (deplacerBete(scene, boss, arene.x + bete.sens * x, y, reste, delta)) patienterBete(boss);
}

function sortirBete(scene, boss) {
  // Hors de l’image, choisit de quel côté il reviendra : toujours en face du joueur.
  const { bete } = boss.colosse;
  bete.sens = scene.joueur.x > boss.arene.x ? 1 : -1;
  bete.x = boss.arene.x - bete.sens * BETE.dehors;
  bete.y = boss.arene.y + 60;
}

function bloquerBete(scene, bete, delta) {
  // Ses pattes sont solides : le joueur glisse autour. Le haut du corps passe derrière lui.
  repousserDeColosse(scene, bete.x + bete.sens * 20, bete.y - 26, 300, 64, 1.2 * delta);
}

function avancerBete(scene, boss, delta, temps) {
  // Joue le geste en tête de liste. Quand la suite est finie, prépare la suivante.
  const { colosse } = boss;
  if (furieColosse(boss) && !boss.finale && !colosse.bete.haut) couperAttaque(scene, boss);
  cadrerBete(scene, boss, delta);
  boss.voileCouleur = boss.voileOpacite > 0.35 ? boss.voileCouleur : PREDATEUR_NUIT;
  boss.voileOpacite += ((boss.cinematique ? 0.22 : boss.finale ? 0.2 + 0.14 * (boss.arene.orage || 0) : 0.16) - boss.voileOpacite) * (1 - Math.exp(-delta / 420));
  if (!colosse.suite.length) {
    // Il est toujours visible et au sol au début d’une suite.
    Object.assign(colosse.bete, { cache: 0, haut: 0 });
    preparerSuiteBete(boss);
  }
  suivreElan(scene, colosse.bete, delta);
  const geste = colosse.suite[0];
  if (geste.temps === undefined) {
    geste.temps = 0;
    lancerFoudre(boss, geste.foudre || 0);
  }
  geste.temps += delta;
  if (BETE_ACTIONS[geste.type](scene, boss, geste, delta, temps)) colosse.suite.shift();
  if (boss.etat !== "colosse") return;
  secouerCanopee(scene, boss, delta);
  avancerChutes(scene, boss, delta, temps);
  avancerFoudres(scene, boss, delta, temps);
  animerRochers(scene, boss);
  dessinerBete(scene, boss, delta);
}

function cadrerBete(scene, boss, delta) {
  // Recule la caméra : on voit toute la bête et le joueur. Elle glisse un peu du côté d’où il attaque.
  const { bete } = boss.colosse;
  cadrerNid(scene, boss, 0.6, 170);
  boss.cadre.zoom *= 0.82;
  boss.vueBete = (boss.vueBete ?? -bete.sens) + (-bete.sens - (boss.vueBete ?? -bete.sens)) * (1 - Math.exp(-delta / 500));
  boss.cadre.x += 130 * boss.vueBete;
  // Quand il se dresse pour griffer ou rugir, l’image monte un peu et s’élargit : sa tête reste visible.
  const hauteur = { labourer: 1, rugir: 0.9, entree: 0.9, sursauter: 0.9, bourrasque: 0.9, cracher: 0.9, bondir: 0.5 }[boss.colosse.suite[0]?.type] || 0;
  boss.vueGriffes = (boss.vueGriffes || 0) + (hauteur - (boss.vueGriffes || 0)) * (1 - Math.exp(-delta / 350));
  boss.cadre.zoom = Math.max(boss.cadre.zoom * (1 - 0.2 * boss.vueGriffes), Math.min(boss.cadre.zoom, scene.scale.width / 2 / BETE.foret));
  boss.cadre.y -= 120 + 170 * boss.vueGriffes;
  // Sa tête reste sous la barre de vie, tant que le joueur reste visible en bas de l’image.
  const { zoom } = boss.cadre;
  const demi = scene.scale.height / 2 / zoom;
  const place = Math.max(scene.joueur.y + 105 / zoom - demi, Math.min(boss.cadre.y, bete.y - BETE.haut - 80 / zoom + demi));
  boss.cadre.y += (place - boss.cadre.y) * boss.vueGriffes;
  if (boss.colosse.suite[0]?.type === "entree") {
    // À son entrée, on part du joueur, seul dans le noir. Puis l’image recule et découvre la bête qui approche.
    const pres = (1 + Math.cos(Math.PI * part(boss.colosse.suite[0].temps || 0, 1100, 3400))) / 2;
    boss.cadre.zoom *= 1 + 0.5 * pres;
    boss.cadre.x += (scene.joueur.x - boss.cadre.x) * pres;
    boss.cadre.y += (scene.joueur.y - 60 - boss.cadre.y) * pres;
  }
  // L’image ne dépasse jamais les bords de la forêt.
  const bord = Math.max(0, BETE.foret - scene.scale.width / 2 / zoom);
  boss.cadre.x = Math.max(boss.arene.x - bord, Math.min(boss.arene.x + bord, boss.cadre.x));
}

function dessinerBete(scene, boss, delta) {
  // Pose le dessin choisi, son ombre, et ses braises quand il est furieux.
  const { colosse } = boss;
  const { bete, tete } = colosse;
  const numero = BETE_GESTES[bete.geste].images[bete.rang];
  // Ses dessins blessés se préparent un peu avant sa furie, puis remplacent les autres.
  if (!bete.prete && boss.pv < boss.pvMax * 0.75) {
    bete.prete = true;
    chaufferPlanches(scene, "blessee-pixel");
  }
  if (boss.finale && !bete.blessee) {
    bete.blessee = true;
    rendrePlanches(scene, "bete-pixel");
  }
  const [largeur, hauteur] = BETE.case;
  const [milieu, sol] = BETE.pieds;
  let x = bete.x;
  // Un coup le fait tressaillir.
  if (boss.impactTemps > 0) x += boss.impactX * 8 * Math.sin(boss.impactTemps / BOSS_REACTION_DUREE * Math.PI);
  poserImage(bete.image, bete.blessee ? "blessee-pixel" : "bete-pixel", numero);
  const vu = 1 - bete.cache;
  bete.image.setAlpha(Math.round(vu * 8) / 8).setVisible(vu > 0.05 && bete.haut < BETE_BOND.haut).setFlipX(bete.sens < 0).setOrigin((bete.sens < 0 ? largeur - milieu : milieu) / largeur, sol / hauteur);
  bete.image.setPosition(BETE.echelle * Math.round(x / BETE.echelle), BETE.echelle * Math.round((bete.y - bete.haut) / BETE.echelle));
  boss.ombre.fillStyle(0x030506, 0.24 * vu * Math.max(0, 1 - bete.haut / 500));
  for (const [large, haut] of [[1180, 130], [900, 84]]) remplirOvale(boss.ombre, x + bete.sens * 40, bete.y, large, haut);
  const oeil = BETE_YEUX[numero];
  tete.x = bete.x + bete.sens * BETE.echelle * (oeil ? oeil[0] : 340);
  tete.y = bete.y - bete.haut + BETE.echelle * (oeil ? oeil[1] : -200);
  if (boss.finale && oeil && bete.haut < 600) brulerOeil(boss, tete.x, tete.y);
  // Un rocher planté derrière lui passe derrière son corps.
  for (const rocher of colosse.rochers) rocher.image.setDepth(rocher.y < bete.y - 10 ? -0.53 : 0);
  abimerColosse(scene, boss);
  if (!boss.cinematique && bete.cache < 0.5 && bete.haut < 60) bloquerBete(scene, bete, delta);
}

function placeQueue(boss, y) {
  // Donne le milieu de la bande que sa queue va balayer : à la hauteur du joueur, sans sortir du nid.
  return Math.max(boss.arene.y - 330, Math.min(boss.arene.y + 330, y));
}

function annoncerBande(boss, geste, p) {
  // Montre au sol la bande que la queue va balayer. Des chevrons y défilent dans le sens du coup.
  const { arene, dessin } = boss;
  const { demi } = BETE_QUEUE;
  const { ligne } = geste;
  const bord = (y) => NID.x * Math.sqrt(Math.max(0, 1 - ((y - arene.y) / NID.y) ** 2)) + 50;
  const cote = (sens) => Array.from({ length: 13 }, (vide, i) => {
    // La bande s’arrête aux feuilles, comme le nid.
    const y = ligne - demi + 2 * demi * i / 12;
    return { x: arene.x + sens * bord(y), y };
  });
  const contour = enMarches([...cote(-1), ...cote(1).reverse()], PIXEL_SOL);
  dessin.fillStyle(0xc81e28, 0.12 + 0.2 * p).fillPoints(contour, true);
  dessin.lineStyle(5, 0xff5a4a, 0.5 + 0.5 * p).strokePoints(contour, true);
  const sens = boss.colosse.bete.sens;
  dessin.lineStyle(7, 0xffa07a, 0.25 + 0.5 * p);
  for (let i = 0; i < 6; i++) {
    const x = arene.x + sens * (((i / 6 + p * 0.5) % 1) * 1040 - 520);
    dessin.strokePoints(enMarches([{ x: x - sens * 34, y: ligne - 50 }, { x, y: ligne }, { x: x - sens * 34, y: ligne + 50 }], PIXEL_SOL, false));
  }
}

const BETE_ACTIONS = {
  entree(scene, boss, geste, delta) {
    // Le nom est encore à l’écran quand le sol tremble. Puis il sort de la forêt en marchant, se redresse et regarde le joueur de haut.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const t = geste.temps;
    avancerCartePredateur(scene, boss, 2, CARTE_COLOSSE.noir + t, delta);
    if (geste.arrivee === undefined) {
      geste.arrivee = joueur.x - BETE.recul;
      Object.assign(bete, { x: geste.arrivee - BETE_ENTREE.chemin, y: joueur.y + 10, cache: 0 });
    }
    boss.voileOpacite = 1 - 0.78 * part(t, 300, 2600);
    for (const [rang, instant] of BETE_ENTREE.pas.entries()) {
      // Trois pas de plus en plus proches : les plantes tremblent de son côté.
      if (!passeInstant(t, delta, instant)) continue;
      scene.sonCombat?.("predateurPasLourd", 0.7 - 0.05 * rang);
      scene.cameras.main.shake(260, 0.003 + 0.003 * rang);
      agiterFeuillage(boss, Math.PI, 0.6 + 0.3 * rang, 0.8);
      if (boss.carte) boss.carte.secousse = 220;
    }
    if (t < BETE_ENTREE.marche) return false;
    if (bete.x < geste.arrivee) {
      const pas = Math.min(geste.arrivee - bete.x, BETE_ENTREE.vitesse * delta / 1000);
      const gueule = bete.x + BETE.museau;
      bete.x += pas;
      avancerPattes(scene, bete, "marche", pas);
      // Sa tête perce le mur de feuilles.
      const mur = boss.arene.x - NID.x;
      if (gueule < mur && gueule + pas >= mur) traverserFeuilles(scene, boss, Math.PI);
      return false;
    }
    geste.debout ??= t;
    const debout = t - geste.debout;
    if (jouerBete(bete, "toise", debout, "monte")) repeterBete(bete, "toise", debout, "tient");
    if (passeInstant(debout, delta, 700)) {
      scene.sonCombat?.("predateurSouffle", 0.6);
      boss.hud.setVisible(true);
      boss.vueCompensee = null;
      adapterHudBoss(scene);
      scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 500 });
    }
    if (debout < 2000) return false;
    boss.cinematique = false;
    document.getElementById("partie").classList.remove("cinematique");
    return true;
  },
  traquer(scene, boss, geste, delta) {
    // Il s’en va dans la forêt, en fait le tour, puis revient d’un côté ou de l’autre. Les feuilles bougent là où il va sortir.
    const { bete } = boss.colosse;
    const { arene } = boss;
    const t = geste.temps;
    const { sortie, feuilles, retour, arrive, fin, loin } = BETE_AFFUT;
    geste.depart ??= bete.sens;
    geste.cote ??= geste.autre || Math.random() < 0.6 ? -bete.sens : bete.sens;
    if (passeInstant(t, delta, 20)) scene.sonCombat?.("predateurFeuillesCentre", 0.8);
    if (t < sortie) {
      bete.sens = -geste.depart;
      deplacerBete(scene, boss, arene.x - geste.depart * BETE.dehors, bete.y, sortie - t, delta);
      return false;
    }
    if (passeInstant(t, delta, sortie)) {
      Object.assign(bete, { sens: geste.cote, x: arene.x - geste.cote * BETE.dehors, y: Math.max(arene.y - 120, Math.min(arene.y + 300, scene.joueur.y - 10)), marche: false });
      scene.sonCombat?.("predateurCoeur");
    }
    if (passeInstant(t, delta, feuilles)) scene.sonCombat?.(geste.cote > 0 ? "predateurFeuillesGauche" : "predateurFeuillesDroite", 0.8);
    if (t > feuilles) agiterFeuillage(boss, geste.cote > 0 ? Math.PI : 0, 0.45, 0.6);
    if (t < retour) return false;
    if (deplacerBete(scene, boss, arene.x - geste.cote * loin, bete.y, arrive - t, delta)) patienterBete(boss);
    return t > fin;
  },
  feinter(scene, boss, geste, delta) {
    // Il fait croire à une morsure, puis arrête son élan. Le vrai coup vient juste après.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const t = geste.temps;
    const fin = annonceColosse(COLOSSE_MORSURE, geste.rythme) - 190;
    geste.but ??= { x: joueur.x, y: joueur.y + 34 };
    const { but } = geste;
    const x = but.x - bete.sens * (BETE.gueule.x + 90);
    const y = but.y - BETE.gueule.y - 40;
    if (t < fin) {
      if (t < COLOSSE_MORSURE.suit * geste.rythme) {
        const suivi = 1 - Math.exp(-delta / 110);
        but.x += (joueur.x - but.x) * suivi;
        but.y += (joueur.y + 34 - but.y) * suivi;
      }
      annoncerEcrasement(boss, but.x, but.y, COLOSSE_MORSURE.rx, COLOSSE_MORSURE.ry, t / (fin + 190));
      if (fin - t < 420) armerBete(bete, "morsure", 420 - fin + t);
      else if (deplacerBete(scene, boss, x, y, fin - 420 - t, delta)) patienterBete(boss);
      return false;
    }
    if (passeInstant(t, delta, fin)) scene.sonCombat?.("predateurClaque", 0.8);
    patienterBete(boss);
    return t > fin + 240;
  },
  bondir(scene, boss, geste, delta, temps) {
    // Il se tasse et bondit hors de l’image. Son ombre suit le joueur, s’arrête, puis il s’écrase.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { envol, chute, rx, ry, haut } = BETE_BOND;
    const t = geste.temps;
    const choc = envol + BETE_BOND.suit * geste.rythme + BETE_BOND.fige;
    geste.but ??= garderDansNid(boss.arene, joueur.x, joueur.y + 34, 60);
    const { but } = geste;
    bete.marche = false;
    if (t < choc) {
      if (t < envol) armerBete(bete, "bond", t);
      else jouerBete(bete, "bond", t - envol, "saute");
      if (passeInstant(t, delta, envol)) {
        scene.sonCombat?.("predateurBond", 0.6);
        soulevement(boss, bete.x, bete.y, 1);
      }
      bete.haut = t < envol ? 0 : haut * Math.min(1, (t - envol) / 260) ** 1.4;
      if (t < choc - BETE_BOND.fige) {
        const place = garderDansNid(boss.arene, joueur.x, joueur.y + 34, 60);
        const suivi = 1 - Math.exp(-delta / 130);
        but.x += (place.x - but.x) * suivi;
        but.y += (place.y - but.y) * suivi;
      }
      annoncerEcrasement(boss, but.x, but.y, rx, ry, t / choc);
      surveillerZone(scene, boss, geste, dansEllipse(joueur, but.x, but.y, rx, ry));
      if (choc - t < chute) {
        // Il retombe tourné vers le milieu du nid.
        bete.sens = but.x > boss.arene.x ? -1 : 1;
        Object.assign(bete, { x: but.x - bete.sens * 40, y: but.y + 20, haut: 1500 * ((choc - t) / chute) });
        jouerBete(bete, "bond", chute - choc + t, "tombe");
      }
      return false;
    }
    if (passeInstant(t, delta, choc)) {
      Object.assign(bete, { x: but.x - bete.sens * 40, y: but.y + 20, haut: 0 });
      boss.gel = 70;
      scene.sonCombat?.("predateurChute");
      soulevement(boss, but.x, but.y, 1.8);
      marquerNid(boss, "cratere", but.x, but.y, 2);
      casserNid(scene, boss, but.x, but.y, 280, 170);
      for (const rocher of [...boss.colosse.rochers]) if (dansEllipse({ x: rocher.x, y: rocher.y - 34 }, but.x, but.y, rx, ry)) briserRocher(scene, boss, rocher);
      if (dansEllipse(joueur, but.x, but.y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.pied, but.x, but.y - 60, temps);
      else jugerEsquive(scene, boss, geste);
    }
    jouerBete(bete, "bond", t - choc, "choc", "fin");
    return t - choc > 560;
  },
  guetter(scene, boss, geste, delta) {
    // Il observe le joueur avant d’attaquer.
    guetterBete(scene, boss, 700, delta);
    return geste.temps >= geste.duree;
  },
  mordre(scene, boss, geste, delta, temps) {
    // Il se ramasse devant la zone, attend, puis bondit gueule ouverte.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const t = geste.temps;
    // Quand il devance le joueur, il laisse un peu plus de temps pour changer de direction.
    const delai = geste.devance ? BETE_DELAI : 0;
    const annonce = annonceColosse(COLOSSE_MORSURE, geste.rythme) + delai;
    const choc = annonce + COLOSSE_MORSURE.chute;
    // La morsure qui plante ses crocs est la dernière de la suite : elle peut demander le dash.
    const dash = geste.dash ??= Boolean(geste.plante) && exigerDash(scene, boss, geste, choc, temps);
    const { rx, ry } = agrandirZone(COLOSSE_MORSURE, COLOSSE_MORSURE.ry, dash);
    const fige = dash ? COUP_DASH.fige - COLOSSE_MORSURE.chute : COLOSSE_MORSURE.fige + delai;
    if (!geste.but) {
      geste.but = { x: joueur.x, y: joueur.y + 34 };
      gronderBete(scene, boss, "predateurGrogne", 0.55);
    }
    const { but } = geste;
    const x = but.x - bete.sens * BETE.gueule.x;
    const y = but.y - BETE.gueule.y - 40;
    if (t < choc) {
      // La zone suit le joueur, puis se fige : en marchant, on a le temps d’en sortir.
      if (t < annonce - fige) {
        const suivi = 1 - Math.exp(-delta / (dash ? COUP_DASH.suivi : 110));
        const vise = geste.devance && !dash ? devancerJoueur(scene, boss) : { x: joueur.x, y: joueur.y + 34 };
        but.x += (vise.x - but.x) * suivi;
        but.y += (vise.y - but.y) * suivi;
      }
      annoncerEcrasement(boss, but.x, but.y, rx, ry, Math.min(1, t / annonce));
      if (dash) montrerCoupDash(scene, boss, geste, but.x, but.y, rx, ry, choc - t, delta);
      surveillerZone(scene, boss, geste, dansEllipse(joueur, but.x, but.y, rx, ry));
      const reste = choc - t;
      if (reste < 120) {
        bondirBete(bete, geste, x, y, 1 - reste / 120);
        jouerBete(bete, "morsure", 120 - reste, "bond");
      } else if (reste < 610) armerBete(bete, "morsure", 610 - reste);
      else if (deplacerBete(scene, boss, x - bete.sens * 90, y, reste - 610, delta)) patienterBete(boss);
      return false;
    }
    const age = t - choc;
    if (passeInstant(t, delta, choc)) {
      Object.assign(bete, { x, y, marche: false });
      boss.gel = 60;
      mordreRocher(scene, boss, geste);
      marquerNid(boss, "cratere", but.x, but.y, 1.5);
      casserNid(scene, boss, but.x, but.y, 170, 110);
      scene.sonCombat?.(geste.plante ? "predateurMachoire" : "predateurMord", 0.6);
      scene.sonCombat?.("predateurPasLourd");
      soulevement(boss, but.x, but.y, geste.plante ? 1.5 : 1.1);
      if (dansEllipse(joueur, but.x, but.y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.morsure, but.x, but.y - 80, temps);
      else jugerEsquive(scene, boss, geste);
    }
    if (geste.plante) return resterBete(scene, boss, geste, age, delta);
    jouerBete(bete, "morsure", age, "choc", "fin");
    return age > COLOSSE_MORSURE.ferme + COLOSSE_MORSURE.retour * geste.rythme;
  },
  ecraser(scene, boss, geste, delta, temps) {
    // Il s’avance, lève la patte bien haut, puis l’abat sur la zone montrée.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { onde } = COLOSSE_PATTE;
    const t = geste.temps;
    const annonce = annonceColosse(COLOSSE_PATTE, geste.rythme);
    // Son dernier pas peut demander le dash.
    const dash = geste.dernier && exigerDash(scene, boss, geste, annonce, temps);
    const { rx, ry } = agrandirZone(COLOSSE_PATTE, COLOSSE_PATTE.ry * onde, dash);
    const fige = dash ? COUP_DASH.fige : COLOSSE_PATTE.fige;
    // Le premier pas se pose loin du joueur : il annonce d’où vient la bête.
    geste.but ??= geste.premier ? { x: boss.arene.x - bete.sens * 330, y: boss.arene.y + 40 } : garderDansNid(boss.arene, joueur.x, joueur.y + 34, 60);
    const { but } = geste;
    const x = but.x - bete.sens * BETE.pied;
    if (t < annonce) {
      if (!geste.premier && t < annonce - fige) {
        const place = garderDansNid(boss.arene, joueur.x, joueur.y + 34, 60);
        const suivi = 1 - Math.exp(-delta / (dash ? COUP_DASH.suivi : 130));
        but.x += (place.x - but.x) * suivi;
        but.y += (place.y - but.y) * suivi;
      }
      annoncerEcrasement(boss, but.x, but.y, rx, ry, t / annonce);
      surveillerZone(scene, boss, geste, dansEllipse(joueur, but.x, but.y, rx * onde, ry * onde));
      boss.dessin.lineStyle(3, 0xffa07a, 0.5);
      tracerOvale(boss.dessin, but.x, but.y, 2 * rx * onde, 2 * ry * onde);
      if (dash) montrerCoupDash(scene, boss, geste, but.x, but.y, rx * onde, ry * onde, annonce - t, delta);
      const reste = annonce - t;
      if (reste < 100) {
        bondirBete(bete, geste, x, but.y, 1 - reste / 100);
        jouerBete(bete, "ecrasement", 100 - reste, "coup");
      } else if (reste < 600) armerBete(bete, "ecrasement", 600 - reste);
      else if (deplacerBete(scene, boss, x - bete.sens * 60, but.y, reste - 600, delta)) patienterBete(boss);
      return false;
    }
    if (passeInstant(t, delta, annonce)) {
      Object.assign(bete, { x, y: but.y, marche: false });
      scene.sonCombat?.("predateurPasLourd");
      soulevement(boss, but.x, but.y, 1.25);
      marquerNid(boss, "cratere", but.x, but.y, 1.35);
      casserNid(scene, boss, but.x, but.y, 190, 125);
      for (const rocher of [...boss.colosse.rochers]) if (dansEllipse({ x: rocher.x, y: rocher.y - 34 }, but.x, but.y, rx, ry)) briserRocher(scene, boss, rocher);
      // Quand il frappe fort, la canopée lâche des pierres pendant la suite du combat.
      if (geste.pierres) boss.colosse.canopee = { pierres: geste.pierres, rochers: geste.rochers, temps: 0 };
      if (dansEllipse(joueur, but.x, but.y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.pied, but.x, but.y - 60, temps);
      else if (dansEllipse(joueur, but.x, but.y, rx * onde, ry * onde)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.onde, but.x, but.y, temps);
      else jugerEsquive(scene, boss, geste);
    }
    jouerBete(bete, "ecrasement", t - annonce, "choc", "fin");
    return t - annonce > (geste.dernier ? 820 : 440);
  },
  labourer(scene, boss, geste, delta, temps) {
    // Ses griffes tombent en haut du nid et ouvrent la terre jusqu’en bas. Il faut se placer entre les bandes.
    const { bete } = boss.colosse;
    const { arene } = boss;
    const { joueur } = scene;
    const { course, demi } = COLOSSE_SILLON;
    const annonce = geste.suite ? COLOSSE_SILLON.suite : COLOSSE_SILLON.annonce;
    const t = geste.temps;
    const places = geste.bandes.map((ecart) => arene.x + ecart);
    const dedans = places.some((x) => Math.abs(joueur.x - x) < demi);
    const reste = annonce - t;
    if (reste > 0) {
      annoncerSillons(boss, places, t / annonce);
      surveillerZone(scene, boss, geste, dedans);
      if (reste < 72) jouerBete(bete, "griffes", 72 - reste, "coup");
      else if (reste < 680) armerBete(bete, "griffes", 680 - reste);
      else if (deplacerBete(scene, boss, arene.x - bete.sens * BETE.griffe, arene.y - 130, reste - 680, delta)) patienterBete(boss);
      return false;
    }
    jouerBete(bete, "griffes", 72 - reste, "coup", "suit", "fin");
    return creuserSillons(scene, boss, geste, delta, temps, places, dedans, part(t, annonce, annonce + course), passeInstant(t, delta, annonce)) && t > annonce + course + 400;
  },
  montrerDos(scene, boss, geste, delta) {
    // La bande du premier coup se dessine déjà. Il vient se placer, la queue prête.
    const coup = boss.colosse.suite[1];
    coup.ligne ??= placeQueue(boss, scene.joueur.y + 34);
    annoncerBande(boss, coup, geste.temps / (620 + COLOSSE_QUEUE.annonce));
    placerPourFouet(scene, boss, coup, 620 + COLOSSE_QUEUE.annonce - geste.temps, delta);
    return geste.temps > 620;
  },
  cacherDos(scene, boss, geste) {
    // Il refait face au joueur.
    return jouerBete(boss.colosse.bete, "queue", geste.temps, "fin");
  },
  fouetter(scene, boss, geste, delta, temps) {
    // Il se retourne d’un coup et sa queue balaie toute la bande.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const annonce = geste.suite ? COLOSSE_QUEUE.suite : COLOSSE_QUEUE.annonce;
    const t = geste.temps;
    geste.ligne ??= placeQueue(boss, joueur.y + 34);
    const dedans = Math.abs(joueur.y + 34 - geste.ligne) < BETE_QUEUE.demi;
    if (passeInstant(t, delta, 30)) gronderBete(scene, boss, "predateurGrogne", 0.6);
    if (passeInstant(t, delta, annonce - 60)) scene.sonCombat?.("predateurQueue");
    if (t < annonce) {
      annoncerBande(boss, geste, geste.suite ? t / annonce : (620 + t) / (620 + annonce));
      surveillerZone(scene, boss, geste, dedans);
      placerPourFouet(scene, boss, geste, annonce - t, delta);
      return false;
    }
    jouerBete(bete, "queue", t - annonce, "coup", "suit");
    if (passeInstant(t, delta, annonce)) {
      scene.cameras.main.shake(240, 0.013);
      for (let i = 0; i < 9; i++) semerGrains(boss, bete.x + bete.sens * (180 + i * 80), geste.ligne + 40, 4, { couleurs: PREDATEUR_TERRES, force: 330, gravite: 420, etendue: 60, duree: 620, taille: 11 });
    }
    if (t < annonce + BETE_QUEUE.coup) {
      if (dedans && !geste.touche) geste.touche = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.queue, joueur.x - bete.sens * 60, joueur.y - 40, temps);
    } else if (!geste.jugee) {
      geste.jugee = true;
      if (!dedans && !geste.touche) jugerEsquive(scene, boss, geste);
    }
    return t > annonce + COLOSSE_QUEUE.duree * geste.rythme + 160;
  },
  sursauter(scene, boss, geste, delta) {
    // Il s’arrache à son attaque, recule d’un pas et baisse la tête. L’orage se lève.
    const { bete } = boss.colosse;
    const t = geste.temps;
    if (geste.pose === "terre" || geste.pose === "chute") jouerBete(bete, "lever", t);
    else if (geste.pose === "plante" || geste.pose === "morsure") jouerBete(bete, "plante", t, "arrache");
    else repeterBete(bete, "attente", t);
    if (passeInstant(t, delta, 500)) scene.sonCombat?.("predateurCoeur");
    if (t > 300) boss.voileOpacite = Math.max(boss.voileOpacite, 0.42 * part(t, 300, 700));
    return t > BETE_SURSAUT;
  },
  eventrer(scene, boss, geste, delta, temps) {
    // La mâchoire dans la terre, il ouvre le nid en biais d’un bord à l’autre. La tranchée explose derrière lui.
    const { arene } = boss;
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { suit, fige, demi, pente, retard, eclat, machoire } = BETE_TRANCHEE;
    const { sens } = geste;
    const t = geste.temps;
    const annonce = suit + fige;
    const vitesse = 2.1;
    const depart = -NID.x - 260;
    bete.sens = sens;
    const suivi = geste.milieu === undefined ? 1 : t < suit ? 1 - Math.exp(-delta / 90) : 0;
    // milieu : hauteur de la tranchée au centre du nid. Elle passe toujours sur le joueur.
    const vise = joueur.y + 34 - geste.pente * pente * (joueur.x - arene.x);
    geste.milieu = (geste.milieu ?? 0) + (vise - (geste.milieu ?? 0)) * suivi;
    const hauteur = (x) => geste.milieu + geste.pente * pente * (x - arene.x);
    geste.museau = t < annonce ? depart - vitesse * (annonce - t) : depart + vitesse * (t - annonce);
    const plantee = geste.museau - machoire;
    const devant = arene.x + sens * plantee;
    geste.ligne = hauteur(devant);
    placerMuseau(boss, geste, sens);
    avancerPattes(scene, bete, "laboure", vitesse * delta);
    const ecart = Math.abs(joueur.y + 34 - hauteur(joueur.x));
    if (t < annonce) {
      annoncerTranchee(boss, hauteur, sens, demi, t / annonce);
      agiterFeuillage(boss, sens > 0 ? Math.PI : 0, 0.5 + t / annonce, 0.7);
      surveillerZone(scene, boss, geste, ecart < demi);
      return false;
    }
    if (passeInstant(t, delta, annonce)) {
      scene.sonCombat?.("predateurRugitCourt", 1.15);
      scene.sonCombat?.("predateurGriffe", 0.55);
      traverserFeuilles(scene, boss, sens > 0 ? Math.PI : 0);
      scene.cameras.main.shake(700, 0.014);
    }
    const bord = Math.min(NID.x, plantee);
    const fin = Math.min(NID.x, plantee - vitesse * retard);
    // La terre gicle de chaque côté de sa mâchoire, et le sillon reste creusé.
    if (plantee < NID.x) for (const cote of [-0.7, 0.7]) semerGrains(boss, devant, geste.ligne, 6, { couleurs: PREDATEUR_TERRES, force: 560, gravite: 700, angle: -Math.PI / 2 + cote, ouverture: 0.8, etendue: 50, duree: 760, taille: 15 });
    for (geste.creuse ??= -NID.x; geste.creuse < bord; geste.creuse += 74) {
      const x = arene.x + sens * geste.creuse;
      if (ecartNid(arene, x, hauteur(x)) < 1) marquerNid(boss, "cratere", x, hauteur(x), 0.7);
      casserNid(scene, boss, x, hauteur(x), 110, 80);
      for (const rocher of [...boss.colosse.rochers]) if (Math.hypot(rocher.x - x, rocher.y - hauteur(x)) < demi) briserRocher(scene, boss, rocher);
    }
    // La tranchée rougeoie entre l’explosion et lui.
    if (bord > fin) rougirTranchee(boss, hauteur, sens, Math.max(-NID.x, fin), bord, eclat);
    const place = (joueur.x - arene.x) * sens;
    if (!geste.touche && !geste.passe && place < geste.museau) {
      geste.passe = true;
      if (ecart < demi) geste.touche = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.charge, devant - sens * 100, geste.ligne - 34, temps);
      else jugerEsquive(scene, boss, geste);
    }
    if (plantee - vitesse * (retard + delta) < -NID.x && plantee - vitesse * retard >= -NID.x) scene.sonCombat?.("predateurRoche", 0.7);
    for (geste.explose ??= -NID.x; geste.explose < fin; geste.explose += 92) {
      const x = arene.x + sens * geste.explose;
      if (ecartNid(arene, x, hauteur(x)) > 1.02) continue;
      semerGrains(boss, x, hauteur(x), 12, { couleurs: [0xffb050, 0xf4ead0, ...PREDATEUR_TERRES], force: 330, gravite: 700, angle: -Math.PI / 2, ouverture: 1.1, duree: 700, taille: 13 });
      // Rester ou revenir sur la tranchée fait mal.
      if (!geste.touche && !geste.brule && Math.abs(joueur.x - x) < 60 && ecart < eclat) geste.brule = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.chute, x, hauteur(x), temps);
    }
    if (geste.museau < NID.x + BETE.dehors && (geste.museau < NID.x + 1200 || fin < NID.x)) return false;
    sortirBete(scene, boss);
    return true;
  },
  bourrasque(scene, boss, geste, delta, temps) {
    // Il hurle contre le vent. Des troncs arrachés traversent le nid de droite à gauche. Un couloir libre touche toujours celui du joueur.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { arene } = boss;
    const { debut, vagues, ecart, annonce, vol, couloirs, large, demi } = BETE_BOURRASQUE;
    const t = geste.temps;
    const milieu = (rang) => arene.y + 20 + (rang - (couloirs - 1) / 2) * large;
    if (t < 420) guetterBete(scene, boss, 420 - t, delta);
    else if (t < debut) jouerBete(bete, "rugit", t - 420, "arme", "monte");
    else repeterBete(bete, "rugit", t - debut, "cri");
    if (t > debut) baverBete(boss, delta);
    geste.vagues ??= [];
    for (let i = geste.vagues.length; i < vagues && t >= debut + i * ecart; i++) {
      const ici = Math.max(0, Math.min(couloirs - 1, Math.round((joueur.y + 34 - milieu(0)) / large)));
      geste.vagues.push({ debut: t, rangs: couloirsDuVent(ici, couloirs) });
      crierBete(scene, boss, 500);
    }
    for (const vague of geste.vagues) {
      const age = t - vague.debut;
      if (age > annonce + vol) {
        for (const tronc of vague.troncs || []) tronc.destroy();
        vague.troncs = [];
        continue;
      }
      const p = part(age, annonce, annonce + vol);
      if (age < annonce) for (const rang of vague.rangs) annoncerCouloir(boss, milieu(rang), demi, age / annonce);
      const dedans = vague.rangs.some((rang) => Math.abs(joueur.y + 34 - milieu(rang)) < demi);
      surveillerZone(scene, boss, vague, dedans);
      if (age < annonce) continue;
      if (!vague.troncs) {
        vague.troncs = vague.rangs.map((rang, i) => scene.add.image(0, milieu(rang), "vent-arbres", i % 2 * VENT.niveaux).setRotation(Math.PI / 2).setScale(1.75).setDepth(4.5));
        scene.sonCombat?.("predateurFeuillesDroite", 0.6);
        scene.sonCombat?.("predateurQueue", 0.7);
        scene.cameras.main.shake(vol, 0.012);
      }
      const x = arene.x + 1500 - 3000 * p;
      vague.troncs.forEach((tronc, i) => {
        tronc.setPosition(x + 90 * (i % 3), milieu(vague.rangs[i]) - 20);
        semerGrains(boss, tronc.x + 200, tronc.y, 2, { couleurs: PREDATEUR_FEUILLES, force: 220, etendue: 60, duree: 600, taille: 10 });
        // De longs traits d’air entourent le tronc : on voit qu’il file.
        const y = milieu(vague.rangs[i]);
        boss.air.fillStyle(0xd8ece4, 0.55);
        for (const [dx, dy, l] of [[-330, -58, 620], [-120, -22, 760], [-260, 34, 700], [-60, 54, 520]]) boss.air.fillRect(6 * Math.round((tronc.x + dx) / 6), y + dy, l, 6);
      });
      if (vague.jugee || x > joueur.x) continue;
      vague.jugee = true;
      if (dedans) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.sillon, joueur.x + 80, joueur.y, temps);
      else jugerEsquive(scene, boss, vague);
    }
    return t > debut + (vagues - 1) * ecart + annonce + vol + 120;
  },
  cracher(scene, boss, geste, delta) {
    // Il arrache la terre d’un coup de mâchoire, se dresse, et recrache trois volées de pierres.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { arrache, salves, autour, rayon, fin } = BETE_CRACHE;
    const t = geste.temps;
    if (t < 350) guetterBete(scene, boss, 350 - t, delta);
    else if (t < arrache) jouerBete(bete, "morsure", 1.2 * (t - 350), "arme", "bond");
    else if (t < salves[0] - 200) jouerBete(bete, "morsure", t - arrache, "choc");
    else {
      const rang = salves.filter((salve) => t >= salve - 200).length - 1;
      jouerBete(bete, "rugit", t - salves[rang] + 200, "arme", "monte", "fin");
    }
    if (passeInstant(t, delta, arrache)) {
      scene.sonCombat?.("predateurMachoire", 0.8);
      soulevement(boss, bete.x + bete.sens * BETE.gueule.x, bete.y + 30, 1);
    }
    salves.forEach((salve, i) => {
      if (!passeInstant(t, delta, salve)) return;
      scene.sonCombat?.("predateurJaillit", 0.8);
      scene.sonCombat?.("predateurRoche", 1.2);
      const gueule = { x: bete.x + bete.sens * 640, y: bete.y - 450 };
      semerGrains(boss, gueule.x, gueule.y, 26, { couleurs: PREDATEUR_TERRES, force: 520, angle: bete.sens > 0 ? 0.3 : Math.PI - 0.3, ouverture: 0.9, gravite: 500, duree: 700, taille: 13 });
      // Une pierre sur le joueur, les autres en couronne. La couronne tourne à chaque volée.
      const places = [{ x: joueur.x, y: joueur.y + 34 }];
      for (let k = 0; k < autour; k++) {
        const angle = 2 * Math.PI * (k + i / 3) / autour;
        places.push({ x: joueur.x + rayon * Math.cos(angle), y: joueur.y + 34 + 0.75 * rayon * Math.sin(angle) });
      }
      places.forEach(({ x, y }, k) => {
        if (ecartNid(boss.arene, x, y) > 1) return;
        const image = scene.add.image(gueule.x, gueule.y, "predateur-debris", k % 8).setScale(5).setDepth(4.4);
        boss.colosse.chutes.push({ image, x, y, temps: 0, depart: gueule });
      });
    });
    return t > fin;
  },
  rugir(scene, boss, geste, delta) {
    // Il s’approche, rugit devant le joueur, et des pierres tombent de la canopée. Il attaque sans attendre la dernière.
    const { bete } = boss.colosse;
    const { joueur } = scene;
    if (geste.debut === undefined) {
      const arrive = deplacerBete(scene, boss, joueur.x - bete.sens * BETE.recul, joueur.y + 10, 600 - geste.temps, delta);
      if (!arrive && geste.temps < 700) return false;
      geste.debut = geste.temps;
      bete.marche = false;
    }
    const t = geste.temps - geste.debut;
    if (t < 400) jouerBete(bete, "rugit", t + 40, "arme", "monte");
    else if (t < 1840) repeterBete(bete, "rugit", t - 400, "cri");
    else if (jouerBete(bete, "rugit", t - 1840, "fin")) guetterBete(scene, boss, 700, delta);
    if (passeInstant(t, delta, 400) || (t === 0 && delta > 400)) {
      crierBete(scene, boss, 1400);
      boss.colosse.canopee = { pierres: geste.pierres, rochers: geste.rochers, temps: 0 };
      if (geste.colere) orageColere(scene, boss);
    }
    if (t > 400 && t < 1840) baverBete(boss, delta);
    // Le souffle de sa colère repousse le joueur jusqu’au milieu du nid.
    if (geste.colere && t > 400 && t < 1100) soufflerJoueur(scene, boss, delta);
    if (t <= 2100) return false;
    boss.intouchable = false;
    return true;
  },
  partir(scene, boss, geste, delta) {
    // Il fait demi-tour d’un coup et disparaît dans la forêt.
    const { bete } = boss.colosse;
    const duree = geste.duree || 950;
    geste.cote ??= bete.sens;
    if (passeInstant(geste.temps, delta, duree * 0.3)) scene.sonCombat?.("predateurPasLourd");
    if (geste.temps < duree) {
      bete.sens = -geste.cote;
      deplacerBete(scene, boss, boss.arene.x - geste.cote * BETE.dehors, bete.y, duree - geste.temps, delta);
      return false;
    }
    sortirBete(scene, boss);
    return true;
  },
  charger(scene, boss, geste, delta, temps) {
    // Il traverse le nid gueule ouverte, à travers les rochers. La dernière fois, il s’écrase de fatigue.
    const { arene, colosse } = boss;
    const { bete } = colosse;
    const { sens } = geste;
    const { demi } = COLOSSE_CHARGE;
    const t = geste.temps;
    const annonce = annonceColosse(COLOSSE_CHARGE, geste.rythme);
    const vitesse = 1750 / geste.rythme;
    const depart = -NID.x - 260;
    geste.ligne ??= scene.joueur.y + 34;
    bete.sens = sens;
    // museau mesure le chemin du bout de sa gueule depuis le milieu du nid. Avant l’attaque, il court déjà dans la forêt.
    if (t < annonce) {
      // La ligne suit le joueur et se fige sur la fin.
      if (t < annonce - COLOSSE_CHARGE.fige) geste.ligne += (Math.max(arene.y - 90, Math.min(arene.y + 330, scene.joueur.y + 34)) - geste.ligne) * (1 - Math.exp(-delta / 140));
      annoncerCharge(scene, boss, geste, t / annonce, delta);
      geste.museau = depart - vitesse * (annonce - t) / 1000;
      placerMuseau(boss, geste, sens);
      avancerPattes(scene, bete, "course", vitesse * delta / 1000);
      return false;
    }
    if (passeInstant(t, delta, annonce)) {
      gronderBete(scene, boss, "predateurRugitCourt", 1.1, "predateurJaillit");
      traverserFeuilles(scene, boss, sens > 0 ? Math.PI : 0);
    }
    geste.museau ??= depart;
    if (!geste.chute) percuterRochers(scene, boss, geste);
    const arret = geste.arret ?? (geste.tombe ? 250 : NID.x + BETE.dehors);
    if (geste.chute) return tomberBete(scene, boss, geste, t - geste.chute, arret, delta);
    const avant = geste.museau;
    geste.museau += vitesse * delta / 1000;
    avancerPattes(scene, bete, "course", vitesse * delta / 1000);
    semerGrains(boss, arene.x + sens * (geste.museau - 700), geste.ligne, 3, { couleurs: PREDATEUR_TERRES, force: 260, etendue: 200, taille: 12 });
    const devant = arene.x + sens * geste.museau;
    const place = (scene.joueur.x - devant) * sens;
    surveillerCourse(scene, boss, geste, { x: devant, y: geste.ligne - 34 }, sens, 0, demi);
    if (!geste.touche && Math.abs(scene.joueur.y + 34 - geste.ligne) < demi && place < 0 && place > -1250) {
      geste.touche = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.charge, devant - sens * 100, geste.ligne - 34, temps);
    }
    if (geste.tombe && geste.museau > arret - 520) geste.chute = t;
    if (!geste.tombe && avant < NID.x && geste.museau >= NID.x) traverserFeuilles(scene, boss, sens > 0 ? 0 : Math.PI);
    placerMuseau(boss, geste, sens);
    if (geste.museau < arret || geste.tombe) return false;
    sortirBete(scene, boss);
    return true;
  },
  revenir(scene, boss, geste, delta) {
    // Il reprend sa place au bord du nid.
    guetterBete(scene, boss, 900 - geste.temps, delta);
    return geste.temps > 1100;
  },
};

function seuilFurie(boss) {
  // Donne la vie qu’il lui reste quand sa colère éclate. Avant, aucun coup ne peut le faire descendre plus bas.
  return Math.ceil(boss.pvMax / 2) - 1;
}

function commencerFurie(boss) {
  // À mi-vie, sa colère éclate, et l’orage avec elle. Il devient intouchable jusqu’à la fin de son cri.
  const { colosse } = boss;
  boss.finale = true;
  boss.intouchable = true;
  colosse.rang = 0;
  colosse.figures = {};
  colosse.suite = [{ type: "rugir", rythme: 1, pierres: 9, rochers: 3, colere: true, foudre: 1 }];
}

function couperAttaque(scene, boss) {
  // Il lâche tout, même les crocs plantés dans la terre. Plus un bruit, puis son cri.
  const { colosse } = boss;
  exposer(scene, boss, false);
  colosse.canopee = null;
  commencerFurie(boss);
  colosse.suite.unshift({ type: "sursauter", pose: colosse.bete.geste });
  boss.gel = 160;
  boss.eclair = 0.5;
  boss.eclairCouleur = 0xc01822;
  scene.cameras.main.shake(300, 0.012);
  scene.sonCombat?.("predateurHeurt", 0.7);
}

function preparerSuiteBete(boss) {
  // Écrit la prochaine suite d’attaques. Elle finit toujours par une ouverture. Les dégâts de chaque coup ne changent jamais.
  const { colosse } = boss;
  const furie = furieColosse(boss);
  if (furie && !boss.finale) return commencerFurie(boss);
  const rythme = furie ? 0.78 : 1;
  // Chaque suite finit par une ouverture. Un rocher ne l’arrête jamais.
  const mordre = (reglage) => ({ type: "mordre", rythme, ouverture: furie ? 3000 : 3400, ...reglage });
  const planter = (reglage) => mordre({ plante: true, ...reglage });
  const labourer = (cotes, reglage) => ({ type: "labourer", bandes: cotes ? [-COLOSSE_SILLON.ecart, COLOSSE_SILLON.ecart] : [0], ...reglage });
  const charger = (sens, reglage) => ({ type: "charger", rythme, sens, ouverture: 4600, ...reglage });
  const bondir = (reglage) => ({ type: "bondir", rythme, ...reglage });
  const eventrer = (sens, pente) => ({ type: "eventrer", sens, pente });
  const pas = (reglage) => ({ type: "ecraser", rythme: 0.4, ...reglage });
  const partir = () => ({ type: "partir", duree: 700 });
  const queue = [{ type: "montrerDos" }, { type: "fouetter", rythme, sens: 1 }, { type: "fouetter", rythme, sens: -1, suite: true }, { type: "cacherDos" }];
  const feinter = { type: "feinter", rythme };
  const suites = furie ? {
    bonds: [bondir(), bondir(), bondir({ foudre: 1 }), planter()],
    eventre: [partir(), eventrer(1, 1), eventrer(-1, -1), eventrer(1, 1), { type: "revenir" }, planter({ devance: true })],
    bourrasque: [{ type: "bourrasque" }, bondir(), mordre({ devance: true }), planter()],
    crache: [{ type: "cracher" }, mordre({ devance: true }), { type: "cracher" }, bondir(), planter({ devance: true })],
    pietine: [pas(), pas(), pas(), pas({ dernier: true }), mordre({ devance: true }), planter()],
    tempete: [{ type: "rugir", rythme, pierres: 9, rochers: 2 }, mordre({ devance: true }), mordre({ foudre: 1 }), planter({ devance: true })],
    ruee: [partir(), charger(-1), charger(1), charger(-1), charger(1, { tombe: true }), { type: "revenir" }],
    lacere: [labourer(1), labourer(0, { suite: true }), labourer(1, { suite: true }), bondir(), planter()],
    carnage: [...queue, bondir(), mordre({ devance: true }), mordre({ foudre: 1 }), planter({ devance: true })],
  } : {
    affut: [colosse.rang ? { type: "traquer", autre: true } : { type: "guetter", duree: 700 }, { ...feinter }, mordre({ devance: true }), planter({ devance: true })],
    canopee: [{ type: "ecraser", rythme, premier: true, pierres: 7, rochers: 2 }, mordre(), mordre({ devance: true }), planter()],
    queue: [...queue, { ...feinter }, planter({ devance: true })],
    charge: [partir(), charger(-1), { type: "traquer" }, { ...feinter }, partir(), charger(1, { tombe: true }), { type: "revenir" }],
    etau: [labourer(1), mordre(), labourer(0), { type: "traquer" }, mordre({ devance: true }), planter()],
  };
  colosse.figures ??= {};
  colosse.suite = suites[choisirFigure(BETE_CYCLES[furie ? "furie" : "froid"], colosse.rang, colosse.figures)];
  colosse.rang++;
  // Presque mort, il hurle une dernière fois et l’orage se déchaîne.
  if (!furie || boss.dechaine || boss.pv > boss.pvMax * 0.2) return;
  boss.dechaine = true;
  colosse.suite.unshift({ type: "rugir", rythme: 1, pierres: 6, rochers: 1, foudre: 2 });
}

function gronderBete(scene, boss, cri, vitesse, froid = "predateurSouffle") {
  // Avant sa furie, il ne crie jamais : on entend seulement son souffle.
  if (boss.finale) scene.sonCombat?.(cri, vitesse);
  else scene.sonCombat?.(froid, 0.7);
}

function soufflerJoueur(scene, boss, delta) {
  // Son souffle pousse les joueurs loin de sa gueule, sans les sortir du nid.
  const { bete } = boss.colosse;
  for (const membre of membresPredateur(scene)) {
    const place = garderDansNid(boss.arene, membre.x + bete.sens * 0.55 * delta, membre.y, 60);
    membre.x = place.x;
    membre.y = place.y;
  }
}

function couloirsDuVent(ici, nombre) {
  // Choisit les couloirs balayés : celui du joueur et trois autres. Un voisin du joueur reste toujours libre.
  const voisins = [ici - 1, ici + 1].filter((rang) => rang >= 0 && rang < nombre);
  const libre = voisins[Math.floor(Math.random() * voisins.length)];
  const autres = Array.from({ length: nombre }, (vide, rang) => rang).filter((rang) => rang !== ici && rang !== libre);
  autres.sort(() => Math.random() - 0.5);
  return [ici, ...autres.slice(0, 3)];
}

function annoncerCouloir(boss, y, demi, p) {
  // Montre un couloir du vent. Des chevrons y filent vers la gauche, comme les feuilles.
  const { arene, dessin } = boss;
  const bord = NID.x * Math.sqrt(Math.max(0.05, 1 - ((y - arene.y) / (NID.y + 40)) ** 2)) + 40;
  dessin.fillStyle(0xc81e28, 0.12 + 0.2 * p).fillRect(arene.x - bord, y - demi, 2 * bord, 2 * demi);
  dessin.fillStyle(0xff5a4a, 0.5 + 0.5 * p).fillRect(arene.x - bord, y - demi, 2 * bord, 5).fillRect(arene.x - bord, y + demi - 5, 2 * bord, 5);
  dessin.lineStyle(7, 0xffa07a, 0.3 + 0.5 * p);
  for (let i = 0; i < 4; i++) {
    const x = arene.x + bord * (0.9 - 1.8 * ((i / 4 + 1.5 * p) % 1));
    dessin.strokePoints(enMarches([{ x: x + 26, y: y - 34 }, { x, y }, { x: x + 26, y: y + 34 }], PIXEL_SOL, false));
  }
}

function bandeTranchee(boss, hauteur, sens, debut, fin, demi) {
  // Donne le contour d’un morceau de la tranchée. debut et fin se mesurent depuis le centre du nid, dans le sens de sa course.
  const [a, b] = [debut, fin].map((place) => boss.arene.x + sens * place);
  return enMarches([{ x: a, y: hauteur(a) - demi }, { x: b, y: hauteur(b) - demi }, { x: b, y: hauteur(b) + demi }, { x: a, y: hauteur(a) + demi }], PIXEL_SOL);
}

function annoncerTranchee(boss, hauteur, sens, demi, p) {
  // Montre la bande en biais qu’il va ouvrir, et trois griffures qui la remontent.
  const { dessin, arene } = boss;
  const bord = NID.x + 80;
  const contour = bandeTranchee(boss, hauteur, sens, -bord, bord, demi);
  dessin.fillStyle(0xc81e28, 0.12 + 0.2 * p).fillPoints(contour, true);
  dessin.lineStyle(5, 0xff5a4a, 0.5 + 0.5 * p).strokePoints(contour, true);
  const a = arene.x - sens * bord;
  const b = a + sens * 2 * bord * Math.min(1, 1.5 * p);
  for (const cote of [-62, 0, 62]) for (const [taille, teinte] of [[13, 0x0d0807], [6, 0xff5a4a]]) {
    dessin.fillStyle(teinte, 0.5 + 0.5 * p);
    grifferSol(dessin, { x: a, y: hauteur(a) + cote }, { x: b, y: hauteur(b) + cote }, taille);
  }
}

function rougirTranchee(boss, hauteur, sens, debut, fin, demi) {
  // La terre ouverte rougeoie : elle va exploser.
  const { dessin } = boss;
  dessin.fillStyle(0x0d0807, 0.8).fillPoints(bandeTranchee(boss, hauteur, sens, debut, fin, 0.62 * demi), true);
  dessin.fillStyle(0xff6a2a, 0.55 + 0.35 * Math.sin(boss.age / 40)).fillPoints(bandeTranchee(boss, hauteur, sens, debut, fin, 0.26 * demi), true);
  dessin.lineStyle(4, 0xff5a4a, 0.8).strokePoints(bandeTranchee(boss, hauteur, sens, debut, fin, demi), true);
}

function suivreElan(scene, bete, delta) {
  // Retient la vitesse du joueur, en pixels par seconde, un peu lissée. Un dash ne compte pas.
  const { joueur } = scene;
  if (delta > 0 && bete.vu && !joueur.enDash) {
    const suivi = 1 - Math.exp(-delta / 120);
    bete.elan.x += ((joueur.x - bete.vu.x) * 1000 / delta - bete.elan.x) * suivi;
    bete.elan.y += ((joueur.y - bete.vu.y) * 1000 / delta - bete.elan.y) * suivi;
  }
  bete.vu = { x: joueur.x, y: joueur.y };
}

function devancerJoueur(scene, boss) {
  // Donne l’endroit où le joueur sera bientôt s’il continue tout droit. Il suffit de changer de direction pour l’éviter.
  const { elan } = boss.colosse.bete;
  const { joueur } = scene;
  return garderDansNid(boss.arene, joueur.x + elan.x * BETE_AVANCE, joueur.y + 34 + elan.y * BETE_AVANCE, 60);
}

function secouerCanopee(scene, boss, delta) {
  // Fait tomber les pierres décrochées par un cri ou un coup de patte, même pendant l’attaque suivante.
  const { canopee } = boss.colosse;
  if (!canopee) return;
  canopee.temps += delta;
  tomberPierres(scene, boss, canopee, canopee.temps);
  if (canopee.tombees >= canopee.pierres) boss.colosse.canopee = null;
}

function placerMuseau(boss, geste, sens) {
  // Place la bête pour que le bout de sa gueule soit à l’endroit voulu.
  const { bete } = boss.colosse;
  bete.x = boss.arene.x + sens * (geste.museau - BETE.museau);
  bete.y = geste.ligne;
}

function placerPourFouet(scene, boss, coup, reste, delta) {
  // L’amène à la hauteur de la bande, puis lève sa queue et attend.
  const { bete } = boss.colosse;
  // Après un premier coup, il finit d’abord son demi-tour.
  if (coup.suite && coup.temps < 350) {
    jouerBete(bete, "queue", coup.temps, "fin");
    return;
  }
  const x = boss.arene.x - bete.sens * BETE_QUEUE.retrait;
  if (reste > 760) {
    if (deplacerBete(scene, boss, x, coup.ligne + 70, reste - 760, delta)) patienterBete(boss);
    return;
  }
  bete.marche = false;
  armerBete(bete, "queue", 760 - reste);
}

function crierBete(scene, boss, duree) {
  // Son cri fait trembler l’image et une onde part de sa gueule.
  const { bete } = boss.colosse;
  scene.sonCombat?.("predateurRugitCourt");
  // Une rafale répond à chacun de ses cris.
  if (boss.finale) leverRafale(scene, boss);
  scene.cameras.main.shake(duree, 0.013);
  ondeAnubis(boss, bete.x + bete.sens * 640, bete.y - 560, 850, 1050, 0xc02028);
}

function baverBete(boss, delta) {
  // Des filets de bave et de sang partent de sa gueule ouverte.
  const { bete } = boss.colosse;
  if (Math.random() > delta / 18) return;
  semerGrains(boss, bete.x + bete.sens * (600 + 110 * Math.random()), bete.y - 520, 2, { couleurs: [0xd8e8dc, 0xa8c4b8, 0xa81a1e], force: 330, angle: bete.sens > 0 ? 0.5 : Math.PI - 0.5, ouverture: 1.2, gravite: 380, duree: 800, taille: 8 });
}

function resterBete(scene, boss, geste, age, delta) {
  // Ses crocs sont plantés dans la terre : il tire, s’épuise, puis s’arrache. C’est le moment de le frapper.
  const { bete } = boss.colosse;
  const { but, ouverture } = geste;
  if (age < 80) {
    jouerBete(bete, "morsure", age, "choc");
    return false;
  }
  bete.x = but.x - bete.sens * BETE.plantee.x;
  bete.y = but.y - BETE.plantee.y - 40;
  if (Math.random() < delta / 90) semerGrains(boss, but.x + (Math.random() - 0.5) * 300, but.y, 2, { couleurs: PREDATEUR_TERRES, force: 110, gravite: 300, duree: 480 });
  if (passeInstant(age, delta, 900)) scene.sonCombat?.("predateurSouffle", 0.7);
  if (age < ouverture) {
    repeterBete(bete, "plante", age - 80, "plante");
    repousserDeColosse(scene, but.x - bete.sens * 90, but.y - 60, 290, 100, 1.2 * delta);
    ouvrirColosse(scene, boss, but.x - bete.sens * 110, but.y - 130, 480, 320);
    montrerOuverture(boss, but.x - bete.sens * 90, but.y - 30, 330, 130);
    return false;
  }
  if (passeInstant(age, delta, ouverture)) {
    exposer(scene, boss, false);
    gronderBete(scene, boss, "predateurRugitCourt", 1.15);
    soulevement(boss, but.x, but.y, 1);
  }
  if (!boss.finale) {
    // Froid, il s’arrache sans crier et baisse aussitôt les yeux vers le joueur.
    if (age < ouverture + 185) jouerBete(bete, "plante", age - ouverture, "arrache");
    else jouerBete(bete, "toise", age - ouverture - 185, "fin");
    return age > ouverture + 400;
  }
  // Il s’arrache d’un coup, gueule en l’air.
  jouerBete(bete, "plante", age - ouverture, "arrache");
  return age > ouverture + 330;
}

function tomberBete(scene, boss, geste, age, arret, delta) {
  // Il trébuche, glisse sur le ventre, se débat, puis se relève et s’en va. C’est la plus longue ouverture.
  const { arene } = boss;
  const { bete } = boss.colosse;
  const { sens, ligne, ouverture } = geste;
  const chute = 640;
  if (age < chute) {
    geste.museau = arret - 520 * (1 - age / chute) ** 2;
    placerMuseau(boss, geste, sens);
    // L’écrasement tombe pile avec le choc, à 300 ms.
    if (age < 300) jouerBete(bete, "chute", age * 0.8, "bute");
    else jouerBete(bete, "chute", age - 300, "choc");
    if (passeInstant(age, delta, 300)) {
      scene.sonCombat?.("predateurChute");
      soulevement(boss, arene.x + sens * (geste.museau - 260), ligne, 1.8);
      boss.gel = 70;
    }
    return false;
  }
  if (age < chute + ouverture) {
    geste.museau = arret;
    placerMuseau(boss, geste, sens);
    repeterBete(bete, "terre", age - chute);
    const teteX = arene.x + sens * (arret - 210);
    // Le crâne, puis le ventre couché derrière.
    for (const [x, rx, ry] of [[teteX, 270, 100], [teteX - sens * 560, 460, 110]]) repousserDeColosse(scene, x, ligne - 50, rx, ry, 1.2 * delta);
    ouvrirColosse(scene, boss, teteX, ligne - 130, 520, 330);
    montrerOuverture(boss, teteX, ligne - 24, 350, 140);
    if (Math.random() < delta / 70) semerGrains(boss, teteX - sens * 300 * Math.random(), ligne, 2, { couleurs: PREDATEUR_TERRES, force: 140, gravite: 260, duree: 500 });
    if (passeInstant(age, delta, chute + 700)) scene.sonCombat?.("predateurSouffle", 0.7);
    return false;
  }
  exposer(scene, boss, false);
  const lever = age - chute - ouverture;
  if (passeInstant(lever, delta, 60)) gronderBete(scene, boss, "predateurRugitCourt", 1.1);
  if (!jouerBete(bete, "lever", lever)) return false;
  const pas = Math.min(2600, 700 + 2.2 * (lever - 480)) * delta / 1000;
  geste.museau += pas;
  placerMuseau(boss, geste, sens);
  avancerPattes(scene, bete, "course", pas);
  if (geste.museau < NID.x + BETE.dehors) return false;
  sortirBete(scene, boss);
  return true;
}

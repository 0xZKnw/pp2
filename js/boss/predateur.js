// Le Prédateur, boss majeur du Jurassique. Ce fichier contient ce qui sert à tout le combat : arène, étapes, dégâts et barres.
// La suite est dans predateur-cinematique.js, predateur-titre.js, predateur-couple.js (Ronce et Cendre),
// predateur-chasse.js (phase 2 sans arme), predateur-colosse.js, predateur-bete.js, predateur-corps.js (phase 3) et predateur-mort.js.
// La lumière et le sol sont dans predateur-ambiance.js, l’esquive parfaite dans predateur-esquive.js, les rochers dans predateur-rochers.js.
// boss.etat choisit dans PREDATEUR_ETAPES la fonction appelée à chaque image. Les durées sont en millisecondes.
const PREDATEUR_PV = { raptor: 1150, bete: 4800 };
const PREDATEUR_DEGATS = { ruee: 11, bond: 15, griffe: 12, chasse: 16, morsure: 22, pied: 18, onde: 10, queue: 18, charge: 22, chute: 12, sillon: 17, proie: 8, croque: 14, devore: 18, poursuite: 14 };
// Demi-axes du sol praticable, en pixels. Le dessin du nid est affiché à l’échelle 2.
const NID = { x: 660, y: 490, marge: 38, plantes: 58 };
const RAPTOR_PIEDS = 48; // Distance entre le centre du corps et le sol.
const PREDATEUR_NUIT = 0x050d0c;
const PREDATEUR_SANG = [0xe0382e, 0xa81a1e, 0x7a0c16, 0x450610];
const PREDATEUR_FEUILLES = [0x4f8239, 0x2f6130, 0x1d4527, 0x838b3c];
const PREDATEUR_TERRES = [0x604831, 0x4e3927, 0x3d2c20, 0x2e211a];

// Les fonctions des autres fichiers n’existent pas encore quand celui-ci est lu.
const PREDATEUR_ETAPES = {
  arrivee: (...tout) => avancerArriveePredateur(...tout), couple: (...tout) => avancerCouple(...tout),
  rage: (...tout) => avancerRageRaptor(...tout), chasse: (...tout) => avancerChasse(...tout),
  devoration: (...tout) => avancerDevoration(...tout), colosse: (...tout) => avancerBete(...tout),
  agonie: (...tout) => avancerAgoniePredateur(...tout),
};

function viePredateur(scene, nom) {
  // Suit la progression des autres boss. 2 950 compte un raptor et la bête, dont les plaies ouvertes doublent presque les coups.
  return Math.round(PREDATEUR_PV[nom] * vieBoss(scene, 2950) / 2950);
}

function demarrerPredateur(scene) {
  // Prépare le combat. L’arène et les raptors apparaissent quand l’écran est noir.
  preparerPlanches(scene);
  const boss = scene.add.rectangle(scene.joueur.x, scene.joueur.y - 250, 40, 40).setVisible(false);
  initialiserBoss(scene, boss, "Ronce et Cendre", 2 * viePredateur(scene, "raptor"));
  boss.messageVictoire = "PRÉDATEUR VAINCU !";
  boss.avancer = avancerPredateur;
  Object.assign(boss, {
    predateur: true, phase2: true, solide: false, age: 0, etatTemps: 0, cinematique: false, gel: 0, desarme: null,
    grains: [], eclats: [], ondes: [], tranches: [], raptors: [], arene: null, colosse: null, film: null, tranchee: null,
    voileCouleur: PREDATEUR_NUIT, voileOpacite: 0, eclair: 0, eclairCouleur: 0xfff0dc, bandes: 0, traits: 0, vitre: null,
    centre: { x: scene.joueur.x, y: scene.joueur.y }, cadre: null, marionnette: null, vueLarge: 1,
    ralenti: 0, finale: false, trainees: [], figures: {},
  });
  boss.ombre = scene.add.graphics().setDepth(-0.9);
  boss.dessin = scene.add.graphics().setDepth(-1);
  boss.calqueGrains = scene.add.graphics().setDepth(5);
  boss.air = scene.add.graphics().setDepth(4.75);
  boss.bras = scene.add.graphics().setDepth(5.1);
  boss.calqueLames = scene.add.graphics().setDepth(6);
  boss.voile = scene.add.graphics().setScrollFactor(0).setDepth(4.7);
  boss.ecran = scene.add.graphics().setScrollFactor(0).setDepth(19);
  creerHudBoss(scene, boss);
  chaufferPlanches(scene, "entree");
  chaufferPlanches(scene, "raptors");
  // Si la partie s’arrête avant la fin du combat, la mémoire est rendue aussi.
  boss.rendreImages = () => ["entree", "raptors", "bete", "blessee"].forEach((groupe) => rendrePlanches(scene, groupe));
  scene.events.once("shutdown", boss.rendreImages);
}

function choisirFigure(cycle, rang, memoire) {
  // Le premier tour suit l’ordre du cycle, pour apprendre. Ensuite, chaque tour est mélangé, sans deux fois la même figure de suite.
  if (rang < cycle.length) return memoire.derniere = cycle[rang];
  if (!memoire.sac?.length) {
    memoire.sac = [...cycle].sort(() => Math.random() - 0.5);
    if (memoire.sac[0] === memoire.derniere) memoire.sac.push(memoire.sac.shift());
  }
  return memoire.derniere = memoire.sac.shift();
}

function preparerPlanches(scene) {
  // Donne à Phaser la place de chaque image dans les planches, une seule fois. Leur vide n’est pas gardé en mémoire.
  for (const [nom, { case: [largeur, hauteur], places }] of Object.entries(PREDATEUR_PLANCHES)) {
    if (scene.textures.get(nom + "-0").frameTotal > 1) continue;
    places.forEach(([planche, x, y, l, h, dx, dy], numero) => {
      scene.textures.get(nom + "-" + planche).add(numero, 0, x, y, l, h).setTrim(largeur, hauteur, dx, dy, l, h);
    });
  }
}

function groupePlanche(nom) {
  // Range les planches par moment du combat : l’entrée, le couple, la bête, puis la bête blessée.
  return nom.startsWith("cine") ? "entree" : nom.startsWith("raptor") ? "raptors" : nom.startsWith("blessee") ? "blessee" : "bete";
}

function chaufferPlanches(scene, groupe) {
  // Décompresse les grandes images pendant une cinématique. Sinon, chacune fait un à-coup la première fois qu’on la voit.
  if (!window.createImageBitmap) return;
  for (const [nom, { planches }] of Object.entries(PREDATEUR_PLANCHES)) {
    if (groupePlanche(nom) !== groupe) continue;
    for (let i = 0; i < planches; i++) {
      const source = scene.textures.get(nom + "-" + i).source[0];
      if (source.origine) continue;
      const origine = source.origine = source.image;
      createImageBitmap(origine).then((prete) => {
        if (source.origine === origine) source.image = prete;
        else prete.close();
      }, () => {});
    }
  }
}

function rendrePlanches(scene, groupe) {
  // Libère la mémoire des images prêtes et remet celles du chargement.
  for (const [nom, { planches }] of Object.entries(PREDATEUR_PLANCHES)) {
    if (groupePlanche(nom) !== groupe) continue;
    for (let i = 0; i < planches; i++) {
      const source = scene.textures.get(nom + "-" + i).source[0];
      if (!source.origine) continue;
      const prete = source.image;
      source.image = source.origine;
      source.origine = null;
      if (prete !== source.image) prete.close();
    }
  }
}

function poserImage(image, nom, numero) {
  // Affiche une image d’une animation rangée dans des planches compactes.
  image.setTexture(nom + "-" + PREDATEUR_PLANCHES[nom].places[numero][0], numero);
}

function membresPredateur(scene) {
  // Donne les personnages présents : un seul d’habitude, deux en coopération.
  return scene.membres || [scene.joueur];
}

function fondDuNid(scene) {
  // Réunit le sol et la forêt dans une seule image, plus rapide à afficher.
  if (scene.textures.exists("nid-fond")) return "nid-fond";
  const [sol, foret] = ["nid-sol", "nid-foret"].map((cle) => scene.textures.get(cle).getSourceImage());
  const fond = scene.textures.createCanvas("nid-fond", foret.width, foret.height);
  fond.context.drawImage(sol, (foret.width - sol.width) / 2, (foret.height - sol.height) / 2);
  fond.context.drawImage(foret, 0, 0);
  fond.refresh();
  return "nid-fond";
}

function creerNid(scene, boss) {
  // Pose la clairière autour du joueur : le sol, la forêt épaisse, puis un rang de plantes qui savent bouger.
  const x = scene.joueur.x;
  const y = scene.joueur.y - 260;
  const arene = { x, y, plantes: [], agitation: 0, images: [] };
  boss.arene = arene;
  scene.cameras.main.setBackgroundColor("#050d0c");
  scene.prairie.setVisible(false);
  arene.images.push(scene.add.image(x, y, fondDuNid(scene)).setScale(2).setDepth(-2.5));
  for (let i = 0; i < NID.plantes; i++) {
    const angle = i / NID.plantes * 2 * Math.PI;
    const place = placerSurNid(arene, angle, 1);
    const bas = Math.sin(angle);
    const objet = scene.add.image(place.x + Math.cos(angle) * 74, place.y + (bas > 0 ? 176 * bas : 14 * bas), "nid-feuillage", (i * 5 + (i % 3)) % 6);
    objet.setOrigin(0.5, 0.96).setScale(2).setFlipX(i % 2 === 0).setDepth(bas > 0.12 ? 4.6 + bas / 20 : -1.2 + bas / 20);
    arene.plantes.push({ objet, angle, agite: 0, phase: i * 1.7 });
  }
  creerBranches(scene, arene);
  creerArbres(scene, arene);
  creerAmbiance(scene, boss);
}

function placerSurNid(arene, angle, part) {
  // Donne un point de l’ellipse du nid. part vaut 0 au centre et 1 au bord.
  return { x: arene.x + Math.cos(angle) * NID.x * part, y: arene.y + Math.sin(angle) * NID.y * part };
}

function ecartNid(arene, x, y, marge = 0) {
  // Mesure la place d’un point dans l’ellipse : moins de 1 à l’intérieur, plus de 1 dehors.
  return Math.hypot((x - arene.x) / (NID.x - marge), (y - arene.y) / (NID.y - marge));
}

function garderDansNid(arene, x, y, marge = NID.marge) {
  // Ramène un point au bord de l’arène s’il en sort.
  const ecart = ecartNid(arene, x, y, marge);
  if (ecart <= 1) return { x, y };
  return { x: arene.x + (x - arene.x) / ecart, y: arene.y + (y - arene.y) / ecart };
}

function sortieDuNid(arene, x, y, dx, dy) {
  // Prolonge une course en ligne droite et donne le point où elle rentre dans les feuilles.
  const px = (x - arene.x) / NID.x;
  const py = (y - arene.y) / NID.y;
  const vx = dx / NID.x;
  const vy = dy / NID.y;
  const a = vx * vx + vy * vy;
  const b = px * vx + py * vy;
  const c = px * px + py * py - 1;
  const t = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a;
  return { x: x + dx * t, y: y + dy * t };
}

function agiterFeuillage(boss, angle, force, largeur = 0.22) {
  // Secoue les plantes proches de cet angle et arrache quelques feuilles.
  for (const plante of boss.arene.plantes) {
    const ecart = Math.abs(Phaser.Math.Angle.Wrap(plante.angle - angle));
    if (ecart < largeur) plante.agite = Math.max(plante.agite, force * (1 - ecart / largeur));
  }
}

function arracherFeuilles(boss, x, y, nombre, force) {
  // Projette une gerbe de feuilles à l’endroit où une bête traverse le mur végétal.
  semerGrains(boss, x, y, nombre, { couleurs: PREDATEUR_FEUILLES, force, etendue: 46, duree: 900, taille: 11 });
}

function animerNid(scene, boss, delta) {
  // Fait respirer les plantes. Une plante agitée tremble vite, puis se calme.
  const arene = boss.arene;
  if (!arene) return;
  for (const plante of arene.plantes) {
    plante.agite *= Math.exp(-delta / 170);
    const vent = 0.022 * Math.sin(boss.age / 900 + plante.phase);
    const secousse = plante.agite * 0.2 * Math.sin(boss.age / 27 + plante.phase);
    // Sous un arbre abattu, une plante reste écrasée.
    plante.tasse = (plante.tasse ?? 0) + ((plante.couchee ? 1 : 0) - (plante.tasse ?? 0)) * (1 - Math.exp(-delta / 60));
    plante.objet.setRotation(vent + secousse + (plante.penche || 0)).setScale(2 + 0.12 * plante.agite + 0.5 * plante.tasse, (2 - 0.16 * plante.agite) * (1 - 0.6 * plante.tasse));
  }
  animerArene(scene, boss, delta);
  if (boss.sansLimite) return;
  for (const membre of membresPredateur(scene)) {
    const place = garderDansNid(arene, membre.x, membre.y + 40);
    membre.x = place.x;
    membre.y = place.y - 40;
  }
}

function changerEtatPredateur(scene, boss, etat, cinematique) {
  // Ouvre une nouvelle étape. Pendant une cinématique, le joueur ne peut ni bouger ni être blessé.
  boss.etat = etat;
  boss.etatTemps = 0;
  // Le retour dans le temps du joueur ne doit pas annuler une scène déjà jouée.
  if (scene.historique) scene.historique.length = 0;
  boss.attaque = null;
  boss.cinematique = cinematique;
  document.getElementById("partie").classList.toggle("cinematique", cinematique);
  if (etat === "couple") rendrePlanches(scene, "entree");
  if (etat === "rage") chaufferPlanches(scene, "bete");
  if (etat === "colosse") rendrePlanches(scene, "raptors");
}

function exposer(scene, cible, visible) {
  // Met une bête à la portée des armes, ou l’en retire. Les armes visent toutes les bêtes de scene.ennemis.
  const index = scene.ennemis.indexOf(cible);
  if (visible && index === -1) scene.ennemis.push(cible);
  if (!visible && index !== -1) {
    scene.grilleHorde?.oublier(cible);
    scene.ennemis.splice(index, 1);
  }
}

function blesserParPredateur(scene, boss, degats, x, y, temps) {
  // Blesse le joueur s’il n’est pas protégé. Renvoie vrai quand le coup compte.
  const joueur = scene.joueur;
  if (boss.cinematique || temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, degats), x, y, temps, scene);
  marquerNid(boss, "sang", joueur.x, joueur.y + 38, 0.7);
  semerGrains(boss, joueur.x, joueur.y, 14, { couleurs: PREDATEUR_SANG, force: 260, gravite: 500, duree: 520 });
  scene.sonCombat?.("predateurMord");
  return true;
}

function blesserPredateur(scene, cible, degats) {
  // Répartit les coups du joueur. Aucun ne tue directement : chaque mort a sa propre scène.
  const boss = scene.boss;
  if (!boss?.predateur || boss.cinematique || boss.tombe) return;
  if (cible === boss.pattes) return frapperPattes(scene, boss, cible);
  // Quand la grande bête est à terre, ses plaies sont ouvertes : chaque coup porte davantage.
  if (!cible.raptor) {
    degats = Math.round(degats * COLOSSE_BLESSURE);
    // À mi-vie, plus aucun coup ne compte tant que son cri n’est pas fini.
    if (boss.intouchable) return;
    if (!boss.finale) degats = Math.min(degats, cible.pv - seuilFurie(boss));
    if (degats <= 0) return;
  }
  cible.pv = Math.max(0, cible.pv - degats);
  if (scene.nombresDegats) afficherDegats(scene, cible, degats);
  encaisserCoupBoss(scene, cible, degats);
  semerGrains(boss, cible.x + (Math.random() - 0.5) * 60, cible.y + (Math.random() - 0.5) * 40, 5, { couleurs: PREDATEUR_SANG, force: 210, gravite: 620, duree: 520 });
  if (Math.random() < 0.2) marquerNid(boss, "sang", cible.x + (Math.random() - 0.5) * 120, cible.y + (cible.raptor ? RAPTOR_PIEDS : 150), 0.8);
  if (cible.raptor) {
    boss.pv = boss.raptors[0].pv + boss.raptors[1].pv;
  }
  // Une arme parcourt encore la liste des ennemis : la scène de mort attend la prochaine image.
  if (cible.pv === 0) boss.tombe = cible;
}

function annoncerMortPredateur(scene, boss) {
  // Lance la scène de la bête qui vient de tomber : la rage du survivant, ou l’agonie du Prédateur.
  const cible = boss.tombe;
  boss.tombe = null;
  if (!cible) return;
  if (cible.raptor) commencerRageRaptor(scene, boss, cible);
  else commencerAgoniePredateur(scene, boss);
}

function desarmerJoueur(scene, boss) {
  // Retire toutes les armes des mains du joueur et les range dans boss.desarme jusqu’à ce qu’il les récupère.
  if (boss.desarme) return;
  boss.desarme = [scene, scene.autre].filter(Boolean).map((combattant) => {
    const perte = { combattant, possedees: combattant.armesPossedees, actives: combattant.armesActives };
    for (const arme of combattant.armesActives) arme.image.setVisible(false);
    combattant.lameJumelle?.setVisible(false);
    combattant.armesPossedees = [];
    combattant.armesActives = [];
    combattant.tempsCoup = 0;
    return perte;
  });
}

function rearmerJoueur(boss) {
  // Rend au joueur exactement ce qu’il avait en main avant le choc.
  for (const { combattant, possedees, actives } of boss.desarme || []) {
    combattant.armesPossedees = possedees;
    combattant.armesActives = actives;
    combattant.lameJumelle?.setVisible(true);
  }
  boss.desarme = null;
}

function dessinerHudCouple(boss) {
  // Deux barres côte à côte : Ronce à gauche, Cendre à droite. Chacune se vide de l’extérieur vers le centre.
  const demi = boss.hudLargeur / 2;
  const fond = boss.hudFond.clear();
  const barre = boss.hudBarre.clear();
  boss.raptors.forEach((raptor, rang) => {
    const cote = rang ? 1 : -1;
    const largeur = demi - 6;
    const debut = rang ? 6 : -demi;
    const vivant = raptor.pv > 0;
    fond.fillStyle(0x0b1411, 0.9).fillRect(debut - 8, -29, largeur + 16, 58);
    fond.lineStyle(2, vivant ? raptor.couleur : 0x3b3a3a, 1).strokeRect(debut - 8, -29, largeur + 16, 58);
    // Trois griffures ferment le coin extérieur du cadre.
    const coin = rang ? debut + largeur + 8 : debut - 8;
    for (let i = 0; i < 3; i++) fond.lineStyle(3, vivant ? raptor.couleur : 0x3b3a3a, 1).lineBetween(coin - cote * (6 + i * 7), -36, coin - cote * (i * 7 - 4), -20);
    barre.fillStyle(0x050908, 1).fillRect(debut, -9, largeur, 18);
    for (const [part, couleur] of [[raptor.pvAffiche / raptor.pvMax, 0xf0d2a0], [raptor.pv / raptor.pvMax, raptor.couleur]]) {
      const plein = Math.round((largeur - 4) * Math.max(0, Math.min(1, part)));
      barre.fillStyle(couleur, 1).fillRect(rang ? debut + 2 : debut + largeur - 2 - plein, -7, plein, 14);
    }
    const reste = Math.round((largeur - 4) * raptor.pv / raptor.pvMax);
    barre.fillStyle(0xffffff, 0.25).fillRect(rang ? debut + 2 : debut + largeur - 2 - reste, -7, reste, 4);
    raptor.nomHud.setPosition(debut + largeur / 2, -16).setAlpha(vivant ? 1 : 0.35);
  });
}

function preparerHudCouple(scene, boss) {
  // Remplace le nom unique par un nom au-dessus de chaque barre.
  boss.hudCouple = true;
  boss.hudNom.setVisible(false);
  for (const raptor of boss.raptors) {
    raptor.nomHud = scene.add.text(0, -16, raptor.nom.toUpperCase(), { font: '24px "Jersey 10", monospace', color: raptor.femelle ? "#ffb0a4" : "#ffd79a", stroke: "#0b1411", strokeThickness: 4 }).setOrigin(0.5);
    boss.hud.add(raptor.nomHud);
  }
  boss.vueCompensee = null;
  adapterHudBoss(scene);
  boss.hud.setVisible(true).setAlpha(0);
  scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 500 });
}

function cadrerNid(scene, boss, cote = 0.55, lenteur = 130) {
  // Garde le joueur et le centre du nid dans l’image, sans montrer le vide autour de la forêt.
  const { x, y } = boss.arene;
  const { width, height } = scene.scale;
  const zoom = boss.vueLarge;
  const limite = (valeur, maximum) => Math.max(-maximum, Math.min(maximum, valeur));
  const largeur = Math.max(0, 1380 - width / 2 / zoom);
  const hauteur = Math.max(0, 1080 - height / 2 / zoom);
  boss.cadre = {
    x: x + limite((scene.joueur.x - x) * cote, largeur), y: y + limite((scene.joueur.y - y) * Math.min(1, cote + 0.15), hauteur), lenteur, zoom,
  };
}

function vueDuNid(scene, largeurVoulue) {
  // Recule la caméra sur un petit écran pour montrer assez de place autour du joueur.
  const { width, height } = scene.scale;
  return Math.max(0.55, Math.min(1, width / largeurVoulue, height / (largeurVoulue * 0.56)));
}

function cacherJeuDerriereFilm(scene, boss) {
  // Un film ou une carte de titre couvre tout l’écran : dessiner le jeu derrière ralentirait pour rien.
  const film = boss.cine && (boss.etat !== "arrivee" || boss.etatTemps >= NID_ENTREE.noir);
  const carte = boss.carte && !boss.carte.ouverte && Number(boss.carte.toile.style.opacity || 1) === 1;
  scene.cameras.main.setVisible(!film && !carte);
}

function avancerPredateur(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, puis ses effets, et dessine le tout.
  if (!boss.branche) brancherPredateur(scene, boss);
  delta = Math.min(delta, 50);
  // Arrêt sur image : à l’impact, tout se fige un instant.
  if (boss.gel > 0) {
    boss.gel -= delta;
    delta = 0;
  }
  if (scene.tempsFige && !boss.cinematique && boss.etat !== "arrivee") delta = 0;
  delta = ralentirCombat(boss, delta);
  annoncerMortPredateur(scene, boss);
  boss.age += delta;
  boss.etatTemps += delta;
  for (const bete of boss.raptors) {
    bete.impactTemps = Math.max(0, (bete.impactTemps || 0) - delta);
    bete.pvAffiche = Math.max(bete.pv, bete.pvAffiche - 480 * delta / 1000);
  }
  boss.impactTemps = Math.max(0, (boss.impactTemps || 0) - delta);
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 900 * delta / 1000);
  const pvAvant = scene.joueur.pv;
  PREDATEUR_ETAPES[boss.etat](scene, boss, delta, temps);
  if (!boss.active) return false;
  cacherJeuDerriereFilm(scene, boss);
  animerNid(scene, boss, delta);
  animerAmbiance(scene, boss, delta);
  effacerReflets(boss, delta);
  avancerOndesNid(boss, delta);
  avancerEclats(scene, boss, delta);
  avancerGrains(boss, delta);
  boss.calqueLames.clear();
  avancerTranches(boss, delta);
  dessinerEcranAnubis(scene, boss, delta);
  if (boss.hud) dessinerBarreBoss(boss);
  return scene.joueur.pv !== pvAvant;
}

function brancherPredateur(scene, boss) {
  // Réutilise la marionnette d’Anubis pour les moments où le joueur est projeté.
  brancherMarionnette(scene, boss);
}

function nettoyerPredateur(scene, boss) {
  // Libère tout ce que terminerBoss ne connaît pas, puis rend la caméra et le terrain au joueur.
  rearmerJoueur(boss);
  for (const eclat of boss.eclats) eclat.objet.destroy();
  effacerReflets(boss, 9999);
  for (const raptor of boss.raptors) {
    exposer(scene, raptor, false);
    raptor.image.destroy();
    raptor.destroy();
  }
  exposer(scene, boss, false);
  boss.pattes.destroy();
  for (const nom of ["voile", "ecran", "air", "calqueGrains", "calqueLames"]) boss[nom].destroy();
  for (const rocher of boss.colosse.rochers) dissiperEffet(scene, rocher.image, 700);
  boss.colosse.bete.image.destroy();
  boss.colosse.fond.destroy();
  scene.events.off("shutdown", boss.rendreImages);
  boss.rendreImages();
  for (const reste of [boss.tranchee, ...boss.mains]) dissiperEffet(scene, reste, 900);
  for (const objet of [...boss.arene.images, ...boss.arene.plantes.map((plante) => plante.objet)]) dissiperEffet(scene, objet, 700);
  for (const { image } of boss.arene.volantes) image.destroy();
  boss.arene = null;
  retirerCarteAnubis(boss);
  retirerCineAnubis(boss);
  boss.marionnette = null;
  boss.cinematique = false;
  document.getElementById("partie").classList.remove("cinematique");
  scene.prairie.setVisible(true);
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
  scene.cameras.main.setZoom(1);
  compenserRecul(scene, boss);
}

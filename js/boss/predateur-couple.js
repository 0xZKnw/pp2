// Phase 1 du Prédateur : Ronce et Cendre, deux raptors qui chassent ensemble.
// Chaque attaque est une partition : une liste de gestes par raptor, calculés pour tomber juste l’un avec l’autre.
// Case des dessins, puis leurs cinq directions, de face vers de dos. RAPTOR_DESSINS donne les images de chaque geste.
const RAPTOR_CASE = { sol: 185 / 260, taille: [400, 260], echelle: 2, vues: { "-2": "haut", "-1": "haut_cote", 0: "cote", 1: "bas_cote", 2: "bas" }, foulees: ["court", "rue", "trotte"] };
// Durée de chaque geste en millisecondes, puis lecture en boucle.
const RAPTOR_GESTES = {
  court: [430, true], rue: [300, true], menace: [1500, true], bond: [480], griffe: [480], cri: [1150],
  sonne: [1150, true], trotte: [760, true], freine: [400], elance: [260], releve: [460], faiblit: [330], mort: [1640],
  atterrit: [240], // Il amortit la fin d’un bond.
  tasse: [260], // Le début de l’élan, sans la poussée : il précède un saut.
  // Les gestes du deuil n’existent que de profil : les deux premiers pour Ronce, les trois autres pour Cendre.
  secoue: [780, true], laboure: [640, true], couche: [900], veille: [1900, true], dresse: [1150],
};
// Entre deux gestes très différents, un court mouvement évite le saut d’image.
const RAPTOR_LIAISONS = {
  "rue>menace": "freine", "rue>sonne": "freine", "rue>trotte": "freine", "court>menace": "freine", "court>sonne": "freine", "sonne>menace": "releve", "sonne>cri": "releve",
  "freine>sonne": "faiblit", "menace>sonne": "faiblit", "cri>sonne": "faiblit", "griffe>sonne": "faiblit", "bond>sonne": "faiblit", "trotte>sonne": "faiblit",
};
// Ces gestes ne sont jamais coupés net : avant une pose calme ou une course, leur fin passe en accéléré.
const RAPTOR_FINIR = { gestes: ["releve", "bond", "cri"], avant: ["menace", "trotte", "court", "cri", "tasse"], vitesse: 2.6 };
const RAPTOR_VIRAGE = 13; // Vitesse à laquelle le corps tourne, en radians par seconde.
const COUPLE_CYCLE = ["ronde", "ciseaux", "catapulte", "croisee", "embuscade", "tenaille", "bonds"];
const RUEE_LARGEUR = 60; // Demi-largeur du couloir qui blesse, en pixels.
const COUPLE_BARRES = 145; // Hauteur prise à l’écran par les deux barres de vie, avec un peu de marge.
const RUEE_ANNONCE = 700; // Les griffures au sol préviennent pendant cette durée avant une ruée.
const RUEE_MINIMUM = 640; // Même en furie, l’annonce ne descend pas en dessous.
const CATAPULTE = { suit: 480, fige: 560, chute: 140, rayon: 118, hauteur: 980, dos: 104, appel: 0.64, perche: 160 }; // Il saute sur le dos de l’autre, s’y tasse, puis est projeté. Il suit le joueur, puis sa zone se fige : on a le temps d’en sortir en marchant.
const COUPLE_REBOND = 230; // Distance entre le point du choc et chacun d’eux, une fois renvoyés en arrière.
const COUPLE_CHOC = 3200; // Durée où ils restent sonnés après s’être percutés, en millisecondes.

function plancheRaptor(raptor) {
  // Donne le nom des planches de ce raptor.
  return raptor.femelle ? "raptor-cendre-pixel" : "raptor-ronce-pixel";
}

function dessinsRaptor(raptor, geste) {
  // Donne les dessins d’un geste dans la direction du raptor. Certains gestes n’existent que de profil.
  const directions = RAPTOR_DESSINS[plancheRaptor(raptor)];
  // Se tasser, c’est le début de l’élan.
  if (geste === "tasse") return dessinsRaptor(raptor, "elance").slice(0, 7);
  return directions[raptor.vue?.nom || "cote"][geste] || directions.cote[geste];
}

function dureeGesteRaptor(geste) {
  // Donne la durée d’un geste et s’il se répète.
  const [duree, boucle] = RAPTOR_GESTES[geste];
  return [duree, Boolean(boucle)];
}

function creerRaptor(scene, femelle, x, y) {
  // Crée un raptor : un corps invisible pour les coups, et son dessin.
  const raptor = scene.add.rectangle(x, y, 250, 130).setVisible(false);
  const pv = viePredateur(scene, "raptor");
  Object.assign(raptor, {
    predateur: true, raptor: true, estBoss: true, phase2: true, solide: false, etat: "combat", femelle, nom: femelle ? "Cendre" : "Ronce",
    couleur: femelle ? 0xd8343e : 0xe0863a, pv, pvMax: pv, pvAffiche: pv,
    prochainSonImpact: 0, prochaineSecousse: 0, angle_: femelle ? Math.PI : 0, geste: "menace", voulu: "menace", gesteTemps: 0, saut: 0, partition: [],
  });
  const { sol, echelle } = RAPTOR_CASE;
  raptor.image = scene.add.image(x, y, "").setOrigin(0.5, sol).setScale(echelle);
  poserImage(raptor.image, plancheRaptor(raptor), dessinsRaptor(raptor, "menace")[0]);
  return raptor;
}

function jouerGeste(raptor, geste, delta) {
  // Fait avancer un geste. Quand il change, un ou deux courts mouvements de liaison passent d’abord s’il en faut.
  if (raptor.voulu !== geste) {
    raptor.voulu = geste;
    raptor.finit = raptor.geste !== geste && RAPTOR_FINIR.gestes.includes(raptor.geste) && RAPTOR_FINIR.avant.includes(geste);
    if (!raptor.finit) return changerGesteRaptor(raptor, liaisonRaptor(raptor, geste));
  }
  raptor.gesteTemps += delta * (raptor.finit ? RAPTOR_FINIR.vitesse : 1);
  if (raptor.geste === geste || raptor.gesteTemps < RAPTOR_GESTES[raptor.geste][0]) return;
  changerGesteRaptor(raptor, liaisonRaptor(raptor, geste));
}

function liaisonRaptor(raptor, geste) {
  // Donne le court mouvement à jouer avant ce geste, ou le geste lui-même. Après un bond, il amortit sa chute.
  if (raptor.geste === "bond" && ["menace", "trotte", "court"].includes(geste)) return "atterrit";
  return RAPTOR_LIAISONS[raptor.geste + ">" + geste] || geste;
}

function changerGesteRaptor(raptor, geste) {
  // D’une foulée à l’autre, la même patte reste devant. Les autres gestes partent de leur premier dessin.
  const suit = RAPTOR_CASE.foulees.includes(raptor.geste) && RAPTOR_CASE.foulees.includes(geste);
  raptor.gesteTemps = suit ? raptor.gesteTemps / RAPTOR_GESTES[raptor.geste][0] * RAPTOR_GESTES[geste][0] : 0;
  raptor.geste = geste;
  raptor.finit = false;
}

function tournerRaptor(raptor, delta) {
  // Le corps pivote en passant par les vues intermédiaires, au lieu de se retourner d’un coup. Quand il surgit des feuilles, il est déjà tourné dans sa course.
  if (raptor.angleVu === undefined || raptor.cache || raptor.jour === 0) return raptor.angleVu = raptor.angle_;
  const ecart = Phaser.Math.Angle.Wrap(raptor.angle_ - raptor.angleVu);
  const pas = RAPTOR_VIRAGE * delta / 1000;
  raptor.angleVu = Phaser.Math.Angle.Wrap(raptor.angleVu + Math.max(-pas, Math.min(pas, ecart)));
}

function dessinerRaptor(scene, boss, raptor, delta) {
  // Pose le dessin et l’ombre du raptor. Il passe devant ou derrière le joueur selon sa place au sol.
  const { image } = raptor;
  image.setVisible(!raptor.cache);
  tournerRaptor(raptor, delta);
  // En sortant des feuilles, il se dégage de l’ombre au lieu d’apparaître d’un bloc.
  raptor.jour = raptor.cache ? 0 : Math.min(1, (raptor.jour ?? 1) + delta / 110);
  if (raptor.cache) return;
  image.setAlpha(raptor.jour);
  // La vue ne change qu’après quelques degrés : elle ne tremble pas entre deux dessins.
  if (!raptor.vue || Math.abs(Phaser.Math.Angle.Wrap(raptor.angleVu - raptor.vue.angle)) > 0.07) raptor.vue = { angle: raptor.angleVu, ...vueRaptor(raptor.angleVu) };
  poserImage(image, plancheRaptor(raptor), choisirDessinRaptor(raptor));
  let x = raptor.x;
  if (raptor.impactTemps > 0) x += raptor.impactX * 9 * Math.sin(raptor.impactTemps / BOSS_REACTION_DUREE * Math.PI);
  const sol = raptor.y + RAPTOR_PIEDS;
  image.setPosition(Math.round(x), Math.round(sol - raptor.saut)).setFlipX(raptor.vue.retourne);
  couperSousFeuilles(boss, image);
  const devant = sol > scene.joueur.y + 40;
  ajusterProfondeur(image, raptor.geste === "mort" ? -0.85 : (devant ? 3.2 : -0.6) + (raptor.partition[0]?.perche ? 0.05 : 0));
  const travers = Math.abs(Math.cos(raptor.angleVu));
  const taille = Math.max(0.4, 1 - raptor.saut / 420);
  boss.ombre.fillStyle(0x040706, 0.42 * taille);
  remplirOvale(boss.ombre, x, sol, (210 + 120 * travers) * taille, (74 - 22 * travers) * taille);
  if (raptor.regard) dessinerRegardCendre(boss);
}

function vueRaptor(angle) {
  // Choisit une des cinq directions, comme pour le joueur. Vers la gauche, le dessin est retourné.
  const degres = Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle))) * 180 / Math.PI;
  return { nom: RAPTOR_CASE.vues[Math.round(degres / 45)], retourne: Math.cos(angle) < 0 };
}

function choisirDessinRaptor(raptor) {
  // Donne le numéro du dessin à montrer selon le temps passé dans le geste.
  const dessins = dessinsRaptor(raptor, raptor.geste);
  const [duree, boucle] = dureeGesteRaptor(raptor.geste);
  const rang = Math.floor(raptor.gesteTemps / duree * dessins.length);
  return raptor.dessin = dessins[boucle ? rang % dessins.length : Math.min(dessins.length - 1, rang)];
}

function laisserReflet(scene, boss, raptor, delta) {
  // Laisse derrière une course des copies pâles du raptor, qui s’effacent vite.
  raptor.trainee = (raptor.trainee || 0) - delta;
  if (raptor.trainee > 0 || delta <= 0) return;
  raptor.trainee = 46;
  const { image } = raptor;
  const copie = scene.add.image(image.x, image.y, image.texture.key, image.frame.name).setOrigin(image.originX, image.originY).setScale(image.scaleX).setFlipX(image.flipX).setDepth(-0.86).setAlpha(0.42);
  boss.trainees.push(copie);
}

function enfoncerRaptor(scene, boss, raptor, vx, vy) {
  // Le raptor disparaît dans les feuilles. Une copie finit sa course sous la végétation, pour que sa queue ne s’efface pas d’un coup.
  const { image } = raptor;
  raptor.cache = true;
  const copie = scene.add.image(image.x, image.y, image.texture.key, image.frame.name).setOrigin(image.originX, image.originY).setScale(image.scaleX).setFlipX(image.flipX).setDepth(raptor.y < boss.arene.y ? -1.3 : 3.2);
  // Images de sa course, dans la même direction.
  const [duree] = RAPTOR_GESTES.rue;
  const course = dessinsRaptor(raptor, "rue");
  copie.fuite = { vx, vy, age: 0, planche: plancheRaptor(raptor), image: (age) => course[Math.floor(age / duree * course.length) % course.length] };
  boss.trainees.push(copie);
}

function couperSousFeuilles(boss, image) {
  // Au bord du bas, les feuilles recouvrent la bête : on ne dessine rien de ce qui dépasserait derrière elles.
  const { arene } = boss;
  const { sol, taille, echelle } = RAPTOR_CASE;
  const bas = Math.sqrt(Math.max(0.05, 1 - ((image.x - arene.x) / NID.x) ** 2));
  const reste = (arene.y + (NID.y + 150) * bas - image.y) / echelle;
  const [largeur, hauteur] = taille;
  const visible = Math.round(sol * hauteur + reste);
  if (image.y < arene.y || visible >= hauteur) return image.setCrop();
  image.setCrop(0, 0, largeur, Math.max(0, visible));
}

function effacerReflets(boss, delta) {
  // Fait pâlir les copies laissées par les courses. Celles qui s’enfuient continuent leur chemin.
  boss.trainees = boss.trainees.filter((copie) => {
    const { fuite } = copie;
    if (fuite) {
      fuite.age += delta;
      copie.setPosition(copie.x + fuite.vx * delta / 1000, copie.y + fuite.vy * delta / 1000);
      poserImage(copie, fuite.planche, fuite.image(fuite.age));
      couperSousFeuilles(boss, copie);
    }
    copie.setAlpha(copie.alpha - delta / (fuite ? 210 : 620));
    if (copie.alpha > 0.02) return true;
    copie.destroy();
    return false;
  });
}

function commencerCouple(scene, boss) {
  // Le couple se met en garde et le combat commence.
  changerEtatPredateur(scene, boss, "couple", false);
  for (const raptor of boss.raptors) exposer(scene, raptor, true);
  boss.rang = 0;
  boss.repos = 900;
  boss.vueLarge = vueDuNid(scene, 1500);
}

function exposerCouple(scene, boss) {
  // Un raptor qu’on voit se frappe toujours. Seuls ceux cachés dans les feuilles ou envolés sont hors de portée.
  // On le revérifie à chaque image : un choc qui coupe une attaque ne peut plus les laisser invincibles.
  for (const raptor of boss.raptors) exposer(scene, raptor, !raptor.cache && !["plonger", "catapulter"].includes(raptor.partition[0]?.type));
}

function furieCouple(boss) {
  // Sous la moitié de leur vie totale, ils enchaînent plus vite.
  return boss.pv <= boss.pvMax / 2;
}

function avancerCouple(scene, boss, delta, temps) {
  // Joue la partition en cours. Entre deux attaques, le couple souffle : c’est le moment de frapper.
  cadrerNid(scene, boss);
  degagerCouple(scene, boss, delta);
  boss.voileOpacite = Math.max(0, boss.voileOpacite - delta / 900);
  let fini = true;
  for (const raptor of boss.raptors) avancerPartition(scene, boss, raptor, delta, temps);
  verifierCollision(scene, boss);
  exposerCouple(scene, boss);
  for (const raptor of boss.raptors) if (raptor.partition.length) fini = false;
  if (boss.etat !== "couple") return;
  for (const raptor of boss.raptors) dessinerRaptor(scene, boss, raptor, delta);
  if (!fini) return;
  boss.repos -= delta;
  if (boss.repos > 0) return;
  if (furieCouple(boss) && !boss.furieVue) return hurlerEnsemble(scene, boss);
  const type = choisirFigure(COUPLE_CYCLE, boss.rang, boss.figures);
  // À chaque nouvelle attaque, ils échangent leurs rôles : on ne sait jamais lequel mord en premier.
  const [a, b] = boss.rang % 2 ? [boss.raptors[1], boss.raptors[0]] : boss.raptors;
  boss.rang++;
  COUPLE_ATTAQUES[type](scene, boss, a, b, furieCouple(boss) ? 0.8 : 1);
  // Ils finissent côte à côte, essoufflés.
  const pause = furieCouple(boss) ? 1500 : 2000;
  a.partition.push({ type: "souffler", duree: pause });
  b.partition.push({ type: "souffler", duree: pause });
  boss.repos = 120;
}

function degagerCouple(scene, boss, delta) {
  // Un raptor en haut du nid serait caché par les barres de vie : la caméra monte un peu, et recule si le joueur est loin en bas.
  const { arene, cadre, vueLarge } = boss;
  const { height } = scene.scale;
  const perche = (raptor) => raptor.partition?.[0]?.perche && raptor.saut < 130;
  const visibles = boss.raptors.filter((raptor) => !raptor.cache && (!raptor.saut || perche(raptor)));
  const haut = Math.min(...visibles.map((raptor) => raptor.y - 150 - (raptor.saut || 0)), scene.joueur.y - 150);
  const bas = scene.joueur.y + 130;
  const zoom = Math.max(0.84 * vueLarge, Math.min(vueLarge, (height - COUPLE_BARRES) / (bas - haut)));
  const plafond = haut + (height / 2 - COUPLE_BARRES) / zoom;
  const monte = Math.min(0, Math.max(plafond, bas - height / 2 / zoom) - cadre.y);
  boss.regard ??= { y: 0, zoom: vueLarge };
  const suivi = 1 - Math.exp(-delta / 230);
  boss.regard.y += (monte - boss.regard.y) * suivi;
  boss.regard.zoom += (zoom - boss.regard.zoom) * suivi;
  // Jamais plus haut que la forêt dessinée.
  cadre.y = Math.max(arene.y - 1080 + height / 2 / boss.regard.zoom, cadre.y + boss.regard.y);
  cadre.zoom = boss.regard.zoom;
}

function hurlerEnsemble(scene, boss) {
  // À la moitié de leur vie, ils se répondent et toute la forêt tremble. L’embuscade suit toujours ce cri.
  boss.furieVue = true;
  boss.figures.sac = ["embuscade", ...COUPLE_CYCLE.filter((nom) => nom !== "embuscade").sort(() => Math.random() - 0.5)];
  boss.rang = COUPLE_CYCLE.length;
  boss.raptors.forEach((raptor, i) => raptor.partition.push({ type: "attendre", duree: 1 + 420 * i }, { type: "crier", duree: 1500 - 420 * i }));
  boss.eclair = 0.4;
  boss.eclairCouleur = 0xc01822;
  scene.cameras.main.shake(900, 0.009);
  for (const plante of boss.arene.plantes) plante.agite = 1.2;
  for (const raptor of boss.raptors) ondeAnubis(boss, raptor.x, raptor.y, 620, 900, raptor.couleur);
}

function glisserDansFeuilles(scene, boss, raptor, note, delta) {
  // Une vague de feuilles part de l’endroit où il a plongé et s’arrête là où il va surgir. Renvoie l’endroit où il est.
  const chemin = Phaser.Math.Angle.Wrap(note.angle - raptor.cachette);
  const ici = raptor.cachette + chemin * adoucir(Math.min(1, note.temps / (0.85 * note.attente)));
  if (note.temps <= delta) scene.sonCombat?.(sonFeuilles(raptor.cachette), 1.1);
  const place = placerSurNid(boss.arene, ici, 1.05);
  if (Math.random() < delta / 60) arracherFeuilles(boss, place.x, place.y, 3, 130);
  return ici;
}

function verifierCollision(scene, boss) {
  // Deux ruées face à face, un joueur qui s’écarte : ils se percutent et restent sonnés tous les deux.
  const [a, b] = boss.raptors;
  const [na, nb] = [a.partition[0], b.partition[0]];
  if (!na?.lance || !nb?.lance || na.touche || nb.touche) return;
  if (Math.hypot(a.x - b.x, a.y - b.y) > 170 || Math.cos(a.angle_ - b.angle_) > -0.4) return;
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2;
  // Le choc les renvoie en arrière, face à face : leurs têtes se touchent presque, leurs corps ne se mélangent pas.
  const axe = Math.atan2(Math.sin(a.angle_) - Math.sin(b.angle_), Math.cos(a.angle_) - Math.cos(b.angle_));
  const dx = Math.cos(axe) * COUPLE_REBOND;
  const dy = Math.sin(axe) * COUPLE_REBOND;
  const placeA = garderDansNid(boss.arene, x - dx, y - dy, 70);
  const placeB = garderDansNid(boss.arene, placeA.x + 2 * dx, placeA.y + 2 * dy, 70);
  for (const [raptor, recul, angle] of [[a, placeA, axe], [b, placeB, axe + Math.PI]]) {
    raptor.saut = 0;
    raptor.angle_ = angle;
    raptor.partition = [{ type: "souffler", duree: COUPLE_CHOC, recul }];
  }
  boss.gel = 130;
  boss.eclair = 0.4;
  boss.eclairCouleur = 0xfff0dc;
  scene.cameras.main.shake(420, 0.018);
  scene.sonCombat?.("predateurHeurt");
  ondeAnubis(boss, x, y + 30, 380, 480, 0xffe2a8);
  semerGrains(boss, x, y, 44, { couleurs: [0xffffff, 0xffe2a8, ...PREDATEUR_SANG], force: 420, gravite: 420, duree: 760 });
}

function toucherCourse(scene, boss, raptor, note, avant, largeur, degats, temps) {
  // Blesse le joueur pris dans une course, ou juge son esquive quand la bête l’a dépassé.
  if (!note.touche && distanceCourseRaptor(scene.joueur, avant, raptor) < largeur) note.touche = blesserParPredateur(scene, boss, degats, avant.x, avant.y, temps);
  return surveillerCourse(scene, boss, note, raptor, Math.cos(raptor.angle_), Math.sin(raptor.angle_), largeur);
}

function placeACote(boss, raptor, x, y, distance) {
  // Donne une place libre sur le côté d’un point : Ronce à gauche, Cendre à droite, ou l’inverse si les feuilles gênent.
  const cote = raptor.femelle ? 1 : -1;
  const [ici, autre] = [cote, -cote].map((sens) => garderDansNid(boss.arene, x + sens * distance, y - distance * 0.3, 70));
  return Math.abs(ici.x - x) > distance * 0.75 ? ici : autre;
}

function autourDuJoueur(scene, boss, angle, distance) {
  // Donne un point à cette distance du joueur, sans sortir du nid.
  const { x, y } = scene.joueur;
  return garderDansNid(boss.arene, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.8, 70);
}

function placeLibre(scene, boss, raptor, place) {
  // Près des feuilles, leurs deux places se touchent parfois : il tourne alors autour du joueur jusqu’à en trouver une libre.
  const autre = boss.raptors.find((voisin) => voisin !== raptor);
  const note = autre.partition[0];
  const prise = note?.type === "rejoindre" && note.but ? note.but : autre;
  const dx = place.x - scene.joueur.x;
  const dy = place.y - scene.joueur.y;
  for (const tour of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) {
    const essai = tour ? garderDansNid(boss.arene, scene.joueur.x + dx * Math.cos(tour) - dy * Math.sin(tour), scene.joueur.y + dx * Math.sin(tour) + dy * Math.cos(tour), 70) : place;
    if (Math.hypot(essai.x - prise.x, essai.y - prise.y) > 190 && Math.hypot(essai.x - scene.joueur.x, essai.y - scene.joueur.y) > 170) return essai;
  }
  return place;
}

function eloignerDuCompagnon(boss, raptor, place, distance) {
  // Repousse une place trop proche de l’autre raptor, sans sortir du nid.
  const autre = boss.raptors.find((voisin) => voisin !== raptor);
  const dx = place.x - autre.x;
  const dy = place.y - autre.y;
  const ecart = Math.hypot(dx, dy);
  if (ecart >= distance) return place;
  // Exactement au même endroit, chacun part de son côté.
  const [vx, vy] = ecart < 4 ? [raptor.femelle ? 1 : -1, 0] : [dx / ecart, dy / ecart];
  return garderDansNid(boss.arene, autre.x + vx * distance, autre.y + vy * distance, 70);
}

function ecartArrivee(boss, raptor, note) {
  // Si l’autre fonce vers le même endroit, donne de combien celui-ci dérape à la fin de sa course.
  const autre = boss.raptors.find((voisin) => voisin !== raptor).partition[0];
  if (autre?.type !== "ruer" || !autre.but || Math.hypot(autre.but.x - note.but.x, autre.but.y - note.but.y) > 170) return null;
  const angle = Math.atan2(note.but.y - note.y, note.but.x - note.x) + Math.PI / 2;
  const places = [1, -1].map((sens) => garderDansNid(boss.arene, note.but.x + sens * 180 * Math.cos(angle), note.but.y + sens * 180 * Math.sin(angle), 70));
  const loin = (place) => Math.hypot(place.x - autre.but.x, place.y - autre.but.y);
  const place = loin(places[0]) > loin(places[1]) ? places[0] : places[1];
  return { x: place.x - note.but.x, y: place.y - note.but.y };
}

function ecarterDuCompagnon(scene, boss, raptor, angle, delta) {
  // Pendant la ronde, celui qui rattrape l’autre ralentit et l’autre allonge le pas : le joueur reste pris entre eux deux.
  const autre = boss.raptors.find((voisin) => voisin !== raptor);
  const ecart = Phaser.Math.Angle.Wrap(angle - Math.atan2(autre.y - scene.joueur.y, autre.x - scene.joueur.x));
  const manque = Math.max(0, 1.9 - Math.abs(ecart));
  // S’ils sont exactement au même endroit, chacun part de son côté.
  const sens = Math.abs(ecart) < 0.05 ? (raptor.femelle ? 1 : -1) : Math.sign(ecart);
  return sens * Math.min(1.5, 2.4 * manque) * delta / 1000;
}

function traverser(scene, boss, raptor, elan = 380) {
  // Vise le joueur et continue derrière lui, sans sortir du nid.
  const angle = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
  return garderDansNid(boss.arene, scene.joueur.x + Math.cos(angle) * elan, scene.joueur.y + Math.sin(angle) * elan * 0.8, 60);
}

function placesCiseaux() {
  // Tire au hasard les trois passages. place vaut -1 si l’on est sûr au-dessus du joueur, 1 en dessous, 0 sur lui.
  // Jamais deux fois la même place de suite, et une seule fois sur le joueur : rester immobile ne suffit pas.
  const places = [];
  while (places.length < 3) {
    const place = Math.floor(Math.random() * 3) - 1;
    if (places.some((autre) => autre.place === 0 && place === 0) || places[places.length - 1]?.place === place) continue;
    places.push({ place, ecart: Math.round(105 + 60 * Math.random()) });
  }
  return places;
}

function milieuCiseaux(arene, y, place, ecart) {
  // Donne la hauteur du passage sûr. Près des feuilles, il se met toujours du côté du milieu du nid.
  const milieu = y + place * ecart;
  if (place && Math.abs(milieu - arene.y) > 240) return y - Math.sign(y - arene.y) * ecart;
  return Math.max(arene.y - 240, Math.min(arene.y + 240, milieu));
}

const COUPLE_ATTAQUES = {
  ronde(scene, boss, a, b, rythme) {
    // Ils tournent autour du joueur, face à face. L’un fonce, l’autre continue de tourner, puis ils échangent.
    const depart = Math.atan2(a.y - scene.joueur.y, a.x - scene.joueur.x);
    const commun = { rayon: 390, sens: boss.rang % 2 ? 1 : -1, vitesse: 1.9 / rythme };
    a.partition.push({ type: "cercler", duree: 1500 * rythme, angle: depart, ...commun });
    b.partition.push({ type: "cercler", duree: 1500 * rythme, angle: depart + Math.PI, ...commun });
    for (let i = 0; i < 4; i++) {
      const [chasseur, guetteur] = i % 2 ? [b, a] : [a, b];
      chasseur.partition.push({ type: "ruer", annonce: annonceRuee(rythme), duree: 560 * rythme });
      guetteur.partition.push({ type: "cercler", duree: annonceRuee(rythme) + 560 * rythme, ...commun });
    }
    // Final : tous les deux en même temps, depuis deux côtés opposés.
    a.partition.push({ type: "cercler", duree: 700 * rythme, ...commun }, { type: "ruer", annonce: annonceRuee(rythme), duree: 520 * rythme, cri: true });
    b.partition.push({ type: "cercler", duree: 700 * rythme, ...commun }, { type: "ruer", annonce: annonceRuee(rythme), duree: 520 * rythme });
  },
  croisee(scene, boss, a, b, rythme) {
    // Ils se croisent en X sur le joueur, puis en croix, puis encore en X, de plus en plus vite.
    [[-2.36, -0.78], [0, 1.57], [-0.78, -2.36]].forEach(([angleA, angleB], i) => {
      const annonce = annonceRuee(rythme, 160 - 110 * i);
      const place = { type: "rejoindre", duree: (i ? 620 : 900) * rythme };
      a.partition.push({ ...place, vers: () => autourDuJoueur(scene, boss, angleA, 430) }, { type: "ruer", annonce, duree: (560 - 50 * i) * rythme, cri: i === 0 });
      b.partition.push({ ...place, vers: () => autourDuJoueur(scene, boss, angleB, 430) }, { type: "ruer", annonce, duree: (560 - 50 * i) * rythme });
    });
  },
  tenaille(scene, boss, a, b, rythme) {
    // L’un attaque de face pour occuper le joueur. L’autre se glisse dans son dos et bondit.
    for (let i = 0; i < 3; i++) {
      const [face, dos] = i % 2 ? [b, a] : [a, b];
      const angle = () => Math.atan2(face.y - scene.joueur.y, face.x - scene.joueur.x);
      face.partition.push({ type: "rejoindre", duree: 720 * rythme, vers: () => autourDuJoueur(scene, boss, angle(), 230) }, { type: "griffer", annonce: 780, duree: 520 * rythme }, { type: "attendre", duree: 420 * rythme });
      dos.partition.push({ type: "rejoindre", duree: 900 * rythme, vers: () => autourDuJoueur(scene, boss, angle() + Math.PI, 400) }, { type: "bondir", annonce: 560, duree: 300 }, { type: "attendre", duree: 180 * rythme });
    }
  },
  ciseaux(scene, boss, a, b, rythme) {
    // Ils balaient le nid sur deux lignes tirées au hasard, du même côté ou face à face. Le passage sûr change à chaque fois.
    const { arene } = boss;
    const bord = (sens, y) => ({ x: arene.x + sens * 0.88 * NID.x * Math.sqrt(1 - Math.min(0.9, (y - arene.y) / NID.y) ** 2), y });
    let coteA = scene.joueur.x < arene.x ? 1 : -1;
    let coteB = Math.random() < 0.5 ? coteA : -coteA;
    placesCiseaux().forEach(({ place, ecart }, i) => {
      const passage = {};
      const milieu = () => passage.milieu ??= milieuCiseaux(arene, scene.joueur.y, place, ecart);
      const rejoindre = { type: "rejoindre", duree: (i ? 420 : 1000) * rythme };
      const ruer = { type: "ruer", annonce: annonceRuee(rythme, 60), duree: 900 * rythme, droite: true };
      const [departA, departB] = [coteA, coteB];
      a.partition.push({ ...rejoindre, vers: () => bord(departA, milieu() - ecart) }, { ...ruer, vers: () => bord(-departA, a.y) });
      b.partition.push({ ...rejoindre, vers: () => bord(departB, milieu() + ecart) }, { ...ruer, vers: () => bord(-departB, b.y) });
      coteA = -coteA;
      coteB = -coteB;
    });
  },
  catapulte(scene, boss, a, b, rythme) {
    // L’un court sur le dos de l’autre, qui le projette dans les airs. Pendant qu’il retombe, le second fonce.
    const { suit, fige, chute, perche } = CATAPULTE;
    const vol = suit * rythme + fige + chute;
    // Sa course jusqu’au dos de l’autre.
    const course = 560;
    for (let i = 0; i < 2; i++) {
      const [lance, appui] = i ? [b, a] : [a, b];
      lance.partition.push({ type: "rejoindre", duree: course * rythme, perche: true, vers: () => ({ x: appui.x, y: appui.y - 6 }) }, { type: "percher", duree: perche * rythme, perche: true }, { type: "catapulter", rythme, perche: true, final: i === 1 }, { type: "attendre", duree: 260 * rythme });
      appui.partition.push({ type: "attendre", duree: (course - 260) * rythme }, { type: "porter", rythme, duree: (360 + perche) * rythme }, { type: "ruer", annonce: RUEE_ANNONCE, duree: 520 * rythme }, { type: "attendre", duree: vol + 160 * rythme - RUEE_ANNONCE - 520 * rythme });
    }
  },
  embuscade(scene, boss, a, b, rythme) {
    // Ils plongent dans les feuilles et traversent le nid chacun leur tour. À la fin, ils surgissent face à face.
    const passage = { type: "surgir", attente: 420 * rythme, annonce: annonceRuee(rythme), course: 900 };
    const tour = passage.attente + passage.annonce + passage.course;
    const face = { angle: 2 * Math.PI * Math.random() };
    const seFaireFace = () => {
      // Chacun fait la moitié du chemin dans les feuilles pour se retrouver en face de l’autre.
      if (!face.choisie) face.angle = a.cachette + Phaser.Math.Angle.Wrap(b.cachette + Math.PI - a.cachette) / 2;
      face.choisie = true;
      return face.angle;
    };
    // Ce dernier tour est plus long : on voit les deux vagues de feuilles se mettre en place.
    const dernier = { ...passage, attente: 760 };
    a.partition.push({ type: "plonger", duree: 560 }, { ...passage }, { ...passage }, { ...passage });
    b.partition.push({ type: "plonger", duree: 560 }, { type: "guetter", duree: tour / 2 }, { ...passage }, { ...passage }, { type: "guetter", duree: tour / 2 });
    a.partition.push({ ...dernier, dernier: true, cri: true, cote: seFaireFace });
    b.partition.push({ ...dernier, dernier: true, cote: () => seFaireFace() + Math.PI });
  },
  bonds(scene, boss, a, b, rythme) {
    // Ils sautent chacun leur tour, en rythme. Le joueur ne doit jamais rester sur place.
    // En furie, le saut est plus vif mais l’annonce ne raccourcit pas : à l’arrêt, il faut 760 ms pour réagir et sortir du cercle.
    const annonce = Math.max(500, 460 * rythme);
    const duree = 290;
    a.partition.push({ type: "crier", duree: 800 * rythme });
    b.partition.push({ type: "attendre", duree: 800 * rythme + (annonce + duree + 60) / 2 });
    for (let i = 0; i < 3; i++) {
      a.partition.push({ type: "bondir", annonce, duree }, { type: "attendre", duree: 60 });
      // Le dernier se fait attendre : l’autre a fini, et celui-là demande le dash.
      if (i === 2) b.partition.push({ type: "attendre", duree: 500 });
      b.partition.push({ type: "bondir", annonce, duree, final: i === 2 }, { type: "attendre", duree: 60 });
    }
  },
};

function avancerPartition(scene, boss, raptor, delta, temps) {
  // Fait avancer le geste en tête de liste, puis passe au suivant.
  const note = raptor.partition[0];
  if (!note) {
    raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    return jouerGeste(raptor, "menace", delta);
  }
  if (note.temps === undefined) {
    note.temps = 0;
    note.x = raptor.x;
    note.y = raptor.y;
  }
  note.temps += delta;
  if (RAPTOR_NOTES[note.type](scene, boss, raptor, note, delta, temps)) {
    raptor.partition.shift();
    // Entre deux temps sur le dos de l’autre, il ne redescend pas au sol.
    if (!note.perche || !raptor.partition[0]?.perche) raptor.saut = 0;
  }
}

const RAPTOR_NOTES = {
  attendre(scene, boss, raptor, note, delta) {
    // Reste en garde, prêt à bondir. Collé à l’autre, il fait d’abord quelques pas de côté.
    const place = eloignerDuCompagnon(boss, raptor, raptor, 170);
    const loin = Math.hypot(place.x - raptor.x, place.y - raptor.y);
    if (loin > 6 && !boss.raptors.some((bete) => bete.partition[0]?.perche)) {
      const pas = Math.min(1, 0.55 * delta / loin);
      deplacerRaptor(scene, boss, raptor, raptor.x + (place.x - raptor.x) * pas, raptor.y + (place.y - raptor.y) * pas, delta);
      return note.temps >= note.duree;
    }
    raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    jouerGeste(raptor, "menace", delta);
    return note.temps >= note.duree;
  },
  souffler(scene, boss, raptor, note, delta) {
    // Reprend son souffle, tête basse. Il ne se défend pas. Après un choc, il glisse d’abord en arrière.
    if (note.temps - delta <= 0 && !note.recul) {
      // Si l’autre souffle déjà au même endroit, il se laisse tomber à côté de lui.
      const autre = boss.raptors.find((voisin) => voisin !== raptor);
      if (autre.partition[0]?.type === "souffler" && !autre.partition[0].recul && Math.hypot(autre.x - raptor.x, autre.y - raptor.y) < 200) note.recul = placeACote(boss, raptor, autre.x, autre.y, 280);
    }
    if (note.recul && note.temps < 500) {
      const elan = 1 - (1 - note.temps / 500) ** 3;
      raptor.setPosition(note.x + (note.recul.x - note.x) * elan, note.y + (note.recul.y - note.y) * elan);
      raptor.saut = 46 * Math.sin(Math.PI * Math.min(1, note.temps / 260));
    }
    jouerGeste(raptor, "sonne", delta);
    if (Math.random() < delta / 160) semerGrains(boss, raptor.x + Math.cos(raptor.angle_) * 170, raptor.y - 20, 1, { couleurs: [0xc4d8c4, 0x8fa89a], force: 40, duree: 600 });
    return note.temps >= note.duree;
  },
  crier(scene, boss, raptor, note, delta) {
    // Donne le signal à l’autre.
    if (note.temps - delta <= 0) scene.sonCombat?.(raptor.femelle ? "predateurCriCendre" : "predateurCri");
    raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    jouerGeste(raptor, "cri", delta * 1.3);
    return note.temps >= note.duree;
  },
  rejoindre(scene, boss, raptor, note, delta) {
    // Court jusqu’à sa place. Il contourne le joueur au lieu de lui passer dessus.
    if (!note.but) {
      note.but = note.perche ? note.vers() : placeLibre(scene, boss, raptor, note.vers());
      note.detour = detourRaptor(scene.joueur, note, note.but);
    }
    const p = Math.min(1, note.temps / note.duree);
    const doux = adoucir(p);
    const { joueur } = scene;
    const ecart = Math.sin(Math.PI * doux);
    let x = note.x + (note.but.x - note.x) * doux + note.detour.x * ecart;
    let y = note.y + (note.but.y - note.y) * doux + note.detour.y * ecart;
    const dx = x - joueur.x;
    const dy = y - joueur.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < 190 && p < 1) {
      x = joueur.x + dx / distance * 190;
      y = joueur.y + dy / distance * 190;
    }
    // Jamais de saut : au pire il allonge sa foulée.
    const loin = Math.hypot(x - raptor.x, y - raptor.y);
    const pas = Math.min(1, 2.8 * delta / Math.max(1, loin));
    if (note.perche && p > CATAPULTE.appel) {
      // Les derniers mètres se font d’un saut, jusque sur le dos de l’autre.
      const q = part(p, CATAPULTE.appel, 1);
      raptor.angle_ = Math.atan2(note.but.y - note.y, note.but.x - note.x);
      raptor.setPosition(raptor.x + (x - raptor.x) * pas, raptor.y + (y - raptor.y) * pas);
      raptor.saut = CATAPULTE.dos * q + 12 * Math.sin(Math.PI * q);
      jouerGeste(raptor, "bond", 0);
      raptor.gesteTemps = 90 + 300 * q;
    } else deplacerRaptor(scene, boss, raptor, raptor.x + (x - raptor.x) * pas, raptor.y + (y - raptor.y) * pas, delta);
    // L’attaque suivante part toujours de la place prévue, même s’il a dû faire un détour.
    return p === 1 && (pas === 1 || note.temps > note.duree + 400);
  },
  cercler(scene, boss, raptor, note, delta) {
    // Tourne autour du joueur comme un requin.
    if (note.angle === undefined) note.angle = Math.atan2(raptor.y - scene.joueur.y, raptor.x - scene.joueur.x);
    note.angle += note.sens * note.vitesse * delta / 1000 + ecarterDuCompagnon(scene, boss, raptor, note.angle, delta);
    const place = eloignerDuCompagnon(boss, raptor, autourDuJoueur(scene, boss, note.angle, note.rayon), 210);
    const suivi = 1 - Math.exp(-delta / 130);
    deplacerRaptor(scene, boss, raptor, raptor.x + (place.x - raptor.x) * suivi, raptor.y + (place.y - raptor.y) * suivi, delta);
    if (Math.random() < delta / 1400) scene.sonCombat?.("predateurGrogne", raptor.femelle ? 1.25 : 1);
    return note.temps >= note.duree;
  },
  ruer(scene, boss, raptor, note, delta, temps) {
    // Griffe le sol, puis fonce tout droit. La ligne visée ne bouge plus une fois tracée.
    if (!note.but) {
      note.but = note.vers ? note.vers() : traverser(scene, boss, raptor);
      note.ecart = ecartArrivee(boss, raptor, note);
      if (note.cri) scene.sonCombat?.(raptor.femelle ? "predateurCriCendre" : "predateurCri");
      else scene.sonCombat?.("predateurGrogne", raptor.femelle ? 1.25 : 1);
    }
    raptor.angle_ = Math.atan2(note.but.y - note.y, note.but.x - note.x);
    if (note.temps < note.annonce) {
      jouerGeste(raptor, note.temps < note.annonce - RAPTOR_GESTES.elance[0] ? "menace" : "elance", delta);
      dessinerCouloirGriffes(boss, note, raptor.couleur, note.temps / note.annonce);
      // Il recule d’un pas avant de partir.
      const recul = 26 * adoucir(note.temps / note.annonce);
      raptor.setPosition(note.x - Math.cos(raptor.angle_) * recul, note.y - Math.sin(raptor.angle_) * recul);
      return false;
    }
    const depart = note.temps - delta < note.annonce;
    // Son pas de recul ne blesse pas : la course compte depuis le début du couloir.
    const avant = depart ? { x: note.x, y: note.y } : { x: raptor.x, y: raptor.y };
    const p = Math.min(1, (note.temps - note.annonce) / note.duree);
    if (depart) {
      scene.sonCombat?.("predateurBond", raptor.femelle ? 1.15 : 1);
      semerGrains(boss, raptor.x, raptor.y + RAPTOR_PIEDS, 16, { couleurs: PREDATEUR_TERRES, force: 260, angle: raptor.angle_ + Math.PI, ouverture: 1.4, taille: 9 });
    }
    const { ecart } = note;
    note.lance = p < (ecart ? 0.8 : 0.94);
    if (note.lance) laisserReflet(scene, boss, raptor, delta);
    const avance = 1 - (1 - p) * (1 - p);
    // Une fois sa course finie, il dérape un peu de côté pour ne pas s’arrêter sur l’autre.
    const glisse = ecart ? adoucir(part(p, 0.8, 1)) : 0;
    raptor.setPosition(note.x + (note.but.x - note.x) * avance + glisse * (ecart?.x ?? 0), note.y + (note.but.y - note.y) * avance + glisse * (ecart?.y ?? 0));
    jouerGeste(raptor, "rue", delta);
    if (Math.random() < delta / 26) semerGrains(boss, raptor.x, raptor.y + RAPTOR_PIEDS, 2, { couleurs: PREDATEUR_TERRES, force: 120, etendue: 26 });
    if (note.lance) toucherCourse(scene, boss, raptor, note, avant, RUEE_LARGEUR, PREDATEUR_DEGATS.ruee, temps);
    return p === 1;
  },
  bondir(scene, boss, raptor, note, delta, temps) {
    // Se ramasse, saute très haut et retombe griffes en avant sur la zone montrée au sol.
    const total = note.annonce + note.duree;
    const dash = note.final && exigerDash(scene, boss, note, total, temps);
    const rayon = dash ? COUP_DASH.rayon : 105;
    if (!note.but) {
      note.but = garderDansNid(boss.arene, scene.joueur.x, scene.joueur.y, 60);
      // Déjà sur sa cible, il recule d’abord sans la quitter des yeux, pour prendre son élan.
      if (Math.hypot(note.but.x - note.x, note.but.y - note.y) < 190) note.recul = { x: note.x, y: note.y, vers: eloignerDuCompagnon(boss, raptor, placeACote(boss, raptor, note.but.x, note.but.y, 270), 200) };
    }
    const but = note.but;
    if (note.recul) {
      const { x, y, vers } = note.recul;
      const p = Math.min(1, note.temps / (note.annonce - 200));
      const elan = 1 - (1 - p) ** 2;
      note.x = x + (vers.x - x) * elan;
      note.y = y + (vers.y - y) * elan;
      raptor.setPosition(note.x, note.y);
      raptor.saut = 30 * Math.sin(Math.PI * p);
      if (p === 1) note.recul = null;
    }
    if (dash && note.temps < total - COUP_DASH.fige) suivreJoueur(scene, boss, but, COUP_DASH.suivi, delta);
    raptor.angle_ = Math.atan2(but.y - note.y, but.x - note.x);
    if (note.temps < total) dessinerCercleGriffes(boss, but.x, but.y + 34, rayon, note.temps / total, raptor.couleur);
    if (dash && note.temps < total) montrerCoupDash(scene, boss, note, but.x, but.y + 34, rayon, 0.65 * rayon, total - note.temps, delta);
    const dedans = joueurDansCercle(scene.joueur, but.x, but.y, rayon);
    surveillerZone(scene, boss, note, dedans);
    if (note.temps < note.annonce) {
      jouerGeste(raptor, note.temps < note.annonce - RAPTOR_GESTES.tasse[0] ? "menace" : "tasse", delta);
      return false;
    }
    if (note.temps - delta < note.annonce) scene.sonCombat?.("predateurBond", raptor.femelle ? 1.15 : 1);
    const p = Math.min(1, (note.temps - note.annonce) / note.duree);
    jouerGeste(raptor, "bond", delta * RAPTOR_GESTES.bond[0] / note.duree);
    raptor.setPosition(note.x + (but.x - note.x) * p, note.y + (but.y - 10 - note.y) * p);
    raptor.saut = 230 * Math.sin(Math.PI * p);
    if (p < 1) return false;
    scene.sonCombat?.("predateurGriffe");
    scene.cameras.main.shake(130, 0.006);
    for (const ecart of [-20, 0, 20]) trancher(boss, but.x + ecart, but.y + 26, 1.1, 150, 240, 8);
    semerGrains(boss, but.x, but.y + 40, 18, { couleurs: PREDATEUR_TERRES, force: 260, taille: 9 });
    marquerNid(boss, "griffes", but.x, but.y + 40, 1, 1.1);
    if (dedans) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.bond, note.x, note.y, temps);
    else jugerEsquive(scene, boss, note);
    return true;
  },
  percher(scene, boss, raptor, note, delta) {
    // Sur le dos de l’autre, il se tourne vers sa proie et se tasse avec lui.
    if (note.temps <= delta) {
      scene.sonCombat?.("predateurPas", 0.6);
      semerGrains(boss, raptor.x, raptor.y + RAPTOR_PIEDS, 14, { couleurs: PREDATEUR_TERRES, force: 190, duree: 460, etendue: 80 });
    }
    raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    raptor.saut = CATAPULTE.dos - 30 * Math.sin(Math.PI / 2 * Math.min(1, note.temps / note.duree * 1.5));
    jouerGeste(raptor, "tasse", delta * RAPTOR_GESTES.tasse[0] / note.duree);
    return note.temps >= note.duree;
  },
  porter(scene, boss, raptor, note, delta) {
    // Il attend l’autre, plie sous son poids, puis se détend d’un coup de reins pour le projeter.
    const lance = note.duree - 100 * note.rythme;
    const recoit = lance - CATAPULTE.perche * note.rythme;
    raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    if (note.temps < recoit) jouerGeste(raptor, "menace", delta);
    else if (note.temps < lance) jouerGeste(raptor, "tasse", delta * 1.6);
    else {
      raptor.saut = 44 * Math.sin(Math.PI * part(note.temps, lance, note.duree));
      jouerGeste(raptor, "releve", 4 * delta);
    }
    return note.temps >= note.duree;
  },
  catapulter(scene, boss, raptor, note, delta, temps) {
    // Projeté très haut, il sort de l’image. Son ombre suit le joueur, se fige, puis il s’écrase.
    const { suit, fige, chute, hauteur } = CATAPULTE;
    const { joueur } = scene;
    if (!note.but) {
      note.but = { x: raptor.x, y: raptor.y };
      scene.sonCombat?.(raptor.femelle ? "predateurCriCendre" : "predateurCri", 1.1);
      scene.sonCombat?.("predateurBond", 0.8);
      scene.cameras.main.shake(140, 0.008);
      semerGrains(boss, raptor.x, raptor.y + RAPTOR_PIEDS, 26, { couleurs: PREDATEUR_TERRES, force: 300, taille: 10 });
    }
    const { but } = note;
    const choc = suit * note.rythme + fige + chute;
    const dash = note.final && exigerDash(scene, boss, note, choc, temps);
    const rayon = dash ? COUP_DASH.rayon : CATAPULTE.rayon;
    if (note.temps < choc - (dash ? COUP_DASH.fige : fige + chute)) suivreJoueur(scene, boss, but, dash && note.temps > choc - 1100 ? COUP_DASH.suivi : 90, delta);
    raptor.setPosition(but.x, but.y);
    raptor.saut = (CATAPULTE.dos + (hauteur - CATAPULTE.dos) * Math.min(1, note.temps / 300)) * (1 - part(note.temps, choc - chute, choc) ** 2);
    if (note.temps > 300) raptor.angle_ = Math.PI / 2;
    jouerGeste(raptor, "bond", 0);
    // Il se déplie en quittant le dos de l’autre, plane, puis tend les griffes vers le sol.
    raptor.gesteTemps = note.temps < choc - chute ? Math.min(200, 0.9 * note.temps) : 200 + 130 * Math.min(1, 1.6 * part(note.temps, choc - chute, choc));
    const dedans = joueurDansCercle(joueur, but.x, but.y, rayon);
    surveillerZone(scene, boss, note, dedans);
    if (note.temps < choc) {
      dessinerCercleGriffes(boss, but.x, but.y + 34, rayon, note.temps / choc, raptor.couleur);
      if (dash) montrerCoupDash(scene, boss, note, but.x, but.y + 34, rayon, 0.65 * rayon, choc - note.temps, delta);
      return false;
    }
    boss.gel = 50;
    scene.sonCombat?.("predateurGriffe");
    scene.sonCombat?.("predateurPasLourd", 1.3);
    scene.cameras.main.shake(260, 0.013);
    ondeAnubis(boss, but.x, but.y + 34, 300, 420, raptor.couleur);
    marquerNid(boss, "cratere", but.x, but.y + 40, 0.9);
    semerGrains(boss, but.x, but.y + 40, 40, { couleurs: PREDATEUR_TERRES, force: 380, gravite: 420, taille: 11 });
    if (dedans) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.bond, but.x, but.y - 40, temps);
    else jugerEsquive(scene, boss, note);
    return true;
  },
  plonger(scene, boss, raptor, note, delta) {
    // Saute dans les feuilles les plus proches et disparaît.
    if (note.angle === undefined) {
      note.angle = Math.atan2((raptor.y - boss.arene.y) / NID.y, (raptor.x - boss.arene.x) / NID.x);
      note.but = placerSurNid(boss.arene, note.angle, 1.14);
      scene.sonCombat?.("predateurBond", raptor.femelle ? 1.15 : 1);
    }
    const p = Math.min(1, note.temps / note.duree);
    raptor.angle_ = Math.atan2(note.but.y - note.y, note.but.x - note.x);
    raptor.setPosition(note.x + (note.but.x - note.x) * p, note.y + (note.but.y - note.y) * p);
    raptor.saut = 130 * Math.sin(Math.PI * p);
    jouerGeste(raptor, "bond", delta);
    if (p < 1) return false;
    enfoncerRaptor(scene, boss, raptor, 1000 * Math.cos(note.angle), 700 * Math.sin(note.angle));
    raptor.cachette = note.angle;
    traverserFeuilles(scene, boss, note.angle);
    return true;
  },
  guetter(scene, boss, raptor, note, delta) {
    // Reste tapi. Les feuilles frémissent à peine.
    if (Math.random() < delta / 300) agiterFeuillage(boss, raptor.cachette, 0.35, 0.14);
    return note.temps >= note.duree;
  },
  surgir(scene, boss, raptor, note, delta, temps) {
    // Les feuilles tremblent, sa route se dessine, puis il traverse tout le nid.
    const debut = note.attente + note.annonce;
    if (!note.but) {
      if (note.angle === undefined) note.angle = note.cote ? note.cote() : raptor.cachette + (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.7 * Math.random());
      const ici = glisserDansFeuilles(scene, boss, raptor, note, delta);
      agiterFeuillage(boss, ici, 0.9, 0.2);
      dessinerYeuxCaches(boss, ici, note.temps, raptor);
      if (note.temps < note.attente) return false;
      Object.assign(note, placerSurNid(boss.arene, note.angle, 0.97));
      const visee = Math.atan2(scene.joueur.y - note.y, scene.joueur.x - note.x);
      note.but = sortieDuNid(boss.arene, note.x, note.y, Math.cos(visee), Math.sin(visee));
      raptor.angle_ = visee;
      raptor.setPosition(note.x, note.y);
      scene.sonCombat?.("predateurClaque", raptor.femelle ? 1.2 : 1);
    }
    if (note.temps < debut) {
      agiterFeuillage(boss, note.angle, 0.7, 0.2);
      dessinerYeuxCaches(boss, note.angle, note.temps, raptor);
      dessinerCouloirGriffes(boss, note, raptor.couleur, (note.temps - note.attente) / note.annonce);
      return false;
    }
    if (note.temps - delta < debut) {
      raptor.cache = false;
      scene.sonCombat?.(note.cri ? "predateurCri" : "predateurJaillit", raptor.femelle ? 1.15 : 1);
      traverserFeuilles(scene, boss, note.angle);
    }
    const fin = note.dernier ? 0.86 : 1;
    const p = Math.min(1, (note.temps - debut) / 760);
    const avant = { x: raptor.x, y: raptor.y };
    if (!raptor.cache) {
      raptor.setPosition(note.x + (note.but.x - note.x) * p * fin, note.y + (note.but.y - note.y) * p * fin);
      jouerGeste(raptor, "rue", delta);
      semerGrains(boss, raptor.x, raptor.y + RAPTOR_PIEDS, 1, { couleurs: PREDATEUR_TERRES, force: 150, etendue: 28 });
      note.lance = p < 1;
      laisserReflet(scene, boss, raptor, delta);
      toucherCourse(scene, boss, raptor, note, avant, RUEE_LARGEUR, PREDATEUR_DEGATS.ruee, temps);
    }
    if (p === 1 && !raptor.cache) {
      if (note.dernier) return true;
      raptor.cachette = Math.atan2((note.but.y - boss.arene.y) / NID.y, (note.but.x - boss.arene.x) / NID.x);
      traverserFeuilles(scene, boss, raptor.cachette);
      enfoncerRaptor(scene, boss, raptor, (note.but.x - note.x) / 0.76, (note.but.y - note.y) / 0.76);
    }
    return note.temps >= debut + note.course;
  },
  griffer(scene, boss, raptor, note, delta, temps) {
    // Lève les deux bras, puis lacère un large éventail devant lui.
    if (note.angle === undefined) note.angle = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    raptor.angle_ = note.angle;
    const angleJoueur = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
    const dedans = Math.hypot(scene.joueur.x - raptor.x, scene.joueur.y - raptor.y) < 255 && Math.abs(Phaser.Math.Angle.Wrap(angleJoueur - note.angle)) < 0.95;
    if (!note.porte) surveillerZone(scene, boss, note, dedans);
    if (note.temps < note.annonce) {
      // Les quatre premières images arment le bras. Il reste levé jusqu’à la fin de l’annonce.
      jouerGeste(raptor, "griffe", 0);
      raptor.gesteTemps = 190 * Math.min(1, note.temps / note.annonce * 2);
      dessinerEventailGriffes(boss, raptor, note.angle, note.temps / note.annonce);
      return false;
    }
    jouerGeste(raptor, "griffe", delta);
    if (!note.porte) {
      note.porte = true;
      scene.sonCombat?.("predateurGriffe");
      for (let i = 0; i < 3; i++) {
        const portee = 110 + i * 36;
        trancher(boss, raptor.x + Math.cos(note.angle) * portee, raptor.y + Math.sin(note.angle) * portee, note.angle + Math.PI / 2 + 0.3, 210, 260, 13);
      }
      marquerNid(boss, "griffes", raptor.x + Math.cos(note.angle) * 150, raptor.y + Math.sin(note.angle) * 150 + 30, 1.2, note.angle + Math.PI / 2);
      if (dedans) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.griffe, raptor.x, raptor.y, temps);
      else jugerEsquive(scene, boss, note);
    }
    return note.temps >= note.annonce + note.duree;
  },
};

function suivreJoueur(scene, boss, but, retard, delta) {
  // La zone d’un saut suit le joueur sans jamais sortir du nid.
  const suivi = 1 - Math.exp(-delta / retard);
  const place = garderDansNid(boss.arene, scene.joueur.x, scene.joueur.y, 60);
  but.x += (place.x - but.x) * suivi;
  but.y += (place.y - but.y) * suivi;
}

function annonceRuee(rythme, ajout = 0) {
  // Durée pendant laquelle le couloir d’une ruée se dessine. Même en furie, un joueur qui marche a le temps d’en sortir.
  return Math.max(RUEE_MINIMUM, (RUEE_ANNONCE + ajout) * rythme);
}

function detourRaptor(joueur, debut, fin) {
  // Donne l’écart à prendre sur le côté pour que la route passe au large du joueur.
  const dx = fin.x - debut.x;
  const dy = fin.y - debut.y;
  const longueur = Math.hypot(dx, dy) || 1;
  const nx = -dy / longueur;
  const ny = dx / longueur;
  const avance = ((joueur.x - debut.x) * dx + (joueur.y - debut.y) * dy) / longueur ** 2;
  const cote = (joueur.x - debut.x) * nx + (joueur.y - debut.y) * ny;
  if (avance <= 0 || avance >= 1 || Math.abs(cote) > 230) return { x: 0, y: 0 };
  const force = Math.min(300, (230 - Math.abs(cote)) / Math.sin(Math.PI * avance)) * (cote > 0 ? -1 : 1);
  return { x: nx * force, y: ny * force };
}

function deplacerRaptor(scene, boss, raptor, x, y, delta) {
  // Déplace un raptor à pied et tourne son corps dans le sens de sa course.
  const dx = x - raptor.x;
  const dy = y - raptor.y;
  const vitesse = Math.hypot(dx, dy) / Math.max(1, delta) * 1000;
  if (vitesse > 30) raptor.angle_ = Math.atan2(dy, dx);
  raptor.setPosition(x, y);
  // La cadence des pas suit la vitesse : les pieds ne glissent pas sur le sol.
  if (vitesse > 330) jouerGeste(raptor, "court", delta * Math.max(0.65, Math.min(1.4, vitesse / 900)));
  else jouerGeste(raptor, vitesse > 40 ? "trotte" : "menace", delta * (vitesse > 40 ? Math.max(0.4, vitesse / 340) : 1));
  if (vitesse > 100 && Math.random() < delta / 150) scene.sonCombat?.("predateurPas", 0.9 + Math.random() * 0.3);
}

function distanceCourseRaptor(joueur, debut, fin) {
  // Mesure la distance entre le joueur et le chemin parcouru depuis l’image précédente.
  const dx = fin.x - debut.x;
  const dy = fin.y - debut.y;
  const longueur = dx * dx + dy * dy;
  const t = longueur ? Math.max(0, Math.min(1, ((joueur.x - debut.x) * dx + (joueur.y - debut.y) * dy) / longueur)) : 0;
  return Math.hypot(joueur.x - debut.x - dx * t, joueur.y - debut.y - dy * t);
}

function dessinerCouloirGriffes(boss, note, couleur, progression) {
  // Trois griffures se creusent dans la terre, le long de la future course.
  const dx = note.but.x - note.x;
  const dy = note.but.y - note.y;
  const longueur = Math.hypot(dx, dy) || 1;
  const nx = -dy / longueur;
  const ny = dx / longueur;
  const sol = 34;
  const avance = Math.min(1, progression * 1.7);
  boss.dessin.fillStyle(couleur, 0.1 + 0.16 * progression);
  boss.dessin.fillPoints(enMarches([[0, -1], [1, -1], [1, 1], [0, 1]].map(([part, cote]) => ({
    x: note.x + dx * part + nx * RUEE_LARGEUR * cote, y: note.y + dy * part + ny * RUEE_LARGEUR * cote + sol,
  })), PIXEL_SOL), true);
  for (const cote of [-0.62, 0, 0.62]) {
    const bx = note.x + nx * RUEE_LARGEUR * cote;
    const by = note.y + ny * RUEE_LARGEUR * cote + sol;
    // Chaque griffure est un fuseau : large au milieu, fin aux deux bouts.
    for (const [taille, teinte, opacite] of [[9, 0x0d0807, 0.75], [4, couleur, 0.55 + 0.45 * progression]]) {
      const ex = bx + dx * avance;
      const ey = by + dy * avance;
      boss.dessin.fillStyle(teinte, opacite);
      grifferSol(boss.dessin, { x: bx, y: by }, { x: ex, y: ey }, taille);
    }
  }
}

function dessinerCercleGriffes(boss, x, y, rayon, progression, couleur) {
  // Montre où un raptor va retomber : son ombre grandit dans un cercle posé au sol.
  const dessin = boss.dessin;
  dessin.fillStyle(couleur, 0.12 + 0.2 * progression);
  remplirOvale(dessin, x, y, 2 * rayon, 1.3 * rayon);
  dessin.lineStyle(4, couleur, 0.6 + 0.4 * progression);
  tracerOvale(dessin, x, y, 2 * rayon, 1.3 * rayon);
  dessin.fillStyle(0x040706, 0.55);
  remplirOvale(dessin, x, y, 1.7 * rayon * progression, 1.1 * rayon * progression);
}

function dessinerEventailGriffes(boss, raptor, angle, progression) {
  // Montre la zone que les deux pattes vont lacérer.
  const dessin = boss.dessin;
  const pied = { x: raptor.x, y: raptor.y + 20 };
  const arc = (ouverture) => arcAuSol(pied.x, pied.y, 245, 245, angle - ouverture, angle + ouverture);
  dessin.fillStyle(raptor.couleur, 0.14 + 0.26 * progression).fillPoints(enMarches([pied, ...arc(0.95)], PIXEL_SOL), true);
  dessin.lineStyle(4, raptor.couleur, 0.6 + 0.4 * progression).strokePoints(enMarches(arc(0.95 * progression), PIXEL_SOL, false));
}

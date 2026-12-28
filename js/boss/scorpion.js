// Serkhât, scorpion géant de l’Antiquité. Sa queue est si longue qu’on n’en voit jamais le bout : elle dort enroulée sous toute l’arène.
// Première phase : elle reste sous le sable, on la suit à ses éboulis, et le dard sort pour un coup. Seconde phase, à mi-vie : elle sort en entier et s’enroule en spirale autour du joueur.
// boss.etat passe par arrivee, combat, enrage (la mue), combat puis vaincu. Le trajet et les gestes de la queue sont dans scorpion-queue.js.
// Son corps est une carapace : presque aucun coup ne la traverse. Les vrais dégâts se font sur la queue, partout où elle sort du sol.
// Tout le corps, queue comprise, est redessiné à chaque image. Pour se retourner, il plonge sous le sable et ressort.
// Ses attaques sont dans scorpion-attaques.js, l’entrée, la mue et la mort dans scorpion-scenes.js.
// boss.x et boss.y sont le centre du corps, le sol est SCORPION_SOL pixels plus bas. Les durées sont en millisecondes.
const SCORPION_PV = 3600;
const SCORPION_ECHELLE = 2;
const SCORPION_SOL = 70;
const SCORPION_CASE = { largeur: 932, hauteur: 510, centre: 465, sol: 460, parPlanche: 36 };
const SCORPION_CORPS = { largeur: 520, hauteur: 120 }; // Partie solide, autour de laquelle le joueur glisse.
const SCORPION_DEGATS = { pince: 20, marteau: 18, vague: 12, dard: 20, queue: 16, claque: 18 };
const SCORPION_VITESSE = [128, 160];
const SCORPION_REPOS = [750, 520];
const SCORPION_PART_CARAPACE = 0.1; // Ce qui traverse la carapace.
const SCORPION_PART_QUEUE = 1.5; // La queue ne sort que par moments : chaque coup y compte davantage.
const SCORPION_PART_BASE = 0.5; // Contre son corps, la queue est épaisse et toujours à portée : elle rapporte bien moins que le bout.
const SCORPION_TROU = { recul: 690, haut: 12 }; // Où la queue du corps plonge dans le sable, derrière lui.
const SCORPION_PLACE = 1000; // Distance à laquelle il se tient : le bout de ses pinces frôle le joueur sans le cacher.
const SCORPION_PLONGEON = { patience: 2600, descend: 420, sous: 520, sort: 340, loin: 1800 };

// Première image et nombre d’images de chaque geste. scorpion-0.png contient les 36 premières, scorpion-1.png les autres.
const SCORPION_GESTES = {
  repos: [0, 8], marche: [8, 12], cri: [20, 6], cisaille: [26, 9], marteau: [35, 11], tire: [46, 9], campe: [55, 6], touche: [61, 2], ruade: [63, 9],
};
const SCORPION_CISAILLE = { arme: 560, ferme: 90, tenue: 260, fin: 1180, elan: 240, avant: 790, arriere: 270, haut: 120 };
const SCORPION_MARTEAU = { leve: 700, frappe: 90, fin: 1350, avant: 560, rayon: 150, vagues: [3, 5], ecart: 0.42, vitesse: 520, portee: 900, pas: 84, contact: 46 };

function demarrerScorpion(scene) {
  // Prépare le boss encore enfoui à droite du joueur. Pendant l’arrivée, seule sa queue remue le sable.
  const x = scene.joueur.x + SCORPION_PLACE;
  const y = scene.joueur.y + QUEUE_PIED_JOUEUR - SCORPION_SOL;
  const boss = scene.add.rectangle(x, y, SCORPION_CORPS.largeur, SCORPION_CORPS.hauteur).setVisible(false);
  initialiserBoss(scene, boss, "Serkhât", vieBoss(scene, SCORPION_PV));
  boss.messageVictoire = "SERKHÂT VAINCU !";
  boss.avancer = avancerScorpion;
  Object.assign(boss, {
    scorpion: true, solide: false, age: 0, etatTemps: 0, sens: -1, enfoui: 1, attente: 900, rang: 0, ordre: [],
    image: 0, pas: 0, vagues: [], centre: { x: scene.joueur.x, y: scene.joueur.y }, cadre: null,
    sillages: [], dansLeDos: 0, renfort: null,
  });
  boss.ombre = scene.add.graphics().setDepth(-0.8);
  boss.dessin = scene.add.graphics().setDepth(-0.75);
  creerQueueScorpion(scene, boss);
  boss.sprite = scene.add.image(x, y, "scorpion-0", 0).setScale(SCORPION_ECHELLE).setVisible(false);
  boss.sprite.setOrigin(SCORPION_CASE.centre / SCORPION_CASE.largeur, SCORPION_CASE.sol / SCORPION_CASE.hauteur);
  // Deux cibles invisibles : la base de la queue, derrière lui, et le morceau de queue sorti le plus proche du joueur.
  boss.cibleBase = creerPriseQueue(scene, 150, 300);
  boss.cibleDard = creerPriseQueue(scene, 110, 110);
  creerHudBoss(scene, boss);
}

function creerPriseQueue(scene, largeur, hauteur) {
  // Une partie de la queue que les armes peuvent frapper. Elle n’a pas de vie à elle : c’est le scorpion qui souffre.
  const prise = scene.add.rectangle(0, 0, largeur, hauteur).setVisible(false);
  return Object.assign(prise, { dard: true, estBoss: true, phase2: true, solide: false, etat: "combat", pv: 1, pvMax: 1, prochainSonImpact: 0, prochaineSecousse: 0 });
}

function solScorpion(boss) {
  // Hauteur du sol sous ses pattes.
  return boss.y + SCORPION_SOL;
}

function changerEtatScorpion(scene, boss, etat) {
  // Ouvre une étape. Les armes ne le visent que pendant le combat.
  boss.etat = etat;
  boss.etatTemps = 0;
  boss.attaque = null;
  boss.renfort = null;
  boss.secousse = 0;
  exposerScorpion(scene, boss, etat === "combat");
  if (etat !== "combat") cacherPrisesQueue(scene, boss);
}

function exposerScorpion(scene, cible, visible) {
  // Ajoute ou retire une cible de la liste que les armes parcourent.
  const index = scene.ennemis.indexOf(cible);
  if (visible && index === -1) scene.ennemis.push(cible);
  if (!visible && index !== -1) {
    scene.grilleHorde?.oublier(cible);
    scene.ennemis.splice(index, 1);
  }
}

function cacherPrisesQueue(scene, boss) {
  // Pendant les scènes et sous le sable, les armes ne visent rien.
  exposerScorpion(scene, boss.cibleBase, false);
  exposerScorpion(scene, boss.cibleDard, false);
  boss.viseeSecondaire = false;
}

function placerPrisesQueue(scene, boss) {
  // Pose les deux cibles sur la queue visible. Près d’elles, les armes automatiques délaissent la carapace.
  const dehors = boss.etat === "combat" && boss.enfoui < 0.2;
  exposerScorpion(scene, boss, boss.etat === "combat" && boss.enfoui < 0.6);
  boss.cibleBase.setPosition(boss.x - boss.sens * SCORPION_TROU.recul, solScorpion(boss) - 150);
  // Retourné, sa queue sort tout entière de son corps : il n’y a plus de base plantée derrière lui.
  const plantee = dehors && (!boss.queue.geste?.entier || boss.queue.geste.nom === "fronde");
  exposerScorpion(scene, boss.cibleBase, plantee);
  const { prise } = boss.queue;
  const visible = boss.etat === "combat" && prise !== null && prise !== undefined;
  if (visible) boss.cibleDard.setPosition(prise.x, prise.y);
  exposerScorpion(scene, boss.cibleDard, visible);
  const base = plantee ? Math.hypot(boss.cibleBase.x - scene.joueur.x, boss.cibleBase.y - scene.joueur.y) : Infinity;
  boss.viseeSecondaire = Math.min(base, visible ? prise.distance : Infinity) < 520;
}

function poserScorpion(boss, geste, progression) {
  // Affiche l’image du geste qui correspond à une progression comprise entre 0 et 1.
  const [debut, nombre] = SCORPION_GESTES[geste];
  boss.image = debut + Math.max(0, Math.min(nombre - 1, Math.floor(progression * nombre)));
}

function poserImageScorpion(boss, geste, numero) {
  // Affiche une image précise d’un geste.
  boss.image = SCORPION_GESTES[geste][0] + numero;
}

function regarderCibleScorpion(scene, boss) {
  // Choisit le côté du joueur. En plein combat, il ne peut le faire que sous le sable : sa queue est trop longue pour pivoter.
  const ecart = scene.joueur.x - boss.x;
  if (Math.abs(ecart) > 70) boss.sens = ecart < 0 ? -1 : 1;
}

function blesserParScorpion(scene, degats, x, y, temps) {
  // Blesse le joueur s’il n’est pas protégé par son délai d’invulnérabilité.
  if (temps < scene.joueur.prochainDegat) return false;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, degats), x, y, temps, scene);
  return true;
}

function joueurDansZone(scene, x, y, rayon) {
  // Compare les pieds du joueur à une zone ronde vue de haut, donc aplatie à l’écran.
  const joueur = scene.joueur;
  return Math.hypot(joueur.x - x, (joueur.y + QUEUE_PIED_JOUEUR - y) / 0.72) <= rayon;
}

function blesserQueueScorpion(scene, boss, prise, degats, corpsACorps, impact) {
  // Un coup dans la queue blesse le scorpion sans passer par la carapace. L’éclat et le nombre apparaissent là où l’arme a frappé.
  if (!boss?.scorpion || boss.etat !== "combat") return;
  const { x, y } = boss;
  boss.x = prise.x;
  boss.y = prise.y;
  blesserEnnemi(boss, Math.round(degats * (prise === boss.cibleBase ? SCORPION_PART_BASE : SCORPION_PART_QUEUE)), scene, corpsACorps, { ...impact, queue: prise });
  if (!boss.active) return;
  boss.x = x;
  boss.y = y;
}

function ricocherSurCarapace(scene, boss, degats) {
  // Réduit le coup à presque rien et montre qu’il a glissé : un éclat froid, un choc sourd, aucun tressaillement.
  if (degats <= 0) return degats;
  const maintenant = scene.time.now;
  if (maintenant >= (boss.prochainRicochet || 0)) {
    boss.prochainRicochet = maintenant + 130;
    const cote = Math.max(-300, Math.min(300, scene.joueur.x - boss.x));
    const eclat = scene.add.star(boss.x + cote, boss.y - 60 + Math.random() * 70, 4, 4, 20, 0xa4ecf4).setDepth(5).setRotation(Math.random());
    dissiperEffet(scene, eclat, 180, { scale: 0.3 });
    scene.sonCombat?.("scorpionTouche", 1.5 + Math.random() * 0.15);
  }
  return Math.max(1, Math.round(degats * SCORPION_PART_CARAPACE));
}

function marcherScorpion(scene, boss, delta, place = SCORPION_PLACE) {
  // Garde le joueur à portée de pinces. S’il passe dans son dos, il attend un peu puis plonge pour se retourner.
  const joueur = scene.joueur;
  const devant = (joueur.x - boss.x) * boss.sens;
  const loin = Math.hypot(joueur.x - boss.x, joueur.y - boss.y) > SCORPION_PLONGEON.loin;
  if (devant < 0 || loin) boss.dansLeDos += delta;
  else boss.dansLeDos = 0;
  const butX = joueur.x - boss.sens * place;
  const butY = joueur.y + QUEUE_PIED_JOUEUR - SCORPION_SOL;
  const dx = devant < 0 ? 0 : butX - boss.x;
  const dy = devant < 0 ? 0 : butY - boss.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 40 || (!boss.enMarche && distance < 110)) {
    boss.enMarche = false;
    poserScorpion(boss, "repos", boss.age / 1200 % 1);
    return;
  }
  boss.enMarche = true;
  // Il presse le pas quand le joueur s’enfuit.
  const vitesse = SCORPION_VITESSE[boss.phase2 ? 1 : 0] * (distance > 420 ? 1.7 : 1);
  const pas = vitesse * delta / 1000;
  boss.x += dx / distance * pas;
  boss.y += dy / distance * pas;
  const avant = boss.pas;
  boss.pas += pas / 122;
  poserScorpion(boss, "marche", (Math.sign(dx) === boss.sens ? boss.pas : 1000 - boss.pas) % 1);
  if (Math.floor(avant * 2) !== Math.floor(boss.pas * 2)) {
    scene.sonCombat?.("scorpionPas", 0.92 + Math.random() * 0.16);
    souleverPoussiere(scene, boss, boss.x + (Math.random() - 0.5) * 380, solScorpion(boss) + 4);
  }
}

function choisirAttaqueScorpion(scene, boss, hasard = Math.random) {
  // La queue déroule son cycle, et les pinces la relaient. Il ne plonge seul que si le joueur reste dans son dos.
  if (boss.dansLeDos > SCORPION_PLONGEON.patience) return "plonge";
  if (!boss.ordre.length) remplirOrdreScorpion(boss, hasard);
  boss.rang++;
  boss.derniereAttaque = boss.ordre.shift();
  return boss.derniereAttaque;
}

function remplirOrdreScorpion(boss, hasard) {
  // Le premier tour suit l’ordre écrit pour l’apprendre. Ensuite, l’ordre est mélangé.
  boss.ordre = [...SCORPION_CYCLES[boss.phase2 ? 1 : 0]];
  if (boss.rang < boss.ordre.length) return;
  for (let i = boss.ordre.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [boss.ordre[i], boss.ordre[j]] = [boss.ordre[j], boss.ordre[i]];
  }
  if (boss.ordre[0] === boss.derniereAttaque) boss.ordre.push(boss.ordre.shift());
}

function lancerAttaqueScorpion(scene, boss, type) {
  // Prépare l’attaque. « etape » est son moment en cours et « temps » le chronomètre de ce moment.
  boss.attaque = { type, etape: "", temps: 0, compte: 0, neuve: true };
  if (!["cisaille", "marteau", "plonge"].includes(type)) lancerOndeQueue(boss);
}

function etapeScorpion(attaque, etape) {
  // Passe au moment suivant de l’attaque.
  attaque.etape = etape;
  attaque.temps = 0;
  attaque.touche = false;
}

function finirAttaqueScorpion(scene, boss, repos = 0, attaque = boss.attaque) {
  // Laisse un court répit avant l’attaque suivante. Un relais des pinces, lui, s’arrête sans interrompre la queue.
  if (attaque.interne) {
    // Une plongée au milieu d’une autre attaque : c’est elle qui reprend la main.
    attaque.finie = true;
    return;
  }
  if (attaque === boss.renfort) {
    boss.renfort = null;
    return;
  }
  boss.attaque = null;
  boss.attente = SCORPION_REPOS[boss.phase2 ? 1 : 0] + repos;
}

function avancerCombatScorpion(scene, boss, delta, temps) {
  // Fait marcher le scorpion entre deux attaques. Sa queue, elle, ne s’arrête jamais.
  if (!boss.phase2 && boss.pv <= boss.pvMax / 2) return commencerMueScorpion(scene, boss);
  surveillerCorpsACorps(scene, boss, delta);
  // Le corps et la queue ont chacun leur attaque. Les pinces passent d’abord : la queue sait ainsi si le corps est occupé.
  for (const nom of ["renfort", "attaque"]) {
    const attaque = boss[nom];
    if (!attaque) continue;
    if (attaque.delai > 0) {
      attaque.delai -= delta;
      continue;
    }
    attaque.temps += delta;
    SCORPION_ATTAQUES[attaque.type](scene, boss, attaque, delta, temps);
  }
  if (boss.attaque) return;
  if (!boss.renfort || boss.renfort.delai > 0) marcherScorpion(scene, boss, delta);
  if (!boss.queue.geste) roderPointe(scene, boss, delta);
  boss.attente -= delta;
  if (boss.attente <= 0 && !boss.renfort) lancerAttaqueScorpion(scene, boss, choisirAttaqueScorpion(scene, boss));
}

function avancerCisaille(scene, boss, attaque, delta, temps) {
  // Recule les bras, ouvre grand, puis bondit en claquant les deux pinces devant lui.
  const c = SCORPION_CISAILLE;
  const t = attaque.temps / (boss.phase2 ? 0.9 : 1);
  const sol = solScorpion(boss);
  if (attaque.neuve) {
    attaque.neuve = false;
    attaque.departX = boss.x;
    scene.sonCombat?.("scorpionArme");
  }
  if (t < c.arme) {
    const p = t / c.arme;
    poserImageScorpion(boss, "cisaille", p < 0.75 ? Math.floor(p / 0.25) : 3);
    dessinerZonePince(boss, sol, p);
    return;
  }
  const elan = Math.min(1, (t - c.arme) / (c.ferme + 60));
  if (t < c.fin - 300) boss.x = attaque.departX + boss.sens * c.elan * elan;
  if (t < c.arme + c.ferme) poserImageScorpion(boss, "cisaille", 4);
  else if (t < c.arme + c.ferme + c.tenue) poserImageScorpion(boss, "cisaille", 5 + Math.floor((t - c.arme - c.ferme) / 130) % 2);
  else poserImageScorpion(boss, "cisaille", t < c.fin - 180 ? 7 : 8);
  if (t >= c.arme + c.ferme && !attaque.claque) {
    attaque.claque = true;
    scene.sonCombat?.("scorpionPince");
    scene.cameras.main.shake(130, 0.008);
    projeterMottes(scene, boss, boss.x + boss.sens * 760, sol, 8, 240);
    const devant = (scene.joueur.x - attaque.departX) * boss.sens;
    const ecart = Math.abs(scene.joueur.y + QUEUE_PIED_JOUEUR - sol);
    if (devant > c.arriere && devant < c.avant + c.elan && ecart < c.haut) blesserParScorpion(scene, SCORPION_DEGATS.pince, boss.x, boss.y, temps);
  }
  if (t < c.fin) return;
  finirAttaqueScorpion(scene, boss, 0, attaque);
}

function dessinerZonePince(boss, sol, progression) {
  // Montre la bande exacte que les pinces vont refermer.
  const c = SCORPION_CISAILLE;
  const debut = boss.x + boss.sens * c.arriere;
  const fin = boss.x + boss.sens * (c.avant + c.elan);
  peindreZoneScorpion(boss, progression, (dessin) => {
    dessin.moveTo(debut, sol - c.haut);
    dessin.lineTo(fin, sol - c.haut);
    dessin.lineTo(fin, sol + c.haut);
    dessin.lineTo(debut, sol + c.haut);
  });
}

function avancerMarteau(scene, boss, attaque, delta, temps) {
  // Lève les deux pinces, les abat, et des bosses de sable partent en éventail vers le joueur.
  const m = SCORPION_MARTEAU;
  const t = attaque.temps / (boss.phase2 ? 0.9 : 1);
  const sol = solScorpion(boss);
  const x = boss.x + boss.sens * m.avant;
  if (attaque.neuve) {
    attaque.neuve = false;
    scene.sonCombat?.("scorpionArme", 0.8);
  }
  if (t < m.leve) {
    const p = t / m.leve;
    poserImageScorpion(boss, "marteau", p < 0.6 ? Math.floor(p / 0.2) : 3 + Math.floor(t / 90) % 2);
    annoncerRond(scene, boss, x, sol, p, m.rayon);
    return;
  }
  if (t < m.leve + m.frappe) return poserImageScorpion(boss, "marteau", 5);
  if (!attaque.claque) {
    attaque.claque = true;
    scene.sonCombat?.("scorpionChoc");
    scene.cameras.main.shake(260, 0.015);
    jaillirSable(scene, boss, x, sol, true);
    if (joueurDansZone(scene, x, sol, m.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.marteau, x, sol, temps);
    const vise = Math.atan2((scene.joueur.y + QUEUE_PIED_JOUEUR - sol) / 0.72, scene.joueur.x - x);
    const nombre = m.vagues[boss.phase2 ? 1 : 0];
    for (let i = 0; i < nombre; i++) {
      boss.vagues.push({ x, y: sol, angle: vise + (i - (nombre - 1) / 2) * m.ecart, distance: m.rayon * 0.7, semee: m.rayon * 0.7, touche: false });
    }
  }
  const suite = (t - m.leve - m.frappe) / (m.fin - m.leve - m.frappe);
  poserImageScorpion(boss, "marteau", 6 + Math.min(4, Math.floor(suite * 5)));
  if (t >= m.fin) finirAttaqueScorpion(scene, boss, 150, attaque);
}

function avancerVaguesScorpion(scene, boss, delta, temps) {
  // Chaque bosse file tout droit en faisant jaillir le sable. Le front seul est dangereux.
  const m = SCORPION_MARTEAU;
  for (let i = boss.vagues.length - 1; i >= 0; i--) {
    const vague = boss.vagues[i];
    vague.distance += m.vitesse * delta / 1000;
    const x = vague.x + Math.cos(vague.angle) * vague.distance;
    const y = vague.y + Math.sin(vague.angle) * vague.distance * 0.72;
    while (vague.semee < vague.distance) {
      jaillirSable(scene, boss, vague.x + Math.cos(vague.angle) * vague.semee, vague.y + Math.sin(vague.angle) * vague.semee * 0.72);
      vague.semee += m.pas;
    }
    if (!vague.touche && joueurDansZone(scene, x, y, m.contact)) vague.touche = blesserParScorpion(scene, SCORPION_DEGATS.vague, x, y, temps);
    if (vague.distance > (vague.portee || m.portee)) boss.vagues.splice(i, 1);
  }
}

function avancerPlongeon(scene, boss, attaque, delta) {
  // Il s’enfonce dans le sable, passe sous le joueur et ressort en lui faisant face.
  const p = SCORPION_PLONGEON;
  const sol = solScorpion(boss);
  if (!attaque.etape) {
    scene.sonCombat?.("scorpionGronde", 1.1);
    for (const ecart of [-330, 0, 330]) jaillirSable(scene, boss, boss.x + ecart, sol + 8, ecart === 0);
    etapeScorpion(attaque, "descend");
  }
  roderPointe(scene, boss, delta);
  if (attaque.etape !== "sous" && Math.floor(attaque.temps / 45) !== Math.floor((attaque.temps - delta) / 45)) {
    // Le sable gicle tout le long de son corps, là où la dalle l’avale.
    jaillirSable(scene, boss, boss.x + (Math.random() - 0.5) * 1100, solScorpion(boss) + 12);
  }
  if (attaque.etape === "descend") {
    const k = Math.min(1, attaque.temps / p.descend);
    poserImageScorpion(boss, "marteau", Math.min(4, Math.floor(k * 5)));
    boss.enfoui = k * k;
    if (k < 1) return;
    retournerScorpion(scene, boss, attaque);
  }
  if (attaque.etape === "sous") {
    for (const ecart of [-260, 0, 260]) annoncerRond(scene, boss, boss.x + ecart, solScorpion(boss), attaque.temps / p.sous, 130, true);
    if (attaque.temps < p.sous) return;
    creerSillage(boss);
    scene.sonCombat?.("scorpionSurgit");
    scene.cameras.main.shake(260, 0.012);
    for (const ecart of [-690, -300, -80, 160, 380]) jaillirSable(scene, boss, boss.x + boss.sens * ecart, solScorpion(boss) + 8, true);
    etapeScorpion(attaque, "sort");
  }
  const k = Math.min(1, attaque.temps / p.sort);
  boss.enfoui = (1 - k) ** 2;
  poserImageScorpion(boss, "cri", Math.min(5, 1 + Math.floor(k * 4)));
  if (k < 1) return;
  boss.enfoui = 0;
  boss.dansLeDos = 0;
  finirAttaqueScorpion(scene, boss, 100, attaque);
}

function retournerScorpion(scene, boss, attaque) {
  // Sous le sable, il passe de l’autre côté pour ressortir face au joueur.
  const joueur = scene.joueur;
  regarderCibleScorpion(scene, boss);
  boss.x = joueur.x - boss.sens * (attaque.place || SCORPION_PLACE);
  boss.y = joueur.y + QUEUE_PIED_JOUEUR - SCORPION_SOL;
  boss.enfoui = 1;
  scene.sonCombat?.("scorpionFissure", 0.8);
  etapeScorpion(attaque, "sous");
}

function racineScorpion(boss) {
  // Le trou où la queue du corps plonge dans le sable.
  return { x: boss.x - boss.sens * SCORPION_TROU.recul, y: solScorpion(boss) - SCORPION_TROU.haut };
}

function creerSillage(boss) {
  // La queue s’éloigne du trou en ondulant jusque loin hors de l’écran. L’ancien chemin s’affaisse.
  for (const sillage of boss.sillages) sillage.fin ||= boss.age;
  const { x, y } = racineScorpion(boss);
  const points = [];
  for (let i = 40; i >= 0; i--) {
    const vague = 170 * Math.min(1, i / 6) * Math.sin(i * 0.31 + boss.age / 900);
    points.push({ x: x - boss.sens * i * QUEUE_SILLON, y: y - vague, numero: i });
  }
  boss.sillages.push({ points, fin: 0 });
}

function avancerSillages(boss) {
  // Quand il marche, le trou laboure le sable et rallonge sa trace. Les vieux chemins disparaissent.
  boss.sillages = boss.sillages.filter((sillage) => !sillage.fin || boss.age - sillage.fin < 1600);
  const sillage = boss.sillages.at(-1);
  if (!sillage || sillage.fin || boss.enfoui > 0.5) return;
  const { x, y } = racineScorpion(boss);
  const dernier = sillage.points.at(-1);
  if (Math.hypot(x - dernier.x, y - dernier.y) < QUEUE_SILLON) return;
  sillage.points.push({ x, y, numero: dernier.numero + 1 });
  if (sillage.points.length > 120) sillage.points.shift();
}

function degagerScorpion(scene, boss, delta) {
  // Si le joueur se trouve dans le corps, le fait glisser dehors au lieu de le déplacer d’un coup.
  if (boss.etat !== "combat" || boss.enfoui > 0.3) {
    boss.solide = false;
    return;
  }
  const joueur = scene.joueur;
  const large = (boss.displayWidth + joueur.displayWidth) / 2 + 1;
  const haut = (boss.displayHeight + joueur.displayHeight) / 2 + 1;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const dedans = Math.abs(dx) < large && Math.abs(dy) < haut;
  boss.solide = !dedans;
  if (!dedans) return;
  const pas = 0.8 * delta;
  if (large - Math.abs(dx) < haut - Math.abs(dy)) joueur.x += (dx < 0 ? -1 : 1) * Math.min(pas, large - Math.abs(dx));
  else joueur.y += (dy < 0 ? -1 : 1) * Math.min(pas, haut - Math.abs(dy));
}

function zoomScorpion({ width, height }) {
  // Recule assez pour voir la queue courir autour du joueur, sans rendre les personnages illisibles.
  return Math.max(0.5, Math.min(1, width / 2250, height / 1200));
}

function cadrerScorpion(scene, boss) {
  // En combat, le cadre penche vers le scorpion sans jamais perdre le joueur. Les scènes donnent leur propre cadre.
  if (boss.cadreScene) {
    boss.cadre = boss.cadreScene;
    return;
  }
  const { width, height } = scene.scale;
  const joueur = scene.joueur;
  const zoom = zoomScorpion(scene.scale);
  const limiteX = width / zoom * 0.25;
  const limiteY = height / zoom * 0.14;
  // Quand la queue est dehors, le cadre recule vers elle pour la montrer en entier.
  const { geste } = boss.queue;
  if (geste?.entier || (boss.attaque?.type === "dos" && !boss.attaque.face)) {
    // Les grands gestes traversent l’écran : la caméra recule et monte pour montrer la queue de la base au dard.
    boss.cadre = { x: joueur.x + Math.max(-limiteX, Math.min(limiteX, (boss.x - joueur.x) * 0.36)), y: joueur.y - 190, zoom: zoom * 0.8, lenteur: 300 };
    return;
  }
  if (geste?.nom === "spirale") {
    // La spirale déborde de l’écran : la caméra se cale sur son centre et recule.
    boss.cadre = { x: joueur.x + (geste.x - joueur.x) * 0.5 + Math.max(-limiteX, Math.min(limiteX, (boss.x - joueur.x) * 0.2)), y: joueur.y + (geste.y - QUEUE_PIED_JOUEUR - joueur.y) * 0.4 - 40, zoom: zoom * 0.8, lenteur: 260 };
    return;
  }
  const versQueue = geste && !boss.queue.murs.length ? (geste.x - joueur.x) * (geste.nom === "pique" ? 0.7 : 0.9) : 0;
  // Cabré, il se dresse bien plus haut : la caméra monte avec lui.
  const montee = boss.renfort?.type === "ruade" ? 210 : 70;
  boss.cadre = {
    x: joueur.x + Math.max(-limiteX, Math.min(limiteX, (boss.x - joueur.x) * 0.55 + versQueue)),
    y: joueur.y + Math.max(-limiteY, Math.min(limiteY, (boss.y - joueur.y) * 0.35)) - montee, zoom, lenteur: 320,
  };
}

function placerScorpion(scene, boss) {
  // Pose le corps sur la grille de pixels. « enfoui » vaut 1 quand il est entièrement sous le sable.
  const { sprite } = boss;
  const sol = solScorpion(boss);
  let x = boss.x + (boss.secousse || 0) * (Math.floor(boss.age / 40) % 2 ? 1 : -1);
  if (boss.impactTemps > 0) x += boss.impactX * 4;
  const fond = 2 * Math.round(boss.enfoui * SCORPION_CASE.sol);
  const planche = Math.floor(boss.image / SCORPION_CASE.parPlanche);
  sprite.setTexture("scorpion-" + planche, boss.image % SCORPION_CASE.parPlanche);
  sprite.setPosition(2 * Math.round(x / 2), 2 * Math.round(sol / 2) + fond).setFlipX(boss.sens < 0);
  // L’image retournée garde son point d’appui sous le corps.
  sprite.setOrigin(boss.sens < 0 ? 1 - SCORPION_CASE.centre / SCORPION_CASE.largeur : SCORPION_CASE.centre / SCORPION_CASE.largeur, SCORPION_CASE.sol / SCORPION_CASE.hauteur);
  if (boss.enfoui > 0) sprite.setCrop(0, 0, SCORPION_CASE.largeur, Math.max(1, SCORPION_CASE.sol - fond / 2 + 8));
  else if (sprite.isCropped) sprite.setCrop();
  const { geste } = boss.queue;
  sprite.setVisible(boss.enfoui < 1 && !geste?.entier);
  ajusterProfondeur(sprite, profondeurQueue(scene, sol));
  if (boss.enfoui > 0.6) return;
  const { x: trouX, y: trouY } = racineScorpion(boss);
  if (!geste?.entier || geste.nom === "fronde") trouQueue(scene, boss, trouX, trouY + 14, geste?.entier ? boss.queue.sprite.depth : sprite.depth);
  boss.ombre.fillStyle(scene.desertEclaire ? 0x2a1410 : 0x0c0620, 0.34 * (1 - boss.enfoui) * sprite.alpha);
  boss.ombre.fillEllipse(boss.x + boss.sens * 10, sol + 4, 740, 66);
  boss.ombre.fillEllipse(boss.x + boss.sens * 600, sol + 20, 330, 40);
}

function avancerScorpion(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, puis la queue, le sable et la caméra.
  delta = Math.min(delta, 50);
  // L’arrivée attend que le joueur soit tombé dans la partie. L’arrêt du temps fige aussi le scorpion.
  if (scene.chuteTemporelle) return false;
  if (scene.tempsFige && boss.etat === "combat") delta = 0;
  const pvAvant = scene.joueur.pv;
  boss.age += delta;
  boss.etatTemps += delta;
  actualiserVieBoss(boss, delta, 700);
  actualiserImpactBoss(boss, delta);
  if (boss.etat === "arrivee") avancerArriveeScorpion(scene, boss, delta);
  else if (boss.etat === "combat") avancerCombatScorpion(scene, boss, delta, temps);
  else if (boss.etat === "enrage") avancerMueScorpion(scene, boss, delta);
  else avancerDefaiteScorpion(scene, boss, delta);
  if (boss.fini) {
    nettoyerScorpion(scene, boss);
    terminerBoss(scene, boss);
    return false;
  }
  avancerMurs(boss, delta);
  avancerVaguesScorpion(scene, boss, delta, temps);
  placerScorpion(scene, boss);
  avancerSillages(boss);
  avancerOndeQueue(boss, delta);
  dessinerQueueScorpion(scene, boss);
  avancerSable(scene, boss, delta);
  placerPrisesQueue(scene, boss);
  if (boss.etat === "combat") degagerScorpion(scene, boss, delta);
  cadrerScorpion(scene, boss);
  return scene.joueur.pv !== pvAvant;
}

function nettoyerScorpion(scene, boss) {
  // Libère ce que terminerBoss ne connaît pas, puis rend la caméra et le terrain au joueur.
  cacherPrisesQueue(scene, boss);
  boss.cibleBase.destroy();
  boss.cibleDard.destroy();
  nettoyerQueue(scene, boss);
  scene.cameras.main.setZoom(1);
  compenserRecul(scene, boss);
}

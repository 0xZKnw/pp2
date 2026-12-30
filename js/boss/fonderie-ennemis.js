// Les défenseurs de la halle : ouvriers à scie, gardes à bouclier, drones à vapeur, tourelles, et les mains géantes du plafond.
const HALLE_SORTES = {
  ouvrier: { pv: 2, vitesse: 118, portee: 128, alerte: 480, frappe: 170, repos: 900, degats: "scieMain", image: "fonderie-ouvrier", pied: 78 / 84, axe: 50 / 112, demiX: 30, demiY: 18 },
  garde: { pv: 4, vitesse: 84, portee: 250, alerte: 720, frappe: 520, repos: 1300, degats: "charge", image: "fonderie-garde", pied: 78 / 84, axe: 50 / 112, demiX: 34, demiY: 18 },
  drone: { pv: 1, vitesse: 130, portee: 400, alerte: 700, frappe: 120, repos: 2500, degats: "boulet", image: "fonderie-drone", pied: 0.5, axe: 0.5, demiX: 30, demiY: 30 },
  tourelle: { pv: 5, vitesse: 0, portee: 760, alerte: 800, frappe: 420, repos: 3200, degats: "boulet", image: "fonderie-tourelle", pied: 78 / 84, axe: 40 / 88, demiX: 40, demiY: 20 },
};
// Un niveau par vérin détruit : combien de défenseurs à la fois, à quel rythme, et lesquels.
const HALLE_NIVEAUX = [
  { maximum: 3, renfort: 2300, sortes: ["ouvrier", "ouvrier", "ouvrier", "garde"], main: 0 },
  // Après le premier vérin, on réserve la cinquième place à la tourelle.
  { maximum: 4, renfort: 2000, sortes: ["ouvrier", "ouvrier", "drone", "garde"], main: 0 },
  { maximum: 5, renfort: 2400, sortes: ["ouvrier", "ouvrier", "drone", "garde", "tourelle"], main: 9500 },
  { maximum: 6, renfort: 1900, sortes: ["ouvrier", "ouvrier", "drone", "garde", "tourelle"], main: 7000 },
];
const HALLE_TOURELLES = [{ x: -880, y: 380 }, { x: 880, y: 380 }, { x: -20, y: -230 }];
const DRONE_HAUTEUR = 150;
const TIR = { vitesse: 335, rayonX: 62, rayonY: 34, hauteur: 105, vie: 3600 };
const MAIN = { suivi: 1150, verrou: 650, chute: 130, sol: 1300, montee: 520, rayon: 118, retard: 240, hauteur: 760 };

function niveauHalle(boss) {
  // Le nombre de vérins déjà détruits, de 0 à 3.
  return Math.min(3, boss.halle.verins.filter((verin) => verin.pv <= 0).length);
}

function installerTourelle(scene, boss) {
  // La tourelle occupe un emplacement au hasard jusqu’à sa destruction.
  if (boss.halle.ennemis.some((ennemi) => ennemi.sorte === "tourelle")) return;
  const place = HALLE_TOURELLES[Math.floor(Math.random() * HALLE_TOURELLES.length)];
  creerRobot(scene, boss, "tourelle", place.x, place.y);
  ajouterVapeur(scene, boss, place.x, place.y - 30, 2);
  scene.sonCombat?.("fonderieLevier", 0.7);
}

function appelerRenfort(scene, boss, delta, hasard = Math.random) {
  // Fait entrer un défenseur de temps en temps, jamais plus que le niveau ne le permet.
  const { halle } = boss;
  const brises = niveauHalle(boss);
  const niveau = HALLE_NIVEAUX[brises];
  halle.renfort -= delta;
  if (halle.renfort > 0 || boss.cinematique) return;
  halle.renfort = niveau.renfort;
  if (halle.ennemis.length >= niveau.maximum) return;
  let sorte = niveau.sortes[Math.floor(hasard() * niveau.sortes.length)];
  // Limite les tirs croisés à deux défenseurs à distance, dont une seule tourelle.
  const tireurs = halle.ennemis.filter((e) => e.degats === "boulet");
  if (sorte === "tourelle" && tireurs.some((e) => e.sorte === "tourelle")) sorte = "ouvrier";
  const limiteTireurs = brises === 1 ? 1 : 2;
  if (HALLE_SORTES[sorte].degats === "boulet" && tireurs.length >= limiteTireurs) sorte = "ouvrier";
  if (sorte === "tourelle") return installerTourelle(scene, boss);
  // Ils entrent par le côté le plus éloigné du joueur, pour qu’on les voie venir.
  const cote = boss.ouvrier.x > 0 ? -1 : 1;
  creerRobot(scene, boss, sorte, cote * (Math.random() < 0.75 ? 985 : -985), 200 + 260 * Math.random());
}

function creerRobot(scene, boss, sorte, x, y) {
  // Construit un défenseur. bouscule et prochain sont des instants avant lesquels rien ne se passe.
  const reglage = HALLE_SORTES[sorte];
  const image = scene.add.image(x, y, reglage.image, 0).setOrigin(reglage.axe, reglage.pied).setScale(2);
  const ennemi = { ...reglage, sorte, image, x, y, hauteur: sorte === "drone" ? DRONE_HAUTEUR : 0, vx: 0, vy: 0, vh: 0, sens: x < 0 ? 1 : -1, etat: "marche", temps: 0, marche: 0, repos: 400, bouscule: 0, tirs: 0, touches: [], lance: false, choc: 0 };
  ennemi.cote = Math.random() < 0.5 ? -1 : 1;
  boss.halle.ennemis.push(ennemi);
  return ennemi;
}

function frapperEnnemi(scene, boss, ennemi, degats, angle, geste) {
  // Un coup projette un robot. Le garde pare un poing de face : il recule sans dommage.
  if (ennemi.etat === "porte") return;
  const deFace = Math.cos(angle) * ennemi.sens < -0.2;
  if (ennemi.sorte === "garde" && geste === "poing" && deFace && ennemi.etat !== "vole") {
    ennemi.x += Math.cos(angle) * 70;
    ennemi.etat = "marche";
    ennemi.repos = 700;
    ennemi.choc = 200;
    scene.sonCombat?.("fonderiePare", 1.2);
    return;
  }
  ennemi.pv -= degats;
  ennemi.choc = 160;
  scene.sonCombat?.("fonderieCasse", 1.1 + 0.2 * Math.random());
  if (ennemi.sorte === "tourelle") {
    if (ennemi.pv <= 0) detruireEnnemi(scene, boss, ennemi);
    return;
  }
  // Le poing de base garde le robot à proximité pour enchaîner les coups.
  if (geste === "poing") return projeter(ennemi, angle, 360, 35);
  const force = { marteau: 620, vapeur: 520, objet: 700 }[geste];
  projeter(ennemi, angle, force, geste === "marteau" ? 330 : 170);
}

function detruireEnnemi(scene, boss, ennemi) {
  // Le robot éclate en pièces et en braises.
  retirerEnnemi(boss, ennemi);
  ajouterBoumFonderie(scene, boss, ennemi.x, ennemi.y - ennemi.hauteur - 40, false);
  semerGrains(boss, ennemi.x, ennemi.y - 50, 30, { force: 460, gravite: 800, duree: 800, taille: 8, couleurs: [...FONDERIE_BRAISES, 0x5d7f8a, 0x384048, 0xc9a23c] });
  scene.sonCombat?.("fonderieBoum", 1.2 + 0.2 * Math.random());
}

function retirerEnnemi(boss, ennemi) {
  // Oublie un robot et son dessin.
  boss.halle.ennemis.splice(boss.halle.ennemis.indexOf(ennemi), 1);
  ennemi.image.destroy();
}

function avancerEnnemisHalle(scene, boss, delta, temps) {
  // Fait agir chaque robot. Projeté, il devient un projectile : il renverse les autres et abîme les vérins.
  appelerRenfort(scene, boss, delta);
  for (const ennemi of [...boss.halle.ennemis]) {
    if (!boss.halle.ennemis.includes(ennemi)) continue;
    ennemi.temps += delta;
    ennemi.choc = Math.max(0, ennemi.choc - delta);
    if (ennemi.etat === "vole") {
      const fini = volerCorps(ennemi, delta);
      const ecrase = heurterEnVol(scene, boss, ennemi, ennemi.lance ? HALLE_DEGATS.robot : 1);
      if (fini || ecrase) {
        // Lancé par la pince, il se brise toujours. Seulement bousculé, il peut se relever.
        if (ecrase || ennemi.lance || ennemi.pv <= 0) {
          detruireEnnemi(scene, boss, ennemi);
          continue;
        }
        releverEnnemi(ennemi);
      }
    } else if (ennemi.etat !== "porte") agirEnnemi(scene, boss, ennemi, delta, temps);
    dessinerEnnemi(scene, boss, ennemi);
  }
}

function releverEnnemi(ennemi) {
  // Le robot retombe sur ses pieds et reprend sa marche.
  ennemi.x = Math.max(-960, Math.min(960, ennemi.x));
  ennemi.y = Math.max(-250, Math.min(480, ennemi.y));
  ennemi.hauteur = ennemi.sorte === "drone" ? DRONE_HAUTEUR : 0;
  changerEtatMachine(ennemi, "marche");
  ennemi.repos = 700;
}

function menaceHalle(halle) {
  // La main et la vapeur réservent un temps d’esquive sans nouvelle attaque.
  return halle.mains.some((m) => ["suivi", "verrou", "chute"].includes(m.etat))
    || halle.verins.some((v) => v.phase === "alerte" || v.phase === "purge");
}

function attaqueEnCours(ennemi) {
  // Un défenseur mobilise le joueur dès le début de son avertissement.
  return ennemi.etat === "alerte" || ennemi.etat === "frappe";
}

function voieLibreHalle(halle) {
  // Attend la fin des attaques engagées avant de déclencher un danger de zone.
  return !menaceHalle(halle) && !halle.ennemis.some(attaqueEnCours)
    && !halle.tirs.some((tir) => tir.etat === "file" && !tir.renvoye);
}

function peutAttaquerHalle(boss, ennemi) {
  // Dès le troisième vérin, espace les départs et laisse la priorité aux machines.
  const { halle } = boss;
  if (niveauHalle(boss) < 2) return true;
  if (boss.age < halle.prochaineAttaque || menaceHalle(halle)) return false;
  if (halle.prochaineMain <= 0 || halle.verins.some((v) => v.phase === "calme" && v.colere >= VERIN.colere)) return false;
  const actifs = halle.ennemis.filter(attaqueEnCours);
  if (actifs.length >= 2) return false;
  return ennemi.degats !== "boulet" || (!actifs.some((e) => e.degats === "boulet")
    && !halle.tirs.some((tir) => tir.etat === "file" && !tir.renvoye));
}

function agirEnnemi(scene, boss, ennemi, delta, temps) {
  // Chacun s’approche, prévient, frappe, puis souffle.
  const { ouvrier } = boss;
  const dx = ouvrier.x - ennemi.x;
  const dy = ouvrier.y - ennemi.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (ennemi.etat === "marche") {
    ennemi.sens = dx < 0 ? -1 : 1;
    ennemi.repos -= delta;
    marcherEnnemi(boss, ennemi, dx, dy, distance, delta);
    // Un robot au corps à corps doit être à la bonne hauteur pour frapper.
    const aligne = ennemi.sorte === "drone" || ennemi.sorte === "tourelle" || Math.abs(dy) < 46;
    if (distance < ennemi.portee && aligne && ennemi.repos <= 0 && !boss.cinematique && peutAttaquerHalle(boss, ennemi)) {
      boss.halle.prochaineAttaque = boss.age + 650;
      changerEtatMachine(ennemi, "alerte");
      ennemi.vise = Math.atan2(dy, dx);
      ennemi.tirs = 0;
      if (ennemi.sorte === "ouvrier") scene.sonCombat?.("fonderieScie", 1.5);
    }
  } else if (ennemi.etat === "alerte") {
    annoncerEnnemi(boss, ennemi);
    // Les tireurs gardent le joueur en joue jusqu’à la dernière seconde.
    if (ennemi.degats === "boulet" && ennemi.temps < 0.7 * ennemi.alerte) ennemi.vise = Math.atan2(dy, dx);
    if (ennemi.temps >= ennemi.alerte) changerEtatMachine(ennemi, "frappe");
  } else {
    frapperOuvrier(scene, boss, ennemi, delta, temps);
    if (ennemi.temps >= ennemi.frappe) {
      changerEtatMachine(ennemi, "marche");
      ennemi.repos = HALLE_SORTES[ennemi.sorte].repos;
    }
  }
}

function marcherEnnemi(boss, ennemi, dx, dy, distance, delta) {
  // Les robots au sol foncent vers la machine et s’écartent les uns des autres. Le drone garde ses distances.
  if (ennemi.sorte === "tourelle") return;
  let versX = dx / distance;
  let versY = dy / distance;
  if (ennemi.sorte === "drone") {
    const loin = distance - 330;
    const tourne = 0.7 * ennemi.cote;
    const approche = Math.max(-1, Math.min(1, loin / 90));
    versX = dx / distance * approche - dy / distance * tourne;
    versY = dy / distance * approche + dx / distance * tourne;
  } else if (distance < 100) {
    // Arrivé contre la machine, il ne corrige plus que sa hauteur.
    versX = 0;
    versY = Math.sign(dy) * Math.min(1, Math.abs(dy) / 40);
  }
  for (const autre of boss.halle.ennemis) {
    if (autre === ennemi || autre.etat === "vole" || autre.etat === "porte") continue;
    const ecartX = ennemi.x - autre.x;
    const ecartY = ennemi.y - autre.y;
    const ecart = Math.hypot(ecartX, ecartY) || 1;
    if (ecart < 90) {
      versX += ecartX / ecart * 0.7;
      versY += ecartY / ecart * 0.7;
    }
  }
  const pas = ennemi.vitesse * delta / 1000;
  ennemi.x = Math.max(-985, Math.min(985, ennemi.x + versX * pas));
  ennemi.y = Math.max(-255, Math.min(485, ennemi.y + 0.85 * versY * pas));
  ennemi.marche += pas;
  if (ennemi.sorte === "drone") return;
  for (const verin of boss.halle.verins) {
    // Les vérins se contournent par l’avant.
    if (Math.abs(ennemi.x - verin.x) < verin.demiX + 20 && Math.abs(ennemi.y - verin.y) < verin.demiY + 14) ennemi.y = verin.y + verin.demiY + 14;
  }
}

function annoncerEnnemi(boss, ennemi) {
  // Montre au sol la zone du coup à venir, avec les couleurs habituelles.
  const part = ennemi.temps / ennemi.alerte;
  if (ennemi.sorte === "ouvrier") dessinerZoneFonderie(boss.dessin, ennemi.x + ennemi.sens * 84, ennemi.y, 74, 40, part, false);
  else if (ennemi.sorte === "garde") dessinerZoneFonderie(boss.dessin, ennemi.x + ennemi.sens * 150, ennemi.y, 150, 36, part, false);
  else {
    // Un pointillé montre la ligne de tir.
    for (let i = 1; i < 12; i++) {
      boss.dessin.fillStyle(0xff8a3c, 0.25 + 0.5 * part);
      boss.dessin.fillRect(ennemi.x + Math.cos(ennemi.vise) * 44 * i - 5, ennemi.y + Math.sin(ennemi.vise) * 44 * i - 3, 10, 6);
    }
  }
}

function frapperOuvrier(scene, boss, ennemi, delta, temps) {
  // Porte le coup annoncé : la scie tranche, le garde charge, les autres tirent.
  const { ouvrier } = boss;
  const debut = ennemi.temps - delta <= 0;
  if (ennemi.sorte === "ouvrier") {
    if (ennemi.temps < 90) dessinerZoneFonderie(boss.dessin, ennemi.x + ennemi.sens * 84, ennemi.y, 74, 40, 1, true);
    const dedans = Math.abs(ouvrier.x - ennemi.x - ennemi.sens * 84) < 74 + 24 && Math.abs(ouvrier.y - ennemi.y) < 40;
    if (debut && dedans) blesserOuvrier(scene, boss, FONDERIE_DEGATS[ennemi.degats], ennemi, temps);
  } else if (ennemi.sorte === "garde") {
    ennemi.x = Math.max(-985, Math.min(985, ennemi.x + ennemi.sens * 560 * delta / 1000));
    ennemi.marche += 560 * delta / 1000;
    if (Math.abs(ouvrier.x - ennemi.x) > 88 || Math.abs(ouvrier.y - ennemi.y) > 42) return;
    const effet = blesserOuvrier(scene, boss, FONDERIE_DEGATS[ennemi.degats], ennemi, temps);
    // Contre le bouclier du joueur, c’est lui qui s’envole.
    if (effet === "pare") projeter(ennemi, ouvrier.vise, 700, 200);
    else ennemi.temps = ennemi.frappe;
  } else {
    const voulus = ennemi.sorte === "tourelle" ? 3 : 1;
    if (ennemi.tirs < voulus && ennemi.temps >= ennemi.tirs * 140) {
      ennemi.tirs++;
      tirerBoulet(scene, boss, ennemi);
    }
  }
}

function tirerBoulet(scene, boss, tireur) {
  // Lance un boulet incandescent, qui vole à hauteur de poitrine.
  const image = scene.add.image(tireur.x, tireur.y, "fonderie-boulet", 0).setScale(2);
  boss.halle.tirs.push({ tir: true, sorte: "boulet", image, x: tireur.x + Math.cos(tireur.vise) * 60, y: tireur.y + Math.sin(tireur.vise) * 30, hauteur: TIR.hauteur, vx: Math.cos(tireur.vise) * TIR.vitesse, vy: Math.sin(tireur.vise) * TIR.vitesse, vh: 0, etat: "file", temps: 0, renvoye: false, lance: false, touches: [] });
  scene.sonCombat?.("fonderieTir", 0.92 + 0.16 * Math.random());
}

function avancerBoulets(scene, boss, delta, temps) {
  // Un boulet touche la machine, ou rebondit sur son bouclier et repart vers les robots.
  const { halle, ouvrier } = boss;
  for (const tir of [...halle.tirs]) {
    if (!halle.tirs.includes(tir)) continue;
    tir.temps += delta;
    tir.image.setFrame(Math.floor(tir.temps / 70) % 3);
    if (tir.etat === "porte") {
      poserCorpsHalle(scene, boss, tir, 30);
      continue;
    }
    if (tir.etat === "vole") {
      // Relancé par la pince, il garde sa hauteur et devient dangereux pour les robots.
      tir.etat = "file";
      tir.renvoye = true;
      tir.temps = 0;
    }
    tir.x += tir.vx * delta / 1000;
    tir.y += tir.vy * delta / 1000;
    if (tir.temps > TIR.vie || Math.abs(tir.x) > 1040 || tir.y < -300 || tir.y > 540) {
      retirerTir(boss, tir);
      continue;
    }
    if (tir.renvoye) {
      if (heurterEnVol(scene, boss, tir, 2) || tir.touches.length) {
        semerGrains(boss, tir.x, tir.y - tir.hauteur, 14, { force: 300, gravite: 500, duree: 400, couleurs: FONDERIE_BRAISES });
        retirerTir(boss, tir);
        continue;
      }
    } else if (Math.abs(tir.x - ouvrier.x) < TIR.rayonX && Math.abs(tir.y - ouvrier.y) < TIR.rayonY) {
      const effet = blesserOuvrier(scene, boss, FONDERIE_DEGATS.boulet, { x: tir.x - tir.vx, y: tir.y - tir.vy }, temps);
      if (effet === "pare") {
        tir.vx *= -1.5;
        tir.vy *= -1.5;
        tir.renvoye = true;
        tir.temps = 0;
      } else if (effet === "touche") {
        semerGrains(boss, tir.x, tir.y - tir.hauteur, 18, { force: 320, gravite: 500, duree: 420, couleurs: FONDERIE_BRAISES });
        retirerTir(boss, tir);
        continue;
      }
    }
    poserCorpsHalle(scene, boss, tir, 34);
  }
}

function retirerTir(boss, tir) {
  // Oublie un boulet et son dessin.
  boss.halle.tirs.splice(boss.halle.tirs.indexOf(tir), 1);
  tir.image.destroy();
}

function dessinerEnnemi(scene, boss, ennemi) {
  // Choisit le dessin selon le geste : marche, alerte, frappe ou culbute.
  const { sorte, etat, temps, image } = ennemi;
  let dessin = 0;
  if (sorte === "drone") dessin = etat === "alerte" || etat === "frappe" ? 4 + Math.floor(temps / 90) % 2 : Math.floor(temps / 60) % 4;
  else if (sorte === "tourelle") dessin = etat === "alerte" ? 1 + Math.floor(temps / 80) % 2 : etat === "frappe" ? (temps % 140 < 70 ? 3 : 0) : 0;
  else if (etat === "vole" || etat === "porte") dessin = 9 + (etat === "vole" ? Math.floor(temps / 85) % 4 : 1);
  else if (etat === "alerte") dessin = 6 + Math.floor(temps / 70) % 2;
  else if (etat === "frappe") dessin = sorte === "garde" ? Math.floor(ennemi.marche / 16) % 6 : 8;
  else dessin = Math.floor(ennemi.marche / 13) % 6;
  image.setFrame(dessin).setFlipX(ennemi.sens < 0).setOrigin(ennemi.sens < 0 ? 1 - ennemi.axe : ennemi.axe, ennemi.pied);
  image.setTint(ennemi.choc > 90 ? 0xffc890 : 0xffffff);
  if (sorte === "drone" && etat !== "vole" && etat !== "porte") ennemi.hauteur = DRONE_HAUTEUR + 6 * Math.round(Math.sin(temps / 260));
  poserCorpsHalle(scene, boss, ennemi, sorte === "drone" ? 60 : 84);
}

function avancerMains(scene, boss, delta, temps) {
  // Une main géante suit la machine, s’arrête, puis s’écrase. Elle reste un instant au sol : on peut la frapper.
  const { halle, ouvrier } = boss;
  const { main: repos } = HALLE_NIVEAUX[niveauHalle(boss)];
  // Les quatre secondes de répit commencent quand la main devient disponible.
  if (repos && !boss.cinematique) halle.prochaineMain -= delta;
  if (repos && halle.prochaineMain <= 0 && !halle.mains.length && !boss.cinematique && voieLibreHalle(halle)) {
    halle.prochaineMain = repos;
    const image = scene.add.image(ouvrier.x, ouvrier.y, "fonderie-bras", 0).setOrigin(92 / 170, 286 / 300).setScale(2);
    halle.mains.push({ image, x: ouvrier.x, y: ouvrier.y, etat: "suivi", temps: 0, demiX: 80, demiY: 40 });
    scene.sonCombat?.("fonderiePinceSuit", 0.8);
  }
  for (const main of [...halle.mains]) {
    main.temps += delta;
    let hauteur = MAIN.hauteur;
    if (main.etat === "suivi") {
      const suite = 1 - Math.exp(-delta / MAIN.retard);
      main.x += (ouvrier.x - main.x) * suite;
      main.y += (ouvrier.y - main.y) * suite;
      hauteur = 330 + 430 * (1 - adoucir(main.temps / 700));
      dessinerCercleDanger(boss.dessin, main.x, main.y, MAIN.rayon, 0.4 * main.temps / MAIN.suivi, false);
      if (main.temps >= MAIN.suivi) changerEtatMachine(main, "verrou");
    } else if (main.etat === "verrou") {
      hauteur = 330 + 4 * (Math.floor(main.temps / 50) % 2);
      dessinerCercleDanger(boss.dessin, main.x, main.y, MAIN.rayon, 0.4 + 0.6 * main.temps / MAIN.verrou, false);
      if (main.temps >= MAIN.verrou) changerEtatMachine(main, "chute");
    } else if (main.etat === "chute") {
      hauteur = 330 * (1 - Math.min(1, main.temps / MAIN.chute) ** 2);
      dessinerCercleDanger(boss.dessin, main.x, main.y, MAIN.rayon, 1, true);
      if (main.temps >= MAIN.chute) ecraserSousMain(scene, boss, main, temps);
    } else if (main.etat === "sol") {
      hauteur = 0;
      if (main.temps >= MAIN.sol || boss.cinematique) changerEtatMachine(main, "montee");
    } else {
      hauteur = MAIN.hauteur * adoucir(main.temps / MAIN.montee);
      if (main.temps >= MAIN.montee) {
        main.image.destroy();
        halle.mains.splice(halle.mains.indexOf(main), 1);
        continue;
      }
    }
    const ferme = main.etat === "sol" ? 2 : main.etat === "suivi" ? 0 : 1;
    main.image.setPosition(2 * Math.round(main.x / 2), 2 * Math.round((main.y + 24 - hauteur) / 2)).setFrame(ferme);
    main.image.setDepth(main.etat === "sol" ? profondeurFonderie(scene, main.y) : 4.1);
    boss.ombre.fillStyle(0x05070c, 0.4).fillEllipse(main.x, main.y, 190 - hauteur / 8, 70 - hauteur / 20);
  }
}

function ecraserSousMain(scene, boss, main, temps) {
  // Le choc blesse la machine, mais aussi les robots restés dessous.
  changerEtatMachine(main, "sol");
  scene.sonCombat?.("fonderieMainTombe");
  scene.cameras.main.shake(260, 0.013);
  semerGrains(boss, main.x, main.y, 30, { force: 420, gravite: 600, duree: 600, taille: 8, couleurs: [0x5d7f8a, 0x384048, 0x94b2b4] });
  const { ouvrier, halle } = boss;
  if (Math.hypot(ouvrier.x - main.x, ouvrier.y - main.y) < MAIN.rayon) blesserOuvrier(scene, boss, FONDERIE_DEGATS.main, main, temps);
  for (const ennemi of [...halle.ennemis]) {
    if (ennemi.sorte !== "drone" && ennemi.etat !== "porte" && Math.hypot(ennemi.x - main.x, ennemi.y - main.y) < MAIN.rayon) frapperEnnemi(scene, boss, ennemi, 4, Math.atan2(ennemi.y - main.y, ennemi.x - main.x), "marteau");
  }
}

function repousserMain(scene, boss, main) {
  // Frappée au sol, la main lâche une bobine et remonte aussitôt.
  changerEtatMachine(main, "montee");
  creerObjet(scene, boss, main.x, Math.min(470, main.y + 40), 1, 0);
  semerGrains(boss, main.x, main.y - 60, 26, { force: 480, gravite: 700, duree: 600, taille: 8, couleurs: FONDERIE_ACIER });
  boss.halle.prochaineMain += 1500;
}

const NEKHAROS_COUP = 1550;
const NEKHAROS_VOL = 640;
const NEKHAROS_IMPACT = NEKHAROS_COUP + NEKHAROS_VOL;

function demarrerNekharos(scene) {
  // Le corps sert aux collisions, la toile laisse de la place aux bras et au tombeau.
  const x = scene.joueur.x + Math.min(285, scene.scale.width * 0.27);
  const y = scene.joueur.y - Math.min(100, scene.scale.height * 0.15);
  const boss = scene.add.rectangle(x, y, 154, 222).setVisible(false);
  initialiserBoss(scene, boss, "Colosse Nekhâros", vieBoss(scene, 2400));
  const cle = "nekharos";
  boss.toile = scene.textures.exists(cle) ? scene.textures.get(cle) : scene.textures.createCanvas(cle, 360, 360);
  boss.sprite = scene.add.image(x, y, cle).setScale(2).setDepth(1.5);
  boss.couvercle = scene.add.image(x, y, "nekharos-dalle", 0).setDepth(1.6).setVisible(false);
  boss.bloc = scene.add.image(x, y, "nekharos-bloc").setScale(2).setDepth(3).setVisible(false);
  boss.ombre = scene.add.graphics().setDepth(-0.2);
  boss.dessin = scene.add.graphics().setDepth(4);
  Object.assign(boss, {
    nekharos: true, avancer: avancerNekharos, messageVictoire: "NEKHÂROS VAINCU !",
    age: 0, repos: 500, salve: 0, tour: 0, pas: 0, sens: -1, impactTemps: 0,
    enrageTemps: 0, hauteurSaut: 0, solide: false, dernierPied: -4000,
  });
  creerHudBoss(scene, boss);
  scene.sonCombat("anubisSable");
}

function fractionNekharos(t, debut, duree) {
  // Ramène un intervalle de l’animation entre zéro et un.
  return Math.max(0, Math.min(1, (t - debut) / duree));
}

function chocNekharos(scene, son, force = 0.012) {
  // Synchronise le son grave et le tremblement avec le contact au sol.
  scene.sonCombat(son);
  scene.cameras.main.shake(210, force, true);
}

function avancerNekharos(scene, b, delta, temps) {
  // Traverse une seule étape du duel par image.
  const avant = b.age;
  // Laisse durer les plans d’installation et les appuis, mais garde le coup de pied sec.
  let vitesse = 1;
  if (b.etat === "arrivee") {
    if (b.age < NEKHAROS_COUP) vitesse = 0.48;
    else if (b.age > 2310 && b.age < 3210) vitesse = 0.29;
    else if (b.age >= 3210 && b.age < 3610) vitesse = 0.51;
    else if (b.age >= 3610) vitesse = 0.39;
  }
  b.bloc.setVisible(false);
  b.age += delta * vitesse;
  if (b.phase2) b.enrageTemps += delta;
  actualiserImpactBoss(b, delta);
  if (b.etat === "arrivee") {
    if (avant < 360 && b.age >= 360) chocNekharos(scene, "anubisSable", 0.006);
    if (avant < 1160 && b.age >= 1160) chocNekharos(scene, "anubisPose");
    if (avant < 1400 && b.age >= 1400) scene.sonCombat("anubisFend");
    if (avant < NEKHAROS_COUP && b.age >= NEKHAROS_COUP) chocNekharos(scene, "anubisBrise", 0.024);
    if (avant < NEKHAROS_IMPACT && b.age >= NEKHAROS_IMPACT) chocNekharos(scene, "anubisImpact", 0.018);
    if (avant < 2510 && b.age >= 2510) chocNekharos(scene, "anubisPas", 0.004);
    if (avant < 2620 && b.age >= 2620) chocNekharos(scene, "anubisPas", 0.006);
    if (avant < 3610 && b.age >= 3610) chocNekharos(scene, "anubisPose", 0.02);
    if (avant < 3720 && b.age >= 3720) scene.sonCombat("nekharosCri");
    b.hud.setVisible(true).setAlpha(fractionNekharos(b.age, 3700, 750));
    if (b.age >= 4700) {
      b.solide = true;
      b.etat = "combat";
      scene.ennemis.push(b);
    }
  } else if (b.etat === "vaincu") {
    finirNekharos(scene, b, delta);
    if (!b.active) return false;
  } else if (!b.phase2 && b.pv <= b.pvMax / 2) {
    if (b.etat !== "enrage") {
      interrompreAttaqueBoss(scene, b);
      b.course = false;
      b.etat = "enrage";
      scene.sonCombat("anubisRompt");
    }
    b.enrageTemps += delta;
    if (b.enrageTemps >= 1450 && b.enrageTemps - delta < 1450) chocNekharos(scene, "anubisCri");
    if (b.enrageTemps >= 2350) {
      b.phase2 = true;
      b.etat = "combat";
      b.tour = 0;
      b.repos = 430;
    }
  } else {
    combattreNekharos(scene, b, delta, temps);
  }
  actualiserVieBoss(b, delta, b.pvMax * 0.45);
  dessinerNekharos(scene, b);
  return false;
}

function combattreNekharos(scene, b, delta, temps) {
  // Le piétinement peut interrompre l’alternance à distance sans la remettre à zéro.
  const j = scene.joueur;
  const dx = j.x - b.x;
  const dy = j.y - b.y;
  const distance = Math.hypot(dx, dy);
  b.course = false;
  if (!b.attaque) {
    b.sens = Math.sign(dx) || b.sens;
    b.repos -= delta;
    const pierre = !b.phase2 && b.tour % 2 === 0;
    const tropLoin = pierre ? 620 : 370;
    if (distance > tropLoin || (b.poursuite && distance > 182)) {
      b.poursuite = true;
      b.course = true;
      const pas = Math.min(distance - 178, delta * 0.31);
      b.pas += pas / 22;
      b.x += dx * pas / distance;
      b.y += dy * pas / distance;
      return;
    }
    b.poursuite = false;
    if (b.repos > 0) return;
    let type;
    if (distance <= 238 && b.age - b.dernierPied >= 1520 && b.pietinements !== 2) {
      type = "pied";
      b.dernierPied = b.age;
      b.pietinements = (b.pietinements || 0) + 1;
    } else {
      b.pietinements = 0;
      const cycle = b.phase2 ? ["rayon", "tempete"] : ["bloc", "bande"];
      type = cycle[b.tour++ % 2];
    }
    let reste = 1;
    if (type === "bloc") reste = Math.min(3, ++b.salve);
    if (type === "rayon") reste = 5;
    if (type === "bande") reste = 2;
    b.attaque = { type, reste, t: 0, x: j.x, y: j.y, touches: new Set() };
    if (type === "bloc" || (type === "bande" && distance < 250)) prendreDistanceNekharos(scene, b, b.attaque);
    if (type === "tempete") chocNekharos(scene, "anubisCri");
  }
  const a = b.attaque;
  if (a.recul) {
    const r = a.recul;
    r.t += delta;
    const p = fractionNekharos(r.t, 0, 490);
    b.x = r.x + r.dx * p;
    b.y = r.y + r.dy * p;
    if (p === 1) {
      a.recul = null;
      a.x = j.x;
      a.y = j.y;
      b.sens = Math.sign(j.x-b.x) || b.sens;
    }
    return;
  }
  a.t += delta;
  if (a.type === "pied" || a.type === "bloc") frapperSolNekharos(scene, b, a, temps, delta);
  if (a.type === "bande") saisirNekharos(scene, b, a, temps, delta);
  if (a.type === "rayon") tirerNekharos(scene, b, a, temps, delta);
  if (a.type === "tempete") tempeteNekharos(scene, b, a, temps);
}

function prendreDistanceNekharos(scene, b, a) {
  // Recule en un bond avant de viser. La distance est limitée pour garder les deux combattants à l’écran.
  const largeur = scene.scale.width;
  const portee = Math.min(a.type === "bloc" ? 515 : 385, Math.max(285, largeur - 215));
  const dx = a.x - b.sens * portee - b.x;
  if (Math.abs(dx) < 48 || Math.hypot(a.x-b.x, a.y-b.y) >= portee) return;
  a.recul = { x: b.x, y: b.y, dx, dy: a.y-b.y, t: 0 };
}

function suiteNekharos(scene, b, a) {
  // Vise à nouveau entre deux tirs et laisse souffler le joueur en fin de série.
  a.reste--;
  if (!a.reste) {
    b.attaque = null;
    b.repos = a.type === "pied" ? 460 : (b.phase2 ? 540 : 740);
    return;
  }
  b.sens = Math.sign(scene.joueur.x - b.x) || b.sens;
  a.t = 0;
  a.x = scene.joueur.x;
  a.y = scene.joueur.y;
  a.touches.clear();
  if (a.type === "bloc") prendreDistanceNekharos(scene, b, a);
}

function toucherNekharos(scene, a, j, x, y, force, temps) {
  // Un même impact ne peut toucher chaque membre du duo qu’une fois.
  if (a.touches.has(j) || j.aTerre || temps < j.prochainDegat) return;
  a.touches.add(j);
  infligerDegatsJoueur(j, degatsBoss(scene, force), x, y, temps, scene);
}

function frapperSolNekharos(scene, b, a, temps, delta) {
  // Le bloc retombe au centre du cercle annoncé, comme le talon.
  const bloc = a.type === "bloc";
  const impact = bloc ? 1140 : 780;
  const rayon = bloc ? 87 : 112;
  if (bloc) {
    const sol = b.ombre;
    const p = fractionNekharos(a.t, 210, 150) - fractionNekharos(a.t, 840, 420);
    sol.fillStyle(0x592c2a, 0.9 * p).fillEllipse(b.x, b.y + 94, 102, 42);
    sol.lineStyle(4, 0xf8bd55, p).strokeEllipse(b.x, b.y + 94, 102, 42);
    if (a.t >= 370 && a.t - delta < 370) chocNekharos(scene, "anubisSable", 0.005);
    if (a.t >= 320 && a.t < 680) dessinerEclatsBoss(b.dessin, b.x, b.y + 94, (a.t - 320) / 360, 93, 0xffc364);
  }
  dessinerCercleDanger(b.ombre, a.x, a.y, rayon, a.t / impact, a.t >= impact);
  if (a.t >= impact) {
    if (a.t - delta < impact) chocNekharos(scene, "anubisImpact", bloc ? 0.012 : 0.023);
    dessinerEclatsBoss(b.dessin, a.x, a.y, (a.t - impact) / 300, rayon, 0xffc364);
    if (a.t < impact + 140) {
      for (const j of scene.membres || [scene.joueur]) {
        if (joueurDansCercle(j, a.x, a.y, rayon)) toucherNekharos(scene, a, j, b.x, b.y, bloc ? 18 : 24, temps);
      }
    }
  }
  if (a.t >= impact + 300) suiteNekharos(scene, b, a);
}

function pointeBandeNekharos(b, a) {
  // Une même trajectoire guide le bout visible du tissu et le test de capture.
  const p = fractionNekharos(a.t,540,300) - fractionNekharos(a.t,880,230);
  const x = b.x + b.sens * (a.reste === 2 ? 130 : 198);
  const y = b.y - 60;
  return { x: x+(a.x-x)*p, y: y+(a.y-y)*p - 25*Math.sin(Math.PI*p) };
}

function saisirNekharos(scene, b, a, temps, delta) {
  // Le bout de la bande va jusqu’à la position annoncée puis tire sa victime vers le poing libre.
  if (!a.victime) {
    if (a.t < 540) return;
    if (a.t - delta < 540) scene.sonCombat("anubisTranche");
    const pointe = pointeBandeNekharos(b, a);
    for (const j of scene.membres || [scene.joueur]) {
      if (a.t > 880 || j.aTerre || temps < j.prochainDegat || !joueurDansCercle(j, pointe.x, pointe.y, 37)) continue;
      a.victime = j;
      a.prise = a.t;
      a.x = j.x;
      a.y = j.y;
      scene.sonCombat("anubisSaisie");
      break;
    }
    if (a.t >= 1110) suiteNekharos(scene, b, a);
    return;
  }
  const j = a.victime;
  const t = a.t - a.prise;
  const p = fractionNekharos(t, 130, 270) ** 2;
  if (t >= 130 && t-delta < 130) scene.sonCombat("anubisTraine");
  const recul = 1 - (1 - fractionNekharos(t, 520, 460)) ** 3;
  j.x = a.x + (b.x + b.sens * 125 - a.x) * p + b.sens * 320 * recul;
  j.y = a.y + (b.y - a.y) * p - 54 * Math.sin(Math.PI * recul);
  if (t >= 520 && t - delta < 520) {
    chocNekharos(scene, "anubisPoing", 0.023);
    toucherNekharos(scene, a, j, b.x, b.y, 28, temps);
  }
  if (t >= 980) {
    a.reste = 1;
    suiteNekharos(scene, b, a);
  }
}

function tirerNekharos(scene, b, a, temps, delta) {
  // Le trait fin verrouille la direction avant chaque impulsion verte.
  const y = b.y - 40;
  const angle = Math.atan2(a.y - y, a.x - b.x);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const actif = a.t >= 510;
  const g = b.dessin;
  if (actif && a.t - delta < 510) scene.sonCombat("anubisRayon");
  g.lineStyle(actif ? 32 : 3, 0x00ff81, actif ? 0.55 : 0.85).lineBetween(b.x, y, b.x + dx * 1600, y + dy * 1600);
  if (actif) {
    g.lineStyle(12, 0xeaffbf).lineBetween(b.x, y, b.x + dx * 1600, y + dy * 1600);
    for (const j of scene.membres || [scene.joueur]) {
      const distance = (j.x - b.x) * dx + (j.y - y) * dy;
      if (distance >= 0 && distance < 1600 && Math.abs((j.x - b.x) * dy - (j.y - y) * dx) < 28) {
        toucherNekharos(scene, a, j, b.x, y, 13, temps);
      }
    }
  }
  if (a.t >= 690) suiteNekharos(scene, b, a);
}

function tempeteNekharos(scene, b, a, temps) {
  // Quatre tourbillons orbitent en alternant expansion et resserrement.
  if (!a.vents) a.vents = [];
  const t = Math.max(0, a.t - 900) / 1000;
  const rayon = 222 + 110 * Math.sin(t * 2.4);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + t * 1.65;
    const x = b.x + rayon * Math.cos(angle);
    const y = b.y + rayon * Math.sin(angle);
    dessinerCercleDanger(b.ombre, x, y, 44, a.t / 900, t > 0);
    if (!a.vents[i]) a.vents[i] = scene.add.image(x, y, "nekharos-vent", 0).setOrigin(0.5, 0.91).setDepth(4);
    const vent = a.vents[i];
    const taille = Math.min(1, a.t / 900, (5400 - a.t) / 300);
    vent.setPosition(x, y).setScale(1.25, Math.max(0, 1.4 * taille));
    vent.setFrame((Math.floor(a.t / 48) + 3*i) % 12);
    for (const j of scene.membres || [scene.joueur]) {
      if (t > 0 && joueurDansCercle(j, x, y, 44) && temps >= j.prochainDegat && !j.aTerre) {
        infligerDegatsJoueur(j, degatsBoss(scene, 12), x, y, temps, scene);
      }
    }
  }
  if (a.t >= 5400) {
    for (const vent of a.vents) vent.destroy();
    suiteNekharos(scene, b, a);
  }
}

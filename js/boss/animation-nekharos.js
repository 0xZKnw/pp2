// Chaque ligne des deux planches contient douze poses, de la préparation au geste tenu.
const posesNekharos = {
  garde: 0, course: 1, arrache: 3, souleve: 4, lance: 5, pied: 6, sol: 7,
  elan: 8, cri: 11, rayon: 12, genoux: 13, retour: 14, mue: 15,
};

function poseNekharos(b) {
  // Choisit le dessin selon le temps du geste, indépendamment de la fréquence de l’écran.
  const a = b.attaque;
  const f = fractionNekharos;
  if (b.etat === "vaincu") return ["genoux", f(b.vaincuTemps, 100, 670) ** 2];
  if (b.etat === "enrage") {
    if (b.enrageTemps < 1570) return ["mue", f(b.enrageTemps, 130, 1340)];
    return ["cri", 1 - f(b.enrageTemps, 1890, 460)];
  }
  if (b.age < 4500) return ["cri", f(b.age, 3660, 230) - f(b.age, 4130, 370)];
  if (b.course) return ["course", (b.pas / (Math.PI * 2)) % 1];
  if (!a) return ["garde", (b.age % 1220) / 1220];
  const t = a.t;
  if (a.recul) return ["course", (a.recul.t/310)%1];
  if (a.type === "bloc") {
    if (t < 320) return ["arrache", t / 320];
    if (t < 710) return ["souleve", f(t, 320, 308)];
    if (t < 1010) return ["lance", f(t, 710, 124)];
    return ["retour", f(t, 1010, 390)];
  }
  if (a.type === "pied") {
    if (t < 780) return ["pied", f(t,0,490)*(1-f(t,650,160))];
    return ["sol", f(t,855,225)];
  }
  if (a.type === "rayon") return ["rayon", f(t, 0, 490) - f(t, 550, 140)];
  return ["cri", f(t, 0, 500) - f(t, 1210, 480)];
}

function imageNekharos(c, scene, nom, numero, x, y) {
  // Copie une case de la planche Phaser sans lisser les pixels.
  const caseImage = scene.textures.getFrame(nom, numero);
  const { cutX, cutY, cutWidth, cutHeight } = caseImage;
  c.drawImage(caseImage.source.image, cutX, cutY, cutWidth, cutHeight, Math.round(x), Math.round(y), cutWidth, cutHeight);
}

function fissureNekharos(c, p, couleur) {
  // Les fissures progressent de la gemme vers les bords, par petits segments irréguliers.
  for (let i = 0; i < 9; i++) {
    const angle = 2.4 * i;
    const longueur = (25 + i * 4) * p;
    for (let j = 0; j < longueur; j++) {
      const ecart = 2 * Math.sin(j * 0.41 + i) + 3 * Math.sin(j * 0.19);
      const x = Math.round(j * Math.cos(angle) - ecart * Math.sin(angle));
      const y = Math.round(j * Math.sin(angle) + ecart * Math.cos(angle));
      c.fillStyle = "#30162b";
      c.fillRect(x, y, 3, 3);
      c.fillStyle = couleur;
      c.fillRect(x, y, 1, 2);
    }
  }
}

function tombeNekharos(c, scene, b, zoom) {
  // La tombe reste couchée. Le bord avant cache le corps jusqu'à la prise d'appui.
  const t = b.age;
  const f = fractionNekharos;
  const monte = 1 - f(t, 150, 1000);
  const chute = f(t, 3740, 820);
  const vibration = t < 1150 || (t > 1390 && t < NEKHAROS_COUP) ? Math.round(2 * Math.sin(t / 17)) : 0;
  const hauteur = Math.round(122 * (monte ** 2 + chute ** 2));
  c.save();
  c.beginPath();
  c.rect(-180,-180,360,190);
  c.clip();
  c.translate(vibration,hauteur);
  imageNekharos(c,scene,"nekharos-tombeau",undefined,-112,-88);
  c.restore();
  if (t < NEKHAROS_COUP) {
    // Le couvercle suit la même ligne de sable que les parois tant qu'il est scellé.
    c.save();
    c.beginPath();
    c.rect(-180,-180,360,190);
    c.clip();
    c.translate(vibration,hauteur-77);
    imageNekharos(c,scene,"nekharos-dalle",0,-128,-128);
    c.restore();
  }
  // La dune recouvre le pied de la maçonnerie, même quand les grains ont fini de tomber.
  c.save();
  c.globalAlpha = Math.min(1, (1-monte)*4, (1-chute)*4);
  for (let x = -115; x <= 115; x++) {
    const bord = Math.min(1,(115-Math.abs(x))/15);
    const crete = 5 + 2*Math.sin(x/12) + Math.cos(x/3) + Math.sin(x*3.1);
    const sol = Math.round(12 + Math.min(0,x+60)*0.22);
    const h = Math.round(bord * (crete + (Math.abs(x)/38)**2));
    c.fillStyle = "#573135";
    c.fillRect(x,sol-h,1,h+2);
    c.fillStyle = "#ac5f39";
    c.fillRect(x,sol-h,1,h);
    c.fillStyle = x%5 ? "#e59d50" : "#fbc577";
    c.fillRect(x,sol-h,1,Math.ceil(h/3));
  }
  c.restore();
  b.ombre.fillStyle(0x33172a, 0.32 * (1-monte) * (1-chute));
  b.ombre.fillEllipse(b.x+24*zoom, b.y+13*zoom, 437*zoom, 49*zoom);
}

function envolDalleNekharos(scene, b, zoom) {
  // Un objet indépendant du corps permet de traverser l'arène au-delà de la texture du boss.
  const dalle = b.couvercle;
  const t = b.age;
  if (!dalle || t < NEKHAROS_COUP) return;
  if (t >= 5520) {
    dalle.destroy();
    b.couvercle = null;
    return;
  }
  if (!b.lancer) {
    b.lancer = { x: b.x, y: b.y, largeur: scene.scale.width, taille: zoom };
  }
  const depart = b.lancer;
  const vol = fractionNekharos(t,NEKHAROS_COUP,NEKHAROS_VOL);
  const penetration = fractionNekharos(t,NEKHAROS_IMPACT,85);
  const chute = fractionNekharos(t,4700,820);
  const arc = 4 * vol * (1-vol);
  const portee = Math.min(depart.largeur * 0.525, depart.largeur * 0.63 - 110*depart.taille);
  const x = depart.x + portee * vol;
  const sol = depart.y + 128 * depart.taille;
  const taille = depart.taille * (2 - 0.84 * vol - 0.25 * arc);
  // Vitesse horizontale constante, accélération verticale constante jusqu’au premier contact.
  const hauteur = -154 - 226*vol + 370*vol**2;
  const enfoncement = 46 * (1 - (1-penetration)**2);
  const y = depart.y + (hauteur + enfoncement + 245*chute**2) * depart.taille;
  // La jambe passe devant dès que la dalle quitte le rebord.
  dalle.setDepth(vol < 0.09 ? 1.6 : 1.4);
  dalle.setFrame(Math.round(vol*47)).setScale(taille).setPosition(x,y);
  const limite = Math.max(0, Math.min(256, Math.floor(128 + (sol-y)/taille)));
  dalle.setVisible(limite > 0);
  dalle.setCrop(0,0,256,limite);
  b.ombre.fillStyle(0x291329, 0.28 * (1-arc) * (1-chute));
  b.ombre.fillEllipse(x,depart.y+128*vol*depart.taille, 234*depart.taille, 42*depart.taille);
  if (vol < 1) return;
  const g = b.dessin;
  const choc = fractionNekharos(t,NEKHAROS_IMPACT,460);
  if (choc < 1) dessinerEclatsBoss(g,x,sol,choc,155*depart.taille,0xffcf78);
  for (let i = 0; i < 80; i++) {
    const bord = Math.min(1,i/14,(79-i)/14);
    const h = Math.round((11 + 3*Math.sin(i/6) + 2*Math.cos(i*3)) * bord * penetration * (1-chute));
    const dx = x + (i-48)*3*depart.taille;
    g.fillStyle(0x994c31).fillRect(dx,sol-h,4,h+1);
    g.fillStyle(i%4 ? 0xe5974e : 0xffd27d).fillRect(dx,sol-h,4,h*0.52);
  }
}

function sortieNekharos(c, scene, b) {
  // La jambe se replie avant que les doigts agrippent le rebord l'un après l'autre.
  const t = b.age;
  const f = fractionNekharos;
  if (t < 2410) {
    const p = f(t,1550,145) - f(t,2150,260);
    c.save();
    c.beginPath();
    c.rect(-90,-180,180,117);
    c.clip();
    c.translate(0, Math.round(32*(1-p)));
    imageNekharos(c,scene,"nekharos-pied",Math.round(p*7),-49,-202);
    c.restore();
  }
  const appui = f(t,2650,470);
  const bond = f(t,3120,490);
  if (t >= 2650) {
    c.save();
    if (t < 3120) {
      c.beginPath();
      c.moveTo(-100,-180);
      c.lineTo(110,-180);
      c.lineTo(110,-65);
      c.lineTo(-100,-62);
      c.closePath();
      c.clip();
    }
    const taille = 0.9 + 0.1*bond;
    c.translate(Math.round(15*(1-bond)), Math.round(4-81*appui + 77*bond**2 - 24*Math.sin(Math.PI*bond)));
    c.scale(taille,taille);
    const ligne = t < 3120 ? 16 : 17;
    const pose = Math.round((t < 3120 ? appui : bond)*11);
    imageNekharos(c,scene,"nekharos-1",ligne*12+pose,-120,-104);
    c.restore();
  }
  if (t < 3120) {
    for (const s of [-1,1]) {
      const prise = f(t,s < 0 ? 2410 : 2520,100);
      if (prise === 0) continue;
      c.save();
      c.translate(15+s*56,-63-s-10*Math.sin(Math.PI*prise));
      c.scale(prise,prise);
      imageNekharos(c,scene,"nekharos-pied",s < 0 ? 8 : 9,-72,-90);
      c.restore();
    }
  }
}

// Position du poing sur chaque image des deux lancers, par rapport au centre de la planche.
const mainsNekharos = [
  [45,8],[46,3],[47,-1],[47,-6],[48,-10],[49,-15],[50,-26],[50,-37],[51,-49],[51,-60],[52,-71],[52,-71],
  [52,-71],[4,-69],[-35,-55],[-65,-29],[-65,-29],[-65,-29],[-65,-29],[-53,-26],[-40,-23],[-28,-20],[-16,-18],[-3,-15],
  [9,-12],[9,-12],[9,-12],[27,1],[45,13],[45,13],[45,13],[45,12],[45,11],[45,10],[45,9],[45,8],
  [-57,8],[-56,4],[-54,0],[-53,-3],[-51,-7],[-50,-11],[-49,-23],[-48,-35],[-46,-48],[-45,-60],[-44,-72],[-44,-72],
  [-44,-72],[-71,-70],[-90,-56],[-99,-30],[-99,-30],[-99,-30],[-99,-30],[-92,-26],[-86,-22],[-79,-18],[-72,-14],[-66,-10],
  [-59,-6],[-59,-6],[-59,-6],[-45,3],[-32,12],[-32,12],[-32,12],[-37,11],[-42,10],[-47,10],[-52,9],[-57,8],
];

function gesteNekharos(a) {
  // Arme le bras, fouette l’air, tire puis frappe avec le bras libre.
  const f = fractionNekharos;
  const debut = a.reste === 2 ? 0 : 36;
  if (!a.victime) {
    const pose = 12*f(a.t,0,430) + 3*f(a.t,430,110) + 3*f(a.t,540,300) - 18*f(a.t,880,230);
    return debut + Math.round(pose);
  }
  const t = a.t - a.prise;
  return debut + Math.round(18 + 6*f(t,130,270) + 2*f(t,400,40) + 2*f(t,440,80) + 2*f(t,520,100) + 5*f(t,620,360));
}

function rubanNekharos(g, x, y, finX, finY, phase, amplitude) {
  // Les plis alternent entre ombre et lumière en suivant le mouvement du tissu.
  const dx = finX-x;
  const dy = finY-y;
  const longueur = Math.max(1, Math.hypot(dx,dy));
  const n = Math.ceil(longueur/4) + 14;
  let px = x;
  let py = y;
  for (let i=1; i<=n; i++) {
    const u = i/n;
    const onde = Math.sin(u*10-phase);
    const pli = Math.sin(Math.PI*u) * amplitude * onde;
    const cx = Math.round(x+u*dx-pli*dy/longueur);
    const cy = Math.round(y+u*dy+pli*dx/longueur);
    const largeur = 7 + 7*Math.abs(onde);
    g.lineStyle(largeur+4,0x33192e).lineBetween(px,py,cx,cy);
    g.lineStyle(largeur,onde<0 ? 0xb18054 : 0xe8c789).lineBetween(px,py,cx,cy);
    g.lineStyle(3,onde<0 ? 0xe8bc75 : 0xfff4bf).lineBetween(px,py-2,cx,cy-2);
    px=cx;
    py=cy;
  }
}

function dessinerBandesNekharos(b, a) {
  // Le tissu pend du poing, se déroule puis serre la victime avant de se dénouer.
  const g = b.dessin;
  const [mx,my] = mainsNekharos[gesteNekharos(a)];
  const x = b.x - b.sens*mx*2;
  const y = b.y + my*2;
  const f = fractionNekharos;
  const phase = a.t/67;
  if (!a.victime) {
    if (a.t < 540) {
      dessinerCercleDanger(b.ombre,a.x,a.y,37,a.t/540,false);
      rubanNekharos(g,x,y,x-b.sens*(25+55*f(a.t,240,290)),y+58,phase,17);
    } else {
      const bout = pointeBandeNekharos(b,a);
      const retour = f(a.t,880,230);
      const hauteur = 48*(1-f(a.t,540,265))+retour*57;
      rubanNekharos(g,x,y,bout.x+(x-bout.x)*retour,bout.y+hauteur+(y-bout.y)*retour,phase,7+hauteur*.65);
    }
    return;
  }
  const j = a.victime;
  const t = a.t - a.prise;
  if (t < 520) {
    const tours = f(t,0,150);
    rubanNekharos(g,x,y,j.x,j.y,phase,24*(1-tours)+3);
    for (let i=0; i<36*tours; i++) {
      const angle = i*Math.PI/6;
      if (Math.cos(angle)<0) continue;
      const tx = j.x+32*Math.sin(angle);
      const ty = j.y-22+i*1.3+6*Math.cos(angle);
      g.fillStyle(0x573040).fillRect(tx-9,ty-6,18,14);
      g.fillStyle(0xf4d498).fillRect(tx-9,ty-5,18,11);
      g.fillStyle(0xfff3bb).fillRect(tx-9,ty-5,18,3);
    }
  } else if (t < 770) {
    const p = (t-520)/250;
    const centre = b.x+b.sens*134;
    dessinerEclatsBoss(g,centre,b.y,p,125,0xffedb5);
    for (let i=-3; i<=3; i++) {
      g.lineStyle(5,0xffe6a3,1-p).lineBetween(centre,b.y+i*6,centre+b.sens*160*p,b.y+i*26*p);
    }
  }
}

function animerBlocNekharos(b, a) {
  // Le bloc quitte la texture du corps dès le ramassage pour atteindre les cibles éloignées.
  const f = fractionNekharos;
  if (a.t < 290 || a.t >= 1140) return;
  const vol = f(a.t,710,430);
  const x = b.x+(a.x-b.x)*vol;
  const y = b.y+78-300*f(a.t,320,350)+vol*(a.y-b.y+222)-70*Math.sin(vol*Math.PI);
  b.bloc.setVisible(true).setPosition(x,y).setRotation(b.sens*vol*4);
  b.ombre.fillStyle(0x321727,0.28).fillEllipse(x,b.y+94+vol*(a.y-b.y-94),92,31);
}

function corpsNekharos(c, scene, b) {
  // Lie les poses aux déplacements, à la chute du bloc et à l’ouverture de la gemme.
  if (b.attaque?.type === "bande" && !b.attaque.recul) {
    c.save();
    c.scale(-b.sens,1);
    imageNekharos(c, scene, "nekharos-bandes", gesteNekharos(b.attaque), -120,-104);
    c.restore();
    dessinerBandesNekharos(b,b.attaque);
    return;
  }
  const [pose, p] = poseNekharos(b);
  const numero = posesNekharos[pose] * 12 + Math.min(11, Math.floor(p * 12));
  const f = fractionNekharos;
  const a = b.attaque;
  c.save();
  if (a?.recul) c.translate(0,-29*Math.sin(Math.PI*a.recul.t/490));
  if (a?.type === "pied") {
    const avance = f(a.t,480,300) - f(a.t,855,225);
    const x = (a.x-b.x)/2-b.sens*58;
    const y = (a.y-b.y)/2-54;
    c.translate(x*avance, y*avance-12*Math.sin(Math.PI*avance));
    if (a.t >= 780) {
      const onde = f(a.t,780,300);
      b.dessin.lineStyle(7*(1-onde),0xffcf79,1-onde).strokeEllipse(a.x,a.y,80+260*onde,40+78*onde);
    }
  }
  if (pose === "rayon") c.translate(-b.sens * 7 * (f(a.t,510,40) - f(a.t,550,140)), 0);
  if (pose === "cri" && p > 0.85) {
    c.translate(Math.round(1.5 * Math.sin(b.age/12)), 0);
    if (b.etat === "arrivee") {
      for (let i=0; i<3; i++) {
        const onde = f(b.age,3850+i*67,220);
        if (onde > 0 && onde < 1) {
          b.dessin.lineStyle(5*(1-onde),0xffedb5,0.65*(1-onde));
          b.dessin.strokeEllipse(b.x+18*b.sens,b.y-110,40+400*onde,28+265*onde);
        }
      }
    }
  }
  c.scale(-b.sens, 1);
  imageNekharos(c, scene, b.phase2 ? "nekharos-2" : "nekharos-1", numero, -120, -104);
  if (pose === "rayon" || (pose === "mue" && p > 0.72) || (pose === "genoux" && b.vaincuTemps > 1260)) {
    const x = pose === "rayon" ? -9 : -3;
    const y = pose === "genoux" ? 4 : -20;
    c.fillStyle = "#baffae";
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6 + b.age / 320;
      const r = 9 + ((i * 13 + Math.floor(b.age / 20)) % 26);
      c.fillRect(Math.round(x + r * Math.cos(angle)), Math.round(y + r * Math.sin(angle)), 2, 2);
    }
    const rayon = Math.round(p * 18);
    c.fillRect(x-rayon, y, 2*rayon, 1);
    c.fillRect(x, y-rayon, 1, 2*rayon);
  }
  if (pose === "genoux" && b.vaincuTemps >= 1570) {
    const rupture = f(b.vaincuTemps, 1570, 620);
    c.translate(-3,4);
    fissureNekharos(c, rupture * 0.64, "#b0ff9c");
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 10; i++) {
      const longueur = (70 + i%3 * 24) * rupture ** 3;
      c.rotate(2.4);
      c.fillStyle = "#13f783";
      c.fillRect(0,-1,longueur,2);
      c.fillStyle = "#3bea8329";
      c.fillRect(0,-5,longueur,10);
    }
  }
  c.restore();
  if (a?.type === "bloc") animerBlocNekharos(b,a);
}

function sableNekharos(c, x, y, p, largeur) {
  // Les mottes jaillissent d’abord à la verticale puis roulent vers les bords.
  if (p <= 0 || p >= 1) return;
  const couleurs = ["#6c3641", "#a95532", "#d58438", "#f7b955", "#ffe394"];
  for (let i = 0; i < 80; i++) {
    const vitesse = 0.3 + (i * 17 % 31) / 44;
    const dx = Math.sin(i*42) * largeur * (0.32 + p * vitesse);
    const dy = (13 + i%29) * Math.sin(Math.PI * p) * vitesse;
    const taille = Math.ceil((1-p) * (3 + i%6));
    c.fillStyle = couleurs[i%4];
    c.fillRect(Math.round(x+dx), Math.round(y-dy), taille, taille);
    c.fillStyle = couleurs[i%4+1];
    c.fillRect(Math.round(x+dx), Math.round(y-dy), taille, 1);
  }
}

function ambianceNekharos(scene, b) {
  // Assombrit le décor pendant les trois scènes et souligne les chocs par une onde au sol.
  const f = fractionNekharos;
  let nuit = f(b.age, 0, 620) - f(b.age, 3610, 900);
  let choc = b.age - 3610;
  if (b.etat === "enrage") {
    nuit = f(b.enrageTemps, 0, 550) - f(b.enrageTemps, 1500, 820);
    choc = b.enrageTemps - 1450;
  } else if (b.etat === "vaincu") {
    nuit = f(b.vaincuTemps, 0, 650) - f(b.vaincuTemps, 2190, 680);
    choc = b.vaincuTemps - 770;
  }
  const g = b.ombre;
  if (nuit > 0) {
    const camera = scene.cameras.main;
    g.fillStyle(0x160d2e, 0.49 * nuit).fillRect(camera.scrollX-80, camera.scrollY-80, camera.width+160, camera.height+160);
    for (let i = 0; i < 42; i++) {
      const x = b.x + Math.sin(i*37) * 317 + 28 * Math.sin(b.age/510+i);
      const y = b.y + 110 - (i*37+b.age/8)%380;
      g.fillStyle(i%2 ? 0xffc054 : 0xffe6a1, nuit * 0.7).fillRect(Math.round(x), Math.round(y), 3, 5);
    }
  }
  if (choc > 0 && choc < 510) {
    const p = choc / 510;
    g.lineStyle(7 * (1-p), b.etat === "enrage" ? 0x56ffae : 0xffdf8a, 1-p);
    g.strokeEllipse(b.x, b.y+104, 150+620*p, 40+150*p);
  }
}

function dessinerNekharos(scene, b) {
  // Assemble les plans de la scène, des grains de sable jusqu’au pied qui traverse l’ouverture.
  const c = b.toile.context;
  const t = b.age;
  b.sprite.setPosition(b.x,b.y);
  c.clearRect(0,0,360,360);
  ambianceNekharos(scene, b);
  if (b.explose) return;
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(180,180);
  const cadre = Math.min(1, scene.scale.height / 620, scene.scale.width / 720);
  const zoom = cadre + (1-cadre)*fractionNekharos(t, 3200, 1200);
  c.scale(zoom, zoom);
  if (t < 4560) tombeNekharos(c,scene,b,zoom);
  if (t >= 1550 && t < 3610) sortieNekharos(c,scene,b);
  if (t >= 3610) {
    b.ombre.fillStyle(0x482634,0.32).fillEllipse(b.x,b.y+106,221,43);
    corpsNekharos(c,scene,b);
  }
  envolDalleNekharos(scene,b,zoom);
  if (t > 1550 && t < 1850) {
    const p = fractionNekharos(t,1550,300);
    c.fillStyle = "#fff6ba";
    for (let i = 0; i < 22; i++) {
      const angle = i*2.4;
      for (let j = 0; j < 17*(1-p); j++) {
        const r = 21 + 87*p + j;
        c.fillRect(Math.round(26+Math.cos(angle)*r), Math.round(-75+Math.sin(angle)*r),2,2);
      }
    }
  }
  sableNekharos(c, 0, 6, (t-150)/1150, 104);
  sableNekharos(c, 0, 6, (t-750)/690, 106);
  sableNekharos(c, 0, 6, (t-3850)/810, 105);
  sableNekharos(c, 14, -61, (t-1550)/410, 76);
  sableNekharos(c, 0, 56, (t-3600)/780, 124);
  if (b.course) sableNekharos(c, -b.sens*36, 54, (b.pas/Math.PI)%1, 46);
  if (b.etat === "vaincu") sableNekharos(c, 0, 60, (b.vaincuTemps-770)/560, 72);
  if (b.etat === "enrage" || (b.phase2 && b.enrageTemps < 3200)) {
    for (let i = 0; i < 28; i++) {
      const p = fractionNekharos(b.enrageTemps,160+i*37,850);
      if (!p) continue;
      c.save();
      c.globalAlpha = 1-fractionNekharos(b.enrageTemps,2100,700);
      c.translate(Math.sin(i*3.6)*(12+62*p), (i*3-53)*(1-p*p)+p*p*(51+i%12));
      c.rotate(Math.sin(i)*3*(1-p));
      for (let k = -16; k < 16; k++) {
        const y = Math.round(Math.sin(k/4 + i)*2);
        c.fillStyle = "#392138";
        c.fillRect(k,y,1,6);
        c.fillStyle = "#ba9168";
        c.fillRect(k,y+1,1,4);
        c.fillStyle = "#ffe6ac";
        c.fillRect(k,y+1,1,2);
      }
      c.restore();
    }
  }
  c.restore();
  b.toile.refresh();
}

function finirNekharos(scene, b, delta) {
  // Le héros s’approche de l’épée tombée de l’autre côté du colosse avant la récompense.
  const t = b.vaincuTemps += delta;
  const j = b.acteur;
  b.hud.setAlpha(1 - fractionNekharos(t, 0, 500));
  if (!b.epeeFinale && b.heros.epee.texture.key !== "epee") {
    b.epeeFinale = scene.add.image(j.x,j.y,"epee").setScale(2).setOrigin(13.5/scene.textures.getFrame("epee").width,0.5).setVisible(false);
  }
  if (t >= 770 && t - delta < 770) chocNekharos(scene, "anubisChute");
  if (t >= 1220 && t - delta < 1220) scene.sonCombat("anubisTranche");
  if (t >= 1570 && t-delta < 1570) chocNekharos(scene, "anubisPercee");
  if (t >= 2190 && !b.explose) {
    b.explose = true;
    b.sprite.setVisible(false);
    chocNekharos(scene, "anubisBrise", 0.027);
    explosionFinaleBoss(scene, b.x, b.y);
    scene.cameras.main.flash(210, 94, 255, 164);
  }
  if (b.explose) {
    const p = fractionNekharos(t, 2190, 820);
    dessinerEclatsBoss(b.dessin, b.x, b.y, p, 220, 0x37ff96);
    b.ombre.clear();
  }
  const marche = fractionNekharos(t, 3000, 1080);
  j.x = b.depart.x + (b.x - b.sens * 90 - b.depart.x) * marche;
  j.y = b.depart.y + (b.y + 42 - b.depart.y) * marche;
  j.marcheX = marche > 0 && marche < 1 ? -b.sens : 0;
  if (t >= 4440) {
    b.cinematique = false;
    afficherBanniereVictoire(scene);
    b.epeeFinale?.destroy();
    b.heros.epee.setVisible(true);
    b.bloc.destroy();
    terminerBoss(scene, b);
  }
}

function animerEpeeNekharos(b) {
  // Après le placement normal des bras, détache la lame puis la ramène à sa poignée.
  const t = b.vaincuTemps;
  if (t < 850) return;
  const epee = b.epeeFinale || b.heros.epee;
  if (b.epeeFinale) {
    b.heros.epee.setVisible(false);
    epee.setVisible(true);
  }
  const j = b.acteur;
  const angle = Math.atan2(b.y + 8 - b.depart.y, b.x - b.depart.x);
  const elan = fractionNekharos(t, 850, 370);
  const vol = fractionNekharos(t, 1220, 350);
  const chute = fractionNekharos(t, 2190, 650);
  const prise = fractionNekharos(t, 4080, 360);
  const x = b.depart.x - b.sens * 22;
  const y = b.depart.y - 14;
  const px = x + (b.x-x)*vol - b.sens*115*chute;
  const py = y + (b.y+8-y)*vol + 79*chute - 97*Math.sin(Math.PI*chute);
  const rotation = angle + b.sens * (1-elan)*1.8 + chute*(Math.PI*2-angle + (b.sens > 0 ? Math.PI : 0));
  epee.setPosition(px + (j.x-px)*prise, py + (j.y-py)*prise);
  epee.setRotation(rotation + prise * Phaser.Math.Angle.Wrap(epee.rotation-rotation)).setDepth(7);
  if (t < 1570) {
    b.heros.bras.setFrame(Phaser.Math.Wrap(Math.round(rotation / pasBras), 0, 24));
  }
}

# Dessine les effets du combat contre Aratyr du Chaos.
# Lancer depuis la racine du projet : python outils/aratyr-effets.py
# Le script reprend les couleurs et les outils de peinture d'outils/aratyr.py. Il réécrit deux images dans assets/images/ :
#   aratyr-eclats.png    cases de 96 × 96, une ligne de 8 images par effet :
#     ligne 0  les blocs de la voûte : 4 blocs entiers qui tombent (images 0 à 3), puis les mêmes brisés au sol (4 à 7)
#     ligne 1  le nuage de poussière soulevé par un choc
#     ligne 2  l'éclat du chaos quand l'épée frappe les dalles
#     ligne 3  l'œil d'Aratyr qui s'allume dans la brume : il s'embrase (0 à 4), puis brille par la fente du heaume (5 à 7)
#     ligne 4  l'ombre d'un bloc qui tombe, de plus en plus nette à mesure qu'il approche du sol (images 0 à 3)
#   aratyr-taillade.png  la traînée de lumière d'un coup d'épée, 6 images de 160 × 296
# Le jeu agrandit ces images deux fois, comme le reste d'Aratyr.
import math

import numpy as np
from PIL import Image

from aratyr import BAYER, CHAOS, CONTOUR, DOSSIER, OR, decaler, interieur, masque_ovale, masque_polygone, pixel, tramer, trait

CASE = 96
TAILLE = (CASE, CASE)
# La pierre de la voûte, de l'ombre au reflet : les mêmes gris violacés que les piliers de la cathédrale.
PIERRE = [(22, 20, 29), (30, 27, 38), (42, 38, 52), (56, 51, 68), (74, 68, 90), (98, 91, 118), (124, 116, 146), (150, 142, 172)]
POUSSIERE = [(34, 30, 42), (54, 49, 64), (78, 72, 92), (104, 97, 120), (132, 125, 150)]
LIERRE = [(24, 33, 28), (32, 44, 36)]
TRAME = np.tile(BAYER, (CASE // 4, CASE // 4))
Y, X = np.mgrid[0:CASE, 0:CASE].astype(float)


def toile(largeur=CASE, hauteur=CASE):
    # Renvoie une case vide.
    return np.zeros((hauteur, largeur, 4), dtype=np.uint8)


def peindre_face(image, points, valeur, hasard):
    # Peint une face plate de pierre : une lumière tramée, avec du grain pour que la pierre ne soit pas lisse.
    masque = masque_polygone(points, TAILLE)
    grain = hasard.uniform(-0.045, 0.045, masque.shape)
    couleurs = tramer(np.full(masque.shape, valeur) + grain, PIERRE)
    image[masque, :3] = couleurs[masque]
    image[masque, 3] = 255
    return masque


def dessiner_bloc(image, centre, empreinte, hauteur, hasard):
    # Un bloc de pierre vu d'en haut et un peu de face, comme les piliers : le dessus éclairé par la lune,
    # les flancs tournés vers nous plus sombres, et le flanc gauche plus clair que le droit.
    # empreinte donne le contour de la base du bloc, en tournant dans le sens des aiguilles d'une montre.
    base = [(centre[0] + x, centre[1] + y) for x, y in empreinte]
    dessus = [(x, y - hauteur) for x, y in base]
    tout = np.zeros(image.shape[:2], dtype=bool)
    for numero in range(len(base)):
        a, b = base[numero], base[(numero + 1) % len(base)]
        normale_x, normale_y = b[1] - a[1], a[0] - b[0]
        if normale_y <= 0:
            continue  # Ce flanc regarde vers le fond : on ne le voit pas.
        longueur = math.hypot(normale_x, normale_y)
        valeur = 0.32 - 0.14 * normale_x / longueur
        tout |= peindre_face(image, [dessus[numero], dessus[(numero + 1) % len(base)], b, a], valeur, hasard)
    masque_dessus = peindre_face(image, dessus, 0.72, hasard)
    tout |= masque_dessus
    # L'arête du dessus attrape la lune sur son bord avant : un liseré clair.
    arete = masque_dessus & ~decaler(masque_dessus, 0, -1)
    image[arete, :3] = PIERRE[6]
    image[tout & ~interieur(tout)] = CONTOUR + (255,)
    return dessus


def fissure(image, points):
    # Une fente dans la pierre : un trait noir, bordé d'un pixel clair là où la cassure accroche la lumière.
    trait(image, [(x - 1, y - 1) for x, y in points], PIERRE[5])
    trait(image, points, CONTOUR)


def moulure(image, gauche, droite, hauteur_bas):
    # Une moulure taillée sur un flanc : une gorge sombre, puis un boudin éclairé juste dessous.
    trait(image, [(gauche[0] + 1, gauche[1] - hauteur_bas), (droite[0] - 1, droite[1] - hauteur_bas)], PIERRE[1])
    trait(image, [(gauche[0] + 1, gauche[1] - hauteur_bas + 1), (droite[0] - 1, droite[1] - hauteur_bas + 1)], PIERRE[4])


def salir(image, hasard, nombre, gauche, haut, droite, bas):
    # Pose quelques taches de lierre noirci, comme sur les piliers.
    for _ in range(nombre):
        x, y = hasard.integers(gauche, droite), hasard.integers(haut, bas)
        if image[y, x, 3]:
            pixel(image, x, y, LIERRE[1])
            if image[y + 1, x + 1, 3]:
                pixel(image, x + 1, y + 1, LIERRE[0])


# ---------- Ligne 0 : les blocs de la voûte ----------

def claveau(image, centre, hasard):
    # Un claveau, la pierre en coin d'une arche : plus large en haut qu'en bas, deux moulures sur sa face.
    empreinte = [(-22, -11), (22, -11), (16, 11), (-16, 11)]
    dessiner_bloc(image, centre, empreinte, 18, hasard)
    x, y = centre
    for hauteur in (6, 12):
        moulure(image, (x - 16, y + 11), (x + 16, y + 11), hauteur)
    fissure(image, [(x + 5, y - 28), (x + 9, y - 21), (x + 6, y - 13)])
    salir(image, hasard, 8, x - 17, y - 5, x + 15, y + 10)

def bloc_fendu(image, centre, hasard):
    # Une pierre de taille fendue de part en part, un coin arraché.
    empreinte = [(-19, -12), (15, -13), (20, -5), (20, 12), (-18, 13)]
    dessus = dessiner_bloc(image, centre, empreinte, 20, hasard)
    x, y = centre
    fissure(image, [(x - 2, y - 32), (x + 1, y - 26), (x - 1, y - 20), (x + 2, y - 12), (x, y - 3), (x + 3, y + 10)])
    # Le coin arraché : une encoche sombre dans l'arête du dessus.
    cx, cy = dessus[2]
    image[masque_polygone([(cx - 7, cy - 1), (cx, cy - 2), (cx, cy + 6), (cx - 4, cy + 5)], TAILLE)] = PIERRE[2] + (255,)
    trait(image, [(cx - 7, cy - 1), (cx - 4, cy + 5)], PIERRE[6])
    salir(image, hasard, 7, x - 17, y - 6, x + 17, y + 12)

def nervure(image, centre, hasard):
    # Un tronçon de nervure, l'arc de pierre qui portait la voûte : une longue pierre moulurée, cassée aux deux bouts.
    empreinte = [(-24, -5), (-19, -8), (21, -8), (25, -3), (22, 1), (24, 6), (19, 8), (-20, 8), (-25, 3), (-21, 0)]
    dessiner_bloc(image, centre, empreinte, 13, hasard)
    x, y = centre[0], centre[1] - 13
    # Le boudin taillé sur le dessus : une arête claire au milieu, entre deux gorges sombres.
    trait(image, [(x - 18, y - 4), (x + 19, y - 4)], PIERRE[2])
    trait(image, [(x - 18, y - 1), (x + 19, y - 1)], PIERRE[7])
    trait(image, [(x - 18, y + 3), (x + 18, y + 3)], PIERRE[2])
    # Les cassures des deux bouts.
    for bout in (-1, 1):
        fissure(image, [(x + bout * 19, y - 6), (x + bout * 21, y + 2), (x + bout * 19, y + 12)])
    salir(image, hasard, 6, x - 20, y + 6, x + 20, y + 20)

def clef(image, centre, hasard):
    # La clef de voûte, à huit pans, sculptée d'une rosace qui garde un peu de son ancienne dorure.
    empreinte = [(math.cos(a) * 21, math.sin(a) * 13) for a in np.arange(8) * math.pi / 4 + math.pi / 8]
    dessiner_bloc(image, centre, empreinte, 14, hasard)
    x, y = centre[0], centre[1] - 14
    # Huit pétales en relief : une ombre en bas à droite, un reflet en haut à gauche.
    for petale in range(8):
        angle = petale * math.pi / 4
        px, py = x + math.cos(angle) * 11, y + math.sin(angle) * 6.5
        image[masque_ovale((px + 1, py + 1), 3, 2, TAILLE)] = PIERRE[2] + (255,)
        image[masque_ovale((px, py), 3, 2, TAILLE)] = PIERRE[5] + (255,)
        pixel(image, px - 1, py - 1, PIERRE[7])
    image[masque_ovale((x + 1, y + 1), 4, 3, TAILLE)] = OR[1] + (255,)
    image[masque_ovale((x, y), 4, 3, TAILLE)] = OR[2] + (255,)
    image[masque_ovale((x - 1, y - 1), 2, 1, TAILLE)] = OR[4] + (255,)
    fissure(image, [(x + 13, y - 9), (x + 17, y), (x + 16, y + 11)])

BLOCS = [claveau, bloc_fendu, nervure, clef]


def gravats(image, numero, hasard):
    # Le bloc s'est brisé sur les dalles : quelques gros morceaux, des cailloux et des fentes dans le sol.
    centre = (48, 62)
    ombre = masque_ovale(centre, 30, 10, TAILLE) & (TRAME < 0.55)
    image[ombre] = PIERRE[0] + (255,)
    for angle in hasard.uniform(0, 2 * math.pi, 6):
        longueur = hasard.uniform(18, 30)
        coude = (centre[0] + math.cos(angle + 0.3) * longueur * 0.5, centre[1] + math.sin(angle + 0.3) * longueur * 0.25)
        fin = (centre[0] + math.cos(angle) * longueur, centre[1] + math.sin(angle) * longueur * 0.45)
        trait(image, [centre, coude, fin], CONTOUR)
    morceaux = [(-12, -2), (10, -3), (-2, 6), (16, 6), (-17, 8)]
    for dx, dy in morceaux:
        rayon = hasard.uniform(6, 10)
        angles = np.sort(hasard.uniform(0, 2 * math.pi, 5))
        empreinte = [(math.cos(a) * rayon, math.sin(a) * rayon * 0.6) for a in angles]
        dessiner_bloc(image, (centre[0] + dx, centre[1] + dy), empreinte, int(hasard.integers(4, 9)), hasard)
    for _ in range(14):
        x, y = centre[0] + hasard.normal(0, 16), centre[1] + hasard.normal(0, 6)
        pixel(image, x, y, PIERRE[int(hasard.integers(3, 6))])
        pixel(image, x + 1, y + 1, CONTOUR)
    if numero == 3:
        # Un éclat de la rosace dorée a survécu au choc.
        pixel(image, 44, 56, OR[3])
        pixel(image, 45, 56, OR[2])
    if numero == 0:
        moulure(image, (33, 68), (44, 68), 3)


# ---------- Ligne 1 : le nuage de poussière ----------

def nuage(etape):
    # Des bouffées de poussière jaillissent en anneau autour du choc, gonflent, puis se défont par leurs bords.
    # Comme le sol, l'anneau est vu d'en haut et de biais : il est deux fois plus large que haut.
    image = toile()
    hasard = np.random.default_rng(8)
    t = (etape + 1) / 8
    ouverture = 1 - (1 - t) ** 2
    densite = 1.0 if t < 0.45 else 1.0 - (t - 0.45) / 0.55 * 0.8
    bouffees = []
    for numero in range(16):
        angle = numero / 16 * 2 * math.pi + hasard.uniform(-0.2, 0.2)
        portee = (8 + 30 * ouverture) * hasard.uniform(0.7, 1)
        rayon = (3 + 8 * ouverture) * hasard.uniform(0.7, 1.2)
        bouffees.append((50 + math.cos(angle) * portee, 60 + math.sin(angle) * portee * 0.5 - 8 * ouverture, rayon))
    # Au centre, une colonne de poussière monte puis retombe.
    bouffees.append((48, 56 - 14 * math.sin(math.pi * min(1, t * 1.4)), 6 + 6 * ouverture))
    for x, y, rayon in sorted(bouffees, key=lambda bouffee: bouffee[1]):
        # Une bouffée qui se dissipe perd d'abord ses bords, puis son cœur.
        ecart = np.hypot((X - x) / rayon, (Y - y) / (rayon * 0.85))
        disque = (ecart <= 1) & (TRAME < densite * 2.2 - ecart * 1.2)
        eclaire = disque & ~decaler(disque, -2, -2)
        ombre = disque & ~decaler(disque, 2, 2)
        image[disque] = POUSSIERE[2] + (255,)
        image[ombre] = POUSSIERE[1] + (255,)
        image[eclaire] = POUSSIERE[3] + (255,)
        image[eclaire & ~decaler(disque, -1, -1)] = POUSSIERE[4] + (255,)
    if etape < 5:
        # Des éclats de pierre volent loin du nuage et retombent.
        temps = (etape + 1) * 0.1
        for _ in range(12):
            vitesse_x, vitesse_y = hasard.uniform(-150, 150), hasard.uniform(-220, -90)
            x, y = 48 + vitesse_x * temps, 60 + vitesse_y * temps + 500 * temps * temps
            if y < 66:
                pixel(image, x, y, PIERRE[5])
                pixel(image, x + 1, y, PIERRE[3])
                pixel(image, x, y + 1, CONTOUR)
    return image


# ---------- Ligne 2 : l'éclat du chaos ----------

def eclat(etape):
    # L'épée frappe les dalles : une étoile de lumière violette, puis une onde qui court au sol et se brise.
    image = toile()
    centre = (48, 56)
    etoile = (14, 26, 30, 20, 10, 0, 0, 0)[etape]
    noyau = (5, 7, 5, 3, 2, 0, 0, 0)[etape]
    onde = (0, 12, 21, 28, 34, 38, 0, 0)[etape]
    if onde:
        distance = np.hypot(X - centre[0], (Y - centre[1] - 6) * 2)
        anneau = np.abs(distance - onde) < (2.5 if etape < 4 else 1.5)
        if etape >= 3:
            # L'onde s'effiloche : elle se brise en tirets.
            angle = np.arctan2((Y - centre[1] - 6) * 2, X - centre[0])
            anneau &= np.sin(angle * 9 + etape) > -0.2 + 0.25 * (etape - 3)
        image[anneau] = (CHAOS[3] if etape < 3 else CHAOS[2]) + (255,)
        image[anneau & (np.abs(distance - onde) < 1) & (etape < 3)] = CHAOS[4] + (255,)
    if etoile:
        # Quatre longues branches, quatre courtes en biais : chaque branche s'amincit vers sa pointe.
        for angle, longueur in [(a * math.pi / 2, etoile) for a in range(4)] + [(math.pi / 4 + a * math.pi / 2, etoile * 0.45) for a in range(4)]:
            for pas in range(int(longueur)):
                x = centre[0] + math.cos(angle) * pas
                y = centre[1] + math.sin(angle) * pas * 0.8
                couleur = CHAOS[5] if pas < longueur * 0.3 else CHAOS[4] if pas < longueur * 0.65 else CHAOS[3]
                pixel(image, x, y, couleur)
                if pas < longueur * 0.4:
                    pixel(image, x + math.sin(angle), y + math.cos(angle), CHAOS[3])
    if noyau:
        image[masque_ovale(centre, noyau + 2, noyau + 1, TAILLE) & (TRAME < 0.6)] = CHAOS[3] + (255,)
        image[masque_ovale(centre, noyau, noyau - 1, TAILLE)] = CHAOS[4] + (255,)
        image[masque_ovale(centre, noyau - 2, max(0, noyau - 3), TAILLE)] = CHAOS[5] + (255,)
    if 2 <= etape <= 6:
        # Des braises montent de l'impact.
        hasard = np.random.default_rng(14)
        for _ in range(10):
            x = centre[0] + hasard.normal(0, 12)
            y = centre[1] - hasard.uniform(4, 10) * (etape - 1)
            pixel(image, x, y, CHAOS[4] if etape < 5 else CHAOS[2])
    return image


# ---------- Ligne 3 : l'œil dans la brume ----------

def oeil(etape):
    # Dans le noir, une braise s'allume au fond du heaume, s'ouvre en œil de démon et jette un éclat en étoile,
    # puis brille d'une lueur qui palpite, et sa lumière fuit par la fente du heaume. Aratyr regarde vers la droite.
    image = toile()
    x, y = 48, 48
    halo = (3, 6, 10, 14, 11, 8, 7, 9)[etape]
    ouverture = (0, 1, 2, 2, 2, 2, 2, 2)[etape]  # Demi-hauteur de l'œil.
    longueur = (1, 5, 6, 7, 6, 6, 6, 6)[etape]  # Demi-largeur de l'œil.
    branche = (0, 0, 12, 26, 16, 0, 0, 0)[etape]
    fuite = (0, 0, 0, 0, 10, 14, 12, 15)[etape]
    # Le halo : trois couronnes tramées, de plus en plus claires vers l'œil.
    ecart = np.hypot(X - x, (Y - y) * 1.8)
    for limite, couleur, densite in ((1, CHAOS[1], 0.3), (0.7, CHAOS[2], 0.45), (0.4, CHAOS[3], 0.6)):
        image[(ecart < halo * limite) & (TRAME < densite)] = couleur + (255,)
    # La lumière fuit par la fente du heaume, surtout vers l'avant, et s'éteint vers ses bouts.
    for dx in range(-fuite // 2, fuite + 1):
        if TRAME[y + 1, x + dx] < 1 - abs(dx) / (fuite + 1):
            pixel(image, x + dx, y + 1, CHAOS[2] if abs(dx) > fuite * 0.4 else CHAOS[3])
    # L'éclat en étoile : une longue branche horizontale et une courte verticale, épaisses près de l'œil.
    if branche:
        for dx in range(-branche, branche + 1):
            proche = abs(dx) / branche
            pixel(image, x + dx, y, CHAOS[5] if proche < 0.25 else CHAOS[4] if proche < 0.55 else CHAOS[3])
            if proche < 0.3:
                pixel(image, x + dx, y - 1, CHAOS[4])
        for dy in range(-branche // 2, branche // 2 + 1):
            pixel(image, x, y + dy, CHAOS[4] if abs(dy) < branche * 0.2 else CHAOS[3])
        if etape == 3:
            for dx, dy in ((-4, -4), (4, -4), (-4, 4), (4, 4), (-3, -3), (3, -3), (-3, 3), (3, 3)):
                pixel(image, x + dx, y + dy, CHAOS[3])
    if etape == 0:
        pixel(image, x, y, CHAOS[3])
        pixel(image, x + 1, y, CHAOS[2])
        return image
    # L'œil en amande : un cœur clair, la paupière du haut plus sombre, une pupille fendue et un reflet blanc.
    dx, dy = X - x, Y - y
    amande = (np.abs(dx) <= longueur) & (np.abs(dy) <= ouverture * (1 - (dx / (longueur + 1)) ** 2) + 0.3)
    image[amande] = CHAOS[4] + (255,)
    image[amande & ~decaler(amande, 0, 1)] = CHAOS[3] + (255,)
    image[amande & ((np.abs(dx) == longueur) | (np.abs(dx) == longueur - 1) & (np.abs(dy) > 0))] = CHAOS[3] + (255,)
    for rang in range(-ouverture + 1, ouverture):
        pixel(image, x, y + rang, CONTOUR)
    pixel(image, x - 2, y - 1 + (ouverture == 1), CHAOS[5])
    return image


# ---------- Ligne 4 : l'ombre d'un bloc qui tombe ----------

def ombre_bloc(etape):
    # Une ombre au sol, plus large et plus nette à mesure que le bloc approche.
    image = toile()
    if etape > 3:
        return image
    rayon = 14 + 6 * etape
    densite = 0.25 + 0.22 * etape
    image[masque_ovale((48, 60), rayon, rayon * 0.4, TAILLE) & (TRAME < densite)] = PIERRE[0] + (255,)
    image[masque_ovale((48, 60), rayon * 0.6, rayon * 0.24, TAILLE) & (TRAME < densite + 0.25)] = CONTOUR + (255,)
    return image


def dessiner_eclats():
    # Assemble les cinq lignes d'effets.
    planche = np.zeros((CASE * 5, CASE * 8, 4), dtype=np.uint8)
    for numero, dessiner in enumerate(BLOCS):
        hasard = np.random.default_rng(60 + numero)
        image = toile()
        dessiner(image, (48, 58), hasard)
        planche[0:CASE, numero * CASE:(numero + 1) * CASE] = image
        image = toile()
        gravats(image, numero, np.random.default_rng(70 + numero))
        planche[0:CASE, (numero + 4) * CASE:(numero + 5) * CASE] = image
    for ligne, dessiner in ((1, nuage), (2, eclat), (3, oeil), (4, ombre_bloc)):
        for etape in range(8):
            planche[ligne * CASE:(ligne + 1) * CASE, etape * CASE:(etape + 1) * CASE] = dessiner(etape)
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-eclats.png", optimize=True)


# ---------- La traînée d'un coup d'épée ----------

TAILLADE = (160, 296)
PIVOT = (0, 148)  # Le centre du geste, à gauche de la case : l'arc tourne autour de lui.
RAYON = 150
DEMI_ANGLE = 1.2  # La même ouverture que la zone de danger du balayage dans js/boss/aratyr-combat.js.


def taillade(etape):
    # La lame balaie l'arc du haut vers le bas. La traînée s'épaissit derrière elle, puis s'effrite en braises.
    largeur, hauteur = TAILLADE
    image = toile(largeur, hauteur)
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    trame = np.tile(BAYER, (hauteur // 4, largeur // 4))
    distance = np.hypot(x - PIVOT[0], y - PIVOT[1])
    angle = np.arctan2(y - PIVOT[1], x - PIVOT[0])
    tete = -DEMI_ANGLE + 2 * DEMI_ANGLE * (0.45, 0.8, 1, 1, 1, 1)[etape]
    queue = -DEMI_ANGLE + 2 * DEMI_ANGLE * (0, 0, 0.04, 0.3, 0.6, 0.85)[etape]
    epaisseur = (18, 36, 44, 32, 18, 7)[etape]
    avance = np.clip((angle - queue) / max(0.01, tete - queue), 0, 1)
    dedans_arc = (angle >= queue) & (angle <= tete)
    # La traînée est épaisse juste derrière la lame, et s'amincit jusqu'à rien vers sa queue.
    largeur_ici = epaisseur * np.sin(np.pi / 2 * np.minimum(1, avance / 0.55)) * np.minimum(1, (1 - avance) * 10 + 0.3)
    profondeur = (RAYON - distance) / np.maximum(largeur_ici, 0.5)
    bande = dedans_arc & (distance <= RAYON) & (profondeur <= 1)
    # Plus la traînée vieillit, plus elle s'effrite, en commençant par la queue.
    if etape >= 3:
        bande &= trame < 1.2 - (1 - avance) * (etape - 2) * 0.45
    # Des stries parallèles à l'arc, comme des traces de vitesse dans la lumière.
    stries = ((distance + etape * 2) % 7) < 1.2
    sombre = 1 if etape >= 3 else 0
    bas = 0
    for haut, rang, densite in ((0.05, 5, 1.1), (0.16, 4, 1.1), (0.38, 3, 1.1), (0.7, 2, 0.85), (1.01, 1, 0.45)):
        couche = bande & (profondeur >= bas) & (profondeur < haut) & (trame < densite)
        image[couche, :3] = CHAOS[max(1, rang - sombre)]
        image[couche, 3] = 255
        if rang in (2, 3):
            image[couche & stries, :3] = CHAOS[max(0, rang - 1 - sombre)]
        bas = haut
    if 1 <= etape <= 3:
        # Deux traits de vitesse, plus courts, à l'intérieur de l'arc.
        for ecart, debut in ((8, 0.35), (16, 0.55)):
            rayon = RAYON - epaisseur - ecart
            trait_vitesse = (np.abs(distance - rayon) < 0.8) & dedans_arc & (avance > debut) & (avance < 0.95)
            image[trait_vitesse, :3] = CHAOS[2]
            image[trait_vitesse, 3] = 255
    if 1 <= etape <= 5:
        # Des braises arrachées à la lame, éparpillées autour de la traînée.
        hasard = np.random.default_rng(90)
        for _ in range(30):
            part = hasard.uniform(0.3, 1)
            a = queue + (tete - queue) * part
            r = RAYON + hasard.normal(4, 7) + (etape - 1) * 3
            if hasard.uniform() < 0.2 + 0.15 * etape:
                continue
            pixel(image, PIVOT[0] + math.cos(a) * r, PIVOT[1] + math.sin(a) * r, CHAOS[4] if etape < 4 else CHAOS[3])
    return image

def dessiner_taillades():
    # Assemble les six images de la traînée, côte à côte.
    largeur, hauteur = TAILLADE
    planche = np.zeros((hauteur, largeur * 6, 4), dtype=np.uint8)
    for etape in range(6):
        planche[:, etape * largeur:(etape + 1) * largeur] = taillade(etape)
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-taillade.png", optimize=True)


if __name__ == "__main__":
    dessiner_eclats()
    dessiner_taillades()

# Dessine la cathédrale en ruine où l'on affronte Aratyr du Chaos.
# Lancer depuis la racine du projet : python outils/cathedrale.py
# Le script n'a besoin que de Pillow. Il réécrit trois images dans assets/images/ :
#   cathedrale.png          le sol de la nef, ses murs et son chœur (960 × 780 pixels de dessin)
#   cathedrale-pilier.png   trois états d'un pilier : debout, brisé, souche (cases de 64 × 140)
#   sol-cathedrale.png      la nuit qui entoure la cathédrale, répétée à l'infini (256 × 256)
# Le jeu agrandit les deux premières images deux fois : un pixel du dessin vaut 2 pixels à l'écran.
# Les positions ci-dessous sont en pixels du dessin. Le centre de l'arène est le point (480, 400).
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

DOSSIER = Path(__file__).resolve().parent.parent / "assets" / "images"
LARGEUR, HAUTEUR = 960, 780
# Intérieur de la nef, entre les murs.
NEF_GAUCHE, NEF_DROITE, NEF_HAUT, NEF_BAS = 80, 880, 120, 692
CENTRE_X = 480
# Pieds des huit piliers. js/boss/aratyr-cathedrale.js reprend ces positions.
PILIERS_X = (220, 740)
PILIERS_Y = (210, 345, 480, 615)
# Les fenêtres des murs latéraux tombent entre deux piliers. Le jeu y fait entrer la lumière de la lune.
FENETRES_Y = (278, 412, 547)

NUIT = (7, 6, 11)
JOINT = (22, 20, 29)
PIERRES = [(46, 43, 56), (52, 48, 62), (41, 38, 50), (57, 52, 67)]
MUR = [(58, 53, 70), (66, 60, 79), (50, 46, 61)]
TAPIS = (78, 24, 38)
TAPIS_SOMBRE = (54, 17, 30)
OR_PALE = (128, 100, 58)
BOIS = [(74, 50, 38), (94, 64, 48), (48, 32, 25)]
FLAMME = [(255, 243, 196), (255, 207, 107), (232, 149, 58)]
VITRAUX = [(138, 75, 214), (63, 111, 216), (194, 58, 74), (224, 162, 58), (79, 195, 201)]
CHAOS = (176, 92, 255)

hasard = random.Random(7)  # Graine fixe : le dessin reste le même à chaque lancement.


def nuancer(couleur, ecart):
    # Éclaircit (ecart positif) ou assombrit (ecart négatif) une couleur sans sortir de 0–255.
    return tuple(max(0, min(255, canal + ecart)) for canal in couleur[:3])


def melanger(couleur, autre, part):
    # Mélange deux couleurs : part = 0 garde la première, part = 1 donne la seconde.
    return tuple(round(a + (b - a) * part) for a, b in zip(couleur[:3], autre[:3]))


def point(image, x, y, couleur):
    # Pose un pixel seulement s'il tombe dans l'image.
    if 0 <= x < image.width and 0 <= y < image.height:
        image.putpixel((x, y), couleur)


def dessiner_dalle(image, x, y, largeur, hauteur, base):
    # Une dalle : bord haut et gauche éclairés, bord bas et droit dans l'ombre, quelques grains.
    crayon = ImageDraw.Draw(image)
    crayon.rectangle((x, y, x + largeur - 1, y + hauteur - 1), fill=base)
    crayon.line((x, y, x + largeur - 2, y), fill=nuancer(base, 12))
    crayon.line((x, y, x, y + hauteur - 2), fill=nuancer(base, 7))
    crayon.line((x + 1, y + hauteur - 1, x + largeur - 1, y + hauteur - 1), fill=nuancer(base, -12))
    crayon.line((x + largeur - 1, y + 1, x + largeur - 1, y + hauteur - 1), fill=nuancer(base, -9))
    for _ in range(largeur * hauteur // 60):
        gx = x + 2 + hasard.randrange(max(1, largeur - 4))
        gy = y + 2 + hasard.randrange(max(1, hauteur - 4))
        point(image, gx, gy, nuancer(base, hasard.choice((-8, -5, 6))))
    # Un coin écorné sur une dalle sur six.
    if hasard.random() < 0.17:
        cx = x if hasard.random() < 0.5 else x + largeur - 3
        cy = y if hasard.random() < 0.5 else y + hauteur - 3
        crayon.rectangle((cx, cy, cx + 2, cy + 2), fill=JOINT)


def dessiner_fissure(image, x, y, longueur, angle, couleur=None):
    # Trace une fissure qui serpente. Un pixel clair à côté du trait sombre lui donne du relief.
    sombre = couleur or (16, 14, 21)
    for _ in range(longueur):
        point(image, round(x), round(y), sombre)
        point(image, round(x) + 1, round(y) + 1, (64, 59, 76))
        angle += hasard.uniform(-0.45, 0.45)
        x += math.cos(angle)
        y += math.sin(angle) * 0.75
        if hasard.random() < 0.06:
            dessiner_fissure(image, x, y, longueur // 3, angle + hasard.choice((-1, 1)) * 0.9, couleur)
            longueur = int(longueur * 0.8)


def dessiner_sol(image):
    # Pave les bas-côtés de grandes dalles et la nef centrale d'un damier de marbre posé en losanges.
    crayon = ImageDraw.Draw(image)
    crayon.rectangle((NEF_GAUCHE, NEF_HAUT, NEF_DROITE - 1, NEF_BAS), fill=JOINT)
    y = NEF_HAUT
    rangee = 0
    while y < NEF_BAS:
        hauteur = 26
        x = NEF_GAUCHE - (20 if rangee % 2 else 0)
        while x < NEF_DROITE:
            largeur = hasard.choice((36, 40, 44))
            base = nuancer(hasard.choice(PIERRES), hasard.randint(-4, 2))
            gauche = max(x, NEF_GAUCHE)
            droite = min(x + largeur - 1, NEF_DROITE)
            if droite - gauche > 3:
                dessiner_dalle(image, gauche + 1, y + 1, droite - gauche, hauteur - 1, base)
            x += largeur
        y += hauteur
        rangee += 1
    # Le damier : u et v comptent les losanges le long des deux diagonales.
    marbre_sombre, marbre_clair = (40, 37, 50), (58, 54, 70)
    gauche, droite = PILIERS_X[0] + 40, PILIERS_X[1] - 40
    crayon.rectangle((gauche - 3, NEF_HAUT, droite + 2, NEF_BAS), fill=(30, 27, 38))
    crayon.line((gauche - 2, NEF_HAUT, gauche - 2, NEF_BAS), fill=(84, 77, 100))
    crayon.line((droite + 1, NEF_HAUT, droite + 1, NEF_BAS), fill=(84, 77, 100))
    pixels = image.load()
    taille = 16
    for gy in range(NEF_HAUT, NEF_BAS + 1):
        for gx in range(gauche, droite):
            u = (gx + gy) // taille
            v = (gx - gy) // taille
            reste_u = (gx + gy) % taille
            reste_v = (gx - gy) % taille
            couleur = marbre_clair if (u + v) % 2 else marbre_sombre
            if reste_u == 0 or reste_v == 0:
                couleur = nuancer(couleur, -9)  # Joint entre deux losanges.
            elif reste_u == 1 and (u + v) % 2:
                couleur = nuancer(couleur, 8)  # Arête éclairée en haut à gauche.
            # Veinures du marbre et usure : quelques pixels plus clairs ou plus sombres.
            bruit = math.sin(gx * 0.31 + gy * 0.17) + math.sin(gx * 0.07 - gy * 0.23)
            if bruit > 1.45:
                couleur = nuancer(couleur, 8)
            elif bruit < -1.5:
                couleur = nuancer(couleur, -7)
            pixels[gx, gy] = couleur + (255,)
    # Taches d'usure plus sombres, comme si des siècles de pas avaient terni la pierre.
    for _ in range(45):
        cx = hasard.randint(NEF_GAUCHE, NEF_DROITE)
        cy = hasard.randint(NEF_HAUT, NEF_BAS)
        for _ in range(60):
            gx = cx + round(hasard.gauss(0, 7))
            gy = cy + round(hasard.gauss(0, 5))
            if NEF_GAUCHE <= gx < NEF_DROITE and NEF_HAUT <= gy <= NEF_BAS:
                pixels[gx, gy] = melanger(pixels[gx, gy], (14, 12, 18), 0.22) + (255,)


def dessiner_trou(image, cx, cy, rayon):
    # Le sol s'est effondré : un trou aux bords cassés, une paroi éclairée et une lueur du chaos au fond.
    crayon = ImageDraw.Draw(image)
    contour = []
    for i in range(14):
        angle = i * 2 * math.pi / 14
        distance = rayon * hasard.uniform(0.7, 1.15)
        contour.append((cx + math.cos(angle) * distance, cy + math.sin(angle) * distance * 0.62))
    crayon.polygon([(x + 1, y + 2) for x, y in contour], fill=(88, 81, 104))  # Bord cassé éclairé.
    crayon.polygon(contour, fill=(10, 8, 14))
    # La paroi du haut du trou, vue de face, descend dans le noir.
    for x, y in contour:
        if y < cy:
            crayon.line((x, y, x, y + rayon * 0.25), fill=(28, 25, 35))
    # La lueur violette est plus forte au centre.
    for _ in range(rayon * rayon // 3):
        gx = cx + round(hasard.gauss(0, rayon / 3.5))
        gy = cy + 2 + round(hasard.gauss(0, rayon / 6))
        if image.getpixel((gx, gy))[:3] == (10, 8, 14):
            point(image, gx, gy, melanger((10, 8, 14), CHAOS, hasard.uniform(0.12, 0.4)))
    dessiner_gravats(image, cx + rayon, cy + rayon // 2, 4, 4)


def dessiner_veines(image, x, y, longueur, angle):
    # Des veines du chaos rampent depuis l'autel : un trait noir violacé au cœur parfois lumineux.
    for pas in range(longueur):
        epaisseur = 2 if pas < longueur * 0.6 else 1
        for e in range(epaisseur):
            point(image, round(x) + e, round(y), (30, 12, 44))
        if hasard.random() < 0.25:
            point(image, round(x), round(y), melanger((30, 12, 44), CHAOS, 0.55))
        angle += hasard.uniform(-0.35, 0.35)
        x += math.cos(angle)
        y += math.sin(angle) * 0.7
        if hasard.random() < 0.04 and longueur - pas > 12:
            dessiner_veines(image, x, y, (longueur - pas) // 2, angle + hasard.choice((-0.8, 0.8)))


def dessiner_tapis(image):
    # Le long tapis de l'allée centrale : rouge passé, bord doré, déchiré et rongé par endroits.
    crayon = ImageDraw.Draw(image)
    gauche, droite = CENTRE_X - 30, CENTRE_X + 30
    haut, bas = 214, NEF_BAS - 30
    # Garde le sol qui est sous le tapis pour le faire réapparaître dans les déchirures.
    sous_tapis = {}
    for y in range(haut, bas + 2):
        for x in range(gauche - 1, droite + 2):
            sous_tapis[(x, y)] = image.getpixel((x, y))
    for y in range(haut, bas):
        # Les bords s'effilochent : la largeur varie d'une ligne à l'autre.
        g = gauche + (hasard.random() < 0.25)
        d = droite - (hasard.random() < 0.25)
        crayon.line((g, y, d, y), fill=TAPIS)
        point(image, g + 2, y, OR_PALE)
        point(image, g + 3, y, nuancer(OR_PALE, -30))
        point(image, d - 2, y, OR_PALE)
        point(image, d - 3, y, nuancer(OR_PALE, -30))
        # Un motif de losanges tous les 24 pixels.
        rang = (y - haut) % 24
        largeur_losange = 12 - abs(rang - 12)
        if largeur_losange > 0:
            point(image, CENTRE_X - largeur_losange, y, TAPIS_SOMBRE)
            point(image, CENTRE_X + largeur_losange, y, TAPIS_SOMBRE)
    # Plis et ombres.
    for _ in range(40):
        x = hasard.randint(gauche + 5, droite - 5)
        y = hasard.randint(haut, bas - 6)
        crayon.line((x, y, x + hasard.randint(-2, 2), y + hasard.randint(3, 6)), fill=TAPIS_SOMBRE)
    # Déchirures : le dallage réapparaît à travers le tapis.
    for _ in range(9):
        y = hasard.randint(haut + 20, bas - 20)
        x = hasard.choice((gauche - 2, droite - 10, CENTRE_X - 8))
        for ligne in range(hasard.randint(5, 12)):
            demi = max(1, 6 - abs(ligne - 4))
            for colonne in range(x, x + demi * 2):
                if hasard.random() < 0.85 and (colonne, y + ligne) in sous_tapis:
                    point(image, colonne, y + ligne, sous_tapis[(colonne, y + ligne)])
    # Deux morceaux du tapis ont disparu, et son bout vers l'entrée est arraché en dents de scie.
    pixels = image.load()
    for debut, fin in ((388, 414), (bas - 8, bas + 1)):
        for x in range(gauche - 1, droite + 2):
            haut_dent = debut + hasard.randint(0, 6)
            bas_dent = fin - hasard.randint(0, 6)
            for y in range(haut_dent, bas_dent):
                # Le marbre du damier, gardé dans sous_tapis, réapparaît.
                pixels[x, y] = sous_tapis[(x, y)]
    # Poussière et taches sombres sur le velours.
    for _ in range(260):
        x = hasard.randint(gauche + 1, droite - 1)
        y = hasard.randint(haut, bas)
        if pixels[x, y][:3] in (TAPIS, TAPIS_SOMBRE):
            pixels[x, y] = hasard.choice(((66, 22, 34), (88, 34, 46), (60, 20, 32))) + (255,)


def dessiner_choeur(image):
    # Trois marches en demi-cercle montent vers l'autel, au fond de la nef.
    crayon = ImageDraw.Draw(image)
    for rayon, contremarche, dessus in ((150, (30, 27, 38), (62, 57, 74)),
                                         (126, (34, 31, 43), (70, 64, 83)),
                                         (102, (38, 35, 48), (78, 71, 92))):
        haut_ellipse = NEF_HAUT - rayon * 0.62
        boite = (CENTRE_X - rayon, haut_ellipse, CENTRE_X + rayon, NEF_HAUT + rayon * 0.62)
        crayon.ellipse((boite[0], boite[1] + 5, boite[2], boite[3] + 5), fill=contremarche)
        crayon.ellipse(boite, fill=dessus)
        crayon.arc(boite, 20, 160, fill=nuancer(dessus, 18))
    # Dallage du dessus du chœur, en arcs.
    for rayon in range(30, 100, 14):
        boite = (CENTRE_X - rayon, NEF_HAUT - rayon * 0.62, CENTRE_X + rayon, NEF_HAUT + rayon * 0.62)
        crayon.arc(boite, 10, 170, fill=(60, 55, 72))
    for angle in range(20, 170, 22):
        a = math.radians(angle)
        crayon.line((CENTRE_X + math.cos(a) * 30, NEF_HAUT + math.sin(a) * 18,
                     CENTRE_X + math.cos(a) * 100, NEF_HAUT + math.sin(a) * 62), fill=(60, 55, 72))


def dessiner_autel(image):
    # L'autel de pierre, drapé d'une nappe déchirée, avec ses cierges éteints ou allumés.
    crayon = ImageDraw.Draw(image)
    x, y = CENTRE_X - 40, 138
    crayon.rectangle((x - 2, y + 30, x + 82, y + 34), fill=(20, 18, 26))  # Ombre au sol.
    crayon.rectangle((x, y, x + 80, y + 14), fill=(96, 88, 112))  # Dessus.
    crayon.line((x, y, x + 80, y), fill=(124, 116, 142))
    crayon.rectangle((x, y + 15, x + 80, y + 31), fill=(62, 57, 74))  # Face.
    crayon.line((x, y + 15, x + 80, y + 15), fill=(44, 40, 54))
    # La nappe tombe sur la face avant, en lambeaux.
    for colonne in range(x + 10, x + 71):
        longueur = 10 + round(4 * math.sin(colonne * 0.7)) + hasard.randint(-2, 2)
        couleur = TAPIS if colonne % 7 else TAPIS_SOMBRE
        crayon.line((colonne, y + 8, colonne, y + 15 + longueur), fill=couleur)
        point(image, colonne, y + 16, OR_PALE)
    crayon.line((x + 10, y + 8, x + 70, y + 8), fill=OR_PALE)
    # Un calice renversé et quatre cierges.
    crayon.rectangle((x + 52, y + 4, x + 57, y + 6), fill=OR_PALE)
    point(image, x + 58, y + 5, FLAMME[2])
    for cx in (x + 8, x + 18, x + 64, x + 74):
        crayon.rectangle((cx, y - 6, cx + 2, y + 4), fill=(222, 210, 190))
        point(image, cx + 1, y - 7, (60, 50, 40))
    # Deux grands chandeliers encadrent l'autel. Leurs flammes sont animées par le jeu.
    for cx in (CENTRE_X - 74, CENTRE_X + 70):
        crayon.ellipse((cx - 8, 172, cx + 12, 180), fill=(20, 18, 26))
        crayon.rectangle((cx, 128, cx + 3, 176), fill=(110, 86, 48))
        crayon.line((cx, 128, cx, 176), fill=(160, 128, 70))
        crayon.rectangle((cx - 7, 126, cx + 10, 129), fill=(130, 100, 56))
        for bougie in (cx - 6, cx + 1, cx + 8):
            crayon.rectangle((bougie, 118, bougie + 1, 125), fill=(222, 210, 190))


def dessiner_lancette(image, x, y, largeur, hauteur):
    # Une haute fenêtre en ogive, aux vitraux à moitié brisés.
    crayon = ImageDraw.Draw(image)
    crayon.rectangle((x - 3, y + largeur // 2 - 2, x + largeur + 2, y + hauteur + 3), fill=(34, 31, 43))
    crayon.pieslice((x - 3, y - 3, x + largeur + 2, y + largeur + 2), 180, 360, fill=(34, 31, 43))
    for gy in range(y, y + hauteur):
        for gx in range(x, x + largeur):
            # L'ogive : en haut, chaque côté est un arc de cercle centré sur le bord opposé.
            if gy < y + largeur // 2:
                dy = y + largeur // 2 - gy
                if (gx - x) ** 2 + dy ** 2 > largeur ** 2 or (x + largeur - 1 - gx) ** 2 + dy ** 2 > largeur ** 2:
                    continue
            brise = hasard.random() < 0.3 and gy > y + hauteur * 0.45
            if brise:
                couleur = (12, 10, 18)
            else:
                piece = ((gx - x) // 4 + (gy - y) // 6) % len(VITRAUX)
                couleur = nuancer(VITRAUX[piece], hasard.randint(-25, 5))
            if (gx - x) % 4 == 0 or (gy - y) % 6 == 0:
                couleur = (20, 18, 26)  # Les plombs entre les morceaux de verre.
            point(image, gx, gy, couleur)


def dessiner_rosace(image, cx, cy, rayon):
    # La grande rosace au-dessus du chœur : des pétales de verre autour d'un cœur doré.
    crayon = ImageDraw.Draw(image)
    crayon.ellipse((cx - rayon - 4, cy - rayon - 4, cx + rayon + 4, cy + rayon + 4), fill=(30, 27, 38))
    crayon.ellipse((cx - rayon - 4, cy - rayon - 4, cx + rayon + 4, cy + rayon + 4), outline=(90, 82, 106), width=2)
    for gy in range(cy - rayon, cy + rayon + 1):
        for gx in range(cx - rayon, cx + rayon + 1):
            distance = math.hypot(gx - cx, gy - cy)
            if distance > rayon:
                continue
            angle = math.atan2(gy - cy, gx - cx)
            petale = int((angle + math.pi) / (2 * math.pi) * 12) % 12
            if distance < rayon * 0.22:
                couleur = FLAMME[1] if distance < rayon * 0.12 else VITRAUX[3]
            else:
                couleur = VITRAUX[(petale + (distance > rayon * 0.6)) % 3]
                couleur = nuancer(couleur, round(-30 * distance / rayon) + hasard.randint(-10, 6))
            bord_petale = abs(((angle + math.pi) / (2 * math.pi) * 12) % 1 - 0.5) > 0.45
            if bord_petale or abs(distance - rayon * 0.6) < 0.8 or abs(distance - rayon * 0.22) < 0.8:
                couleur = (24, 21, 31)
            # Le quart inférieur gauche a volé en éclats.
            if gx < cx - 4 and gy > cy + 6 and hasard.random() < 0.7:
                couleur = (12, 10, 18)
            point(image, gx, gy, couleur)


def dessiner_mur_nord(image):
    # Le mur du fond, vu de face : pierres, contreforts, fenêtres en ogive et rosace.
    crayon = ImageDraw.Draw(image)
    crayon.rectangle((0, 0, LARGEUR - 1, NEF_HAUT - 1), fill=NUIT)
    haut_mur = 14
    for y in range(haut_mur, NEF_HAUT, 8):
        decalage = 0 if (y // 8) % 2 else 10
        for x in range(NEF_GAUCHE - 40 - decalage, NEF_DROITE + 40, 20):
            dessiner_dalle(image, x, y, 20, 8, nuancer(hasard.choice(MUR), hasard.randint(-4, 2)))
    # Le haut du mur est effondré : une ligne de créneaux cassés sur la nuit.
    for x in range(NEF_GAUCHE - 40, NEF_DROITE + 40):
        trou = round(6 + 5 * math.sin(x * 0.09) + 4 * math.sin(x * 0.23) + hasard.randint(0, 3))
        crayon.line((x, haut_mur, x, haut_mur + trou), fill=NUIT)
        point(image, x, haut_mur + trou + 1, (90, 82, 106))
    # Ombre au pied du mur.
    for y in range(NEF_HAUT - 6, NEF_HAUT):
        for x in range(NEF_GAUCHE - 40, NEF_DROITE + 40):
            if (x + y) % 2 == 0:
                point(image, x, y, (24, 21, 31))
    for x in (150, 300, 640, 790):
        dessiner_lancette(image, x, 38, 22, 64)
    for x in (110, 230, 370, 590, 730, 850):
        crayon.rectangle((x - 6, 26, x + 6, NEF_HAUT - 4), fill=(44, 40, 54))
        crayon.line((x - 6, 26, x - 6, NEF_HAUT - 4), fill=(80, 73, 96))
    dessiner_rosace(image, CENTRE_X, 60, 40)


def dessiner_murs_cotes(image):
    # Les murs latéraux vus d'en haut : un gros appareil de pierres et des embrasures de fenêtres.
    crayon = ImageDraw.Draw(image)
    for gauche, droite, sens in ((NEF_GAUCHE - 64, NEF_GAUCHE, 1), (NEF_DROITE, NEF_DROITE + 64, -1)):
        crayon.rectangle((gauche, 0, droite - 1, HAUTEUR - 1), fill=(30, 27, 38))
        for y in range(0, HAUTEUR, 12):
            decalage = 0 if (y // 12) % 2 else 9
            for x in range(gauche - decalage, droite, 18):
                debut = max(x, gauche)
                fin = min(x + 18, droite)
                if fin - debut > 3:
                    dessiner_dalle(image, debut, y, fin - debut, 12, nuancer(hasard.choice(MUR), hasard.randint(-8, 0)))
        # Arête intérieure éclairée par la lune, du côté de la nef.
        arete = droite - 1 if sens > 0 else gauche
        crayon.line((arete, NEF_HAUT, arete, NEF_BAS), fill=(96, 88, 116))
        # Une fenêtre entre chaque paire de piliers. Vue d'en haut, c'est une fente profonde dans le mur.
        # Ses vitraux ont éclaté : il en reste des pointes sur le cadre et des éclats sur le sol de la nef.
        for y in FENETRES_Y:
            crayon.rectangle((gauche + 14, y - 16, droite - 15, y + 16), fill=(12, 10, 18))
            crayon.line((gauche + 14, y - 16, droite - 15, y - 16), fill=(96, 88, 116))
            crayon.line((gauche + 14, y + 16, droite - 15, y + 16), fill=(40, 36, 50))
            for _ in range(5):
                bx = hasard.randint(gauche + 16, droite - 20)
                by = y + hasard.choice((-15, 14))
                couleur = nuancer(hasard.choice(VITRAUX), hasard.randint(-70, -45))
                crayon.polygon([(bx, by), (bx + hasard.randint(2, 4), by), (bx + 1, by + hasard.choice((-3, 3)))], fill=couleur)
            for _ in range(26):
                ex = (droite + hasard.randint(2, 40)) if sens > 0 else (gauche - hasard.randint(2, 40))
                ey = y + round(hasard.gauss(0, 12))
                point(image, ex, ey, nuancer(hasard.choice(VITRAUX), hasard.randint(-50, -20)))
    # Ombre portée des murs sur le sol de la nef.
    for y in range(NEF_HAUT, NEF_BAS):
        for x in range(NEF_GAUCHE, NEF_GAUCHE + 6):
            if (x + y) % 2 == 0 or x < NEF_GAUCHE + 2:
                point(image, x, y, (24, 21, 31))
        for x in range(NEF_DROITE - 6, NEF_DROITE):
            if (x + y) % 2 == 0 or x > NEF_DROITE - 3:
                point(image, x, y, (24, 21, 31))


def dessiner_mur_sud(image):
    # Le mur d'entrée s'est écroulé : il n'en reste qu'un muret et des blocs autour du portail béant.
    crayon = ImageDraw.Draw(image)
    crayon.rectangle((0, NEF_BAS + 1, LARGEUR - 1, HAUTEUR - 1), fill=NUIT)
    # Le muret : deux rangs de pierres dont le dessus, plus clair, s'effrite.
    for x in range(NEF_GAUCHE - 64, NEF_DROITE + 64, 16):
        if CENTRE_X - 76 < x < CENTRE_X + 62:
            continue  # Le portail.
        hauteur = 12 + round(4 * math.sin(x * 0.05)) + hasard.randint(0, 5)
        dessiner_dalle(image, x, NEF_BAS + 1, 16, 8, nuancer(hasard.choice(MUR), hasard.randint(4, 14)))
        dessiner_dalle(image, x, NEF_BAS + 9, 16, hauteur, nuancer(hasard.choice(MUR), hasard.randint(-14, -4)))
    # Les deux montants du portail et les blocs tombés sur le seuil.
    for x in (CENTRE_X - 92, CENTRE_X + 64):
        dessiner_dalle(image, x, NEF_BAS - 14, 28, 12, (92, 85, 110))
        dessiner_dalle(image, x, NEF_BAS - 2, 28, 34, (54, 49, 66))
    dessiner_gravats(image, CENTRE_X - 54, NEF_BAS + 14, 7, 10)
    dessiner_gravats(image, CENTRE_X + 50, NEF_BAS + 10, 6, 9)


def dessiner_gravats(image, cx, cy, nombre, etendue):
    # Éparpille des blocs tombés de la voûte, du plus gros au plus petit.
    crayon = ImageDraw.Draw(image)
    for i in range(nombre):
        taille = max(2, round(hasard.uniform(2, 9) * (1 - i / (nombre + 2))))
        x = cx + round(hasard.gauss(0, etendue))
        y = cy + round(hasard.gauss(0, etendue * 0.6))
        base = nuancer(hasard.choice(MUR), hasard.randint(-6, 10))
        crayon.ellipse((x - taille, y + taille // 2, x + taille + 1, y + taille + 2), fill=(18, 16, 24))
        crayon.polygon([(x - taille, y + 1), (x - taille // 2, y - taille // 2), (x + taille // 2, y - taille // 2 - 1),
                        (x + taille, y), (x + taille // 2, y + taille // 2 + 1), (x - taille // 2, y + taille // 2)], fill=base)
        crayon.line((x - taille // 2, y - taille // 2, x + taille // 2, y - taille // 2 - 1), fill=nuancer(base, 22))


def dessiner_banc_brise(image, x, y, angle):
    # Un banc d'église renversé, réduit à deux planches et un pied.
    crayon = ImageDraw.Draw(image)
    longueur = hasard.randint(26, 40)
    dx = math.cos(angle) * longueur
    dy = math.sin(angle) * longueur
    crayon.line((x + 2, y + 3, x + dx + 2, y + dy + 3), fill=(18, 16, 24), width=4)
    crayon.line((x, y, x + dx, y + dy), fill=BOIS[0], width=4)
    crayon.line((x, y, x + dx, y + dy), fill=BOIS[1], width=1)
    planche = hasard.uniform(-0.6, 0.6)
    crayon.line((x + dx * 0.3, y + dy * 0.3 + 6, x + dx * 0.3 + math.cos(angle + planche) * 18,
                 y + dy * 0.3 + 6 + math.sin(angle + planche) * 18), fill=BOIS[2], width=3)


def dessiner_epee_plantee(image, x, y):
    # L'épée d'un ancien chevalier, plantée dans une dalle.
    crayon = ImageDraw.Draw(image)
    crayon.line((x + 2, y + 1, x + 8, y + 3), fill=(18, 16, 24), width=2)
    crayon.line((x, y - 20, x, y), fill=(150, 150, 168), width=2)
    point(image, x - 1, y - 20, (200, 200, 214))
    crayon.line((x - 5, y - 20, x + 5, y - 20), fill=(110, 86, 48), width=2)
    crayon.line((x, y - 27, x, y - 21), fill=BOIS[0], width=2)
    point(image, x, y - 28, OR_PALE)
    dessiner_fissure(image, x, y, 10, hasard.uniform(0, math.pi))


def eclairer(image):
    # Assombrit le pied des murs et pose des flaques de lune, en tramant les pixels pour garder un rendu pixel art.
    trame = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    lunes = [(330, 300, 120), (650, 470, 140), (480, 610, 90), (480, 200, 120)]
    pixels = image.load()
    for y in range(NEF_HAUT, NEF_BAS + 1):
        for x in range(NEF_GAUCHE, NEF_DROITE):
            mur = min(x - NEF_GAUCHE, NEF_DROITE - x, (y - NEF_HAUT) * 1.4, NEF_BAS - y)
            ombre = max(0.0, 1 - mur / 90)
            lune = 0.0
            for lx, ly, rayon in lunes:
                lune = max(lune, 1 - math.hypot((x - lx) / 1.3, y - ly) / rayon)
            seuil = (trame[y % 4][x % 4] + 0.5) / 16
            couleur = melanger(pixels[x, y][:3], (10, 9, 15), 0.16)
            if ombre * 0.85 > seuil:
                couleur = melanger(couleur, (12, 10, 17), 0.35)
            if lune * 0.9 > seuil:
                couleur = melanger(couleur, (120, 132, 176), 0.16)
            pixels[x, y] = couleur + (255,)


def dessiner_cathedrale():
    # Assemble la nef du sol vers le haut : dallage, blessures du sol, tapis, chœur, murs puis débris.
    image = Image.new("RGBA", (LARGEUR, HAUTEUR), NUIT + (255,))
    dessiner_sol(image)
    for _ in range(26):
        dessiner_fissure(image, hasard.randint(NEF_GAUCHE + 20, NEF_DROITE - 20), hasard.randint(NEF_HAUT + 60, NEF_BAS - 20),
                         hasard.randint(16, 46), hasard.uniform(0, 2 * math.pi))
    for x, y, rayon in ((150, 430, 16), (628, 262, 18), (690, 650, 15), (305, 610, 10), (392, 336, 13)):
        dessiner_trou(image, x, y, rayon)
    dessiner_tapis(image)
    dessiner_choeur(image)
    dessiner_mur_nord(image)
    dessiner_murs_cotes(image)
    dessiner_mur_sud(image)
    dessiner_autel(image)
    # Les veines partent du pied de l'autel et s'étirent vers la nef.
    for angle in (1.3, 1.85, 0.7):
        dessiner_veines(image, CENTRE_X + math.cos(angle) * 40, 182 + math.sin(angle) * 10, hasard.randint(40, 90), angle)
    eclairer(image)
    # Débris : surtout au pied des piliers et le long des murs, là où la voûte s'est effondrée.
    for x, y, nombre, etendue in ((260, 300, 9, 18), (700, 540, 11, 22), (120, 600, 8, 14), (840, 200, 7, 12),
                                  (560, 420, 5, 10), (380, 660, 6, 14), (840, 660, 6, 12), (120, 200, 6, 12)):
        dessiner_gravats(image, x, y, nombre, etendue)
    for x, y, angle in ((300, 400, 0.2), (330, 520, -0.4), (610, 360, 2.9), (640, 560, 3.3), (290, 250, 0.1), (660, 240, 3.0)):
        dessiner_banc_brise(image, x, y, angle)
    for x, y in ((160, 520), (812, 380), (590, 655)):
        dessiner_epee_plantee(image, x, y)
    return image


PILIER_CASE = (64, 140)  # Taille d'une case de la planche des piliers.
PILIER_PIED = 128  # Ligne du pied dans la case. Le jeu place cette ligne sur la position du pilier.


def teinte_cylindre(position, largeur):
    # Éclairage d'une colonne ronde éclairée par la gauche : 0 dans l'ombre, 1 en pleine lumière.
    angle = (position + 0.5) / largeur * math.pi
    return max(0.0, math.sin(angle) * 0.75 + math.cos(angle) * 0.45)


def dessiner_pilier(image, ox, hauteur_fut, brise):
    # Un gros pilier gothique : un noyau entouré de deux colonnettes, posé sur un socle à huit pans.
    crayon = ImageDraw.Draw(image)
    pied = PILIER_PIED
    # Socle : dessus clair, face avant sombre.
    crayon.polygon([(ox + 3, pied - 8), (ox + 11, pied - 16), (ox + 53, pied - 16), (ox + 61, pied - 8),
                    (ox + 61, pied + 2), (ox + 53, pied + 8), (ox + 11, pied + 8), (ox + 3, pied + 2)], fill=(40, 36, 50))
    crayon.polygon([(ox + 3, pied - 8), (ox + 11, pied - 16), (ox + 53, pied - 16), (ox + 61, pied - 8),
                    (ox + 53, pied - 2), (ox + 11, pied - 2)], fill=(80, 73, 96))
    crayon.line((ox + 11, pied - 16, ox + 53, pied - 16), fill=(116, 108, 136))
    crayon.line((ox + 3, pied - 8, ox + 11, pied - 16), fill=(104, 96, 124))
    haut = pied - 12 - hauteur_fut
    # Deux colonnettes de 10 pixels encadrent un noyau de 22 pixels.
    for debut, largeur, recul in ((ox + 11, 10, 0.08), (ox + 21, 22, 0.0), (ox + 43, 10, 0.18)):
        for colonne in range(largeur):
            lumiere = teinte_cylindre(colonne, largeur) - recul
            couleur = melanger((30, 27, 38), (124, 116, 146), max(0.0, min(1.0, lumiere)))
            crayon.line((debut + colonne, haut, debut + colonne, pied - 12), fill=couleur)
        crayon.line((debut, haut, debut, pied - 12), fill=(26, 23, 33))
    crayon.line((ox + 53, haut, ox + 53, pied - 12), fill=(22, 20, 29))
    # Une base moulurée et une bague à mi-hauteur.
    for y in (pied - 22, pied - 12 - hauteur_fut // 2):
        if y > haut + 8:
            crayon.rectangle((ox + 9, y, ox + 55, y + 4), fill=(66, 60, 80))
            crayon.line((ox + 9, y, ox + 55, y), fill=(120, 112, 140))
            crayon.line((ox + 9, y + 4, ox + 55, y + 4), fill=(30, 27, 38))
    # Lierre noirci et salissures qui coulent le long du fût.
    for _ in range(hauteur_fut // 3):
        y = hasard.randint(haut + 6, pied - 14)
        x = ox + 12 + round(abs(hasard.gauss(0, 5)))
        point(image, x, y, (32, 44, 36))
        point(image, x + 1, y + 1, (24, 33, 28))
    for _ in range(6 if hauteur_fut > 40 else 0):
        x = hasard.randint(ox + 14, ox + 50)
        y = hasard.randint(haut + 4, pied - 30)
        crayon.line((x, y, x, y + hasard.randint(6, 18)), fill=(36, 32, 45))
    if brise:
        # Cassure irrégulière : le dessus visible est clair, le cœur de la pierre plus sombre.
        profil = profil_casse(45, 14)
        for i, x in enumerate(range(ox + 10, ox + 55)):
            dent = profil[i]
            crayon.line((x, haut - 4, x, haut + dent), fill=(0, 0, 0, 0))
            point(image, x, haut + dent + 1, (138, 130, 160))
            point(image, x, haut + dent + 2, (90, 83, 108))
    else:
        # Chapiteau sculpté de feuilles, puis le départ de la voûte, cassé net.
        crayon.rectangle((ox + 5, haut, ox + 59, haut + 10), fill=(74, 68, 90))
        crayon.line((ox + 5, haut, ox + 59, haut), fill=(126, 118, 148))
        crayon.line((ox + 5, haut + 10, ox + 59, haut + 10), fill=(30, 27, 38))
        for x in range(ox + 8, ox + 57, 6):
            crayon.polygon([(x, haut + 9), (x + 2, haut + 3), (x + 4, haut + 9)], fill=(52, 47, 64))
        profil = profil_casse(51, 8)
        for i, x in enumerate(range(ox + 7, ox + 58)):
            dent = profil[i]
            crayon.line((x, haut - 10 + dent, x, haut - 1), fill=(64, 58, 78))
            point(image, x, haut - 10 + dent, (138, 130, 160))


def profil_casse(largeur, profondeur):
    # Donne, pour chaque colonne, la profondeur d'une cassure : quelques pointes reliées par des pentes.
    pointes = [hasard.randint(0, profondeur) for _ in range(largeur // 7 + 2)]
    profil = []
    for colonne in range(largeur):
        position = colonne / 7
        avant = pointes[int(position)]
        apres = pointes[int(position) + 1]
        profil.append(round(avant + (apres - avant) * (position % 1)))
    return profil


def dessiner_piliers():
    # Trois cases côte à côte : pilier debout, pilier brisé à mi-hauteur, souche entourée de gravats.
    largeur, hauteur = PILIER_CASE
    image = Image.new("RGBA", (largeur * 3, hauteur), (0, 0, 0, 0))
    dessiner_pilier(image, 0, 104, False)
    dessiner_pilier(image, largeur, 60, True)
    dessiner_pilier(image, largeur * 2, 14, True)
    crayon = ImageDraw.Draw(image)
    for _ in range(14):
        x = largeur * 2 + hasard.randint(2, 58)
        y = hasard.randint(PILIER_PIED - 4, hauteur - 4)
        taille = hasard.randint(2, 5)
        couleur = nuancer(hasard.choice(MUR), hasard.randint(0, 16))
        crayon.rectangle((x, y + 1, x + taille, y + taille), fill=(20, 18, 26))
        crayon.rectangle((x, y, x + taille, y + taille - 1), fill=couleur)
    return image


def dessiner_nuit():
    # Le sol qui entoure la cathédrale : terre noire et pierres éparses, presque invisibles.
    image = Image.new("RGB", (128, 128), NUIT)
    for _ in range(170):
        point(image, hasard.randrange(128), hasard.randrange(128), hasard.choice(((12, 11, 18), (15, 13, 21), (10, 9, 15))))
    crayon = ImageDraw.Draw(image)
    for _ in range(7):
        x, y = hasard.randrange(4, 122), hasard.randrange(4, 122)
        crayon.rectangle((x, y, x + 2, y + 1), fill=(22, 20, 29))
        point(image, x, y, (30, 27, 38))
    return image.resize((256, 256), Image.NEAREST)


if __name__ == "__main__":
    dessiner_cathedrale().save(DOSSIER / "cathedrale.png", optimize=True)
    dessiner_piliers().save(DOSSIER / "cathedrale-pilier.png", optimize=True)
    dessiner_nuit().save(DOSSIER / "sol-cathedrale.png", optimize=True)
    print("Images écrites dans", DOSSIER)

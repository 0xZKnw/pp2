# Dessine Aratyr du Chaos, le chevalier corrompu de la cathédrale.
# Lancer depuis la racine du projet : python outils/aratyr.py
# Le script n'a besoin que de Pillow et numpy. Il réécrit deux images dans assets/images/ :
#   aratyr.png          ses gestes, une ligne de 8 images par geste (cases de 256 × 256)
#   aratyr-coups.png    ses coups d'épée, plus larges car la lame tendue dépasse (cases de 384 × 256) :
#                       balayage, coup vertical, puis revers, une ligne de 8 images chacun
#   aratyr-casque.png   le gros plan de son casque pendant que son œil s'allume (8 cases de 320 × 180)
# Le jeu agrandit ces images : un pixel du dessin vaut 2 pixels à l'écran pour les gestes.
#
# Le corps n'est pas dessiné image par image. Chaque geste donne une « pose » : la place du bassin,
# l'inclinaison du buste, des pieds et des mains. Le script en déduit les genoux et les coudes,
# puis peint chaque pièce d'armure en polygone, de la plus lointaine à la plus proche.
# Aratyr regarde vers la droite. Le jeu retourne l'image quand il regarde à gauche :
# son bassin reste donc près du milieu de la case (x = 128, ou 192 dans les cases des coups),
# sinon il sauterait de côté en se retournant.
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

DOSSIER = Path(__file__).resolve().parent.parent / "assets" / "images"
CASE = 256
CASE_COUP = 384  # Largeur des cases des coups d'épée. Leur hauteur reste CASE.
SOL = 232  # Ligne des pieds dans chaque case. js/boss/aratyr.js en a besoin pour poser le corps.
CHEVILLE = SOL - 7  # Hauteur des chevilles quand le pied est posé.
EPEE_LONGUEUR = 136  # Du bout du pommeau à la pointe.
EPEE_PRISE = 24  # Distance entre le pommeau et la main placée contre la garde.

# Chaque teinte va de l'ombre la plus profonde au reflet le plus vif.
CONTOUR = (12, 9, 18)
ACIER = [(20, 18, 28), (34, 32, 46), (52, 50, 68), (80, 80, 102), (128, 128, 152), (186, 188, 208)]
ACIER_LOIN = [(14, 12, 20), (24, 22, 34), (38, 36, 52), (58, 58, 78), (92, 92, 116), (132, 134, 156)]
OR = [(46, 32, 22), (80, 58, 32), (120, 92, 50), (162, 128, 72), (204, 172, 108), (236, 212, 156)]
CAPE = [(10, 6, 16), (18, 10, 28), (28, 16, 42), (40, 24, 58), (56, 36, 76), (74, 50, 96)]
TABARD = [(24, 10, 18), (38, 16, 28), (54, 24, 40), (72, 34, 52), (92, 46, 66), (112, 60, 80)]
CUIR = [(18, 12, 14), (28, 18, 20), (40, 28, 28), (56, 40, 38), (72, 52, 48), (88, 64, 58)]
LAME = [(34, 38, 52), (60, 66, 84), (92, 100, 122), (136, 146, 168), (186, 196, 214), (232, 238, 248)]
LAME_CHAOS = [(6, 4, 10), (14, 8, 22), (26, 14, 40), (42, 22, 64), (70, 36, 104), (110, 60, 160)]
CRISTAL = [(10, 4, 18), (30, 10, 48), (60, 22, 96), (104, 44, 168), (170, 96, 240), (236, 196, 255)]
CHAOS = [(14, 6, 22), (52, 16, 80), (112, 40, 176), (172, 88, 250), (226, 170, 255), (255, 238, 255)]
# Démonisé, dans sa deuxième phase : la peau de ses ailes et ses cornes noires.
MEMBRANE = [(10, 3, 16), (26, 8, 38), (44, 14, 62), (62, 22, 86), (86, 34, 112), (116, 52, 144)]
OS = [(10, 8, 14), (24, 20, 30), (40, 34, 50), (62, 54, 74), (92, 82, 106), (132, 120, 146)]
CORNE = [(10, 8, 14), (26, 20, 32), (46, 38, 56), (72, 62, 86), (110, 98, 126), (160, 148, 176)]
# La lune éclaire depuis le haut à gauche, un peu de face.
LUMIERE = np.array([-0.62, -0.72, 0.3]) / np.linalg.norm([-0.62, -0.72, 0.3])


# ---------- Outils de géométrie ----------

def tourner(x, y, angle):
    # Fait tourner un point autour de l'origine. Un angle positif penche vers l'avant (vers la droite).
    cosinus, sinus = math.cos(angle), math.sin(angle)
    return (x * cosinus - y * sinus, x * sinus + y * cosinus)


def ajouter(a, b):
    # Additionne deux points.
    return (a[0] + b[0], a[1] + b[1])


def vers(a, b, distance):
    # Avance de a vers b de la distance demandée.
    dx, dy = b[0] - a[0], b[1] - a[1]
    longueur = math.hypot(dx, dy) or 1
    return (a[0] + dx / longueur * distance, a[1] + dy / longueur * distance)


def plier(debut, fin, longueur1, longueur2, sens):
    # Trouve le genou ou le coude entre deux points, du côté indiqué par sens.
    dx, dy = fin[0] - debut[0], fin[1] - debut[1]
    distance = math.hypot(dx, dy)
    if distance > longueur1 + longueur2 - 0.5:
        print("  membre trop court de", round(distance - longueur1 - longueur2, 1), "pixels")
    distance = max(abs(longueur1 - longueur2) + 0.5, min(distance, longueur1 + longueur2 - 0.5))
    direction = math.atan2(dy, dx)
    ouverture = math.acos((longueur1 ** 2 + distance ** 2 - longueur2 ** 2) / (2 * longueur1 * distance))
    milieu = ((debut[0] + fin[0]) / 2, (debut[1] + fin[1]) / 2)
    meilleur = None
    for signe in (1, -1):
        angle = direction + signe * ouverture
        coude = (debut[0] + math.cos(angle) * longueur1, debut[1] + math.sin(angle) * longueur1)
        score = (coude[0] - milieu[0]) * sens[0] + (coude[1] - milieu[1]) * sens[1]
        if meilleur is None or score > meilleur[0]:
            meilleur = (score, coude)
    return meilleur[1]


def segment(a, b, largeur_a, largeur_b):
    # Quadrilatère qui relie a à b, avec une largeur différente à chaque bout.
    dx, dy = b[0] - a[0], b[1] - a[1]
    longueur = math.hypot(dx, dy) or 1
    nx, ny = -dy / longueur, dx / longueur
    return [(a[0] + nx * largeur_a / 2, a[1] + ny * largeur_a / 2), (b[0] + nx * largeur_b / 2, b[1] + ny * largeur_b / 2),
            (b[0] - nx * largeur_b / 2, b[1] - ny * largeur_b / 2), (a[0] - nx * largeur_a / 2, a[1] - ny * largeur_a / 2)]


def placer(points, origine, angle, echelle=1):
    # Place une forme dessinée autour de (0, 0) à un endroit du corps, tournée comme lui.
    return [ajouter(origine, tourner(x * echelle, y * echelle, angle)) for x, y in points]


def le_long(origine, angle, points):
    # Place des points le long d'un axe : u avance dans la direction de l'angle, v s'en écarte.
    direction = (math.cos(angle), math.sin(angle))
    normale = (-direction[1], direction[0])
    return [(origine[0] + direction[0] * u + normale[0] * v, origine[1] + direction[1] * u + normale[1] * v) for u, v in points]


# ---------- Peinture des pièces ----------

def nuancer(couleur, ecart):
    # Éclaircit (ecart positif) ou assombrit (ecart négatif) une couleur.
    return tuple(max(0, min(255, canal + ecart)) for canal in couleur[:3])


def masque_polygone(points, taille):
    # Remplit un polygone et renvoie le tableau des pixels couverts.
    image = Image.new("L", taille, 0)
    ImageDraw.Draw(image).polygon([(round(x), round(y)) for x, y in points], fill=1)
    return np.array(image, dtype=bool)


def masque_trait(points, taille, epaisseur=1):
    # Trace une ligne brisée et renvoie le tableau des pixels couverts.
    image = Image.new("L", taille, 0)
    ImageDraw.Draw(image).line([(round(x), round(y)) for x, y in points], fill=1, width=epaisseur)
    return np.array(image, dtype=bool)


def masque_ovale(centre, rayon_x, rayon_y, taille):
    # Remplit un ovale et renvoie le tableau des pixels couverts.
    image = Image.new("L", taille, 0)
    x, y = centre
    ImageDraw.Draw(image).ellipse((round(x - rayon_x), round(y - rayon_y), round(x + rayon_x), round(y + rayon_y)), fill=1)
    return np.array(image, dtype=bool)


def decaler(tableau, dx, dy):
    # Déplace un tableau de dx pixels vers la droite et de dy pixels vers le bas.
    resultat = np.zeros_like(tableau)
    hauteur, largeur = tableau.shape[:2]
    resultat[max(0, dy):hauteur + min(0, dy), max(0, dx):largeur + min(0, dx)] = \
        tableau[max(0, -dy):hauteur + min(0, -dy), max(0, -dx):largeur + min(0, -dx)]
    return resultat


def interieur(masque):
    # Garde les pixels dont les quatre voisins sont aussi dans le masque.
    return masque & decaler(masque, 1, 0) & decaler(masque, -1, 0) & decaler(masque, 0, 1) & decaler(masque, 0, -1)


def peindre(toile, masque, teintes, rayon=3, contour=True):
    # Peint une pièce bombée : chaque pixel prend une teinte selon sa pente face à la lune.
    dedans = interieur(masque) if contour else masque
    if contour:
        toile[masque & ~dedans] = CONTOUR + (255,)
    # La hauteur d'un pixel est sa distance au bord : la pièce se bombe sur ses rayon premiers pixels.
    hauteur = np.zeros(masque.shape)
    couche = dedans.copy()
    for _ in range(rayon):
        hauteur += couche
        couche = interieur(couche)
    pente_x = (decaler(hauteur, -1, 0) - decaler(hauteur, 1, 0)) / 2
    pente_y = (decaler(hauteur, 0, -1) - decaler(hauteur, 0, 1)) / 2
    eclairage = (-pente_x * LUMIERE[0] - pente_y * LUMIERE[1] + LUMIERE[2]) / np.sqrt(pente_x ** 2 + pente_y ** 2 + 1)
    rangs = np.digitize(eclairage, [-0.35, 0.1, 0.42, 0.62, 0.8])
    for rang in range(6):
        toile[dedans & (rangs == rang)] = teintes[rang] + (255,)


def piece(toile, points, teintes, rayon=3):
    # Peint un polygone comme une pièce d'armure.
    peindre(toile, masque_polygone(points, (toile.shape[1], toile.shape[0])), teintes, rayon)


def trait(toile, points, couleur, epaisseur=1):
    # Trace une ligne d'une seule couleur.
    toile[masque_trait(points, (toile.shape[1], toile.shape[0]), epaisseur)] = couleur + (255,)


def pixel(toile, x, y, couleur):
    # Pose un pixel seulement s'il tombe dans la toile.
    x, y = round(x), round(y)
    if 0 <= y < toile.shape[0] and 0 <= x < toile.shape[1]:
        toile[y, x] = couleur + (255,)


def superposer(toile, calque):
    # Recopie sur la toile les pixels peints d'un calque.
    peint = calque[:, :, 3] > 0
    toile[peint] = calque[peint]


def rainures(toile, a, b, largeur_a, largeur_b, fractions, teintes):
    # Sépare un membre en lames : un trait sombre, puis un liseré clair juste en dessous.
    for t in fractions:
        centre = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        largeur = largeur_a + (largeur_b - largeur_a) * t
        bords = segment(vers(centre, b, -0.5), vers(centre, b, 0.5), largeur - 3, largeur - 3)
        trait(toile, [bords[0], bords[3]], teintes[0])
        trait(toile, [vers(bords[0], b, 1.2), vers(bords[3], b, 1.2)], teintes[3])


# ---------- Pièces du chevalier ----------

def dessiner_jambe(toile, hanche, cheville, teintes):
    # Cuissard en lames, genouillère à pointe, grève puis soleret articulé.
    genou = plier(hanche, cheville, 33, 33, (1, -0.1))
    piece(toile, segment(hanche, genou, 18, 13), teintes, 4)
    rainures(toile, hanche, genou, 18, 13, (0.38, 0.7), teintes)
    piece(toile, segment(genou, cheville, 14, 11), teintes, 4)
    gx, gy = genou
    piece(toile, [(gx - 7, gy - 6), (gx + 2, gy - 8), (gx + 9, gy - 4), (gx + 14, gy), (gx + 8, gy + 3), (gx + 2, gy + 7), (gx - 7, gy + 5)], teintes)
    pixel(toile, gx + 1, gy - 1, OR[4])
    cx, cy = cheville
    piece(toile, [(cx - 8, cy - 6), (cx + 3, cy - 7), (cx + 12, cy - 2), (cx + 20, cy + 4), (cx + 19, cy + 7), (cx - 8, cy + 7)], teintes)
    for x in (2, 8, 13):
        trait(toile, [(cx + x, cy - 5 + x * 0.3), (cx + x + 2, cy + 6)], teintes[0])


def dessiner_bras(toile, epaule, main, teintes, sens_coude=(-0.4, 1)):
    # Brassard, coudière à pointe, canon d'avant-bras évasé et lourd gantelet.
    coude = plier(epaule, main, 26, 25, sens_coude)
    poignet = vers(main, coude, 5)
    piece(toile, segment(epaule, coude, 13, 11), teintes, 3)
    rainures(toile, epaule, coude, 13, 11, (0.55,), teintes)
    piece(toile, segment(coude, poignet, 11, 15), teintes, 3)
    angle_bras = math.atan2(coude[1] - epaule[1], coude[0] - epaule[0])
    piece(toile, le_long(coude, angle_bras, [(-6, -5), (0, -7), (5, -5), (9, 0), (5, 5), (0, 7), (-6, 5)]), teintes)
    pointe = le_long(coude, angle_bras, [(4, -4), (14, -1), (4, 3)])
    piece(toile, pointe, teintes, 2)
    angle = math.atan2(main[1] - coude[1], main[0] - coude[0])
    piece(toile, le_long(main, angle, [(-5, -6), (3, -7), (8, -4), (9, 3), (4, 7), (-5, 6)]), teintes)
    for u, v in ((6, -4), (7, -1), (7, 2)):
        x, y = le_long(main, angle, [(u, v)])[0]
        pixel(toile, x, y, teintes[5])


def dessiner_spaliere(toile, epaule, angle, teintes, echelle=1, cristaux=False):
    # Épaulière massive en lames superposées. Sur l'épaule proche, des cristaux du chaos percent le métal.
    lames = [
        [(-11, 9), (10, 9), (8, 15), (-9, 15)],
        [(-13, 2), (12, 2), (11, 10), (-12, 10)],
        [(-14, -6), (-7, -12), (6, -12), (14, -6), (14, 4), (-14, 4)],
    ]
    for lame in lames:
        piece(toile, placer(lame, epaule, angle, echelle), teintes, 3)
    trait(toile, placer([(-13, -5), (-7, -11), (6, -11), (13, -5)], epaule, angle, echelle), OR[3])
    for x, y in ((-8, -2), (0, -3), (8, -2)):
        px, py = placer([(x, y)], epaule, angle, echelle)[0]
        pixel(toile, px, py, OR[4])
    if cristaux:
        for eclat in ([(-12, -7), (-20, -18), (-7, -11)], [(-7, -11), (-6, -25), (-1, -12)]):
            piece(toile, placer(eclat, epaule, angle, echelle), CRISTAL, 2)
        for x, y in ((-6, -20), (-16, -15)):
            px, py = placer([(x, y)], epaule, angle, echelle)[0]
            pixel(toile, px, py, CHAOS[4])


def dessiner_buste(toile, bassin, angle):
    # Jupe de lames, plastron, plaque ventrale, ceinture et gorgerin, tournés avec le buste.
    for lame in ([(-18, 3), (20, 3), (22, 11), (-19, 11)], [(-17, -3), (19, -3), (20, 4), (-18, 4)], [(-16, -9), (17, -9), (19, -2), (-17, -2)]):
        piece(toile, placer(lame, bassin, angle), ACIER, 3)
    plastron = [(-15, -51), (4, -54), (17, -48), (22, -37), (21, -25), (15, -14), (4, -10), (-13, -10), (-18, -21), (-20, -36)]
    piece(toile, placer(plastron, bassin, angle), ACIER, 6)
    piece(toile, placer([(-16, -24), (19, -27), (15, -14), (4, -10), (-13, -10), (-17, -17)], bassin, angle), ACIER, 3)
    trait(toile, placer([(-14, -50), (4, -53), (16, -47)], bassin, angle), OR[3])
    trait(toile, placer([(6, -51), (8, -40), (7, -28)], bassin, angle), ACIER[5])
    piece(toile, placer([(-15, -12), (16, -12), (17, -6), (-14, -6)], bassin, angle), CUIR, 2)
    piece(toile, placer([(1, -13), (7, -13), (7, -5), (1, -5)], bassin, angle), OR, 2)
    piece(toile, placer([(-11, -60), (7, -60), (12, -51), (-13, -50)], bassin, angle), ACIER, 3)


def dessiner_cape(toile, bassin, angle, vent, phase, envol=0):
    # Longue cape déchirée, accrochée aux épaules et traînant derrière lui.
    haut = placer([(4, -54), (-15, -51), (-22, -36)], bassin, angle)
    gauche = (bassin[0] - 42 - vent, SOL - 3 - envol)
    droite = (bassin[0] + 6 - vent * 0.4, SOL - 12 - envol * 0.6)
    bas = []
    longueurs = (4, 10, 6, 13, 5, 9, 14, 7, 12, 8, 15)
    morceaux = len(longueurs)
    for i in range(morceaux + 1):
        t = i / morceaux
        x = droite[0] + (gauche[0] - droite[0]) * t + math.sin(phase + i * 1.3) * 2
        y = droite[1] + (gauche[1] - droite[1]) * t
        bas.append((x, y))
        if i < morceaux:
            # Chaque lambeau pend plus ou moins bas.
            milieu_x = x + (gauche[0] - droite[0]) / morceaux / 2 + math.sin(phase * 1.7 + i) * 2.5
            bas.append((milieu_x, y + longueurs[i] * max(0.3, 1 - envol / 40)))
    # Le contour descend dans le dos, longe les lambeaux d'arrière en avant, puis remonte contre le corps.
    piece(toile, haut + list(reversed(bas)) + [(bassin[0] + 2, bassin[1] - 24)], CAPE, 5)
    for decalage in (-30, -18, -8):
        debut = placer([(decalage * 0.45, -40)], bassin, angle)[0]
        trait(toile, [debut, (bassin[0] + decalage - vent * 0.7, SOL - 18 - envol)], CAPE[0])
        trait(toile, [ajouter(debut, (1, 0)), (bassin[0] + decalage + 1 - vent * 0.7, SOL - 18 - envol)], CAPE[3])
    # Cendres du chaos qui se détachent des lambeaux.
    for i in range(5):
        x = gauche[0] + (droite[0] - gauche[0]) * (i + 0.5) / 5 + math.sin(phase * 2 + i * 2.2) * 3
        y = SOL - 2 - envol + ((phase * 3 + i * 5) % 10)
        pixel(toile, x, y, CHAOS[1] if i % 2 else CAPE[3])


def dessiner_tabard(toile, bassin, angle, balancement):
    # Pan de tabard pourpre délavé sous la ceinture, frappé d'une étoile d'or à huit branches.
    haut = placer([(-2, -7), (14, -7)], bassin, angle)
    bas_x = bassin[0] + balancement
    y = bassin[1]
    points = [haut[0], haut[1], (bas_x + 16, y + 30), (bas_x + 13, y + 36), (bas_x + 10, y + 31),
              (bas_x + 6, y + 39), (bas_x + 3, y + 32), (bas_x - 2, y + 35)]
    piece(toile, points, TABARD, 3)
    cx, cy = placer([(6, 6)], bassin, angle)[0]
    cx += balancement * 0.3
    for dx, dy in ((0, -3), (0, 3), (-3, 0), (3, 0), (-2, -2), (2, -2), (-2, 2), (2, 2), (0, -2), (0, 2), (-1, 0), (1, 0)):
        pixel(toile, cx + dx, cy + dy, OR[4] if abs(dx) + abs(dy) < 3 else OR[3])
    pixel(toile, cx, cy, OR[5])


def dessiner_casque(toile, centre, angle, oeil, echelle=1.3):
    # Armet anguleux : crête en lame, front en pointe, visière en proue percée de fentes, menton effilé.
    # Le chaos l'a éventré : des cristaux jaillissent d'une brèche à l'arrière du crâne.
    taille = (toile.shape[1], toile.shape[0])
    coque = placer([(-10, -2), (-11, -9), (-8, -15), (-2, -19), (3, -21), (8, -16), (11, -11), (15, -7), (13, -5), (16, -1),
                    (14, 4), (9, 9), (1, 11), (-7, 10), (-10, 6)], centre, angle, echelle)
    piece(toile, coque, ACIER, 5)
    # La crête suit le milieu du crâne, du front jusqu'au sommet.
    trait(toile, placer([(14, -7), (9, -14), (3, -20), (-4, -19)], centre, angle, echelle), ACIER[5])
    trait(toile, placer([(13, -6), (8, -13), (3, -18)], centre, angle, echelle), ACIER[1])
    # Bandeau d'or au-dessus de la fente de vue, puis l'arête de la visière.
    trait(toile, placer([(14, -6.5), (6, -7.5), (-3, -7.5), (-9, -6)], centre, angle, echelle), OR[3], 2)
    trait(toile, placer([(3, -4.5), (14, -4)], centre, angle, echelle), CONTOUR, 2)
    trait(toile, placer([(15, -2), (14, 3), (10, 8)], centre, angle, echelle), ACIER[4])
    for x in (6, 8.5, 11):
        trait(toile, placer([(x, -1), (x - 0.5, 5)], centre, angle, echelle), CONTOUR)
    # Bord arrière de la visière et rivet du pivot.
    trait(toile, placer([(3, -3), (1, 1), (2, 8)], centre, angle, echelle), ACIER[1])
    px, py = placer([(-1, -1)], centre, angle, echelle)[0]
    pixel(toile, px, py, OR[4])
    pixel(toile, px + 1, py + 1, OR[2])
    # La brèche : le métal arraché laisse voir le chaos qui remplit le heaume.
    dans_coque = masque_polygone(coque, taille)
    trou = [(-12, -5), (-8, -7), (-7, -11), (-4, -11), (-3, -15), (-1, -18), (-2, -24), (-12, -24)]
    breche = dans_coque & masque_polygone(placer(trou, centre, angle, echelle), taille)
    toile[breche] = CHAOS[1] + (255,)
    toile[interieur(breche)] = CHAOS[2] + (255,)
    # La lèvre du métal déchiré, juste sous le trou, accroche la lune.
    levre = dans_coque & ~breche & (decaler(breche, 0, 1) | decaler(breche, 1, 1))
    toile[levre] = ACIER[4] + (255,)
    for eclat in ([(-8, -9), (-15, -22), (-4, -11)], [(-5, -13), (-6, -29), (-1, -16)], [(-10, -6), (-19, -10), (-8, -4)]):
        piece(toile, placer(eclat, centre, angle, echelle), CRISTAL, 2)
    for x, y in ((-4, -10), (-7, -8), (-10, -7), (-5, -22), (-14, -17)):
        px, py = placer([(x, y)], centre, angle, echelle)[0]
        pixel(toile, px, py, CHAOS[4])
    # Une fissure descend de la brèche jusqu'à la fente de vue.
    trait(toile, placer([(-3, -12), (0, -10), (2, -7), (4, -5)], centre, angle, echelle), CHAOS[1])
    if oeil:
        px, py = placer([(2, -8)], centre, angle, echelle)[0]
        pixel(toile, px, py, CHAOS[3])
        px, py = placer([(8.5, -4.5)], centre, angle, echelle)[0]
        for dx, dy, couleur in ((-2, 0, CHAOS[3]), (-1, 0, CHAOS[5]), (0, 0, CHAOS[5]), (1, 0, CHAOS[4]), (2, 0, CHAOS[3]),
                                (3, 0, CHAOS[2]), (0, -1, CHAOS[2]), (-1, 1, CHAOS[2]), (0, 1, CHAOS[3])):
            pixel(toile, px + dx, py + dy, couleur)


def dessiner_fumee(toile, centre, angle, phase, envol=0):
    # Panache de fumée du chaos qui s'échappe de la brèche du heaume et file vers l'arrière.
    depart = placer([(-9, -21)], centre, angle)[0]
    taille = (toile.shape[1], toile.shape[0])
    for k in range(12):
        x = depart[0] - k * (3.2 - envol * 0.08) + math.sin(phase + k * 0.7) * 1.5
        y = depart[1] - k * (1.1 + envol * 0.2) + math.sin(phase * 1.3 + k * 0.9) * 2
        rayon = max(1, 5 - k * 0.38)
        # Chaque bouffée a un cœur sombre et un dessus violet, éclairé par la lune.
        toile[masque_ovale((x, y), rayon, rayon * 0.8, taille)] = CHAOS[0] + (255,)
        toile[masque_ovale((x - 0.6, y - 0.8), rayon * 0.6, rayon * 0.45, taille)] = CHAOS[1] + (255,)
        if k % 4 == 2:
            pixel(toile, x - 1, y - rayon * 0.7, CHAOS[3])


def dessiner_corruption(toile, bassin, angle, pouls):
    # Plaie du chaos au cœur du plastron : une fissure qui luit et des veines qui rampent sur l'armure.
    veines = [[(2, -34), (-4, -28), (-9, -22), (-12, -15)], [(5, -36), (10, -42), (13, -48)],
              [(6, -31), (11, -24), (15, -17)], [(0, -36), (-6, -42), (-11, -47)], [(-4, -28), (-12, -30)]]
    for veine in veines:
        trait(toile, placer(veine, bassin, angle), CHAOS[1])
        x, y = placer([veine[1]], bassin, angle)[0]
        pixel(toile, x, y, CHAOS[3] if pouls > 0.5 else CHAOS[2])
    piece(toile, placer([(-1, -38), (5, -41), (8, -34), (4, -29), (-2, -31)], bassin, angle), CRISTAL, 2)
    x, y = placer([(3, -35)], bassin, angle)[0]
    pixel(toile, x, y, CHAOS[5] if pouls > 0.3 else CHAOS[4])
    pixel(toile, x + 1, y, CHAOS[4])
    pixel(toile, x, y + 1, CHAOS[3])


def dessiner_epee(toile, pommeau, angle, enfoncee=None):
    # Espadon à deux mains : pommeau, poignée de cuir, longue garde, talon à crochets, lame corrompue.
    calque = np.zeros_like(toile)
    piece(calque, le_long(pommeau, angle, [(0, -3), (1, -5), (6, -5), (7, -3), (7, 3), (6, 5), (1, 5), (0, 3)]), OR, 2)
    piece(calque, le_long(pommeau, angle, [(7, -2.5), (28, -2.5), (28, 2.5), (7, 2.5)]), CUIR, 2)
    for u in range(10, 28, 3):
        trait(calque, le_long(pommeau, angle, [(u, -2), (u + 1, 2)]), CUIR[0])
    piece(calque, le_long(pommeau, angle, [(27, -16), (28, -21), (32, -22), (32, -16), (32, 16), (32, 22), (28, 21), (27, 16)]), ACIER, 2)
    trait(calque, le_long(pommeau, angle, [(29, -19), (29, 19)]), OR[3])
    piece(calque, le_long(pommeau, angle, [(32, -3.5), (44, -3.5), (44, 3.5), (32, 3.5)]), LAME, 2)
    for cote in (-1, 1):
        piece(calque, le_long(pommeau, angle, [(40, 3 * cote), (42, 9 * cote), (46, 3 * cote)]), LAME, 1)
    # La lame : moitié claire, moitié sombre. La corruption gagne toute la moitié haute.
    piece(calque, le_long(pommeau, angle, [(44, 0), (44, -7), (116, -6), (EPEE_LONGUEUR, 0)]), LAME, 2)
    piece(calque, le_long(pommeau, angle, [(44, 0), (44, 7), (116, 6), (EPEE_LONGUEUR, 0)]), [nuancer(c, -30) for c in LAME], 2)
    trait(calque, le_long(pommeau, angle, [(47, 0), (82, 0)]), LAME[0])
    corrompue = [(80, -7), (88, -5), (95, -8), (104, -4), (111, -7), (119, -4), (EPEE_LONGUEUR, 0),
                 (120, 5), (110, 3), (103, 7), (94, 4), (86, 7), (78, 3), (74, 0)]
    piece(calque, le_long(pommeau, angle, corrompue), LAME_CHAOS, 2)
    for u, v in ((84, -1), (93, 2), (101, -2), (110, 1), (118, -1), (126, 0)):
        trait(calque, le_long(pommeau, angle, [(u - 4, v - 2), (u, v), (u + 4, -v)]), CHAOS[3])
        x, y = le_long(pommeau, angle, [(u, v)])[0]
        pixel(calque, x, y, CHAOS[5])
    x, y = le_long(pommeau, angle, [(30, 0)])[0]
    for dx, dy, couleur in ((0, 0, CHAOS[5]), (1, 0, CHAOS[3]), (-1, 0, CHAOS[3]), (0, 1, CHAOS[2]), (0, -1, CHAOS[4])):
        pixel(calque, x + dx, y + dy, couleur)
    if enfoncee is not None:
        calque[round(enfoncee):] = 0
    superposer(toile, calque)
    return le_long(pommeau, angle, [(EPEE_LONGUEUR, 0)])[0]


def dessiner_faille(toile, x, y):
    # Dalles fendues et lueur du chaos là où l'épée s'est plantée.
    for longueur, direction in ((16, 0.1), (12, 2.9), (9, 1.9), (10, -0.6), (8, 3.6)):
        fin = (x + math.cos(direction) * longueur, y + math.sin(direction) * longueur * 0.45)
        trait(toile, [(x, y), fin], CONTOUR)
        pixel(toile, (x + fin[0]) / 2, (y + fin[1]) / 2, CHAOS[3])
    for dx in (-2, -1, 0, 1, 2):
        pixel(toile, x + dx, y + 1, CHAOS[2] if abs(dx) == 2 else CHAOS[4])


# ---------- Pièces du démon, pour sa deuxième phase ----------

# Une aile dépliée, puis repliée contre son dos, en pixels du dessin depuis sa racine entre les omoplates.
# Il regarde vers la droite : l'aile s'étend vers la gauche. Quatre doigts osseux partent du poignet et tendent la peau.
AILE_DEPLOYEE = {"coude": (-24, -42), "poignet": (-40, -92), "doigts": [(-86, -88), (-114, -52), (-120, -8), (-92, 32)], "attache": (-12, 44)}
AILE_REPLIEE = {"coude": (-10, -26), "poignet": (-18, -52), "doigts": [(-26, -24), (-30, -4), (-24, 14), (-16, 30)], "attache": (-8, 42)}
# Les déchirures de chaque aile : entre quels doigts, à quelle distance du poignet, et leur rayon.
DECHIRURES = [(1, 0.72, 5), (2, 0.8, 4), (0, 0.55, 3)]


def dessiner_aile(toile, racine, rotation, aile, ombre, pouls):
    # Une aile de démon : peau sombre veinée de chaos, tendue entre des os noirs, son bord arraché en lambeaux.
    # aile donne sa taille (0 à 1), son ouverture (0 repliée, 1 dépliée) ; rotation la lève ou l'abaisse.
    # ombre assombrit l'aile lointaine.
    taille, ouverture = aile["taille"], aile["ouverture"]
    if taille < 0.1:
        return
    osseux = [nuancer(c, -ombre) for c in OS]
    peau = [nuancer(c, -ombre) for c in MEMBRANE]

    def point(replie, deploye):
        # Place un point de l'aile entre ses deux formes, à sa taille, tourné avec elle.
        x = (replie[0] + (deploye[0] - replie[0]) * ouverture) * taille
        y = (replie[1] + (deploye[1] - replie[1]) * ouverture) * taille
        return ajouter(racine, tourner(x, y, rotation))

    coude = point(AILE_REPLIEE["coude"], AILE_DEPLOYEE["coude"])
    poignet = point(AILE_REPLIEE["poignet"], AILE_DEPLOYEE["poignet"])
    doigts = [point(a, b) for a, b in zip(AILE_REPLIEE["doigts"], AILE_DEPLOYEE["doigts"])]
    attache = point(AILE_REPLIEE["attache"], AILE_DEPLOYEE["attache"])
    # Entre deux doigts, la peau se creuse vers le poignet et se déchire en dents irrégulières.
    bouts = doigts + [attache]
    creux = []
    contour = [racine, coude, poignet]
    for i, doigt in enumerate(doigts):
        suivant = bouts[i + 1]
        milieu = ((doigt[0] + suivant[0]) / 2, (doigt[1] + suivant[1]) / 2)
        fond = (milieu[0] + (poignet[0] - milieu[0]) * 0.32, milieu[1] + (poignet[1] - milieu[1]) * 0.32)
        creux.append(fond)
        dent = (2.5 + i) * taille
        contour += [doigt, ((doigt[0] + fond[0]) / 2 + dent, (doigt[1] + fond[1]) / 2 - dent * 0.6), fond,
                    ((fond[0] + suivant[0]) / 2 - dent * 0.5, (fond[1] + suivant[1]) / 2 + dent * 0.8)]
    contour.append(attache)
    calque = np.zeros_like(toile)
    taille_toile = (toile.shape[1], toile.shape[0])
    piece(calque, contour, peau, 2)
    # Des trous déchirent la peau : on y voit au travers.
    peau = calque[:, :, 3] > 0
    for entre, distance, rayon in DECHIRURES:
        fond = creux[entre]
        centre = (poignet[0] + (fond[0] - poignet[0]) * distance, poignet[1] + (fond[1] - poignet[1]) * distance)
        trou = masque_ovale(centre, rayon * taille * ouverture, rayon * taille * ouverture * 0.6, taille_toile) & peau
        calque[trou] = 0
        calque[peau & ~trou & (decaler(trou, 1, 0) | decaler(trou, -1, 0) | decaler(trou, 0, 1) | decaler(trou, 0, -1))] = CONTOUR + (255,)
    # Les veines du chaos partent du poignet vers chaque creux de la peau.
    for fond in creux:
        veine = [(poignet[0] + (fond[0] - poignet[0]) * t, poignet[1] + (fond[1] - poignet[1]) * t + math.sin(t * 9) * taille * 2)
                 for t in (0.18, 0.4, 0.62, 0.8)]
        veine_peinte = masque_trait(veine, taille_toile) & (calque[:, :, 3] > 0)
        calque[veine_peinte] = CHAOS[1] + (255,)
        pixel(calque, *veine[2], CHAOS[3] if pouls > 0.5 else CHAOS[2])
    # Les os : bras, avant-bras, puis les doigts qui s'affinent jusqu'à une griffe.
    piece(calque, segment(racine, coude, 8 * taille, 6 * taille), osseux, 2)
    piece(calque, segment(coude, poignet, 6 * taille, 4.5 * taille), osseux, 2)
    for doigt in doigts:
        piece(calque, segment(poignet, doigt, 4 * taille, 2 * taille), osseux, 1)
        pixel(calque, *vers(doigt, poignet, 1), osseux[4])
    griffe = [ajouter(poignet, tourner(x * taille, y * taille, rotation)) for x, y in ((-3, 2), (4, -11), (3, 1))]
    piece(calque, griffe, osseux, 1)
    pixel(calque, *poignet, CHAOS[3])
    superposer(toile, calque)


def dessiner_ailes(toile, bassin, angle, aile, pouls):
    # Ses deux ailes, derrière tout le reste. L'aile lointaine, plus sombre, se lève un peu plus haut que la proche.
    lointaine = placer([(-7, -50)], bassin, angle)[0]
    proche = placer([(-12, -46)], bassin, angle)[0]
    dessiner_aile(toile, lointaine, angle + aile["battement"] + 0.3, aile, 10, pouls)
    dessiner_aile(toile, proche, angle + aile["battement"], aile, 0, pouls)


# Une corne, depuis sa racine au-dessus de la fente de vue, en pixels du heaume avant son agrandissement :
# elle monte droit en croissant, puis sa pointe se recourbe vers l'arrière.
CORNE_EPINE = [(0, 0), (3, -8), (4, -17), (1, -26), (-5, -33), (-13, -37), (-21, -36)]
CORNE_LARGEURS = [8, 7, 6, 4.6, 3.2, 1.8, 0.6]


def dessiner_corne(toile, centre, angle, croissance, teintes, racine, penche=0.0):
    # Une corne noire annelée qui perce le heaume. croissance va de 0 (absente) à 1 (toute sa longueur).
    if croissance < 0.05:
        return
    gauche, droite, axe = [], [], []
    for (x, y), largeur in zip(CORNE_EPINE, CORNE_LARGEURS):
        x, y = tourner(x * croissance, y * croissance, penche)
        axe.append((racine[0] + x, racine[1] + y))
    for i, (x, y) in enumerate(axe):
        avant = axe[max(0, i - 1)]
        apres = axe[min(len(axe) - 1, i + 1)]
        dx, dy = apres[0] - avant[0], apres[1] - avant[1]
        longueur = math.hypot(dx, dy) or 1
        demi = CORNE_LARGEURS[i] * (0.4 + 0.6 * croissance) / 2
        gauche.append((x - dy / longueur * demi, y + dx / longueur * demi))
        droite.append((x + dy / longueur * demi, y - dx / longueur * demi))
    piece(toile, placer(gauche + list(reversed(droite)), centre, angle, 1.3), teintes, 3)
    # Les anneaux de la corne : un sillon sombre bordé d'un liseré clair.
    for i in (1, 2, 3, 4):
        if i < len(axe) - 1:
            trait(toile, placer([gauche[i], droite[i]], centre, angle, 1.3), teintes[0])
            trait(toile, placer([vers(gauche[i], axe[i + 1], 1.2), vers(droite[i], axe[i + 1], 1.2)], centre, angle, 1.3), teintes[3])
    pixel(toile, *placer([axe[-2]], centre, angle, 1.3)[0], teintes[5])


def dessiner_cornes(toile, centre, angle, croissance, devant):
    # La corne lointaine passe derrière le heaume, la proche devant, avec le métal fendu autour de sa racine.
    if not devant:
        dessiner_corne(toile, centre, angle, croissance, [nuancer(c, -14) for c in CORNE], (7, -13), 0.22)
        return
    dessiner_corne(toile, centre, angle, croissance, CORNE, (4, -11))
    if croissance >= 0.05:
        for fissure in ([(6, -9), (9, -7), (11, -5)], [(2, -10), (-1, -8), (-3, -9)]):
            trait(toile, placer(fissure, centre, angle, 1.3), CHAOS[2])


def dessiner_lame_chaos(toile, main, angle, croissance=1.0, enfoncee=None):
    # La seconde épée : une lame de cristal du chaos qui naît dans son poing gauche, hérissée d'éclats penchés vers la pointe
    # et fendue d'une lumière violette. croissance va de 0 à 1 pendant qu'elle se forme. Renvoie sa pointe.
    longueur = 92 * croissance
    if longueur < 4:
        return None
    demi = 5
    calque = np.zeros_like(toile)
    # La poignée de cristal sort sous le poing, et deux éclats font la garde.
    piece(calque, le_long(main, angle, [(-12, 0), (-8, -3), (2, -3), (2, 3), (-8, 3)]), LAME_CHAOS, 2)
    for cote in (-1, 1):
        piece(calque, le_long(main, angle, [(3, 2 * cote), (1, 11 * cote * croissance + cote), (9, 3 * cote)]), CRISTAL, 2)
    pointe = (8 + longueur + demi * 0.7, 0)
    haut, bas = [(8, -demi)], [(8, demi)]
    for i, (fraction, eclat_haut, eclat_bas) in enumerate(((0.14, 2, 3), (0.3, 4, 1.5), (0.46, 2.5, 4), (0.62, 4, 2), (0.78, 1.5, 3))):
        a = 8 + longueur * fraction
        largeur = demi * (1 - 0.6 * fraction)
        haut += [(a - 3, -largeur), (a + 2, -largeur - eclat_haut * croissance), (a + 3, -largeur * 0.95)]
        bas += [(a - 2, largeur), (a + 3, largeur + eclat_bas * croissance), (a + 4, largeur * 0.95)]
    piece(calque, le_long(main, angle, haut + [pointe] + list(reversed(bas))), LAME_CHAOS, 3)
    # La moitié tournée vers la lune est du cristal violet.
    piece(calque, le_long(main, angle, [(8, 0)] + [(u, v * 0.7) for u, v in haut] + [pointe]), CRISTAL, 2)
    # La fente de lumière zigzague du talon à la pointe.
    zigzag = [(10, 0)]
    for k in range(1, 6):
        zigzag.append((10 + (pointe[0] - 12) * k / 6, 1 if k % 2 else -1))
    zigzag.append((pointe[0] - 2, 0))
    coeur = le_long(main, angle, zigzag)
    trait(calque, coeur, CHAOS[3])
    for x, y in coeur[1:6:2]:
        pixel(calque, x, y, CHAOS[5])
    if enfoncee is not None:
        calque[round(enfoncee):] = 0
    superposer(toile, calque)
    return le_long(main, angle, [pointe])[0]


# ---------- Poses et gestes ----------

def chevalier(pose, largeur=CASE):
    # Dessine le chevalier entier dans une case, de la pièce la plus lointaine à la plus proche.
    toile = np.zeros((CASE, largeur, 4), dtype=np.uint8)
    bassin = pose["bassin"]
    angle = math.radians(pose["penche"])
    angle_tete = angle + math.radians(pose.get("tete", 0))
    cou = placer([(1, -60)], bassin, angle)[0]
    tete = ajouter(cou, tourner(3, -10, angle_tete))
    epaule_proche = placer([(-8, -46)], bassin, angle)[0]
    epaule_loin = placer([(12, -50)], bassin, angle)[0]
    hanche_proche = (bassin[0] - 5, bassin[1] + 3)
    hanche_loin = (bassin[0] + 7, bassin[1] + 1)
    epee = pose.get("epee")
    pommeau = None
    if epee:
        direction = math.radians(epee["angle"])
        pommeau = (epee["garde"][0] - math.cos(direction) * EPEE_PRISE, epee["garde"][1] - math.sin(direction) * EPEE_PRISE)
    # Démonisé, il tient la lame du chaos dans sa main lointaine, la gauche, et l'espadon de la seule main droite.
    demon = pose.get("demon")
    lame2 = pose.get("lame2")
    mains = dict(pose.get("mains", {}))
    if lame2 and "loin" not in mains:
        mains["loin"] = lame2["main"]
    if epee and "loin" not in mains:
        mains["loin"] = epee["garde"]
    if epee and "proche" not in mains:
        mains["proche"] = vers(epee["garde"], pommeau, 12)
    if pose.get("faille"):
        dessiner_faille(toile, *pose["faille"])

    if demon:
        dessiner_ailes(toile, bassin, angle, demon, pose.get("pouls", 0.5))
    dessiner_cape(toile, bassin, angle, pose.get("vent", 0), pose.get("phase", 0), pose.get("envol", 0))
    dessiner_fumee(toile, tete, angle_tete, pose.get("phase", 0), pose.get("envol", 0))
    dessiner_spaliere(toile, epaule_loin, angle, ACIER_LOIN, 0.95)
    if lame2 and lame2.get("angle") is not None:
        dessiner_lame_chaos(toile, lame2["main"], math.radians(lame2["angle"]), lame2.get("croissance", 1), lame2.get("enfoncee"))
    dessiner_bras(toile, epaule_loin, mains["loin"], ACIER_LOIN, pose.get("coude_loin", (-0.4, 1)))
    dessiner_jambe(toile, hanche_loin, pose["pied_loin"], ACIER_LOIN)
    dessiner_buste(toile, bassin, angle)
    dessiner_corruption(toile, bassin, angle, pose.get("pouls", 0.5))
    dessiner_jambe(toile, hanche_proche, pose["pied_proche"], ACIER)
    dessiner_tabard(toile, bassin, angle, pose.get("balancement", 0))
    if demon:
        dessiner_cornes(toile, tete, angle_tete, demon["cornes"], False)
    dessiner_casque(toile, tete, angle_tete, pose.get("oeil", True))
    if demon:
        dessiner_cornes(toile, tete, angle_tete, demon["cornes"], True)
    pointe = None
    if epee:
        pointe = dessiner_epee(toile, pommeau, direction, epee.get("enfoncee"))
    dessiner_bras(toile, epaule_proche, mains["proche"], ACIER, pose.get("coude_proche", (-0.4, 1)))
    dessiner_spaliere(toile, epaule_proche, angle, ACIER, 1.05, cristaux=True)
    oeil = placer([(8.5, -4.5)], tete, angle_tete, 1.3)[0]
    return toile, pointe, oeil


def pose_attente(i):
    # Garde haute : il respire lentement, l'espadon dressé en diagonale devant lui.
    phase = i / 8 * 2 * math.pi
    souffle = math.sin(phase)
    bassin = (126, 163 + round(souffle))
    return {
        "bassin": bassin, "penche": 7 + souffle, "tete": 6,
        "pied_proche": (110, CHEVILLE), "pied_loin": (146, CHEVILLE),
        "epee": {"garde": (bassin[0] + 22, bassin[1] - 10 + round(souffle * 0.6)), "angle": -38 + souffle},
        "vent": 3 + souffle, "phase": phase, "pouls": 0.5 + 0.5 * math.sin(phase * 2), "balancement": souffle * 0.5,
    }


def pose_marche(i):
    # Marche lourde : il traîne son épée derrière lui, la pointe raclant les dalles.
    phase = i / 8 * 2 * math.pi
    pieds = {}
    for nom, decalage in (("proche", 0), ("loin", math.pi)):
        p = phase + decalage
        x = 130 + 14 * math.cos(p)
        leve = max(0, -math.sin(p)) * 7
        pieds[nom] = (x, CHEVILLE - leve)
    bassin = (128, 172 - 2.5 * (1 - abs(math.cos(phase))))
    main = (bassin[0] - 8, bassin[1] + 1)
    descente = (SOL - 2 - main[1]) / (EPEE_LONGUEUR - EPEE_PRISE)
    angle_epee = 180 - math.degrees(math.asin(descente))
    return {
        "bassin": bassin, "penche": 13 + math.sin(phase * 2), "tete": 6,
        "pied_proche": pieds["proche"], "pied_loin": pieds["loin"],
        "epee": {"garde": main, "angle": angle_epee},
        "mains": {"proche": main, "loin": (bassin[0] + 14 + 7 * math.cos(phase), bassin[1] + 1)},
        "coude_proche": (-0.2, 1),
        "vent": 8 + math.sin(phase) * 2, "phase": phase * 1.5, "pouls": 0.5 + 0.5 * math.sin(phase), "balancement": -3 + math.sin(phase) * 2,
    }


def pose_cri(i):
    # Il plante son épée, se tient la tête de douleur, puis hurle vers la voûte.
    faille = (166, SOL + 2)
    planter = {"garde": (166, 104), "angle": 90}
    plantee = {"garde": (166, 122), "angle": 90, "enfoncee": SOL + 2}
    pieds = {"pied_proche": (110, CHEVILLE), "pied_loin": (146, CHEVILLE)}
    if i == 0:
        return {"bassin": (126, 162), "penche": 8, "tete": 8, **pieds, "epee": planter, "vent": 3, "phase": 0.4, "pouls": 0.6}
    if i == 1:
        return {"bassin": (126, 168), "penche": 20, "tete": 14, **pieds, "epee": plantee, "faille": faille, "vent": 5, "phase": 0.9, "pouls": 1}
    if i == 2:
        bassin = (124, 169)
        return {"bassin": bassin, "penche": 26, "tete": 26, **pieds, "epee": plantee,
                "mains": {"proche": (bassin[0] + 26, bassin[1] - 62), "loin": (166, 100)},
                "coude_proche": (-1, 0.5), "faille": faille, "vent": 4, "phase": 1.3, "pouls": 0.8}
    if i == 3:
        bassin = (124, 165)
        return {"bassin": bassin, "penche": 6, "tete": -8, **pieds, "epee": plantee,
                "mains": {"proche": (bassin[0] - 2, bassin[1] - 72), "loin": (bassin[0] + 26, bassin[1] - 70)},
                "coude_proche": (-1, 0.4), "coude_loin": (1, 0.4), "faille": faille, "vent": 2, "phase": 1.8, "pouls": 1}
    tremble = (0, 1, -1, 1)[i - 4]
    bassin = (124 + tremble, 164)
    return {"bassin": bassin, "penche": -12, "tete": -26, "pied_proche": (104, CHEVILLE), "pied_loin": (150, CHEVILLE),
            "epee": plantee, "mains": {"proche": (bassin[0] - 40, bassin[1] - 56 + tremble), "loin": (bassin[0] + 40, bassin[1] - 66 - tremble)},
            "coude_proche": (-0.2, 1), "coude_loin": (0.2, 1), "faille": faille,
            "vent": -8, "envol": 14 + 3 * tremble, "phase": 2 + i * 1.7, "pouls": 1}


GESTES = [("attente", pose_attente), ("marche", pose_marche), ("cri", pose_cri)]


def pose_balaye(i):
    # Grand balayage : il recule le pied, se cambre en armant la lame derrière lui, puis se fend loin en avant,
    # les bras tendus, et la lame poursuit sa course vers le bas avant qu'il revienne en garde. La lame frappe à l'image 4.
    reglages = [
        # bassin, penche, tete, pied arrière, pied avant, garde, angle de la lame, coudes, vent, envol
        ((190, 163), 7, 6, (176, CHEVILLE), (210, CHEVILLE), (212, 153), -38, (-0.4, 1), 3, 0),
        ((186, 166), -4, 4, (162, CHEVILLE), (212, CHEVILLE), (204, 118), -112, (-0.6, 0.6), 1, 0),
        ((181, 169), -14, 12, (156, CHEVILLE), (214, CHEVILLE), (182, 112), -168, (-1, -0.2), -2, 0),
        ((190, 168), 2, 8, (158, CHEVILLE), (230, CHEVILLE - 9), (196, 108), -128, (-1, 0.2), 4, 4),
        ((204, 178), 26, 10, (156, CHEVILLE), (242, CHEVILLE), (266, 152), 6, (-0.3, 1), 12, 10),
        ((205, 179), 30, 12, (156, CHEVILLE), (242, CHEVILLE), (258, 166), 30, (-0.3, 1), 14, 8),
        ((203, 177), 24, 10, (158, CHEVILLE), (240, CHEVILLE), (246, 172), 26, (-0.3, 1), 10, 4),
        ((195, 167), 12, 7, (168, CHEVILLE), (224, CHEVILLE), (222, 156), -20, (-0.4, 1), 5, 0),
    ]
    bassin, penche, tete, arriere, avant, garde, angle, coude, vent, envol = reglages[i]
    return {
        "bassin": bassin, "penche": penche, "tete": tete, "pied_proche": arriere, "pied_loin": avant,
        "epee": {"garde": garde, "angle": angle}, "coude_proche": coude, "coude_loin": coude,
        "vent": vent, "envol": envol, "phase": i * 0.8, "pouls": 1 if i in (3, 4) else 0.6, "balancement": -penche * 0.15,
    }


def pose_revers(i):
    # Revers : la lame repart d'en bas. Il la ramène basse derrière lui, passe le pied arrière devant
    # et taille en remontant, jusqu'au-dessus de sa tête. La lame frappe à l'image 4.
    reglages = [
        # bassin, penche, tete, pied proche, pied loin, garde, angle de la lame, coudes, vent, envol
        ((200, 174), 20, 8, (164, CHEVILLE), (234, CHEVILLE), (236, 170), 28, (-0.3, 1), 6, 0),
        ((194, 175), 12, 10, (168, CHEVILLE), (232, CHEVILLE), (196, 172), 160, (-0.2, 1), 2, 0),
        ((190, 178), 18, 14, (166, CHEVILLE), (234, CHEVILLE), (190, 176), 168, (-0.2, 1), 0, 0),
        ((204, 174), 14, 10, (214, CHEVILLE - 9), (236, CHEVILLE), (206, 174), 152, (-0.3, 1), 4, 3),
        ((210, 170), 4, -6, (232, CHEVILLE), (196, CHEVILLE), (262, 132), -30, (-0.4, 0.8), 12, 12),
        ((208, 166), -6, -10, (232, CHEVILLE), (196, CHEVILLE), (250, 112), -66, (-0.6, 0.4), 12, 14),
        ((206, 166), -4, -8, (230, CHEVILLE), (198, CHEVILLE), (244, 112), -62, (-0.6, 0.4), 8, 8),
        ((196, 166), 6, 4, (186, CHEVILLE), (214, CHEVILLE), (214, 150), -36, (-0.4, 1), 4, 0),
    ]
    bassin, penche, tete, proche, loin, garde, angle, coude, vent, envol = reglages[i]
    return {
        "bassin": bassin, "penche": penche, "tete": tete, "pied_proche": proche, "pied_loin": loin,
        "epee": {"garde": garde, "angle": angle}, "coude_proche": coude, "coude_loin": coude,
        "vent": vent, "envol": envol, "phase": i * 0.8, "pouls": 1 if i in (3, 4) else 0.6, "balancement": -penche * 0.15,
    }


def pose_abat(i):
    # Coup vertical : il lève l'épée, se cambre en arrière sur la pointe du pied, puis l'abat de toutes ses forces
    # dans une fente basse et la plante dans les dalles. La lame touche le sol à l'image 4 et y reste jusqu'à l'image 6.
    # Il l'arrache à l'image 7.
    debout = {"pied_proche": (176, CHEVILLE), "pied_loin": (210, CHEVILLE)}
    fente = {"pied_proche": (160, CHEVILLE), "pied_loin": (232, CHEVILLE)}
    plantee = {"garde": (246, 170), "angle": 52, "enfoncee": SOL + 2}
    reglages = [
        ((190, 163), 7, 6, debout, {"garde": (212, 153), "angle": -38}, (-0.4, 1), 3, None, 0),
        ((189, 162), -2, -4, {"pied_proche": (170, CHEVILLE), "pied_loin": (212, CHEVILLE)}, {"garde": (204, 112), "angle": -112}, (-0.8, 0.4), 1, None, 0),
        ((186, 161), -12, -8, {"pied_proche": (166, CHEVILLE), "pied_loin": (214, CHEVILLE - 4)}, {"garde": (194, 98), "angle": -162}, (-1, -0.4), -2, None, 2),
        ((184, 160), -18, -12, {"pied_proche": (164, CHEVILLE), "pied_loin": (220, CHEVILLE - 10)}, {"garde": (186, 102), "angle": -176}, (-1, -0.4), -4, None, 4),
        ((202, 177), 34, 12, fente, plantee, (0.2, 1), 14, (296, SOL + 2), 12),
        ((202, 178), 35, 14, fente, plantee, (0.2, 1), 10, (296, SOL + 2), 8),
        ((201, 176), 32, 12, fente, plantee, (0.2, 1), 8, (296, SOL + 2), 4),
        ((196, 168), 18, 8, fente, {"garde": (236, 160), "angle": 40, "enfoncee": SOL + 2}, (0, 1), 5, (296, SOL + 2), 0),
    ]
    bassin, penche, tete, pieds, epee, coude, vent, faille, envol = reglages[i]
    return {
        "bassin": bassin, "penche": penche, "tete": tete, **pieds, "epee": epee,
        "coude_proche": coude, "coude_loin": coude, "faille": faille,
        "vent": vent, "envol": envol, "phase": i * 0.9, "pouls": 1 if i >= 3 else 0.6, "balancement": -penche * 0.15,
    }


COUPS = [("balaye", pose_balaye), ("abat", pose_abat), ("revers", pose_revers)]


def dessiner_planche():
    # Assemble tous les gestes, une ligne de huit images par geste.
    planche = np.zeros((CASE * len(GESTES), CASE * 8, 4), dtype=np.uint8)
    for ligne, (nom, poser) in enumerate(GESTES):
        print("geste", nom, "-> première image", ligne * 8)
        for i in range(8):
            toile, pointe, oeil = chevalier(poser(i))
            planche[ligne * CASE:(ligne + 1) * CASE, i * CASE:(i + 1) * CASE] = toile
            # Positions dont le jeu a besoin, mesurées depuis le point entre les pieds.
            if i in (0, 4):
                print("  image", i, ": œil", round(oeil[0] - CASE / 2), round(oeil[1] - SOL), end="")
                print(", pointe de l'épée", round(pointe[0] - CASE / 2), round(pointe[1] - SOL))
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr.png", optimize=True)


def dessiner_planche_coups():
    # Assemble les coups d'épée dans des cases plus larges, le corps toujours au milieu de la case.
    planche = np.zeros((CASE * len(COUPS), CASE_COUP * 8, 4), dtype=np.uint8)
    for ligne, (nom, poser) in enumerate(COUPS):
        print("coup", nom, "-> première image", ligne * 8)
        for i in range(8):
            toile, pointe, oeil = chevalier(poser(i), CASE_COUP)
            planche[ligne * CASE:(ligne + 1) * CASE, i * CASE_COUP:(i + 1) * CASE_COUP] = toile
            if i == 4:
                print("  image 4 : pointe de l'épée", round(pointe[0] - CASE_COUP / 2), round(pointe[1] - SOL))
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-coups.png", optimize=True)


# ---------- Gros plan du casque ----------

GROS_PLAN = (320, 180)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
# Le heaume est vu de trois quarts face, tourné vers la gauche. Il est dessiné en facettes, comme une armure forgée :
# chaque face plate a sa propre lumière, plus vive quand elle est tournée vers la lune (en haut à gauche).
CRANE = [(104, 62), (108, 42), (122, 22), (146, 6), (174, -2), (204, 4), (232, 16), (256, 34), (270, 60), (276, 92),
         (272, 122), (260, 146), (200, 150)]
CRETE = [(116, 58), (126, 34), (146, 12), (174, -1)]  # La crête court du front au sommet du crâne.
# Côtes cannelées sur le flanc du crâne, du front vers la nuque.
COTES = [[(136, 44), (164, 24), (204, 16), (240, 28), (262, 52)], [(146, 50), (184, 34), (224, 34), (254, 52), (270, 78)],
         [(164, 54), (206, 48), (242, 58), (266, 86)]]
BANDEAU_HAUT = [(102, 52), (118, 57), (180, 52), (240, 46), (272, 54)]
BANDEAU_BAS = [(102, 63), (118, 68), (180, 63), (240, 58), (274, 66)]
FENTE_BAS = [(102, 70), (118, 75), (180, 70), (240, 66), (268, 72)]
# La visière : sa face gauche, étroite et claire, puis son grand flanc, de part et d'autre d'une arête en proue.
PROUE = [(118, 75), (104, 100), (112, 130), (136, 168)]
VISIERE_GAUCHE = [(102, 70), (118, 75), (104, 100), (112, 130), (136, 168), (116, 152), (100, 128), (92, 100)]
VISIERE_FLANC = [(118, 75), (180, 70), (240, 66), (252, 84), (252, 108), (238, 128), (208, 148), (172, 162), (136, 168),
                 (112, 130), (104, 100)]
PIVOT = (258, 100)
GORGERIN = [[(116, 160), (248, 146), (266, 172), (120, 184)], [(236, 124), (278, 114), (294, 150), (258, 158)]]
OEIL = (150, 69)  # L'œil, au fond de la fente de vue.
BRUME = [(4, 3, 8), (10, 6, 17), (18, 10, 30), (28, 14, 46), (40, 20, 64)]
# La brèche du crâne : son bord déchiré descend en dents de scie, le reste sort du heaume.
BRECHE = [(206, -4), (206, 12), (214, 18), (210, 28), (224, 32), (220, 42), (236, 42), (234, 52), (250, 48), (256, 58),
          (280, 50), (280, -4)]
# Éclats de cristal plantés dans la brèche : un point de la base, une épaule, la pointe, l'autre point de la base.
ECLATS = [[(214, 24), (214, 4), (222, -10), (228, 20)], [(224, 36), (230, 8), (256, -10), (244, 32)],
          [(238, 46), (258, 20), (298, 4), (256, 52)], [(250, 56), (276, 46), (310, 50), (262, 64)],
          [(228, 22), (232, 8), (240, -4), (244, 24)]]
# La fissure part de la brèche, casse le bandeau et rejoint la fente de vue, près de l'œil.
FISSURE = [(222, 42), (208, 46), (196, 44), (184, 52), (172, 52), (164, 60), (160, 66)]
# Force de l'œil à chaque étape du gros plan : il s'éveille (1 à 3), éclate (4) puis palpite (5 à 7).
FORCE_OEIL = (0, 0.15, 0.35, 0.65, 1.3, 0.9, 1, 0.85)


def tramer(valeur, teintes, etendue=0.45):
    # Convertit une lumière entre 0 et 1 en teintes. La trame ne mélange deux teintes qu'à leur frontière.
    hauteur, largeur = valeur.shape
    trame = np.tile(BAYER, (hauteur // 4 + 1, largeur // 4 + 1))[:hauteur, :largeur]
    rang = np.clip(valeur, 0, 1) * (len(teintes) - 1)
    rangs = np.floor(rang) + ((rang % 1) > 0.5 + (trame - 0.5) * etendue)
    couleurs = np.array(teintes, dtype=np.uint8)
    return couleurs[np.clip(rangs.astype(int), 0, len(teintes) - 1)]


def fond_gros_plan(etape):
    # Nuit presque noire et brume du chaos qui monte du bas, puis se dissipe quand l'œil s'allume.
    # Les cristaux de la brèche éclairent la brume autour d'eux.
    largeur, hauteur = GROS_PLAN
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    valeur = np.clip(0.3 - np.hypot((x - 175) / largeur, (y - 90) / hauteur) * 0.5, 0, 1)
    hasard = np.random.default_rng(3)
    dissipation = 1 - 0.09 * etape
    for _ in range(40):
        bx = hasard.uniform(-30, largeur + 30) + etape * hasard.uniform(-4, 6)
        by = hasard.uniform(hauteur * 0.5, hauteur + 20) - etape * 2
        rayon = hasard.uniform(14, 34)
        valeur += 0.45 * dissipation * np.exp(-(((x - bx) / rayon) ** 2 + ((y - by) / (rayon * 0.55)) ** 2))
    valeur += (0.25 + 0.3 * FORCE_OEIL[etape]) * np.exp(-((x - 236) ** 2 + (y - 20) ** 2) / 70 ** 2)
    fond = tramer(valeur, BRUME)
    return np.dstack([fond, np.full((hauteur, largeur), 255, dtype=np.uint8)])


def peindre_masque(image, masque, valeur, teintes=ACIER):
    # Peint les pixels du masque avec une lumière tramée.
    largeur, hauteur = GROS_PLAN
    couleurs = tramer(np.broadcast_to(valeur, (hauteur, largeur)).astype(float), teintes)
    image[masque] = np.dstack([couleurs, np.full((hauteur, largeur), 255, dtype=np.uint8)])[masque]


def facette(image, points, valeur):
    # Peint une face plate du heaume avec sa lumière, puis cerne son bord de noir.
    masque = masque_polygone(points, GROS_PLAN)
    peindre_masque(image, masque, valeur)
    image[masque & ~interieur(masque)] = CONTOUR + (255,)
    return masque


def dessiner_crane(image, etape):
    # Le crâne : sa face avant, son flanc cannelé, sa crête, le bandeau gravé et la fente de vue.
    largeur, hauteur = GROS_PLAN
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    # Le flanc s'assombrit en tournant vers la nuque. La face avant, à gauche de la crête, prend la lune de plein fouet.
    crane = facette(image, CRANE, np.clip(0.62 - (x - 120) / 160 * 0.42 - y / 300, 0.08, 1))
    avant = crane & masque_polygone(CRETE + [(174, -10), (60, -10), (60, 72), (116, 72)], GROS_PLAN)
    peindre_masque(image, avant & interieur(crane), 0.82 - y / 200)
    image[interieur(crane) & ~decaler(interieur(crane), 1, 1) & (x < 210)] = ACIER[5] + (255,)
    # Les côtes : une arête claire, puis son ombre juste en dessous.
    dessus = crane & masque_polygone([(90, -10)] + BANDEAU_HAUT + [(300, -10)], GROS_PLAN)
    for cote in COTES:
        image[dessus & masque_polygone([(px, py + 2) for px, py in cote] + [(px, py + 5) for px, py in reversed(cote)], GROS_PLAN)] = ACIER[0] + (255,)
        trait(image, cote, ACIER[3], 2)
    # La crête : une lame de métal dressée, claire du côté de la lune, sombre de l'autre.
    trait(image, CRETE, ACIER[5], 3)
    trait(image, [(px + 3, py + 1) for px, py in CRETE], ACIER[1], 2)
    trait(image, [(px - 2, py) for px, py in CRETE], CONTOUR)
    dessiner_breche(image, crane, etape)
    # Le bandeau : une plaque qui avance en pointe au-dessus des yeux, gravée de volutes d'or.
    bandeau = facette(image, BANDEAU_HAUT + list(reversed(BANDEAU_BAS)), np.clip(0.5 - (x - 110) / 200 * 0.35, 0.1, 1))
    trait(image, [(px, py + 1) for px, py in BANDEAU_HAUT], ACIER[5])
    for depart in range(110, 268, 2):
        haut = np.interp(depart, [px for px, _ in BANDEAU_HAUT], [py for _, py in BANDEAU_HAUT])
        bas = np.interp(depart, [px for px, _ in BANDEAU_BAS], [py for _, py in BANDEAU_BAS])
        volute = (haut + bas) / 2 + 2.6 * math.sin(depart / 4.2)
        pixel(image, depart, volute, OR[2] if depart > 200 else OR[3])
        if depart % 24 == 0:
            for dx, dy in ((1, -2), (2, -3), (3, -2)):
                pixel(image, depart + dx, volute + dy, OR[4] if depart < 200 else OR[3])
    # La fente de vue : un creux noir dans l'ombre du bandeau.
    piece(image, BANDEAU_BAS + list(reversed(FENTE_BAS)), [CONTOUR] * 6, 1)
    return crane, bandeau


def dessiner_visiere(image):
    # La visière en proue : une face gauche étroite et claire, un grand flanc percé de fentes qui se resserrent en fuyant.
    largeur, hauteur = GROS_PLAN
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    facette(image, VISIERE_GAUCHE, 0.78 - (y - 70) / 300)
    facette(image, VISIERE_FLANC, np.clip(0.5 - (x - 110) / 150 * 0.32 - (y - 70) / 400, 0.08, 1))
    trait(image, PROUE, ACIER[5], 2)
    trait(image, [(px + 2, py) for px, py in PROUE], ACIER[1])
    trait(image, [(px, py + 1) for px, py in FENTE_BAS[1:]], ACIER[4])
    for rang in range(9):
        gauche = 128 + 16 * rang - 0.6 * rang * rang
        epaisseur = max(2, 5 - rang * 0.35)
        haut = 84 - 0.04 * (gauche - 128)
        bas = 126 - 0.16 * (gauche - 128)
        piece(image, [(gauche, haut), (gauche + epaisseur, haut), (gauche + epaisseur + 1, bas), (gauche + 1, bas)], [CONTOUR] * 6, 1)
        trait(image, [(gauche + 1, bas + 1), (gauche + epaisseur + 1, bas + 1)], ACIER[3])
    # Une lame de renfort barre le bas de la visière, au-dessus du menton.
    trait(image, [(116, 138), (170, 136), (226, 126)], ACIER[4], 2)
    trait(image, [(118, 141), (170, 139), (226, 129)], ACIER[0], 2)
    # Le rivet du pivot, en laiton, et le bord arrière de la visière qui tourne autour de lui.
    trait(image, [(250, 84), (246, 96), (246, 106), (238, 126)], ACIER[0], 2)
    peindre(image, masque_ovale(PIVOT, 5, 6, GROS_PLAN), OR, 3)
    pixel(image, PIVOT[0] - 2, PIVOT[1] - 2, OR[5])


def dessiner_gros_plan(etape):
    # Le heaume vu de tout près. etape va de 0 (œil éteint) à 7 (œil embrasé qui palpite).
    image = fond_gros_plan(etape)
    for lame in GORGERIN:
        piece(image, lame, ACIER_LOIN, 6)
    dessiner_crane(image, etape)
    dessiner_visiere(image)
    # Rayures de mille combats.
    for x, y, longueur in ((184, 112, 12), (150, 150, 10), (134, 30, 10)):
        trait(image, [(x, y), (x + longueur, y + longueur * 0.3)], ACIER[3])
    trait(image, FISSURE, CHAOS[0], 4)
    trait(image, FISSURE, CHAOS[1], 2)
    if FORCE_OEIL[etape] > 0.3:
        trait(image, FISSURE[2:], CHAOS[3] if FORCE_OEIL[etape] < 1 else CHAOS[4])
    allumer_oeil(image, etape)
    return image


def dessiner_breche(image, crane, etape):
    # Le crâne a éclaté : on voit le chaos qui le remplit et des cristaux en jaillissent.
    # Le trou brille d'autant plus que l'œil est allumé.
    force = FORCE_OEIL[etape]
    largeur, hauteur = GROS_PLAN
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    trou = crane & masque_polygone(BRECHE, GROS_PLAN)
    # Le chaos au fond du trou : plus clair au centre, où il est le plus épais.
    lueur = (0.4 + 0.45 * force) * np.exp(-((x - 230) ** 2 + (y - 26) ** 2) / 30 ** 2)
    peindre_masque(image, trou, 0.15 + lueur, [CHAOS[0], (30, 10, 48), CHAOS[1], (84, 28, 132), CHAOS[2], CHAOS[3]])
    # Par le trou, on voit l'arrière du crâne, creux : son bord forme une bande de métal sombre.
    bord = crane.copy()
    for _ in range(5):
        bord = interieur(bord)
    image[trou & ~bord] = ACIER[1] + (255,)
    image[trou & ~bord & decaler(bord, 0, -1)] = ACIER[2] + (255,)
    image[trou & ~interieur(crane)] = CONTOUR + (255,)
    # Le métal arraché : une tranche sombre le long du bord, puis la lèvre qui accroche la lune.
    metal = crane & ~trou
    tranche = trou & (decaler(metal, 0, -2) | decaler(metal, -2, 0) | decaler(metal, 0, -1) | decaler(metal, -1, 0))
    image[tranche] = ACIER[0] + (255,)
    levre = metal & (decaler(trou, 0, 1) | decaler(trou, 1, 0))
    image[levre] = ACIER[5] + (255,)
    image[metal & (decaler(levre, 0, 1) | decaler(levre, 1, 0)) & ~levre] = ACIER[3] + (255,)
    # Les éclats de cristal : une arête claire va du milieu de la base à la pointe.
    for eclat in ECLATS:
        piece(image, eclat, CRISTAL, 4)
        milieu = ((eclat[0][0] + eclat[3][0]) / 2, (eclat[0][1] + eclat[3][1]) / 2)
        trait(image, [milieu, vers(eclat[2], milieu, 3)], CRISTAL[5] if force > 0.9 else CRISTAL[4])


def allumer_oeil(image, etape):
    # L'œil s'éveille au fond de la fente : une braise, puis une pupille fendue et une lueur qui déborde.
    force = FORCE_OEIL[etape]
    if force == 0:
        return
    largeur, hauteur = GROS_PLAN
    y, x = np.mgrid[0:hauteur, 0:largeur]
    halo = np.clip(force * (1 - np.hypot((x - OEIL[0]) / 1.5, y - OEIL[1]) / (6 + 16 * force)), 0, 1)
    trame = np.tile(BAYER, (hauteur // 4 + 1, largeur // 4 + 1))[:hauteur, :largeur]
    # La lueur pose des reflets violets sur le métal, plus serrés près de l'œil.
    reflet = (halo > 0.12) & (halo > trame * 0.9) & (image[:, :, 0] > 30)
    image[reflet] = CHAOS[2] + (255,)
    image[reflet & (halo > 0.45)] = CHAOS[3] + (255,)
    taille = (largeur, hauteur)
    if force < 0.3:
        for dx in (-1, 0, 1):
            pixel(image, OEIL[0] + dx, OEIL[1], CHAOS[2] if dx else CHAOS[3])
        return
    largeur_oeil = 5 + 4 * min(1, force)
    image[masque_ovale(OEIL, largeur_oeil + 2, 3.5, taille)] = CHAOS[3] + (255,)
    image[masque_ovale(OEIL, largeur_oeil, 2.6, taille)] = CHAOS[4] + (255,)
    image[masque_ovale(OEIL, largeur_oeil * 0.55, 1.8, taille)] = CHAOS[5] + (255,)
    # Pupille fendue, comme celle d'une bête.
    trait(image, [(OEIL[0], OEIL[1] - 3), (OEIL[0], OEIL[1] + 3)], CHAOS[0] if force < 1.2 else CHAOS[1], 1)
    if force > 1:
        # L'éclair : des rais de lumière fusent le long de la fente de vue.
        milieu = [(px, (py + pb) / 2) for (px, py), (_, pb) in zip(BANDEAU_BAS, FENTE_BAS)]
        trait(image, milieu, CHAOS[3])
        trait(image, [(OEIL[0] - 20, OEIL[1] + 1), (OEIL[0] + 40, OEIL[1] - 2)], CHAOS[4])


def dessiner_gros_plans():
    # Assemble les huit étapes du gros plan, en deux lignes de quatre.
    largeur, hauteur = GROS_PLAN
    planche = np.zeros((hauteur * 2, largeur * 4, 4), dtype=np.uint8)
    for etape in range(8):
        ligne, colonne = divmod(etape, 4)
        planche[ligne * hauteur:(ligne + 1) * hauteur, colonne * largeur:(colonne + 1) * largeur] = dessiner_gros_plan(etape)
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-casque.png", optimize=True)


if __name__ == "__main__":
    dessiner_planche()
    dessiner_planche_coups()
    dessiner_gros_plans()

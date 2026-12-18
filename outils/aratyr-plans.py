# Dessine les plans en plein écran de l'apparition d'Aratyr du Chaos et de son déchaînement, à la fin de sa première phase.
# Lancer depuis la racine du projet : python outils/aratyr-plans.py
# Le script reprend les couleurs et les outils de peinture d'outils/aratyr.py.
# Il réécrit assets/images/aratyr-plans.png : un plan par ligne, 8 images de 320 × 180 par plan.
#   ligne 0  le pied : son soleret écrase une dalle et chasse la brume
#   ligne 1  la racle : la pointe de l'espadon traînée sur les dalles crache des étincelles (les 8 images bouclent)
#   ligne 2  la poigne : son gantelet se resserre sur la poignée
#   ligne 3  la contre-plongée : vu du sol, la main sur son espadon planté, il relève la tête, l'œil embrasé
#   ligne 4  les vitraux : la nef vide, la lune et la brume qui respire (les 8 images bouclent)
#   ligne 5  la silhouette : son geste de marche en contre-jour, sur fond transparent, que le jeu fait passer devant les vitraux
#   ligne 6  la lame : vu d'en dessous, son gantelet serre la poignée et les veines du chaos remontent la lame
#   ligne 7  l'œil embrasé : son heaume se fend, des cristaux le percent et le feu sort de ses fentes
#   ligne 8  l'épée géante : de loin, le chaos fait de son espadon une lame immense qui crève la voûte
#   ligne 9  l'épaule : par-dessus son épaule, sa lame tendue au-dessus de la nef. Le jeu pose le joueur au bout des dalles
# Le jeu étire chaque image sur tout l'écran.
import math

import numpy as np
from PIL import Image

from aratyr import (ACIER, BANDEAU_BAS, BAYER, BRUME, CAPE, CASE_COUP, CHAOS, CONTOUR, CRISTAL, CUIR, DOSSIER, GROS_PLAN, LAME,
                    LAME_CHAOS, OEIL, OR, TABARD, allumer_oeil, chevalier, decaler, dessiner_gros_plan, interieur, le_long,
                    masque_ovale, masque_polygone, nuancer, peindre, piece, pixel, pose_abat, segment, superposer, tramer, trait)

LARGEUR, HAUTEUR = GROS_PLAN
Y, X = np.mgrid[0:HAUTEUR, 0:LARGEUR].astype(float)
TRAME = np.tile(BAYER, (HAUTEUR // 4 + 1, LARGEUR // 4 + 1))[:HAUTEUR, :LARGEUR]
PIERRE = [(8, 7, 12), (16, 14, 22), (26, 23, 34), (38, 34, 48), (54, 49, 66), (74, 68, 88)]
LUNE = [(20, 16, 34), (40, 34, 64), (70, 60, 104), (110, 98, 150), (160, 150, 200), (214, 208, 240)]
NUIT = [(4, 3, 8), (8, 6, 13), (12, 9, 18), (17, 13, 25), (23, 18, 33), (30, 24, 42)]
ETINCELLES = [(255, 255, 255), (226, 184, 255), (180, 108, 255), (122, 58, 208)]


# ---------- Outils communs ----------

def toile():
    # Renvoie une image vide de la taille d'un plan.
    return np.zeros((HAUTEUR, LARGEUR, 4), dtype=np.uint8)


def remplir(image, masque, valeur, teintes):
    # Peint les pixels du masque d'une lumière tramée : valeur va de 0 (ombre) à 1 (pleine lumière).
    couleurs = tramer(np.broadcast_to(valeur, (HAUTEUR, LARGEUR)).astype(float), teintes)
    image[masque, :3] = couleurs[masque]
    image[masque, 3] = 255


def voiler(image, densite, teintes):
    # Pose un voile par-dessus l'image : là où il est épais, il couvre plus de pixels et passe à la teinte suivante.
    # Le seuil de 0.05 évite qu'un voile presque nul pose quand même un pixel sur seize.
    # La trame est taillée à la taille de l'image : outils/aratyr-abime.py s'en sert aussi pour la lame géante.
    hauteur, largeur = image.shape[:2]
    trame = np.tile(BAYER, (hauteur // 4 + 1, largeur // 4 + 1))[:hauteur, :largeur]
    for rang, couleur in enumerate(teintes):
        couvre = densite > 0.05 + trame * 0.9 + rang * 0.6
        image[couvre, :3] = couleur
        image[couvre, 3] = 255


def nappes(graine, nombre, haut, bas, glissement=0):
    # Épaisseur d'une brume faite de nappes ovales, posées au hasard entre les lignes haut et bas.
    hasard = np.random.default_rng(graine)
    densite = np.zeros((HAUTEUR, LARGEUR))
    for _ in range(nombre):
        x = hasard.uniform(-60, LARGEUR + 60) + glissement * hasard.uniform(0.6, 1.4)
        y = hasard.uniform(haut, bas)
        rayon = hasard.uniform(20, 50)
        densite += hasard.uniform(0.3, 0.6) * np.exp(-(((X - x) / rayon) ** 2 + ((Y - y) / (rayon * 0.35)) ** 2))
    return densite


def nef(image, horizon, defilement=0):
    # Le fond de la nef au-dessus des dalles : la nuit, et des piliers qui se perdent dans le noir.
    remplir(image, Y <= horizon, 0.04 + 0.16 * Y / horizon, PIERRE)
    for numero in range(-1, 6):
        gauche = numero * 70 + 24 - defilement
        pilier = (X >= gauche) & (X < gauche + 20) & (Y <= horizon)
        remplir(image, pilier, 0.03 + 0.06 * Y / horizon, PIERRE)
        image[pilier & (X < gauche + 2), :3] = PIERRE[2]


def sol(image, horizon, fuite, defilement=0):
    # Dalles vues au ras du sol : les joints filent vers un point de fuite posé sur l'horizon.
    dessous = Y > horizon + 0.5
    ecart = np.maximum(Y - horizon, 0.5)
    profondeur = 36 / ecart  # En dalles : plus on monte vers l'horizon, plus la dalle est loin.
    travers = (X - fuite) / ecart * 1.6 + defilement
    rang, colonne = np.floor(profondeur), np.floor(travers)
    # Chaque dalle a sa propre teinte, tirée de son numéro de rang et de colonne.
    nuance = ((rang * 7 + colonne * 13) % 5) / 5
    valeur = 0.12 + 0.26 * np.clip(1 - profondeur / 7, 0, 1) + 0.07 * nuance
    remplir(image, dessous, valeur, PIERRE)
    joint = (rang != decaler(rang, 0, 1)) | (colonne != decaler(colonne, 1, 0))
    image[dessous & joint & (profondeur < 7) & (Y > horizon + 2) & (X > 0), :3] = PIERRE[0]


def placer_lame(pointe, angle, echelle, points):
    # Place des points du dessin de l'espadon (comptés depuis le pommeau) autour de sa pointe, agrandis.
    return le_long(pointe, angle, [((136 - u) * echelle, v * echelle) for u, v in points])


def dessiner_lame_geante(image, pointe, angle, echelle):
    # Le bout de l'espadon corrompu, vu de tout près. angle va de la pointe vers la garde.
    piece(image, placer_lame(pointe, angle, echelle, [(44, 0), (44, -7), (116, -6), (136, 0)]), LAME, 6)
    piece(image, placer_lame(pointe, angle, echelle, [(44, 0), (44, 7), (116, 6), (136, 0)]), [nuancer(c, -40) for c in LAME], 6)
    corrompue = [(80, -7), (88, -5), (95, -8), (104, -4), (111, -7), (119, -4), (136, 0),
                 (120, 5), (110, 3), (103, 7), (94, 4), (86, 7), (78, 3), (74, 0)]
    piece(image, placer_lame(pointe, angle, echelle, corrompue), LAME_CHAOS, 5)
    for u, v in ((84, -1), (93, 2), (101, -2), (110, 1), (118, -1), (126, 0)):
        trait(image, placer_lame(pointe, angle, echelle, [(u - 4, v - 2), (u, v), (u + 4, -v)]), CHAOS[3], 2)
        trait(image, placer_lame(pointe, angle, echelle, [(u - 2, v - 1), (u, v), (u + 2, -v * 0.5)]), CHAOS[5])


# ---------- Ligne 0 : le pied ----------

def dessiner_soleret(image, descente):
    # Grève, cheville articulée et soleret en lames, de profil, pointe vers la droite. descente le lève au-dessus du sol.
    def lever(points):
        # Décale une forme de la hauteur du pied.
        return [(x, y + descente) for x, y in points]
    piece(image, lever([(126, -60), (186, -60), (194, 10), (194, 64), (186, 102), (132, 102), (118, 64), (114, 12)]), ACIER, 9)
    trait(image, lever([(146, -40), (144, 64), (148, 100)]), ACIER[5])
    trait(image, lever([(126, -10), (194, -10)]), OR[3], 2)
    # Le chaos a percé la grève : deux cristaux et des veines qui luisent.
    piece(image, lever([(128, 34), (100, 0), (134, 22)]), CRISTAL, 3)
    piece(image, lever([(132, 54), (112, 40), (136, 48)]), CRISTAL, 2)
    trait(image, lever([(134, 26), (152, 40), (146, 60), (164, 80)]), CHAOS[1], 2)
    pixel(image, 152, 40 + descente, CHAOS[4])
    for lame in ([(122, 96), (194, 96), (200, 112), (118, 112)], [(118, 108), (200, 108), (208, 122), (112, 122)]):
        piece(image, lever(lame), ACIER, 4)
    piece(image, lever([(106, 118), (150, 118), (150, 150), (102, 150), (98, 134)]), ACIER, 5)
    lames = [[(144, 114), (198, 116), (212, 140), (144, 150)], [(192, 122), (226, 126), (238, 146), (198, 150)],
             [(220, 130), (250, 134), (260, 148), (226, 151)], [(246, 136), (276, 144), (292, 150), (250, 152)]]
    for lame in lames:
        piece(image, lever(lame), ACIER, 4)
        x, y = lame[0]
        pixel(image, x + 6, y + 4 + descente, OR[4])
    trait(image, lever([(144, 114), (198, 116)]), OR[3])
    piece(image, lever([(98, 148), (292, 148), (294, 155), (98, 155)]), CUIR, 2)


def plan_pied(etape):
    # Au ras des dalles : son pied descend dans la brume, écrase une dalle qui se fend, et la brume s'enfuit en anneau.
    image = toile()
    horizon = 70
    nef(image, horizon)
    sol(image, horizon, 170)
    descente = (-96, -70, -44, -18, 0, 0, 0, 0)[etape]
    choc = max(0, etape - 3)  # 0 avant le choc, puis 1, 2, 3 et 4 images après.
    impact = (200, 154)
    # L'ombre du pied se resserre et fonce à mesure qu'il approche du sol.
    ombre = masque_ovale((196, 156), 100 - descente * 0.2, 9 - descente * 0.03, GROS_PLAN)
    image[ombre & (TRAME < 0.75 + descente / 300), :3] = PIERRE[0]
    if choc:
        # La dalle se fend : des fissures partent du pied, d'abord pleines de lumière violette.
        for angle, longueur in ((0.05, 110), (0.5, 90), (1.1, 80), (1.6, 70), (2.2, 86), (2.8, 100), (3.1, 120)):
            portee = longueur * min(1, choc / 2)
            coude = (impact[0] + math.cos(angle + 0.2) * portee * 0.5, impact[1] + math.sin(angle + 0.2) * portee * 0.15)
            fin = (impact[0] + math.cos(angle) * portee, impact[1] + math.sin(angle) * portee * 0.3)
            trait(image, [impact, coude, fin], CONTOUR, 2)
            if choc < 4:
                trait(image, [impact, coude], (CHAOS[4], CHAOS[3], CHAOS[2])[choc - 1])
    dessiner_soleret(image, descente)
    if choc:
        # Des éclats de dalle volent puis retombent. Le même tirage sert à chaque image : ils suivent leur courbe.
        hasard = np.random.default_rng(21)
        temps = choc * 0.11
        for _ in range(18):
            vitesse_x, vitesse_y = hasard.uniform(-170, 170), hasard.uniform(-260, -100)
            taille = int(hasard.integers(2, 5))
            x = impact[0] + vitesse_x * temps
            y = impact[1] + vitesse_y * temps + 450 * temps * temps
            if y < impact[1] + 6:
                piece(image, [(x, y), (x + taille, y - 1), (x + taille + 1, y + taille), (x, y + taille)], PIERRE, 1)
    # La brume au ras du sol. Au choc, elle est chassée en anneau autour du pied.
    densite = nappes(11, 30, 118, 200, glissement=etape * 2) * np.clip((Y - 112) / 20, 0, 1)
    if choc:
        rayon = (0, 34, 62, 86, 104)[choc]
        distance = np.hypot(X - impact[0], (Y - impact[1]) * 3)
        densite *= np.clip((distance - rayon * 0.6) / (rayon * 0.4), 0, 1)
        densite += 0.9 * np.exp(-((distance - rayon) / 16) ** 2) * (Y > 120)
        # La poussière de pierre jaillit tout près du pied.
        poussiere = (0, 1, 0.6, 0.3, 0)[choc] * np.exp(-((distance - rayon * 0.5) / 12) ** 2) * (Y > 128)
        voiler(image, poussiere, [PIERRE[3], PIERRE[4]])
    voiler(image, densite, [BRUME[3], BRUME[4], CHAOS[1]])
    return image


# ---------- Ligne 1 : la racle ----------

def plan_racle(etape):
    # La pointe de l'espadon traînée sur les dalles : elle laisse un sillon violet et crache des étincelles.
    image = toile()
    horizon = 58
    # En 8 images, les dalles avancent d'une dalle entière et les piliers d'un pilier : la boucle se raccorde.
    nef(image, horizon, etape / 8 * 70)
    sol(image, horizon, 200, etape / 8)
    pointe = (96, 142)
    # Le sillon : une rayure sombre, brûlante près de la pointe.
    trait(image, [(0, 143), pointe], CONTOUR, 3)
    trait(image, [(30, 142), pointe], CHAOS[1])
    trait(image, [(62, 142), pointe], CHAOS[3])
    trait(image, [(84, 142), pointe], CHAOS[4])
    for numero in range(6):
        x = (numero * 15 + etape * 15 / 8 * 2) % 90
        pixel(image, 90 - x, 141, CHAOS[3] if x < 40 else CHAOS[2])
    # La lueur au point de contact, qui vacille d'une image à l'autre.
    halo = np.exp(-((X - pointe[0]) ** 2 + ((Y - pointe[1]) * 1.6) ** 2) / 20 ** 2) * (1.5 + 0.25 * (etape % 2))
    voiler(image, halo, [CHAOS[1], CHAOS[2], CHAOS[3]])
    dessiner_lame_geante(image, pointe, math.radians(-24), 3)
    # Les étincelles filent en arrière et rebondissent : plus elles sont loin, plus elles sont sombres.
    hasard = np.random.default_rng(40 + etape)
    for _ in range(50):
        angle = math.radians(hasard.uniform(-178, -118))
        distance = hasard.uniform(4, 130) * hasard.uniform(0.4, 1)
        longueur = hasard.uniform(3, 9)
        debut = (pointe[0] + math.cos(angle) * distance, pointe[1] + math.sin(angle) * distance * 0.8)
        fin = (debut[0] + math.cos(angle) * longueur, debut[1] + math.sin(angle) * longueur * 0.8)
        trait(image, [debut, fin], ETINCELLES[min(3, int(distance / 30))])
    voiler(image, nappes(31, 20, 130, 200, glissement=-etape * 6) * np.clip((Y - 120) / 20, 0, 1), [BRUME[3], BRUME[4]])
    return image


# ---------- Ligne 2 : la poigne ----------

def dessiner_garde(image, pouls):
    # Pommeau, poignée de cuir, garde à quillons et talon de la lame, l'espadon dressé.
    piece(image, [(128, 156), (150, 156), (150, 190), (126, 190)], LAME, 4)
    piece(image, [(150, 156), (174, 156), (176, 190), (150, 190)], [nuancer(c, -50) for c in LAME], 4)
    trait(image, [(150, 158), (150, 184)], LAME[0], 2)
    for cote in (-1, 1):
        piece(image, [(150 + 24 * cote, 162), (150 + 38 * cote, 172), (150 + 26 * cote, 174)], LAME, 2)
    peindre(image, masque_ovale((150, 2), 26, 15, GROS_PLAN), OR, 4)
    piece(image, [(136, 14), (164, 14), (164, 140), (136, 140)], CUIR, 5)
    for y in range(18, 138, 8):
        trait(image, [(137, y), (163, y + 5)], CUIR[0])
    piece(image, [(40, 150), (52, 138), (248, 138), (260, 150), (250, 154), (50, 154)], ACIER, 4)
    trait(image, [(56, 145), (244, 145)], OR[3])
    piece(image, [(132, 132), (168, 132), (176, 146), (168, 160), (132, 160), (124, 146)], ACIER, 4)
    piece(image, [(144, 138), (156, 136), (160, 146), (150, 156), (140, 148)], CRISTAL, 3)
    pixel(image, 148, 142, CHAOS[5] if pouls else CHAOS[3])


def dessiner_doigt(image, jointure, angles, longueurs, epaisseur, cache):
    # Un doigt de gantelet : trois phalanges d'acier qui partent de la jointure, chacune tournée de son angle.
    # cache est la part de la dernière phalange déjà passée derrière la poignée : elle n'est plus dessinée.
    points = [jointure]
    for angle, longueur in zip(angles, longueurs):
        x, y = points[-1]
        points.append((x + math.cos(angle) * longueur, y + math.sin(angle) * longueur))
    sombre = [nuancer(c, -26) for c in ACIER]
    for numero in range(3):
        (x1, y1), (x2, y2) = points[numero], points[numero + 1]
        if numero == 2:
            # La dernière phalange s'enroule derrière la poignée : on n'en voit plus que le début.
            x2, y2 = x1 + (x2 - x1) * (1 - cache), y1 + (y2 - y1) * (1 - cache)
            if math.hypot(x2 - x1, y2 - y1) < 2:
                continue
        longueur = max(1, math.hypot(x2 - x1, y2 - y1))
        nx, ny = -(y2 - y1) / longueur, (x2 - x1) / longueur
        demi = epaisseur * (1 - 0.12 * numero)
        bord = [(x1 + nx * demi, y1 + ny * demi), (x2 + nx * demi * 0.92, y2 + ny * demi * 0.92)]
        # Le bout de chaque phalange est arrondi, comme une plaque d'armure qui chevauche la suivante.
        for t in range(1, 6):
            a = t / 6 * math.pi
            bord.append((x2 + (nx * math.cos(a) + (x2 - x1) / longueur * math.sin(a) * 0.7) * demi * 0.92,
                         y2 + (ny * math.cos(a) + (y2 - y1) / longueur * math.sin(a) * 0.7) * demi * 0.92))
        bord += [(x2 - nx * demi * 0.92, y2 - ny * demi * 0.92), (x1 - nx * demi, y1 - ny * demi)]
        # Plus la phalange tourne vers le fond, plus elle passe dans l'ombre.
        piece(image, bord, sombre if numero == 2 or (numero == 1 and cache > 0.6) else ACIER, 3)
    # Un reflet court le long du dessus de la première phalange.
    (x1, y1), (x2, y2) = points[0], points[1]
    trait(image, [(x1 - 2, y1 - epaisseur * 0.45), (x2 + 2, y2 - epaisseur * 0.45)], ACIER[5])


def plan_poigne(etape):
    # Son gantelet se referme sur la poignée de l'espadon, la lame vers le bas, juste avant qu'il le plante.
    # L'index est près de la garde, l'auriculaire près du pommeau. Les doigts passent devant le cuir puis s'enroulent
    # derrière : on ne voit que leurs deux premières phalanges, et le pouce vient se poser contre la garde.
    image = toile()
    serre = (0, 0.08, 0.3, 0.6, 0.85, 1, 1, 1)[etape]
    pouls = etape == 6
    remplir(image, Y >= 0, 0.1 + 0.3 * np.exp(-((X - 230) ** 2 + (Y - 50) ** 2) / 130 ** 2), BRUME)
    dessiner_garde(image, pouls)
    if serre > 0.5:
        # Le cuir se plisse au-dessus et au-dessous de la main qui serre.
        for y in (44, 41, 128, 131):
            trait(image, [(137, y), (163, y)], CUIR[0])
    ouvert = 1 - serre
    approche = round(14 * ouvert)  # La main arrive de la droite en se refermant.
    bas = round(2 * serre)  # Elle tire un peu vers le bas en serrant.
    gauche = 198 + approche
    # Le canon de l'avant-bras : un cylindre d'acier évasé, clair en haut, sombre en bas, cerclé d'anneaux.
    canon = masque_polygone([(gauche, 44 + bas), (320, 18), (320, 156), (gauche, 126 + bas)], GROS_PLAN)
    haut_canon = 44 + bas - (X - gauche) * 0.21
    bas_canon = 126 + bas + (X - gauche) * 0.25
    remplir(image, canon, 0.75 - 0.6 * np.clip((Y - haut_canon) / (bas_canon - haut_canon), 0, 1), ACIER)
    image[canon & ~interieur(canon)] = CONTOUR + (255,)
    for anneau_x in (236 + approche, 280 + approche):
        anneau = [(anneau_x + 6 * math.sin(t / 8 * math.pi), 44 + bas - (anneau_x - gauche) * 0.21 + t / 8 * (82 + (anneau_x - gauche) * 0.46))
                  for t in range(9)]
        trait(image, anneau, ACIER[0], 2)
        trait(image, [(px - 2, py) for px, py in anneau], ACIER[4])
    trait(image, [(gauche + 2, 46 + bas), (gauche + 2, 124 + bas)], OR[3], 2)
    # Les doigts, de l'auriculaire en haut à l'index en bas. Ouverts, ils s'écartent en éventail et pointent vers
    # la gauche. En se fermant, ils se plient vers le bas à chaque jointure et leur bout disparaît derrière la poignée.
    # Un angle plus grand que pi fait monter le doigt vers la gauche, un angle plus petit le fait descendre.
    jointure_x = 170 + approche
    for doigt, (milieu, epaisseur, eventail) in enumerate(((58, 6.5, -0.2), (77, 7.5, -0.07), (96, 8, 0.06), (115, 8, 0.18))):
        angles = [
            math.pi + (0.1 - eventail) * ouvert - 0.08 * serre,
            math.pi + (0.2 - eventail) * ouvert - 0.15 * serre,
            math.pi + (0.1 - eventail) * ouvert - 0.5 * serre,
        ]
        # Enroulée autour du cuir, la deuxième phalange se raccourcit : elle tourne vers le fond.
        longueurs = [17, 14 - 4 * serre, 11]
        dessiner_doigt(image, (jointure_x, milieu + bas), angles, longueurs, epaisseur, serre)
    # Le dos de la main : une plaque bombée avec une arête au milieu.
    piece(image, [(jointure_x + 2, 46 + bas), (gauche, 42 + bas), (gauche + 8, 82 + bas), (gauche, 124 + bas), (jointure_x + 4, 126 + bas)], ACIER, 8)
    trait(image, [(jointure_x + 14, 48 + bas), (jointure_x + 17, 84 + bas), (jointure_x + 15, 120 + bas)], ACIER[5])
    # Des veines du chaos rampent sur le dos de la main et le canon, et battent quand il serre.
    veine = CHAOS[3] if pouls else CHAOS[2] if serre >= 1 else CHAOS[1]
    trait(image, [(jointure_x + 16, 66 + bas), (gauche + 6, 60 + bas), (232 + approche, 70), (262 + approche, 62), (306, 74)], veine, 2)
    trait(image, [(jointure_x + 4, 58 + bas), (jointure_x + 20, 86 + bas), (jointure_x + 16, 112 + bas)], veine, 2)
    # Les jointures : quatre plaques bombées, une par doigt, rivetées d'or. Sur deux d'entre elles, des cristaux ont poussé.
    for doigt, milieu in enumerate((58, 77, 96, 115)):
        y = milieu + bas
        piece(image, [(jointure_x - 6, y - 8), (jointure_x + 6, y - 9), (jointure_x + 9, y), (jointure_x + 6, y + 9), (jointure_x - 6, y + 8)], ACIER, 4)
        pixel(image, jointure_x + 1, y, OR[4])
        if doigt in (1, 2):
            piece(image, [(jointure_x + 2, y - 5), (jointure_x + 22, y - 22 + doigt * 3), (jointure_x + 8, y)], CRISTAL, 3)
            if serre >= 1:
                pixel(image, jointure_x + 14, y - 12 + doigt, CHAOS[5] if pouls else CHAOS[4])
    # Le pouce sort du bas de la main, passe sous l'index et vient se poser contre la garde.
    dessiner_doigt(image, (gauche - 6, 122 + bas), [math.pi - 0.3 - 0.4 * ouvert, math.pi - 0.05 - 0.4 * ouvert, math.pi],
                   [22, 16, 0], 6.5, 0)
    if etape >= 5:
        # La poussière tombe du gantelet secoué.
        for numero in range(6):
            x = 156 + numero * 14
            y = 134 + bas + (etape - 4) * (5 + numero % 3 * 3)
            pixel(image, x, y, PIERRE[4])
    return image


# ---------- Ligne 3 : la contre-plongée ----------

# Les bandes de cinéma cachent les 16 premières lignes de l'image : la rosace et la silhouette d'Aratyr descendent de 26 pixels.
BAISSE = 26
ROSACE = (160, 40 + BAISSE)


def dessiner_voute(image):
    # La voûte vue d'en bas : deux piliers qui se rejoignent vers le haut et la grande rosace qui laisse passer la lune.
    remplir(image, Y >= 0, 0.06 + 0.12 * (1 - Y / HAUTEUR), PIERRE)
    for pilier in ([(0, 180), (54, 180), (92, 0), (62, 0)], [(320, 180), (266, 180), (228, 0), (258, 0)]):
        masque = masque_polygone(pilier, GROS_PLAN)
        remplir(image, masque, 0.08 + 0.1 * Y / HAUTEUR, PIERRE)
        image[masque & ~interieur(masque)] = CONTOUR + (255,)
    for depart, fin in (((76, 0), (160, 2)), ((244, 0), (160, 2)), ((60, 60), (160, 0)), ((260, 60), (160, 0))):
        trait(image, [depart, fin], PIERRE[3], 2)
    distance = np.hypot(X - ROSACE[0], Y - ROSACE[1])
    rosace = distance < 52
    remplir(image, rosace, 0.35 + 0.55 * np.clip(1 - distance / 56, 0, 1), LUNE)
    # Le remplage : des rayons de pierre et deux anneaux découpent la rosace.
    for numero in range(12):
        angle = numero * math.pi / 6
        trait(image, [ROSACE, (ROSACE[0] + 52 * math.cos(angle), ROSACE[1] + 52 * math.sin(angle))], PIERRE[1], 2)
    for rayon in (14, 34, 52):
        anneau = (np.abs(distance - rayon) < 1.5)
        image[anneau, :3] = PIERRE[1]
    voiler(image, np.exp(-((distance - 56) / 14) ** 2) * 0.8 * (distance > 52), [LUNE[1]])


# L'acier à contre-jour : la rosace est derrière lui, ses pièces d'armure restent sombres même là où elles se bombent.
ACIER_CONTRE = [(8, 7, 13), (14, 12, 21), (22, 20, 31), (34, 32, 46), (50, 48, 66), (70, 68, 92)]


def symetrique(points):
    # Renvoie les mêmes points reflétés de l'autre côté de l'axe du corps (x = 160).
    return [(LARGEUR - x, y) for x, y in points]


def arc(gauche, droite, y, creux):
    # Une ligne qui fait le tour de son corps. Vue d'en bas, elle se bombe vers le haut au milieu, de creux pixels.
    milieu = (gauche + droite) / 2
    return [(x, y - creux * (1 - ((x - milieu) / ((droite - gauche) / 2)) ** 2)) for x in range(gauche, droite + 1, 4)]


def bande(image, gauche, droite, y, epaisseur, creux, teintes):
    # Peint une bande d'armure qui fait le tour du corps : une lame de la jupe, une ceinture.
    haut = arc(gauche, droite, y, creux)
    piece(image, haut + [(x, y + epaisseur) for x, y in reversed(haut)], teintes, 3)


def dessiner_heaume(image, y, leve):
    # Le heaume vu de face, y étant la ligne du bandeau : le crâne à arête, le bandeau d'or, la fente de vue,
    # la visière en proue et ses fentes. Tête basse, on voit surtout le crâne et la visière s'écrase.
    plume = [(157, y - 15), (151, y - 26), (141, y - 32), (131, y - 30), (127, y - 23), (131, y - 18)]
    for numero in range(len(plume) - 1):
        trait(image, plume[numero:numero + 2], CAPE[1], max(2, 5 - numero))
    haut = 17 + 3 * (1 - leve)
    piece(image, [(147, y), (147, y - haut * 0.55), (150, y - haut * 0.82), (156, y - haut), (164, y - haut), (170, y - haut * 0.82),
                  (173, y - haut * 0.55), (173, y)], ACIER_CONTRE, 4)
    trait(image, [(160, y - haut + 1), (160, y - 1)], ACIER_CONTRE[5])
    trait(image, [(161, y - haut + 1), (161, y - 1)], ACIER_CONTRE[1])
    visiere = 6 + 7 * leve
    teintes = [nuancer(c, round(-6 * (1 - leve))) for c in ACIER_CONTRE]
    piece(image, [(146, y + 2), (174, y + 2), (173, y + 2 + visiere * 0.45), (167, y + 2 + visiere * 0.85), (160, y + 3 + visiere),
                  (153, y + 2 + visiere * 0.85), (147, y + 2 + visiere * 0.45)], teintes, 3)
    trait(image, [(160, y + 3), (160, y + 2 + visiere)], ACIER_CONTRE[4])
    for ecart in (-10, -7, -4, 4, 7, 10):
        trait(image, [(160 + ecart, y + 5), (160 + ecart * 0.85, y + 2 + visiere * 0.7)], CHAOS[2] if leve > 0.6 else CONTOUR)
    # Le bandeau d'or clouté, puis la fente de vue juste dessous.
    trait(image, [(146, y), (174, y)], OR[2], 2)
    for clou in range(148, 174, 4):
        pixel(image, clou, y, OR[4])
    trait(image, [(147, y + 2), (173, y + 2)], CONTOUR)
    # La brèche du crâne, d'où jaillissent des cristaux du chaos.
    for eclat in ([(164, y - 14), (173, y - 33), (171, y - 11)], [(168, y - 9), (187, y - 21), (172, y - 5)],
                  [(160, y - 16), (161, y - 34), (166, y - 16)]):
        piece(image, eclat, CRISTAL, 2)


def plan_contre(etape):
    # Vu du sol, au pied d'Aratyr, devant la rosace. Sa main droite repose sur le pommeau de l'espadon planté à côté de lui,
    # la gauche pend, poing serré, et il garde la tête basse en respirant. Puis il relève la tête : son œil s'embrase,
    # la plaie de son plastron et les fissures de la lame s'allument, juste avant qu'il hurle.
    image = toile()
    dessiner_voute(image)
    leve = (0, 0, 0, 0, 0.3, 0.65, 0.9, 1)[etape]
    s = (0, 1, 2, 1, 0, 0, 0, 0)[etape]  # Il inspire : ses épaules et sa tête montent d'un ou deux pixels.
    corps = toile()
    # La cape tombe derrière lui : cachée par son dos en haut, elle s'évase derrière ses jambes. La colère la soulève.
    piece(corps, [(136, 76 - s), (184, 76 - s), (192, 110), (212, 150), (230 + 6 * leve, 182), (90 - 6 * leve, 182),
                  (108, 150), (128, 110)], CAPE, 6)
    for haut, bas in ((130, 104), (190, 216)):
        trait(corps, [(haut, 112), (bas, 182)], CAPE[0])
        trait(corps, [(haut + 2, 114), (bas + 2, 182)], CAPE[3])
    # Les jambes, tout près de nous : larges au bas de l'image, elles se resserrent vers les hanches.
    for cote in (symetrique, list):
        piece(corps, cote([(139, 122), (157, 124), (147, 152), (118, 150)]), ACIER_CONTRE, 5)
        trait(corps, cote([(126, 136), (152, 137)]), ACIER_CONTRE[0])
        trait(corps, cote([(126, 137), (152, 138)]), ACIER_CONTRE[3])
        piece(corps, cote([(117, 156), (146, 156), (150, 182), (108, 182)]), ACIER_CONTRE, 6)
        piece(corps, cote([(119, 149), (111, 157), (122, 159)]), ACIER_CONTRE, 2)
        peindre(corps, masque_ovale(cote([(132, 153)])[0], 8, 5, GROS_PLAN), ACIER_CONTRE, 3)
    # Le tabard pend entre ses jambes, ourlé d'or, son emblème sur le ventre.
    piece(corps, [(148, 116), (172, 116), (176, 162), (168, 157), (160, 164), (152, 157), (144, 162)], TABARD, 4)
    trait(corps, [(149, 119), (145, 160)], OR[1])
    trait(corps, [(171, 119), (175, 160)], OR[1])
    for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0), (0, 0)):
        pixel(corps, 160 + dx, 136 + dy, OR[3] if (dx, dy) != (0, 0) else OR[5])
    # La jupe d'armure : une lame sous la ceinture.
    bande(corps, 138, 182, 117, 7, 3, ACIER_CONTRE)
    # Le plastron : large aux épaules, étroit à la taille, une arête au milieu et une lame au-dessus de la ceinture.
    piece(corps, [(134, 72 - s), (186, 72 - s), (192, 84 - s), (180, 112), (140, 112), (128, 84 - s)],
          [nuancer(c, 4) for c in ACIER_CONTRE], 7)
    trait(corps, [(159, 74 - s), (159, 108)], ACIER_CONTRE[4])
    trait(corps, [(161, 74 - s), (161, 108)], ACIER_CONTRE[1])
    trait(corps, arc(138, 182, 102, 3), ACIER_CONTRE[0])
    trait(corps, [(x, y + 1) for x, y in arc(138, 182, 102, 3)], ACIER_CONTRE[4])
    bande(corps, 139, 181, 110, 5, 3, CUIR)
    # Le gorgerin, entre le plastron et le heaume.
    piece(corps, [(149, 60 - s), (171, 60 - s), (176, 74 - s), (144, 74 - s)], ACIER_CONTRE, 3)
    trait(corps, [(146, 67 - s), (174, 67 - s)], ACIER_CONTRE[0])
    # Les bras pendent le long du corps, un peu écartés : entre eux et le torse, on voit la rosace.
    # Le gauche finit en poing serré, le droit se pose sur le pommeau de l'espadon.
    serre = 1 if leve > 0.5 else 0
    piece(corps, segment((124, 90 - s), (117, 113), 12, 11), ACIER_CONTRE, 4)
    piece(corps, segment((117, 114), (119, 132), 11, 10), ACIER_CONTRE, 4)
    piece(corps, [(112, 109), (105, 117), (114, 117)], ACIER_CONTRE, 2)
    peindre(corps, masque_ovale((119, 136 - serre), 6, 6 - serre, GROS_PLAN), ACIER_CONTRE, 3)
    piece(corps, segment((196, 90 - s), (207, 109), 12, 11), ACIER_CONTRE, 4)
    piece(corps, segment((207, 110), (220, 121), 11, 10), ACIER_CONTRE, 4)
    piece(corps, [(211, 104), (219, 110), (209, 112)], ACIER_CONTRE, 2)
    # Les épaulières : un dôme hérissé de deux pointes, sur une lame qui déborde.
    for cote in (list, symetrique):
        lame = arc(113, 143, 91 - s, -3)
        piece(corps, cote(lame + [(x, y + 6) for x, y in reversed(lame)]), ACIER_CONTRE, 3)
        for pointe in ([(120, 74), (116, 60), (125, 72)], [(130, 71), (130, 57), (136, 70)]):
            piece(corps, cote([(x, y - s) for x, y in pointe]), ACIER_CONTRE, 2)
        piece(corps, cote([(x, y - s) for x, y in [(113, 85), (116, 77), (124, 72), (136, 71), (144, 76), (144, 87), (133, 91), (118, 90)]]),
              ACIER_CONTRE, 4)
        for clou in ((119, 94), (128, 97), (137, 94)):
            pixel(corps, *cote([(clou[0], clou[1] - s)])[0], OR[3])
    piece(corps, [(x, y - s) for x, y in [(136, 73), (140, 62), (143, 72)]], CRISTAL, 2)
    dessiner_heaume(corps, 50 + 5 * (1 - leve) - s, leve)
    # L'espadon planté à sa droite, un peu penché, sa lame élargie par la perspective.
    piece(corps, [(219, 132), (229, 132), (238, 182), (220, 182)], ACIER_CONTRE, 4)
    trait(corps, [(224, 134), (229, 182)], LAME[0])
    piece(corps, [(202, 128), (208, 126), (240, 126), (246, 128), (247, 132), (240, 131), (208, 131), (201, 132)], ACIER_CONTRE, 2)
    trait(corps, [(208, 128), (240, 128)], OR[2])
    piece(corps, [(217, 125), (231, 125), (232, 133), (224, 137), (216, 133)], ACIER_CONTRE, 2)
    piece(corps, [(221, 128), (227, 128), (228, 132), (224, 134), (220, 132)], CRISTAL, 2)
    trait(corps, [(224, 118), (224, 125)], CUIR[2], 4)
    peindre(corps, masque_ovale((224, 113), 6, 4, GROS_PLAN), OR, 2)
    # Le gantelet droit couvre le pommeau, les jointures vers nous.
    piece(corps, [(215, 113), (231, 112 + serre), (233, 119), (230, 125), (217, 125), (213, 119)], ACIER_CONTRE, 4)
    for jointure in range(4):
        pixel(corps, 218 + jointure * 4, 115 + serre, ACIER_CONTRE[5])
    # Le contre-jour : la rosace dessine un fil de lune sur le haut et les flancs de sa silhouette.
    silhouette = corps[:, :, 3] > 0
    image[silhouette] = corps[silhouette]
    haut = silhouette & ~decaler(silhouette, 0, 1) & (Y < 150)
    image[haut] = LUNE[3] + (255,)
    image[haut & (Y < 100)] = LUNE[4] + (255,)
    flancs = silhouette & (~decaler(silhouette, 1, 0) | ~decaler(silhouette, -1, 0)) & (Y < 150) & ~haut
    image[flancs] = LUNE[2] + (255,)
    trait(image, [(219, 133), (220, 182)], LUNE[2])
    # La brume violette éclaire le bas de son corps.
    voiler(image, silhouette * np.clip((Y - 140) / 40, 0, 1) * (0.7 + 0.5 * leve), [CHAOS[1]])
    # La plaie du chaos au cœur du plastron et ses veines, qui s'éveillent avec sa colère.
    veine = CHAOS[3] if leve > 0.6 else CHAOS[2] if leve > 0 else CHAOS[1]
    for branche in ([(158, 86), (149, 82), (142, 86), (137, 84)], [(163, 86), (171, 81), (178, 86), (183, 84)],
                    [(159, 90), (153, 97)], [(162, 90), (167, 97)], [(149, 82), (147, 76)], [(171, 81), (173, 76)]):
        trait(image, [(x, y - s) for x, y in branche], veine)
    voiler(image, np.exp(-((X - 160) ** 2 + (Y - 85 + s) ** 2) / (5 + 6 * leve) ** 2) * (0.6 + 0.8 * leve), [CHAOS[1], CHAOS[2]])
    piece(image, [(x, y - s) for x, y in [(155, 82), (161, 76), (166, 83), (163, 91), (156, 90)]], CRISTAL, 3)
    if leve > 0.6:
        pixel(image, 160, 81 - s, CHAOS[5])
    # Les fissures de la lame : des éclairs violets qui brûlent de plus en plus fort.
    fissure = [(225, 138), (228, 145), (224, 152), (230, 160), (226, 168), (232, 176), (229, 182)]
    trait(image, fissure, CHAOS[1] if leve == 0 else CHAOS[3])
    if leve > 0.6:
        trait(image, fissure[1:5], CHAOS[4])
    # L'œil : une braise au fond de la fente, qui s'embrase quand il relève la tête.
    oeil = (154, 52 + 5 * (1 - leve) - s)
    lueur = (0.5 + 1.1 * leve) * np.exp(-((X - oeil[0]) ** 2 + ((Y - oeil[1]) * 2.5) ** 2) / (3 + 4 * leve) ** 2)
    voiler(image, lueur, [CHAOS[2], CHAOS[3], CHAOS[4]])
    trait(image, [(oeil[0] - 2, oeil[1]), (oeil[0] + 2, oeil[1])], CHAOS[5] if leve > 0.5 else CHAOS[3])
    if leve == 1:
        # Au dernier instant, son regard jette un éclat.
        trait(image, [(oeil[0] - 9, oeil[1]), (oeil[0] + 9, oeil[1])], CHAOS[3])
        trait(image, [(oeil[0], oeil[1] - 4), (oeil[0], oeil[1] + 4)], CHAOS[3])
    if leve:
        # Des braises du chaos montent de ses épaulières et de la brèche de son heaume.
        hasard = np.random.default_rng(60)
        for _ in range(26):
            x, y = hasard.uniform(100, 220), hasard.uniform(24, 104)
            if hasard.uniform() < leve:
                pixel(image, x, y - etape * 5, CHAOS[4] if hasard.uniform() < 0.3 else CHAOS[3])
    # La brume roule à ses pieds et s'agite quand il se redresse.
    voiler(image, nappes(51, 24, 150, 210, glissement=etape * 5) * (0.8 + 0.6 * leve) * np.clip((Y - 148) / 20, 0, 1),
           [BRUME[3], BRUME[4], CHAOS[1]])
    return image


# ---------- Planche ----------

# ---------- Lignes 4 et 5 : la silhouette en contre-jour ----------

# La caméra reste fixe face à trois grands vitraux. Le jeu fait passer sa silhouette (ligne 5) devant ce fond (ligne 4).
# Les huit silhouettes reprennent son geste de marche (images 8 à 15 d'aratyr.png), réduit à 70 %.
SILHOUETTE_ECHELLE = 0.7
SILHOUETTE_PIEDS = (160, 160)  # Où tombe, dans sa case, le point entre ses pieds.
HORIZON_NEF = 120


def dessiner_vitrail(image, milieu):
    # Une haute fenêtre en arc brisé : un vitrail aux losanges de plomb, un meneau, deux lancettes et un oculus.
    haut, epaule, bas, demi = 20, 52, 110, 19
    # Sous l'épaule, la fenêtre garde sa largeur. Au-dessus, ses deux côtés se rejoignent en pointe.
    largeur_ici = np.where(Y >= epaule, demi, demi * np.clip(1 - ((epaule - Y) / (epaule - haut)) ** 2, 0, 1))
    forme = (np.abs(X - milieu) <= largeur_ici) & (Y >= haut) & (Y <= bas)
    verre = interieur(interieur(forme))
    cadre = forme & ~verre
    # La lune éclaire surtout le haut du vitrail.
    remplir(image, verre, 0.62 + 0.3 * np.clip(1 - (Y - haut) / (bas - haut), 0, 1) - 0.12 * np.abs(X - milieu) / demi, LUNE)
    plomb = ((np.abs((X - milieu + Y) % 7 - 3.5) > 3) | (np.abs((X - milieu - Y) % 7 - 3.5) > 3)) & verre
    image[plomb, :3] = LUNE[2]
    # Le remplage de pierre : meneau, têtes des lancettes et oculus.
    pierre = (np.abs(X - milieu) < 1.5) & (Y >= 58)
    for cote in (-1, 1):
        centre_x = milieu + cote * 10
        pierre |= (np.abs(np.hypot((X - centre_x) * 1.0, (Y - 62) * 1.2) - 9) < 1.2) & (Y < 62) & (Y > 50)
    pierre |= (np.abs(np.hypot(X - milieu, Y - 40) - 8) < 1.3)
    image[pierre & forme, :3] = PIERRE[1]
    image[cadre, :3] = PIERRE[2]
    image[forme & ~interieur(forme), :3] = CONTOUR
    image[forme, 3] = 255


def plan_vitraux(etape):
    # La nef vide : trois vitraux pleins de lune, leurs rayons qui tombent en biais à travers la brume.
    image = toile()
    horizon = HORIZON_NEF
    remplir(image, Y <= horizon, 0.03 + 0.08 * Y / horizon, PIERRE)
    for gauche in (0, 106, 214):
        # Les piliers entre les fenêtres, un peu plus clairs sur leur arête.
        pilier = (X >= gauche + 94 - 106 * (gauche == 0)) & (X < gauche + 106 - 106 * (gauche == 0)) & (Y <= horizon)
        remplir(image, pilier, 0.1, PIERRE)
    halo = np.zeros((HAUTEUR, LARGEUR))
    for milieu in (53, 160, 267):
        halo += np.exp(-((X - milieu) / 34) ** 2 - ((Y - 64) / 52) ** 2)
    voiler(image, halo * 0.9 * (Y <= horizon), [LUNE[0], LUNE[1]])
    for milieu in (53, 160, 267):
        dessiner_vitrail(image, milieu)
    sol(image, horizon, 160)
    # Les rayons de lune partent des vitraux et tombent en biais jusqu'aux dalles. La brume y respire, en boucle.
    souffle = math.sin(etape / 8 * 2 * math.pi)
    brume = nappes(54, 30, 96, 160, glissement=14 * souffle) * np.clip((Y - 80) / 30, 0, 1)
    rayons = np.zeros((HAUTEUR, LARGEUR))
    for milieu in (53, 160, 267):
        axe = milieu + (Y - 112) * 0.55
        rayons += (Y > 112) * np.clip(1 - np.abs(X - axe) / (12 + np.maximum(Y - 112, 0) * 0.2), 0, 1)
    voiler(image, rayons * (0.45 + 0.6 * brume), [LUNE[1], LUNE[2]])
    voiler(image, brume * (1 - rayons), [BRUME[2], BRUME[3]])
    return image


def plan_silhouette(etape):
    # Sa silhouette seule, sur fond transparent : une ombre noire cernée de lune, où seules ses veines brillent.
    # La brume qu'il soulève à ses pieds et les étincelles de sa lame voyagent avec lui.
    image = toile()
    silhouette, veines, clarte = reduire_sprite("aratyr.png", etape, 1, 256, SILHOUETTE_ECHELLE, (128, 232), SILHOUETTE_PIEDS)
    # À contre-jour, son armure reste dans l'ombre : on n'en devine les pièces qu'à de faibles écarts de noir.
    remplir(image, silhouette, 0.05 + 0.9 * clarte, NUIT)
    # La lune le cerne d'un fil de lumière, plus vif sur le haut de son heaume, de ses épaules et de sa cape.
    image[silhouette & ~interieur(silhouette), :3] = LUNE[2]
    dessus = silhouette & ~decaler(silhouette, 0, 1)
    image[dessus, :3] = LUNE[3]
    image[dessus & (Y < 90), :3] = LUNE[4]
    image[veines & silhouette, :3] = CHAOS[2]
    image[veines & interieur(veines), :3] = CHAOS[3]
    # Son œil, seul point vif dans l'ombre de son heaume.
    oeil = (SILHOUETTE_PIEDS[0] + round(24 * SILHOUETTE_ECHELLE), SILHOUETTE_PIEDS[1] + round(-141 * SILHOUETTE_ECHELLE))
    voiler(image, np.exp(-((X - oeil[0]) ** 2 + ((Y - oeil[1]) * 2) ** 2) / 6 ** 2) * 1.6, [CHAOS[1], CHAOS[3]])
    trait(image, [(oeil[0] - 1, oeil[1]), (oeil[0] + 2, oeil[1])], CHAOS[4])
    pixel(image, oeil[0], oeil[1], CHAOS[5])
    # La pointe de l'espadon traînée derrière lui crache des étincelles sur les dalles.
    pointe = (SILHOUETTE_PIEDS[0] - round(104 * SILHOUETTE_ECHELLE), SILHOUETTE_PIEDS[1] - 1)
    hasard = np.random.default_rng(80 + etape)
    for _ in range(16):
        angle = math.radians(hasard.uniform(-175, -125))
        distance = hasard.uniform(2, 36)
        debut = (pointe[0] + math.cos(angle) * distance, pointe[1] + math.sin(angle) * distance * 0.7)
        fin = (debut[0] + math.cos(angle) * 3, debut[1] + math.sin(angle) * 2)
        trait(image, [debut, fin], ETINCELLES[min(3, int(distance / 10))])
    # La brume roule autour de ses pieds.
    pieds = np.exp(-((X - SILHOUETTE_PIEDS[0] + 10) / 70) ** 2) * np.clip((Y - 148) / 10, 0, 1) * (Y < 178)
    voiler(image, nappes(55 + etape, 12, 154, 176) * 1.4 * pieds, [BRUME[3], BRUME[4]])
    return image


# ---------- Outils du déchaînement ----------

def feu(image, bases, hauteur, penche, etape, force=1.0):
    # Un feu du chaos tramé qui monte de chaque point de bases : des bouffées de plus en plus petites en s'élevant,
    # le plus vif au pied des flammes. penche décale le haut des flammes vers la droite (positif) ou la gauche.
    densite = np.zeros((HAUTEUR, LARGEUR))
    for numero, (x, y) in enumerate(bases):
        for rang in range(5):
            montee = rang / 4
            ondule = 3 * math.sin(numero * 2.3 + rang * 1.1 + etape / 8 * 2 * math.pi)
            centre_x = x + (penche + ondule) * montee
            centre_y = y - hauteur * montee
            rayon = max(1.5, hauteur * 0.22 * (1 - 0.6 * montee))
            densite += (1 - 0.7 * montee) * np.exp(-((X - centre_x) ** 2 + ((Y - centre_y) * 0.7) ** 2) / rayon ** 2)
    voiler(image, densite * force, [CHAOS[2], CHAOS[3], CHAOS[4], CHAOS[5]])


def aura(image, u, ecart, force, portee, etape):
    # Une lueur du chaos qui déborde d'un tranchant en langues irrégulières. u avance le long de la lame et ecart
    # est la distance au tranchant, hors de la lame. Les langues ondulent d'une image à l'autre.
    phase = etape / 8 * 2 * math.pi
    langues = 0.6 + 0.4 * np.sin(u * 0.21 + phase) * np.sin(u * 0.08 - phase * 2)
    voiler(image, force * np.exp(-(ecart / (portee * (0.5 + langues))) ** 2), [CHAOS[0], CHAOS[1], CHAOS[2], CHAOS[3]])


def debut_de_ligne(points, fraction):
    # Renvoie le début d'une ligne brisée, sur la fraction donnée de sa longueur : une fissure qui progresse.
    longueurs = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(points, points[1:])]
    reste = sum(longueurs) * fraction
    debut = [points[0]]
    for (a, b), longueur in zip(zip(points, points[1:]), longueurs):
        if reste >= longueur:
            debut.append(b)
            reste -= longueur
        else:
            part_faite = reste / max(longueur, 0.01)
            debut.append((a[0] + (b[0] - a[0]) * part_faite, a[1] + (b[1] - a[1]) * part_faite))
            break
    return debut


def bord_de_lame(graine, longueur, demi, croissance):
    # Le tranchant d'un côté de la lame du chaos, de la garde vers la pointe. Des éclats de cristal de tailles
    # inégales en dépassent, penchés vers la pointe. Le même tirage sert à chaque image : les éclats ne font que grandir.
    hasard = np.random.default_rng(graine)
    bord = [(0, demi)]
    avance = 0
    while True:
        avance += longueur * hasard.uniform(0.07, 0.13)
        if avance > longueur * 0.92:
            return bord
        largeur = demi * (1 - 0.6 * avance / longueur)
        eclat = demi * croissance * hasard.choice((0.08, 0.2, 0.45))
        bord.append((avance - longueur * 0.03, largeur * 0.9))
        bord.append((avance + eclat * 0.6, largeur + eclat))
        bord.append((avance + longueur * 0.02, largeur * 0.95))


def lame_du_chaos(image, garde, angle, longueur, demi, croissance, etape):
    # L'espadon devenu lame du chaos : un éclat de cristal noir hérissé d'éclats penchés vers la pointe,
    # fendu en son cœur d'une lumière violette, nimbé d'une lueur qui ondule.
    # garde est le pied de la lame, angle sa direction, demi sa demi-largeur au pied. croissance va de 0 à 1.
    # L'image peut avoir n'importe quelle taille : le jeu reprend cette lame, dessinée par outils/aratyr-abime.py.
    hauteur, largeur = image.shape[:2]
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    direction = (math.cos(angle), math.sin(angle))
    u = (x - garde[0]) * direction[0] + (y - garde[1]) * direction[1]
    v = -(x - garde[0]) * direction[1] + (y - garde[1]) * direction[0]
    ecart = np.maximum(np.abs(v) - demi * (1 - 0.6 * np.clip(u / longueur, 0, 1)), 0)
    aura(image, u, ecart, (0.6 + 1.4 * croissance) * (u > -4) * (u < longueur + demi), 6 + 14 * croissance, etape)
    pointe = (longueur + demi * 0.7, 0)
    clair = bord_de_lame(77, longueur, demi, croissance)
    sombre = bord_de_lame(78, longueur, demi, croissance)
    contour = le_long(garde, angle, [(a, -b) for a, b in clair] + [pointe] + [(a, b) for a, b in reversed(sombre)])
    piece(image, contour, LAME_CHAOS, 5)
    # La moitié tournée vers la lumière : du cristal violet, rayé de facettes qui partent du cœur.
    piece(image, le_long(garde, angle, [(a, -b * 0.85) for a, b in clair] + [pointe, (0, 0)]), CRISTAL[:5] + [CRISTAL[4]], 4)
    for numero in range(1, 8):
        a = longueur * numero / 8
        largeur = demi * (1 - 0.6 * a / longueur)
        trait(image, le_long(garde, angle, [(a, 0), (a + longueur / 14, -largeur * 0.8)]), CRISTAL[2])
        trait(image, le_long(garde, angle, [(a - longueur / 20, 0), (a + longueur / 20, largeur * 0.8)]), LAME_CHAOS[3])
    # La fente de lumière au cœur de la lame, qui zigzague jusqu'à la pointe.
    coeur = le_long(garde, angle, [(longueur * numero / 10, (2 if numero % 2 else -2) * croissance) for numero in range(11)])
    trait(image, coeur, CHAOS[2], 4)
    trait(image, coeur, CHAOS[4], 2)
    trait(image, coeur, CHAOS[5])


def geste_abat(image_coup):
    # Renvoie, pour une image de son coup vertical, la garde de son épée, l'angle de sa lame et son œil, dans la case.
    pose = pose_abat(image_coup)
    oeil = chevalier(pose, CASE_COUP)[2]
    return pose["epee"]["garde"], math.radians(pose["epee"]["angle"]), oeil


def placer_case(pieds, echelle, point):
    # Renvoie où tombe, dans le plan, un point d'une case de la planche des coups dont les pieds sont posés sur pieds.
    return (pieds[0] + (point[0] - COUP_PIEDS[0]) * echelle, pieds[1] + (point[1] - COUP_PIEDS[1]) * echelle)


def dessiner_aratyr_reduit(image, image_coup, echelle, pieds, teintes, clarte_max):
    # Pose Aratyr, tiré de la planche des coups et réduit, à contre-jour : son armure sombre, cernée de violet
    # sur le dessus là où la lame l'éclaire, ses veines et son œil allumés.
    silhouette, veines, clarte = reduire_sprite("aratyr-coups.png", image_coup, 1, CASE_COUP, echelle, COUP_PIEDS, pieds)
    remplir(image, silhouette, 0.06 + clarte_max * clarte, teintes)
    image[silhouette & ~interieur(silhouette), :3] = CONTOUR
    dessus = silhouette & (~decaler(silhouette, 0, 1) | ~decaler(silhouette, -1, 0))
    image[dessus, :3] = CHAOS[3]
    image[silhouette & ~decaler(silhouette, 1, 0) & ~dessus, :3] = CHAOS[1]
    image[veines & silhouette, :3] = CHAOS[3]
    image[veines & interieur(veines), :3] = CHAOS[4]
    oeil = placer_case(pieds, echelle, geste_abat(image_coup)[2])
    voiler(image, 1.6 * np.exp(-((X - oeil[0]) ** 2 + ((Y - oeil[1]) * 2) ** 2) / (2 + 4 * echelle) ** 2), [CHAOS[2], CHAOS[4]])
    pixel(image, oeil[0], oeil[1], CHAOS[5])


def reduire_sprite(fichier, colonne, ligne, largeur_case, echelle, pieds_case, pieds):
    # Lit une image d'une planche d'Aratyr et la réduit à l'échelle voulue, le point pieds_case de la case posé
    # sur le point pieds du plan. Renvoie sa silhouette, ses veines du chaos et la clarté de chaque pixel (de 0 à 1).
    planche = np.array(Image.open(DOSSIER / fichier).convert("RGBA"))
    case = planche[ligne * 256:(ligne + 1) * 256, colonne * largeur_case:(colonne + 1) * largeur_case]
    rouge, vert, bleu = (case[:, :, canal].astype(float) for canal in range(3))
    couvert = case[:, :, 3] > 0
    chaos = couvert & (bleu > 130) & (bleu > vert + 70) & (rouge > vert + 20)
    clarte = (rouge + vert + bleu) / (3 * 255) * couvert
    largeur, hauteur = round(largeur_case * echelle), round(256 * echelle)
    gauche = pieds[0] - round(pieds_case[0] * echelle)
    haut = pieds[1] - round(pieds_case[1] * echelle)
    # On ne garde que la partie de la case réduite qui tombe dans l'image.
    x0, y0 = max(0, gauche), max(0, haut)
    x1, y1 = min(LARGEUR, gauche + largeur), min(HAUTEUR, haut + hauteur)
    reduits = []
    for tableau in (couvert * 1.0, chaos * 1.0, clarte):
        # La réduction fait la moyenne des pixels de chaque bloc.
        reduit = np.array(Image.fromarray(tableau.astype(np.float32), "F").resize((largeur, hauteur), Image.BOX))
        grand = np.zeros((HAUTEUR, LARGEUR))
        grand[y0:y1, x0:x1] = reduit[y0 - haut:y1 - haut, x0 - gauche:x1 - gauche]
        reduits.append(grand)
    silhouette = reduits[0] > 0.5
    return silhouette, reduits[1] > 0.2, reduits[2] / np.maximum(reduits[0], 0.01)


# Les plans de l'épée géante reprennent la planche des coups : ses pieds y sont au point (192, 232) de chaque case.
COUP_PIEDS = (192, 232)


# ---------- Ligne 6 : la main et la lame ----------

# Jusqu'où les veines du chaos ont remonté la lame, de 0 (la garde) à 1 (au-delà du haut de l'image).
MONTEE_LAME = (0, 0.12, 0.28, 0.46, 0.64, 0.82, 1, 1)
GARDE_LAME = 84  # Ligne de la garde. La lame monte de là jusqu'en haut de l'image.
JOINTURES = 182  # Colonne des jointures du gantelet.


def demi_lame(y):
    # Demi-largeur de la lame à la ligne y : vue d'en dessous, elle s'affine en montant vers la pointe.
    return 12 + 16 * (y + 20) / (GARDE_LAME + 20)


def plan_lame(etape):
    # Vu d'en dessous, le long de l'espadon dressé : son gantelet serre la poignée, et les veines du chaos
    # remontent la lame depuis la garde. À la fin, la lame se fend, brûle et se hérisse de cristaux.
    image = toile()
    montee = MONTEE_LAME[etape]
    serre = (0.55, 0.6, 0.8, 1, 1, 1, 1, 1)[etape]
    remplir(image, Y >= 0, 0.06 + 0.1 * Y / HAUTEUR, NUIT)
    # La brume est aspirée vers la lame, des deux côtés à la fois.
    aspiration = nappes(70, 30, 0, 180, glissement=etape * 7) * (X < 160) + nappes(71, 30, 0, 180, glissement=-etape * 7) * (X >= 160)
    voiler(image, aspiration * 0.8, [BRUME[2], BRUME[3]])
    lueur = (0.4 + 1.1 * montee) * np.exp(-((X - 160) / (40 + 30 * montee)) ** 2) * np.clip((GARDE_LAME + 10 - Y) / 50, 0, 1)
    voiler(image, lueur, [CHAOS[0], CHAOS[1], CHAOS[2]])
    # La lame : sa moitié gauche prend la lumière, la droite reste dans l'ombre. Le creux du milieu les sépare.
    haut = -20
    piece(image, [(160 - demi_lame(GARDE_LAME), GARDE_LAME), (160 - demi_lame(haut), haut), (160, haut), (160, GARDE_LAME)], LAME, 6)
    piece(image, [(160, GARDE_LAME), (160, haut), (160 + demi_lame(haut), haut), (160 + demi_lame(GARDE_LAME), GARDE_LAME)],
          [nuancer(c, -44) for c in LAME], 6)
    # Le cœur corrompu de la lame : une bande de métal noirci aux bords déchiquetés.
    gauche, droite = [], []
    for numero, y in enumerate(range(GARDE_LAME - 4, haut - 1, -6)):
        ecart = 3 if numero % 2 else 0
        gauche.append((160 - demi_lame(y) * 0.5 - ecart, y))
        droite.append((160 + demi_lame(y) * 0.5 + 3 - ecart, y))
    piece(image, gauche + list(reversed(droite)), LAME_CHAOS, 4)
    if etape >= 4:
        # Le chaos déborde des tranchants.
        ecart = np.maximum(np.abs(X - 160) - demi_lame(Y), 0)
        aura(image, GARDE_LAME - Y, ecart, (1 + 0.5 * (etape >= 6)) * (Y < GARDE_LAME) * (ecart > 0), 8 + 6 * (etape >= 6), etape)
    # Les veines : le même tirage sert à chaque image, elles montent sans changer de chemin.
    limite = GARDE_LAME - montee * (GARDE_LAME + 30)
    hasard = np.random.default_rng(66)
    for numero in range(5):
        x = 160 + (numero - 2) * 6
        veine = [(x, GARDE_LAME - 2)]
        for y in range(GARDE_LAME - 10, -31, -9):
            bord = demi_lame(y) * 0.8
            x = min(160 + bord, max(160 - bord, x + hasard.uniform(-8, 8)))
            veine.append((x, y))
        visible = [point for point in veine if point[1] >= limite]
        if len(visible) >= 2:
            trait(image, visible, CHAOS[1], 3)
            trait(image, visible, CHAOS[4] if montee >= 1 else CHAOS[3])
            pixel(image, visible[-1][0], visible[-1][1], CHAOS[5])
    if etape >= 5:
        # La lame se fend : des fissures de lumière partent des veines vers les bords.
        for y in range(GARDE_LAME - 14, -10, -17):
            cote = 1 if y % 2 else -1
            fissure = [(160 + cote * 4, y), (160 + cote * demi_lame(y) * 0.5, y - 5), (160 + cote * demi_lame(y) * 0.9, y - 3)]
            trait(image, fissure, CHAOS[2], 3)
            trait(image, fissure, CHAOS[5])
    if etape >= 6:
        # Des cristaux percent les tranchants.
        for y, cote in ((66, -1), (48, 1), (30, -1), (14, 1)):
            x = 160 + cote * demi_lame(y)
            piece(image, [(x, y + 3), (x + cote * 16, y - 9), (x, y - 4)], CRISTAL, 2)
    dessiner_poing(image, serre, montee)
    # Des braises du chaos montent le long de la lame.
    hasard = np.random.default_rng(90 + etape)
    for _ in range(round(40 * montee)):
        pixel(image, 160 + hasard.uniform(-60, 60), hasard.uniform(0, GARDE_LAME), CHAOS[4] if hasard.uniform() < 0.3 else CHAOS[3])
    return image


def dessiner_poing(image, serre, montee):
    # La garde, puis le gantelet qui serre la poignée, l'index contre la garde et l'auriculaire en bas.
    # Les doigts passent devant la poignée puis s'enroulent derrière, comme dans le plan de la poigne,
    # et le pouce remonte en biais se poser contre la garde.
    piece(image, [(58, GARDE_LAME - 5), (72, GARDE_LAME), (248, GARDE_LAME), (262, GARDE_LAME - 5), (258, GARDE_LAME + 10),
                  (62, GARDE_LAME + 10)], ACIER, 4)
    trait(image, [(74, GARDE_LAME + 4), (246, GARDE_LAME + 4)], OR[2])
    piece(image, [(140, GARDE_LAME - 6), (180, GARDE_LAME - 6), (190, GARDE_LAME + 6), (180, GARDE_LAME + 19), (140, GARDE_LAME + 19),
                  (130, GARDE_LAME + 6)], ACIER, 5)
    piece(image, [(151, GARDE_LAME - 1), (168, GARDE_LAME - 2), (172, GARDE_LAME + 7), (160, GARDE_LAME + 15), (148, GARDE_LAME + 8)],
          CRISTAL, 3)
    pixel(image, 158, GARDE_LAME + 3, CHAOS[5] if montee > 0 else CHAOS[3])
    piece(image, [(147, GARDE_LAME + 18), (173, GARDE_LAME + 18), (173, 190), (147, 190)], CUIR, 4)
    main = toile()
    ouvert = 1 - serre
    # L'avant-bras : un cylindre d'acier qui sort de l'image à droite, clair en haut et cerclé d'anneaux.
    gauche = JOINTURES + 26
    canon = masque_polygone([(gauche, 100), (320, 80), (320, 196), (gauche, 170)], GROS_PLAN)
    haut_canon = 100 - (X - gauche) * 0.18
    bas_canon = 170 + (X - gauche) * 0.23
    remplir(main, canon, 0.75 - 0.6 * np.clip((Y - haut_canon) / (bas_canon - haut_canon), 0, 1), ACIER)
    main[canon & ~interieur(canon)] = CONTOUR + (255,)
    for anneau_x in (gauche + 34, gauche + 76):
        anneau = [(anneau_x + 6 * math.sin(t / 8 * math.pi), 100 - (anneau_x - gauche) * 0.18 + t / 8 * (70 + (anneau_x - gauche) * 0.41))
                  for t in range(9)]
        trait(main, anneau, ACIER[0], 2)
        trait(main, [(px - 2, py) for px, py in anneau], ACIER[4])
    trait(main, [(gauche + 2, 102), (gauche + 2, 168)], OR[3], 2)
    # Les doigts, de l'auriculaire en bas à l'index en haut, chacun dessiné par-dessus le précédent.
    doigts = ((157, 6.5, -0.2), (142, 7.5, -0.07), (127, 8, 0.06), (112, 8, 0.18))
    for milieu, epaisseur, eventail in doigts:
        angles = [
            math.pi + (0.1 - eventail) * ouvert - 0.08 * serre,
            math.pi + (0.2 - eventail) * ouvert - 0.15 * serre,
            math.pi + (0.1 - eventail) * ouvert - 0.5 * serre,
        ]
        dessiner_doigt(main, (JOINTURES, milieu), angles, [17, 14 - 4 * serre, 11], epaisseur, serre)
    # Le dos de la main, puis une plaque bombée et rivetée sur chaque jointure. Des cristaux ont poussé sur deux d'entre elles.
    piece(main, [(JOINTURES + 2, 102), (gauche, 98), (gauche + 8, 134), (gauche, 170), (JOINTURES + 4, 168)], ACIER, 8)
    trait(main, [(JOINTURES + 14, 104), (JOINTURES + 17, 136), (JOINTURES + 15, 164)], ACIER[5])
    if montee > 0:
        veine = [(300, 150), (gauche + 30, 132), (gauche + 4, 128), (JOINTURES + 16, 118), (JOINTURES + 4, 108)]
        trait(main, veine, CHAOS[1], 3)
        trait(main, veine, CHAOS[3] if montee < 0.6 else CHAOS[4])
    for numero, (milieu, _, _) in enumerate(doigts):
        piece(main, [(JOINTURES - 6, milieu - 8), (JOINTURES + 6, milieu - 9), (JOINTURES + 9, milieu), (JOINTURES + 6, milieu + 9),
                     (JOINTURES - 6, milieu + 8)], ACIER, 4)
        pixel(main, JOINTURES + 1, milieu, OR[4])
        if numero in (1, 2):
            piece(main, [(JOINTURES + 2, milieu - 5), (JOINTURES + 20, milieu - 20), (JOINTURES + 8, milieu)], CRISTAL, 3)
    # Le pouce part du haut de la main, passe au-dessus de l'index et remonte se poser contre la garde.
    dessiner_doigt(main, (JOINTURES - 2, 104), [math.pi + 0.25 + 0.3 * ouvert, math.pi + 0.08, math.pi], [20, 15, 0], 6.5, 0)
    superposer(image, main)
    forme = main[:, :, 3] > 0
    # La lame éclaire le dessus du gantelet.
    reflet = forme & ~decaler(forme, 0, 1)
    image[reflet, :3] = CHAOS[2] if montee < 0.6 else CHAOS[3]
    if serre >= 1 and montee < 0.3:
        # La poussière tombe du gantelet qui se resserre.
        for numero in range(6):
            pixel(image, 150 + numero * 12, 168 - numero % 3 * 4, PIERRE[4])


# ---------- Ligne 7 : l'œil embrasé ----------

# La colère monte d'image en image : les fissures s'étendent, les cristaux poussent, le feu sort des fentes.
COLERE = (0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1, 1)
# Les fissures qui partent de la brèche et courent sur le crâne, la visière et le gorgerin.
FISSURES_HEAUME = [
    [(222, 42), (232, 70), (226, 96), (240, 118), (236, 142)],
    [(206, 30), (186, 30), (170, 40), (150, 38), (134, 46)],
    [(242, 60), (262, 84), (258, 110), (272, 132)],
    [(178, 74), (184, 98), (174, 120), (182, 146), (172, 166)],
]
# Les grappes de cristaux qui percent l'armure : leur pied et la direction où elles poussent.
GRAPPES = [((178, 8), -2.1), ((246, 104), -0.5), ((156, 160), 2.4), ((280, 134), -0.1)]


def plan_oeil(etape):
    # Le gros plan du heaume, repris de l'apparition : la colère le fend, des cristaux le percent
    # et le feu du chaos jaillit de la fente de vue et des fentes de la visière.
    image = dessiner_gros_plan(5 + etape % 3)
    colere = COLERE[etape]
    for numero, fissure in enumerate(FISSURES_HEAUME):
        progres = np.clip((colere - numero * 0.12) / 0.5, 0, 1)
        if progres <= 0:
            continue
        ligne = debut_de_ligne(fissure, progres)
        trait(image, ligne, CHAOS[0], 4)
        trait(image, ligne, CHAOS[2], 2)
        trait(image, ligne, CHAOS[4] if colere > 0.6 else CHAOS[3])
    for numero, (pied, direction) in enumerate(GRAPPES):
        pousse = np.clip((colere - numero * 0.15) / 0.4, 0, 1)
        if pousse <= 0:
            continue
        for ecart, longueur in ((-0.5, 0.6), (0, 1), (0.45, 0.75)):
            taille = 30 * pousse * longueur
            eclat = le_long(pied, direction + ecart, [(0, -5), (taille * 0.4, -6), (taille, 0), (taille * 0.35, 5), (0, 5)])
            piece(image, eclat, CRISTAL, 3)
            trait(image, le_long(pied, direction + ecart, [(2, 0), (taille - 2, 0)]), CRISTAL[5])
    # Le feu sort de la fente de vue et monte en penchant vers l'arrière du heaume, plus haut près de l'œil.
    fente = [(x, np.interp(x, [px for px, _ in BANDEAU_BAS], [py for _, py in BANDEAU_BAS]) + 4) for x in range(110, 236, 9)]
    feu(image, fente, 12 + 26 * colere, 14, etape, 0.9 + 0.9 * colere)
    feu(image, [(OEIL[0], OEIL[1] + 2), (OEIL[0] + 6, OEIL[1] + 2)], 18 + 30 * colere, 16, etape, 1.6)
    visiere = [(128 + 16 * rang - 0.6 * rang * rang + 2, 88) for rang in range(9)]
    feu(image, visiere, 6 + 10 * colere, 4, etape, 0.6 + 0.6 * colere)
    allumer_oeil(image, 6)
    if etape == 6:
        # L'éclat de sa colère : des rais de lumière traversent l'image depuis l'œil.
        voiler(image, 2.2 * np.exp(-((X - OEIL[0]) ** 2 + ((Y - OEIL[1]) * 2) ** 2) / 26 ** 2), [CHAOS[2], CHAOS[3], CHAOS[4]])
        trait(image, [(OEIL[0] - 150, OEIL[1] + 2), (OEIL[0] + 170, OEIL[1] - 3)], CHAOS[3], 3)
        trait(image, [(OEIL[0] - 150, OEIL[1] + 2), (OEIL[0] + 170, OEIL[1] - 3)], CHAOS[5])
        trait(image, [(OEIL[0], OEIL[1] - 60), (OEIL[0], OEIL[1] + 60)], CHAOS[4])
    # Des braises s'envolent de la brèche et des flammes.
    hasard = np.random.default_rng(100 + etape)
    for _ in range(round(50 * colere)):
        x, y = hasard.uniform(100, 300), hasard.uniform(-4, 90)
        pixel(image, x, y, CHAOS[4] if hasard.uniform() < 0.35 else CHAOS[3])
    return image


# ---------- Ligne 8 : l'épée géante ----------

CROISSANCE = (0, 0.08, 0.2, 0.38, 0.6, 0.85, 1, 1)  # Taille de la lame du chaos, de l'espadon (0) à la lame immense (1).
GEANTE_ECHELLE = 0.42
GEANTE_PIEDS = (196, 158)


def dessiner_voute_geante(image, etape):
    # La voûte, tout en haut, vue de loin : des nervures en arc brisé qui se croisent dans le noir.
    # Quand la lame la crève, elle éclate autour de la pointe et la lune passe par le trou.
    for milieu in (60, 160, 260):
        for cote in (-1, 1):
            arc_voute = [(milieu + cote * 70 * (1 - t / 6) ** 0.7, 60 - 52 * (t / 6) ** 0.8) for t in range(7)]
            trait(image, arc_voute, PIERRE[3], 3)
            trait(image, [(x, y + 2) for x, y in arc_voute], PIERRE[0])
    if etape >= 6:
        trou = (128, 10)
        voiler(image, 2 * np.exp(-((X - trou[0]) ** 2 + (Y - trou[1]) ** 2) / 26 ** 2), [LUNE[1], LUNE[2], LUNE[3]])
        for angle in range(0, 360, 40):
            fin = (trou[0] + math.cos(math.radians(angle)) * 46, trou[1] + math.sin(math.radians(angle)) * 30)
            trait(image, [trou, ((trou[0] + fin[0]) / 2 + 4, (trou[1] + fin[1]) / 2 - 3), fin], CONTOUR, 2)


def plan_geante(etape):
    # De loin et du ras du sol : Aratyr lève l'espadon, le chaos s'y amasse et en fait une lame immense
    # qui crève la voûte. Il n'est plus qu'une silhouette sous elle, et des pierres tombent dans la lumière violette.
    image = toile()
    croissance = CROISSANCE[etape]
    horizon = 132
    nef(image, horizon)
    sol(image, horizon, 196)
    dessiner_voute_geante(image, etape)
    voiler(image, croissance * 1.3 * np.exp(-((X - GEANTE_PIEDS[0]) / 70) ** 2) * np.clip((Y - horizon) / 14, 0, 1), [CHAOS[1], CHAOS[2]])
    voiler(image, nappes(57, 26, 112, 175, glissement=etape * 6) * np.clip((Y - 112) / 20, 0, 1), [BRUME[3], BRUME[4]])
    garde, angle, _ = geste_abat(1)
    garde = placer_case(GEANTE_PIEDS, GEANTE_ECHELLE, garde)
    if croissance < 0.25:
        # Avant de changer, l'espadon s'enveloppe d'une fumée du chaos.
        axe = np.abs((X - garde[0]) * math.sin(angle) - (Y - garde[1]) * math.cos(angle))
        voiler(image, (0.8 + 3 * croissance) * np.exp(-(axe / 6) ** 2) * (Y < garde[1]) * (Y > garde[1] - 60), [CHAOS[1], CHAOS[2]])
    if croissance > 0:
        lame_du_chaos(image, garde, angle, 40 + 120 * croissance, 3 + 19 * croissance, croissance, etape)
    # Il se tient devant sa lame : ses mains couvrent la poignée.
    dessiner_aratyr_reduit(image, 1, GEANTE_ECHELLE, GEANTE_PIEDS, ACIER_CONTRE, 0.6 + 0.3 * croissance)
    if etape >= 3:
        # Des éclairs du chaos crépitent autour de la lame.
        hasard = np.random.default_rng(110 + etape)
        for _ in range(3):
            depart = le_long(garde, angle, [(hasard.uniform(20, 120 * croissance), 0)])[0]
            cote = hasard.choice((-1, 1))
            x, y = depart[0] + cote * (8 + 20 * croissance), depart[1]
            eclair = [(x, y)]
            for _ in range(4):
                x += cote * hasard.uniform(5, 12)
                y += hasard.uniform(-8, 8)
                eclair.append((x, y))
            trait(image, eclair, CHAOS[3], 2)
            trait(image, eclair, CHAOS[5])
    if etape >= 6:
        # La lame a crevé la voûte : des pierres tombent, éclairées par le chaos.
        hasard = np.random.default_rng(120)
        for _ in range(20):
            x = hasard.uniform(40, 260)
            y = hasard.uniform(-60, 20) + (etape - 5) * hasard.uniform(30, 50)
            taille = hasard.uniform(2, 6)
            piece(image, [(x, y), (x + taille, y - 1), (x + taille + 1, y + taille), (x - 1, y + taille * 0.8)], PIERRE, 1)
            pixel(image, x + 1, y, CHAOS[3])
    hasard = np.random.default_rng(130 + etape)
    for _ in range(round(30 * croissance)):
        pixel(image, hasard.uniform(110, 240), hasard.uniform(0, 150), CHAOS[4] if hasard.uniform() < 0.3 else CHAOS[3])
    return image


# ---------- Ligne 9 : le joueur minuscule ----------

# Le point de fuite de la nef, et l'endroit où le jeu pose les pieds du joueur, minuscule, au bout des dalles.
FUITE_EPAULE = (256, 108)
JOUEUR_EPAULE = (250, 128)
EPAULE_ECHELLE = 0.8
EPAULE_PIEDS = (84, 214)


def plan_epaule(etape):
    # Par-dessus son épaule : Aratyr tout proche, à contre-jour, sa lame du chaos tendue au-dessus de la nef,
    # et tout au bout des dalles, le joueur. Les huit images bouclent : le feu vacille et la brume glisse.
    image = toile()
    fuite_x, horizon = FUITE_EPAULE
    remplir(image, Y <= horizon, 0.03 + 0.08 * Y / horizon, PIERRE)
    for profondeur in (7, 5, 3.6, 2.6, 1.9, 1.4):
        for cote in (-1, 1):
            milieu = fuite_x + cote * 130 / profondeur
            pilier = (np.abs(X - milieu) < 11 / profondeur) & (Y <= horizon + 46 / profondeur)
            remplir(image, pilier, 0.05 + 0.12 / profondeur, PIERRE)
            image[pilier & (np.abs(X - milieu + 11 / profondeur) < 1), :3] = PIERRE[3]
    sol(image, horizon, fuite_x)
    # La lame éclaire la nef en violet, et la brume glisse sur les dalles.
    voiler(image, 1.2 * np.exp(-((X - 150) / 120) ** 2 - ((Y - 40) / 90) ** 2), [CHAOS[0], CHAOS[1]])
    voiler(image, 0.9 * np.exp(-((X - JOUEUR_EPAULE[0]) / 50) ** 2) * (Y > horizon), [CHAOS[1]])
    voiler(image, nappes(58, 26, 112, 176, glissement=etape * 4) * np.clip((Y - 110) / 20, 0, 1) * 0.9, [BRUME[2], BRUME[3]])
    # L'ombre du joueur sur les dalles.
    image[masque_ovale((JOUEUR_EPAULE[0], JOUEUR_EPAULE[1] + 1), 5, 1.5, GROS_PLAN), :3] = PIERRE[0]
    # Il est en garde : sa lame, pointée au-dessus de la nef, passe loin au-dessus du joueur.
    garde, angle, _ = geste_abat(0)
    lame_du_chaos(image, placer_case(EPAULE_PIEDS, EPAULE_ECHELLE, garde), angle, 230, 24, 1, etape)
    dessiner_aratyr_reduit(image, 0, EPAULE_ECHELLE, EPAULE_PIEDS, ACIER_CONTRE, 0.75)
    hasard = np.random.default_rng(140 + etape)
    for _ in range(30):
        pixel(image, hasard.uniform(60, 320), hasard.uniform(0, 110), CHAOS[4] if hasard.uniform() < 0.3 else CHAOS[3])
    return image


def dessiner_plans():
    # Assemble les plans, une ligne de huit images par plan.
    plans = [plan_pied, plan_racle, plan_poigne, plan_contre, plan_vitraux, plan_silhouette, plan_lame, plan_oeil, plan_geante, plan_epaule]
    planche = np.zeros((HAUTEUR * len(plans), LARGEUR * 8, 4), dtype=np.uint8)
    for ligne, dessiner in enumerate(plans):
        for etape in range(8):
            planche[ligne * HAUTEUR:(ligne + 1) * HAUTEUR, etape * LARGEUR:(etape + 1) * LARGEUR] = dessiner(etape)
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-plans.png", optimize=True)


if __name__ == "__main__":
    dessiner_plans()

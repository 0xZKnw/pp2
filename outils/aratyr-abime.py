# Dessine l'abîme où tombe le combat contre Aratyr du Chaos, après son déchaînement.
# Lancer depuis la racine du projet, après outils/cathedrale.py : python outils/aratyr-abime.py
# Le disque reprend le sol de la nef dans assets/images/cathedrale.png, et la lame géante vient d'outils/aratyr-plans.py.
# Le script réécrit trois images dans assets/images/ :
#   aratyr-disque.png       le disque de dalles arraché à la nef, avec sa tranche de maçonnerie et de roche
#   sol-abime.png           le vide sans fond autour du disque, répété à l'infini (256 × 256)
#   aratyr-lame-geante.png  la lame du chaos qu'il brandit dans le jeu : 4 images de 160 × 520 où sa lueur ondule
# Le jeu agrandit le disque et la lame deux fois : un pixel du dessin vaut 2 pixels à l'écran.
import importlib
import math

import numpy as np
from PIL import Image

from aratyr import BAYER, CHAOS, CONTOUR, DOSSIER

plans = importlib.import_module("aratyr-plans")  # Le nom du fichier contient un tiret : l'import classique ne le lit pas.

# Le disque est découpé dans le dessin de la cathédrale, autour du centre de l'arène.
DISQUE_CENTRE = (480, 400)
DISQUE_RAYONS = (290, 180)
TRANCHE = 150  # Profondeur de la roche sous le milieu du bord avant.
MARGE = 12
DISQUE_TAILLE = (2 * (DISQUE_RAYONS[0] + MARGE), 2 * DISQUE_RAYONS[1] + TRANCHE + 2 * MARGE)
# Centre du disque dans son image. js/boss/aratyr-abime.js en a besoin pour le poser.
CENTRE = (DISQUE_RAYONS[0] + MARGE, DISQUE_RAYONS[1] + MARGE)
MACONNERIE = [(22, 20, 29), (34, 31, 42), (46, 43, 56), (58, 53, 70)]
ROCHE = [(10, 8, 14), (17, 14, 23), (26, 22, 34), (36, 31, 46)]
LUEUR = [(40, 16, 66), (70, 30, 112), (112, 40, 176)]


def tramer(valeur, teintes):
    # Convertit une valeur entre 0 et 1 en teintes, en mêlant deux teintes voisines par une trame à leur frontière.
    hauteur, largeur = valeur.shape
    trame = np.tile(BAYER, (hauteur // 4 + 1, largeur // 4 + 1))[:hauteur, :largeur]
    rang = np.clip(valeur, 0, 0.999) * len(teintes)
    rangs = np.floor(rang) + ((rang % 1) > 0.5 + (trame - 0.5) * 0.6)
    return np.array(teintes, dtype=np.uint8)[np.clip(rangs.astype(int), 0, len(teintes) - 1)]


def bord_casse():
    # Renvoie le rayon du bord du disque, en part du rayon de l'ovale, pour 48 directions autour du centre.
    # Entre deux directions, le bord file en ligne droite : la pierre est cassée net, en angles.
    hasard = np.random.default_rng(12)
    rayons = 1 - hasard.uniform(0, 0.05, 48)
    # Trois gros morceaux sont partis avec la chute.
    for depart in (5, 19, 36):
        rayons[depart:depart + 3] -= hasard.uniform(0.06, 0.1, 3)
    return np.linspace(-math.pi, math.pi, 49)[:48], rayons


def chemin_fissure(depart, angle, longueur, graine):
    # Une fissure qui serpente : elle avance par pas de 5 pixels en tournant un peu à chaque pas.
    hasard = np.random.default_rng(graine)
    points = [depart]
    x, y = depart
    for _ in range(int(longueur / 5)):
        angle += hasard.uniform(-0.35, 0.35)
        x += math.cos(angle) * 5
        y += math.sin(angle) * 5 * 0.7
        points.append((x, y))
    return points


def dessiner_disque():
    # Le disque : les dalles de la nef découpées en rond, fendues de lumière violette, posées sur leur tranche.
    largeur, hauteur = DISQUE_TAILLE
    cathedrale = np.array(Image.open(DOSSIER / "cathedrale.png").convert("RGBA"))
    gauche, haut = DISQUE_CENTRE[0] - CENTRE[0], DISQUE_CENTRE[1] - CENTRE[1]
    sol = cathedrale[haut:haut + hauteur, gauche:gauche + largeur].copy()
    y, x = np.mgrid[0:hauteur, 0:largeur].astype(float)
    dx, dy = (x - CENTRE[0]) / DISQUE_RAYONS[0], (y - CENTRE[1]) / DISQUE_RAYONS[1]
    directions, rayons = bord_casse()
    limite = np.interp(np.arctan2(dy, dx), directions, rayons, period=2 * math.pi)
    dessus = np.hypot(dx, dy) < limite
    image = np.zeros((hauteur, largeur, 4), dtype=np.uint8)
    # La tranche : sous chaque colonne du bord avant, la dalle, puis la maçonnerie, puis la roche arrachée.
    bas_du_dessus = np.where(dessus.any(axis=0), hauteur - 1 - np.argmax(dessus[::-1], axis=0), -1)
    hasard = np.random.default_rng(5)
    profondeurs = np.convolve(hasard.uniform(0.6, 1.2, largeur + 8), np.ones(9) / 9, mode="valid")[:largeur]
    for colonne in range(largeur):
        bord = bas_du_dessus[colonne]
        if bord < 0:
            continue
        travers = (colonne - CENTRE[0]) / DISQUE_RAYONS[0]
        profondeur = 10 + (TRANCHE - 10) * max(0.0, 1 - travers ** 2) ** 0.8 * profondeurs[colonne]
        # Le bas de la roche se termine en pointes qui pendent.
        profondeur *= 1 - 0.18 * abs(math.sin(colonne * 0.31) * math.sin(colonne * 0.13))
        for ligne in range(bord - 2, min(hauteur, round(bord + profondeur))):
            descente = ligne - bord
            if descente < 6:
                couleur = MACONNERIE[3] if descente < 2 else MACONNERIE[2]
            elif descente < 34:
                # Trois rangs de moellons, décalés d'un rang à l'autre.
                rang = (descente - 6) // 9
                joint = (descente - 6) % 9 == 8 or (colonne + rang * 11) % 22 == 0
                couleur = MACONNERIE[0] if joint else MACONNERIE[1 + (colonne // 22 + rang) % 2]
            else:
                ombre = (descente - 34) / max(1.0, profondeur - 34)
                strate = 0.6 + 0.4 * math.sin(ligne * 0.5 + colonne * 0.05)
                couleur = ROCHE[max(0, min(3, int(3.4 - 2.6 * ombre * strate - (colonne * 7 + ligne * 3) % 5 * 0.1)))]
                # Le chaos qui monte du fond éclaire le bas de la roche.
                if ombre > 0.62 and BAYER[ligne % 4, colonne % 4] < (ombre - 0.62) * 2.2:
                    couleur = LUEUR[min(2, int((ombre - 0.62) * 6))]
            image[ligne, colonne] = couleur + (255,)
    # Le dessus : les dalles de la nef, un peu assombries vers le bord.
    eloignement = np.hypot(dx, dy) / limite
    sombre = np.clip((eloignement - 0.82) / 0.18, 0, 1) * 0.35
    image[dessus, :3] = (sol[dessus, :3] * (1 - sombre[dessus, None])).astype(np.uint8)
    image[dessus, 3] = 255
    # Le bord du dessus : une arête claire, puis la tranche de la dalle juste dessous.
    arete = dessus & ~plans.decaler(dessus, 0, 1)
    image[arete, :3] = MACONNERIE[3]
    # La trace de la grande taillade traverse le disque. Des fissures en partent, pleines de lumière violette.
    taillade = chemin_fissure((CENTRE[0] - 250, CENTRE[1] - 110), 0.42, 540, 30)
    fissures = [taillade]
    for numero, (rang, ecart) in enumerate(((20, -1.6), (40, 1.4), (62, -1.2), (80, 1.7))):
        x, y = taillade[rang]
        fissures.append(chemin_fissure((x, y), 0.42 + ecart, 70 + 30 * (numero % 2), 31 + numero))
    calque = np.zeros_like(image)
    for numero, fissure in enumerate(fissures):
        epaisseur = 3 if numero == 0 else 1
        plans.trait(calque, fissure, CHAOS[0], epaisseur + 2)
        plans.trait(calque, fissure, CHAOS[2], epaisseur)
        plans.trait(calque, fissure[: len(fissure) * 2 // 3], CHAOS[4])
    # Les fissures ne marquent que le dessus du disque.
    fendu = (calque[:, :, 3] > 0) & dessus
    image[fendu] = calque[fendu]
    peint = image[:, :, 3] > 0
    contour = peint & ~plans.interieur(peint)
    image[contour] = CONTOUR + (255,)
    Image.fromarray(image, "RGBA").save(DOSSIER / "aratyr-disque.png", optimize=True)


def dessiner_vide():
    # Le vide sous le disque : un noir violet où dérivent des nappes de chaos et quelques braises lointaines.
    # Les nappes sont faites de sinus dont la période divise 256 : l'image se raccorde à elle-même de tous côtés.
    taille = 256
    y, x = np.mgrid[0:taille, 0:taille].astype(float)
    tour = 2 * math.pi / taille
    nappe = (np.sin(x * tour * 2 + np.sin(y * tour * 3) * 1.5) + np.sin(y * tour * 2 + np.sin(x * tour * 1) * 2)
             + 0.5 * np.sin((x + y) * tour * 5)) / 2.5
    valeur = np.clip(0.18 + 0.22 * nappe, 0, 1)
    image = tramer(valeur, [(4, 3, 7), (8, 5, 13), (14, 8, 22), (22, 12, 34)])
    hasard = np.random.default_rng(9)
    for _ in range(90):
        px, py = hasard.integers(0, taille, 2)
        image[py, px] = (34, 18, 52) if hasard.uniform() < 0.8 else (84, 40, 130)
    for _ in range(6):
        px, py = hasard.integers(1, taille - 1, 2)
        image[py, px] = (170, 110, 230)
        for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            image[py + ey, px + ex] = (70, 32, 110)
    Image.fromarray(image, "RGB").save(DOSSIER / "sol-abime.png", optimize=True)


def dessiner_lame_geante():
    # La lame du chaos du jeu, pointe en haut : la garde est au point (80, 506) de chaque case.
    # Ses quatre images suivent la lueur qui ondule autour d'elle.
    largeur, hauteur = 160, 520
    planche = np.zeros((hauteur, largeur * 4, 4), dtype=np.uint8)
    for numero in range(4):
        case = np.zeros((hauteur, largeur, 4), dtype=np.uint8)
        plans.lame_du_chaos(case, (80, 506), -math.pi / 2, 440, 30, 1, numero * 2)
        planche[:, numero * largeur:(numero + 1) * largeur] = case
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-lame-geante.png", optimize=True)


if __name__ == "__main__":
    dessiner_disque()
    dessiner_vide()
    dessiner_lame_geante()
    print("Images écrites dans", DOSSIER)

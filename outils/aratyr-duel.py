# Dessine le duel final contre Aratyr démonisé : sa ruée, ses parades bloquées, ses deux fins,
# son espadon seul, les touches à presser et le halo du chaos.
# Lancer depuis la racine du projet, après outils/aratyr.py et outils/aratyr-demon.py : python outils/aratyr-duel.py
# Le script réécrit quatre images dans assets/images/ :
#   aratyr-duel.png      ses poses de duel (cases de 384 × 256, une ligne de 8 images par geste) :
#                        ruée, duel, estoc (le joueur perd), fin (le joueur gagne)
#   aratyr-espadon.png   son espadon seul, couché, quand il s'envole puis retombe (144 × 48)
#   aratyr-touches.png   les quatre flèches à presser, chacune en attente, réussie ou ratée (cases de 36 × 36)
#   aratyr-espace.png    la barre d'espace du bras de fer : en attente, enfoncée, réussie, ratée (cases de 72 × 36)
#   aratyr-halo.png      le halo du chaos qui jaillit du joueur vaincu, quatre images (cases de 192 × 192)
# Dans le duel, les pieds du joueur sont à 105 pixels de dessin devant ceux d'Aratyr (210 pixels du jeu).
# Ses poses bloquées passent par les points de contact de DUEL_CONTACTS, là où le joueur tient sa lame.
import importlib
import math

import numpy as np
from PIL import Image

from aratyr import (CASE, CASE_COUP, CHAOS, CHEVILLE, CONTOUR, CRISTAL, DOSSIER, LAME_CHAOS, OR, SOL, chevalier,
                    dessiner_epee, superposer)

# Le nom du fichier contient un tiret : il faut importlib pour le charger.
demon_outils = importlib.import_module("aratyr-demon")
demon = demon_outils.demon
corps = demon_outils.corps
a_cote = demon_outils.a_cote

CENTRE = CASE_COUP / 2  # Milieu de la case, sous les pieds d'Aratyr dans le jeu.
# Points de contact des lames, en pixels de dessin dans la case. js/boss/aratyr-duel.js en a besoin.
DUEL_CONTACTS = {"haut": (264, 187), "bas": (281, 222), "avant": (272, 202)}


def vers_garde(contact, angle, distance):
    # Place la garde de l'espadon pour que sa lame passe par le point de contact, à la distance voulue de la garde.
    direction = math.radians(angle)
    return (contact[0] - math.cos(direction) * distance, contact[1] - math.sin(direction) * distance)


def pose_libre(bassin, penche, tete, proche, loin, mains, i, coudes=((-0.4, 1), (-0.4, 1)), vent=4, envol=0, oeil=True):
    # Une pose sans espadon dans la main : ses deux mains sont placées à la main.
    return {
        "bassin": bassin, "penche": penche, "tete": tete, "pied_proche": proche, "pied_loin": loin,
        "mains": {"proche": mains[0], "loin": mains[1]}, "coude_proche": coudes[0], "coude_loin": coudes[1],
        "vent": vent, "envol": envol, "phase": i * 0.8, "pouls": 0.8, "balancement": -penche * 0.15, "oeil": oeil,
    }


# ---------- Ruée : il fonce sur le joueur, croise ses lames sur sa garde et pèse de tout son poids ----------

def duel_ruee(i):
    # Images 0 à 3 : il court, penché, l'espadon traînant derrière lui. Image 4 : ses deux lames s'abattent en croix
    # sur la garde du joueur. Images 5 et 6 : il pèse dessus. Image 7 : il le repousse et recule d'un pas.
    if i < 4:
        foulee = (0, 1, 2, 3)[i]
        avance = (1, -1, 1, -1)[foulee]
        rebond = (0, 3, 0, 3)[foulee]
        bassin = (186, 168 + rebond)
        proche = (bassin[0] + 34 * avance, CHEVILLE - (0 if avance > 0 else 10))
        loin = (bassin[0] - 30 * avance, CHEVILLE - (10 if avance > 0 else 0))
        pose = corps(bassin, 30, 4, proche, loin, a_cote(bassin, -6, 6), 165, i, vent=14, envol=12)
        return demon(pose, (1, 0.45, 0.6 - 0.3 * (foulee % 2)), (a_cote(bassin, 34, -4), 15))
    if i < 7:
        pese = (0, 1, -1)[i - 4]
        bassin = (198 + pese, 171 + abs(pese))
        garde = vers_garde(DUEL_CONTACTS["haut"], 55, 78)
        pose = corps(bassin, 24 + pese, 12, (168, CHEVILLE), (228, CHEVILLE), garde, 55, i, coude=(0.2, 1), vent=8, envol=8 if i == 4 else 2)
        return demon(pose, (1, 1, -0.4 + 0.1 * pese), (a_cote(bassin, 32, -36), 62))
    bassin = (180, 166)
    pose = corps(bassin, -8, -6, (160, CHEVILLE), (212, CHEVILLE - 6), a_cote(bassin, 22, -40), -70, i, vent=2)
    return demon(pose, (1, 0.9, 0.35), (a_cote(bassin, 26, -12), 20))


# ---------- Duel : sa garde, ses coups bloqués par le joueur, son estoc et son recul sous la riposte ----------

def duel_duel(i):
    # 0 et 1 : garde basse, penché vers le joueur. 2 : coup d'en haut bloqué. 3 : fauche basse bloquée.
    # 4 : estoc bloqué. 5 : estoc qui transperce (le joueur n'a pas paré). 6 et 7 : il recule sous la riposte.
    if i < 2:
        bassin = (188, 168 + i)
        pose = corps(bassin, 16, 14 - 2 * i, (166, CHEVILLE), (214, CHEVILLE), (218, 150), 35, i)
        return demon(pose, (1, 0.8, 0.1 * i), (a_cote(bassin, -2, -40), -60))
    if i == 2:
        bassin = (196, 170)
        garde = vers_garde(DUEL_CONTACTS["haut"], 55, 78)
        pose = corps(bassin, 22, 10, (168, CHEVILLE), (226, CHEVILLE), garde, 55, i, coude=(0.2, 1), vent=10, envol=6)
        return demon(pose, (1, 0.85, -0.35), (a_cote(bassin, -4, -16), 175))
    if i == 3:
        bassin = (180, 198)
        garde = vers_garde(DUEL_CONTACTS["bas"], 12, 74)
        pose = corps(bassin, 42, 8, (140, CHEVILLE), (236, CHEVILLE), garde, 12, i, coude=(0.2, 1), vent=12, envol=6)
        return demon(pose, (1, 0.9, -0.3), (a_cote(bassin, -4, -28), 190))
    if i == 4:
        bassin = (172, 180)
        garde = vers_garde(DUEL_CONTACTS["avant"], 12, 85)
        pose = corps(bassin, 30, 6, (140, CHEVILLE), (222, CHEVILLE), garde, 12, i, coude=(0.2, 1), vent=10, envol=6)
        return demon(pose, (1, 0.85, -0.3), (a_cote(bassin, -12, -20), 185))
    if i == 5:
        bassin = (188, 186)
        garde = vers_garde((322, 214), 10, 112)
        pose = corps(bassin, 34, 6, (150, CHEVILLE), (240, CHEVILLE), garde, 10, i, coude=(0.2, 1), vent=14, envol=10)
        return demon(pose, (1, 0.9, -0.4), (a_cote(bassin, -6, -24), 190))
    recul = i - 6
    bassin = (180 + 4 * recul, 166)
    pose = corps(bassin, -14 + 6 * recul, -12 + 6 * recul, (160, CHEVILLE), (214, CHEVILLE - 4 * (1 - recul)),
                 a_cote(bassin, 16, -48), -120 + 20 * recul, i, coude=(-0.6, 0.4), vent=0)
    return demon(pose, (1, 1, 0.5 - 0.3 * recul), (a_cote(bassin, 30, -10), 20))


# ---------- Estoc : le joueur a perdu, Aratyr le transperce de son espadon ----------

def duel_estoc(i):
    # 0 : il ramène l'espadon loin en arrière, à l'horizontale. 1 : il le plonge dans le joueur agenouillé.
    # 2 à 5 : il le tient embroché, ailes grandes ouvertes. 6 : il arrache la lame. 7 : il revient en garde.
    if i == 0:
        bassin = (166, 172)
        pose = corps(bassin, -6, 8, (150, CHEVILLE), (208, CHEVILLE), a_cote(bassin, -4, -6), 6, i, coude=(-0.2, 1), vent=2)
        return demon(pose, (1, 0.7, 0.45), (a_cote(bassin, 30, -30), -40))
    if i < 6:
        souffle = (0, 0, 1, 0, -1)[i - 1]
        bassin = (186, 194 + souffle)
        garde = vers_garde((318, 220), 9, 112)
        pose = corps(bassin, 36, 10 - 2 * min(i - 1, 2), (150, CHEVILLE), (240, CHEVILLE), garde, 9, i, coude=(0.2, 1),
                     vent=14 if i == 1 else 6, envol=10 if i == 1 else 2)
        return demon(pose, (1, 1, (-0.45, -0.2, 0, 0.2, 0)[i - 1]), (a_cote(bassin, -6, -24), 190))
    if i == 6:
        bassin = (176, 178)
        pose = corps(bassin, 14, 6, (150, CHEVILLE), (222, CHEVILLE), a_cote(bassin, 10, 2), 8, i, coude=(-0.2, 1), vent=4)
        return demon(pose, (1, 0.9, 0.2), (a_cote(bassin, -6, -20), 200))
    return demon_outils.demoniser_coup(demon_outils.pose_balaye, demon_outils.GAUCHE_BALAYE)(7)


# ---------- Fin : dernier choc, l'espadon s'envole, puis retombe sur lui et le transperce ----------

# L'espadon planté à travers lui : garde au-dessus de ses épaules, pointe dans les dalles, juste devant ses genoux.
ESPADON_PLANTE = {"garde": (180, 92), "angle": 86, "enfoncee": SOL + 2}


def duel_fin(i):
    # 0 : il lève ses deux lames au-dessus de sa tête. 1 : il les abat sur le joueur, qui le repousse.
    # 2 : l'espadon lui échappe, sa lame du chaos se brise, il est rejeté en arrière. 3 : il titube, les yeux au ciel.
    # 4 : il tombe à genoux, la tête levée vers l'espadon. 5 : l'espadon le transperce. 6 et 7 : il s'affaisse, son œil s'éteint.
    if i == 0:
        bassin = (186, 161)
        pose = corps(bassin, -12, -8, (166, CHEVILLE), (214, CHEVILLE - 4), (194, 98), -162, i, coude=(-1, -0.4), vent=-2, envol=2)
        return demon(pose, (1, 1, 0.55), (a_cote(bassin, 8, -84), -110))
    if i == 1:
        bassin = (198, 172)
        garde = vers_garde(DUEL_CONTACTS["haut"], 55, 78)
        pose = corps(bassin, 26, 12, (166, CHEVILLE), (230, CHEVILLE), garde, 55, i, coude=(0.2, 1), vent=12, envol=12)
        return demon(pose, (1, 1, -0.45), (a_cote(bassin, 34, -34), 60))
    if i == 2:
        bassin = (176, 164)
        pose = pose_libre(bassin, -18, -16, (158, CHEVILLE), (206, CHEVILLE - 8),
                          (a_cote(bassin, -26, -70), a_cote(bassin, 34, -40)), i, ((-0.6, 0.2), (0.6, 0.2)), vent=-4, envol=8)
        return demon(pose, (1, 1, 0.6))
    if i == 3:
        bassin = (168, 170)
        pose = pose_libre(bassin, -8, -24, (150, CHEVILLE), (196, CHEVILLE), (a_cote(bassin, -14, -24), a_cote(bassin, 28, -20)), i)
        return demon(pose, (1, 0.8, 0.2))
    if i == 4:
        bassin = (172, 192)
        pose = pose_libre(bassin, -10, -30, (126, CHEVILLE), (214, CHEVILLE), (a_cote(bassin, 6, -10), a_cote(bassin, 24, -14)), i)
        return demon(pose, (1, 0.65, 0.1))
    affaisse = i - 5
    bassin = (172, 192 + 2 * affaisse)
    penche = (-6, 18, 20)[affaisse]
    tete = (-30, 30, 34)[affaisse]
    mains = (a_cote(bassin, -28, -22), a_cote(bassin, 36, -26)) if affaisse == 0 else (a_cote(bassin, 0, 2), a_cote(bassin, 26, 2))
    pose = pose_libre(bassin, penche, tete, (126, CHEVILLE), (214, CHEVILLE), mains, i, oeil=i < 7)
    return demon(pose, (1, (0.9, 0.4, 0.35)[affaisse], (0.5, -0.1, -0.15)[affaisse]))


def transpercer(toile, pose):
    # Dessine l'espadon planté à travers son torse : la garde dépasse de ses épaules, la lame disparaît dans son corps
    # puis ressort sous son ventre jusqu'aux dalles.
    calque = np.zeros_like(toile)
    epee = ESPADON_PLANTE
    direction = math.radians(epee["angle"])
    pommeau = (epee["garde"][0] - math.cos(direction) * 24, epee["garde"][1] - math.sin(direction) * 24)
    dessiner_epee(calque, pommeau, direction, epee["enfoncee"])
    # Entre ses épaules et le bas de son ventre, la lame est cachée là où son corps est peint.
    haut = round(pose["bassin"][1] - 44)
    bas = round(pose["bassin"][1] + 6)
    corps_peint = toile[haut:bas, :, 3] > 0
    calque[haut:bas][corps_peint] = 0
    superposer(toile, calque)


DUEL = [("ruee", duel_ruee), ("duel", duel_duel), ("estoc", duel_estoc), ("fin", duel_fin)]


def dessiner_planche_duel():
    # Assemble les quatre gestes du duel, une ligne de huit images par geste.
    planche = np.zeros((CASE * len(DUEL), CASE_COUP * 8, 4), dtype=np.uint8)
    for ligne, (geste, poser) in enumerate(DUEL):
        print("aratyr-duel.png", geste, "-> première image", ligne * 8)
        for i in range(8):
            print("  image", i)
            pose = poser(i)
            toile, pointe, oeil = chevalier(pose, CASE_COUP)
            if geste == "fin" and i >= 5:
                transpercer(toile, pose)
            planche[ligne * CASE:(ligne + 1) * CASE, i * CASE_COUP:(i + 1) * CASE_COUP] = toile
            # Les gros plans du duel visent son œil : js/boss/aratyr-duel.js reprend ces valeurs.
            print("    œil, en pixels du jeu depuis ses pieds :", round((oeil[0] - CENTRE) * 2), round((oeil[1] - SOL) * 2))
            if pointe is not None and (geste, i) in (("duel", 5), ("estoc", 1)):
                print("    pointe de l'espadon, en pixels du jeu depuis ses pieds :", round((pointe[0] - CENTRE) * 2), round((pointe[1] - SOL) * 2))
    Image.fromarray(planche, "RGBA").save(DOSSIER / "aratyr-duel.png", optimize=True)
    garde = ESPADON_PLANTE["garde"]
    print("espadon planté : garde en pixels du jeu depuis ses pieds :", round((garde[0] - CENTRE) * 2), round((garde[1] - SOL) * 2))
    for nom, contact in DUEL_CONTACTS.items():
        print("contact", nom, "en pixels du jeu depuis ses pieds :", round((contact[0] - CENTRE) * 2), round((contact[1] - SOL) * 2))


# ---------- Espadon seul ----------

def dessiner_espadon_seul():
    # L'espadon couché, pommeau à gauche, pour le faire tournoyer en l'air.
    toile = np.zeros((48, 144, 4), dtype=np.uint8)
    pointe = dessiner_epee(toile, (3, 24), 0.0)
    print("espadon seul : pommeau x = 3, garde x = 35, pointe x =", round(pointe[0]))
    Image.fromarray(toile, "RGBA").save(DOSSIER / "aratyr-espadon.png", optimize=True)


# ---------- Touches à presser ----------

TOUCHE = 36
# Couleurs de la touche selon son état : fond, bord clair, bord sombre, flèche.
ETATS_TOUCHE = {
    "attente": ((30, 12, 46), OR[4], OR[1], CHAOS[5]),
    "reussi": (OR[3], OR[5], OR[1], (255, 250, 236)),
    "rate": ((120, 18, 30), (236, 88, 96), (52, 6, 14), (40, 6, 12)),
}
# Flèche vers le haut, en pixels autour du centre de la touche. Les autres directions la font tourner.
FLECHE = [(0, -9), (8, -1), (3, -1), (3, 9), (-3, 9), (-3, -1), (-8, -1)]
DIRECTIONS = {"haut": 0, "bas": math.pi, "gauche": -math.pi / 2, "droite": math.pi / 2}


def dans_polygone(x, y, points):
    # Vrai si le point (x, y) est à l'intérieur du polygone, en comptant les bords croisés par une demi-droite.
    dedans = False
    for k in range(len(points)):
        x1, y1 = points[k]
        x2, y2 = points[(k + 1) % len(points)]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            dedans = not dedans
    return dedans


def dessiner_pave(toile, gauche, largeur, etat, haut=2):
    # Le pavé d'une touche de clavier vue de face, aux coins coupés : un bord clair en haut et un bord sombre en bas.
    # haut abaisse le dessus de la touche : une touche enfoncée est plus courte.
    fond, clair, sombre, _ = ETATS_TOUCHE[etat]
    for y in range(haut, TOUCHE - 2):
        for x in range(2, largeur - 2):
            coin = min(x - 2, largeur - 3 - x) + min(y - haut, TOUCHE - 3 - y)
            if coin < 3:
                continue
            couleur = fond
            if coin < 5 or x in (2, largeur - 3) or y in (haut, TOUCHE - 3):
                couleur = CONTOUR
            elif y < haut + 4:
                couleur = clair
            elif y > TOUCHE - 8:
                couleur = sombre
            toile[y, gauche + x] = (*couleur, 255)


def dessiner_touche(toile, gauche, etat, direction):
    # Une touche de clavier vue de face, avec sa flèche.
    couleur_fleche = ETATS_TOUCHE[etat][3]
    dessiner_pave(toile, gauche, TOUCHE, etat)
    angle = DIRECTIONS[direction]
    points = []
    for u, v in FLECHE:
        points.append((TOUCHE / 2 + u * math.cos(angle) - v * math.sin(angle), TOUCHE / 2 - 1 + u * math.sin(angle) + v * math.cos(angle)))
    for y in range(TOUCHE):
        for x in range(TOUCHE):
            if dans_polygone(x + 0.5, y + 0.5, points):
                toile[y, gauche + x] = (*couleur_fleche, 255)


def dessiner_touches():
    # Planche de douze touches : les quatre directions en attente, puis réussies, puis ratées.
    ordre = []
    for etat in ("attente", "reussi", "rate"):
        for direction in ("haut", "bas", "gauche", "droite"):
            ordre.append((etat, direction))
    toile = np.zeros((TOUCHE, TOUCHE * len(ordre), 4), dtype=np.uint8)
    for k, (etat, direction) in enumerate(ordre):
        dessiner_touche(toile, k * TOUCHE, etat, direction)
    Image.fromarray(toile, "RGBA").save(DOSSIER / "aratyr-touches.png", optimize=True)


ESPACE = 72  # Largeur de la barre d'espace, deux fois celle d'une flèche.


def dessiner_espace(toile, gauche, etat, enfoncee):
    # La barre d'espace : un pavé large marqué du signe de l'espace, un trait au fond d'un crochet.
    # Enfoncée, son dessus descend de 3 pixels et son signe aussi.
    descente = 3 if enfoncee else 0
    dessiner_pave(toile, gauche, ESPACE, etat, 2 + descente)
    couleur = ETATS_TOUCHE[etat][3]
    bas = TOUCHE // 2 + 4 + descente
    for x in range(ESPACE // 2 - 13, ESPACE // 2 + 13):
        for y in range(bas - 2, bas + 1):
            toile[y, gauche + x] = (*couleur, 255)
    for x in (ESPACE // 2 - 13, ESPACE // 2 - 12, ESPACE // 2 - 11, ESPACE // 2 + 10, ESPACE // 2 + 11, ESPACE // 2 + 12):
        for y in range(bas - 7, bas):
            toile[y, gauche + x] = (*couleur, 255)


def dessiner_espaces():
    # Planche de quatre barres d'espace : en attente, enfoncée, réussie, ratée.
    ordre = [("attente", False), ("attente", True), ("reussi", True), ("rate", False)]
    toile = np.zeros((TOUCHE, ESPACE * len(ordre), 4), dtype=np.uint8)
    for k, (etat, enfoncee) in enumerate(ordre):
        dessiner_espace(toile, k * ESPACE, etat, enfoncee)
    Image.fromarray(toile, "RGBA").save(DOSSIER / "aratyr-espace.png", optimize=True)


# ---------- Halo du chaos ----------

HALO = 192


def dessiner_halo(toile, gauche, image):
    # Une couronne de flammes du chaos : des langues qui jaillissent d'un anneau clair en tournoyant,
    # plus sombres vers leurs pointes, qui s'effilochent en pixels épars. Elles changent de longueur à chaque image.
    centre = HALO / 2
    graine = np.random.default_rng(7 + image)
    flammes = []
    for k in range(18):
        flammes.append(0.5 + 0.5 * graine.random() + 0.06 * image)
    tramage = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    for y in range(HALO):
        for x in range(HALO):
            dx, dy = x + 0.5 - centre, y + 0.5 - centre
            rayon = math.hypot(dx, dy)
            if rayon < 33:
                continue
            # Plus on s'éloigne de l'anneau, plus la flamme est tournée : elles semblent tourbillonner.
            angle = (math.atan2(dy, dx) - 0.5 * (rayon - 33) / 56) % (2 * math.pi)
            secteur = angle / (2 * math.pi) * 18
            k = int(secteur) % 18
            hauteur = flammes[k] * (1 - abs(secteur - int(secteur) - 0.5) * 2) ** 0.7
            bord = 40 + 52 * hauteur
            if rayon > bord:
                continue
            profondeur = (rayon - 33) / max(1, bord - 33)
            # Les pointes s'effilochent : un pixel sur deux, puis un sur quatre, disparaît.
            if profondeur > 0.8 and tramage[y % 4][x % 4] < 16 * (profondeur - 0.8) / 0.2:
                continue
            if rayon < 35:
                couleur = CONTOUR
            elif rayon < 39:
                couleur = CHAOS[5] if rayon < 37 else CHAOS[4]
            elif profondeur < 0.35:
                couleur = CRISTAL[4] if (x + 2 * y + image) % 9 else CHAOS[4]
            elif profondeur < 0.6:
                couleur = CRISTAL[3]
            elif profondeur < 0.82:
                couleur = LAME_CHAOS[3]
            else:
                couleur = CHAOS[1]
            toile[y, gauche + x] = (*couleur, 255)


def dessiner_halos():
    # Quatre images du halo, qui grandit et vacille.
    toile = np.zeros((HALO, HALO * 4, 4), dtype=np.uint8)
    for image in range(4):
        dessiner_halo(toile, image * HALO, image)
    Image.fromarray(toile, "RGBA").save(DOSSIER / "aratyr-halo.png", optimize=True)


if __name__ == "__main__":
    dessiner_planche_duel()
    dessiner_espadon_seul()
    dessiner_touches()
    dessiner_espaces()
    dessiner_halos()

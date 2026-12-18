# Dessine Aratyr démonisé, pour la deuxième phase du combat : des cornes ont percé son heaume, des ailes déchirées
# sortent de son dos et une lame du chaos est née dans sa main gauche.
# Lancer depuis la racine du projet, après outils/aratyr.py : python outils/aratyr-demon.py
# Le script réécrit trois images dans assets/images/ :
#   aratyr-demon.png        ses gestes, une ligne de 8 images par geste (cases de 256 × 256) :
#                           garde, marche, mue, envol, plongeon, lancer
#   aratyr-demon-coups.png  ses coups (cases de 384 × 256) : balayage, coup vertical, revers, croix, taille de la lame du chaos
#   aratyr-lame-chaos.png   la lame du chaos seule, quand il la lance (128 × 32)
# Les poses reprennent le corps d'outils/aratyr.py. Pour chaque image, ce script ajoute ses ailes (taille, ouverture
# et battement), ses cornes et la place de sa main gauche avec l'angle de la lame du chaos.
import math

import numpy as np
from PIL import Image

from aratyr import (CASE, CASE_COUP, CHEVILLE, DOSSIER, SOL, chevalier, dessiner_lame_chaos, pose_abat, pose_attente,
                    pose_balaye, pose_cri, pose_marche, pose_revers)


def demon(pose, ailes, lame=None, cornes=1.0):
    # Ajoute à une pose ses ailes, ses cornes et la lame du chaos. ailes = (taille, ouverture, battement).
    # lame = (main, angle) ou (main, angle, croissance, enfoncee). Un angle None montre la main vide.
    resultat = dict(pose)
    taille, ouverture, battement = ailes
    resultat["demon"] = {"taille": taille, "ouverture": ouverture, "battement": battement, "cornes": cornes}
    if lame:
        main, angle = lame[0], lame[1]
        resultat["lame2"] = {"main": main, "angle": angle}
        if len(lame) > 2:
            resultat["lame2"]["croissance"] = lame[2]
            resultat["lame2"]["enfoncee"] = lame[3]
    return resultat


def corps(bassin, penche, tete, proche, loin, garde, angle_epee, i, enfoncee=None, coude=(-0.4, 1), vent=4, envol=0):
    # Décrit une pose entière, comme les tableaux de réglages d'outils/aratyr.py.
    epee = {"garde": garde, "angle": angle_epee}
    if enfoncee is not None:
        epee["enfoncee"] = enfoncee
    return {
        "bassin": bassin, "penche": penche, "tete": tete, "pied_proche": proche, "pied_loin": loin, "epee": epee,
        "coude_proche": coude, "coude_loin": coude, "vent": vent, "envol": envol, "phase": i * 0.8,
        "pouls": 1 if i in (3, 4) else 0.6, "balancement": -penche * 0.15,
    }


def a_cote(bassin, dx, dy):
    # Un point placé par rapport au bassin.
    return (bassin[0] + dx, bassin[1] + dy)


# ---------- Gestes (cases de 256 × 256) ----------

def demon_attente(i):
    # Garde des deux lames : l'espadon dressé devant lui, la lame du chaos basse. Ses ailes respirent avec lui.
    pose = pose_attente(i)
    phase = i / 8 * 2 * math.pi
    souffle = math.sin(phase)
    return demon(pose, (1, 0.78 + 0.06 * souffle, 0.12 * souffle), (a_cote(pose["bassin"], 24, -2), 35 + 2 * souffle))


def demon_marche(i):
    # Il traîne l'espadon et balance la lame du chaos au rythme de ses pas. Ses ailes restent mi-closes.
    pose = pose_marche(i)
    phase = i / 8 * 2 * math.pi
    return demon(pose, (1, 0.7, 0.06 * math.sin(2 * phase)), (pose["mains"]["loin"], 28 + 6 * math.cos(phase)))


def demon_mue(i):
    # La mue : agenouillé, il se tient la tête pendant que les cornes percent son heaume, puis ses ailes jaillissent
    # de son dos et il se redresse en hurlant, la lame du chaos se formant dans sa main levée. Les images 6 et 7 bouclent.
    reglages = [
        # pose du cri, taille, ouverture et battement des ailes, cornes, croissance de la lame
        (2, 0, 0, 0, 0.2, 0), (3, 0.3, 0, 0, 0.45, 0), (3, 0.55, 0.05, 0.1, 0.7, 0), (3, 0.8, 0.25, 0.3, 0.9, 0),
        (4, 1, 0.75, 0.35, 1, 0.35), (5, 1, 1, 0.15, 1, 0.8), (6, 1, 1, 0.25, 1, 1), (7, 1, 1, 0.1, 1, 1),
    ]
    numero, taille, ouverture, battement, cornes, croissance = reglages[i]
    pose = pose_cri(numero)
    lame = None
    if croissance > 0:
        lame = (pose["mains"]["loin"], -50, croissance, None)
    return demon(pose, (taille, ouverture, battement), lame, cornes)


def demon_envol(i):
    # Il s'accroupit, ailes levées, bondit d'un coup d'ailes, puis vole sur place. Les images 4 à 7 bouclent.
    if i < 4:
        reglages = [
            # bassin, penche, tete, pied proche, pied loin, battement, ouverture
            ((126, 176), 16, 4, (108, CHEVILLE), (148, CHEVILLE), 0.55, 0.9),
            ((126, 182), 22, 6, (106, CHEVILLE), (150, CHEVILLE), 0.7, 0.9),
            ((126, 160), -4, -6, (118, CHEVILLE), (138, CHEVILLE - 4), -0.45, 1),
            ((126, 158), 2, -2, (112, CHEVILLE - 2), (134, CHEVILLE - 6), -0.1, 1),
        ]
        bassin, penche, tete, proche, loin, battement, ouverture = reglages[i]
    else:
        k = i - 4
        balance = (0, -2, 1, 2)[k]
        bassin = (126, 160 + balance)
        penche, tete = 6, 4
        proche, loin = (116, CHEVILLE - 2 + balance), (138, CHEVILLE - 5 + balance)
        battement = (0.55, 0.15, -0.45, 0.05)[k]
        ouverture = (0.95, 1, 0.9, 0.8)[k]
    pose = corps(bassin, penche, tete, proche, loin, a_cote(bassin, 16, 2), 120, i, vent=-4, envol=6)
    return demon(pose, (1, ouverture, battement), (a_cote(bassin, 20, 0), 70))


def demon_plonge(i):
    # Il plonge du ciel, les deux lames pointées vers le sol, s'écrase et les plante dans le disque,
    # reste un instant accroupi, ailes ouvertes, puis les arrache. La lame touche le sol à l'image 2.
    if i < 2:
        bassin = (126, 150 + 4 * i)
        pose = corps(bassin, 18, 18, (104, 205), (122, 200), a_cote(bassin, 20, 2), 95, i, vent=-10, envol=20)
        return demon(pose, (1, 0.45 - 0.15 * i, 0.75 + 0.1 * i), (a_cote(bassin, 8, 4), 85))
    if i < 6:
        souffle = (0, 1, 0, -1)[i - 2]
        bassin = (126, 186 + souffle)
        pose = corps(bassin, 28, 12, (100, CHEVILLE), (152, CHEVILLE), (176, 150), 80, i, SOL + 2, (0.2, 1), 10, 8 if i == 2 else 2)
        return demon(pose, (1, 1, (-0.35, -0.25, -0.2, -0.25)[i - 2]), ((156, 160), 95, 1, SOL + 2))
    if i == 6:
        bassin = (126, 178)
        pose = corps(bassin, 16, 6, (102, CHEVILLE), (150, CHEVILLE), (170, 140), 78, i, SOL + 2, (0.2, 1))
        return demon(pose, (1, 0.85, 0), ((152, 150), 92, 1, SOL + 2))
    return demon_attente(0)


def demon_lancer(i):
    # Il arme la lame du chaos loin derrière sa tête, la lance (image 3), attend la main ouverte,
    # puis la rattrape (image 6) et revient en garde.
    if i in (0, 7):
        return demon_attente(0 if i == 0 else 4)
    reglages = [
        # bassin, penche, tete, pied proche, pied loin, garde de l'espadon, son angle, main gauche, angle de la lame, battement
        ((124, 165), -6, 0, (112, CHEVILLE), (150, CHEVILLE), (24, -4), -20, (-14, -74), -160, 0.3),
        ((122, 166), -12, -4, (110, CHEVILLE), (152, CHEVILLE), (22, -2), -14, (-22, -70), -175, 0.45),
        ((130, 166), 18, 8, (110, CHEVILLE), (156, CHEVILLE), (26, -6), -10, (50, -40), None, -0.3),
        ((132, 168), 22, 10, (110, CHEVILLE), (158, CHEVILLE), (24, -4), -6, (44, -24), None, -0.15),
        ((126, 164), 8, -4, (112, CHEVILLE), (148, CHEVILLE), (22, -8), -30, (36, -52), None, 0.1),
        ((125, 163), 4, -6, (112, CHEVILLE), (148, CHEVILLE), (22, -8), -32, (30, -50), -70, 0.2),
    ]
    bassin, penche, tete, proche, loin, garde, angle_epee, main, angle_lame, battement = reglages[i - 1]
    pose = corps(bassin, penche, tete, proche, loin, a_cote(bassin, *garde), angle_epee, i)
    return demon(pose, (1, 0.85, battement), (a_cote(bassin, *main), angle_lame))


GESTES_DEMON = [("attente", demon_attente), ("marche", demon_marche), ("mue", demon_mue), ("envol", demon_envol),
                ("plonge", demon_plonge), ("lancer", demon_lancer)]


# ---------- Coups (cases de 384 × 256) ----------

# Pour chaque coup de la première phase, et chaque image : la main gauche par rapport au bassin, l'angle de la lame
# du chaos, puis le battement des ailes. Pendant l'élan, la main gauche passe devant pour l'équilibre.
# Pendant la frappe, elle part en arrière.
GAUCHE_BALAYE = [((24, -2), 35, 0), ((24, -12), 20, 0.25), ((24, -16), 10, 0.4), ((22, -14), 15, 0.3),
                 ((-2, -14), 165, -0.35), ((-4, -12), 170, -0.3), ((-2, -10), 160, -0.15), ((20, -4), 35, 0)]
GAUCHE_ABAT = [((24, -2), 35, 0), ((22, -12), 15, 0.3), ((20, -16), 5, 0.5), ((18, -18), 0, 0.55),
               ((-4, -16), 175, -0.4), ((-4, -16), 175, -0.35), ((-2, -14), 170, -0.3), ((10, -4), 60, -0.1)]
GAUCHE_REVERS = [((26, -8), 30, -0.1), ((28, -14), 20, -0.2), ((28, -14), 20, -0.25), ((24, -12), 25, -0.1),
                 ((-14, -14), 200, 0.4), ((-16, -16), 205, 0.5), ((-14, -14), 200, 0.35), ((22, -4), 35, 0.05)]


def demoniser_coup(poser, gauche):
    # Reprend un coup de la première phase : l'espadon dans la main droite, la lame du chaos dans la gauche.
    def poser_demon(i):
        # Dessine l'image i du coup, démonisée.
        pose = poser(i)
        main, angle, battement = gauche[i]
        return demon(pose, (1, 0.85, battement), (a_cote(pose["bassin"], *main), angle))
    return poser_demon


def demon_croix(i):
    # Croix du chaos : il lève ses deux lames, les croise au-dessus de sa tête, puis les abat en X devant lui.
    # Les deux lames tranchent à l'image 4.
    if i == 0:
        return demoniser_coup(pose_balaye, GAUCHE_BALAYE)(0)
    if i == 7:
        return demoniser_coup(pose_balaye, GAUCHE_BALAYE)(7)
    reglages = [
        # bassin, penche, tete, pied proche, pied loin, garde, angle de l'espadon, main gauche, angle de la lame, battement
        ((190, 164), -4, -2, (172, CHEVILLE), (212, CHEVILLE), (10, -84), -100, (14, -80), -75, 0.3),
        ((188, 163), -10, -8, (168, CHEVILLE), (212, CHEVILLE), (6, -86), -140, (12, -84), -40, 0.45),
        ((186, 162), -16, -12, (166, CHEVILLE), (214, CHEVILLE - 6), (2, -84), -155, (8, -84), -30, 0.55),
        ((204, 178), 28, 12, (160, CHEVILLE), (244, CHEVILLE), (46, -18), 30, (40, -30), 115, -0.4),
        ((205, 179), 30, 12, (160, CHEVILLE), (244, CHEVILLE), (50, -4), 40, (0, -16), 170, -0.35),
        ((204, 178), 28, 10, (160, CHEVILLE), (242, CHEVILLE), (48, -6), 38, (2, -16), 168, -0.25),
    ]
    bassin, penche, tete, proche, loin, garde, angle_epee, main, angle_lame, battement = reglages[i - 1]
    pose = corps(bassin, penche, tete, proche, loin, a_cote(bassin, *garde), angle_epee, i, envol=8 if i == 4 else 0)
    return demon(pose, (1, 0.9, battement), (a_cote(bassin, *main), angle_lame))


def demon_taille(i):
    # Taille de la lame du chaos : il l'arme au-dessus de son épaule, puis la rabat en se fendant vers l'avant.
    # La lame frappe à l'image 4. L'espadon reste bas, en arrière.
    if i == 0:
        return demoniser_coup(pose_balaye, GAUCHE_BALAYE)(0)
    if i == 7:
        return demoniser_coup(pose_balaye, GAUCHE_BALAYE)(7)
    reglages = [
        ((188, 165), -6, 2, (172, CHEVILLE), (210, CHEVILLE), (26, -6), 10, (-6, -66), -150, 0.3),
        ((186, 166), -12, 0, (166, CHEVILLE), (212, CHEVILLE), (24, -4), 14, (-10, -64), -170, 0.4),
        ((190, 168), 0, 4, (164, CHEVILLE), (220, CHEVILLE - 6), (22, -2), 20, (2, -70), -130, 0.35),
        ((204, 176), 24, 10, (162, CHEVILLE), (240, CHEVILLE), (-4, -4), 160, (46, -28), 20, -0.35),
        ((205, 177), 26, 12, (162, CHEVILLE), (240, CHEVILLE), (-4, -4), 162, (48, -16), 40, -0.3),
        ((203, 175), 22, 10, (164, CHEVILLE), (238, CHEVILLE), (-2, -4), 158, (42, -12), 45, -0.2),
    ]
    bassin, penche, tete, proche, loin, garde, angle_epee, main, angle_lame, battement = reglages[i - 1]
    pose = corps(bassin, penche, tete, proche, loin, a_cote(bassin, *garde), angle_epee, i, envol=8 if i == 4 else 0)
    return demon(pose, (1, 0.85, battement), (a_cote(bassin, *main), angle_lame))


COUPS_DEMON = [("balaye", demoniser_coup(pose_balaye, GAUCHE_BALAYE)), ("abat", demoniser_coup(pose_abat, GAUCHE_ABAT)),
               ("revers", demoniser_coup(pose_revers, GAUCHE_REVERS)), ("croix", demon_croix), ("taille", demon_taille)]


# ---------- Planches ----------

def dessiner_planche(gestes, largeur, nom):
    # Assemble des gestes, une ligne de huit images par geste, le corps toujours au milieu de sa case.
    planche = np.zeros((CASE * len(gestes), largeur * 8, 4), dtype=np.uint8)
    for ligne, (geste, poser) in enumerate(gestes):
        print(nom, geste, "-> première image", ligne * 8)
        for i in range(8):
            pose = poser(i)
            toile, _, _ = chevalier(pose, largeur)
            planche[ligne * CASE:(ligne + 1) * CASE, i * largeur:(i + 1) * largeur] = toile
            # Places dont le jeu a besoin, mesurées depuis le point entre les pieds.
            if (geste, i) in (("lancer", 3), ("lancer", 6), ("plonge", 2)):
                main = pose["lame2"]["main"]
                print("  image", i, ": main gauche", round(main[0] - largeur / 2), round(main[1] - SOL))
    Image.fromarray(planche, "RGBA").save(DOSSIER / nom, optimize=True)


def dessiner_lame_lancee():
    # La lame du chaos seule, couchée, pour la faire tournoyer quand il la lance.
    toile = np.zeros((32, 128, 4), dtype=np.uint8)
    pointe = dessiner_lame_chaos(toile, (16, 16), 0)
    print("lame lancée : du pommeau, x = 4, à la pointe, x =", round(pointe[0]))
    Image.fromarray(toile, "RGBA").save(DOSSIER / "aratyr-lame-chaos.png", optimize=True)


if __name__ == "__main__":
    dessiner_planche(GESTES_DEMON, CASE, "aratyr-demon.png")
    dessiner_planche(COUPS_DEMON, CASE_COUP, "aratyr-demon-coups.png")
    dessiner_lame_lancee()

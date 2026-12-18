# Calcule les sons d'Aratyr du Chaos, sans aucun enregistrement extérieur.
# Lancer depuis la racine du projet : python outils/aratyr-sons.py
# Le script n'a besoin que de numpy. Il réécrit dans assets/audio/ des fichiers WAV mono, 16 bits, 22 050 Hz :
#   aratyr-brume.wav   la brume du chaos envahit la cathédrale
#   aratyr-pas.wav     un pas lourd en armure, qui résonne sous la voûte
#   aratyr-cri.wav     le cri de ce qui vit sous l'armure : douleur, rage puis désespoir (phase 1)
#   aratyr-cri-demon.wav   le cri du démon, sa voix doublée de voix plus graves (phase 2)
#   aratyr-cri-fureur.wav  son dernier cri de fureur, court, avant le duel et pendant la tempête
#   aratyr-oeil.wav    son œil démoniaque s'allume
#   aratyr-racle.wav   la pointe de son épée racle les dalles
#   aratyr-poigne.wav  son gantelet se resserre sur la poignée
#   aratyr-taille.wav  son épée fend l'air
#   aratyr-fracas.wav  un choc qui brise les dalles : épée abattue, pilier ou bloc de la voûte qui tombe
#   aratyr-pilier.wav  la pierre d'un pilier tranché craque et gémit avant de tomber
# Chaque son est une somme d'ondes simples (sinus, bruit) que l'on filtre, puis que l'on fait résonner
# comme sous une voûte de pierre.
import wave
from pathlib import Path

import numpy as np

DOSSIER = Path(__file__).resolve().parent.parent / "assets" / "audio"
FREQUENCE = 22050
hasard = np.random.default_rng(5)  # Graine fixe : les sons restent les mêmes à chaque lancement.


def instants(duree):
    # Renvoie le temps, en secondes, de chaque échantillon d'un son de cette durée.
    return np.arange(int(duree * FREQUENCE)) / FREQUENCE


def bruit(duree):
    # Bruit blanc : toutes les fréquences à la fois, comme un souffle.
    return hasard.uniform(-1, 1, int(duree * FREQUENCE))


def filtrer(signal, bas=None, haut=None, pente=2):
    # Garde les fréquences au-dessus de bas et au-dessous de haut, en adoucissant la coupure.
    spectre = np.fft.rfft(signal)
    frequences = np.fft.rfftfreq(len(signal), 1 / FREQUENCE)
    gain = np.ones_like(frequences)
    if haut:
        gain /= np.sqrt(1 + (frequences / haut) ** (2 * pente))
    if bas:
        gain /= np.sqrt(1 + (bas / np.maximum(frequences, 1)) ** (2 * pente))
    return np.fft.irfft(spectre * gain, len(signal))


def oscillateur(frequence):
    # Sinus dont la fréquence peut changer à chaque échantillon.
    return np.sin(2 * np.pi * np.cumsum(frequence) / FREQUENCE)


def enveloppe(t, attaque, duree_totale, chute=None):
    # Monte en attaque secondes, puis redescend jusqu'au silence à la fin du son.
    montee = np.clip(t / attaque, 0, 1)
    if chute is None:
        descente = np.clip((duree_totale - t) / (duree_totale * 0.4), 0, 1)
    else:
        descente = np.exp(-np.maximum(0, t - attaque) / chute)
    return montee * descente


def voute(signal, duree=2.6, part=0.38):
    # Fait résonner le son comme sous une voûte : un écho diffus qui s'éteint lentement.
    t = instants(duree)
    reponse = filtrer(bruit(duree), haut=3200) * np.exp(-t / (duree / 5))
    reponse[0] = 0
    longueur = len(signal) + len(reponse)
    echo = np.fft.irfft(np.fft.rfft(signal, longueur) * np.fft.rfft(reponse, longueur), longueur)
    echo /= np.max(np.abs(echo)) or 1
    melange = np.zeros(longueur)
    melange[:len(signal)] += signal * (1 - part)
    melange += echo * part * np.max(np.abs(signal))
    return melange


def enregistrer(nom, signal, volume=0.9):
    # Normalise le son puis l'écrit en WAV 16 bits.
    signal = signal / (np.max(np.abs(signal)) or 1) * volume
    # Coupe la fin de l'écho, devenue inaudible.
    audible = np.nonzero(np.abs(signal) > 0.004)[0]
    signal = signal[:audible[-1] + 1]
    fin = np.clip(np.arange(len(signal))[::-1] / (FREQUENCE * 0.05), 0, 1)
    donnees = (signal * fin * 32767).astype("<i2")
    with wave.open(str(DOSSIER / (nom + ".wav")), "wb") as fichier:
        fichier.setnchannels(1)
        fichier.setsampwidth(2)
        fichier.setframerate(FREQUENCE)
        fichier.writeframes(donnees.tobytes())
    print(nom, round(len(signal) / FREQUENCE, 2), "s")


def son_brume():
    # Un grondement grave qui enfle, un vent qui siffle et un accord dissonant qui tremble.
    duree = 3.6
    t = instants(duree)
    monte = np.clip(t / 2.6, 0, 1) ** 1.5
    grave = sum(oscillateur(np.full_like(t, f)) for f in (41, 41.6, 61.7)) * monte
    # Le vent sourd laisse peu à peu place à un vent qui siffle.
    souffle = bruit(duree)
    vent = filtrer(souffle, bas=300, haut=900) * (1 - monte) + filtrer(souffle, bas=500, haut=2700) * monte
    vent *= (0.3 + 0.7 * monte) * (1 + 0.4 * np.sin(t * 2.1))
    accord = sum(oscillateur(f * (1 + 0.006 * np.sin(t * 5.3 + i))) for i, f in enumerate((233, 247, 349, 370))) * monte * 0.18
    signal = (grave * 0.5 + vent * 1.6 + accord) * enveloppe(t, 0.4, duree)
    enregistrer("aratyr-brume", voute(signal, 2.8, 0.45), 0.8)


def son_pas():
    # Un choc sourd, le cliquetis des plaques d'armure, puis la pierre qui gronde sous la voûte.
    duree = 1.2
    t = instants(duree)
    choc = oscillateur(38 + 40 * np.exp(-t / 0.05)) * np.exp(-t / 0.22)
    impact = filtrer(bruit(duree), haut=420) * np.exp(-t / 0.05) * 2.5
    cliquetis = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((523, 0.18), (1187, 0.12), (1873, 0.09), (2711, 0.06))) * 0.12
    cliquetis *= (t > 0.03)
    grondement = filtrer(bruit(duree), haut=160) * np.exp(-t / 0.45) * 1.4
    signal = choc * 1.6 + impact + cliquetis + grondement
    enregistrer("aratyr-pas", voute(signal, 2.0, 0.32), 0.95)


# Les cris d'Aratyr : une voix calculée comme une vraie gorge.
# On fabrique d'abord le souffle qui fait vibrer les cordes vocales (la source), puis on le filtre
# par la gorge et la bouche, qui renforcent quelques bandes de fréquences selon la voyelle (les formants).
VOYELLES = {
    # Les cinq formants de chaque voyelle criée par une voix d'homme : fréquence et largeur, en hertz.
    "a": [(800, 90), (1250, 110), (2600, 160), (3400, 220), (4300, 300)],
    "e": [(650, 80), (1750, 110), (2650, 160), (3500, 220), (4300, 300)],
    "o": [(580, 80), (950, 100), (2500, 160), (3300, 220), (4200, 300)],
    "ou": [(380, 70), (800, 90), (2400, 160), (3300, 220), (4200, 300)],
}
# Taille des gorges d'Aratyr par rapport à celle d'un homme : sous l'armure, plus rien d'humain.
# Plus le nombre est petit, plus la gorge est grande et plus tous ses formants descendent.
GORGE_ARATYR = 0.72
GORGE_DEMON = 0.55


def courbe(t, points):
    # Relie des points (instant, valeur) par des droites, pour décrire comment une valeur change pendant le cri.
    instants_cles = [instant for instant, valeur in points]
    valeurs = [valeur for instant, valeur in points]
    return np.interp(t, instants_cles, valeurs)


def derive(duree, vitesse):
    # Une valeur qui dérive au hasard, plus ou moins vite, autour de zéro : l'irrégularité d'une vraie voix.
    lent = filtrer(bruit(duree), haut=vitesse)
    return lent / (np.std(lent) or 1)


def source_voix(t, hauteur, voix, souffle, rugosite):
    # Les cordes vocales laissent passer une bouffée d'air à chaque vibration, jamais deux fois tout à fait pareille.
    # voix : force de la vibration. souffle : air qui passe sans vibrer. rugosite : une vibration sur deux s'affaiblit,
    # ce qui ajoute une note une octave plus bas et rend la voix rauque.
    duree = len(t) / FREQUENCE
    hauteur = hauteur * (1 + 0.012 * derive(duree, 35))
    phase = np.cumsum(hauteur) / FREQUENCE
    vibration = np.floor(phase).astype(int)
    position = phase - vibration
    # Pendant une vibration, les cordes s'ouvrent doucement, se referment vite, puis restent fermées.
    debit = np.zeros_like(t)
    ouvre = position < 0.36
    ferme = (position >= 0.36) & (position < 0.52)
    debit[ouvre] = 0.5 * (1 - np.cos(np.pi * position[ouvre] / 0.36))
    debit[ferme] = np.cos(np.pi / 2 * (position[ferme] - 0.36) / 0.16)
    tirage = hasard.normal(size=vibration[-1] + 1)
    force = 1 + tirage[vibration] * (0.08 + 0.3 * rugosite)
    force *= 1 - 0.6 * rugosite * (vibration % 2)
    # Ce que l'oreille entend, c'est la variation du débit d'air.
    onde = np.diff(debit * force, prepend=0) * FREQUENCE / hauteur
    air = filtrer(bruit(duree), bas=1200) * (0.3 + debit * voix) * 2
    return onde * voix + air * souffle


def gorge_bouche(source, voyelles, gorge):
    # Filtre la source morceau par morceau : chaque formant de la voyelle du moment renforce sa bande de fréquences.
    # voyelles : liste de (instant, voyelle). gorge plus petit que 1 agrandit la gorge et baisse tous les formants.
    taille, pas = 1024, 256
    fenetre = np.hanning(taille)
    signal = np.concatenate([np.zeros(taille), source, np.zeros(taille)])
    frequences = np.fft.rfftfreq(taille, 1 / FREQUENCE)
    sortie = np.zeros(len(signal))
    poids = np.zeros(len(signal))
    instants_cles = [instant for instant, nom in voyelles]
    for debut in range(0, len(signal) - taille, pas):
        milieu = (debut - taille / 2) / FREQUENCE
        gain = np.ones_like(frequences)
        for rang in range(5):
            centre = np.interp(milieu, instants_cles, [VOYELLES[nom][rang][0] for instant, nom in voyelles]) * gorge
            largeur = np.interp(milieu, instants_cles, [VOYELLES[nom][rang][1] for instant, nom in voyelles])
            gain *= centre ** 2 / np.sqrt((centre ** 2 - frequences ** 2) ** 2 + (frequences * largeur) ** 2)
        # La bouche grande ouverte laisse passer les aigus : sans eux, le cri semblerait crié derrière un mur.
        gain *= 1 + (frequences / 1800) ** 2
        morceau = np.fft.irfft(np.fft.rfft(signal[debut:debut + taille] * fenetre) * gain, taille)
        sortie[debut:debut + taille] += morceau * fenetre
        poids[debut:debut + taille] += fenetre ** 2
    sortie /= np.maximum(poids, 1e-3)
    return sortie[taille:taille + len(source)]


def hurlement(t, hauteur, voix, souffle, rugosite, force, voyelles, gorge):
    # Une voix qui hurle : la source force jusqu'à se déchirer (saturation), puis passe par la gorge et la bouche.
    source = source_voix(t, hauteur, voix, souffle, rugosite)
    source /= np.max(np.abs(source)) or 1
    pousse = 1 + 6 * force
    source = np.tanh(source * pousse) / np.tanh(pousse)
    # Le râpement d'une gorge qui force : un bruit d'air aigu qui vibre au rythme de la voix, d'autant plus fort que le cri force.
    # Il naît avec la voix et passe avec elle par la bouche, qui lui donne la couleur de la voyelle.
    rape = filtrer(bruit(len(t) / FREQUENCE) * np.abs(source), bas=1500 * gorge)
    rape /= np.max(np.abs(rape)) or 1
    source += rape * 2.5 * force
    signal = gorge_bouche(source, voyelles, gorge)
    return signal / (np.max(np.abs(signal)) or 1)


def tasser(signal, part=0.6):
    # Rapproche les passages faibles des passages forts : le cri garde sa puissance d'un bout à l'autre.
    # Puis arrondit les crêtes, qui dépassaient seules : tout le cri peut alors être enregistré plus fort.
    niveau = np.sqrt(np.clip(filtrer(signal ** 2, haut=10), 0, None))
    niveau = np.maximum(niveau / (np.max(niveau) or 1), 0.08)
    signal = signal / niveau ** part
    return np.tanh(signal / (np.max(np.abs(signal)) or 1) * 2.5)


def decaler(signal, secondes):
    # Retarde un son de quelques millisecondes, en gardant sa longueur.
    retard = int(secondes * FREQUENCE)
    return np.concatenate([np.zeros(retard), signal[:len(signal) - retard]])


def son_cri():
    # Le cri de ce qui hurle sous l'armure du chevalier et n'a plus rien d'humain : une gorge immense inspire en râlant,
    # hurle de douleur, monte en rage, se déchire en rugissement, puis retombe en sanglots caverneux.
    duree = 3.9
    t = instants(duree)
    hauteur = courbe(t, [(0, 55), (0.32, 62), (0.42, 118), (0.52, 104), (0.62, 86), (1.0, 112), (1.6, 136), (1.94, 145),
                         (2.15, 128), (2.5, 122), (3.0, 92), (3.5, 68), (3.9, 55)])
    # Sa hauteur tremble sans régularité : un tremblement régulier ferait chanter le cri.
    hauteur *= 1 + 0.04 * derive(duree, 6) * np.clip((t - 0.8) / 0.6, 0, 1)
    # Il inspire en râlant, puis sa voix se coupe trois fois à la fin : les sanglots.
    voix = courbe(t, [(0, 0), (0.08, 0.35), (0.3, 0.35), (0.34, 1), (2.6, 1), (2.75, 0.85), (2.8, 0.1), (2.92, 0.1), (2.97, 0.8),
                      (3.08, 0.8), (3.12, 0.1), (3.22, 0.1), (3.27, 0.7), (3.4, 0.6), (3.9, 0.3)])
    souffle = courbe(t, [(0, 0.2), (0.25, 0.9), (0.3, 0.9), (0.36, 0.25), (1.9, 0.3), (2.3, 0.3), (2.8, 0.7), (3.9, 0.8)])
    # Sa voix se déchire en rugissement entre 1,9 et 2,3 secondes.
    rugosite = courbe(t, [(0, 0.8), (0.3, 0.8), (0.36, 0.4), (0.5, 0.35), (0.58, 0.75), (0.72, 0.4), (1.6, 0.5), (1.9, 0.55),
                          (1.98, 0.95), (2.15, 0.9), (2.3, 0.5), (3.9, 0.7)])
    force = courbe(t, [(0, 0.3), (0.34, 0.4), (0.45, 0.9), (1.0, 0.8), (1.9, 1), (2.4, 0.9), (3.0, 0.5), (3.9, 0.3)])
    voyelles = [(0, "o"), (0.36, "a"), (0.56, "o"), (0.72, "a"), (2.3, "a"), (2.9, "o"), (3.5, "ou")]
    # Sa gorge immense, doublée d'un écho un peu décalé, et dessous une autre gorge, une octave plus bas.
    signal = hurlement(t, hauteur, voix, souffle, rugosite, force, voyelles, GORGE_ARATYR)
    signal += 0.5 * decaler(hurlement(t, hauteur * 1.01, voix, souffle, rugosite, force, voyelles, GORGE_ARATYR), 0.017)
    signal += 0.45 * hurlement(t, hauteur / 2, voix, souffle, np.clip(rugosite + 0.15, 0, 1), force, voyelles, GORGE_ARATYR * 0.9)
    volume = courbe(t, [(0, 0.25), (0.3, 0.45), (0.38, 0.9), (1.9, 1), (2.6, 0.8), (3.9, 0.3)])
    # Les sanglots sont creusés après le tassement, qui sinon remplirait les silences entre eux.
    sanglots = courbe(t, [(0, 1), (2.75, 1), (2.8, 0.15), (2.92, 0.15), (2.97, 1), (3.08, 1), (3.12, 0.15), (3.22, 0.15),
                          (3.27, 1), (3.9, 1)])
    signal = tasser(signal) * volume * sanglots
    enregistrer("aratyr-cri", voute(signal, 3.0, 0.4), 0.95)


def son_cri_demon():
    # Le cri du démon : un grondement monte du fond de sa gorge, puis sa voix hurle, doublée d'une voix une octave
    # plus bas, rauque et grésillante, et d'une troisième, un triton plus bas, qui rend l'accord menaçant.
    # La voix d'une octave plus bas finit seule dans un râle.
    duree = 4.4
    t = instants(duree)
    hauteur = courbe(t, [(0, 60), (0.5, 68), (0.7, 105), (1.4, 125), (2.4, 135), (3.0, 120), (3.6, 88), (4.4, 62)])
    hauteur *= 1 + 0.035 * derive(duree, 5) * np.clip((t - 0.6) / 0.4, 0, 1)
    voyelles = [(0, "ou"), (0.55, "o"), (0.8, "a"), (3.0, "a"), (3.8, "o")]
    voix = courbe(t, [(0, 0), (0.55, 0), (0.62, 1), (3.0, 1), (3.5, 0.2), (4.4, 0)])
    souffle = courbe(t, [(0, 0.2), (4.4, 0.3)])
    rugosite = courbe(t, [(0, 0.45), (2.0, 0.55), (4.4, 0.6)])
    force = courbe(t, [(0, 0.5), (0.9, 1), (3.2, 0.9), (4.4, 0.5)])
    sa_voix = hurlement(t, hauteur, voix, souffle, rugosite, force, voyelles, GORGE_ARATYR)
    # Le triton : un écart de six demi-tons, qui sonne faux et inquiétant.
    triton = hurlement(t, hauteur * 2 ** (-6 / 12), voix, souffle, rugosite, force, voyelles, GORGE_ARATYR * 0.85)
    # La voix du démon : une octave plus bas, dans une gorge bien plus grande, éraillée à l'extrême.
    profonde = courbe(t, [(0, 0.2), (0.5, 0.6), (0.6, 1), (3.4, 1), (4.0, 0.7), (4.4, 0)])
    demon = hurlement(t, hauteur / 2, profonde, courbe(t, [(0, 0.5), (0.6, 0.25), (3.4, 0.3), (4.4, 0.7)]),
                      courbe(t, [(0, 0.7), (3.0, 0.6), (4.4, 0.85)]), np.ones_like(t), voyelles, GORGE_DEMON)
    # Le grésillement : sa voix se hache au rythme d'une note encore une octave plus bas.
    # La coupure est adoucie : franche, elle claquerait comme un défaut du fichier.
    hache = 0.5 + 0.5 * np.tanh(3 * np.sin(2 * np.pi * np.cumsum(hauteur / 4) / FREQUENCE))
    demon *= 1 - 0.35 * hache
    signal = sa_voix * 0.75 + triton * 0.45 + demon
    volume = courbe(t, [(0, 0.3), (0.55, 0.6), (0.7, 1), (3.2, 1), (4.0, 0.6), (4.4, 0.2)])
    signal = tasser(signal) * volume
    enregistrer("aratyr-cri-demon", voute(signal, 3.4, 0.45), 0.95)


def son_cri_fureur():
    # Le dernier cri, pure fureur : il éclate d'un coup, se tend une deuxième fois plus haut,
    # puis s'arrête net dans un râle. La voix du démon double toujours la sienne.
    duree = 1.9
    t = instants(duree)
    hauteur = courbe(t, [(0, 70), (0.06, 80), (0.16, 142), (0.7, 134), (0.85, 128), (1.0, 158), (1.4, 150), (1.6, 100), (1.9, 60)])
    hauteur *= 1 + 0.03 * derive(duree, 8)
    voyelles = [(0, "o"), (0.12, "a"), (0.9, "o"), (1.05, "a"), (1.5, "a"), (1.8, "o")]
    voix = courbe(t, [(0, 0.4), (0.08, 1), (1.55, 1), (1.65, 0.3), (1.9, 0)])
    souffle = courbe(t, [(0, 0.3), (0.1, 0.15), (1.5, 0.2), (1.7, 0.8), (1.9, 0.5)])
    rugosite = courbe(t, [(0, 0.85), (0.14, 0.5), (0.9, 0.45), (1.0, 0.7), (1.5, 0.55), (1.65, 0.9), (1.9, 0.9)])
    force = courbe(t, [(0, 0.8), (0.15, 1), (1.6, 1), (1.9, 0.6)])
    signal = hurlement(t, hauteur, voix, souffle, rugosite, force, voyelles, GORGE_ARATYR)
    signal += 0.55 * decaler(hurlement(t, hauteur * 0.99, voix, souffle, rugosite, force, voyelles, GORGE_ARATYR), 0.013)
    demon = hurlement(t, hauteur / 2, voix, souffle, np.clip(rugosite + 0.15, 0, 1), np.ones_like(t), voyelles, GORGE_DEMON)
    signal += 0.8 * demon
    # Il éclate d'un coup, mais en 15 millisecondes : un départ instantané claquerait comme un clic.
    volume = courbe(t, [(0, 0), (0.015, 0.5), (0.1, 1), (1.55, 1), (1.7, 0.5), (1.9, 0.2)])
    signal = tasser(signal, 0.5) * volume
    enregistrer("aratyr-cri-fureur", voute(signal, 2.2, 0.3), 0.95)


def son_oeil():
    # Une braise qui grésille, un éclat strident quand l'œil s'embrase, puis un bourdonnement grave.
    duree = 2.4
    t = instants(duree)
    eveil = np.clip(t / 0.62, 0, 1) ** 2
    chant = sum(oscillateur(f * (1 + eveil) * (1 + 0.01 * np.sin(t * 7 + f))) for f in (220, 331, 442.5)) * eveil * np.exp(-np.maximum(0, t - 0.62) / 0.7)
    gresil = filtrer(bruit(duree), bas=2500) * (hasard.random(len(t)) < 0.02 + 0.06 * eveil) * 2
    eclat = filtrer(bruit(duree), bas=3000, haut=7000) * np.exp(-np.maximum(0, t - 0.62) / 0.12) * (t > 0.62) * 1.5
    grave = oscillateur(np.full_like(t, 49)) * np.clip((t - 0.55) / 0.1, 0, 1) * np.exp(-np.maximum(0, t - 0.62) / 0.9) * 1.4
    signal = (chant * 0.4 + gresil * 0.3 + eclat + grave) * enveloppe(t, 0.05, duree)
    enregistrer("aratyr-oeil", voute(signal, 2.4, 0.35), 0.85)


def son_racle():
    # La pointe de l'épée traînée sur la pierre : un grincement granuleux, la lame qui chante et des étincelles qui claquent.
    duree = 1.3
    t = instants(duree)
    # Le grain : un bruit aigu dont la force saute sans cesse, au rythme des aspérités de la pierre.
    secousses = 0.5 + 0.5 * np.abs(filtrer(bruit(duree), haut=60)) * 8
    grincement = filtrer(bruit(duree), bas=1400, haut=5200) * np.clip(secousses, 0, 1.6)
    # La lame vibre comme une cloche fine, relancée à chaque accroc.
    accrocs = np.zeros_like(t)
    for debut in (0.0, 0.21, 0.37, 0.58, 0.8, 1.02):
        accrocs += np.exp(-np.maximum(0, t - debut) / 0.12) * (t >= debut)
    chant = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((1930, 1), (2870, 0.7), (4130, 0.45))) * accrocs * 0.3
    etincelles = filtrer(bruit(duree), bas=4000) * (hasard.random(len(t)) < 0.012) * 3
    frottement = filtrer(bruit(duree), haut=220) * 1.2
    signal = (grincement * 0.6 + chant + etincelles * 0.5 + frottement) * enveloppe(t, 0.04, duree)
    enregistrer("aratyr-racle", voute(signal, 1.8, 0.3), 0.8)


def son_poigne():
    # Le cuir qui grince sous les doigts, les plaques du gantelet qui claquent, puis le chaos qui crépite dans les cristaux.
    duree = 1.1
    t = instants(duree)
    # Un grincement : des petits à-coups de plus en plus rapprochés, comme une porte qu'on force.
    cadence = np.interp(t, [0, 0.45], [28, 85])
    accrocs = (np.sin(2 * np.pi * np.cumsum(cadence) / FREQUENCE) > 0.96) * (t < 0.48)
    cuir = filtrer(accrocs * 1.0 + bruit(duree) * 0.05 * (t < 0.48), bas=500, haut=2200) * 4
    plaques = np.zeros_like(t)
    for debut in (0.06, 0.24, 0.42):
        plaques += sum(np.sin(2 * np.pi * f * (t - debut)) * np.exp(-np.maximum(0, t - debut) / 0.05) for f in (1810, 2630, 3520)) * (t >= debut)
    crepitement = filtrer(bruit(duree), bas=2500) * (hasard.random(len(t)) < 0.05) * (t > 0.45) * np.exp(-np.maximum(0, t - 0.45) / 0.3) * 2
    grave = oscillateur(np.full_like(t, 70)) * np.clip((t - 0.4) / 0.08, 0, 1) * np.exp(-np.maximum(0, t - 0.48) / 0.35)
    signal = (cuir + plaques * 0.25 + crepitement * 0.6 + grave) * enveloppe(t, 0.01, duree)
    enregistrer("aratyr-poigne", voute(signal, 1.6, 0.3), 0.8)


def son_taille():
    # Le souffle d'une lame énorme : un sifflement qui descend vite, un grave qui pousse l'air et un tintement de métal.
    duree = 0.9
    t = instants(duree)
    elan = np.exp(-((t - 0.16) / 0.09) ** 2)
    souffle = bruit(duree)
    sifflement = filtrer(souffle, bas=700, haut=3000) * elan
    grave = filtrer(souffle, haut=260) * elan * 3
    poussee = oscillateur(np.interp(t, [0, 0.16, 0.5], [140, 70, 45])) * elan * 0.6
    tintement = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((2210, 1), (3170, 0.6))) * np.exp(-t / 0.2) * 0.06
    signal = (sifflement + grave + poussee + tintement) * enveloppe(t, 0.02, duree)
    enregistrer("aratyr-taille", voute(signal, 1.6, 0.25), 0.85)


def son_fracas():
    # Un coup sourd qui fait trembler le sol, la pierre qui éclate, puis des gravats qui retombent.
    duree = 2.0
    t = instants(duree)
    coup = oscillateur(np.interp(t, [0, 0.08, 0.6], [95, 48, 32])) * np.exp(-t / 0.35) * 1.8
    eclat = filtrer(bruit(duree), bas=600, haut=5200) * np.exp(-t / 0.06) * 2.2
    craquement = filtrer(bruit(duree), bas=300, haut=1800) * np.exp(-t / 0.25) * (hasard.random(len(t)) < 0.25) * 2
    # Les gravats : de petits chocs secs de plus en plus espacés et de plus en plus faibles.
    gravats = np.zeros_like(t)
    for instant in np.cumsum(hasard.uniform(0.03, 0.12, 14)) + 0.15:
        gravats += filtrer(bruit(duree), bas=900, haut=4000) * np.exp(-np.maximum(0, t - instant) / 0.015) * (t >= instant) * np.exp(-instant / 0.6)
    grondement = filtrer(bruit(duree), haut=120) * np.exp(-t / 0.7) * 3
    signal = (coup + eclat + craquement + gravats * 0.8 + grondement) * enveloppe(t, 0.004, duree)
    enregistrer("aratyr-fracas", voute(signal, 2.4, 0.35), 0.95)


def son_pilier():
    # La lame entre dans la pierre, le pilier craque en se penchant et gémit sur sa base.
    duree = 1.6
    t = instants(duree)
    entaille = filtrer(bruit(duree), bas=1500, haut=6000) * np.exp(-t / 0.05) * 1.5
    # Des craquements secs, de plus en plus serrés à mesure qu'il se penche.
    craquements = np.zeros_like(t)
    for instant in np.cumsum(np.linspace(0.16, 0.05, 12)) + 0.08:
        craquements += filtrer(bruit(duree), bas=400, haut=2600) * np.exp(-np.maximum(0, t - instant) / 0.02) * (t >= instant)
    gemissement = oscillateur(np.interp(t, [0, 0.4, 1.6], [60, 74, 52]) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t)))
    gemissement *= np.clip((t - 0.2) / 0.4, 0, 1) * 0.9
    signal = (entaille + craquements * 0.7 + gemissement) * enveloppe(t, 0.005, duree)
    enregistrer("aratyr-pilier", voute(signal, 2.0, 0.3), 0.85)


if __name__ == "__main__":
    son_brume()
    son_pas()
    # L'ancien cri tirait ici deux bruits de 3,8 secondes et l'écho d'une voûte de 3 secondes.
    # On saute ces nombres au hasard : les sons suivants restent identiques à ceux déjà validés.
    hasard.uniform(-1, 1, int(3.8 * FREQUENCE) * 2 + int(3.0 * FREQUENCE))
    son_oeil()
    son_racle()
    son_poigne()
    son_taille()
    son_fracas()
    son_pilier()
    # Les cris viennent en dernier : on peut les retoucher sans changer le bruit tiré au hasard pour les autres sons.
    son_cri()
    son_cri_demon()
    son_cri_fureur()

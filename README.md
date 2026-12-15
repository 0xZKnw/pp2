# Survécrasement

Projet universitaire n° 19 · Groupe V · Université de Montpellier

Survécrasement est un projet de jeu de survie en 2D inspiré de *Vampire Survivors*. L’objectif est de survivre le plus longtemps possible face à des vagues d’ennemis. Le jeu doit fonctionner directement dans un navigateur.

Nous avons choisi **[Phaser](https://phaser.io/)** comme moteur de jeu JavaScript pour gérer les scènes, les animations et les collisions. Le navigateur charge Phaser directement depuis un CDN via une balise `<script>` dans `index.html`. Une connexion Internet est nécessaire pour télécharger le moteur.

**État actuel** — Le prototype s’ouvre sur le menu de *Time Travel*. Sélectionnez « Infini », puis la difficulté « Normal » ou « Enfer », à la souris ou avec les flèches ↑ et ↓ puis Entrée. Échap revient au menu avant de lancer la partie. En jeu, I ouvre ou ferme l’inventaire et Échap met le jeu en pause et affiche les compétences acquises. Appuyez à nouveau sur Échap pour reprendre ou choisissez « Retour au menu principal » pour terminer la partie.

- **Histoire** permet de parcourir six époques, de la ville moderne au Jurassique en passant par la Révolution industrielle. Cliquez sur un monument ou utilisez les flèches ← et → pour sélectionner une étape sur la carte en plein écran. Échap revient à l’accueil. Les niveaux ne sont pas encore jouables.
- **Crédits** présente l’équipe et les ressources du jeu. La molette ou les flèches ↑ et ↓ permettent de prendre la main sur le défilement. Échap revient à l’accueil.
- **Paramètres** est accessible depuis l’accueil et la pause. Le bouton « Plein écran » permet de changer le mode d’affichage. Utilisez la souris ou ↑ et ↓ pour choisir, ← et → pour régler le volume et Entrée pour valider un bouton. Le navigateur mémorise les volumes si le stockage local est autorisé. « Réinitialiser » revient au mode fenêtré et restaure la musique à 35 % et les bruitages à 45 %.
- **Commandes** affiche les raccourcis depuis les paramètres. Échap ou « Retour » remonte d’un écran à la fois. La partie reste en pause pendant la consultation.
- **Infini** lance la partie sur une carte sans bords. La première vague compte 50 ennemis. Chaque vague ajoute 15 ennemis sans limite, avec 26 présents simultanément au maximum. Une annonce apparaît toutes les 10 vagues. Après la dernière élimination, la vague suivante arrive trois secondes plus tard. Le personnage au centre est le joueur. Les ennemis le suivent et peuvent le repousser. Utilisez les flèches ou ZQSD pour avancer, Maj pour le dash (déplacement rapide) et I pour l’inventaire.
- **Boss (démo)** lance directement le combat contre le Colosse de cuivre, sans attendre. En difficulté Normal, ce boss arrive aussi une seule fois après 60 secondes de survie ; il n’apparaît pas en Enfer.

Le **Colosse de cuivre** descend d’un aéronef pendant que les contrôles sont bloqués, puis enchaîne trois attaques toujours annoncées au sol ou par des lignes : un poing dans un cercle, une salve de trois boules de vapeur le long de lignes et un saut dont le cercle indique la zone d’impact. Sa barre de vie s’affiche sous l’en-tête. Vaincu, il surchauffe, explose et laisse la partie reprendre normalement. Le code se trouve dans [js/boss.js](js/boss.js).

Les armes visent automatiquement l’ennemi le plus proche, sans clic. Vous commencez avec une épée. Les armes choisies à la montée de niveau attaquent ensemble. Après dix niveaux sans nouvelle arme, le prochain tirage en propose une si le catalogue le permet. Les tirs reprennent dès qu’une cible apparaît. Ouvrir les compétences ou l’inventaire suspend l’attaque.

En fin de partie, le bilan affiche le temps de survie hors pauses, les ennemis éliminés, le niveau et les compétences obtenues. Entrée valide le bouton sélectionné. Par défaut, « Rejouer » relance le même mode. Échap revient au menu principal.

## Lancer le jeu

1. Sur GitHub, sélectionnez la branche `develop` pour récupérer le travail en cours.
2. Choisissez **Code → Download ZIP**, puis décompressez l’archive.
3. Double-cliquez sur `index.html` à la racine du dossier extrait.

Si vous avez déjà le projet sur votre ordinateur, seule la dernière étape est nécessaire. Gardez les dossiers à côté de `index.html` pour que le navigateur retrouve les fichiers. Le jeu se lance sans installation, sans compilation et sans serveur local.

## Comprendre le code du jeu

### De la page à la partie

1. [index.html](index.html) décrit les deux menus, les boutons et la zone de jeu. Le navigateur charge Phaser 4.3.0 puis les scripts locaux dans l’ordre des balises. [css/style.css](css/style.css) définit la police, les couleurs, la disposition des boutons et la taille de la zone de jeu.
2. À la fin de [js/jeu.js](js/jeu.js), `new Phaser.Game` démarre le moteur. Une *scène* est une étape du jeu. On commence dans la scène du menu.
3. [js/intro.js](js/intro.js) affiche l’intro du studio par-dessus le menu. Les navigateurs refusent le son tant que le joueur n’a rien fait, donc la vidéo attend une touche ou un clic. Le message qui le demande apparaît quand le script est prêt à réagir. Entrée, Espace, Échap ou un clic passent l’intro. L’attribut `inert` empêche le menu de réagir pendant ce temps.
4. Dans [js/menu.js](js/menu.js), `creerMenu` affiche l’accueil. Les flèches changent le bouton sélectionné. Entrée ou un clic valide ce choix. [js/histoire.js](js/histoire.js) gère le chemin des époques. Le [décor animé](assets/videos/epoques.mp4) fait défiler les six monuments en 102 secondes. Infini lance la scène de jeu. Échap ferme l’inventaire. Un choix de niveau doit être validé avant de reprendre la partie.
5. Dans [js/jeu.js](js/jeu.js), Phaser appelle `create` une fois par partie. Cette fonction crée le joueur, prépare les touches, la caméra, le menu des compétences et les ennemis. Phaser répète [la prairie](assets/images/prairie.png) avec un `TileSprite`, une surface couverte par un motif. `adapterEcran` adapte cette surface à la fenêtre et `positionnerPrairie` fait défiler le motif avec la caméra. Les fleurs et pierres sont des repères visuels que le joueur peut traverser.

### Ce qui se passe à chaque image

Phaser appelle `update(temps, delta)`. Les deux valeurs sont en millisecondes. Le jeu utilise `temps` pour savoir si le dash est prêt et `delta`, la durée depuis l’image précédente, pour calculer les distances.

- Droite ajoute 1 à la direction horizontale, gauche enlève 1. Bas ajoute 1 à la direction verticale, haut enlève 1. Deux touches opposées s’annulent.
- `deplacerEnnemis` fait d’abord avancer chaque ennemi vers le joueur à 100 pixels par seconde. Si le joueur reste immobile, `repousserJoueur` calcule le recul. Sinon, `avancerJoueur` applique les touches ou poursuit le dash.
- À 240 pixels par seconde, marcher pendant 100 millisecondes donne `240 × 100 / 1000 = 24` pixels. En diagonale, `Math.hypot` mesure la longueur de la direction. On divise par cette longueur pour conserver la même vitesse.
- Maj avec une direction lance un dash de 120 pixels. Le jeu mémorise la direction même si on relâche les touches. `dessinerRecharge` affiche l’anneau pendant les 4 secondes de recharge.

### Comment marche et court le personnage

[La planche de marche](assets/images/joueur-marche-sans-bras.png) contient cinq lignes de 16 images de 32 × 48 pixels. De haut en bas, ce sont les vues de face, de trois quarts face, de profil, de trois quarts dos et de dos. Elles sont tournées vers la droite. Pour les trois directions de gauche, le jeu retourne l’image.

`avancerJoueur` note la direction dans `marcheX` et `marcheY`. Après chaque déplacement, `animerMarche` dans [js/marche.js](js/marche.js) choisit la ligne à jouer. Par exemple, `marcheX = -1` et `marcheY = 0` donnent la vue de profil retournée. À l’arrêt, les deux valeurs sont à 0 mais `regardX` et `regardY` gardent la dernière direction pour les compétences actives. Le corps, lui, se tourne vers l’ennemi le plus proche.

À partir de 30 % de vitesse en plus, le personnage court avec [la planche de course](assets/images/joueur-course-sans-bras.png), rangée comme celle de la marche. `avancerJoueur` compare la vitesse au `seuilCourse` défini en haut de [js/jeu.js](js/jeu.js). Par exemple, une prise de Sprint (+15 %) ne suffit pas, mais la deuxième (+30 %) déclenche la course. Le dash ne compte pas dans ce calcul.

### Comment fonctionne l’épée

Dans [js/epee.js](js/epee.js), `creerEpee` place le centre de rotation sur la poignée du dessin. Après chaque déplacement, `animerEpee` oriente la frappe vers l’ennemi le plus proche du joueur. Sans ennemi, l’épée conserve sa dernière direction.

Un coup dure 500 millisecondes. L’épée balaie 180 degrés en ralentissant à chaque extrémité. Seule la partie du coup entre 70 et 430 ms élimine les ennemis. Le coup suivant repart en sens inverse. Entre deux images, `toucherEnnemis` demande à Phaser de vérifier le passage de la lame tous les 5 degrés au maximum pour éviter de manquer une cible.

[js/corps.js](js/corps.js) et [js/lame.js](js/lame.js) dessinent ce coup sans changer les dégâts. Le personnage et son bras mécanique ont des images séparées.

1. `choisirPosture` lit le temps écoulé dans le coup et choisit la pose : la direction du corps, l’image des jambes, la position de la tête et l’élan vers l’ennemi.
2. `dessinerCorps` recopie le personnage ligne par ligne. La tête se décale de quelques pixels, les pieds restent au sol et les lignes du milieu suivent. Le personnage penche ainsi sans devenir flou.
3. `tenirLame` place [le bras](assets/images/joueur-bras.png) sur l’épaule, choisit parmi ses 24 angles celui qui vise l’ennemi, puis pose l’épée dans la main.

Les coups forment un combo de trois qui se répète. Le corps s’étire quand la lame est en haut, se jette en avant au milieu du coup et se baisse quand elle est en bas. Chaque coup repart dans l’autre sens, avec l’autre jambe devant. Au troisième, le personnage fait d’abord un tour sur lui-même. Chaque coup ouvre [trois entailles](assets/images/entaille.png), plus grandes au troisième.

`coupCombo` contient le numéro du coup, de 0 à 2. Pour modifier les entailles, change leur départ, leur distance, leur angle ou leur taille dans `entaillesSimples` et `entaillesFinales`. Pour un corps plus ou moins penché, change `force` et `elan` dans `choisirPosture`.

Les objets Phaser gardent chacun un rôle. `scene.joueur` est invisible pendant la partie, mais donne la position, les collisions et le rythme des pas. `scene.corpsJoueur` est l’image que l’on voit.

### Pourquoi les personnages restent séparés

Dans [js/ennemis.js](js/ennemis.js), `ajouterEnnemi` choisit une direction et une distance de 450 à 700 pixels. `positionLibre` utilise Phaser pour vérifier que le rectangle proposé ne touche pas un voisin. Après 10 essais ratés, le jeu attend la prochaine apparition. En Infini, la première vague démarre avec quatre tentatives. Chaque vague ajoute une tentative au départ, jusqu’à huit. Les renforts arrivent par deux sous cinq ennemis présents, sinon un par un. Le délai entre deux arrivées vaut 50 secondes divisées par le nombre total d’ennemis de la vague. Quand les 26 places sont occupées, les arrivées sont ignorées pour éviter une accumulation. La durée réelle dépend de la vitesse des éliminations. Chaque vague terminée ajoute 8 % des PV de base et un point de dégâts, sans plafond. Les chances de rencontrer un tank passent de 5 à 20 % (+1,5 point par vague) et celles de rencontrer un sniper de 33 à 40 % (+1 point par vague). Le reste correspond aux rats. Le temps passé dans une vague ne change pas sa difficulté.

Les positions désignent le **centre** des personnages. Pour un joueur de 64 pixels de large et un ennemi de 20 pixels, `ecartMinimum` donne `32 + 10 + 2 = 44` pixels entre les centres lorsqu’ils se font face. Les 2 pixels supplémentaires permettent de distinguer les carrés blancs. En hauteur, il faut 60 pixels car le personnage mesure 96 pixels de haut.

`deplacerCarre` traite séparément le déplacement horizontal et le déplacement vertical. Ainsi, on peut longer un voisin. Pour une diagonale, il découpe le trajet en petits pas de 8 pixels maximum par axe pour vérifier aussi le chemin du dash.

`deplacerSurAxe` regarde les voisins devant le carré et ignore ceux qui sont assez décalés sur le côté. Exemple sur une même ligne, avec le joueur à 100 et deux ennemis à 144 et 166.

- **Sans touche**, le premier ennemi au contact fait reculer le joueur de 1,8 pixel en 100 millisecondes. La vitesse totale de recul est limitée à 18 pixels par seconde. Deux pressions égales et opposées s’annulent.
- **En avançant de 3 pixels vers la droite**, le joueur doit atteindre 103. Le premier ennemi doit donc passer à 147. Pour lui faire de la place, le second passe à 169. La fonction s’appelle elle-même sur le voisin suivant tant qu’il manque de la place. C’est ce qu’on appelle la récursivité. Elle s’arrête au premier espace libre ou à la fin de la file.
- **En s’éloignant**, le joueur ne tire personne derrière lui. Les ennemis continuent leur poursuite normale. Les contacts peuvent faire perdre de la vie. Après la mort, Entrée relance une partie au niveau 1.

### Ramasser de l’expérience et monter de niveau

L’épée inflige 30 points de dégâts. Chaque ennemi éliminé laisse un cristal turquoise de 10 points d’expérience (XP). Le colosse, plus résistant, laisse [un cristal jaune](assets/images/cristal-jaune.png) un peu plus grand de 20 XP. Les cristaux flottent de haut en bas jusqu’à leur ramassage. Approchez-vous à 64 pixels ou moins pour les attirer. [js/experience.js](js/experience.js) ajoute les points quand le cristal atteint le joueur. La barre en bas indique le niveau et l’XP restante dans le palier en cours.

Le premier palier coûte 30 XP, le suivant 40, puis 50, et ainsi de suite. Ramasser 80 XP d’un coup fait passer du niveau 1 au niveau 3. Il reste alors 10 XP sur les 50 nécessaires pour atteindre le niveau 4.

### Comment sont proposées les compétences

À chaque niveau, choisissez une carte parmi trois différentes. Le tirage est libre et peut proposer trois boosts. La touche I permet de consulter son inventaire et de revenir aux mêmes choix. Gagner plusieurs niveaux donne autant de tirages successifs. Une nouvelle partie remet l’inventaire à zéro.

#### Boosts de stats

Chaque prise ajoute le même bonus. Grande lame et Dash prolongé sont limités à trois prises chacun (+90 % de portée et 300 px de dash au total). Par exemple, quatre Sprint donnent +60 % de vitesse. L’inventaire affiche le nombre de prises et le gain total. Les boosts propres à l’épée apparaissent seulement avec cette arme équipée.

| Rareté | Boosts et gain par prise |
| --- | --- |
| Commune | Sprint (+15 % de vitesse), Vitalité (+10 PV max et soin de 10 PV), Puissance (+3 dégâts par coup de mêlée et par balle de pistolet ou de mitraillette) |
| Peu commune | Ruée (+25 % de vitesse du dash), Aimant (+24 px d’attraction), Recharge rapide (+25 % de vitesse de recharge du dash), Concentration (+10 % de vitesse de recharge des actives) |
| Rare | Agilité (+20 % de vitesse d’attaque), Dash prolongé (+60 px), Amplification (+15 % de dégâts des actives) |
| Rare, épée | Tranchant (+15 dégâts), Grande lame (+30 % de portée), Knockback (+50 % de vitesse de recul) |

Avec une prise de Ruée, le dash de 120 pixels dure 96 ms au lieu de 120 ms. La vitesse de recharge divise le délai de base du dash. Quatre prises de Recharge rapide doublent cette vitesse et font passer le délai de 4 à 2 secondes.

#### Capacités

Chaque capacité s’apprend une seule fois par partie. Les passives restent actives avec toutes les armes. Les capacités d’arme sont proposées pour les armes possédées.

| Famille | Rare | Épique | Légendaire | Mythique |
| --- | --- | --- | --- | --- |
| Active | Boule de feu, Nova de glace, Éclair en chaîne, Tornade | Vague de mammouths, Pluie de météorites, Berserker, Égide | Trou noir, Armée d’ombres, Arrêt du temps, Apocalypse | Time Travel |
| Passive | Réflexes, Secouriste, Carapace, Élan, Savoir | Vampire, Adrénaline, Esquive, Chasseur | Bénédiction, Seconde vie, Exécution, Bastion | Supernova, Chronos |
| Épée | Onde de choc, Brise-garde | Contre-attaque, Bourrasque | Lames fantômes, Lame jumelle | Excalibur, Tempête |
| Pistolet | Tir arrière, Tir lointain | Double détente, Balle lourde | Jugement, Rosace | Singularité, Ricochet |
| Minigun | Gros calibre, Balles rapides | Tir croisé, Givre | Frénésie, Saturation | Infinité, Guidage |

Les quatre flèches permettent de parcourir les trois cartes. La première flèche termine le tirage et déplace la sélection. Entrée valide la carte sélectionnée. L’inventaire conserve cette sélection.

Sur un ennemi à pleine vie, Brise-garde ajoute 20 % aux coups de mêlée et Jugement ajoute 40 % aux balles de pistolet. Tir lointain ajoute 30 % à partir de 300 px. Les deux bonus du pistolet s’additionnent. Une balle de 30 dégâts passe à 51 si les deux conditions sont réunies.

En mode Infini, **C** ouvre la console de test et suspend la partie. Tapez `/help` pour voir les commandes. Saisissez `/give mammouths`, `/give grande lame` ou `/give katana`, puis validez avec Entrée. Un fragment de nom suffit s’il est unique. Échap reprend la partie. Les ajouts restent dans la partie en cours.

Les trois premières actives trouvées occupent **A, E et R**. Les suivantes restent en réserve. Ouvrez l’inventaire avec **I**, puis cliquez sur la lettre à attribuer sous la capacité. Les trois ombres copient la dernière arme obtenue. Les échanges conservent le temps de recharge, même en réserve. La Boule de feu, la Tornade et la Vague de mammouths partent dans la direction du déplacement ou, à l’arrêt, du regard. L’Éclair en chaîne, le Trou noir et la Pluie de météorites privilégient les ennemis devant vous. Si tous sont derrière, ils commencent par le plus proche. Les rebonds de l’éclair restent libres. Sans ennemi, ces six sorts restent disponibles.

**Arrêt du temps** fige les ennemis et leurs tirs pendant 5 s. Vous pouvez les traverser en marchant ou en utilisant le dash. Les attaques automatiques continuent. Le décompte indique le temps restant avant la reprise.

**Time Travel** remonte jusqu’à quatre secondes de déplacements en 1,5 s et restaure le meilleur total de PV observé. Les ennemis éliminés restent morts. Six doubles rejouent le trajet en tirant sur les ennemis puis se rejoignent pour infliger 3 000 dégâts aux ennemis à l’écran. Le joueur reste invincible pendant les 7,7 s de la séquence. La recharge de base dure 45 s.

Les effets se combinent. Avec Onde de choc et Tempête, chaque troisième coup envoie huit vagues autour du joueur et une neuvième vers la cible. Au pistolet, Singularité attire les voisins du premier ennemi touché par la balle principale, puis Ricochet cherche une deuxième cible. Avec Guidage et Infinité, une balle qui traverse un ennemi cherche une cible qu’elle n’a pas déjà touchée.

Vampire rend 3 PV toutes les 5 éliminations. Seconde vie ne se déclenche qu’une fois par partie. Supernova frappe dans un rayon de 200 pixels au départ du dash. Chronos réduit de moitié la vitesse des ennemis et de leurs projectiles.

#### Chances par carte

[Le tirage](js/competences.js) choisit d’abord une rareté, puis une carte au hasard parmi les cartes disponibles de cette rareté. Si le groupe est vide, le jeu descend jusqu’au prochain groupe disponible. Ajouter une carte mythique au catalogue ne change donc pas les chances de tirer ce rang.

| Tirage | Commune | Peu commune | Rare | Épique | Légendaire | Mythique |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | 45 % | 32 % | 18 % | 4,45 % | 0,5 % | 0,05 % |
| Avec Bénédiction | 44,45 % | 32 % | 18 % | 4,45 % | 1 % | 0,1 % |

Après cinq offres sans carte épique ou mieux, les chances des trois rangs supérieurs augmentent progressivement, jusqu’à trois fois leur valeur initiale. À rareté égale, la catégorie détermine le poids de chaque compétence. Une arme proposée occupe la troisième place.

Avec trois compétences, les chances normales et les deux derniers rangs disponibles, la chance de voir au moins une légendaire ou mythique est de 1 − (1 − 0,0055)³, soit environ 1,64 % par montée de niveau sans Bénédiction.

### Refaire les vérifications

Lancez Infini et attendez quelques secondes. Un ennemi doit repousser doucement le joueur sans le recouvrir. Avancez vers lui, puis utilisez Maj. Les ennemis devant vous doivent se déplacer en gardant un espace visible. Revenez au menu et relancez Infini pour vérifier que la partie repart de zéro.

Pour le boss, cliquez sur « Boss (démo) ». L’aéronef arrive, le joueur reste immobile jusqu’à la fin du démarrage du Colosse, puis la barre de vie apparaît sous l’en-tête. Attendez chaque attaque sans bouger pour voir les dégâts, ou déplacez-vous hors du cercle ou des lignes pour l’éviter. Frappez le boss avec l’épée : sa barre diminue et un éclair clair le traverse. Une fois sa vie à zéro, il surchauffe, explose, le bandeau « Colosse vaincu ! » s’affiche puis les ennemis ordinaires reviennent. Le bouton « Rejouer » de la fin de partie relance la démo.

Les tests JavaScript de [tests/competences.test.js](tests/competences.test.js) vérifient les tirages, les déplacements, les dashs et les collisions. Les tests Python de [tests/test_jeu.py](tests/test_jeu.py) vérifient les chemins des fichiers et l’ouverture de la page dans Chrome. Ces outils servent à vérifier le projet. Ils ne sont pas nécessaires pour jouer.

## Où mettre les fichiers ?

| Chemin | Contenu |
| --- | --- |
| [index.html](index.html) | Page d’entrée du jeu |
| [js/](js/) | Logique du jeu et interactions |
| [css/](css/) | Feuilles de style |
| [html/](html/) | Pages HTML secondaires |
| [assets/images/](assets/images/) | Sprites, décors et illustrations |
| [assets/videos/](assets/videos/) | Intro du studio et décor animé du menu |
| [assets/audio/](assets/audio/) | Musiques et bruitages |
| [assets/fonts/](assets/fonts/) | Polices locales |

Les fichiers `.gitkeep` permettent à Git de conserver les dossiers vides.

## Musique du menu

Quand l’intro se termine ou que vous la passez, le menu joue [Sardana de Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400055) (incompetech.com) en boucle, sous [licence Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). La musique s’arrête au lancement d’une partie. Si le navigateur bloque le son, cliquez dans le décor ou utilisez les flèches du clavier.

## Contribuer avec Git Flow

`main` accueille les versions stables. `develop` rassemble le travail en cours. Pour une nouvelle fonctionnalité, partez de `develop` et créez une branche `feature/` dédiée. Avec Git déjà disponible, voici un exemple pour travailler sur les déplacements.

```sh
git switch develop
git pull --ff-only origin develop
git switch -c feature/deplacement
```

La première commande sélectionne la branche de développement. La deuxième la met à jour sans créer de commit de fusion. La troisième crée votre branche et vous place dessus. L’extension Git Flow est facultative.

Avant de proposer une fusion vers `develop`, ouvrez le jeu par double-clic, testez votre changement et décrivez comment le reproduire. Les branches `release/` servent à préparer une version et les branches `hotfix/` à corriger une urgence sur une version publiée.

## Travailler avec une IA

Chaque membre du groupe doit pouvoir expliquer le code qu’il propose, le tester et le modifier. Si une étape reste floue, demandez un exemple ou reprenez-la avec l’assistant avant de continuer. Les [consignes du projet](AGENTS.md) précisent comment l’assistant doit vous accompagner.

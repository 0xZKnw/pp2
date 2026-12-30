# Survécrasement

Projet universitaire n° 19 · Groupe V · Université de Montpellier

Dans **Time Travel**, le jeu de survie en 2D du projet Survécrasement, le personnage attaque automatiquement. Votre rôle est de vous déplacer, d’éviter les attaques annoncées et de choisir les améliorations qui vous aideront à tenir la vague suivante. Le jeu s’inspire de *Vampire Survivors*.

## Lancer le jeu

1. Si vous n’avez pas encore le projet, ouvrez la branche `develop` sur GitHub, choisissez **Code → Download ZIP** et décompressez l’archive.
2. Double-cliquez sur [index.html](index.html). Gardez les dossiers `assets`, `css` et `js` à côté du fichier. Aucun serveur ni compilation à lancer.
3. Cliquez ou appuyez sur une touche pour démarrer la vidéo. Après une demi-seconde, un clic, Entrée, Espace ou Échap permet de la passer.
4. Choisissez **Infini → Normal**. Ramassez quinze cristaux turquoise ordinaires de 2 points pour obtenir votre premier choix de compétence. Le niveau atteint claque à l’écran et un cœur vient vous soigner avant les trois cartes.

**Une connexion Internet est nécessaire.** Le navigateur télécharge [Phaser](https://phaser.io/) 4.3.0, le moteur qui anime le jeu, depuis jsDelivr. Si le message « Phaser indisponible » apparaît, vérifiez la connexion et rechargez la page. Si une image manque, vérifiez que le dossier a été extrait en entier et que le nom du fichier respecte les majuscules.

### Jouer en coop en ligne

Ouvrez chacun la même version de `index.html` et choisissez **Infini → Coop**. J1 clique sur **Créer un salon** et partage le code à six chiffres avec J2. J2 choisit **Rejoindre un salon**, saisit le code et valide. Gardez les deux fenêtres ouvertes et au premier plan. Si un joueur quitte la partie, le salon ferme.

Chaque caméra suit son propre personnage. Le repère de votre allié reste au bord de l’écran si vous vous éloignez. J1 héberge le combat, choisit les armes et déclenche les capacités actives. Les deux joueurs partagent le niveau et les éliminations et peuvent mettre le jeu en pause avec Échap.

À chaque montée de niveau, chacun vote une fois parmi les mêmes cartes. Les repères J1 et J2 indiquent vos choix. Si vous choisissez la même carte, le duo la gagne une fois. Sinon, le jeu tire au sort une de vos deux cartes à chances égales. Les deux écrans montrent le résultat avant la reprise. Le bonus est commun, y compris Vitalité. Seconde vie peut sauver chacun une fois.

Pour relever votre allié, approchez-vous à 90 pixels ou moins et **maintenez F pendant 2,5 secondes**. Bouger, subir des dégâts ou relâcher F interrompt le secours. Chaque joueur peut être relevé une fois par partie, avec 30 % de ses PV et 1,2 seconde de protection. La partie se termine quand les deux joueurs sont à terre.

En coop, les ennemis et les boss ont deux fois plus de PV et infligent 1,5 fois les dégâts du mode Normal.

Le [relais Cloudflare](cloudflare/salon.mjs) met les joueurs en relation par WebSocket sécurisé, une connexion qui reste ouverte sur le port 443. Il transmet les commandes et les positions dès le début. Si les navigateurs réussissent à communiquer directement par WebRTC, ils passent par cette liaison pour ces envois fréquents. Le relais reste ouvert pour les pauses et le bilan et reprend le trafic si la liaison directe coupe. Il faut donc que le réseau autorise les WebSockets vers `survecrasement-coop.model-watch-bot.workers.dev`. Un réseau universitaire peut les filtrer.

Partagez le code uniquement avec votre coéquipier. Le premier à le saisir prend la deuxième place. Comme pour toute liaison WebRTC directe, l’autre joueur peut connaître votre adresse IP. Le relais ne conserve pas de sauvegarde de la partie.

### Commandes

| Action | Touches ou geste |
| --- | --- |
| Parcourir les menus et choisir une carte | Flèches puis Entrée, ou clic |
| Se déplacer | Z, Q, S, D ou flèches |
| Faire un dash, un déplacement rapide en ligne droite | Maj avec une direction |
| Utiliser une capacité active équipée | A, E ou R |
| Ouvrir ou fermer l’inventaire | I |
| Sélectionner une case et réattribuer une capacité | Flèches ou clic, puis A, E ou R au clavier ou à l’écran |
| Mettre en pause, reprendre ou remonter d’un écran | Échap |
| Choisir une récompense d’arme | Clic sur une carte |
| Ouvrir la console de test en Normal ou dans les démos | C, puis `/help` et Entrée |

Pendant un choix de niveau, **I** permet de vérifier ses compétences sans perdre les cartes proposées. Il faut valider un choix pour repartir. À la fin de la partie, le bilan indique le temps hors pauses, les éliminations et les compétences. Entrée valide le bouton sélectionné. Échap revient à l’accueil.

### Que peut-on essayer ?

| Écran | Comportement |
| --- | --- |
| Infini → Normal | 30 points de danger au départ, puis +5 par vague jusqu’à la vague 5, +10 jusqu’à la vague 15 et +15 ensuite. Un boss de l’époque arrive seul toutes les cinq vagues. Aux vagues 25, 50, 75…, c’est un boss majeur : Anubis ou le Prédateur. |
| Infini → Coop | Deux joueurs sur les vagues du mode Normal. Ennemis et boss ont le double de PV et infligent 1,5 fois les dégâts habituels, arrondis avant les réductions. |
| Infini → Enfer | 100 tentatives d’apparition au départ, puis jusqu’à 10 par seconde, avec 180 ennemis simultanés au maximum. Aucun boss. |
| Colosse (démo) | Le Colosse de cuivre projette trois boules de vapeur en phase 1 et cinq en phase 2. |
| Mammouth alpha (démo) | Duel contre le Mammouth alpha. |
| Foreuse (démo) | Accès direct au combat contre la Foreuse titan. Le joueur peut bouger après l’arrivée de la machine. |
| Chevalier (démo) | Combat difficile contre le Chevalier écarlate. |
| Spinosaure (démo) | Duel contre le Spinosaure des marais. |
| Stanley (démo) | Accès direct au combat en deux phases contre le Colonnel Stanley. |
| La Fonderie (démo) | Le boss en entier : l’usine, l’Ouvrier de Fer, le Cœur puis la course. Il n’apparaît pour l’instant que par ces boutons. |
| Fonderie : l’Ouvrier de Fer, le Cœur, la course | Les mêmes étapes, chacune prise directement à son début pour l’essayer seule. |
| Le Pilon (démo) | Épreuve d’endurance contre une presse de l’armée, dans une arène fermée par vingt-six piliers électriques. En époque moderne, il a une chance sur deux d’arriver à la place de Stanley. |
| Anubis (démo) | Combat en trois phases contre le dieu du désert et son Sphinx. C’est l’un des deux boss majeurs des vagues 25, 50, 75… |
| Serkhât (démo) | Duel en deux phases contre un scorpion géant dont la queue sans fin court sous toute l’arène. En Antiquité, il a une chance sur deux d’arriver à la place de Nekhâros. |
| Ronce et Cendre (démo) | Combat en trois phases dans le nid de Ronce et Cendre, puis contre la bête qui les traque. C’est l’autre boss majeur des vagues 25, 50, 75… |
| Histoire | Une carte de six époques à parcourir avec ← et → ou en cliquant sur les monuments. Les niveaux ne sont pas encore jouables. |
| Arsenal | Un arbre vertical par famille. Cliquez sur un onglet ou utilisez ← et → pour changer de famille. ↑ et ↓ parcourent les armes, Entrée affiche la comparaison et Échap revient à l’accueil. |
| Paramètres | Plein écran, volumes, affichage des dégâts et rappel des commandes. Le navigateur conserve les volumes et l’affichage des dégâts si son stockage local est disponible. Réinitialiser revient au mode fenêtré, affiche les dégâts et remet 35 % pour la musique et 45 % pour les bruitages. |
| Crédits | La molette ou ↑ et ↓ permettent de prendre la main sur le défilement. |

## Où lire et modifier le code ?

Pour une première lecture, ouvrez [js/jeu.js](js/jeu.js) à la fonction `update`. Suivez un seul exemple, comme le déplacement vers la droite. Revenez ensuite à `create` pour voir d’où viennent les valeurs de départ.

Dans `js/`, [jeu.js](js/jeu.js) coordonne la partie et [sons.js](js/sons.js) gère les sons communs et [musiques.js](js/musiques.js) les musiques de la partie. Les autres scripts sont regroupés par rôle.

| Dossier | Ce qu’on y trouve |
| --- | --- |
| [coop](js/coop/) | Salons, échanges entre navigateurs, combat à deux et réanimation |
| [joueur](js/joueur/) | Déplacements, dash, pose du corps, arrivée et vie du joueur |
| [armes](js/armes/) | Épée, tirs, catalogue et améliorations |
| [competences](js/competences/) | Expérience, tirage des cartes et sorts |
| [ennemis](js/ennemis/) | Bestiaire, vagues, attaques et collisions |
| [boss](js/boss/) | Règles communes des duels et comportement de chaque boss |
| [monde](js/monde/) | Cartes, végétation et décors animés |
| [interface](js/interface/) | Menus, inventaire, console et affichage des dégâts |

Pour ajouter un script, placez-le dans le dossier correspondant et ajoutez sa balise dans [index.html](index.html), avant `js/jeu.js`. Par exemple, `js/joueur/vie.js` regroupe la barre de vie, affichée au-dessus de l’expérience, et la défaite du joueur.

| Question | Fichiers et points de départ |
| --- | --- |
| Comment passe-t-on du menu au terrain ? | [intro.js](js/interface/intro.js), [menu.js](js/interface/menu.js) → `creerMenu`, [portail.js](js/interface/portail.js), [histoire.js](js/interface/histoire.js) |
| Où choisir la musique jouée en partie ? | [musiques.js](js/musiques.js) → `choisirMusiquePartie` |
| Où changer le volume et les bruitages ? | [sons.js](js/sons.js) → `reglerVolume` et les éléments audio de [index.html](index.html) |
| Qui déplace le joueur et choisit sa pose ? | [deplacements.js](js/joueur/deplacements.js) → `lireDirection`, `actualiserDash`, `avancerJoueur`, puis [marche.js](js/joueur/marche.js), [corps.js](js/joueur/corps.js) et [lame.js](js/joueur/lame.js) |
| Où régler une vague ou une attaque du boss ? | [vagues.js](js/ennemis/vagues.js) → `creerVague`, [colosse.js](js/boss/colosse.js) → `BOSS_DUREES` et `mettreAJourAttaqueBoss`, [foreuse.js](js/boss/foreuse.js) → `FOREUSE_PHASES`, [chevalier-ecarlate.js](js/boss/chevalier-ecarlate.js) → `COUPS_CHEVALIER` et `CHEVALIER_DEGATS`, [stanley.js](js/boss/stanley.js) → les constantes `STANLEY_…`, [pilon.js](js/boss/pilon.js) → `PILON_MANCHES` et `PILON_ATTAQUES`, [fonderie.js](js/boss/fonderie.js) → `FONDERIE_DEGATS`, [anubis.js](js/boss/anubis.js) → les constantes `ANUBIS_…`, [predateur.js](js/boss/predateur.js) → `PREDATEUR_PV` et `PREDATEUR_DEGATS`, [scorpion.js](js/boss/scorpion.js) → `SCORPION_DEGATS` et [scorpion-attaques.js](js/boss/scorpion-attaques.js) → `SCORPION_CYCLES` et les réglages de chaque attaque |
| Qui décide si un coup touche ? | [epee.js](js/armes/epee.js) → `toucherEnnemis`, `avancerTirs`. [combat.js](js/ennemis/combat.js) → `blesserEnnemi` |
| Comment le joueur arrive-t-il dans la partie ? | [chute-temporelle.js](js/joueur/chute-temporelle.js) → `lancerChuteTemporelle` et ses trois durées |
| Où régler les nombres de dégâts ? | [degats.js](js/interface/degats.js) → `afficherDegats` et `animerDegats` |
| Où sont les armes et leurs délais ? | [catalogue.js](js/armes/catalogue.js), [pistolet.js](js/armes/pistolet.js), [mitraillette.js](js/armes/mitraillette.js), [rpg.js](js/armes/rpg.js) et [projectile.js](js/armes/projectile.js) |
| Où consulter les arbres d’armes ? | [arsenal.js](js/interface/arsenal.js) → `afficherArbresArsenal`, à partir des `suites` de [catalogue.js](js/armes/catalogue.js) |
| Comment sont dessinées les armes ? | Les [images PNG](assets/images/) sont chargées par `preload` dans [jeu.js](js/jeu.js). [armes/animations.js](js/armes/animations.js) dessine les mouvements et les impacts. |
| Comment passe-t-on d’un cristal aux trois cartes ? | [experience.js](js/competences/experience.js) → `gagnerExperience`, [competences.js](js/competences/competences.js) → `tirerCompetences`, [gacha.js](js/competences/gacha.js) pour les probabilités et [tirage.js](js/competences/tirage.js) pour les rouleaux |
| Où tester et régler un sort ? | [terminal.js](js/interface/terminal.js) → `donnerObjet`, [actives.js](js/competences/actives.js) pour les règles et [animations.js](js/competences/animations.js) pour le dessin |
| Où modifier la présentation ? | [style.css](css/style.css) pour les menus et les indicateurs, [histoire.css](css/histoire.css) pour la carte des époques, [arsenal.css](css/arsenal.css) pour les arbres d’armes |

## Comprendre le code du jeu

### De la page à la partie

Une **scène** regroupe les objets et les fonctions d’une étape du jeu. Phaser gère deux scènes, `menu` et `infini`. Normal, Enfer et la démo partagent la seconde. Les boutons, l’inventaire et les fenêtres de pause sont des éléments HTML superposés au dessin du jeu.

1. Le navigateur lit [index.html](index.html). Grâce à `defer`, il attend la fin de la lecture du HTML puis exécute les scripts dans leur ordre d’apparition. Ils partagent leurs fonctions. Par exemple, `gacha.js` définit les poids utilisés dans `competences.js`.
2. À la fin de [jeu.js](js/jeu.js), `new Phaser.Game` démarre le menu. L’introduction bloque temporairement les boutons avec `inert`. Une fois le mode choisi, `creerMenu` transmet à la scène de jeu `enfer` et `bossDemo`, l’identifiant du bouton de démo choisi.
3. `preload` charge les images. L’option `HTMLImageElement` permet de charger les fichiers locaux depuis une adresse `file://`. `create` prépare ensuite le joueur, la caméra, les touches, les compétences et les ennemis. Il termine par `lancerChuteTemporelle` dans [chute-temporelle.js](js/joueur/chute-temporelle.js) : un rayon et un cadran apparaissent pendant 450 millisecondes, puis le joueur tombe du haut de l’écran en 320 millisecondes en accélérant. À l’impact, `frapperSol` écrase un instant son image, secoue la caméra avec un léger coup de zoom, fissure le sol avec `dessinerFissures` de la Foreuse et projette des débris avec `projeterDebris`. Il reste un genou à terre pendant 380 millisecondes avec l’image [joueur-genou.png](assets/images/joueur-genou.png), puis `releverJoueur` le redresse d’un petit bond. Tant que `scene.chuteTemporelle` vaut `true`, `update` le traite comme pendant l’arrivée d’un boss : il ne peut ni bouger ni être blessé, et `terminerImage` laisse son corps et son épée cachés. Avec les animations réduites du système, le joueur apparaît tout de suite.
4. La caméra suit le joueur. Le sol est un motif répété sur la taille de l’écran. `positionnerPrairie` décale ce motif à mesure que le joueur avance. Le jeu donne ainsi l’impression d’un terrain infini avec une seule image.

### Cartes du mode Normal

[cartes.js](js/monde/cartes.js) lit `scene.vague.epoque`. Pour imposer le décor, attribuez à ce champ le même identifiant que dans le bestiaire, par exemple `scene.vague.epoque = "antiquite"`. Sans époque reconnue, les vagues parcourent dans l’ordre `moderne`, `industrie`, `moyen-age`, `antiquite`, `prehistoire` et `jurassique`, puis recommencent. Ce choix ne modifie ni les ennemis ni les collisions.

**Le désert de nuit** — L’Antiquité est plongée dans une nuit violette jusqu’à la première rencontre avec Anubis. Quand son soleil éblouit tout l’écran, `eclairerDesert` rend au désert ses couleurs de jour, et il les garde jusqu’à la fin de la partie. Une nouvelle partie ou une démo recommence de nuit. [desert.js](js/monde/desert.js) donne la liste des images concernées : le sol, le sable du tombeau de Nekhâros et celui que soulève Serkhât. Chacune a un fichier de même taille qui se termine par `-nuit.png`, avec les mêmes pixels et d’autres couleurs. Les plantes viennent de `decors-nuit.png`.

Le nouveau sol se dévoile en cercle autour du joueur pendant 1,35 seconde. Le bruitage du passage remplace les notes de vague quand la carte change et suit le volume des effets sonores. Si le système demande moins de mouvement, un fondu de 200 ms remplace le cercle. Pour tester les changements de carte, ouvrez la console avec **C** et passez aux vagues 1, 6 puis 11. Chaque époque dure cinq vagues. Le mode Enfer et Stanley utilisent la ville moderne. La Foreuse et le Colosse utilisent le sol industriel, le Chevalier le Moyen Âge, le Mammouth la Préhistoire et le Spinosaure le Jurassique.

### Une image de jeu, étape par étape

Dans `update(temps, delta)`, **`this` désigne la scène en cours**. Quand on lit `avancerJoueur(this, …)`, le paramètre `scene` de la fonction désigne ce même objet. Modifier `scene.joueur.x` change donc la position que la caméra et les autres fonctions vont lire.

1. **Lire les touches.** Avec D et →, `lireDirection` renvoie une seule direction horizontale de +1. Si Q est aussi enfoncée, gauche et droite s’annulent.
2. **Mettre à jour les délais.** `temps` permet de comparer l’heure actuelle à la prochaine disponibilité du dash. `delta` mesure la durée de l’image en millisecondes. `tempsSurvie` additionne ces durées pendant la partie.
3. **Faire avancer la partie.** `avancerApparitions` décide des renforts. `avancerActives` applique les sorts. Pendant le rembobinage, les positions viennent de l’historique et la suite du déplacement est ignorée.
4. **Déplacer les personnages.** Les ennemis bougent avant le joueur. À 240 pixels par seconde, 100 ms donnent `240 × 100 / 1000 = 24` pixels. En partant de x = 100, on arrive à 124 sans obstacle. En diagonale, on divise chaque composante par la longueur de la direction, soit √2. On parcourt toujours 24 pixels au total.
5. **Vérifier les dégâts.** Le jeu traite le boss, les contacts et les projectiles, puis actualise la vie. À zéro point de vie, `declencherMort` arrête le combat et prépare le bilan.
6. **Terminer l’image.** Phaser déclenche `postupdate` après `update`. Une seule fonction, `terminerImage`, reçoit cet événement. Elle traite les attaques, redessine les sorts, ramasse les cristaux puis place les jambes, le corps et la lame. À la fermeture de la scène, `shutdown` retire cette fonction pour éviter de la lancer deux fois après une relance.

**Exemple de dash.** Maj et D mémorisent la direction droite et une distance de 120 pixels. Après 50 ms à 1 pixel par milliseconde, il reste 70 pixels, même si on relâche D. Si l’image suivante dure 80 ms, `Math.min` limite le dernier pas à 70 pixels. Le losange du dash s’éclaire en quatre secondes sans bonus.

### Suivre un effet du calcul au dessin

Prenons **Éclair en chaîne**. En Normal, ouvrez la console avec C, tapez `/give éclair en chaîne`, validez et fermez avec Échap. Attendez d’avoir plusieurs ennemis proches puis appuyez sur la lettre indiquée dans la barre des capacités.

1. Dans [actives.js](js/competences/actives.js), `lancerActive` garde la direction de départ du joueur. `avancerEclair` cherche ensuite une première cible, de préférence devant lui.
2. Chaque impact ajoute la cible à `sort.touches` pour éviter de la frapper deux fois. Il ajoute aussi ses coordonnées et la date prévue à `sort.points`. Le rebond suivant cherche un ennemi à moins de 320 pixels du dernier impact. Au niveau 3, il peut y avoir jusqu’à six impacts, espacés de 145 ms. Les dégâts de base passent de 100 à 90, 80, 70, 60 puis 50. Un boss reçoit la moitié de la valeur correspondant à sa place dans la chaîne. Amplification augmente les dégâts de chaque impact.
3. Dans [animations.js](js/competences/animations.js), cherchez `"Éclair en chaîne"` dans `dessins`. Cette fonction relie les points et fait pâlir chaque segment selon son âge. Pour modifier la couleur, commencez ici. Pour changer le nombre de rebonds, ouvrez `avancerEclair`.

Les deux fichiers nommés `animations.js` ont des rôles différents. Celui du dossier [js/competences](js/competences/animations.js) dessine les capacités actives. Celui de [js/armes](js/armes/animations.js) dessine les effets de l’équipement.

### Comment marche et court le personnage

[La planche de marche](assets/images/joueur-marche-sans-bras.png) contient cinq lignes de 16 images de 32 × 48 pixels. De haut en bas, ce sont les vues de face, de trois quarts face, de profil, de trois quarts dos et de dos. Elles sont tournées vers la droite. Pour les trois directions de gauche, le jeu retourne l’image.

`avancerJoueur` note la direction dans `marcheX` et `marcheY`. Après chaque déplacement, `animerMarche` dans [js/joueur/marche.js](js/joueur/marche.js) choisit la ligne à jouer. Par exemple, `marcheX = -1` et `marcheY = 0` donnent la vue de profil retournée. À l’arrêt, les deux valeurs sont à 0 mais `regardX` et `regardY` gardent la dernière direction pour les compétences actives. Le corps, lui, se tourne vers l’ennemi le plus proche.

À partir de 30 % de vitesse en plus, le personnage court avec [la planche de course](assets/images/joueur-course-sans-bras.png), rangée comme celle de la marche. `avancerJoueur` compare la vitesse au `seuilCourse` défini en haut de [deplacements.js](js/joueur/deplacements.js). Par exemple, une prise de Sprint (+15 %) ne suffit pas, mais la deuxième (+30 %) déclenche la course. Le dash ne compte pas dans ce calcul.

Les sons de départ du pistolet et de la mitraillette utilisent deux extraits de [Gunshots de kurt](https://opengameart.org/content/gunshots), sous licence CC0, recoupés et mixés pour le jeu.

Pendant un dash, `animerMarche` joue [la planche de dash](assets/images/joueur-dash-sans-bras.png), rangée comme les deux autres. `postureDash` dans [js/joueur/corps.js](js/joueur/corps.js) tourne le corps dans le sens du dash, alors que le bras et l’épée continuent leur coup. Un dash de base dure seulement 120 millisecondes. Pour le rendre visible, `laisserSilhouette` dépose tous les 30 pixels environ une copie du corps qui s’efface en 250 millisecondes. `actualiserDash` lance [le bruitage](assets/audio/dash.wav) au départ, au volume du curseur Bruitages.

### Où modifier le dessin d’une arme ?

Le champ `id` dans [le catalogue](js/armes/catalogue.js) correspond généralement au nom du PNG sans son extension. Avec `id: "katana"`, Phaser charge [katana.png](assets/images/katana.png). Le tirage, l’inventaire et le combat partagent cette image. Pour modifier un dessin, gardez sa taille et son fond transparent, puis rechargez la page.

Les [poings](assets/images/poings.png) illustrent le découpage d’une image. L’inventaire montre les deux gants. Dans [projectile.js](js/armes/projectile.js), `poings.add("gant", 0, 31, 0, 20, 19)` nomme une zone de 20 × 19 pixels à partir de la colonne 31 et de la ligne 0. Les deux mains utilisent cette même zone et bougent séparément.

### Comment fonctionne l’épée

Dans [js/armes/epee.js](js/armes/epee.js), `creerEpee` place le centre de rotation sur la poignée du dessin, sous la main mécanique. Après chaque déplacement, `animerEpee` oriente la frappe vers l’ennemi le plus proche du joueur. Sans ennemi, l’épée conserve sa dernière direction.

`animerEpee` choisit la direction, `avancerCombo` vérifie les passages de la lame et `placerEpees` actualise les images. Un coup de base dure 500 millisecondes. L’épée balaie 180 degrés en ralentissant à chaque extrémité. Seule la partie du coup entre 70 et 430 ms élimine les ennemis. Le coup suivant repart en sens inverse. Entre deux images, le jeu recalcule la position de la poignée et de la pointe toutes les 3 ms au maximum, et toutes les 1 ms au troisième coup. Phaser vérifie si chaque segment traverse la zone de la cible.

[js/joueur/corps.js](js/joueur/corps.js) et [js/joueur/lame.js](js/joueur/lame.js) dessinent ce coup sans changer les dégâts. Le personnage et ses deux bras ont des images séparées.

1. `choisirPosture` lit le temps écoulé dans le coup et choisit la pose : la direction du corps, l’image des jambes, la position de la tête et l’élan vers l’ennemi.
2. `dessinerCorps` recopie le personnage ligne par ligne. La tête se décale de quelques pixels, les pieds restent au sol et les lignes du milieu suivent. Le personnage penche ainsi sans devenir flou.
3. `tenirLame` place [le bras](assets/images/joueur-bras.png) sur l’épaule, choisit parmi ses 24 angles celui qui vise l’ennemi, puis pose l’épée dans la main.
4. `placerSecondBras` tend [le bras en tissu](assets/images/joueur-second-bras.png) vers le bout de la poignée. Chaque colonne de la planche correspond à un angle et chaque ligne à une longueur. Par exemple, si la main est à 22 pixels de l’épaule à l’écran, le jeu prend la ligne du bras de 11 pixels, car les dessins sont agrandis deux fois.

Les coups forment un combo de trois qui se répète. Le corps s’étire quand la lame est en haut, se jette en avant au milieu du coup et se baisse quand elle est en bas. Chaque coup repart dans l’autre sens, avec l’autre jambe devant. Au troisième, le personnage fait d’abord un tour sur lui-même. Les deux premiers coups ouvrent [une entaille en croissant](assets/images/entaille.png). Le troisième en ouvre [une plus grande](assets/images/grande-entaille.png).

Le personnage tient l’épée à deux mains, sauf pendant un dash. La planche de dash contient déjà le bras en tissu, tendu vers l’avant, et `placerSecondBras` cache alors l’autre. Pour rapprocher ou écarter les mains, change `ecartMains` dans [js/joueur/lame.js](js/joueur/lame.js).

`coupCombo` contient le numéro du coup, de 0 à 2. Pour modifier les entailles, change leur image ou leur départ dans `petiteEntaille` et `grandeEntaille`, ou leur vitesse avec `dureeImageEntaille`. Pour un corps plus ou moins penché, change `force` et `elan` dans `choisirPosture`.

Les objets Phaser gardent chacun un rôle. `scene.joueur` est invisible pendant la partie, mais donne la position, les collisions et le rythme des pas. `scene.corpsJoueur` est l’image que l’on voit.

### Comment s’affichent les dégâts

Toutes les attaques passent par `blesserEnnemi`, qui prévient `afficherDegats` dans [js/interface/degats.js](js/interface/degats.js). Un seul nombre rouge réunit les dégâts infligés à tous les ennemis pendant 400 millisecondes, soit environ un coup d’épée. Par exemple, 90 points sur un rat et 60 sur une momie affichent 150. Les bonus du joueur sont compris et le résultat est arrondi.

Le nombre se place au milieu des ennemis touchés, monte de 22 pixels et disparaît au bout de 800 millisecondes. Il n’y en a donc jamais plus de deux à l’écran. Si l’attaque entoure le joueur, le nombre passe au-dessus de sa tête.

Le bouton « Afficher les dégâts » des paramètres appelle `reglerDegats` dans [js/interface/menu.js](js/interface/menu.js). La fonction change `affichageDegats`, que `afficherDegats` consulte avant de créer un nombre. Les ennemis perdent les mêmes points de vie dans les deux cas.

### Pourquoi les personnages restent séparés

En Normal, `faireEntrerVague` dans [vagues.js](js/ennemis/vagues.js) utilise les dimensions de la caméra Phaser pour placer toute la vague en même temps autour du joueur. Le jeu tire au hasard des positions libres à différentes distances, au moins 96 pixels au-delà du bord de l’écran. Les ennemis les plus proches peuvent donc arriver avant les autres. Les ennemis du rôle Rapide peuvent venir d’un seul côté, de deux côtés voisins, de deux côtés opposés ou des quatre côtés. Chaque formation a 25 % de chances d’être choisie au début de la vague. Les snipers et les tanks peuvent toujours venir des quatre côtés et avancent jusqu’à être visibles et à portée avant de viser.

En Enfer, `ajouterEnnemiEnfer` cherche une place libre à 450–700 pixels du joueur et abandonne après 50 essais.

Les positions désignent le **centre** des personnages. Pour un joueur de 64 pixels de large et un ennemi de 20 pixels, `ecartMinimum` donne `32 + 10 + 2 = 44` pixels entre les centres lorsqu’ils se font face. Les 2 pixels supplémentaires laissent une marge entre les rectangles de collision. En hauteur, il faut 60 pixels car le personnage mesure 96 pixels de haut.

`deplacerCarre` traite séparément le déplacement horizontal et le déplacement vertical. Ainsi, on peut longer un voisin. Pour une diagonale, il découpe le trajet en petits pas de 8 pixels maximum par axe pour vérifier aussi le chemin du dash.

`deplacerSurAxe` regarde les voisins devant le carré et ignore ceux qui sont assez décalés sur le côté. Exemple sur une même ligne, avec le joueur à 100 et deux ennemis à 144 et 166.

- **Sans touche**, le premier ennemi au contact fait reculer le joueur de 1,8 pixel en 100 millisecondes. La vitesse totale de recul est limitée à 18 pixels par seconde. Deux pressions égales et opposées s’annulent.
- **En avançant de 3 pixels vers la droite**, le joueur doit atteindre 103. Le premier ennemi doit donc passer à 147. Pour lui faire de la place, le second passe à 169. La fonction s’appelle elle-même sur le voisin suivant tant qu’il manque de la place. C’est ce qu’on appelle la récursivité. Elle s’arrête au premier espace libre ou à la fin de la file.
- **En s’éloignant**, le joueur ne tire personne derrière lui. Les ennemis continuent leur poursuite normale. Les contacts peuvent faire perdre de la vie. Après la mort, Entrée relance une partie au niveau 1.

### Bestiaire

Dans [bestiaire.js](js/ennemis/bestiaire.js), chaque espèce reprend les statistiques de son rôle. Pour sélectionner une époque, utilisez par exemple `bestiaire.filter(type => type.epoque === "jurassique")`. Dans une scène de combat, `creerEnnemi(scene, type, x, y)` place directement une espèce à une position libre choisie par la scène. Sans vague, elle utilise les valeurs de départ.

Les 15 ennemis simples poursuivent le joueur et le blessent uniquement au contact. Leur champ `allure` indique « lente » ou « rapide ». En Enfer, ils gardent 20 PV. En Normal, une seule espèce par époque commence à 15 PV. Toutes les autres résistent à une frappe de l’épée de départ. Les nombres du tableau donnent leur vitesse en pixels par seconde.

| Époque | Lents | Rapides | Attaques particulières |
|---|---|---|---|
| moderne | Fantassin à baïonnette (88) | Pigeon (152) | CRS au bouclier, colosse lance-missiles, drone à rafales, tireur de précision |
| industrie | Automate (82), mineur (92) | Rat mécanique (170), araignée (160), Vesper (178) | — |
| moyen-age | Gobelin au couteau (118) | — | Mimique qui bondit, spectre aux trois flammes, chevalier et archer |
| antiquite | Momie (58), cobra (101) | Scorpion (146) | Scarabée qui accélère, Anubis aux huit orbes |
| prehistoire | Dodo (88), homme de Cro-Magnon (125) | — | Cro-Magnon lanceur de pierres, smilodon qui charge, mammouth qui saute et provoque un séisme |
| jurassique | — | Ptérosaure (168), compsognathus (198) | Tricératops lourd qui charge, raptor qui contourne, dilophosaure aux cinq crachats |

L’époque moderne compte six espèces et les cinq autres époques en comptent cinq. Les 31 espèces ont chacune 16 images de déplacement. Sur les nouvelles planches, une pose mesure 48 × 44 pixels, ou 80 × 44 pour laisser au gobelin la place de tendre le bras. Le CRS, le mineur, le chevalier, l’archer, les deux Cro-Magnon et le tricératops ont des poses de 80 × 72 pixels. Chaque attaque animée ajoute deux lignes de huit images. Les 16 dernières poses de chaque planche montrent la mort en 480 ms. Dès le coup fatal, la cible quitte le combat et laisse un seul cristal.

Le lanceur de pierres vise à 480 pixels pendant 900 ms. Sa pierre mesure 21 pixels de côté, ou 42 pour une élite. La zone de contact suit cette taille. Son caillou continue sur la trajectoire annoncée si le joueur se décale. Le gobelin arme son geste à 32 pixels du contact. Le couteau ne change pas sa portée. Le fantassin suit les mêmes règles avec sa baïonnette. Le chevalier lève son épée puis frappe dans un rayon de 42 pixels autour de la position visée, sans cercle au sol. Un éclat bleu marque l’impact du bouclier du CRS. Le spectre annonce trois trajectoires, Anubis huit et le dilophosaure cinq. Dans [combat.js](js/ennemis/combat.js), `angleSalve` donne la direction utilisée à la fois pour le trait et pour le tir.

À 280 pixels ou moins, le mammouth marque la position du joueur. Il se tasse pendant 350 ms puis bondit vers cette position en 600 ms. Sortez du cercle de 110 pixels de rayon avant sa réception. Le tricératops baisse ses cornes pendant 900 ms puis charge pendant 420 ms. Écartez-vous de la ligne dès qu’elle apparaît. Au contact, il donne un coup de tête après 540 ms. Cro-Magnon abat sa massue après 450 ms. Entre 85 et 280 pixels, le mineur plonge pendant 320 ms. Sous terre, il traverse les personnages et reste intouchable durant 820 ms. Les mottes marquent son trajet. Il cesse de suivre le joueur 200 ms avant de remonter. Sa sortie prend 320 ms, puis il donne un coup de pioche après 495 ms si le joueur est à portée. Le CRS avance à 72 pixels par seconde et frappe avec son bouclier après 585 ms. Pour les quatre coups, la dixième pose déclenche les dégâts si le joueur est encore devant et à portée. Le drone s’arrête à 380 pixels, vise pendant 650 ms puis tire cinq balles à 125 ms d’intervalle. Sortez de la ligne annoncée pour éviter la rafale entière.

### Vagues et boss

En Infini normal, le jeu tire une des six époques à chances égales pour les vagues 1 à 5. Toutes les cinq vagues, il choisit à chances égales parmi les cinq autres époques pour les cinq vagues suivantes. Une partie peut donc enchaîner Moderne → Antiquité → Moderne. Le terminal conserve les époques déjà tirées quand on revient à une vague précédente.

Le jeu choisit ses ennemis parmi les espèces de l’époque en cours. Aux vagues qui se terminent par 5, un mini-boss arrive seul, sauf si c’est le tour d’un boss majeur. Le décor et les boss dépendent de la même époque que les ennemis. En Industrie, tous les points vont au rôle Rapide. En Antiquité, seuls les rôles Rapide et Tireur sont disponibles.

En Normal, `creerVague` commence avec 30 points de danger. Le budget théorique augmente de 5 points par vague jusqu’à la vague 5, puis de 10 points par vague jusqu’à la vague 15. Dès la vague 16, il augmente de 15 points par vague sans plafond. Les vagues de boss et de mini-boss comptent dans la progression sans dépenser ce budget.

Chaque ennemi coûte par défaut 1 point pour le rôle Rapide, 5 pour un tireur et 10 pour un tank. Le jeu déduit le coût exact de chaque espèce tirée. Chaque époque conserve au moins une espèce à 1 point pour dépenser le reste.

`plafondTireurs` limite les ennemis qui tirent de loin : 1 à la vague 1, 2 à la vague 4, puis un de plus toutes les quatre vagues jusqu’à 10. Les tireurs encore en vie comptent. Les points restants vont aux ennemis de contact. En Enfer, la horde contient au plus 5 tireurs au départ, puis un de plus toutes les 20 secondes jusqu’à 20.

| Époque | Espèce à 15 PV | Coûts particuliers en points de danger |
|---|---|---|
| Moderne | Pigeon | Fantassin 4 |
| Industrie | Rat | Araignée et Vesper 2, mineur 3, automate 4 |
| Moyen Âge | Gobelin | Mimique 3 |
| Antiquité | Momie | Scarabée, scorpion et cobra 2, Anubis 7 |
| Préhistoire | Dodo | Cro-Magnon 2, smilodon 3, mammouth 11 |
| Jurassique | Compso | Ptéro 2, raptor 3 |

En Industrie, la première vague peut par exemple contenir 3 automates, 2 mineurs, 4 araignées et 4 rats. Ces 13 ennemis dépensent les 30 points. L’automate commence avec 90 PV et inflige 8 dégâts. Le mineur commence avec 45 PV et inflige 12 dégâts à la sortie du tunnel.

Le jeu répartit les types d’ennemis au hasard autour du joueur. Les renforts rejoignent les survivants après 22 secondes aux vagues 1 à 4. Ce délai augmente de 5 secondes après chaque mini-boss ou boss et atteint son maximum de 60 secondes à la vague 41. Si le dernier ennemi de la vague actuelle tombe avant, la vague suivante arrive après une pause de 3 secondes, même si des ennemis plus anciens survivent. Avant un mini-boss ou un boss, `pauseApresVague` porte cette pause à 10 secondes pour ramasser les cristaux. La pause ne dépasse jamais le temps qui restait à la vague. Les armes supplémentaires disparaissent à la fin de leur geste et restent équipées. La fonction `dureeVague` dans [vagues.js](js/ennemis/vagues.js) renvoie le délai en millisecondes.

Le décompte orange en haut à gauche indique le temps avant la prochaine vague. À dix secondes de l’arrivée d’un mini-boss, il devient rouge et une alerte apparaît pendant deux secondes. Pour le boss de fin de monde et les boss majeurs, la couleur passe au violet.

Le décompte disparaît pendant les vagues de boss et de mini-boss, qui se jouent sans limite de temps. À leur arrivée, les ennemis et leurs tirs disparaissent sans donner d’élimination ni d’expérience. Les cristaux déjà tombés restent disponibles.

Après la victoire, un cœur tombe sur le personnage et lui rend toute sa vie. À la disparition du boss, 40 cristaux bleus et 8 jaunes jaillissent de sa position, se dispersent autour du joueur puis sont attirés vers lui. Un mini-boss rapporte 28 XP, un boss de fin de monde ou un boss majeur 56 XP avant le bonus de Savoir. Si le joueur gagne un niveau, il choisit sa compétence avant son arme.

Chaque vague commence par un titre animé et deux notes montantes. Toutes les dix vagues, le titre devient plus grand et doré, et une troisième note retentit.

Quand les ennemis à un point représentent déjà un tiers du groupe, le jeu privilégie les espèces plus résistantes si le budget le permet. Pour toutes les espèces ordinaires, chaque vague terminée ajoute 6 % des PV de départ aux rapides et aux tireurs, 8 % aux tanks et 1,5 % des dégâts de départ. Le jeu arrondit le résultat à l’entier le plus proche. À partir de la vague 11, chaque vague ajoute aussi 4 % des PV de départ. À la vague 11, un tank ordinaire passe ainsi de 360 à 662 PV et de 25 à 29 dégâts. En Normal, le sniper vise à 800 pixels, le tank à 660 et l’archer à 640.

Un tir ennemi blesse quand son dessin touche le corps du joueur. Dans [combat.js](js/ennemis/combat.js), `corpsJoueur` donne la part de l’image occupée par ce corps : 46 % de la largeur et 72 % de la hauteur. Une balle qui passe dans le vide autour du personnage ne le touche pas.

**Élites** — Aucune élite n’apparaît avant la vague 6. Une vague offre une place par tranche de 15 ennemis, jusqu’à quatre. Chaque place a 20 % de chances de donner une élite à la vague 6, puis 5 points de plus par vague jusqu’à 100 % à la vague 22 (`chanceElite`). Chaque balayage d’épée compte une seule fois par élite, même si la lame la touche sur plusieurs images. Une élite garde au moins 1 PV pendant les quatre premiers impacts qui infligent des dégâts, même avec Exécution. Dès le cinquième, les dégâts et Exécution peuvent l’éliminer. Les élites se déplacent 10 % plus vite. Leurs sprites sont 35 % plus grands et leur zone de collision augmente de 20 %. Sauf pour les pierres, les projectiles sont 35 % plus grands et leur zone de touche suit leur dessin. Leurs dégâts de départ augmentent de 5 avec un minimum de 10, puis progressent de 2 % de cette valeur par vague terminée.

| Rôle de l’élite | PV de départ | PV ajoutés par vague |
|---|---:|---:|
| Rapide | 180 | 22 |
| Tireur | 270 | 30 |
| Standard | 600 | 50 |

**Attaques en pause** — Le joueur cesse d’attaquer pendant l’entrée en scène, la transformation et la défaite de chaque boss, pendant les scènes d’Anubis et du Prédateur, pendant toute la poursuite du Sphinx, tant que le Prédateur l’a jeté en l’air et tant qu’un boss lui a arraché ses armes (`boss.desarme`). Le coup déjà lancé se termine, puis il range sa lame dans son dos. Dans [epee.js](js/armes/epee.js), `etatsSansAttaque` donne la liste de ces moments. Les compétences actives restent utilisables quand le joueur garde le contrôle.

[repos.js](js/joueur/repos.js) dessine ces moments. `scene.garde` passe de 0, la lame en main, à 1, la lame rangée. Le personnage utilise alors [la course](assets/images/joueur-course.png) et [l’attente](assets/images/joueur-attente.png) avec leurs deux bras. `placesDuDos` règle la position de la lame pour chaque vue : une nouvelle arme reprend ces réglages sans dessin supplémentaire. À l’arrêt, le joueur regarde le point donné par `pointRegarde`, en général le corps du boss. Un boss encore caché peut indiquer l’endroit à suivre dans `boss.pointAction`, comme la Foreuse sous la terre.

**Boss par époque** — `tirerBoss` tire au hasard un des boss de l’époque, avec la même chance pour chacun. Le même boss peut donc revenir deux fois de suite. La Préhistoire, le Moyen Âge et le Jurassique n’ont qu’un boss, toujours le même.

**Boss majeurs** — Toutes les 25 vagues, `creerVague` remplace ce tirage par un boss majeur, choisi dans `BOSS_MAJEURS` selon l’époque : Anubis en Antiquité, le Prédateur au Jurassique. `epoqueVague` place donc toujours les vagues 21 à 25, 46 à 50, etc. dans l’une de ces deux époques. La Fonderie n’arrive dans aucune vague : elle ne s’obtient que par ses démos.

| Époque | Mini-boss et boss de fin de monde |
|---|---|
| Moderne | Stanley ou le Pilon |
| Préhistoire | Mammouth alpha |
| Révolution industrielle | Colosse de cuivre ou Foreuse titan |
| Moyen Âge | Chevalier écarlate |
| Jurassique | Spinosaure des marais |
| Antiquité | Nekhâros ou Serkhât |

**Sons de la Préhistoire** — Les bruitages du mammouth et du spinosaure mêlent synthèse et enregistrements CC0 publiés par craigsmith sur Freesound. Les barrissements proviennent de [R01-34](https://freesound.org/people/craigsmith/sounds/479814/) et [G12-40](https://freesound.org/people/craigsmith/sounds/437973/). Les grondements utilisent deux prises d’alligator, [S27-16](https://freesound.org/people/craigsmith/sounds/675512/) et [G12-01](https://freesound.org/people/craigsmith/sounds/437933/), et un [tigre](https://freesound.org/people/craigsmith/sounds/437978/). Le marais combine les éclaboussures de [R27-12](https://freesound.org/people/craigsmith/sounds/480852/) et [R23-15](https://freesound.org/people/craigsmith/sounds/482852/).

**Spinosaure des marais** — Le [Spinosaure](js/boss/spinosaure.js) arrive hors champ et longe le joueur sous l’eau. Le museau apparaît avant le corps. Le combat commence après 6,7 secondes. Le Spinosaure a 4 200 PV dans sa démo. Les bandes rouges annoncent les morsures et les griffades. Le cercle indique la sortie de l’eau. En deuxième phase, la gueule frappe dès son apparition et vous repousse. Quittez le couloir de sa morsure par le côté, changez de direction entre les coups de griffes et passez entre les épines à sa sortie de l’eau. Pendant sa plongée, il est hors de portée. À mi-vie, le combat se suspend pendant 3,6 secondes. Les écailles virent au rouge et des pics ivoire poussent de la queue au crâne. Dès la reprise, traversez le front d’écume de son cri avec un dash pour éviter un recul de 135 pixels. Ses enchaînements passent de deux à trois griffades et il projette douze épines au lieu de dix. Le terrain reste sombre jusqu’à sa défaite. Deux attaques apparaissent alors en phase 2. Sortez du tourbillon avant que les mâchoires ne se referment. Face à l’étau, rejoignez le passage libre, large de deux bandes, avant le croisement des épines. Chaque attaque laisse à un joueur qui réagit en 0,35 seconde le temps de l’éviter en marchant, sans dash.

Les cris d’entrée et de rage combinent deux sons sous licence [CC0](https://creativecommons.org/publicdomain/zero/1.0/), [T-Rex Calls de CaveboyTup](https://freesound.org/people/CaveboyTup/sounds/529462/) et [G12-47-Lions Roaring de craigsmith](https://freesound.org/people/craigsmith/sounds/437980/). Les extraits ont été ralentis, filtrés et mixés pour le jeu, puis exportés en WAV mono 16 bits à 24 kHz.

**Mammouth alpha** — Le [Mammouth alpha](js/boss/mammouth-alpha.js) a 2 700 PV dans sa démo. À mi-vie, il devient invulnérable le temps de son cri, repousse le joueur sans dégâts et appelle quatre mammouths une seule fois par combat. Il bondit et projette un souffle de glace continu. Le cône bleu reste fixe pendant les 720 ms de préparation. Dès que la glace sort, le jet suit le joueur à 25° par seconde au maximum. Un dash sur le côté permet de sortir du cône. Le givre peut blesser à nouveau après 800 ms. À l’atterrissage, cinq ondes partent sans indication de direction. Passez entre elles. À proximité, il frappe avec ses défenses. Au-delà de 500 pixels, sa prochaine attaque est une charge. Sortez du couloir par le côté.

La carte détermine le boss. La vague et l’équipement du joueur déterminent ses PV. `vieBoss`, dans [boss.js](js/boss/boss.js), part des dégâts par seconde d’un équipement ordinaire : 60 au premier duel, puis 45 de plus par époque. Le duel dure alors de 20 secondes au début à 45 secondes à partir de la vague 55, si tous les coups portent. Avec cet équipement, un boss a 1 200 PV à la vague 5, 3 750 à la vague 15 et 7 200 à la vague 25. `forceEquipement`, dans [progression.js](js/armes/progression.js), mesure ensuite les vraies armes du joueur, avec Puissance, Agilité, Précision et Détermination. Les PV suivent la moitié de l’écart au premier duel (`suivi`), puis 5 % de plus par époque, jusqu’à 90 %. Une arme trop forte écrase donc un peu les premiers boss, puis ils la rattrapent. Une nouvelle arme est prise en compte sans autre réglage.

Les tirs gardent 65 % de leurs dégâts contre un boss (`partTirBoss` dans [combat.js](js/ennemis/combat.js)), car on les lance de loin, sans danger. La Mue du dragon en garde 40 % (`partMueBoss`). Les autres ennemis subissent les dégâts entiers.

Les dégâts directs d’une compétence active sont limités à 30 % des PV maximum du boss par lancement, tous impacts et bonus compris. Les armes des ombres ont leur propre réduction. Les attaques des boss gagnent par paliers de dix vagues 20 % de leurs dégâts de départ. Bastion divise les dégâts par deux après Carapace, sans plafond, avec un arrondi au point supérieur.

En Enfer, la difficulté dépend du temps. Toutes les 30 secondes, les ennemis autres que les 15 espèces simples gagnent 10 points de vie, y compris ceux déjà présents. Un tireur à 32 sur 40 passe à 42 sur 50. Il lui manque toujours 8 points.

Le Colosse suit une **machine à états**, une liste d’étapes dont une seule est active à la fois. Dans [boss.js](js/boss/boss.js), `boss.etat` passe par `arrivee`, `demarrage`, puis alterne entre `repos` et `attaque` jusqu’à `vaincu`. Pendant ce combat, les apparitions ordinaires sont suspendues.

Le dirigeable transporte le [Colosse](js/boss/colosse.js) avant de le lâcher. Une fois au sol, chaque pas avance selon la distance parcourue. Le jeu change de pose tous les 4 pixels et boucle après 16 poses. À l’arrêt, le moteur continue de tourner et les pieds restent au sol.

Chaque attaque a trois phases. L’annonce montre la cible, la phase active exécute le geste et le retour prépare le repos. Le poing vise un cercle, les trois projectiles suivent les lignes et le saut se termine dans le cercle annoncé. Le poing vérifie la position du centre du joueur une seule fois à pleine extension, le saut à la réception. Revenir dans le cercle après le choc ne coûte aucun point de vie. Pour les projectiles, seul le noyau lumineux peut toucher le joueur ou être renvoyé avec l’épée. Si une image de 16 ms commence 10 ms avant la fin de l’annonce, la boucle poursuit la phase active pendant les 6 ms restantes.

Le Colosse entre en phase 2 à la moitié de ses points de vie. Son cri repousse le joueur et bloque brièvement ses déplacements. Après une seconde de charge, le blindage se déploie et les projectiles deviennent bleus. Les attaques accélèrent et le repos entre deux attaques passe de 650 à 280 ms. Les [tests du boss](tests/boss.test.js) vérifient ces durées et la direction du recul au contact.

**Chevalier écarlate** — Ce boss possède 2 400 PV dans sa démo. [chevalier-ecarlate.js](js/boss/chevalier-ecarlate.js) décide de ses coups et reprend de `boss.js` la barre de vie et la défaite. Les zones rouges et les cercles annoncent chaque coup. À plus de 330 pixels, il choisit l’estocade, les lames ou la chute. Il ne joue jamais deux fois de suite le même coup. Comme le Colosse, il est intouchable pendant son cri et sa défaite donne un tirage d’arme.

| Coup | Dégâts | Comment l’éviter |
|---|---:|---|
| Estocade éclair | 22 | Sortir de la bande sur le côté, avant ou juste après son verrouillage |
| Triple taillade | 16 par coup | Reculer sans s’arrêter, car il avance d’un pas à chaque coup |
| Lames écarlates | 14 par lame | Se placer entre deux trajectoires |
| Chute du ciel | 26, puis 14 pour l’onde | Quitter le cercle, puis traverser l’onde avec un dash ou la distancer |
| Cyclone | 12 toutes les 0,5 s | S’éloigner pendant trois secondes, puis frapper quand il est étourdi |
| Lame titanesque, à la moitié de sa vie | 26 | Tourner près de lui dans le sens de la lame, qui repart ensuite à l’envers |
| Jugement écarlate, au cinquième de sa vie | 20 par épée, puis 55 | Esquiver les épées, puis rejoindre le cercle clair avant l’explosion |

Après sa rage, il enchaîne deux estocades, deux salves ou deux chutes et prépare ses coups 20 % plus vite. Pendant les deux grandes attaques, un cercle de 520 pixels retient le joueur près du boss. Les dégâts du tableau sont donnés avant réduction. Les [tests du chevalier](tests/chevalier-ecarlate.test.js) vérifient que l’estocade, la chute et le jugement restent évitables en marchant.

Ses 17 bruitages sont les fichiers `chevalier-….wav` de [assets/audio/](assets/audio/). Ils ont été calculés pour le jeu, sans enregistrement extérieur. `scene.sonChevalier("cri")`, préparé dans [sons.js](js/sons.js), joue `chevalier-cri.wav`. Pour changer un son, remplacez son fichier en gardant son nom. Chaque son existe en deux copies, car l’écho d’un coup peut durer plus longtemps que l’attente avant le suivant. Un tour de cyclone commence toutes les 0,32 s, donc son fichier doit durer moins de 0,64 s. Pendant le combat, une pause les suspend et ils reprennent au même endroit. Après sa défaite, le dernier écho se termine pendant le choix de l’arme.

Sa [planche](assets/images/chevalier-ecarlate.png) contient 13 gestes de huit images. `CHEVALIER_GESTES` donne la ligne de chaque geste. La [planche de rage](assets/images/chevalier-ecarlate-rage.png) reprend les mêmes dessins avec d’autres couleurs.

**Colonnel Stanley** — Ce mini-boss a 2 000 PV dans sa démo. [stanley.js](js/boss/stanley.js) décide de ses actions et reprend de `boss.js` la barre de vie et la défaite. Il tombe du ciel, enchaîne cinq poses de musculation, puis lance le combat avec son grand V. `boss.etat` passe par `arrivee`, `combat`, `blindage`, `carapace` puis `vaincu`.

| Étape | Ce qu’il fait | Comment répondre |
|---|---|---|
| Phase 1 | Tourne autour du joueur, sprinte, tire à genou et s’enfuit si on reste trop longtemps à moins de 200 pixels | Bouger sans arrêt : chaque balle (6 dégâts) vise la position où se trouvait le joueur |
| Roquette | Verrouille le joueur avec un marqueur, puis tire une roquette téléguidée (30 dégâts) | Dasher quand le marqueur clignote en blanc. Un dash trop tôt ne coupe pas le guidage |
| Armure, à la moitié de sa vie | Reprend sa pose en V pendant que quatre plaques se referment sur lui. Il est intouchable | Le joueur reste libre de bouger et de se placer |
| Phase 2 | Immobile dans sa carapace, il tire des roquettes plus souvent. Trois ou quatre soldats, fantassins à baïonnette ou snipers, sautent en parachute toutes les cinq secondes | Frapper au corps à corps : les autres dégâts ricochent. Un joueur qui n’a que le pistolet le blesse quand même. Sa mort élimine tous ses soldats |

Le verrouillage attend que le dash soit rechargé à l’arrivée de la roquette (`dashPossible`). Le dash reste donc toujours possible, sauf si le joueur l’utilise après l’apparition du marqueur. `STANLEY_SOLDATS_MAX` limite ses soldats présents à dix, sans compter les survivants de la vague précédente. Ils ont peu de vie au départ : 80 PV pour un fantassin et 50 pour un sniper. Les [tests de Stanley](tests/stanley.test.js) vérifient l’esquive, l’immunité et la composition des pelotons.

Ses images sont les planches `stanley….png`, `fantassin.png` et `parachute.png` de [assets/images/](assets/images/). `STANLEY_GESTES` et `STANLEY_ALLURES` donnent la première image de chaque animation. Les bras armés sont dessinés à part, avec 13 inclinaisons, pour suivre le joueur pendant que les jambes marchent. Ses 27 sons `stanley-….wav` ont été calculés pour le jeu, sans enregistrement extérieur.

Treize de ces sons sont des voix en charabia. `faireParlerStanley` joue une phrase précise et `bavarderStanley` en tire une au hasard pendant les pauses de la mitrailleuse. Si vous remplacez un fichier de voix, mettez aussi à jour sa durée dans `STANLEY_VOIX` : elle évite que deux phrases se chevauchent. `STANLEY_RAFALE` et `STANLEY_PAUSE_RAFALE` règlent la durée des tirs et du silence qui suit.

**Dessin de Nekhâros** — [nekharos-dessin.js](js/boss/nekharos-dessin.js) décrit les deux costumes avec une lettre ou un chiffre par pixel et un point pour le transparent. [nekharos-corps.js](js/boss/nekharos-corps.js) assemble les pièces autour des articulations et trace le contour extérieur après chaque changement de pose.

**Nekhâros** — Les sons du combat sont les fichiers `nekharos-*.wav` de [assets/audio/](assets/audio/). Le cri, l’appel et l’effort utilisent trois montages de [Male Yelling out a War Cry 4](https://freesound.org/people/WelvynZPorterSamples/sounds/621335/) de WelvynZPorterSamples (CC0). Le cri complet accompagne la sortie du tombeau. L’appel, plus court, accompagne la mue et les tornades.

**Anubis** — Ce boss majeur a 2 400 PV dans sa démo et suit ensuite la progression des autres boss : environ 7 200 à la vague 25. Les vider ne suffit pas à le tuer. `boss.etat` suit tout le combat : `arrivee`, `combat`, `fausseMort`, `venueSphinx`, `poursuite`, `effondrement`, `saisie`, `exil`, `jugement`, `expulsion` puis `execution`.

| Étape | Ce qu’il fait | Comment répondre |
|---|---|---|
| Phase 1 | Frappe au bâton, lève des salves de vagues de sable aux bords de l’écran et tire des rayons annoncés par un trait fin. Une salve continue pendant qu’il frappe ou tire : `ANUBIS_SALVES` règle le nombre de vagues, leur écart et leur vitesse | Sortir de l’arc orange, rejoindre le passage déjà visible au bord de l’écran et quitter les traits avant qu’ils s’allument |
| Fausse mort | Fend en deux le titre « Anubis vaincu ! » et s’enfuit | Le joueur ne contrôle plus rien jusqu’au retour du combat |
| Phase 2 | Debout sur son Sphinx, il est intouchable pendant 45 secondes. Le Sphinx descend de plus en plus vite et atteint la vitesse du joueur pour les 15 dernières secondes | Fuir vers le bas, sortir des couloirs des ankhs géants et éviter les piques |
| Passage à la phase 3 | Il enfonce son poing dans le ventre du joueur, l’emporte à travers le désert en passant deux fois le mur du son, puis l’abat au sol | Scène sans contrôle ni dégâts |
| Phase 3 | Épuisé au bout d’un couloir, il envoie des vagues de plus en plus serrées. Son bouclier renvoie les coups donnés de loin | Remonter le couloir et le frapper de près, trois fois. Chaque coup détruit un ankh et le projette plus loin |

| Fichier | Contenu |
|---|---|
| [anubis.js](js/boss/anubis.js) | Arrivée, phase 1, caméra et indicateurs |
| [anubis-titre.js](js/boss/anubis-titre.js) | Carte de titre en sable, affichée avant sa descente |
| [anubis-cinematique.js](js/boss/anubis-cinematique.js) | Entrée vue de dos : le soleil descend, éblouit le joueur et révèle Anubis. `ANUBIS_CINEMATIQUE` la coupe, `ANUBIS_AUBE_CINE` donne l’heure de chaque moment |
| [anubis-sphinx.js](js/boss/anubis-sphinx.js) | Fausse mort, poursuite et chute du Sphinx. `SPHINX_ATTAQUES` donne l’heure de chaque attaque |
| [anubis-charge.js](js/boss/anubis-charge.js) | Passage à la phase 3 : coup de poing dans le ventre, charge à travers le désert et coup de bâton. `ANUBIS_CHARGE` donne l’heure de chaque moment, `CHARGE_VITESSES` les trois vitesses |
| [anubis-jugement.js](js/boss/anubis-jugement.js) | Phase 3 et exécution. `ANUBIS_MANCHES` règle la vitesse des vagues et la largeur des passages |
| [anubis-effets.js](js/boss/anubis-effets.js) | Vagues, rayons, ankhs géants, éclats et effets d’écran |

Les [tests d’Anubis](tests/anubis.test.js) vérifient que les passages restent accessibles en marchant. Ses images sont les planches `anubis-….png` et `sphinx-….png`. `joueur-malmene.png` montre le joueur emporté pendant la charge, qui ne lui retire aucun PV. `joueur-dos.png` reprend son sprite de dos pour la cinématique d’entrée : debout, tête levée, puis bras levé, de nuit puis en contre-jour. `anubis-eclot.png` montre Anubis roulé en boule dans le soleil, puis qui se déplie jusqu’à sa lévitation : 4 images de souffle et 16 de dépli. Ses 25 sons `anubis-….wav` ont été calculés pour le jeu, sans enregistrement extérieur. `anubis.png`, sans suffixe, appartient à un ennemi des vagues ordinaires.

**Serkhât** — Ce scorpion géant a 3 600 PV dans sa démo. Son corps est une carapace : un coup n’y laisse qu’un dixième de ses dégâts (`SCORPION_PART_CARAPACE`). Il faut frapper sa queue, qui compte une fois et demie (`SCORPION_PART_QUEUE`), partout où elle sort du sol. Sa base, derrière lui, est toujours à portée : elle ne prend que la moitié des dégâts (`SCORPION_PART_BASE`). Ses couleurs le montrent : éteintes sur le corps, elles se ravivent plaque après plaque jusqu’à la queue. Deux cibles invisibles la représentent, `cibleBase` et `cibleDard`. Quand l’une d’elles est à portée, les armes automatiques la préfèrent à la carapace. `boss.etat` passe par `arrivee`, `combat`, `enrage`, `combat` puis `vaincu`.

Il n’a qu’une queue, donc un seul geste est visible à la fois. Pendant la traversée et le tourbillon, une longue partie reste dehors (`boss.queue.murs`) et le dard continue plus loin. Chaque attaque suit le même ordre : l’éboulis file jusqu’à un trou, la queue en sort, une zone rouge bordée d’orange montre où elle va frapper, elle frappe, puis elle rentre par le même trou. En première phase, elle ne sort que pour un coup. À mi-vie, elle s’arrache du sable en entier et s’enroule en trois tours autour du joueur. Enroulée ou dressée, elle ne blesse pas. Seule la queue qui traverse l’écran blesse au contact.

Les pinces et la queue attaquent ensemble. `boss.attaque` est le geste de la queue, `boss.renfort` celui des pinces. Quand la queue a frappé, les pinces prennent leur élan pendant qu’elle se replace : elles mordent un joueur proche et lancent des bosses de sable vers un joueur éloigné. `SCORPION_RELAIS` donne les coups de queue qui les déclenchent. Le corps ne pivote pas : si le joueur reste dans son dos, il plonge sous le sable et ressort en face. S’il s’attarde contre le corps, la ruade part, même pendant une attaque de la queue (`surveillerCorpsACorps`).

| Attaque | Comment l’éviter |
|---|---|
| Pique : la queue se cabre à côté du joueur et plante son dard | Quitter le cercle, puis frapper le dard planté |
| Percées : la queue jaillit sous les pieds, plusieurs fois | Quitter le cercle qui se fend |
| Claque : toute la longueur s’abat comme un tronc et chasse des bosses de sable | Sortir de la bande par le côté, puis passer entre les bosses |
| Fauche : la queue balaie tout le devant de son trou | Passer derrière le trou ou s’éloigner |
| Traversée : la queue traverse tout l’écran au ras du sol et n’en finit pas de passer, pendant que le dard ressort sous le joueur. En phase 2, elle fait aussi le chemin du retour | Sortir de la bande, puis esquiver le dard sans toucher la queue. Un dash passe par-dessus |
| Tourbillon : la queue tourne sous terre et creuse un entonnoir qui aspire le joueur, puis le dard jaillit du fond | Marcher contre le courant, puis quitter le grand cercle quand l’entonnoir se referme |
| Ruade : si le joueur s’attarde contre lui, il se cabre et s’écrase | S’éloigner dès qu’il se dresse, puis revenir |
| Spirale (phase 2) : trois tours de queue autour du joueur. Le dard frappe le centre, puis tous les anneaux claquent, puis le dard encore | Aller sur les anneaux, revenir au centre, puis repartir sur les anneaux |
| Nid (phase 2) : trois détentes droites et un tour complet, depuis la queue enroulée | S’écarter de la bande ; pour le tour, s’éloigner ou dasher. La queue enroulée se frappe librement entre deux coups |
| Queue attrapée (phase 2) : il claque des pinces vers sa queue, la rate, la saisit, tire dessus et la lâche, deux fois | Sortir de la bande par le côté. S’abriter sous lui ne marche pas : il retombe dessus |
| De dos (phase 2) : il ressort retourné, regarde par-dessus son épaule, abat sa queue, balaie tout l’arrière, puis l’abat encore | Sortir de la bande par le côté. Pour le balayage, rester contre le tas d’anneaux, dans la partie sans rouge, puis repartir : le dard vise ceux qui y restent |
| Pinces, en relais de la queue : une morsure en bande ou un coup au sol qui lance des bosses de sable | Sortir de la bande par le côté, ou passer entre les bosses |

La queue n’est jamais recomposée par le code. Les planches `scorpion-queue-….png` montrent à chaque image le trou, le sable, la queue et le dard peints ensemble. [scorpion-planches.js](js/boss/scorpion-planches.js) donne pour chaque image sa place, son trou, sa durée et les points où la queue peut être touchée. Sur les planches `fronde`, `dos…` et `fin` (sa mort), le corps et la queue sont peints sur la même image : le sprite du corps se cache pendant ce temps. Il est produit avec les planches : ne le modifiez pas à la main. Une très grande planche est coupée en plusieurs fichiers (`morceaux`), sinon son premier affichage fige le jeu un instant.

[scorpion.js](js/boss/scorpion.js) contient les réglages, les déplacements et les pinces, [scorpion-attaques.js](js/boss/scorpion-attaques.js) les attaques de la queue, [scorpion-queue.js](js/boss/scorpion-queue.js) son trajet, ses gestes et les zones rouges, [scorpion-traces.js](js/boss/scorpion-traces.js) les éboulis et [scorpion-scenes.js](js/boss/scorpion-scenes.js) l’arrivée, la mue et la mort. Le corps est dans `scorpion-0.png` et `scorpion-1.png` : `SCORPION_GESTES` donne les images de chaque geste. Les [tests de Serkhât](tests/scorpion.test.js) vérifient ses dégâts, le choix de ses attaques et ses planches. Ses sons `scorpion-….wav` et ses deux musiques ont été calculés pour le jeu, sans enregistrement extérieur.

**Le Pilon** — Ce mini-boss est une presse noire de l’armée, montée sur quatre pattes d’araignée. Aucune arme ne la blesse. Ses PV ne dépendent donc pas de la vague, contrairement à ses dégâts. Le joueur survit jusqu’à sa surchauffe, puis frappe son cœur une fois. Au troisième coup, elle est détruite. `boss.etat` passe par `arrivee`, `combat`, `surchauffe`, `touche` puis `vaincu`.

Ses yeux servent de chronomètre : ils s’allument un par un et la surchauffe suit le dernier. Les trois manches durent 19, 23 et 26 secondes, le temps de finir l’attaque en cours en plus : `PILON_MANCHES`. Son `rythme` resserre les ondes d’une manche à l’autre. Si personne ne frappe pendant les 6,5 secondes où le cœur est ouvert, l’épreuve reprend à un peu plus de la moitié (`PILON_SURCHAUFFE`).

| Attaque | Comment l’éviter |
|---|---|
| Rafale : cinq à huit ondes orange rapides, avec beaucoup de passages | Rejoindre un des quatre passages, déjà visibles au sol quand la presse se lève. Ils tournent un peu à chaque onde, et peuvent changer de sens dans la dernière manche. Se rapprocher de la presse raccourcit le chemin |
| Ondes lourdes : quatre ondes rouges lentes, avec deux passages opposés, puis un seul en dernière manche | Courir vers le passage suivant dès qu’il s’affiche. Il s’ouvre à environ un quart de tour du précédent, d’un côté ou de l’autre. Un passage unique s’ouvre un peu moins loin et laisse un quart de seconde de plus. Rester assez près de la presse, sinon le trajet devient trop long : `PILON_LOURDE` |
| Onde pleine | Dasher à travers. `pleinePossible` attend que le dash soit prêt, sinon l’onde garde quatre passages |
| Bonds | Quitter le cercle orange du côté d’un passage : chaque atterrissage lâche une onde brisée |
| Aimant | Marcher à l’opposé de la presse, puis sortir du cercle avant le choc |
| Décharges entre deux piliers | Quitter la bande bleue, annoncée une seconde avant |

[pilon.js](js/boss/pilon.js) contient les réglages, l’enchaînement et la caméra, [pilon-ondes.js](js/boss/pilon-ondes.js) les ondes et les décharges, et [pilon-arene.js](js/boss/pilon-arene.js) les piliers et la clôture. En coop, la presse vise chaque joueur à tour de rôle. [pilon-coop.js](js/boss/pilon-coop.js) envoie à l’invité un résumé des ondes et des piliers, qu’il redessine lui-même, et recule aussi sa caméra. `PILON_CHAINE` règle le rythme de leur chute. Les [tests du Pilon](tests/pilon.test.js) vérifient que les passages se rejoignent en marchant. Ses images sont les planches `pilon-….png` : `pilon-0`, `pilon-1` et `pilon-2` montrent la presse de plus en plus abîmée. `PILON_GESTES` donne les images de chaque geste et `PILON_TETES` la place des yeux. Ses 12 sons `pilon-….wav` et sa musique ont été calculés pour le jeu, sans enregistrement extérieur.

**La Fonderie** — Ce boss majeur est une usine vivante. Il ne s’obtient que par ses démos. Aucune arme ne blesse l’usine : chaque phase a sa barre, qui compte ce qu’il reste à détruire ou à fermer. L’Ouvrier de Fer commence la phase 2 avec tous ses PV. Le joueur récupère tous ses PV au début de la phase 3. `boss.etat` suit l’ordre du tableau. Entrée ou Espace passe un film.

| Étape | Ce qu’il faut faire | États |
|---|---|---|
| La chaîne | Frapper les barils pour les envoyer dans les trois générateurs, trois coups chacun. La pince attaque à chaque changement de générateur. Un levier inverse le tapis au-dessus du gouffre | `arrivee`, `eveil`, `chaine`, `bascule`, `rupture`, `broyeur` |
| L’Ouvrier de Fer | Piloter une machine et briser quatre vérins de 40 PV. Une tourelle apparaît au deuxième vérin détruit, puis revient au hasard après sa destruction. Une seule à la fois. | `cabine`, `ouvrier`, `percee`, `coeur` |
| Le Cœur | Rester sans bouger devant chacune des quatre vannes, 4 secondes par vanne. Une vanne quittée garde sa position | `puits`, `vannes`, `silence`, `alarme` |
| La course | Traverser six tronçons et atteindre le Cœur en 36 secondes. À zéro, le joueur perd un tiers de sa vie et repart du début | `course`, `atteint`, `final`, `fin` |

Aux commandes de l’Ouvrier de Fer, les armes, le dash et les compétences du joueur attendent : `boss.aBord`.

| Commande | Effet |
|---|---|
| Clic gauche | Coup de poing vers la souris |
| Clic droit | Attraper un objet ou un ennemi, puis le lancer. Un vérin souffre plus d’un lancer que d’un coup |
| Espace | Propulsion à la vapeur |
| A | Marteau, qui renverse tout autour |
| E (maintenir) | Bouclier, qui renvoie les boulets |

Chaque geste chauffe la machine. À fond, elle s’arrête 2,6 secondes et prend plus de dégâts : `OUVRIER_CHALEUR`.

Dans le puits, les éruptions, les artères et les jets de vapeur s’annoncent au sol. Les passerelles qui tombent sont choisies par `groupesEffondrables`, qui garde toujours un chemin vers chaque vanne. Dans la course, chaque vide se passe au dash : `COURSE_TRONCONS` règle la distance entre deux vides et `COURSE_PIEGES` la place des pièges.

| Fichier | Rôle |
|---|---|
| [fonderie.js](js/boss/fonderie.js) | Enchaînement des étapes, films, barre et dégâts |
| [fonderie-salle.js](js/boss/fonderie-salle.js), [fonderie-barils.js](js/boss/fonderie-barils.js), [fonderie-machines.js](js/boss/fonderie-machines.js) | La chaîne : tapis et gouffre, barils, puis presses, scies, pince, aimant et leviers |
| [fonderie-halle.js](js/boss/fonderie-halle.js), [fonderie-ennemis.js](js/boss/fonderie-ennemis.js), [fonderie-ouvrier.js](js/boss/fonderie-ouvrier.js) | La halle et ses vérins, les robots qui la défendent, la machine pilotée |
| [fonderie-coeur.js](js/boss/fonderie-coeur.js) | Passerelles, vannes et attaques du Cœur |
| [fonderie-course.js](js/boss/fonderie-course.js) | Le couloir, le compte à rebours et les pièges |

Les [tests de la Fonderie](tests/fonderie.test.js) vérifient que chaque générateur peut être atteint, que les passerelles restent reliées et que la course se gagne en marchant. Ses images sont les planches `fonderie-….png`, ses cinq films les `fonderie-…-pixel.mp4`. Ses sons, ses trois voix et ses musiques ont été calculés pour le jeu, sans enregistrement extérieur.

**Le Prédateur** — Ce boss majeur se bat dans un nid rond, fermé par des feuillages infranchissables. `boss.etat` suit tout le combat : `arrivee`, `couple`, `rage`, `chasse`, `devoration`, `colosse` puis `agonie`.

| Étape | Ce qu’il fait | Comment répondre |
|---|---|---|
| Phase 1 | Ronce et Cendre ont 1 150 PV et une barre chacun. Ils ont sept figures à deux : `COUPLE_CYCLE`. Le premier tour suit cet ordre, les suivants sont mélangés. À la moitié de leur vie, ils crient ensemble et enchaînent plus vite | Quitter les couloirs griffés au sol, puis frapper le raptor qui reprend son souffle. Même en furie, un couloir se dessine pendant au moins 0,64 seconde : `RUEE_MINIMUM`. Dans `ciseaux`, le passage sûr est tiré au hasard à chaque aller (`placesCiseaux`) : rester immobile ne suffit pas. S’écarter entre deux ruées face à face les fait se percuter : ils restent sonnés 3 secondes. La phase finit dès qu’un des deux meurt |
| Rage | Ronce et Cendre ne pleurent pas de la même façon : `RAGE_RONCE` et `RAGE_CENDRE`. Puis le survivant arrache les armes du joueur et les jette hors du nid | Scène sans contrôle, qui retire 10 PV |
| Phase 2 | Il court caché dans les feuilles et traverse le nid, de plus en plus vite. Rien n’est dessiné au sol : `PASSAGES` règle les traversées. Ronce fait parfois demi-tour aussitôt, Cendre change de sens plusieurs fois (`VIRAGES`) : `passagesDeChasse`. Ils sortent toujours là où leurs feuilles se sont arrêtées | Écouter de quel côté viennent les bruits, guetter les feuilles qui bougent, les lucioles qui s’éteignent et les yeux qui s’allument, puis esquiver. Une esquive parfaite retire un passage |
| Dernier assaut | Une charge impossible à éviter, sans dégâts, projette le joueur près de ses armes | Scène sans contrôle |
| Phase 3 | Le Prédateur a 4 800 PV et le joueur récupère 30 % de sa vie. Il chasse d’abord en silence : il attrape le joueur, éteint la lumière, aspire l’air, mord et balaie avec la queue. `BETE_CYCLES` donne ces attaques. Aux deux tiers puis au tiers de sa vie, il perd des crocs, des plaies s’ouvrent et un arbre tombe : `COLOSSE_BLESSURES`. À la moitié de sa vie, il devient intouchable le temps d’un cri, l’orage éclate, puis il enchaîne des attaques plus violentes. `COLOSSE_MORSURE` et `COLOSSE_CHARGE` donnent deux durées : la zone suit le joueur (`suit`), puis ne bouge plus (`fige`) | Survivre à la suite, puis frapper quand ses crocs restent plantés ou quand il s’écrase. Ces coups comptent 2,1 fois : `COLOSSE_BLESSURE`. Le reste du temps, on peut frapper ses pattes : chaque coup compté retire 2 PV, quelle que soit l’arme, au plus un toutes les 0,45 seconde (`BETE_PATTES`) |
| Mort | Le joueur ouvre un portail sous lui, puis le referme sur son cou et ses mains | Scène sans contrôle, jouée par `predateur-mort-pixel.mp4`. `AGONIE` donne l’heure de chaque moment |

| Fichier | Contenu |
|---|---|
| [predateur.js](js/boss/predateur.js) | Nid, feuillages, dégâts, armes perdues, barres de vie et caméra |
| [predateur-ambiance.js](js/boss/predateur-ambiance.js) | Lumière de chaque étape, lucioles, pluie, foudre et traces gravées dans le sol |
| [predateur-arene.js](js/boss/predateur-arene.js) | Branches du nid et arbres, que la phase 3 casse peu à peu |
| [predateur-planches.js](js/boss/predateur-planches.js) | Place de chaque image dans ses planches. Ce fichier est écrit par un outil : ne le modifie pas à la main |
| [predateur-esquive.js](js/boss/predateur-esquive.js) | Coups à éviter au dash (cercle clair qui se resserre) : `COUP_DASH` règle leur taille et le repos entre deux, plus long que la recharge du dash. Si le dash n’est pas prêt, le même coup s’évite en marchant. Esquive parfaite : quitter une zone avec un dash moins de 0,13 seconde avant le coup (en marchant, cela ne compte pas) ralentit la bête un instant et rend le dash. `ESQUIVE` règle ces durées |
| [predateur-rochers.js](js/boss/predateur-rochers.js) | Rochers de la phase 3. Un rocher ne l’arrête jamais : il se fend, puis se brise (`fissurerRocher`) |
| [predateur-titre.js](js/boss/predateur-titre.js) | Les deux cartes de titre : les noms de Ronce et Cendre, en ronces et en braises sur fond noir, puis la griffe qui déchire leur carte |
| [predateur-cinematique.js](js/boss/predateur-cinematique.js) | Film d’entrée peint par le jeu, puis lecture des vidéos `predateur-….mp4` : la dévoration de Ronce ou de Cendre, et la mort. `DEVORATION` et `AGONIE` suivent la durée des vidéos |
| [predateur-couple.js](js/boss/predateur-couple.js) | Phase 1 |
| [predateur-chasse.js](js/boss/predateur-chasse.js) | Rage, phase 2 et dernier assaut |
| [predateur-colosse.js](js/boss/predateur-colosse.js) | Réglages de la phase 3, blessures, chutes de pierres et zones dessinées au sol |
| [predateur-gestes.js](js/boss/predateur-gestes.js) | Dessins et durées de chaque geste des raptors et du Prédateur. Ce fichier est écrit par un outil : ne le modifie pas à la main |
| [predateur-mort.js](js/boss/predateur-mort.js) | Portail et fin |
| [predateur-bete.js](js/boss/predateur-bete.js) | Gestes de la phase 3. Avant la moitié de sa vie, il chasse sans crier : il repart dans la forêt et revient d’un autre côté (`traquer`), feinte (`feinter`) et mord là où le joueur va (`devance`). À mi-vie, il coupe son attaque, devient intouchable et hurle (`couperAttaque`). Ensuite, il bondit (`bondir`), ouvre le nid en biais avec sa mâchoire (`eventrer`), et envoie des troncs dans le vent (`bourrasque`). `BETE_CYCLES` donne l’ordre des suites, `preparerSuiteBete` leur contenu. Les dégâts restent ceux de `PREDATEUR_DEGATS` |
| [predateur-corps.js](js/boss/predateur-corps.js) | Les attaques de la phase 3 où il se sert de tout son corps. `happer` : il attrape le joueur, le secoue et le jette en l’air. Le joueur dirige sa chute avec ses touches de marche pour ne pas retomber dans la gueule ouverte. En coop, il mord sans emporter, pour que l’autre joueur continue à se battre. `aspirer` : il aspire le joueur et les rochers vers ses crocs, puis recrache des pierres. `epier` : la lumière s’éteint, des buissons bougent, puis il charge depuis le dernier qui a bougé. Rien n’est dessiné au sol (`NOIR`). `abattre` : il se dresse et s’abat de tout son long, puis une onde part de son corps, seulement si le dash est prêt. `devorer` : il traverse le nid en mordant le sol, et chaque empreinte a la taille de sa mâchoire (`DEVORE`). `poursuivre` : à 20 % de sa vie, une seule fois, il court après le joueur et mord neuf fois sans aucune marque au sol. Il faut tourner dès qu’il ouvre la gueule (`POURSUITE`) |
| [predateur-orage.js](js/boss/predateur-orage.js) | Orage de la phase 3 : éclairs lointains et foudre annoncée au sol. `forceOrage` le fait monter avec la vie perdue |
| [predateur-vent.js](js/boss/predateur-vent.js) | Vent de l’orage : rafales, plantes et palmiers courbés, feuilles arrachées. `VENT` règle la durée et la fréquence des rafales. Il ne pousse pas le joueur |

Les [tests du Prédateur](tests/predateur.test.js) vérifient que chaque attaque du Prédateur peut être évitée en marchant, sans dash, et que chaque suite laisse une ouverture. Ses images sont les planches `raptor-….png`, `bete-….png`, `blessee-….png`, `predateur-….png`, `nid-….png` et les plans `cine-….png`. Les images y sont serrées sans leur vide, et `poserImage` les remet à leur place. Chaque raptor est dessiné dans cinq directions, comme le joueur : `RAPTOR_DESSINS` donne les images de chaque geste et `RAPTOR_GESTES` leur durée. `RAPTOR_LIAISONS` glisse un geste entre deux autres, par exemple un freinage entre la course et la garde. `chaufferPlanches` prépare les grandes images pendant les scènes sans contrôle, pour éviter un à-coup en plein combat, puis `rendrePlanches` libère leur mémoire. Le Prédateur est un seul grand dessin de profil : `BETE_GESTES` donne les images et la durée de chaque geste, et `montrerBete` choisit laquelle afficher. Les 30 sons `predateur-….wav` ont été calculés pour le jeu, sans enregistrement extérieur. Les cris viennent d’une gorge simulée : de l’air, deux cordes vocales et une gueule qui s’ouvre. En coop, les films ne s’affichent que chez l’hôte.

#### La Foreuse titan

[foreuse.js](js/boss/foreuse.js) utilise les mêmes états que le Colosse. Pour la rencontrer, cliquez sur **Foreuse (démo)**. Elle a alors 1 200 PV. En mode Normal, elle a une chance sur deux d’arriver à la place du Colosse de cuivre en Révolution industrielle. Pour lancer une vague de cette époque, ouvrez la console avec **C**, entrez **5** ou **15** dans **Vague**, puis cliquez sur **Aller à la vague**.

**Entrée** — Une traînée de terre tourne autour du joueur pendant que le grondement monte. Tout se tait, des fissures s’ouvrent, puis la machine jaillit à la verticale, fait sonner sa corne et retombe sur ses chenilles. `FOREUSE_ENTREE` règle la durée de chaque moment.

| Attaque | Signal | Danger à la vague 5, avant le bonus de 20 % |
| --- | --- | --- |
| Ruée | Couloir de 140 pixels de large pendant 900 ms | 26 dégâts sur 760 pixels. Écartez-vous sur le côté. |
| Plongée | Mottes qui suivent le joueur, puis cercle de 120 pixels de rayon pendant 760 ms | 28 dégâts à la sortie. Sous terre, la machine est intouchable. |
| Mèches | Lignes de tir pendant 850 ms | 14 dégâts par mèche, jusqu’à 1 000 pixels. L’épée peut les arrêter. |
| Éboulement | Cercles de 76 pixels de rayon pendant 900 ms chacun | 18 dégâts. Un rocher sur deux vise le joueur, les autres tombent autour de lui. |

À la vague 15, ces dégâts deviennent 31, 34, 17 et 22.

**Hasard** — `choisirAttaqueForeuse` tire chaque attaque au sort. Chaque attaque a un **poids** : plus il est grand, plus elle a de chances de sortir. La dernière attaque a un poids nul, donc elle ne sort jamais deux fois de suite. De loin, les mèches deviennent plus probables. De près, c’est la plongée. Le hasard décide aussi :

- du nombre de répétitions : une ruée ou une plongée peut recommencer en visant la nouvelle position du joueur ;
- de la forme du tir : un éventail, une couronne tout autour ou une rafale de mèches une par une ;
- de la durée de la poursuite sous terre et du repos ;
- du chemin suivi pendant le repos : tout droit ou en contournant le joueur.

À la moitié de sa vie, la mèche chauffe à blanc. Les répétitions, les mèches et les rochers sont alors plus nombreux, et les annonces raccourcissent d’un quart, sauf celle des rochers. À sa mort, la carrosserie tourne sur elle-même, explose, et la mèche retombe se planter dans le sol.

La [planche de la machine](assets/images/foreuse.png) contient des poses de 176 × 176 pixels, huit par ligne. La machine est dessinée de profil avec les couleurs du Colosse. Les neuf premières lignes inclinent sa mèche du haut vers le bas, tournée vers la droite. Le jeu retourne l’image pour la gauche. Viennent ensuite la pose dressée de face, la bascule et la plongée. Par exemple, un cap de 0 donne la ligne 4, donc les images 32 à 39. [foreuse-surchauffe.png](assets/images/foreuse-surchauffe.png) suit le même découpage pour la seconde phase. Les dix bruitages `foreuse-*.wav` ont été synthétisés pour le jeu.

Les [tests de la Foreuse](tests/foreuse.test.js) vérifient les zones de danger, l’invulnérabilité sous terre, le temps laissé pour esquiver et le tirage au sort des attaques.

### Armes et récompenses spéciales

Après la chute d’arrivée, un coffre propose deux des trois armes de base : épée, batte et pistolet. Le jeu en retire une au hasard (`offrirArmeDepart` dans [progression.js](js/armes/progression.js)). La vague attend le choix. L’épée et la batte sont deux armes de corps à corps : le joueur en tient une seule à la fois, avec ou sans le pistolet. En duo, l’hôte choisit pour les deux joueurs. Les démos de boss sautent le coffre et tirent l’épée ou la batte avec une chance sur deux (`tirerArmeDepart` dans [projectile.js](js/armes/projectile.js)).

Avec le pistolet pour seule arme, le joueur garde les bras libres et ne frappe pas. Le pistolet apparaît à côté de lui à chaque tir, comme quand il complète une lame. L’épée et la batte restent proposées dans chaque tirage tant qu’il n’en a aucune. En Normal, un mini-boss et un boss de fin de monde alternent toutes les cinq vagues, et un boss majeur prend leur place toutes les 25 vagues. Les démos proposent aussi un tirage après la victoire. En Enfer, la horde reste sans boss et seule l’arme de départ est disponible pour le moment. Les niveaux donnent uniquement des compétences.

Une victoire donne un tirage spécial. Chaque tirage propose deux choix (ou un seul s’il ne reste qu’une option) parmi les améliorations des armes équipées et les armes compatibles qui manquent encore : le pistolet pour un joueur qui tient l’épée ou la batte, l’épée et la batte pour un joueur qui n’a que le pistolet. La première carte est toujours une amélioration s’il en existe une. La seconde est une autre amélioration dans 65 % des cas, une nouvelle arme dans 25 % et une arme de remplacement dans 10 % (réglages en haut de [progression.js](js/armes/progression.js)). Une arme de remplacement est l’autre arme de corps à corps : la prendre fait perdre la branche en cours, elle n’est donc jamais la seule proposition. Si une catégorie est vide, une autre prend sa place. Entre deux armes équipées, chacune a la même chance de proposer sa suite, quel que soit son nombre de branches. Un coffre tombe, tremble et change de couleur jusqu’à la rareté de la meilleure arme, puis s’ouvre ([coffre.js](js/armes/coffre.js)). Chaque carte montre seulement le nom de l’arme et son dessin devant un décor animé qui lui est propre ([tableaux.js](js/armes/tableaux.js)). La couleur et le nombre de losanges donnent la rareté. La forme du cadre et l’emblème donnent la famille : pointe et lames croisées pour l’épée, créneaux et marteau pour la batte, arrondi et viseur pour le pistolet. Une amélioration rappelle en petit l’arme remplacée. Quand les deux armes ont atteint leur forme finale, les tirages d’armes s’arrêtent. Attendez que le coffre s’ouvre, puis cliquez sur une carte ou appuyez sur Entrée pour choisir une arme. Une récompense de boss doit obligatoirement être dépensée : Échap ne ferme pas la fenêtre tant que le choix n’est pas fait. Les flèches et Tab parcourent les commandes. Les arbres complets se consultent depuis **Arsenal** dans le menu principal.

Chaque flèche coûte une récompense d’amélioration. L’arme obtenue remplace la précédente jusqu’à la fin de la partie. Les attaques restent automatiques.

| Famille | Chemins possibles |
| --- | --- |
| Épée | Épée aiguisée → Katana → Katana double → Épée laser double · Lame élémentaire → Lame de givre ou Lame de feu · Épée longue → Claymore → Espadon colossal |
| Batte | Hache → Hache bipenne → Hache berserker · Marteau → Marteau de guerre → Masse sismique → Mjölnir · Tonfa → Matraque de combat → Poings divins |
| Pistolet | MP5 → Fusil d’assaut → Minigun · Magnum → Lance-grenades → RPG · Carabine → Fusil de précision → Fusil antimatériel |

Chaque évolution conserve les passifs de sa famille d’origine (épée, batte ou pistolet). Les deux extrémités d’une arme double partagent un numéro de coup pour éviter de frapper deux fois la même cible.

#### Comment fonctionne la batte

La batte et ses évolutions frappent en trois temps : l’arme part en arrière, balaie 180 degrés, puis retombe. Elle frappe moins souvent que l’épée (800 ms par coup au lieu de 500) mais plus fort (45 dégâts au lieu de 30). Le troisième coup se prépare plus longtemps, inflige 50 % de dégâts en plus et projette les ennemis ordinaires à 160 pixels environ. Ils emportent ceux qui se trouvent derrière eux. Les boss ne reculent pas.

Le joueur choisit sa cible pendant la préparation. Dès que le balayage commence, la direction ne change plus. Seul le balayage blesse.

[batte.js](js/armes/batte.js) contient le geste (`angleBatte`), la visée, l’onde de choc, la poussière et le bruit du troisième coup. Pour changer le rythme, modifie `gesteBatte`, `gesteFinalBatte` et `dureeFinaleBatte`. La force du recul se trouve dans `toucherEnnemis` ([epee.js](js/armes/epee.js)) et le ralentissement en l’air dans `deplacerEnnemis` ([combat.js](js/ennemis/combat.js)). Les planches [souffle-batte.png](assets/images/souffle-batte.png) et [souffle-batte-final.png](assets/images/souffle-batte-final.png) contiennent huit images par ligne ; la seconde ligne sert pendant la rage. Les haches gardent l’entaille blanche des lames. Les tests se trouvent dans [batte.test.js](tests/batte.test.js).

#### Repères d’équilibrage

Pour comparer les cadences, divisez les dégâts par le délai en secondes. Ces valeurs supposent qu’une cible reçoit chaque attaque une seule fois, sans compétence. Elles ne mesurent pas la durée réelle des combats.

| Famille | Dégâts théoriques par seconde, arrondis |
| --- | --- |
| Épée | 60 au départ, puis 86, 119, 144 et 194 sur le chemin du laser. La branche lourde atteint 100, 126 et 174. La lame élémentaire atteint 96, puis le givre 137 ou le feu 136 avec 36 dégâts supplémentaires par seconde de brûlure. |
| Batte | 61 au départ en comptant le troisième coup, plus fort et plus long. Les poings atteignent 178 sur un angle étroit, la hache berserker 136 sur 240 degrés et la masse sismique 112 sur tout le cercle. |
| Pistolet | 80 au départ, puis 140 pour le Minigun, 131 par cible pour le RPG ou 190 pour le fusil antimatériel. |

Puissance augmente les dégâts de base des armes. Agilité augmente leur cadence de 15 % par niveau, jusqu’à 60 %. Traque accélère les projectiles de 25 %, 50 % ou 75 % sans modifier la cadence.

#### Tester une récompense

En Normal ou en démo, ouvrez la console avec **C**. Entrez une commande puis fermez avec Échap.

| Commande | Effet |
| --- | --- |
| `/roll` | Simule le tirage spécial d’un boss |
| `/nouvelle` ou `/evolution` | Force la catégorie si elle reste possible |
| `/arme epee`, `/arme batte` ou `/arme pistolet` | Équipe la racine indiquée. L’épée et la batte se remplacent |
| `/arme laser` ou `/give katana` | Force une évolution, même sur une branche abandonnée |
| `/resetarmes` | Revient à l’arme choisie dans le coffre de départ et vide les récompenses, en conservant les compétences |
| `/help` | Affiche les identifiants et les commandes |

Pour tester le chemin principal, entrez successivement `/arme aiguisee`, `/arme katana`, `/arme double` puis `/arme laser`, ou utilisez `/roll` en choisissant l’épée à chaque tirage. Pour tester une vraie victoire, rejoignez la vague 5 dans la console puis terminez-la.

#### Ajouter une branche

1. Dans [catalogue.js](js/armes/catalogue.js), copiez une définition proche et donnez-lui un `id` unique. Conservez sa `famille`. Réglez le nom, les dégâts, le délai en millisecondes, le rang visuel de 0 à 5 et la description `effet`. Indiquez `suites: []` pour une forme finale.
2. Ajoutez cet identifiant dans les `suites` d’un seul parent. Par défaut, la famille indique les compétences compatibles. Pour inclure une seconde série de cartes, suivez l’exemple du Minigun.
3. Ajoutez le PNG correspondant dans `assets/images`. Chaque arme simple utilise son propre PNG nommé selon son identifiant. Pour une lame double, indiquez `double: true` et le `modele` d’une lame simple. [animations.js](js/armes/animations.js) assemble les deux extrémités sur une seule image. Les effets existants incluent `givre` en millisecondes et `onde` en pixels. Pour la famille de la batte, `recul` règle la distance du troisième coup et `arc` la moitié du balayage en radians. Les couleurs des impacts se règlent dans `couleursCoups`.
4. Décrivez son décor de récompense dans `tableauxArmes`, dans [tableaux.js](js/armes/tableaux.js) : trois couleurs de ciel et une liste de couches.
5. Lancez `node --test tests/progression-armes.test.js`, puis ouvrez `index.html` et testez avec `/arme`. Au démarrage, le catalogue refuse les doublons, les liens cassés, les cycles et les définitions inaccessibles.

Pour offrir un tirage lors d’un futur événement, appelez `offrirArme(scene)` une fois. [progression.js](js/armes/progression.js) détermine les options proposées. La fonction `creerVague` de [vagues.js](js/ennemis/vagues.js) fixe les vagues de boss. La scène ouvre le tirage au prochain moment disponible.

### Ramasser de l’expérience et monter de niveau

L’épée inflige 30 points de dégâts, la batte 45. En Normal, un ennemi rapporte son coût en points de danger. Une élite ajoute 5 XP. Après la vague 25, la part liée au danger diminue de 2 points de pourcentage par vague jusqu’à 50 %, avec un minimum de 1 XP après arrondi. Les ennemis lourds laissent un cristal jaune. En Enfer, les cristaux bleus et jaunes valent respectivement 10 et 20 XP. Les cristaux flottent de haut en bas jusqu’à leur ramassage. Ils ne disparaissent jamais, mais seuls ceux qui sont proches de l’écran ont un dessin. Approchez-vous à 100 pixels ou moins pour les attirer. [js/competences/experience.js](js/competences/experience.js) ajoute les points quand le cristal atteint le joueur. La barre en haut à droite, à côté de l’ultime, se remplit jusqu’au prochain niveau. L’inventaire indique le niveau atteint.

Le jeu retire immédiatement les ennemis éliminés de `scene.ennemis`. Dans `blesserDansRayon`, la boucle commence donc à la fin de la liste. Avec trois ennemis A, B et C, retirer C laisse A et B à leurs places. On peut examiner B puis A sans en oublier. Le test [image.test.js](tests/image.test.js) vérifie ce cas ainsi que l’ordre des opérations en fin d’image.

Le premier palier coûte 30 XP, le suivant 50, puis 70, et ainsi de suite. Ramasser 90 XP d’un coup fait passer du niveau 1 au niveau 3. Il reste alors 10 XP sur les 70 nécessaires pour atteindre le niveau 4. Chaque niveau rend aussi 20 % de la vie maximale (`soignerNiveau`). [niveau.js](js/competences/niveau.js) dessine l’annonce : les cristaux rejoignent le joueur, le chiffre claque à l’écran, puis un cœur vient le soigner. Les PV de Secouriste s’ajoutent. En duo, un joueur à terre ne reçoit rien.

### Comment sont proposées les compétences

Dans [competences.js](js/competences/competences.js), `definirCartes` donne à chaque famille une catégorie et un nombre maximal de prises. La valeur `null` signifie « sans limite ». Une carte peut préciser une autre limite, comme les trois prises de Dash prolongé.

À chaque niveau, choisissez une carte parmi trois différentes. Le tirage préfère les cartes absentes de l’offre précédente. Il peut échanger une commune et une peu commune si tout le rang vient de sortir. Après trois bonus de statistiques, la prochaine offre réserve une place à une capacité si une carte rare de ce type est disponible. La touche I permet de consulter son inventaire et de revenir aux mêmes choix. Gagner plusieurs niveaux donne autant de tirages successifs. Une nouvelle partie remet l’inventaire à zéro.

#### Boosts de stats

#### Guide des compétences

Depuis le menu principal, ouvrez **Compétences**. Les flèches gauche et droite changent de catégorie, haut et bas font défiler les fiches et Échap revient à l’accueil. Les effets affichés reprennent les valeurs de l’inventaire à chaque niveau.

- **Passifs** — 12 généraux et 6 par famille d’armes. Chacun possède trois niveaux. Magnétisme est un passif légendaire indépendant d’Aimant. Il attire tous les cristaux au sol, même hors écran, toutes les 50, 40 ou 30 secondes selon son niveau. Tir lointain et À bout portant sont incompatibles.
- **Actives** — 13 compétences à trois niveaux avec leur recharge de base.
- **Statistiques** — 15 améliorations cumulables avec des plafonds propres à chacune. Sprint devient plus rare à chaque prise jusqu’au niveau 4.

Le cadre et le décor de chaque carte prennent la couleur de sa rareté, et ses gemmes en donnent le rang. Une phrase courte (`court` dans [competences.js](js/competences/competences.js)) résume l’effet au niveau proposé. L’effet complet se lit dans l’inventaire. Les quatre flèches permettent de parcourir les trois cartes. Les commandes deviennent disponibles quand les trois rouleaux sont arrêtés. Entrée valide la carte sélectionnée. L’inventaire conserve cette sélection.


En Normal et dans les démos, **C** ouvre la console de test et suspend la partie. Tapez `/help` pour voir les commandes. Saisissez `/give mammouths`, `/give tranchant` ou `/give katana`, puis validez avec Entrée. Un fragment de nom suffit s’il est unique. Pour tester l’inventaire complet, tapez `/give all`. La commande ouvre les familles manquantes et ajoute les compétences sans augmenter les niveaux déjà acquis. Tapez `/invincible` pour ignorer les dégâts et répétez la commande pour désactiver la protection. La commande `/deny` retire les compétences et rééquipe uniquement l’épée de départ sans changer la vague ni le niveau. Échap reprend la partie. Les ajouts restent dans la partie en cours. Hors combat de boss, entrez un numéro de 1 à 999 dans **Vague** puis cliquez sur **Aller à la vague**. Ce raccourci de test conserve le personnage et ses améliorations. La progression naturelle reste illimitée.

Appuyez sur **I** pour mettre la partie en pause et voir le personnage en plein écran avec son inventaire. **Armes** regroupe les armes possédées. **Passifs** rassemble les bonus et les effets automatiques, y compris les améliorations d’armes comme Tranchant. **Capacités** contient les sorts actifs. En jeu, les trois sorts équipés et le dash forment une croix de losanges en bas à droite : A à gauche, E en haut, R à droite et Maj en bas. Un losange s’assombrit pendant la recharge, se vide de son ombre petit à petit, puis brille quand il est prêt. Un losange sans sort reste vide. Utilisez les flèches ou cliquez sur une case pour lire sa fiche et voir l’arme concernée.

Le panneau du personnage affiche le niveau et la vie. Chaque arme indique ses propres dégâts. Les valeurs tiennent compte des bonus du joueur à l’ouverture, avant les effets qui dépendent de la cible ou d’un coup particulier. Pour Boule de feu, la case additionne l’impact et les six brûlures sur une seule cible.

Les 13 compétences actives ont trois niveaux. Leur carte a un cadre en pointe et montre la touche qui lancera le sort. Choisir à nouveau une compétence améliore sa puissance en conservant sa rareté, sa touche et sa recharge en cours. Les sorts déjà lancés gardent leur puissance initiale. Au niveau 3, la carte disparaît des tirages. Par exemple, l’Éclair en chaîne inflige 60, 80 puis 100 dégâts au premier impact et touche jusqu’à 4, 5 puis 6 ennemis selon son niveau.

Les trois premières capacités actives occupent **A, E et R**. Les suivantes restent en réserve. Pour modifier une attribution, sélectionnez une capacité dans l’inventaire puis appuyez sur la lettre voulue ou cliquez dessus. Les échanges conservent le temps de recharge, même en réserve.

Chaque ombre utilise la dernière arme obtenue à 20, 30 ou 40 % de ses dégâts avant Amplification. La Boule de feu, la Tornade et la Vague de mammouths partent dans la direction du déplacement ou, à l’arrêt, du regard. L’Éclair en chaîne, le Trou noir et la Pluie de météorites privilégient les ennemis devant vous. Si tous sont derrière, ils commencent par le plus proche. Les rebonds de l’éclair restent libres. Sans ennemi, ces six sorts restent disponibles.

**Arrêt du temps** fige les ennemis et leurs tirs pendant 3, 4 ou 5 s. Vous pouvez les traverser en marchant ou en utilisant le dash. Les attaques automatiques continuent. Le décompte indique le temps restant avant la reprise.

**Time Travel** remonte jusqu’à quatre secondes de déplacements en 1,5 s et restaure le meilleur total de PV observé. Les ennemis éliminés restent morts. Six doubles rejouent le trajet en tirant sur les ennemis puis se rejoignent pour infliger 1 800, 2 400 ou 3 000 dégâts aux ennemis à l’écran. Le joueur reste invincible pendant les 7,7 s de la séquence. La recharge de base dure 45 s.

Dans [actives.js](js/competences/actives.js), `memoriser` enregistre au maximum 81 instantanés sur quatre secondes. Chaque ennemi et chaque projectile possède un numéro pour retrouver ses coordonnées. Si la date recherchée tombe entre deux instantanés, `trajetPasse` calcule une position intermédiaire. Par exemple, à mi-chemin entre x = 40 et x = 60, il choisit x = 50. Ce calcul s’appelle une interpolation.

Les effets se combinent. Avec Onde de choc et Tempête, chaque troisième coup envoie huit vagues autour du joueur et une neuvième vers la cible. Au pistolet, Singularité attire les voisins du premier ennemi touché par la balle principale, puis Ricochet cherche une deuxième cible. Avec Guidage et Infinité, une balle qui traverse un ennemi cherche une cible qu’elle n’a pas déjà touchée.


#### Chances par carte

[Le tirage](js/competences/competences.js) choisit d’abord une rareté, puis une carte au hasard parmi les cartes disponibles de cette rareté. Si le groupe est vide, le jeu cherche un rang inférieur disponible, puis supérieur si nécessaire. Les probabilités ci-dessous précèdent les ajustements de diversité et de rareté.

| Tirage | Commune | Peu commune | Rare | Épique | Légendaire | Mythique |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | 36 % | 33 % | 22 % | 7,5 % | 1,3 % | 0,2 % |
| Avec Bénédiction niv. 3 | 35,67 % | 33 % | 22 % | 7,5 % | 1,6 % | 0,23 % |

Le jeu suit un compteur de rareté dans [gacha.js](js/competences/gacha.js).

- **Offres sans épique ou mieux.** Après cinq offres, le poids des trois rangs supérieurs est multiplié par 1,5. Il atteint ×3 après huit offres. Après douze, `tirerRang` ne tire plus que ces trois rangs pour les compétences. Si les cartes du rang sont épuisées, la recherche descend toujours vers un rang disponible. Une carte épique ou meilleure affichée suffit à remettre ce compteur à zéro.

À rareté égale, chaque carte reçoit un **poids**, c’est-à-dire une part du tirage. Avec des poids de 2 et 3, la première carte occupe deux chances sur cinq et la seconde trois. La carte retenue est retirée de la liste de ce tirage pour éviter un doublon. Les rouleaux révèlent des résultats déjà calculés.

Avec trois compétences, les chances normales et les deux derniers rangs disponibles, la chance de voir au moins une légendaire ou mythique est de 1 − (1 − 0,015)³, soit environ 4,43 % par montée de niveau sans Bénédiction.

## Mesurer les grandes vagues

Les collisions utilisent une grille de cases de 40 pixels dès 48 ennemis. Les déplacements actualisent uniquement les cases traversées. Le jeu continue de simuler chaque ennemi à chaque image sous le seuil de 2 000, sauf pour les survivants légers des très grandes vagues.

Trois règles évitent que le jeu ralentisse au fil d’une longue partie.

- **Un seul objet Phaser par ennemi.** Sa position, sa taille et ses points de vie sont dans un objet JavaScript simple créé par `creerEnnemiLeger`, dans [opti.js](js/ennemis/opti.js). Phaser ne gère que le dessin, masqué quand il sort de l’écran.
- **Des cristaux sans dessin hors champ.** `dessinerCristal`, dans [experience.js](js/competences/experience.js), crée l’image à l’approche de la caméra et la supprime quand elle s’éloigne. La position et les points restent. À partir de 80 cristaux, un nouveau dépôt rejoint un cristal de même couleur situé à 24 pixels ou moins.
- **Un comptage par cases pour les météorites.** Avant chaque impact, `compterVoisins`, dans [actives.js](js/competences/actives.js), regarde neuf cases de 120 pixels au lieu de comparer chaque ennemi à tous les autres.

Tous les scripts partagent leurs noms de fonctions. Si deux fichiers déclarent le même nom, le dernier chargé remplace l’autre sans message d’erreur. [noms.test.js](tests/noms.test.js) refuse ces doublons et vérifie que la page charge chaque script une fois, avec `jeu.js` en dernier.

Avec le même navigateur et les autres applications au repos, comparez deux versions en lançant les commandes séparément depuis le dépôt.

- `node tests/parcours.js --mesure` mesure les déplacements, les animations et 32 trajets de tir par image, sans rendu, pour 180, 800, 1 600 et 3 200 ennemis.
- `node tests/parcours.js --mesure-rendu` mesure les images par seconde et le temps de calcul de Phaser avec le rendu pour 1 600 rats. Le test ignore les 30 premières images et mesure les 170 suivantes.
- `node tests/parcours.js --mesure-longue` joue quatre minutes à partir de la vague 61, avec le pistolet puis avec tout l’inventaire. Comptez une dizaine de minutes. Toutes les 30 secondes de jeu, il affiche le temps de calcul, le nombre d’objets Phaser et la mémoire utilisée. À nombre d’ennemis égal, ces valeurs doivent rester stables du début à la fin.

Les durées sont en millisecondes. La médiane représente le temps d’une image typique. Le seuil p95 indique la durée que seules les 5 % d’images les plus lentes dépassent. Chrome fonctionne ici sans interface graphique, avec les options du parcours automatisé. Les résultats varient selon la machine et ne garantissent pas la même cadence en partie.

## Vérifier une modification

### À la main

- **Arrivée.** Lancez Infini → Normal en maintenant D. Le personnage doit tomber dans un rayon sur un cadran doré, atterrir un genou à terre et se relever, sans bouger ni attaquer avant, puis partir vers la droite.
- **Déplacement.** Lancez Infini → Normal. Essayez D, puis D et → ensemble. La vitesse doit rester identique. Faites un dash et relâchez la direction. Le personnage doit terminer son trajet, laisser des silhouettes qui s’effacent et jouer un seul bruitage.
- **Dégâts.** Frappez plusieurs ennemis en même temps. Un seul nombre rouge doit apparaître près d’eux, avec la somme, puis s’effacer. Mettez en pause, ouvrez Paramètres, désactivez « Afficher les dégâts » et reprenez. Les nombres ne doivent plus apparaître.
- **Compétences.** Appuyez sur C, entrez `/give sprint` deux fois puis fermez avec Échap. Les deux bonus de 15 % déclenchent la course. Ouvrez I pour vérifier le cumul. Revenez au menu et relancez une partie pour vérifier la remise à zéro.
- **Boss.** Lancez Foreuse (démo). Attendez la fin de l’arrivée, sortez du couloir de la ruée et vérifiez que la Foreuse vous épargne. Vérifiez qu’elle ne perd aucun point de vie sous terre. Restez à portée pour voir la barre du boss diminuer. À mi-vie, vérifiez que sa mèche chauffe à blanc puis qu’elle attaque plus vite. Après sa défaite, les ennemis ordinaires reviennent.
- **Chevalier écarlate.** Lancez Chevalier (démo). Sortez d’une bande rouge et vérifiez que l’estocade vous épargne. À mi-vie, il crie, son armure rougit et la lame géante tourne. Au cinquième de sa vie, l’écran s’assombrit. Attendez l’explosion dans le cercle clair et vérifiez que vous ne perdez pas de vie.
- **Colonnel Stanley.** Lancez Stanley (démo). Après le V, marchez sans vous arrêter pour éviter les balles. Quand le marqueur clignote, dashez et vérifiez que la roquette explose derrière vous. À mi-vie, vérifiez que vous pouvez encore bouger pendant l’arrivée de l’armure. Tirez ensuite sur la carapace : sa vie ne baisse pas. Frappez-la à l’épée. À sa mort, tous les soldats disparaissent.
- **Serkhât.** Lancez Serkhât (démo). Suivez les éboulis pendant l’arrivée. Frappez son corps : la vie baisse à peine et un éclat froid apparaît. Frappez la queue quand elle sort : les dégâts sont bien plus élevés. Passez dans son dos et restez-y : il plonge et ressort face à vous. Restez dans une zone rouge : vous êtes touché. Sortez-en : la queue vous épargne. Après un coup de queue, les pinces enchaînent sans attendre. Restez collé à lui : il se cabre et s’écrase. Pendant la traversée, touchez la queue : elle blesse, mais un dash passe par-dessus. À mi-vie, sa queue sort en entier et s’enroule en trois tours autour de vous : quittez le centre, revenez-y quand les anneaux rougissent, puis repartez. Il attrape ensuite sa queue pour la lâcher sur vous, puis vous tourne le dos. Achevez-le : sa queue s’arrache du sable sur toute sa longueur, se tord et retombe en morceaux, puis il s’écroule, se change en grès et part au vent.
- **Le Pilon.** Lancez Le Pilon (démo). Regardez les piliers tomber en chaîne, puis longez les piliers : vous ne perdez rien. Forcez contre la clôture : elle vous repousse avec une petite décharge. Laissez la presse vous tomber dessus près d’un pilier : elle vous pousse hors de son corps sans vous coincer. Frappez la presse pendant ses attaques : sa vie ne baisse pas. Attendez que ses yeux soient tous allumés, puis frappez le cœur dans sa poitrine : elle perd un tiers de sa barre. Au troisième coup, elle s’écroule et les piliers rentrent dans le sol.
- **La Fonderie.** Lancez La Fonderie (démo) et passez le film avec Entrée. Frappez un baril vers le générateur allumé : au deuxième baril, il explose. Dans l’Ouvrier de Fer, donnez des coups de poing sans arrêt : la jauge se remplit et la machine s’arrête, puis repart. Attrapez une caisse et lancez-la sur un vérin. Devant une vanne, arrêtez-vous : la roue tourne et les crans s’allument. Partez avant la fin puis revenez : elle reprend où elle en était. Dans la course, attendez zéro : vous perdez un tiers de votre vie et repartez du début.

### Avec les outils déjà disponibles

Depuis la racine du projet, les commandes suivantes reprennent les contrôles de [GitHub Actions](.github/workflows/ci.yml). Elles utilisent Node.js 24, Python 3 et un navigateur compatible Chrome. Ces outils servent uniquement aux tests.

```sh
node --test tests/*.test.js
python3 tests/test_jeu.py -v
node tests/parcours.js
node tests/parcours.js --complet
```

La première commande teste les règles du jeu. La deuxième vérifie les chemins, les ressources et la création de la surface de dessin. Les deux dernières ouvrent directement la page dans un profil temporaire. Le parcours courant utilise 1200 × 720 et teste aussi les démos des boss. Pendant ces combats, `accelerer` calcule jusqu’à trois images de jeu par image affichée, sans changer la durée de chacune. Après les attaques, le test inflige à chaque boss les dégâts nécessaires à sa défaite pour vérifier le retour des ennemis. Le parcours complet teste 360 × 640, 844 × 390 et 1920 × 1080 avec relance de partie.

Les tests facultatifs suivants ouvrent deux fenêtres locales et contactent le relais en ligne. Ils vérifient la connexion par code, les caméras séparées, le flash d’impact, les votes, la réanimation, la pause et le bilan commun.

- `node tests/parcours.js --coop` vérifie le trafic WebRTC dans les deux sens, puis coupe la liaison directe pour tester la reprise par le relais.
- `node tests/parcours.js --coop --relais` désactive WebRTC dans les deux fenêtres dès le départ.

Pour tester deux réseaux différents, rejouez le parcours sur deux ordinateurs.

Le Worker, le petit programme hébergé par Cloudflare, exécute [cloudflare/salon.mjs](cloudflare/salon.mjs). Pour le maintenir, le service `survecrasement-coop` utilise une instance de la classe `Salon` par code (Durable Object SQLite, liaison `SALONS`, migration initiale `v1`). La limite `ENTREES` autorise 30 tentatives de connexion par minute et par adresse IP dans chaque centre de données. Le [quota gratuit de Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/) est partagé dans le compte. Son épuisement peut rendre la coop indisponible. Le mode solo ne contacte pas ce service.

Si le navigateur ne s’appelle pas `google-chrome`, définissez la variable `CHROME` avec le chemin de son exécutable dans le terminal de test. Par exemple, sous macOS avec Brave déjà présent, utilisez `export CHROME="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"`.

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

## Musiques en partie

[musiques.js](js/musiques.js) choisit la musique à chaque image. Les autres époques restent sans musique.

| Moment | Fichier |
| --- | --- |
| Antiquité, hors combats d’Anubis, de Stanley et du Chevalier | `musique-desert.m4a` |
| Anubis, de la carte de titre à sa fausse mort | `musique-anubis-1.m4a` |
| Anubis, du titre fendu en deux à son exécution | `musique-anubis-2.m4a` |
| Ronce et Cendre, de leur carte de titre à la mort du premier raptor : « La meute » | `musique-predateur-1.m4a` |
| Le Prédateur, de sa carte de titre à la moitié de sa vie : le même thème, plus rapide et plus lourd | `musique-predateur-2.m4a` |
| Le Prédateur, de son cri de mi-vie à sa chute : la tempête. Elle accélère avec sa colère | `musique-predateur-3.m4a` |
| Stanley, de son arrivée à la moitié de sa vie | `musique-stanley-1.m4a` |
| Stanley, de la fermeture de son armure à sa défaite | `musique-stanley-2.m4a` |
| Le Pilon, de sa chute au sol au troisième coup sur son cœur | `musique-pilon.m4a` |
| Serkhât, phase 1 puis phase 2 | `musique-scorpion-1.m4a`, `musique-scorpion-2.m4a` |
| La Fonderie, de l’éveil de l’usine à la chute du broyeur | `musique-fonderie-1.m4a` |
| La Fonderie, aux commandes de l’Ouvrier de Fer | `musique-fonderie-2.m4a` |
| La Fonderie, dans le puits du Cœur | `musique-fonderie-3.m4a` |
| La Fonderie, pendant la course | `musique-fonderie-4.m4a` |
| Chevalier écarlate, de son arrivée à la moitié de sa vie | `musique-chevalier-1.m4a` |
| Chevalier écarlate, de son cri de mi-vie à sa défaite | `musique-chevalier-2.m4a` |

La fausse mort et l’exécution d’Anubis se jouent sans musique, comme l’arrivée des plaques de Stanley, le repli du Chevalier avant son cri et la défaite de ces trois boss. La chasse dans les feuilles et la mort du Prédateur sont aussi sans musique : le joueur doit écouter. Le curseur **Musique** des paramètres règle aussi ces morceaux. Ils ont été composés et calculés pour le jeu, sans enregistrement extérieur, et leur longueur tombe juste pour tourner en boucle.

## Droits et crédits

© 2026 Les auteurs de Time Travel. [Tous droits réservés](LICENSE) sur le code et les créations originales du projet.

Les éléments de tiers conservent leurs propres conditions.

| Élément | Licence ou conditions |
| --- | --- |
| [Phaser 4.3.0](https://phaser.io/) | [MIT](https://github.com/phaserjs/phaser/blob/v4.3.0/LICENSE.md) |
| Police Jersey 10 | [SIL Open Font License 1.1](assets/fonts/OFL.txt) |
| [Sardana de Kevin MacLeod](#musique-du-menu) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Gunshots de kurt](https://opengameart.org/content/gunshots), [T-Rex Calls de CaveboyTup](https://freesound.org/people/CaveboyTup/sounds/529462/) et [G12-47-Lions Roaring de craigsmith](https://freesound.org/people/craigsmith/sounds/437980/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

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

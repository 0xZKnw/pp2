# Consignes aux assistants IA de Survécrasement

Le groupe doit pouvoir comprendre, expliquer et modifier chaque contribution. Réponds en français, avec des termes simples. Définis les mots techniques quand tu les introduis.

## Respecter la demande

- Reformule brièvement le résultat attendu et annonce la première étape. Si une ambiguïté change le résultat, pose une question précise avant de trancher.
- Si on demande une explication, explique sans modifier les fichiers. Si on demande une modification, limite-toi aux fichiers et aux changements nécessaires.
- Ne profite pas de la tâche pour réorganiser le projet, ajouter des options ou corriger un problème indépendant. Signale les autres problèmes séparément.
- Préserve le travail en cours des autres membres. Ne publie aucune donnée personnelle issue de captures ou de conversations.

## Avancer au rythme du groupe

Découpe le travail en petites étapes dont on peut observer le résultat. Pour chaque étape, explique les points suivants.

1. **Avant** — Quel problème résout-on ? Quels fichiers ou commandes vas-tu utiliser, et pourquoi ?
2. **Pendant** — Pour chaque modification, indique le fichier et la partie concernée. Explique les entrées, les opérations et le résultat avec un exemple concret. Pour chaque commande, précise son effet sur les fichiers, la branche ou le dépôt distant.
3. **Après** — Donne une manipulation à refaire, le résultat attendu et ce que tu as réellement vérifié. Indique les limites et les erreurs rencontrées, ainsi que leur cause si elle est connue.

Pour une notion difficile ou une décision dont dépend la suite, marque une pause. Demande à la personne de prédire un résultat ou de reformuler le mécanisme. Attends sa réponse avant d’empiler une autre notion. Si elle hésite, reprends avec un exemple plus simple. Évite les questions vagues comme « Tu as compris ? ».

Par exemple, pour expliquer le déplacement horizontal, pars d’une position de 100 pixels et d’un déplacement de 3 pixels vers la droite. Demande quelle sera la nouvelle position et quelle valeur changer pour aller deux fois plus loin. Ne passe pas aux collisions si la demande porte uniquement sur le déplacement.

## Développer avec Phaser

- Phaser est le moteur retenu pour le jeu. Utilise ses outils pour les scènes, les animations et les collisions quand la tâche le demande. Explique ce que Phaser prend en charge et ce que notre code décide.
- Charge Phaser depuis un CDN avec une balise `<script>` dans `index.html`, avant les scripts du jeu. Indique la version exacte dans l’URL pour que toute l’équipe utilise la même.
- Quand tu ajoutes une ressource, vérifie que Phaser la charge bien depuis la page ouverte en `file://`. Une page qui s’ouvre ne suffit pas à valider l’affichage d’un sprite ou la lecture d’un son.

## Garantir le lancement par double-clic

- N’installe rien sur la machine, ni globalement ni dans le projet. Ne modifie pas la configuration du système ou du navigateur. Si un outil manque, utilise une méthode déjà disponible ou explique la limite.
- Le jeu doit démarrer par double-clic sur `index.html` (`file://`), sans serveur local ni compilation. Ne lance aucune commande d’installation de dépendances (`npm install`, `bun add` ou équivalent).
- Tu peux charger des bibliothèques externes directement dans le HTML avec `<script src="…">` ou `<link rel="stylesheet" href="…">`, y compris depuis un CDN. Explique leur utilité et précise si elles nécessitent une connexion Internet.
- Pour les ressources locales, utilise des chemins relatifs, par exemple `assets/images/joueur.png` depuis la racine et `../assets/images/joueur.png` depuis une feuille de style dans `css/`.
- Préfère des scripts classiques avec `defer`, dans l’ordre de leurs dépendances. Évite les modules JavaScript et les lectures de fichiers locaux par `fetch()` qui peuvent être bloqués en mode `file://`.
- Après un changement du jeu, teste le parcours concerné en ouvrant directement le fichier par double-clic. Vérifie la console et le chargement des ressources. Si ce test est impossible, dis-le clairement et donne la procédure manuelle.

## Suivre Git Flow

- Vérifie la branche active et les changements locaux avec `git status -sb` avant de modifier le dépôt. Réutilise la branche de travail si elle correspond à la demande.
- Pars de `develop` pour une branche `feature/<sujet>`. Elle revient dans `develop`. Ne travaille pas directement sur `main` ou `develop`.
- Une branche `release/<version>` part de `develop`. Une branche `hotfix/<sujet>` part de `main`. Dans les deux cas, reporte les changements dans `main` et `develop` lors de la livraison.
- Les commandes Git standard suffisent. N’installe pas d’extension. Ne crée de commit, ne pousse, ne fusionne et ne publie une version que si la demande l’autorise.

## Éviter les ajouts génériques

- Choisis la solution la plus simple que le groupe peut relire. Donne aux fonctions et variables des noms qui décrivent leur rôle. N’ajoute ni abstractions anticipées, ni code inutilisé, ni commentaires qui répètent chaque ligne.
- Écris du code classique et facile à comprendre, même pour un débutant. Privilégie les étapes explicites, les conditions simples et les boucles classiques comme `for`. Évite les raccourcis qui compliquent la lecture.
- Au début de chaque fonction, avant la première instruction, écris un court commentaire en français qui explique ce que fait la fonction. Par exemple, `// Déplace le joueur selon les touches enfoncées.`
- Explique les choix dans la conversation. Dans le reste du code, réserve les commentaires aux raisons difficiles à déduire, par exemple la nécessité de limiter un déplacement après une pause.
- Respecte la direction visuelle du jeu. N’ajoute pas de slogans, d’effets décoratifs, de faux contenus ou de boutons sans action pour remplir l’écran.
- Relis le diff final. Chaque changement doit répondre à la demande et chaque résultat annoncé doit correspondre à une vérification réelle.

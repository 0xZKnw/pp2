# Survécrasement

Projet universitaire n° 19 · Groupe V · Université de Montpellier

Survécrasement est un projet de jeu de survie en 2D inspiré de *Vampire Survivors*. L’objectif est de survivre le plus longtemps possible face à des vagues d’ennemis. Le jeu doit fonctionner directement dans un navigateur.

Nous avons choisi **[Phaser](https://phaser.io/)** comme moteur de jeu JavaScript pour gérer les scènes, les animations et les collisions. Le navigateur charge Phaser directement depuis un CDN via une balise `<script>` dans `index.html`. Une connexion Internet est nécessaire pour télécharger le moteur.

**État actuel** — Le prototype s’ouvre sur le menu de *Time Travel*. Cliquez sur un mode ou utilisez les flèches ↑ et ↓ puis Entrée. Échap revient au menu.

- **Histoire** affiche les cinq époques du voyage. Les niveaux ne sont pas encore jouables.
- **Infini** lance le prototype de déplacement. Utilisez les flèches ou ZQSD pour déplacer le carré blanc.

## Lancer le jeu

1. Sur GitHub, sélectionnez la branche `develop` pour récupérer le travail en cours.
2. Choisissez **Code → Download ZIP**, puis décompressez l’archive.
3. Double-cliquez sur `index.html` à la racine du dossier extrait.

Si vous avez déjà le projet sur votre ordinateur, seule la dernière étape est nécessaire. Gardez les dossiers à côté de `index.html` pour que le navigateur retrouve les fichiers. Le jeu se lance sans installation, sans compilation et sans serveur local.

## Où mettre les fichiers ?

| Chemin | Contenu |
| --- | --- |
| [index.html](index.html) | Page d’entrée du jeu |
| [js/](js/) | Logique du jeu et interactions |
| [css/](css/) | Feuilles de style |
| [html/](html/) | Pages HTML secondaires |
| [assets/images/](assets/images/) | Sprites, décors et illustrations |
| [assets/audio/](assets/audio/) | Musiques et bruitages |
| [assets/fonts/](assets/fonts/) | Polices locales |

Les fichiers `.gitkeep` permettent à Git de conserver les dossiers vides.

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

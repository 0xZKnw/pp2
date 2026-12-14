# Vérifier une modification avant de la fusionner

| Événement | Contrôles |
| --- | --- |
| Push sur `feature/*` | **CI rapide** vérifie la structure, la syntaxe, les tests JavaScript et les tests unitaires Python. |
| Demande de fusion vers `develop` ou push sur `develop` | **CI integration** reprend les contrôles rapides, vérifie les ressources et joue une partie dans Chrome en ouvrant directement le fichier HTML. |
| Demande de fusion vers `main` ou push sur `main` | **CI complete** reprend les contrôles précédents, simule 18 000 images avec 20 ennemis et teste les 15 améliorations puis une nouvelle partie sur trois tailles d’écran. |

Poussez votre branche de travail puis ouvrez une demande de fusion vers `develop`. Pour livrer, ouvrez une demande de fusion de `develop` vers `main`. Si GitHub signale que la branche est en retard, intégrez les derniers changements de la cible et attendez la nouvelle vérification. Corrigez les erreurs sur la branche source.

Les protections se règlent dans GitHub, dans **Settings → Branches**. Chaque branche protégée exige une demande de fusion à jour et le contrôle de sa destination fourni par GitHub Actions, y compris pour les administrateurs. Les noms des contrôles dans le fichier de workflow doivent rester identiques à ceux des protections.

Pour reproduire les contrôles avec les outils déjà disponibles, lancez depuis la racine du dépôt les commandes suivantes. Le parcours dans Chrome utilise un profil temporaire. Si Chrome ne se nomme pas `google-chrome`, indiquez le chemin de son exécutable dans la variable `CHROME`. Le jeu charge Phaser par Internet.

```sh
node --test tests/*.test.js
python3 tests/test_jeu.py -v
node tests/parcours.js
CIBLE=main node --test tests/*.test.js
node tests/parcours.js --complet
```

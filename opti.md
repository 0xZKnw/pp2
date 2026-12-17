# Coop en ligne · 17 décembre 2026

## Protocole

Référence `0516493` de `develop`, extraite avec `git archive`, puis modifications locales de `feature/coop-fluidite`. Essais successifs sur le même Mac Apple M5, 24 Go, Chrome for Testing 153.0.8010.12 sans fenêtre, Phaser 4.3.0 Canvas. Deux pages ouvertes depuis `file://` avec Playwright, mouvements réduits, J1 en 1152 × 720 et J2 en 960 × 600. Connexion par code, puis WebRTC connecté ou relais Cloudflare forcé en désactivant WebRTC dans les deux pages de test.

- Vider la vague, désactiver les apparitions suivantes et protéger J1. Pour la scène chargée, ajouter 40 rats immobiles à un million de PV. Pour i de 0 à 39, x = −320 + 90 × (i modulo 10), y = 185 ou 245 en alternant par groupes de dix, négatif pour les vingt derniers.
- Après 500 ms, faire alterner J2 entre droite et gauche huit fois au total. Maintenir chaque appui 400 ms et relâcher 180 ms. Relever à chaque événement `postupdate` de Phaser le temps, la position horizontale de J2 et le défilement horizontal de sa caméra.
- Mesurer la médiane des huit délais entre la commande clavier et le premier déplacement de J2 de plus de 0,1 px dans le sens demandé. Compter les changements de caméra de plus de 0,05 px entre 150 et 400 ms après chaque appui, soit deux secondes de marche régulière.
- Additionner les longueurs de `JSON.stringify` des messages `partie` reçus, divisées par 1000 et par la durée. Le débit en milliers de caractères par seconde approche les ko/s pour ce texte presque entièrement ASCII. Il exclut les en-têtes, la compression et les autres messages.

Une série par configuration. La mémoire libre initiale était de 57 %. Un processus système de traitement de médias occupait environ deux cœurs avant les essais. La charge en arrière-plan et le réseau peuvent varier. Les écarts inférieurs à une image sont peu concluants. Ces mesures portent sur la réponse visuelle locale. Le délai des collisions, le temps d’affichage physique et les conditions sur deux Mac ou sur eduroam restent à mesurer.

## Diagnostic sans ennemis

Phaser exécute environ 60 mises à jour par seconde chez J2, mais le jeu reçoit environ 20 états par seconde et attend chaque état pour déplacer le personnage. Hypothèse testée en affichant la marche immédiatement puis en corrigeant la position avec les données de J1.

| Liaison | Délai initial | Avec anticipation | Débit initial | Après |
| --- | ---: | ---: | ---: | ---: |
| WebRTC | 41,5 ms | 9,5 ms | 18,24 | 21,66 |
| Relais | 107 ms | 9 ms | 17,94 | 21,94 |

Le premier compteur de mouvements incluait les corrections pendant les arrêts, puis divisait par le seul temps de marche. Il pouvait dépasser 60 changements/s. Mesure écartée, remplacée par les fenêtres de marche régulière ci-dessus.

## Comparaison avec 40 rats

| Version | Liaison | Délai médian | Changements de caméra/s | Débit |
| --- | --- | ---: | ---: | ---: |
| 0516493 | WebRTC | 42,5 ms | 20 | 60,19 |
| 0516493 | Relais | 95 ms | 20 | 61,04 |
| Premier essai | WebRTC | 7 ms | 60 | 71,87 |
| Premier essai | Relais | 13 ms | 60 | 71,62 |
| Format retenu | WebRTC | 12,5 ms | 60 | 42,39 |
| Format retenu | Relais | 10,5 ms | 60 | 42,46 |

1. Conserver l’anticipation de la marche et le calcul des positions intermédiaires des autres objets entre deux états. J1 garde le contrôle des collisions et des dégâts. Un identifiant stable évite de confondre deux ennemis après un changement d’ordre de dessin. La première représentation systématique des attributs augmente le débit de 17 à 19 %, elle est écartée.
2. Conserver les identifiants et omettre les valeurs par défaut de rotation, d’échelle verticale, d’origine et d’opacité. Envoyer un signal d’impact pour redessiner la silhouette avec la pose locale. Aucun arrondi supplémentaire des positions. Le rythme reste proche de 20 messages et 60 mises à jour Phaser par seconde.
3. Vérifier la vitesse en diagonale, le recalage après silence et l’arrêt à terre dans `tests/coop.test.js`. Vérifier dans `tests/parcours.js --coop`, puis avec `--relais`, les caméras à 1700 px d’écart, le cristal visible chez J2 et le flash aligné sur le rat puis éteint. La charge fixe ne couvre pas les grandes hordes mobiles ni les boss.

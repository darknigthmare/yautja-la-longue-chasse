# Vérification du raccord V0.4.0 candidate 1

Les rapports conservent le SHA-256 du HTML réellement chargé à chaque passe. Les captures des passes précédentes restent des preuves de ces versions intermédiaires; les quatre vues 22 à 25 correspondent au HTML final.

| Passe | Ressources | Contrôles effectués | Rapport |
| --- | ---: | --- | --- |
| Base fonctionnelle | 51 | 14 groupes : arrivée par actions réelles, migration/rechargement, jour/nuit, boue, duels, P07, 28 sélections de chapitres, pont Mausolée | `report.json` |
| Tenues, orientation et profondeur | 55 | 8 groupes : quatre tenues tardives visibles en campagne, clavier gauche/droite, profondeur arrière, appui canopée, direction des tirs, P07/P12 | `final-art-report.json` |
| Fond final | 55 | 3 groupes : décodage complet, retrait des sols/arbres géométriques parasites et quatre vues P01/H06/H05/H13 | `final-background-report.json` |

Les 15 tests Node du pack couvrent le chargement partiel des images, les choix de costume et de décor, les civils non combattants, les transitions de progression et les étapes canoniques corrigées. Les trois rapports navigateur ne contiennent aucune erreur JavaScript.

## Empreintes des fichiers réellement examinés

- `report.json` : `67209d53267c9917f23b93c708dba74935e1c2c5b48cf8928bd59d4d672f39d7`
- `final-art-report.json` : `4ea78af42c549e6e7a26dc19f19ec96414eb86e7549f19524303546ab69c2708`
- `final-background-report.json` : `6a0a128b3c605be047babdef38dd55016de95d177cf0816a827c094dcdd0e145`

## Reproduire

Les scripts utilisent Playwright et un navigateur Chromium disponibles dans l’environnement de validation. `PREDATOR_CHROMIUM_PATH` permet de choisir le binaire installé. Depuis la racine du dépôt :

```sh
node --test dlc/predator-1987/v0.4.0/tests/*.test.mjs
node dlc/predator-1987/v0.4.0/scripts/qa-browser.mjs
node dlc/predator-1987/v0.4.0/scripts/qa-final-art.mjs
node dlc/predator-1987/v0.4.0/scripts/qa-final-art.mjs dlc/predator-1987/qa/runtime-v04 --backdrop-only
```

Une nouvelle exécution réécrit le rapport et les captures de sa passe avec le HTML courant. Les scripts lisent un diagnostic en lecture seule du moteur et utilisent les boutons/claviers du jeu; ils ne modifient pas directement son état interne.

## Portée

La sélection des 28 chapitres constitue une revue de rendu, sans prétendre avoir remporté les 28 missions. Les deux étapes d’arrivée et les interactions critiques décrites ont été jouées par commandes réelles. Le pont du Mausolée a été testé dans un hôte isolé avec son script réel, pas dans toute l’interface d’une partie complète du jeu principal.

Les poses restent statiques. Le miroir horizontal représente une orientation de rendu, sans seconde vue dessinée ni garantie sur la latéralité de l’équipement. Les supports de canopée, les effets de combat et plusieurs systèmes hérités restent ceux du prototype. Ces contrôles ne certifient pas la fidélité artistique 1:1.

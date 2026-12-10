# Inspecteur — cadrage complet et commandes par mécanisme

Contrôle du 8 décembre 2026, sur les **53 kits et 196 pièces** publiés au commit
`bf2f02d3065eff26a3b18f3d08935a9fa339530e`. Ce relevé porte sur cette base ; les lots
ajoutés ensuite sont contrôlés par les mêmes tests lors de leur intégration.

## Défaut reproduit

Le cadre SVG utilisait une marge constante de 32 % de la petite dimension du master.
Certains mouvements et l’écartement des pièces sortaient de ce cadre. Le contrôle a
transformé le centre de chaque pixel d’alpha strictement positif avec la matrice réelle
de sa pièce. Neuf modèles présentent des pixels effectivement coupés dans les poses
consignées dans [before-clipping.json](qa/inspector-20261208/before-clipping.json).

| Kit | Pixels visibles hors de l’ancien cadre | Dépassement maximal en pixels source |
| --- | ---: | ---: |
| Clan Leader — tentacule | 28 771 | 719,26 |
| Wolf — fouet | 11 000 | 383,02 |
| Lasershot — canon d’assaut | 308 | 175,00 |
| Wolf — plasma caster | 89 | 148,50 |
| Kwei — bouclier | 10 280 | 140,48 |
| Scar — plasma caster | 12 | 71,49 |
| Celtic — plasma caster | 4 | 64,64 |
| Chopper — plasma caster | 31 | 57,86 |
| Scar — lames de poignet | 19 515 | 94,70 |

Le rectangle du support Wolf dépassait également, mais aucun de ses pixels visibles
n’était hors cadre dans la pose reproduite. Il reste consigné à zéro dans le reçu.
Les mesures portent sur les poses exactes écrites dans le fichier, avec pièces écartées ;
elles ne représentent pas un taux d’erreur général de toutes les animations.

## Corrections appliquées

### Vue complète, échelle commune

`app/game/modularWeaponInspection.ts` calcule le cadre depuis les rectangles natifs
transformés, les pivots visibles et le repère du master. Une marge de 4 % garde les
bords lisibles. Seule la caméra de l’inspecteur change : les matrices du solveur,
les coordonnées des pivots, la taille et la perspective des PNG restent identiques.
Toutes les pièces continuent de partager une unité de pixel source.

Pendant la lecture d’une chaîne, le cadre contient l’enveloppe conservatrice de tout
son cycle. Cette enveloppe propage les intervalles angulaires des joints et de leurs
parents ; elle ne repose pas sur quelques captures échantillonnées. Le cadrage reste
fixe pendant la boucle. En inspection manuelle, le cadre suit la pose choisie.

### Commandes adaptées aux pièces

Le curseur Déploiement apparaît pour les charnières et les glissières présentes.
Les kits fixes indiquent leur absence de mouvement interne documenté. Les chaînes
ont un curseur de phase qui permet d’examiner une pose précise, ainsi qu’une lecture
automatique. Arrêter la lecture conserve la pose affichée. La commande « Vue d’origine »
retrouve l’assemblage natif et réinitialise tous les contrôles de consultation.

La préférence de mouvement réduit est appliquée à l’ouverture et lors d’un changement
de préférence du navigateur. Elle arrête la boucle automatique ; le curseur manuel
reste utilisable. Aucun joint supplémentaire n’a été ajouté aux kits fixes.

### Changement de modèle

Chaque kit possède son propre état d’inspection. Un changement de modèle réinitialise
la sélection de pièce, le déploiement, l’écartement, les pivots, la phase et la lecture.
La boucle précédente est annulée. Une pièce sélectionnée dans un ancien kit ne peut
plus laisser toutes les pièces du suivant atténuées ou maintenir une animation invisible.

## Vérification

| Vérification | Résultat et preuve |
| --- | --- |
| Géométrie des 53 kits | 30 poses par kit, soit 1 590 configurations : rectangles transformés et pivots intégralement contenus, échelle source conservée. |
| Cadre stable des deux chaînes | 257 phases × 4 configurations × 2 kits, soit 2 056 poses contenues dans leurs cadres de boucle respectifs. |
| Pixels alpha des neuf défauts | 70 010 pixels coupés reproduits avant correction ; tous les pixels visibles des pièces testées sont dans le nouveau cadre. |
| Tests ciblés | 3/3 tests réussis : [tests.log](qa/inspector-20261208/tests.log). |
| Graphe TypeScript de l’inspecteur | TypeScript 5.9.3, 1 182 fichiers, zéro diagnostic : [typecheck.json](qa/inspector-20261208/typecheck.json). |
| Parcours navigateur | Chromium 158.0.8127.0, 53/53 kits : PNG chargés, cadrage, pivots, commandes applicables, reset et liens natifs : [browser.json](qa/inspector-20261208/browser.json). |
| Lecture et arrêt | Matrices réellement animées, cadre stable pendant la boucle, pose immobile après arrêt. |
| Changement de modèle | Passage d’une chaîne animée et d’une pièce sélectionnée au fusil Scout fixe ; état remis à zéro. |
| Mouvement réduit | Contrôle à l’ouverture et lors du changement de préférence ; manipulation manuelle conservée. |
| Mobile | Largeur 390 px, aucun débordement horizontal et pièces contenues. |

Captures inspectées : [tentacule écarté et pivots](qa/inspector-20261208/clan-leader-complete-frame.png)
et [fouet sur mobile avec mouvement réduit](qa/inspector-20261208/wolf-whip-reduced-motion-mobile.png).

La première tentative navigateur utilisait une tolérance trop stricte pour les
composantes exposées par `SVGMatrix`. Elle est conservée dans
[browser-before-svg-tolerance.json](qa/inspector-20261208/browser-before-svg-tolerance.json).
Le contrôle navigateur utilise maintenant une tolérance de `1e-6` sur la norme ;
les matrices numériques du moteur restent contrôlées à `1e-10` dans les tests source.

### Commandes exécutables

```bash
node --test tests/modular-weapon-inspection.test.mjs
YAUTJA_WEAPON_CHROMIUM=/tmp/chromium node scripts/qa-modular-weapon-inspector.mjs
```

Le contrôle navigateur utilise le composant de production dans une page isolée.
Les interactions de chasse, la campagne complète, les faces cachées, le repli exact
des accessoires et la fidélité canonique restent hors de la portée de cette correction.
Les masters gardent les statuts `generated-unvalidated` et `not-certified-1-to-1`.

## Contrats de développement consultés

Les changements suivent `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, les guides locaux
Client Components et CSS de Next 16.3.5, ainsi que les références épinglées
[moteurs personnalisés](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md)
et [création de ressources de jeu](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/create-game-assets/SKILL.md).
Le solveur de chasse, les dépendances verrouillées et les PNG natifs sont conservés.

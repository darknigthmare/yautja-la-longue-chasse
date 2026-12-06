# Assaut — cohérence physique du front et console de préparation

Base : `d6769303a07b81a4012b6baf1f7ef8f1432f94c7`.

## Contrats conservés

Le champ latéral V115 est résolu par `stepAssaultV115`, qui appelle le
résolveur pur `warAssaultContactV141`. L'état d'archive, les AP, les réserves,
les vagues source et les transactions restent chez leurs propriétaires existants.
La préparation stratégique V106 reste distincte de ce champ V115 :
elle expose seulement les effectifs alliés et les renseignements datés autorisés.

## Rencontrer une armée sans la traverser

Le précédent contrôle de mouvement examinait seulement la position initiale
des autres formations. Deux vrais Duellistes des braises W3-U08, de portée
effective 5 et de déplacement 3,25, séparés de 6 unités, avançaient chacun
sans franchir l'ancienne position de l'autre. Ils finissaient pourtant dans
l'ordre inverse : 40 → 43,25 et 46 → 42,75.

Après les contraintes de convoi existantes, le résolveur réserve maintenant
l'intervalle physique entre deux adversaires qui s'approchent simultanément.
Il réduit proportionnellement leurs déplacements pour conserver le même
écart de ligne de 0,5 unité utilisé par les destinations du système existant.
Dans ce cas, les positions deviennent 42,75 et 43,25. L'échange suivant peut
alors engager les deux formations par les règles de portée ordinaires.

Aucun déplacement arrière, accélération, dégât, AP, téléportation, nouveau
combattant ou droit de passage lié au camouflage n'est ajouté.
Un acteur invisible peut rester une obstruction physique. Les positions déjà
croisées d'une ancienne archive ne sont pas réécrites ni téléportées.
L'ordre stable des acteurs garantit le même résultat si leur tableau est inversé.

## Lecture de la préparation

Le composant V106 présente le départ et l'objectif sur une ligne tactique,
puis les effectifs, la liaison et la réservation. Le renseignement daté,
l'exposition réelle aux pertes et les conditions d'occupation restent visibles.
Un ordre refusé affiche désormais sa cause à proximité de ses commandes.
La confirmation conserve l'aperçu immuable et les gardes contre un front remplacé.

L'habillage est une adaptation originale du projet : métal sombre, gravure
typographique, rouge de commande et ambre de lecture. Aucun alphabet Yautja
inventé, traduction arbitraire, nouvelle validation artistique ou affirmation
de canon filmique n'en découle. Les IDs QA, boutons, callbacks et gestion
du retour de focus restent présents. À 320 pixels, les réserves et actions
se répartissent verticalement plutôt que de déborder horizontalement.

## Vérification préparée

Quatre régressions comportementales sont ajoutées au fichier existant
`tests/clan-war-assault-arrivals-and-contact.test.mjs` :

- Rencontre des vrais W3-U08, absence de croisement et engagement au tick suivant.
- Conservation physique de la ligne sous camouflage, sans tir inventé.
- Convoi derrière le front, bornes de vitesse et indépendance du tableau d'acteurs.
- Aller-retour par le vrai lecteur d'archive V115, puis tick identique, sans
  AP supplémentaire, vague source inventée ni modification du roster.

Commande ciblée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/clan-war-assault-arrivals-and-contact.test.mjs tests/clan-war-four-modes-v141.test.mjs tests/clan-war-four-modes-pr57-v144.test.mjs tests/clan-war-assault-special-v117.test.mjs tests/clan-war-assault-replay-v115.test.mjs
```

État à livraison du sous-lot : évaluation V8 du corps du résolveur avec ses
types effacés pour établir le défaut avant/après et vérifier 400 couples
distance/camouflage. Ceci n'est ni une compilation TypeScript ni l'exécution
des suites Node. Exécution CI, contrôle de type et inspection du composant
dans le vrai shell restent au responsable de l'intégration.

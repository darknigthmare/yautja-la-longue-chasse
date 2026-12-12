# V283 — l'état facial appartient à l'acteur rendu

## Correction vérifiée

Les deux vues temporaires de `HuntCanvas.tsx` reçoivent désormais leur propre
phase avant d'entrer dans le rendu du chasseur. `drawNativePredationTargetV3`
utilise `enemy.alive` ; `drawHuntCompanions` garde une phase vivante pour les
compagnons actifs et ceux à terre, qui restent secourables. Ces vues ne reprennent
plus la mort du joueur. Les affectations sont effectuées à chaque mise à jour des
vues conservées dans les `WeakMap`, sans changer l'état persistant.

## Preuve comportementale

`tests/hunt-face-actor-lifecycle-v283.test.mjs` extrait les fonctions natives avec
l'AST TypeScript et les exécute sans réécrire leurs corps. Il conserve aussi
l'expression faciale exacte passée à la tête native, avec sa garde de masque, et
appelle le véritable `sampleHuntFace`. Seule la frontière de peinture des pixels
est remplacée par une observation des vues et du résultat facial.

| Cas | HEAD publié V282 | V283 local |
| --- | --- | --- |
| Cible morte alors que le joueur est vivant | échec | passe |
| Cible vivante alors que le joueur est mort | échec | passe |
| Mort après un rugissement : relaxation et reçu consommé sans reprise | échec | passe |
| Compagnon actif alors que le joueur est mort | échec | passe |
| Compagnon à terre alors que le joueur est mort | échec | passe |

La passe de référence emploie la source de `HuntCanvas.tsx` issue du HEAD publié
`2d498d0`, sélectionnée par `QA_HUNT_FACE_SOURCE_V283`. Les fichiers
`actor-lifecycle-before.log` et `actor-lifecycle-after.log` contiennent les
résultats complets ; les JSON associés enregistrent le code de sortie, la
commande et l'empreinte SHA-256 de la source réellement évaluée. Résultat :
**0/5 avant, 5/5 après**.

## Limites

La fixture utilise une apparence native découverte contrôlée afin que le
mélangeur soit réellement sollicité. Les quatre cibles NBP produites portent
actuellement des masques fermés : ce résultat ne prétend donc pas reproduire un
clignement visible sur ces quatre personnages. Aucun navigateur, pixel,
transport réseau ou correspondance artistique n'est certifié par ce test.

Le problème distinct des têtes personnalisées qui sortent du chemin de rendu
avant l'échantillonnage facial reste ouvert. Ce lot ne leur attribue aucune
registration de mâchoire ou mandibules artificielle.

## Raccord CI

Le runner sériel PHG inclut les quatre suites V283 : masque audio vivant,
cycle de vie facial par acteur, modèles PHG des Isles et collisions des
projectiles des Isles. Le workflow conserve
les portes existantes et ajoute la recette PCM native et la scène Isles V283.
Leurs résultats et les nouvelles captures Crossbolt vont dans le répertoire
temporaire `phg-native-ui-v283`. Aucun reçu historique V282 n'est remplacé.
Le test facial reste une preuve native sans navigateur ; le raccord ne crée
aucune recette Chromium supplémentaire pour lui.

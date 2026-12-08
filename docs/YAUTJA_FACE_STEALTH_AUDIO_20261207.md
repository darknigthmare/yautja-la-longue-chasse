# V267 — Visage, optiques des biomask, camouflage et vocalisations Yautja

**Date :** 7 décembre 2026  
**Base :** PR #266, branche `feat/universal-yautja-colors-20261207`
**État :** reprise **technique provisoire** ; validation artistique image par image **non obtenue**.

## Pourquoi cette reprise

La session précédente mentionnait un commit local `81afcff1`, un atelier, des captures et un WAV. Ce commit n'existe pas dans le dépôt GitHub et les artefacts correspondants n'étaient pas accessibles au moment de la publication. Cette reprise **ne prétend pas** reproduire ces fichiers à l'identique ni inclure ces anciens exports.

## Fourniture du lot

- `app/game/facialPerformanceV267.ts` : quatre familles anatomiques (classique, ancien, super, Feral), ancrages distincts de quatre mandibules, zones des yeux et du front, sept intentions, enveloppes temporelles et fermeture sous masque.
- `app/game/biomaskStealthEffectsV267.ts` : logique testable pour flash manuel/visée/scan, exception Feral, profils de camouflage 1987 / 2010 / 2018 / 2022 et durée de transition.
- `app/game/sound.ts` : cliquetis, grognements, rugissement, douleur et flash électroniques **synthétiques originaux, provisoires**, sur le bus audio existant. Aucun échantillon de film n'est fourni.
- `app/game/HuntCanvas.tsx` : commandes manuelles de biomask et de voix, événements de jeu, visualisation de lueur et transition de silhouette selon le profil de masque.
- `app/dev/face-fx/` : atelier indépendant de comparaison des quatre têtes, six actions faciales, biomask et quatre types de camouflage, avec mouvement réduit.
- `tests/yautja-face-stealth-audio-v267.test.mjs` : invariants de bornes, ancrages, réaction sous masque, exception Feral, profils de camouflage.

Les coupes du visage des têtes actuelles sont toujours basées sur des **régions d'une image source plate**, pas des atlas d'animation peints à la main. Les contours proposés sont des gabarits de calage et restent à vérifier à l'œil sur chaque tête et chaque variante d'utilisateur.

## Restant — fidélité de la franchise et conformité 1:1

1. Refaire/valider les coupes anatomiques « front, yeux, quatre mandibules, langue/gorge » à partir de références directes, plusieurs orientations et poses. L'art original ne doit pas être altéré sans revue.
2. Ajouter la même animation aux têtes **utilisateur** et aux deux rendus DOM/Canvas, sans perturber les 80 variantes et les six morphologies.
3. Améliorer le camouflage avec échantillonnage et réfraction du **vrai décor sous la silhouette** ; les profils de cette reprise contrôlent la transition de visibilité et les paramètres, sans équivaloir à un shader 1:1 complet.
4. Ajouter les vocalisations enregistrées/authentifiées, plusieurs variations par race, vieillesse et intensité, et calage audio/mandibules à l'échantillon. Les sons actuels ne sont pas ceux des films.
5. Contrôler sur navigateur les ralentissements, pauses, pertes de focus, réinitialisations de mission, masques vides, rupture par dégâts/eau et le mobile.
6. Préparer captures et séquences de référence nouvelles. Les captures et WAV de la session perdue ne sont **pas inclus**.

## Non-régression

- Conserver les identifiants de masque, pigments, variantes, pièces, armes, positions du rig, sauvegardes et paramètres d'accessibilité existants.
- Le camouflage visuel ne touche pas la détection par l'IA et ne modifie aucun coût d'énergie.
- Le statut des assets reste `generated-unvalidated` tant que la fidélité artistique n'est pas revue.

**Vérification :** distinguer les tests de fonctions pures et les tests de jeu réel. Une PR en brouillon ne signifie pas publication en production ni validation artistique.

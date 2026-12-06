# Contrôle navigateur des canons équipés

Recette ciblée utilisant la fixture React de production existante, sans la modifier : cinq canons plasma de ref02, ref10 et ref12, pose immobile dans les deux sens, dans le DOM de prévisualisation et dans le composant Homeworld réel.

Exécution depuis le dépôt :

```sh
node production/user-variants-20261205/final-weapon-browser/review-equipped-cannons.mjs
```

Le serveur local, le bundling esbuild et les helpers de disponibilité sont repris de `scripts/qa-user-hunter-variants.mjs`. Le navigateur utilise le fournisseur Chromium fourni dans `/tmp/yautja-lot14-browser-tools`, surchargeable via `USER_VARIANTS_BROWSER_PROVIDER`.

La recette vérifie la sélection exacte de l’entrée équipée, sa famille dans le loadout, la source native exacte et le décodage de toutes les images affichées. Elle capture le vrai DOM et le vrai acteur Homeworld pour inspection de l’orientation et de l’attache. Elle ne simule aucun tir de mission et ne certifie pas la fidélité artistique.

Les résultats structurés et les noms des captures figurent dans `verification.json`.

## Résultat de la recette

**Réussi : 10 cas de rendu et 20 captures**, avec Chromium 153.0.8010.0. Les cinq canons sont présents dans les deux sens, sur les deux composants réels, avec leur source native exacte et toutes les images décodées. Aucune erreur JavaScript et aucune image manquante. Les captures sont transmises à la revue visuelle séparée des orientations et attaches.

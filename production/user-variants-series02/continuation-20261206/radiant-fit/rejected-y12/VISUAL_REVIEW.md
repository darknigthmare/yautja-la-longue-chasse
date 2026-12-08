# Radiant : équipement complet sur une variante existante

## Résultat

**PASS — 13 équipements portés ensemble, sur les 15 pièces anatomiques déjà présentes de `ref09-black-harness-hunter`.** Les trois scénarios Chromium passent : équipement et sauvegarde de l’ensemble, composition dans six poses et deux orientations, ouverture du lien vers l’étude fixe.

La revue couvre les rendus DOM et Canvas des 28 pièces, avec les mesures d’alpha des équipements après les matrices de production. Les vues Homeworld sont également enregistrées en idle et run. Le rapport ne signale aucune erreur JavaScript ni ressource manquante.

Cette collection reste `generated-unvalidated`. La revue vérifie le placement et le fonctionnement des éléments ; elle ne certifie pas leur fidélité artistique 1:1.

## Correction limitée des dreadlocks

Le pivot cible des dreadlocks passe de **[133, 0] à [133, 12]**, en coordonnées du BIND historique. Leur largeur uniforme reste 140 px. Les douze autres placements et les pixels des PNG sont inchangés.

La tête de la variante utilisée est décalée de −6,02 px par rapport au BIND historique. Une première correction de +8 px suffisait au repos, mais le mouvement de course faisait remonter le rectangle à −1,12 px. La valeur +12 px laisse environ 2,88 px au rectangle en course. Le contrôle alpha donne la marge réellement visible ci-dessous, identique dans les deux orientations.

| Pose | Premier pixel alpha, Y du rig |
| --- | ---: |
| idle | 6 px |
| run | 3 px |
| jump | 3,5 px |
| fall | 6,5 px |
| climb | 6 px |
| extract | 11,5 px |

Les captures ont été inspectées : les racines des dreadlocks restent derrière le crâne et masquées par le biomask. Elles ne partent pas du col. Le harnais reste creux au-dessus du torse existant ; aucun fond de peau orange ou de filet n’a été ajouté. Les épaulières, gantelets, genouillères et grèves suivent leurs membres dans les poses contrôlées.

## Cadre brut et caméra de contrôle

Les poses avec les bras écartés font sortir certains membres du rectangle local de 256 × 384, jusqu’à environ 18 px sur les côtés dans cette revue. Déplacer les gantelets pour les faire rentrer aurait détérioré leur attache aux avant-bras.

`HuntCanvas` dessine les couches dans la scène et n’impose pas ce clip local au personnage. La fixture de contrôle utilisait auparavant une fenêtre Canvas fixe. Pour cette seule option de QA, elle utilise maintenant **`containHunterPreview`**, la même caméra que l’aperçu DOM, appliquée à l’union des rectangles sources transformés. Les matrices du rig, les placements des pièces et le gameplay ne changent pas. Les douze captures Canvas finales conservent la silhouette entière.

Les bounds bruts de chaque équipement restent dans `verification.json`. Les captures avant/après à caméra brute identique sont conservées dans `before-dreads-adjustment`, `after-dreads-adjustment-raw` et `dreads-before-after-raw.png`. L’assertion intermédiaire liée au cadre fixe et son écran ont été rangés dans `after-dreads-adjustment-raw` ; ils ne constituent pas le résultat final.

## Lien d’étude et limite fonctionnelle

Le lien **« Ouvrir l’étude équipée (fixe) »** a réellement ouvert `/assets/user-variants/series02-radiant-equipment/equipped-study.png` dans un nouvel onglet. Le PNG décodé mesure **552 × 989**. Cette ouverture conserve la sélection sauvegardée des 13 pièces.

Les accessoires Radiant sont accessibles **avec une variante utilisateur active**. Cette livraison n’ajoute pas de sélection d’accessoires Radiant sur un `bodyMorph` natif seul. Aucun corps Radiant, aucune sous-couche anatomique et aucun nouveau mode de sauvegarde n’ont été inventés pour cette revue.

## Reproduction ciblée

```bash
USER_VARIANTS_BROWSER_PROVIDER=/workspace/scratch/6925458a9471/browser-tools/node_modules/@sparticuz/chromium/build/index.js \
USER_VARIANTS_ACCESSORY_REVIEW=series02-radiant-equipment \
USER_VARIANTS_POSE_IDS=ref09-black-harness-hunter \
USER_VARIANTS_REPORT_DIR=production/user-variants-series02/continuation-20261206/radiant-fit \
node scripts/qa-user-hunter-variants.mjs
```

Cette option exécute seulement les trois scénarios de la collection complète. Sans cette option, la recette générale conserve son fonctionnement et son cadrage antérieurs. Les fichiers de recette et de fixture passent ESLint. Les empreintes des données et de la recette examinées figurent dans `visual-review.json`.

## Preuves

- `verification.json` : résultat Chromium final, 12 états, 156 mesures de pièces, sauvegarde et lien fixe.
- `visual-review.json` : revue visuelle, correction et empreintes des sources.
- `six-poses-two-directions.png` : planche des douze états DOM inspectés.
- `dreads-before-after-raw.png` : comparaison avant/après avec le même cadre brut.
- `series02-radiant-equipment-*-combined-dom.png` et `*-canvas.png` : captures de chaque pose et orientation.

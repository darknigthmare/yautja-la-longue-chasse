# Vérification navigateur — résultats partiels

Ces fichiers vérifient les composants réels `BiomaskFitEditorV1` et `HunterRigPreview`, ainsi que le rendu Canvas réel `drawTraversalAvatarV246`, assemblés dans une page React locale. Ils ne constituent pas une recette complète de l'application Next ni une calibration artistique des masques.

## Preuves conservées

| Fichier | Résultat observé |
| --- | --- |
| `01-super-jungle-base.jpg` | Tête Super de référence et masque Jungle chargés depuis les ressources originales, avant réglage. Capture inspectée visuellement. |
| `02-super-jungle-ajustement-essai.jpg` | Même couple après X = 9 px, Y = −5 px, largeur = 110 %, hauteur = 95 %, rotation = 8°, pivot horizontal = 35 % et superposition = −8. Capture inspectée visuellement. Ce sont des valeurs d'essai. |
| `report-primary-partial.json` | Trois parcours réussis : chargement réel tête/masque, modification XY identique dans les matrices DOM et Canvas, proportions liées puis axes indépendants. Le renderer Chromium a ensuite planté pendant le changement de style. |
| `report.json` | Même reçu primaire que ci-dessus, conservé à son nom initial. |
| `report-remaining.json` | Nouvelle exécution avec les sources finales et le catalogue commun vide. 34 ressources originales chargées, puis crash Chromium pendant la navigation initiale. Aucun parcours validé dans ce lot. |

Les reçus contiennent les empreintes des sources utilisées, l'identité des blobs Git réellement lus, les erreurs, les sommes SHA-256 des captures et les tests terminés. La tolérance de comparaison des matrices calculées par le navigateur est de 0,001 pixel de rig, pour tenir compte de l'arrondi de sérialisation des transformations CSS.

Un essai antérieur avait également exécuté avec succès l'indépendance des couples, les poses/orientations, la recharge via le normaliseur et la remise à zéro du seul couple actif avant un crash. Son reçu a été remplacé par la relance ; il n'est pas présenté comme preuve conservée ici.

## Limites constatées

- Les crashes sont des arrêts du renderer Chromium ; les reçus ne contiennent pas d'erreur JavaScript applicative. La cause exacte de l'arrêt n'est pas établie.
- Les cas verrouillage, masque absent, vue mobile et planche des six gabarits n'ont pas de preuve navigateur achevée dans les fichiers conservés. Le script contient ces vérifications pour une exécution ultérieure.
- Le blob du fichier `super-legacy-clan.webp` n'était disponible dans aucun des deux dépôts locaux consultés. Aucun téléchargement ni substitut artistique n'a été utilisé. Ce style n'a pas été validé visuellement.
- Les captures comparent le raccord du masque. Les deux moteurs présentent des accessoires différents, notamment l'armure des épaules.
- La sauvegarde du banc d'essai utilise le vrai normaliseur des profils ; les tests de sauvegarde de campagne sont séparés.
- Le script n'atteste ni une calibration de chaque combinaison ni un volume physique en 3D.

## Reproduction

Depuis la racine du dépôt, avec Node, esbuild, playwright-core et un Chromium utilisable :

```bash
CHROMIUM_PATH=/chemin/vers/chromium node scripts/qa-biomask-fit-v1.mjs
```

Sur un environnement contraint, choisir un lot avec `BIOMASK_QA_PHASE=primary`, `remaining` ou `matrix`. Chaque lot produit son propre reçu. `BIOMASK_QA_GIT_SOURCE=/chemin/vers/un/autre/clone` permet de lire les blobs manquants depuis un autre dépôt local ; leur SHA doit être exactement celui du checkout courant. Les bundles temporaires sont créés dans le répertoire temporaire puis supprimés.

La session locale a utilisé `/tmp/chromium` (158.0.8127.0) et le clone local `/workspace/scratch/656a90189f5f/yautja-source`. Le wrapper `/usr/bin/chromium` pointait vers un exécutable absent.

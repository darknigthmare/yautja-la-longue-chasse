# Radiant : équipement complet sur une variante existante

## Résultat final

**PASS — 13 équipements portés ensemble, sur les 15 pièces anatomiques déjà présentes de `ref09-black-harness-hunter`.** Le placement initial des dreadlocks **[133, 0]** est conservé. Aucun placement de pièce ni pixel source n’a été modifié dans le résultat final.

Les trois scénarios Chromium passent : équipement et sauvegarde de l’ensemble, composition dans six poses et deux orientations, ouverture du lien vers l’étude fixe. Le contrôle utilise les rendus DOM et Canvas des 28 pièces, avec **156 mesures d’alpha d’équipements après les matrices de production**. Les vues Homeworld sont également enregistrées en idle et run. Le rapport final ne signale aucune erreur JavaScript ni ressource manquante.

Cette collection reste `generated-unvalidated`. Cette revue vérifie le placement et le fonctionnement des pièces ; elle ne certifie pas leur fidélité artistique 1:1.

## Chevelure et essais rejetés

Les dreadlocks rayonnent au-dessus du crâne dans leur placement d’origine. La fenêtre fixe de la fixture Canvas coupait cette extension. Des essais à Y8 puis Y12 ont cherché à faire rentrer la chevelure dans ce cadre, mais ils abaissaient son rayonnement et ne traitaient pas un défaut d’attache dans le jeu. **Ces deux déplacements ont été rejetés.**

La valeur finale est donc Y0, avec une largeur uniforme de 140 px, comme avant la revue. Les deux essais sont documentés dans `rejected-placement-trials.json`. Le dossier `rejected-y12` conserve les résultats et captures de la passe intermédiaire, avec un avertissement explicite indiquant qu’elle ne représente pas le placement livré.

Les douze états finaux ont été inspectés. Les racines des dreadlocks restent derrière le crâne ; leur rayonnement initial est visible au-dessus du biomask. Le contrôle vérifie également que masque et chevelure partagent exactement la même matrice de tête dans chaque pose et orientation. Aucun décalage indépendant des cheveux n’a été observé.

Le harnais reste creux au-dessus du torse existant, sans ajout de peau orange ou de filet. Les épaulières, gantelets, genouillères et grèves suivent leurs membres dans les poses contrôlées.

## Cadre brut et caméra de contrôle

La chevelure et certains membres animés peuvent dépasser le rectangle local de 256 × 384. Le rapport conserve les bounds bruts de chaque équipement, y compris ces dépassements. Ce rectangle n’est pas une limite anatomique ou une contrainte de placement.

`HuntCanvas` dessine les couches dans la scène sans appliquer ce clip local au personnage. La fixture de contrôle utilisait auparavant une fenêtre Canvas fixe. Pour cette seule option de QA, elle utilise maintenant **`containHunterPreview`**, la même caméra que l’aperçu DOM, appliquée à l’union des rectangles sources transformés. Les matrices du rig et le gameplay restent identiques. Les douze captures Canvas finales conservent la silhouette entière.

`y0-raw-versus-contained.png` compare l’ancienne fenêtre brute et le cadrage final avec **le même placement Y0**. Les mesures et erreurs d’assertion intermédiaires sont rangées dans les dossiers historiques ; il n’y a pas de `failure.png` ambigu au niveau du résultat final.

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

Cette option exécute seulement les trois scénarios de la collection complète. Sans cette option, la recette générale conserve son fonctionnement et son cadrage antérieurs. Les empreintes des données et de la recette examinées figurent dans `visual-review.json`.

## Preuves

- `verification.json` : résultat Chromium final, 12 états, 156 mesures de pièces, sauvegarde et lien fixe.
- `visual-review.json` : revue visuelle, décision finale et empreintes des sources.
- `six-poses-two-directions.png` : planche des douze états DOM inspectés.
- `y0-raw-versus-contained.png` : correction du cadrage, sans déplacement de l’attache artistique.
- `series02-radiant-equipment-*-combined-dom.png` et `*-canvas.png` : captures de chaque pose et orientation.
- `rejected-placement-trials.json`, `rejected-y12` et `after-dreads-adjustment-raw` : historique explicitement rejeté.

# Harrigan — portrait candidat du 5 décembre 2026

**Portée de ce reçu :** première intégration sur c452d231, avant réception du lot V182. La combinaison finale conserve **3 169 fiches, 2 785 préférées et 80 packs** ; ses dix tests et sa capture indépendante du parent 94ad sont documentés dans [le reçu d’union](../dlc-reader-continuation-20261205/catalogue/README.md). La recette `browser/` correspond à cette combinaison finale.

Le nouveau pack `predator2-harrigan-portrait-sources-20261205` est accessible depuis **Archives → Sprites → Predator 2 · portrait de Harrigan**. Sa fiche ouvre le PNG original et le photogramme officiel utilisé comme référence. Une seule nouvelle identité est ajoutée.

Le portrait natif mesure **1426 × 1103**, pèse **1 874 161 octets** et conserve son alpha. La copie de production et la copie publique sont identiques à l’octet près ; aucune conversion, découpe ou retouche de pixels. La référence JPEG mesure **1800 × 968**, pèse **422 210 octets** et est conservée selon le même contrat.

## Portée et limites

Il s’agit d’un portrait tête et épaules de Mike Harrigan, candidat de reconstruction. Le visage, les cheveux courts et la chemise saumon s’appuient sur le photogramme officiel du studio. La pose redressée, l’ouverture du col, le trajet de la sangle et sa boucle sont interprétés. Aucun corps entier, fusil ou cycle d’animation n’a été produit. Validation artistique humaine et fidélité 1:1 restent ouvertes.

Le contrôle visuel indépendant est `art-source/predator2-harrigan-recovery-20261205/qa.json`. Les franges rouges/jaunes résiduelles sont de faible opacité ; les pixels restent natifs. Les marges utiles au seuil alpha > 8 sont 49 px à gauche, 16 px en haut, 40 px à droite et 15 px en bas. Le composant existant affiche l’image en `contain`.

## Conservation du catalogue

La base `c452d231de2a7b9f6fc230d3723c43e55bad164e` contient **3158 fiches, 2784 préférées et 78 packs**. `baseline.json` a été capturé avant toute modification des composants, après comparaison de leurs octets au commit. Les quatre collections complètes et ordonnées — fiches, préférences, packs et codex — conservent leurs empreintes après exclusion de la seule nouvelle identité.

Résultat : **3159 fiches, 2785 préférées, 79 packs, 3159 fiches codex**. Aucun ancien enregistrement n’a changé. Le nouveau portrait reste de type `reference` ; les résolveurs de corps Yautja ne le sélectionnent pas.

## Vérification de cette intégration

`tests/harrigan-portrait-recovery-20261205.test.mjs` : **4/4 réussis**. Décodage indépendant par Sharp, comparaison des copies et des SHA-256, alpha/bornes confrontés au contrôle Pillow, référence originale, provenance et limites, conservation intégrale du catalogue et rendu SSR du véritable composant.

ESLint ciblé : réussi sans avertissement. `git diff --check` ciblé : réussi. Les commandes et sorties sont conservées dans `tests-and-lint.txt`.

La QA navigateur relève du script et du reçu `browser/` préparés séparément par l’agent de revue. Les tests de ce dossier ne revendiquent ni parcours navigateur ni validation artistique humaine. Le raccord des fiches de lecteurs film est suivi séparément par `archive_inventory`.

## Sources et consignes

Manifeste : `app/game/data/predator2HarriganPortraitRecovery20261205.json`.
Originaux, prompt, génération, référence et contrôle technique : `art-source/predator2-harrigan-recovery-20261205/`.
Diffusion : `public/game/dlc-recovery/predator2-harrigan-20261205/`.

Guide local de développement et documentation installée Next `use-client` relus. Les guides gamedev externes épinglés étaient inaccessibles lors de leur tentative de lecture dans cette session ; cette intégration s’appuie sur les contrats locaux existants. Aucun stage, commit ou changement de ref Git par cet agent.

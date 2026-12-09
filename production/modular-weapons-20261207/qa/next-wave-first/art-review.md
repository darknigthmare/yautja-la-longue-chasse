# Contrôle du premier sous-lot — 7 décembre 2026

## Livrable figé

Trois masters natifs de 2172 × 724 pixels, conservés sans redimensionnement, sont copiés dans `production/modular-weapons-20261207/generated`. Les découpes, les pivots et les métadonnées sont dans `next-wave-spec-first.json`. Le sous-lot contient **3 kits et 12 pièces** : Armored Lost 3, Scout 5, Blade Fighter arme d’aile A 4.

Les masters publics et les pièces sous `public/assets/modular-weapons` sont prêts. Cette compilation isolée ne modifie ni `spec.json`, ni `app/game/data/modularWeaponKits.json`, ni le catalogue central. Le parent doit fusionner les trois entrées puis lancer le compilateur global. Les fichiers `compiled-arsenal.json`, `modularWeaponKits.json` et `verification.json` de ce dossier QA ne représentent que ce sous-lot.

## Contrôles effectués

Le compilateur existant a été repris dans une copie temporaire, avec seulement les chemins d’entrée et des trois rapports JSON redirigés. L’extraction et les règles de propriété des pixels sont celles de `scripts/build-modular-weapons.mjs`. La commande de contrôle réellement exécutée est `node /workspace/scratch/f1260f7d1a8f/references/build-next-wave-first.mjs --check` ; son résultat est conservé dans `build-check.log`.

Chaque master possède des zones transparentes et une silhouette opaque complète. Les douze pièces ont été inspectées ; les raccords du fût et du talon de l’arme A, ainsi que la base de la projection Scout, ont été affinés pour éviter d’emporter une petite portion du voisin. Chaque pivot se trouve dans sa propre pièce, avec alpha 253. Le réassemblage donne une erreur d’alpha nulle et une erreur RGB nulle sur tous les pixels visibles. Chaque kit déclare `sourceScale: 1`.

Le contrôle `touchesImageEdge` demeure vrai à cause de quelques pixels d’alpha 1 conservés aux bords des natives. Il ne correspond pas à une silhouette coupée : les bornes alpha ≥ 128 restent intérieures. Tous les pixels d’alpha positif, y compris les franges presque transparentes, sont préservés pour respecter l’identité avec la source.

## Armored Lost — épée

Référence : [galerie NECA Ultimate Armored Lost](https://necaonline.com/2020/02/predator-2-7-scale-action-figure-ultimate-armored-lost-predator/), photo finale `515851.jpg`. La native conserve la lame noire à tranchant rouge, le pommeau et la poignée bleue. La garde et la lame sont découpées sur leurs raccords visibles. Pivot de prise : `(250, 375)` ; garde : `(477, 371)` ; lame : `(508, 373)`.

Tous les joints restent fixes. La couleur rouge ne justifie ni dommage énergétique ni émission lumineuse. Le master présente des franges rouges ténues au-dessus du tranchant ; elles sont conservées et ne constituent pas une animation. Aucune rétraction, face opposée, soie interne ou proportion physique exacte n’est démontrée. La registration de jeu, 170 pixels de grand côté et rotation −70°, reste un placement de travail.

## Scout — fusil longue portée

Référence : [galerie NECA Ultimate Scout](https://necaonline.com/2020/02/predator-2-7-scale-action-figure-ultimate-scout-predator/), photo d’accessoires `515871.jpg` et pose tenue `5158711.jpg`. Les cinq pièces sont le corps et la prise, la crosse avec son raccord circulaire, le long canon, l’embout terminal et la projection inférieure visible. Pivot de prise : `(470, 394)` ; repère de sortie : `(2134, 274)`.

Les cinq joints restent fixes. La photo tenue montre deux éléments inférieurs en profondeur, superposés dans le profil principal. Cette native représente une seule projection visible ; elle ne livre pas une paire complète, ne la définit pas comme chargeur amovible et ne reconstruit pas un bipied mobile. Le fabricant documente un accessoire replié porté au dos, mais ni cette variante ni sa cinématique ne sont livrées par ce kit. Le profil de jeu `rifle` ne prouve pas une munition cinétique. Registration 175 pixels de grand côté, sans rotation, à vérifier dans le montage final.

## Blade Fighter — arme d’aile A V2

Référence : [plan et galerie du fabricant](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-blade-fighter-vehicle-and-packaging), profil **S de 4,5 pouces du jouet**, côté gauche du groupe « Wing Guns » sur `blade-fighter-final-design-copy2-1300x.jpg`. Le crop de contrôle reproduit les pixels du plan ; il n’ajoute aucun détail et n’est pas un actif du jeu.

La V1 a été écartée : elle mélangeait les vues de dessus et de profil, ajoutait un grand aileron dorsal, déplaçait la prise et inversait les fonctions avant/arrière. La V2 retrouve le fût strié devant à gauche, la tête en pointe, le corps central bas, la longue boucle inférieure et le petit talon à droite. Les quatre pièces restent fixes : corps/prise, fût, tête avant, tige et extrémité arrière. La frontière arrière exclut la mince bande de la collerette voisine ; la frontière avant du corps ne cède plus de triangle dorsal au fût.

La native garde l’orientation gauche du dessin. `registration.flipX: true` retourne seulement le rendu. Le pivot `(1690, 466)` est posé sur la prise inclinée de la boucle, et non dans son vide. Le repère `(180, 341)` sert d’origine de tir à l’avant pour le jeu ; aucune bouche de canon distincte n’est identifiable dans ce petit dessin. La registration de 135 pixels reste une convention de montage, pas la conversion de 4,5 pouces en dimension fictive.

Le profil original ne fait qu’environ cent pixels de large dans cette planche. La V2 constitue une interprétation mieux contrainte ; elle ne certifie pas les rapports fins, le nombre précis de rainures ou la finition du produit. Les trois dépressions sombres du rail inférieur ne sont pas déclarées ajours réels. La face opposée et la fixation au véhicule ne sont pas couvertes. A/B restent des noms de production et ne prouvent pas un côté de montage.

## Limites de portée

La variante d’aile B et le spear gun ont été refusés par l’outil de génération, sans PNG produit ; aucune substitution ni relance n’est effectuée. Le candidat historique « wing gun » reste partiellement couvert par A. Ce sous-lot n’établit aucun parcours navigateur, test de combat ou validation artistique humaine. Les statuts restent `generated-unvalidated` et `not-certified-1-to-1`.

Les preuves numériques exactes, bornes, empreintes et contrôles de pivot figurent dans `native-review.json`. Les références et les états de recherche sont détaillés dans `research/next-wave-20261207.json` et `.md`.

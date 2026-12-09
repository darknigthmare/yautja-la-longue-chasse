# Équipements des six gabarits natifs — 6 décembre 2026

## Correction

Les plaques de torse, ceintures, cuissards, genouillères et brassards utilisaient les mêmes coordonnées de dessin pour les six corps, alors que leurs largeurs et leurs contours diffèrent. La genouillère avait en particulier son centre décoratif à `(174, 262)`, du côté intérieur de la jambe. Elle est maintenant placée sur la rotule externe visible de chaque corps.

`app/game/hunterNativeEquipmentFit.ts` centralise les matrices de calage. Les trois chemins de rendu les utilisent : `HunterRigPreview` (DOM articulé), `HuntCanvas` (Canvas articulé) et `HomeworldModularHunter` (composition DOM au repos). Pour les rendus articulés, le calage est appliqué dans les coordonnées de repos, avant la matrice de l'os propriétaire. Les pièces suivent donc la pose avec le même point d'attache.

| Pièce | Adaptation | Os propriétaire dans le rig |
| --- | --- | --- |
| Torse, quatre styles existants | Largeur et centre du torse | `torso` |
| Ceinture | Largeur et centre de taille | `pelvis` |
| Cuissard | Épaisseur et centrage perpendiculaires à la cuisse | `legFrontUpper` |
| Genouillère | Position de la rotule externe | `legFrontLower` |
| Brassard | Épaisseur et centrage perpendiculaires à l'avant-bras | `armFrontLower` |

La longueur et l'orientation longitudinale des cuissards et brassards restent celles du dessin existant. Les calages déjà spécifiques des épaulières, jambières, biomasks, gantelets et lames de poignet restent utilisés. Aucun sprite d'origine, squelette, point d'arme ou format de sauvegarde n'a été remplacé.

## Mesures et portée

Les silhouettes de travail sont les découpes natives 256 × 384 dans `public/game/assets/v3/actors/yautja/hunter/body/{morph}/parts/`, avec un seuil alpha de 96. Le torse utilise la médiane des plus longs segments opaques des lignes `y=115..179`, et la taille celle des lignes `y=188..200`. Les sections de membres utilisent des coupes perpendiculaires aux axes existants, en retenant le plus long segment opaque pour exclure les fragments détachés. La longueur des membres n'est pas redimensionnée.

Les centres de genou ci-dessous sont des repères visuels de travail sur le corps complet. Le test vérifie qu'ils se trouvent bien sur une zone opaque du corps natif ; ils ne constituent pas une nouvelle définition anatomique du squelette.

| Gabarit | Centre de genou cible | Déplacement de la plaque depuis son centre dessiné |
| --- | --- | --- |
| classic | `(191, 260.5)` | `(+17, -1.5)` |
| elder | `(187, 260)` | `(+13, -2)` |
| super | `(190, 261.5)` | `(+16, -0.5)` |
| feral | `(187, 252.5)` | `(+13, -9.5)` |
| huntress | `(186, 255)` | `(+12, -7)` |
| young | `(187, 254.5)` | `(+13, -7.5)` |

Les 17 combinaisons morphologie/corpulence existantes sont conservées. Le mode V186 reste une comparaison 2D volontaire dans l'aperçu : sa mise à l'échelle porte sur l'assemblage complet, équipements compris. Cette correction n'active pas un nouveau remodelage anatomique en mission ou dans le monde natal.

## Preuves visuelles

![Les six corps avec la calibration désactivée puis appliquée](comparison-native-six.png)

Cette comparaison utilise les mêmes composants et fichiers courants, avec uniquement le nouveau helper de calage désactivé dans la colonne de gauche. Ce n'est pas une reconstruction complète d'un ancien commit. Les captures non réduites et leur inventaire sont conservés dans `before/` et dans ce dossier. Le changement le plus visible concerne les genouillères ; l'élargissement du brassard et du cuissard est également visible sur `super`.

![Course à droite et grimpe à gauche pour les six corps](poses-native-six.png)

Les captures ont été relues pour les six corps au repos, en course et en grimpe, ainsi que pour `super/colossal` et la largeur mobile de 390 px. Elles montrent le rig 2D existant : elles ne certifient ni de nouvelles animations dessinées, ni une fidélité de référence 1:1, ni toutes les intersections possibles entre membres pendant une animation continue.

## Vérifications

| Contrôle | Résultat et portée |
| --- | --- |
| Tests ciblés Node | **29/29 PASS** sur six fichiers de tests ; journal `tests.log` |
| Nouveaux contrôles de calage | Genou sur alpha natif, épaisseur de manchette sans changement de longueur, composition des attaches dans 17 corpulences × 6 poses × 2 orientations, styles de torse et indépendance des calages établis |
| Navigateur Chromium | **PASS**, 100 observations, 21 captures, 198 ressources servies et hachées, aucune erreur JavaScript ni ressource manquante |
| Matrice des observations navigateur | 6 gabarits au repos ; 17 choix de corpulence ; 72 états de pose/orientation sur les corps équilibrés ; masque retiré ; armes présentes ; sauvegarde/rechargement `super/colossal` ; largeur de 390 px |
| TypeScript ciblé | **PASS**, zéro diagnostic : sémantique de cinq racines modifiées, syntaxe du graphe importé de 1 580 fichiers ; `typescript.json` |
| ESLint ciblé | **PASS** sur le helper natif, les composants Preview et Homeworld, le nouveau test, la fixture et la recette navigateur |

Le navigateur monte les vrais composants `HunterRigPreview` et `HomeworldModularHunter`, avec les vrais sprites, le sérialiseur de sauvegarde et le stockage local. Il ne lance pas une chasse complète. L'intégration Canvas utilise le même helper et les mêmes règles de composition ; elle est couverte ici par les tests de matrices et le contrôle de type, pas par une mission Canvas complète dans le navigateur.

Le test existant `rig-equipment-forearm-fit.test.mjs` attendait un appel direct avec la morphologie native. Il rejetait déjà la sélection conditionnelle `userVariantActive ? "classic" : appearance.bodyMorphId` présente dans le code de départ. Son assertion a été élargie à cette seule forme existante, pour vérifier à la fois le calage classique des variantes utilisateur et la morphologie réelle des corps natifs.

Les empreintes des modules effectivement chargés et des fichiers image servis figurent dans `verification.json`. Les fichiers historiques absents du checkout partiel ont été servis par lecture de `HEAD:public/...`, sans remplacer les fichiers du travail courant.

### Reproduction

```sh
node --experimental-strip-types --test \
  tests/hunter-native-equipment-fit.test.mjs \
  tests/rig-equipment-forearm-fit.test.mjs \
  tests/homeworld-hunter-armor-v114.test.mjs \
  tests/hunter-rig-v3.test.mjs \
  tests/hunter-rig-origin.test.mjs \
  tests/hunter-armor-chromatic-clipping.test.mjs

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
  node scripts/qa-hunter-native-equipment.mjs
```

La recette accepte aussi `USER_VARIANTS_BROWSER_PROVIDER` pointant vers un module fournisseur de Chromium exposant `executablePath()` et `args`. `NATIVE_EQUIPMENT_BASELINE=1` désactive explicitement le nouveau calage pour la comparaison ; utiliser un `NATIVE_EQUIPMENT_REPORT_DIR` distinct pour conserver les deux rapports.

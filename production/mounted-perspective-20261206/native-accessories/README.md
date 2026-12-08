# Raccord des accessoires natifs — 6 décembre 2026

## Livré

Les **78 découpes existantes** des six masters équipés deviennent des fichiers runtime. Elles contiennent **33 rasters distincts** et représentent **zéro nouveau dessin**. Chaque PNG est une copie octet pour octet de la découpe historique de `production/native-outfits-20261206/accessories/`. Aucun corps, master, pixel, proportion ou partie cachée n’a été redessiné.

| Par gabarit | Pièces | Total sur six gabarits |
| --- | ---: | ---: |
| Gantelet Jungle Hunter V139, coque et couvercle | 2 | 12 |
| Gantelet V3 historique, coque et couvercle | 2 | 12 |
| Boîtier et lames de poignet | 2 | 12 |
| Canon d’épaule : embase, bras haut, bras bas, fourche, corps, tube, bouche | 7 | 42 |
| **Total** | **13** | **78** |

Gabarits : `classic`, `elder`, `super`, `feral`, `huntress`, `young`.

Les 96 plaques d’armure déjà intégrées continuent d’utiliser leur catalogue existant. Les dreads, quatre gadgets natifs, armes portées et trois éléments de trophées possédaient déjà leurs consommateurs runtime. Aucun harnais ou sac natif séparé n’existe dans ces masters : leur création reste hors de ce raccord, car elle demanderait du dessin et une validation propre.

## Rendu et animation

`app/game/hunterNativeAccessories.ts` résout seulement les sources exactes qui ont servi aux masters. Un gantelet d’un autre modèle, un SVG coloré par le joueur et une arme de l’arsenal produit conservent leur source et leur identité. Le gantelet V3 reste disponible pour les compagnons et le repli historique.

La découpe contient déjà le placement effectué lors de la composition du master. Le rendu applique donc :

`matrice de pose de la source × inverse du placement inclus dans le master`

Cette conversion conserve les mouvements de la source : ouverture du couvercle autour de sa charnière, course des lames, miroir du personnage et sept os du canon. Elle évite d’appliquer deux fois le placement d’origine. La découpe garde ses dimensions et sa position dans le cadre canonique 256 × 384.

Le peintre réel `drawRegisteredLayer` de `HuntCanvas.tsx` reconnaît l’image effectivement chargée. S’il reçoit la source historique après un échec du PNG optionnel, il garde ses coordonnées d’origine. La précharge distingue les banques des compagnons, pour que chaque morphologie utilise ses propres placements. Le gantelet V139 précoloré conserve son traitement de couleur ; les autres pièces utilisent le même compositeur V148 avec le nouveau placement compact.

Le point commun `registeredLayer` de `HunterRigPreview.tsx` applique le même contrat pour les aperçus et les passes montées. Ce raccord a été réalisé par le propriétaire de ce composant. Son repli sur la source originale restaure aussi la matrice et le plein cadre d’origine.

## Monde natal

Les appels du joueur transmettaient déjà apparence, armes, gadgets et gantelet sélectionnés. Le chemin natif statique ignorait les listes d’armes et de gadgets. `HomeworldModularHunter` utilise désormais le rig partagé lorsqu’un équipement explicite est transmis ; le personnage conserve son cadre centré 2:3 et la projection fournie par la scène. `framing="none"` évite l’ajout d’une caméra de cadrage automatique.

Les aperçus anatomiques et les PNJ sans équipement explicite gardent leur composition légère. Leurs pièces statiques utilisent également les nouvelles découpes, avec repli vers les sources d’origine en cas d’erreur. Les angles de dreads calculés par HomeworldHub sont transmis au rig partagé lorsqu’ils sont fournis. Le déplacement continue d’utiliser la phase et la vitesse déjà transmises, sans nouvelle boucle d’animation.

Aucune modification du schéma de sauvegarde, des déblocages, de l’inventaire, des dégâts ou des règles de combat n’est incluse.

## Vérification

- Export reproductible : `node scripts/export-native-accessories.mjs --check` → **80 sorties, zéro différence**, 78 PNG.
- Tests ciblés : **51 tests réussis** dans huit fichiers, dont quatre nouveaux tests et **2 808 combinaisons** de pièces/poses/sens/ouvertures exécutées par le véritable peintre Canvas. Les positions des charnières et axes correspondent au rendu source antérieur à moins de `1e-8` unité.
- Navigateur Chromium 158 : **14 observations, 11 captures, six gabarits**, aucune image absente ni erreur JavaScript. Ces observations incluent les vérifications répétées après rechargement et ne représentent pas 14 scénarios distincts. Le peintre Canvas est extrait de la production lors du build du banc ; ce n’est pas une réimplémentation.
- Monde natal : les deux pieds de chaque gabarit utilisent les mêmes images et les mêmes boîtes qu’en composition statique ; écart maximal mesuré **0 px**, sans changement d’échelle.
- Couleurs V148 : contrôle de l’alpha complet du boîtier de lames et du corps du canon dans les états testés ; **zéro pixel d’alpha déplacé ou modifié**. Les couleurs RGB changent effectivement.
- Jungle Hunter et Wolf : identité, SVG de couleurs personnalisées, couvercle ouvert, lames sorties/rétractées et affichage selon l’équipement vérifiés.
- Erreur forcée du PNG de couvercle : retour au SVG Jungle Hunter choisi, plein cadre 100 %, absence du placement compact, matrice conforme au fit et à l’ouverture source. La capture `super-failed-cut-original-open-lid.png` correspond à ce scénario.
- Le sérialiseur réel conserve le gabarit sélectionné après rechargement. Les tests de rendu vérifient que l’état de sauvegarde fourni n’est pas muté.
- ESLint ciblé : réussi. La vérification TypeScript combinée appartient au parent ; la première tentative de cet agent, avec le heap Node par défaut de 2 Go, s’est arrêtée pour manque de mémoire sans diagnostic TypeScript. Elle est consignée séparément dans `validation.json`.

Commandes de tests :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/produced-arsenal-aim.test.mjs \
  tests/hunter-caster-colors-lot14.test.mjs \
  tests/produced-bow-nocking-lot16.test.mjs \
  tests/rig-equipment-forearm-fit.test.mjs \
  tests/hunter-native-outfits.test.mjs \
  tests/homeworld-hunter-armor-v114.test.mjs \
  tests/hunter-native-accessories.test.mjs \
  tests/gauntlet-mission-v141.test.mjs
node scripts/qa-native-accessories.mjs
```

Le navigateur peut être fourni par `USER_VARIANTS_CHROMIUM_PATH` ou `USER_VARIANTS_BROWSER_PROVIDER`, selon l’environnement. Le rapport détaillé et les hashes des ressources servies sont dans `browser/report.json`. La liste des 78 copies et leur provenance est dans `manifest.json`.

## Revue visuelle et limites

Les captures au repos des six gabarits ont été observées : équipements visibles, boîtiers sur les avant-bras, embase articulée du canon et pieds concordants. Les vues de course à gauche, de rétraction, de couleurs Wolf et de repli du couvercle ont également été observées. Le panneau Canvas montre volontairement les seules couches accessoires pour rendre leurs transformations inspectables ; il ne prétend pas simuler une campagne entière. La pose d’escalade peut sortir du cadre de ce banc statique 256 × 384, comme le rig existant.

Le statut artistique reste **`generated-unvalidated`**. La fidélité de la découpe au master est mesurée ; ces contrôles ne constituent pas une certification cinématographique 1:1, ni une nouvelle validation artistique des modèles historiques.

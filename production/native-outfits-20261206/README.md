# Six gabarits natifs — masters équipés puis découpes

## Résultat

Les six gabarits `classic`, `elder`, `super`, `feral`, `huntress` et `young` possèdent maintenant leurs propres images d’armure ajustées. Le rendu utilise ces PNG transparents compacts et leur position dans le repère d’origine de **256 × 384 px**. Il n’applique plus une seconde matrice d’ajustement sur une plaque déjà ajustée.

La recette conserve les pixels des corps natifs. Les six fichiers de corps complets et les **90 segments anatomiques** sont inchangés ; leurs SHA-256 figurent dans `manifest.json`. Les anciennes plaques enregistrées restent disponibles comme sources d’auteur, sans remplacement ni réécriture.

| Livrable | Quantité | Contenu |
| --- | ---: | --- |
| Gabarits d’origine | 6 | Anatomie et articulations conservées |
| Masters de tenues | 30 | 6 corps × 5 styles : classic, city, avp, super, feral |
| Découpes d’armure utilisées en jeu | 96 | 16 variantes de calques par corps |
| Découpes d’accessoires de contrôle | 78 | 13 calques par corps |
| Masters avec accessoires | 6 | Gantelet Jungle V139, boîtier/lames et canon articulé |
| Masters avec gantelet natif de repli | 6 | Même contrôle avec coque et couvercle V3 |
| Recompositions de mélanges contrôlées | 192 | 16 couples plastron/épaule × 6 corps × tenue légère/complète |

Les 16 calques d’armure par corps sont les quatre plastrons, quatre épaulières, ceinture, brassard, cuissard, genouillère et les deux composants de grève pour chacun des deux côtés. Une tenue complète en sélectionne dix ; les autres restent disponibles pour la personnalisation.

## Voir le résultat

- `all-native-outfits.png` : les 30 masters, sans masque ni dreads qui cacheraient les contacts.
- `all-native-accessories.png` : les six masters équipés, poignets et canon visibles.
- `composition-extraction-proof.png` : corps original, master équipé, équipement extrait et réassemblage pour Classic et Super.
- `masters/` : les 42 images de référence individuelles.
- `layers/` : les calques transparents ajustés avant découpe, y compris leurs pixels masqués par les autres calques.
- `accessories/` : les 78 découpes d’accessoires à inspecter.
- `proof/` : les images effectivement recomposées depuis les PNG enregistrés.
- `browser/` : captures des composants de production et rapport `verification.json`.

Les masters emploient les têtes et couleurs anatomiques natives d’origine. Le jeu conserve ses têtes de référence, masques, grades de peau et options de personnalisation existants ; les captures navigateur montrent cet autre contexte réel de présentation.

## Composition puis extraction

La recette `scripts/native-outfit-blueprint.ts` définit l’empilement des segments natifs, les plaques, leurs contacts et les zones de source à conserver. `scripts/build-native-outfits.mjs` compose chaque équipement dans le repère de son corps avant d’en extraire l’image RGBA et le rectangle de placement.

Les calques séparés conservent les pixels cachés sous le corps ou une autre pièce. Ils ne sont pas obtenus en effaçant grossièrement le corps d’un master aplati. Le PNG du master, les calques complets, les découpes et la liste ordonnée des passes permettent de reconstruire la tenue.

La position, les dimensions, l’os propriétaire, les sources, les anciennes matrices d’auteur et les empreintes des fichiers sont consignés dans `manifest.json`. Le petit catalogue de runtime `app/game/hunterNativeOutfitData.json` contient seulement les chemins et placements utiles au jeu.

La copie et le réassemblage utilisent un Canvas logiciel pour éviter les écarts d’arrondi liés aux conversions de pixels prémultipliés entre surfaces GPU. Les **96 calques d’armure et 78 calques accessoires se reconstruisent sans différence de canal RGBA** depuis leur découpe. Les deux démonstrations Classic/Super relisent aussi les PNG depuis le disque : **zéro canal différent** par rapport au master sauvegardé.

## Intégration

`HunterRigPreview`, `HomeworldModularHunter` et `HuntCanvas` chargent les découpes de la morphologie sélectionnée. Dans `HuntCanvas`, les grèves arrière ont leurs propres entrées d’images ; elles ne réutilisent plus l’image avant avec une translation supplémentaire. Les compagnons suivent le même catalogue.

Les plaques gardent leur os propriétaire et l’empilement autour des membres. Les deux passes des pièces enveloppantes sont toujours présentes : une passe derrière le membre et une autre limitée à sa silhouette. Les passes avant/arrière du personnage monté réutilisent ces mêmes découpes.

Les pigments, couleurs par zone, matériaux, décalques et usure reçoivent le placement du PNG compact. Le mode de matériau propre à ces nouvelles plaques maintient la texture dans le repère complet du rig, puis la masque avec la découpe ; il évite de rétrécir la texture à la taille du rectangle extrait. Les identifiants de tenues, partages et sauvegardes ne changent pas. Les corps supplémentaires de comparaison V186 restent les **17 variations de mise à l’échelle 2D déjà autorisées**, pas 17 nouvelles anatomies.

## Accessoires : couverture et limites

Les 13 calques de contrôle par corps comprennent les sept solides du canon d’épaule, la coque et le couvercle du gantelet V3, la coque et le couvercle du gantelet Jungle V139, le boîtier de lames et les lames. Les contacts du support du canon et des coques de poignets sont vérifiés sur chaque morphologie.

Les sources natives contiennent huit styles de dreads, cinq images d’armes, quatre gadgets et trois éléments de trophée. Ils sont inventoriés dans le manifeste. Il n’existe pas de sac à dos distinct dans cet ensemble natif. L’effet laser ne compte pas comme un solide d’équipement.

Les coques V139 ont 54 identités et leurs couleurs dynamiques ; leurs charnières et contrats de personnalisation restent actifs. Les masques et têtes de référence, dreads simulés, armes produites, gadgets et trophées conservent également leurs contrats existants. Les 78 découpes accessoires sont des exports de contrôle concrets et ne sont pas présentées comme le remplacement de toutes ces variantes dynamiques en jeu.

## Vérification

La suite ciblée comprend **35 tests réussis** : intégrité des corps, exactitude des découpes, contacts corporels, assemblage des tenues, choix des pièces, sauvegarde/partage, pigments/matériaux/décalques et contrats de rig/poignets/grèves. `tests.log` conserve la sortie de cette suite.

La preuve navigateur utilise les vrais composants `HunterRigPreview` et `HomeworldModularHunter`. Elle contrôle les six morphologies, les 96 mélanges plastron/épaule, les trois classes d’armure, les surfaces pigment/matériau/décalque et zones/usure, les 17 comparaisons de corpulence, six poses dans les deux directions, le masque, les armes et un viewport mobile de 390 px. Le rapport complet consigne **232 observations**, **27 captures**, **288 fichiers servis**, **aucune erreur JavaScript et aucun fichier manquant**.

La mission complète et une campagne ne sont pas jouées par cette fixture. Le câblage Canvas partage le catalogue de PNG/placements et bénéficie des tests ciblés, mais ce rapport ne constitue pas une validation de toute la boucle de jeu. La revue visuelle a inspecté les 30 masters ainsi que les captures des contacts et recolorations ; elle ne remplace pas l’approbation artistique humaine.

De petits fragments des anciennes découpes de peau/filet restent visibles dans certaines poses de course, notamment Huntress. Ils sont aussi présents dans la preuve antérieure `docs/qa/native-equipment-20261206/huntress-run-1.png` ; cette production préserve les sources anatomiques et ne revendique pas l’assainissement de ces défauts historiques.

**Statut : `generated-unvalidated`.** L’intégrité des sources natives et la recomposition exacte sont vérifiées. Aucune certification de fidélité cinématographique 1:1 ni nouvelle validation artistique officielle n’est ajoutée.

## Reproduire

Le navigateur peut être fourni par `USER_VARIANTS_BROWSER_PROVIDER` ou `USER_VARIANTS_CHROMIUM_PATH`, comme les autres scripts de revue du dépôt.

```sh
node scripts/build-native-outfits.mjs
node scripts/qa-native-outfit-masters.mjs
node --experimental-strip-types --test tests/hunter-native-outfits.test.mjs tests/hunter-native-equipment-fit.test.mjs tests/rig-equipment-forearm-fit.test.mjs tests/homeworld-hunter-armor-v114.test.mjs tests/hunter-rig-v3.test.mjs tests/hunter-rig-origin.test.mjs tests/hunter-armor-chromatic-clipping.test.mjs
```

Les guides locaux du dépôt et la documentation Next installée ont été lus. Les guides externes épinglés n’étaient pas disponibles dans cette session ; aucun changement de moteur ou de dépendance n’a été introduit.

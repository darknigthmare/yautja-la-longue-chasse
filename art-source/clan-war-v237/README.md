# Art de mission et cycles de combat V237

Lot du 4 décembre 2026, préparé à partir de `f1cc311988636e1b923e1d47f80bdf977df32328`. Les créations proviennent exclusivement de l’outil intégré `image_gen.imagegen`. Les références et les prompts complets figurent dans `unit-generation-prompts.json` et `mission-generation-prompt.json`.

## Livrable réel

| Contenu | Fichiers runtime | Action et famille de référence |
| --- | ---: | --- |
| W3-U07, droite et gauche | 8 | `spear-strike`, `generated-v234-masked` |
| W3-U09, droite et gauche | 8 | `disc-throw`, `generated-v235` |
| W3-U14, droite et gauche | 8 | `plasma-shot`, `generated-v234-masked` |
| Six objets de mission indépendants | 6 | Régulateur, vanne fermée/ouverte, circuit intact/détruit, balise portable |
| **Total ajouté** | **30** | **24 poses et 6 objets** |

Chaque sens dispose de quatre poses de combat réellement différentes. Les deux sens sont générés dans la planche, sans miroir automatique. `identityFamily` désigne la famille visuelle utilisée comme référence ; `provenance: generated-v237` désigne la création effective. Ce sont deux informations distinctes.

Les manifestes consommables sont `app/game/data/clanWarUnitArtV237.json` et `app/game/data/clanWarMissionArtV237.json`. Les fichiers indépendants sont sous `public/game/clan-war/v237/units/` et `public/game/clan-war/v237/terrain/`. La balise réelle et le leurre partagent volontairement la même image avant identification.

## Traçabilité et extraction

Six demandes de génération ont été faites : cinq ont produit un original PNG, une a été refusée sans image. Quatre originaux alimentent le runtime. Les cinq PNG conservés sont identiques octet pour octet aux sorties de l’outil ; le premier atlas U07 reste archivé mais n’alimente aucun sprite.

`extract-art.mjs` découpe exclusivement des rectangles avec Sharp. Il ne redimensionne, ne colore, ne reconstruit l’alpha et ne retourne aucune image. Il refuse d’écraser un PNG existant avec des octets différents. Pour reproduire la vérification :

```sh
node art-source/clan-war-v237/extract-art.mjs
```

`art-extraction-audit.json` conserve les rectangles, dimensions, pivots, SHA-256, Git blob SHA-1, statistiques alpha et comparaisons RGBA. La passe documentée porte sur **30 fichiers indépendants**, avec **0 échantillon RGBA différent** de leur rectangle source. Les 30 PNG runtime pèsent ensemble **6 413 709 octets**. Les bords de découpe ne contiennent aucun pixel d’alpha supérieur à 16.

Les pivots servent à la présentation. Ils ne constituent pas une géométrie de collision. `referenceBodyHeight` est la hauteur médiane de silhouette significative dans les huit poses : U07 **251 px**, U09 **397 px**, U14 **462 px**. La taille d’affichage peut changer sans modifier les pixels des fichiers.

## Demandes non livrées et limites

- **U15, `net-launch` : aucune image produite.** La sortie a été refusée par la sécurité du générateur, requête `6401ad33-d993-4c27-a714-ed0baca180d8`. Aucun nouvel essai n’a suivi. Aucun geste de garde n’a été renommé en attaque.
- **Premier atlas U07 : non retenu.** Deux silhouettes de la rangée basse se chevauchaient horizontalement, empêchant une découpe rectangulaire propre. Une correction par le même outil a augmenté les espacements. La source corrigée possède une résolution corporelle plus faible ; le résultat nécessite encore une appréciation artistique à sa taille réelle d’affichage.
- **U09 : un seul disque.** La pose de lâcher contient déjà le disque juste au-delà des doigts de la main anatomique gauche. Les effets et projectiles doivent tenir compte de cette représentation. Les six pixels rouges saturés et opaques observés sont à l’intérieur du centre du disque, pas sur un contour.
- Les contours rouges saturés mesurés sur U07, U14 et les objets ont un alpha maximal de 2 ; sur U09, 18 690 échantillons de contour sont à un alpha de 1 à 3. Les valeurs sont conservées exactement, sans nettoyage graphique.
- Les marches antérieures restent disponibles. Les blessures, morts, soins, portages et attaques dans huit directions ne sont pas créés par ce lot. U01 n’a pas été relancé.

L’inspection visuelle porte sur les poses, armes, silhouettes et découpes. Elle ne constitue pas une validation humaine ni une certification de fidélité canonique. Les champs `humanArtValidated` et `canonCertified` restent à `false`. Aucune publication ou mise en production n’est attestée par ce dossier.

# Continuation des pigments de l’univers étendu — 7 décembre 2026

## Résultat et portée

Le lot traite les **27 références précises qui restaient sans palette revue** dans la couverture de la PR #266 à `297ce83574798a775a5f377c96e561e5b09837d6` : **24 références comics et trois personnages d’Aliens vs. Predator (2010)**. Il ajoute des pigments réutilisables ; il ne crée ni personnage, ni texture officielle, ni nouvelle animation.

Le résultat est enregistré dans `app/game/data/yautjaExpandedUniverseColorContinuation.json` :

- **74 palettes**, dont 44 éditions de biomasks existants et 30 palettes d’illustrations ou de captures nommées.
- **209 échantillons** : 62 vues de masques et 147 petits prélèvements de régions publiées.
- **650 pigments supplémentaires**, en plus des triplets principal/ombre/accent. Il s’agit du nombre d’entrées de détail, pas d’une affirmation de 650 RGB uniques ou officiels.
- **21 références auparavant limitées aux biomasks disposent maintenant aussi de peau visible prélevée** dans une illustration ou capture qui les identifie. Les autres surfaces sont ajoutées selon ce que montre chaque source.
- **30 sources publiées originales vérifiées**, ainsi que leurs coordonnées de prélèvement, dimensions et SHA-256. Les trois skins AvP 2010 gardent leurs identités exactes.

Les valeurs de couleur restent liées à un dessin ou à un rendu de scène, avec éclairage, ombres, encrage et compression. `officialColorCertification` reste `false` partout. Aucun RGB n’est déduit d’un nom, d’une description textuelle ou d’une association de personnages approximative.

## Deux provenances distinctes

### Biomasks déjà adaptés dans le projet

Les 22 modèles nommés du catalogue `biomaskEditions.json` correspondent à 21 références, car **Djinn possède deux apparitions distinctes, Hunters II et Kandahar**. Chaque modèle conserve les éditions `jeu` et `oldschool`, soit 44 palettes. Les trois modèles AvP 2010 ont également leurs profils et intérieurs ; l’inventaire contient 62 images.

Ces palettes ont l’évidence `sampled-game-art`. Leurs canaux automatiques sont limités à `biomask`. Les notes rappellent qu’il s’agit des adaptations déjà présentes dans le jeu, et que les vues intérieures ou latérales peuvent être reconstituées. Le générateur conserve les fichiers, leurs dimensions, leurs identifiants, leurs placements et leurs rigs.

Les images absentes d’un checkout sparse sont lues par `git show HEAD:public/...`. Le générateur ne change pas les règles sparse et ne matérialise aucun fichier source.

### Illustrations publiées et captures nommées

Les palettes ont l’évidence `sampled-reference-art`. Leurs notes et leurs régions décrivent ce qui est effectivement observé. Les pages, les URL exactes des images et les empreintes des fichiers originaux sont conservées dans `source-manifest.json` puis reprises dans le JSON du catalogue.

Les types de source sont explicites :

- `published-art-community-mirror` pour les reproductions de planches ou de couvertures identifiées sur AvP Central ; cette provenance secondaire n’est pas transformée en source éditeur.
- `published-game-screenshot-community-mirror` pour les trois captures nommées de la galerie AvP Galaxy.
- `official-publisher-distributor` pour la couverture promotionnelle Black, White & Blood distribuée par Penguin Random House.

Les images originales complètes ont été utilisées temporairement pour le contrôle. Seuls de petits groupes de pixels revus sont conservés dans `reference-patches/`. Chaque groupe reste à sa résolution native : aucun redimensionnement, lissage ou ajustement chromatique n’est appliqué. Plusieurs rectangles d’une même surface sont accolés horizontalement ; le remplissage restant est transparent et exclu du calcul.

## Couverture par référence

Le tableau indique les canaux effectivement prélevés et disponibles dans les palettes de cette référence. Une cellule sans prélèvement ne signifie pas que la surface n’existe pas ; elle indique qu’aucune zone suffisamment claire n’a été attribuée dans les sources revues. Les effets lumineux, les trophées et les détails ambigus conservés comme références ne deviennent pas des canaux anatomiques automatiques.

| Référence et provenance d’identité | Palettes | Canaux prélevés | Canaux sans prélèvement automatique |
| --- | ---: | --- | --- |
| [Claw](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [Serpent Predator](https://www.xzone.cz/download/AVP_360_PREORDER_UK_lr.pdf) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [Stalker](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [Black, White & Blood](https://www.marvel.com/comics/collection/127227/predator_black_white_blood_treasury_edition_trade_paperback) | 1 | références éditoriales seulement | peau, dreads, étoffes/cuir, armure/équipement, biomask |
| [Captain Hunter](https://www.avpcentral.com/captain-hunter) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Cracked Tusk](https://www.avpcentral.com/cracked-tusk-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Djinn](https://www.avpcentral.com/djinn-predator) | 6 | biomask, dreads, peau, armure/équipement, étoffes/cuir | — |
| [Forest Devil](https://www.avpcentral.com/forest-devil-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Gollywomp](https://www.avpcentral.com/gollywomp-predator) | 1 | peau, dreads | étoffes/cuir, armure/équipement, biomask |
| [Hishinde](https://www.avpcentral.com/hishinde-predator) | 3 | biomask, peau, dreads, étoffes/cuir | armure/équipement |
| [Hive Wars](https://www.avpcentral.com/hive-wars-predator-yautja-stranded-on-xenomorph-prime) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Infected](https://www.avpcentral.com/infected-predator) | 1 | peau, armure/équipement | dreads, étoffes/cuir, biomask |
| [Killer Clan](https://www.avpcentral.com/killer-predator-clan) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Lefty](https://www.avpcentral.com/lefty-predator) | 1 | peau, armure/équipement, dreads | étoffes/cuir, biomask |
| [Lucky Boy](https://www.avpcentral.com/lucky-boy-predator) | 1 | références éditoriales seulement | peau, dreads, étoffes/cuir, armure/équipement, biomask |
| [Mystery Competitor](https://www.avpcentral.com/mystery-competitor-bloodshed-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [North Am](https://www.avpcentral.com/north-am-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Ozarks Hunter](https://www.avpcentral.com/ozarks-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Pig Iron](https://www.avpcentral.com/pig-iron-predator) | 1 | peau, armure/équipement, dreads | étoffes/cuir, biomask |
| [Predator X](https://www.avpcentral.com/predator-x) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Sea Hunter](https://www.avpcentral.com/sea-hunter-predator) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [See-through Slasher](https://www.avpcentral.com/see-through-slasher-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Sky Devil](https://www.avpcentral.com/sky-devil-predator) | 3 | biomask, peau, armure/équipement, dreads | étoffes/cuir |
| [Splitter](https://www.avpcentral.com/splitter-predator) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [Springheeled Jack](https://www.avpcentral.com/springheeled-jack-predator) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |
| [Three-Mandibled](https://www.avpcentral.com/three-mandibled-predator) | 5 | biomask, armure/équipement, dreads, peau | étoffes/cuir |
| [Three-Spot](https://www.avpcentral.com/three-spot-predator) | 3 | biomask, peau, armure/équipement, dreads, étoffes/cuir | — |

Toutes les associations utilisent les IDs du registre universel existant. Les identifiants de figurines, de jeux ou de comics homonymes ne sont pas substitués les uns aux autres. En particulier, Stalker désigne ici le demi-masque d’AvP 2010, et les palettes Cracked Tusk/Hive Wars proviennent de leurs sources comics explicitement nommées.

## Décisions de revue qui influencent l’utilisation

### AvP 2010 : Claw, Serpent et Stalker

La [galerie des skins AvP 2010](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/) associe les captures aux trois skins. Le [document promotionnel de précommande Xbox 360](https://www.xzone.cz/download/AVP_360_PREORDER_UK_lr.pdf) conserve le nom Serpent Predator, tandis que la galerie utilise également Alien. L’association était déjà explicite dans le catalogue local et reste inchangée.

Les captures retenues fournissent les cinq canaux : peau visible sous le filet, dreads, cuir, équipement et biomask. Le front découvert de Stalker est un deuxième échantillon de peau, distinct du corps. Les zones rouges du HUD sont exclues ; il ne s’agit pas d’une extraction des textures d’albédo du jeu sous licence.

### Visages, peaux et matériaux visibles des comics

Les premiers six ajouts comprenaient Gollywomp, Infected, Lefty, Lucky Boy, Pig Iron et le nuancier éditorial Black, White & Blood. La continuation corporelle a ensuite examiné les 19 illustrations liées exactement aux modèles de masques comics et les captures AvP. Deux vues non masquées de Three-Mandibled complètent la vue masquée sous lumière froide.

Les limites sont conservées dans les données :

- **Gollywomp** : le sang vert visible dans la case est exclu des prélèvements du front ; les anneaux dorés sont un détail séparé.
- **Infected** : la peau mutée est distinguée des plaques violacées. Le vert de la blessure reste en `reference`.
- **Lefty** : les gouttelettes d’acide vert et la peau voisine ont été retirées des rectangles d’armure.
- **Pig Iron** : les zones de peau, de plastron et de dreads sont séparées du Xénomorphe, des chaînes, des anneaux clairs et du fond lumineux.
- **Captain Hunter** : une plaque bleue dont l’attribution entre le capitaine et Machiko serait ambiguë est exclue ; les prélèvements retenus restent sur les surfaces clairement attribuées au capitaine.
- **Djinn** : le gros plan Hunters II conserve ses lumières bleues, tandis que Kandahar garde son traitement sépia. Le morceau métallique à gauche du gros plan n’est pas attribué arbitrairement à son armure.
- **Hishinde** : peau sous le filet, dreads et manteau sont visibles ; aucune couleur d’armure cachée n’est inventée.
- **Hive Wars** : les bleus sous le filet sont des références graphiques, car la reproduction ne permet pas de trancher entre matière textile, peau et effet de lumière.
- **Killer Clan** : le membre au premier plan et celui de gauche sont distingués par des libellés de position. Aucun nom individuel n’est créé.
- **Mystery Competitor, Predator X, Sea Hunter** : les palettes indiquent l’éclairage bleu, rouge ou de caverne de la scène ; ces couleurs ne sont pas présentées comme des chartes de matériaux neutres.
- **See-through Slasher** : les reflets des mains restent en `reference` pour éviter de les qualifier arbitrairement de peau ou de gants.
- **Sky Devil et Splitter** : la visée laser et le fouet énergétique restent des références d’effets illustrés. Les champs d’effets et leurs comportements ne sont pas modifiés.
- **Three-Mandibled** : la peau est prélevée sur une case non masquée et une couverture, et non déduite des zones sombres de l’armure. Le sang vert de la couverture est séparé de la peau.
- **Three-Spot** : la légende de la page identifie le chasseur central vêtu de vert ; tous les rectangles restent sur ce chasseur et son équipement, sans prélever les autres membres du groupe.

### Noir, blanc et rouge éditoriaux

[Lucky Boy / Bloodwood](https://www.avpcentral.com/lucky-boy-predator) et [Black, White & Blood](https://www.marvel.com/comics/collection/127227/predator_black_white_blood_treasury_edition_trade_paperback) restent des palettes graphiques avec `channels: {}`. Leurs échantillons sont tous en `reference` ; ni une peau naturellement blanche, ni des yeux physiologiquement rouges, ni du sang Yautja naturellement rouge ne sont déduits de ce traitement.

La reproduction [Penguin Random House du volume ISBN 9781302965150](https://www.penguinrandomhouse.com/books/829461/predator-black-white-and-blood-by-joe-kelly/9781302965150/) est une couverture promotionnelle d’un volume annoncé pour le **30 mars 2027**. Le document ne prétend pas que cette édition future est déjà publiée. Les valeurs sont mesurées sur le JPEG de présentation, pas sur une charte RGB fournie par Marvel.

## Méthodes et contrat du catalogue

Le générateur `scripts/build-yautja-expanded-universe-colors.py` importe les deux méthodes existantes sans les modifier :

1. `sample()` de `build-yautja-color-library.py` produit le triplet représentatif des pixels suffisamment opaques, avec un seuil alpha de 224.
2. `extended()` de `build-yautja-extended-pigments.py` conserve jusqu’à neuf détails distincts par échantillon. Ces pigments sont des pixels RGB effectivement présents dans la source, avec leur fréquence d’échantillonnage.

Le contrat supplémentaire est `samples[].pigments: [{ hex, sampledShare }]`. Il conserve les trois champs principaux et ne change aucun format de sauvegarde. Les références d’origine sont conservées dans `referenceIds` et `sourceUrls`. Les résolutions contiennent également `coveredChannels`, `notSampledChannels` et une portée explicite ; disposer d’une palette ne devient pas une affirmation de connaissance complète de la peau, de l’équipement caché ou des RGB officiels.

Les positions, matrices, pivots, mouvements et sources graphiques existants restent propriétaires de la géométrie. L’intégration du catalogue et le parcours d’application des pigments sont réalisés par le chantier principal ; ce lot de données ne touche pas les renderers.

## Reproduction et contrôle

Contrôle hors ligne des fichiers de jeu, des petits prélèvements, des triplets, des détails et des empreintes :

```sh
python scripts/build-yautja-expanded-universe-colors.py --check
node --test tests/yautja-expanded-universe-colors.test.mjs
python tests/test_yautja_expanded_universe_colors.py
```

La vérification initiale a également relu les **30 fichiers originaux** récupérés durant la recherche et rejoué tous les rectangles :

```sh
python scripts/build-yautja-expanded-universe-colors.py --check --source-cache /tmp/yautja-eu-reference-cache
```

Le cache temporaire n’est pas requis en CI. Pour contrôler à nouveau les fichiers distants, l’option `--verify-remote` télécharge les URL déjà épinglées, contrôle SHA-256, longueur et dimensions, puis compare les pixels des régions. Elle n’écrit pas les œuvres complètes dans le dépôt. Un changement de fichier distant ou de catalogue arrête la vérification ; il ne met pas silencieusement les pigments à jour.

Les dépendances de mesure sont celles du chantier : Pillow 13.0.0 et NumPy 2.3.5. Le reçu épingle les deux scripts de mesure et les catalogues ; les données et le reçu sont générés de façon déterministe.

## Vérification réalisée et limites restantes

- **9/9 tests Node réussis** : associations exactes, 44 éditions/62 vues, non-confusion AvP/Djinn, empreintes et dimensions, portée éditoriale, hex et fréquences, reçu, 21 extensions corporelles, captures et visages non masqués.
- **3/3 tests Python réussis** : conservation des pixels/alpha/ordre, rejet de rectangles débordants, contrôle des originaux avant rejouage des découpes.
- **30/30 originaux vérifiés** lors de la génération finale, avec `changedDuringRun: []`.
- Revue visuelle par l’agent des masques, des illustrations et des groupes de petites zones, avec retrait des contaminations observées. Cette revue technique n’attribue pas le statut de validation artistique humaine du projet.

Ces 27 entrées ont maintenant des pigments exploitables et précisément reliés à leurs sources. Les surfaces cachées, les différences de colorisation entre toutes les éditions de chaque comic et les textures officielles non fournies restent hors de ce que les sources inspectées prouvent. Les canaux non prélevés sont listés dans les résolutions et dans le tableau ; aucun faux achèvement global de l’univers Predator n’est déclaré.

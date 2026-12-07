# Pigments PHG supplémentaires — revue du 7 décembre 2026

## Résultat de cette continuation

Le périmètre de départ comprend **86 références PHG sans correspondance pigmentaire revue** dans l’audit du commit `297ce83574798a775a5f377c96e561e5b09837d6`. Ce lot ajoute **19 palettes, 55 échantillons et 113 nuances supplémentaires**, soit **221 valeurs hexadécimales distinctes** dans ces palettes. Les nuances sont comptées par échantillon et peuvent être réemployées entre plusieurs combinaisons. Les valeurs sont calculées à partir des pixels disponibles ; aucune n’est présentée comme une constante officielle du moteur PHG.

**18 références disposent maintenant d’une palette associée.** Leur niveau de preuve diffère : neuf combinaisons de dreadlocks existaient déjà comme reconstructions nommées ; trois références supplémentaires sont rattachées à des captures nommées ; six classes reçoivent les pigments de leurs concepts attribués. La combinaison Red Speckled/Silver bénéficie aussi d’une capture en jeu, en complément de sa reconstruction historique.

**68 références restent sans correspondance nom–image validée.** Cela ne signifie pas que leurs familles de pigments sont absentes du jeu : les 156 études des archives et les autres matières déjà prélevées restent disponibles. La correspondance exacte entre un nom de shader et une étude numérotée n’est simplement pas démontrée. Les six palettes de concepts ne mesurent pas non plus les shaders par défaut des modèles finaux en jeu.

| Catégorie initiale | Références initiales | Références avec une palette associée | Sans correspondance revue |
|---|---:|---:|---:|
| Teintes de peau | 30 | 1 | 29 |
| Teintes de biomask | 30 | 2 | 28 |
| Combinaisons de dreadlocks | 10 | 9 | 1 |
| Motifs de warpaint | 9 | 0 | 9 |
| Classes de base | 6 | 6 concepts attribués | 0 sans palette ; 6 shaders finaux non mesurés |
| Teinte d’arme | 1 | 0 | 1 |
| **Total** | **86** | **18** | **68** |

## Captures nommées réellement exploitées

### Build Halloween de TheSenate

Le [post du 4 octobre 2020](https://forum.predator.illfonic.com/t/halloween-predator-build-pt-2/15357) relie explicitement sa recette aux deux captures publiées. Il nomme Gator/Smash, Elder/Golden et Red Speckled/Silver, ainsi que Skull blanc sur le masque. Il ne s’agit pas d’une association déduite d’une couleur ou d’une position dans une grille.

| Palette | Prélèvements | Limites conservées |
|---|---|---|
| Gator · Smash | Torse éclairé et ventre dans l’ombre, séparément | Petits îlots entre les mailles ; éclairage du menu, texture et compression inclus |
| Elder · Golden | Dorure du masque dans le menu et en partie | Skull blanc et yeux noirs exclus ; surfaces réduites et reflets conservés |
| Red Speckled/Silver | Mèches et anneaux mesurés séparément | Éclairage de la capture ; les anneaux ne deviennent pas une teinte automatique de toute l’armure |

Les deux images originales ont été consultées. Le sujet antérieur `14893` reprend une capture déjà présente ; il n’ajoute pas de source indépendante. Les références du build aux armes et à l’armure ne sont pas utilisées pour rebaptiser des pixels d’autres surfaces.

### Elder / Systemic de Lar-nix-va

Le [post 103 de Show off your predators](https://forum.predator.illfonic.com/t/show-off-your-predators/8964/103) nomme Systemic sur Elder et présente une capture légendée de la même façon. Les plaques bordeaux et acier bleuté du masque ont été sélectionnées hors yeux et laser. La lumière rouge latérale, les reflets et la compression demeurent dans les pigments prélevés.

Cette preuve porte sur Systemic rendu sur **Elder**. Elle ne certifie pas que chaque modèle de biomask réagit de façon identique au shader portant ce nom. Les pigments obtenus peuvent néanmoins être réutilisés librement dans la personnalisation du projet.

## Les six concepts de classes

Le portfolio d’Ivan Dedov identifie les trois [classes masculines](https://bardofsky.artstation.com/projects/nQAzYX) et les trois [classes féminines](https://bardofsky.artstation.com/projects/9eYdEO), réalisées pour IllFonic sous la direction de Tramell Isaac et 20th Century Fox. Les images consultées proviennent du [miroir attribué d’AvP Galaxy](https://www.avpgalaxy.net/2020/05/04/ivan-dedov-nesar-alam-ansari-share-predator-hunting-grounds-concept-art/), dont les légendes distinguent chaque classe et chaque modèle. Les adresses exactes de chaque image sont conservées dans le manifeste.

Chaque concept fournit cinq échantillons : peau, protections métalliques, dreadlocks, étoffes/cuirs et masque ou visage. Les quatre figures masquées ont un canal biomask. Pour Hunter masculin et Scout féminin, le visage découvert contient peau, yeux et mandibules : ce prélèvement reste **`reference`**, sans transformation automatique de ces éléments en une surface unique. Le corps conserve un prélèvement de peau indépendant.

Les sélections de dreads évitent les anneaux ; les étoffes sont mesurées à l’intérieur des pièces souples, en évitant les plaques de ceinture et de protection. Les mailles dessinées restent présentes dans les prélèvements de peau des concepts et sont signalées. Les zones ne prétendent pas constituer une segmentation anatomique exhaustive.

Ces palettes portent `sampled-reference-art`. Les résolutions des six références portent `sampled-character-concept`, avec une portée explicite : **concept de personnage, shader final par défaut non mesuré**. Le nom de classe est vérifié ; l’équivalence colorimétrique avec le modèle final n’est pas affirmée.

## Les neuf combinaisons historiques de dreadlocks

Le fichier `DREADS_COMBINAISONS.json` du pack d’origine nomme explicitement les associations de matières. Une copie exacte est conservée dans `archive-combinations.json`, avec son empreinte dans le reçu. Les onze PNG de matières distinctes employés pour les dix-huit échantillons ont été relus dans les ZIP et leur SHA-256 comparé au catalogue historique.

| Combinaison nommée | Matière organique historique | Anneaux historiques |
|---|---|---|
| Brown/Silver | `dread_brun` | `anneau_argent_brosse` |
| Marbled/Bronze | `dread_marbre_gris_noir` | `anneau_bronze_vieilli` |
| Banded/Red | `dread_annele_gris_noir` | `anneau_rouge_emaille` |
| Green/Bronze | `dread_vert` | `anneau_bronze_vieilli` |
| Marbled Orange/Silver | `dread_marbre_orange_noir` | `anneau_argent_brosse` |
| Marbled Green/Bronze | `dread_marbre_vert_noir` | `anneau_bronze_vieilli` |
| Red Speckled/Silver | `dread_rouge_mouchete_noir` | `anneau_argent_brosse` |
| Blue Banded/Silver | `dread_bleu_gris_annele_noir` | `anneau_argent_brosse` |
| Marbled/Red | `dread_marbre_gris_noir` | `anneau_rouge_emaille` |

La [revue communautaire des Predlocks](https://forum.predator.illfonic.com/t/the-shader-kings-predlocks-shader-review/20695) est la source documentaire du pack. Ces matières restent des **reconstructions antérieures**, avec `sampled-reconstruction`. Leur association nominative dans un fichier historique ne devient pas une preuve d’albédo officiel. Le tissu et les anneaux sont toujours séparés ; seuls les pigments organiques alimentent le canal dreads lors de l’application complète.

Les dix-huit échantillons utilisent aussi le prélèvement des nuances fines. Lorsqu’aucune couleur supplémentaire assez distincte n’est présente, `pigments` reste vide ; aucun ton n’est ajouté artificiellement pour atteindre un quota.

## Blocages encore présents

| Famille | Noms sans correspondance revue |
|---|---|
| Classic | Pebbles, Lavender, Crimson, Swamp, Bruise |
| Default | Pulse, Seafoam, Brush, Ivy, Cell, Grave |
| Gator | Aquatic, Parched, Moss, Tension |
| Mottle | Marsh, Chestnut, Twilight, Buried, Ash, Grape |
| Raptor | Sand, Algae, Putrid |
| Shatter | Fracture, Lush, Cinnamon, Menace, Bleak |
| Biomask générique | Vanadium, Crimson, Olive, Sage, Apostle, Marine, Obsidian, Platinum, Bronze |
| Alpha | Talus, Radius, Sacrum, Mandible, Scaphoid, Zygomatic, Ulnar, Trochlea, Fissure |
| Samurai | Imperial, Dragon, Ghost, Shadow, Pyre, Wraith, Azure, Honor, Royal |
| City Hunter | Gray |
| Predlocks | Nouvelle teinte Exiled de la mise à jour 2.39, nom non établi |
| Arme | Obsidian |
| Warpaint | Ire, Fury, Rise, Waves, Sun, Erode, Cortex, Retch, Attend |

Les [vidéos des peaux](https://www.youtube.com/watch?v=VwwtSLpZJUA) et [des masques](https://www.youtube.com/watch?v=9NRNOn9vC2I) sont identifiées, mais leurs flux publics ont renvoyé HTTP 403. Les storyboards accessibles des masques contiennent 201 vignettes de 160×90 pixels ; leurs labels sont insuffisamment lisibles pour nommer les teintes. Aucun numéro de swatch ne sert de preuve. Les tentatives n’utilisent ni compte, ni contournement d’accès.

Le forum a été interrogé pour les trente noms de peau initiaux. Quinze réponses comportent un message de limitation, parfois dans un JSON HTTP 200 : elles ne sont pas comptées comme des recherches sans résultat. Les autres résultats sont principalement des notes de mise à jour ou des descriptions. Les décisions détaillées, les sources consultées et la prochaine preuve nécessaire figurent individuellement dans `review-decisions.json` ; le journal d’accès est séparé dans `research-access-ledger.json`.

Trois pistes plausibles ont été écartées explicitement :

- [Feral Predator](https://forum.predator.illfonic.com/t/feral-predator-in-phg/28617/7) propose au conditionnel Alpha/Talus ou Rival/Olive avec Waves/Attend. Ces suggestions ne légendent pas les images d’un autre post.
- [Darth Vader](https://forum.predator.illfonic.com/t/just-noticed-this-darth-vader-easter-egg/20958) décrit une construction envisagée avec Platinum, Buried et Katana/Obsidian, sans nouvelle capture correspondant à cette recette.
- [Aqua Lizard](https://www.reddit.com/r/HuntingGrounds/comments/g9mpb5) donne une recette Gator/Aquatic et Phoenix/Marine, mais son image n’a pas pu être récupérée et inspectée. L’auteur précise en outre que les dreadlocks photographiées étaient restées en Default ; elles ne peuvent pas être nommées Blue Banded/Silver à partir de cette recette.

Enfin, les neuf noms de warpaint désignent des **motifs**, dont la couleur peut être choisie séparément. Ils ne définissent pas neuf valeurs RGB intrinsèques. Le catalogue local de décals indique explicitement que ses 48 dessins sont des créations du projet, sans pixels PHG authentifiés ; ces dessins ne sont pas renommés d’après les motifs officiels.

## Fichiers et reproductibilité

Le fichier runtime additif est `app/game/data/yautjaPhgColorContinuation.json`. Il ne modifie aucun registre partagé, preset, géométrie, texture ni pièce d’équipement. Ses `referenceIds` sont explicites ; aucun rapprochement approximatif entre noms n’est effectué.

Dans `production/yautja-colors-continuation-20261207/phg/` :

- `initial-unresolved.json` fixe le périmètre initial de 86 références.
- `image-selections.json` conserve les URL, SHA-256 et dimensions des neuf images originales, ainsi que les polygones revus.
- `selections/` contient **37 PNG de pixels sélectionnés**, environ **1,94 Mo**. Il n’y a ni redimensionnement ni correction de couleur ; les pixels extérieurs aux sélections sont entièrement transparents avec RGB nul.
- `prepare-selections.py` vérifie les originaux et reproduit exactement ces sélections.
- `build-continuation.py` produit les palettes et `sampling-receipt.json`, en appelant les deux échantillonneurs communs du projet.
- `sampling-receipt.json` relie chaque échantillon à son fichier et son empreinte, aux polygones et à l’original, aux versions des méthodes, ainsi qu’au nombre de pixels opaques admissibles.
- `archive-combinations.json`, `review-decisions.json` et `research-access-ledger.json` conservent les associations historiques et les limites de la recherche.

Les triplets représentent des groupes de pixels calculés par `opaque-pixel-weighted-clusters-v2`. Les nuances fines proviennent de pixels réels sélectionnés par `opaque-perceptual-pigments-v1`, avec une part d’échantillonnage et un maximum de neuf ajouts par échantillon. Tous les résultats gardent `officialColorCertification: false`.

### Vérification en CI, sans réseau ni archives privées

Depuis la racine du dépôt :

```bash
python production/yautja-colors-continuation-20261207/phg/build-continuation.py --check
```

Cette vérification recalcule les 37 sélections publiques et compare exactement JSON et reçu. Pour les matières historiques, elle conserve uniquement des mesures précédemment vérifiées dont le SHA source, les chemins d’archive, les méthodes, les triplets et les nuances correspondent encore au catalogue et au reçu. Elle ne prétend pas rouvrir des ZIP absents de CI. Toute modification d’un échantillonneur impose de reprendre les archives originales.

### Vérification complète avec les originaux disponibles

```bash
python production/yautja-colors-continuation-20261207/phg/prepare-selections.py --originals "$PHG_REFERENCE_DIR" --check
python production/yautja-colors-continuation-20261207/phg/build-continuation.py --archives "$PHG_ARCHIVE_DIR" --check
```

`PHG_REFERENCE_DIR` contient les neuf images portant les noms du manifeste. `PHG_ARCHIVE_DIR` contient les ZIP d’origine. Aucune URL privée n’est nécessaire dans les artefacts versionnés.

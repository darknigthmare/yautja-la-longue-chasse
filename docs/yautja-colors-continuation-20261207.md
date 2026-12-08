# Couleurs Yautja — complément du 7 décembre 2026

Cette continuation part du commit `297ce83574798a775a5f377c96e561e5b09837d6` de la PR #266. Elle étend les pigments disponibles, complète les références documentaires et raccorde le personnage personnel réel au combat du Pit. L’[inventaire calculé](../production/yautja-colors-continuation-20261207/coverage.json) constitue la source des compteurs ; le [bilan de validation](../production/yautja-colors-continuation-20261207/verification.json) précise leur périmètre et les contrôles exécutés.

## Inventaire actualisé

| Indicateur | Première livraison | Après continuation |
| --- | ---: | ---: |
| Palettes sélectionnables | 751 | **844** |
| Échantillons de sources | 1 522 | **3 588** |
| Valeurs hexadécimales distinctes | 3 504 | **23 697** |
| Références documentaires associées à au moins une palette | 237 | **282 sur 350** |
| Références sans correspondance pigmentaire revue | 113 | **68** |

Les 93 nouvelles palettes comprennent **19 palettes PHG** et **74 palettes comics/AvP 2010**. Le catalogue contient désormais **18 697 nuances supplémentaires** en plus de ses triplets. Les 76 personnages, 2 267 pièces, 52 raccords d’emplacement et 163 modèles d’arsenal du projet conservent leurs identités.

Les 27 références comics/AvP initialement sans palette ont reçu des associations. Les 18 associations PHG supplémentaires comprennent six concepts de classes, dont la portée reste limitée aux concepts. Les **68 correspondances encore ouvertes** concernent 29 peaux, 28 biomasks, neuf motifs de warpaint, la nouvelle teinte Exiled non nommée et Obsidian pour les armes. Ces nombres ne sont pas un inventaire de RGB officiels.

## Toutes les pièces existantes contribuent au nuancier

Les 2 267 pièces modulaires possèdent maintenant chacune un prélèvement associé à leur propriétaire. La première livraison ne prélevait que des pièces représentatives de chaque personnage ou collection : cette continuation ajoute les **1 802 pièces restantes**, notamment les membres, les éléments d’armure secondaires et les accessoires. La recherche d’un personnage retrouve donc aussi les couleurs propres à chacune de ses pièces.

Les triplets antérieurs, leurs identifiants et les choix enregistrés sont conservés. Une extension fournit **17 934 nuances supplémentaires** pour les 3 092 sources vérifiées de ce lot : 1 290 sources déjà prélevées et 1 802 nouvelles pièces. Ce nombre compte des occurrences de nuances dans leurs sources ; les mêmes valeurs hexadécimales peuvent apparaître plusieurs fois. Les nouveaux prélèvements PHG et comics complètent encore cet ensemble et sont comptés séparément dans leurs reçus.

Le générateur retient des pixels opaques existants, compare leurs couleurs dans l’espace Lab et limite les doublons visuellement proches. Il conserve jusqu’à neuf nuances supplémentaires par source, en plus du triplet historique. Un détail coloré minoritaire peut ainsi rester accessible au lieu de disparaître derrière une grande surface grise. Ces couleurs sont des prélèvements représentatifs, et non une promesse de conserver chaque pixel différent d’une illustration.

Fichiers concernés : [extension des pigments](../app/game/data/yautjaExtendedPigments.json), [générateur](../scripts/build-yautja-extended-pigments.py), [reçu et empreintes des sources](../production/yautja-colors-continuation-20261207/extended-pigments-receipt.json).

## Choisir une couleur dans le jeu

Dans **Atelier des pièces → Pigments et palettes** :

1. Choisir la pièce destinataire et sa zone principale, secondaire ou d’accent.
2. Rechercher un personnage, une palette ou une teinte et, si nécessaire, filtrer son origine ou sa surface source.
3. Sélectionner la palette. Au-delà de douze prélèvements, **Trouver une pièce source** et **Afficher les 12 prélèvements suivants** permettent de retrouver les autres pièces.
4. Ouvrir **Autres nuances de cette source** pour accéder aux pigments supplémentaires.
5. Appliquer une nuance, les trois couleurs de base d’un prélèvement, ou la palette aux surfaces connues. Enregistrer avec le fonctionnement habituel de l’atelier.

Le nuancier compact des couleurs locales utilise le même catalogue et les mêmes nuances supplémentaires. L’origine d’une couleur ne limite pas sa destination : un pigment prélevé sur de la peau peut peindre un masque ou un équipement. Les exceptions locales, les matières sélectionnées et la sauvegarde conservent leurs règles existantes.

Le registre **Références et teintes à compléter** affiche maintenant le motif documenté de chaque résolution de cette continuation. Une association partielle indique les surfaces réellement couvertes. Une image éditoriale, une peinture corporelle ou un détail d’œil peut fournir une nuance générale sans devenir une couleur de peau par défaut.

## Références PHG, comics et autres jeux

Deux catalogues additifs conservent les nouveaux prélèvements, leurs sources et leur portée :

- [Compléments PHG](../app/game/data/yautjaPhgColorContinuation.json) : combinaisons historiques de dreadlocks et de bagues identifiées dans les archives, captures nommées retrouvées, concepts attribués des six classes de base. Les concepts restent désignés comme tels ; ils ne certifient pas le shader final par défaut du jeu.
- [Compléments comics et AvP 2010](../app/game/data/yautjaExpandedUniverseColorContinuation.json) : éditions de biomasks existantes et régions d’illustrations ou de captures attribuées. Les surfaces sont prélevées séparément lorsque l’image permet de les reconnaître.

Les rapports [PHG](phg-color-continuation-20261207.md) et [univers étendu](expanded-universe-color-continuation-20261207.md) donnent les listes complètes, les canaux couverts et les limites de chaque référence.

Les détails de sélection, les rectangles ou polygones, les URL, les dimensions et les SHA-256 sont conservés dans les dossiers [PHG](../production/yautja-colors-continuation-20261207/phg) et [univers étendu](../production/yautja-colors-continuation-20261207/expanded-universe). Les petites régions de référence permettent de reproduire les couleurs sans incorporer les planches complètes dans le nuancier.

Les noms proches ne sont pas fusionnés : les éditions de Djinn et les différentes identités Stalker gardent leurs associations. Les décors, interfaces, espaces entre dreadlocks et parties étrangères au personnage sont exclus des régions revues. Les effets d’éclairage et les choix du coloriste restent ceux de l’image source ; ils ne permettent pas de déduire une valeur RGB officielle indépendante de son rendu.

Les nouveaux champs sont intégrés dans [hunterColorCatalog.ts](../app/game/hunterColorCatalog.ts). Les anciens catalogues `yautjaColorLibrary.json`, `yautjaArchiveColorPalettes.json`, `yautjaArsenalColorPalettes.json`, les liens et le registre initiaux restent inchangés.

## Le personnage personnel dans le Pit

Le combattant personnel utilisait auparavant un rendu fixe dérivé du Jungle Hunter. Le Pit construit désormais son apparence à partir des **pièces réellement sélectionnées**, de sa morphologie, de son masque, de ses dreads, de son armure et de ses équipements. Les variantes modulaires, les pièces greffées, les accessoires retirés, les couleurs communes et les exceptions locales suivent les mêmes règles que leur rendu de chasse.

Le chargement est atomique : une nouvelle sélection ne devient prête qu’après le chargement de toutes ses sources nécessaires. Une ancienne requête ne peut pas remplacer une apparence choisie ensuite. Si une pièce échoue, le duel conserve la sélection et met son chronomètre en pause ; **Réessayer mon apparence** relance la source manquante.

La taille et le contact avec le sol reposent sur les pixels utiles du corps et des pieds. Une couronne, une queue ou une arme longue ne réduit pas artificiellement tout le personnage. Le rendu conserve les dimensions natives des pièces et les matrices du rig commun. Les images natives neutres et recolorées passent par le même placement pour garder les mêmes contours transparents après rotation.

Le personnage personnel est également conservé pendant les conclusions. L’adaptateur utilise un clone de présentation pour éviter de superposer une pose KO ou une garde résiduelle à la chorégraphie de conclusion ; il ne modifie ni la santé réelle ni le résultat du combat. Les couleurs de plasma, de camouflage et d’affichage conservent leurs réglages dédiés.

Les marques et motifs natifs restent limités aux surfaces disposant déjà de coordonnées connues. Les dessins modulaires ne reçoivent pas de projection UV inventée. Les lumières incorporées dans une image modulaire restent celles de cette image lorsqu’elle ne fournit pas de points d’émission distincts.

Le profil de combat du slot personnel, ses techniques et les règles de replay ne sont pas transformés en profils propres à chaque apparence. Cette modification porte sur la présentation du personnage et de ses couleurs.

Fichiers principaux : [plan des pièces](../app/game/pitPersonalFighterArt.ts), [rendu](../app/game/pitPersonalFighterRenderingV147.ts), [motifs et marques](../app/game/pitPersonalFighterDecorations.ts), [raccord au Pit](../app/game/PitCanvas.tsx), [conclusions](../app/game/pitFinisherRenderingV80.ts).

## Vérification et reproduction

La passe locale finale réussit **202 tests Node dans 24 fichiers**, sans test ignoré, ainsi que **neuf tests Python**. Les 47 tests du Pit sont inclus dans les 202, et non comptés deux fois. Le nuancier passe **17 scénarios Chromium**, le Pit **quatre scénarios**, dont six configurations de conclusion à l’intérieur du contrôle de pixels. Le contrôle TypeScript ciblé porte sur neuf fichiers TS/TSX, avec zéro diagnostic et des sources stables ; il ne remplace pas un contrôle global de l’application.

Les tests de pigments vérifient notamment qu’un petit détail coloré reste prélevable, que les bords transparents ne fournissent pas de fausses nuances, qu’une case d’atlas n’emprunte pas les pixels de sa voisine, et que chaque nuance supplémentaire est présente dans les pixels opaques de sa source.

Le navigateur du nuancier exerce les composants de production et le sérialiseur de sauvegarde sur une fixture isolée. Il couvre la recherche, la pagination des sources, les nuances supplémentaires, les nouveaux pigments PHG et comics, les autres jeux, les exceptions locales, le rechargement, le clavier et la largeur de 390 pixels.

Le contrôle du Pit comprend les 76 variantes dans huit configurations de pose et d’orientation, des comparaisons de pixels sur deux variantes modulaires et les morphologies natives Classic/Feral, les six configurations de conclusion, puis le véritable écran de sélection et de combat. Il injecte volontairement l’échec d’une image pour vérifier la pause et le réessai. Cette erreur réseau attendue apparaît dans son journal ; aucune erreur JavaScript ou ressource inattendue manquante n’est acceptée.

Commandes de reproduction des données :

```bash
python -m unittest discover -s tests -p test_yautja_extended_pigments.py -v
python scripts/build-yautja-extended-pigments.py --check --verify-local
python scripts/build-yautja-expanded-universe-colors.py --check
python production/yautja-colors-continuation-20261207/phg/build-continuation.py --check
node scripts/audit-yautja-color-coverage.mjs --check
```

Les contrôles CI utilisent Pillow 13.0.0, numpy 2.3.5 et le verrou npm du dépôt. Le contrôle par défaut des références reproduit les prélèvements depuis les régions conservées. Les originaux et archives vérifiés lors de la production gardent leurs empreintes ; une CI sans ces originaux ne prétend pas les télécharger ou les revérifier. Les options de vérification des originaux sont décrites par chaque générateur.

Le [workflow dédié](../.github/workflows/yautja-universal-colors.yml) exécute les tests de sauvegarde, de nuancier, de pigments et de rendu, puis les contrôles Chromium. Il charge la liste exacte des images de l’arène nécessaires à la fixture et conserve les rapports et captures comme artefact.

## Limites de cette livraison

Les valeurs hexadécimales dépendent de la source prélevée : sprite du projet, reconstruction, capture sous un éclairage donné ou illustration. Les étiquettes de provenance restent visibles. Le catalogue ne revendique ni des RGB officiels ni l’exhaustivité de toute la franchise.

Les références PHG dont le nom n’a pas encore été relié à des pixels identifiés restent signalées. Certaines couleurs peuvent déjà exister dans les 156 prélèvements des archives numérotées, sans correspondance de nom vérifiée. Le registre ne les compte pas comme résolues par simple ressemblance.

Le transfert de pigments n’active pas les textures corporelles V120 absentes et ne découpe pas automatiquement un bitmap en nouveaux organes ou matériaux. Les zones de recoloration suivent les ombres et détails clairs des sprites. Le bilan de validation distingue les contrôles ciblés d’un build complet ou d’un parcours intégral de campagne.

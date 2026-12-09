# Capture Jaw — kit natif de module véhicule

**État : `vehicle-integration-pending`.** Quatre pièces RGBA séparées sont livrées. Le module n’est pas enregistré comme arme en main et n’est pas jouable dans le moteur. Le gameplay joint est une proposition de conception paramétrée, pas une fonctionnalité exécutée ou une caractéristique officielle de NECA.

## Contenu autonome

- `index.html` : lecteur autonome utilisable en `file://`, maître entier, assemblage des quatre PNG, pièces écartées et repères de placement ; aucune requête réseau ni simulation mécanique.
- `master.png` : copie binaire de la génération du parent, 724 × 2172, sans modification.
- `parts/left-jaw.png`, `parts/right-jaw.png`, `parts/root.png`, `parts/rear-rod.png` : quatre découpes natives, sans redimensionnement, recoloration, miroir ou pixels inventés.
- `manifest.json` : dimensions, régions d’origine, pivots de placement, empreintes et statut.
- `recomposed.png` : recomposition des quatre PNG à leurs coordonnées d’origine.
- `qa/rgba-verification.json` : comparaison indépendante des PNG décodés avec le maître.
- `qa/cut-sheet.png` : planche de contrôle, avec un même facteur d’aperçu pour les six panneaux. Elle ne remplace jamais le maître ou une pièce.
- `cut-regions.json`, `build.py` : régions inspectées et extraction reproductible.
- `GAMEPLAY.md`, `gameplay.json` : proposition de comportement et critères d’acceptation.
- `integration-audit.json` : points d’entrée de code consultés et raccordements manquants.

Tous les chemins de ressources du manifeste sont relatifs à ce dossier. Il peut être copié tel quel dans l’archive de livraison. Les URL de référence et le chemin historique d’origine sont des informations de provenance ; ils ne sont pas nécessaires pour ouvrir les PNG.

## Placement et réassemblage

`sourceScale: 1` signifie qu’un pixel de pièce correspond à un pixel du maître. Pour chaque pièce, dessiner le PNG sans changement d’échelle en `(sourceRect.x, sourceRect.y)` sur un canevas transparent de 724 × 2172. Le champ `sourceBounds` répète cette région pour les lecteurs qui utilisent cette convention. `localPivot` est le pivot du maître moins l’origine de la découpe.

Les quatre joints restent `fixed`. Les pivots indiquent uniquement des repères de placement dans l’image. Leur présence ne certifie pas une charnière et ne suffit pas pour produire une ouverture mécanique complète. Les mots gauche et droite décrivent les côtés de la vue du maître. Le support rouge et la tige sont inclus ; ni le châssis du véhicule, ni son socket, ni les surfaces cachées ne sont dessinés.

Le maître contient quelques franges d’alpha très faible éloignées de la silhouette principale. Elles sont conservées et peuvent agrandir les rectangles de découpe. Il ne faut pas utiliser ces rectangles comme collisions ou dimensions physiques. `bounds` utilise le seuil alpha ≥ 128 pour le repérage de la silhouette, tandis que les pièces gardent chaque pixel d’alpha > 0.

## Preuve technique

La génération d’origine et `master.png` ont le SHA-256 `2693135e11fba1b18cbdde53f80ff5c7481cd01a437b6a6ba25e261124a619f6`.

Les quatre pièces réassemblent **555 292 pixels visibles**, chacun attribué une seule fois. L’erreur maximale de chaque valeur alpha est **0** ; l’erreur maximale des canaux de couleur visibles est **0**. Aucun pixel visible n’est ajouté, perdu ou altéré.

Le contrôle RGBA complet distingue les couleurs invisibles : 950 pixels ayant alpha = 0 contiennent dans le maître un résidu RGB de valeur maximale 5. Une composition alpha normale les remet à zéro. Le rapport indique donc honnêtement `allRgbaPixelsEqual: false`, tout en confirmant l’identité de chaque alpha et de chaque canal visible. Le PNG original est conservé octet pour octet ; aucun résidu invisible n’est effacé dans `master.png`.

Une recomposition exacte prouve la découpe, pas la fidélité artistique 1:1 à la figurine. Les différences de texture et l’interprétation des reliefs de la racine restent consignées dans la recherche du 8 décembre. Le statut demeure `generated-unvalidated` ; aucune validation artistique humaine n’est revendiquée.

## Reproduire le contrôle

Avec Python et Pillow disponibles, depuis ce dossier :

```bash
python build.py --check
```

Le contrôle reconstruit en mémoire et compare les sorties sans écrire. `python build.py` réécrit uniquement les sorties de ce dossier ; il n’écrit jamais dans `master.png`, `spec.json`, le catalogue, les profils d’armes ou le renderer. La version utilisée est enregistrée dans le rapport. Aucun téléchargement ni appel génératif n’est effectué.

## Raccordement encore nécessaire

Les données de mobilité décrivent Blade Fighter K-93 et Viper, mais leurs fiches sont actuellement `catalogue-only`. Le module d’armes du chasseur ne propose aucun ancrage véhicule. Le lecteur d’assemblages V34 reste `review-only`, `playable: false`, et ne contient pas d’assemblage Blade Fighter. Ces constats sont documentés avec les chemins et empreintes des fichiers dans `integration-audit.json`.

Une intégration ultérieure devra établir un châssis visible, un socket avant, l’échelle dans la scène, une collision indépendante du sprite, le propriétaire de la cible capturée, les entrées, la sauvegarde et les états d’animation. Aucun raccourci par un ancrage `hand-grip` ou un objet invisible n’est prévu.

Référence principale : [NECA, Blade Fighter et emballage](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-blade-fighter-vehicle-and-packaging). Le plan et les photos établissent l’identité du module ; les dimensions du jouet ne sont pas des dimensions canoniques de véhicule.

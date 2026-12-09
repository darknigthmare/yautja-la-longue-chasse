# Predator (1987) — poses d’eau et premières séries dessinées

## Sources et portée

Les PNG de ce lot ont été produits avec le générateur d’images intégré le 6 décembre 2026. Les fichiers de `assets/` sont copiés sans modification depuis les sorties natives. Les prompts exacts, références, empreintes et limites sont dans les JSON de `art-source/`. Les rectangles d’atlas et points d’appui sont décrits dans `src/art-sequences.json`; le moteur lit ces rectangles à l’affichage, sans créer de recadrages raster dérivés.

Les images restent des candidats artistiques. `humanValidated` et `canonical1to1Validated` sont faux. Des photos de costume et quelques moments de film ne constituent pas une capture de mouvement complète.

## Les quatre ressources

| PNG | Références inspectées | Raccord | Portée |
|---|---|---|---|
| [dutch-combat-walk-sheet](../assets/dutch-combat-walk-sheet.png) | [085](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-085.jpg), [180](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-180.jpg), sprite de mission existant | H02–H05, seulement quand le costume sélectionné est `dutch-combat` et que la position change réellement | Huit poses dessinées dans une image native 1774 × 887; cycle de marche reconstitué |
| [dutch-river-swim-sheet](../assets/dutch-river-swim-sheet.png) | [491](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-491.jpg), [493](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-493.jpg), sprite mouillé existant | H13, première étape, avant la sortie d’eau | Quatre poses de bras dans une image native 1536 × 1024; tête et épaules au-dessus de l’eau |
| [dutch-waterfall-fall](../assets/dutch-waterfall-fall.png) | [488](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-488.jpg) | Insert de trois secondes après H12 | Une pose de chute déplacée dans le décor; aucun cycle articulé de chute déclaré |
| [dutch-bank-crawl](../assets/dutch-bank-crawl.png) | [496](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-496.jpg) | H13, deuxième étape, avant la boue | Une pose basse avec les mains en appui; déplacement d’une image fixe |

Les cadrages film supplémentaires 115 et 185 ont été inspectés pour la continuité de tenue. Ils ne sont pas présentés comme des images d’entrée du générateur lorsqu’ils n’ont pas été fournis à l’appel.

## Contrat de lecture des atlas

Chaque série possède une image source, un sprite de repos auquel elle est liée, un mouvement, une distance de cycle, une hauteur commune de référence et une liste de rectangles/ancres en pixels natifs. La marche utilise huit cellules et une distance de cycle de 210 unités du monde. La nage utilise quatre cellules et 160 unités. Ces distances règlent l’adaptation au déplacement du jeu; elles ne mesurent pas la vitesse des acteurs dans le film.

La phase avance avec la distance réellement parcourue. Une touche tenue contre une limite, deux directions opposées, une capture, une cabine, une cinématique ou un menu ne font pas marcher le personnage sur place. Au repos, la marche revient à l’image fixe. La nage garde son premier état au niveau de l’eau et ne remet pas Dutch debout dans le bassin. Une image manquante ou une définition invalide conserve le repli existant.

Les variantes de costume restent séparées. Ce lot n’ajoute pas automatiquement une marche au Dutch civil, au Dutch boueux, au Hunter, aux compagnons ou aux ennemis. Le miroir horizontal reste une transformation d’affichage; ce n’est pas une vue opposée dessinée.

## Revue indépendante des images natives

La seconde revue n’a trouvé aucun pixel solide (alpha ≥ 128) touchant le bord extérieur des cinq ressources examinées, en incluant le trio porté du sous-lot voisin. Pour les cellules de marche, la marge solide minimale est de 30–32 pixels. Les quatre cellules de nage ont respectivement au moins 5, 15, 33 et 47 pixels de marge. La chute garde 20 pixels et la pose de berge 8 pixels.

La première proposition de marche n’avait que 2–6 pixels de marge solide. Elle est conservée hors manifeste dans [l’étude native](../art-source/archived-studies/dutch-combat-walk-sheet-framing-study.png), avec son prompt et son évaluation. Le générateur a produit une seconde image avec davantage d’espace entre les silhouettes. Aucun recadrage ou remplissage de pixels par script n’a été utilisé.

### Réserves visuelles observées

- **Marche :** les paires de cellules 1/5, 2/6 et 3/7 ont des silhouettes proches. Elles ne sont pas des copies identiques, mais l’alternance complète des deux jambes reste à affiner et à valider artistiquement.
- **Nage :** les quatre mouvements de bras se distinguent clairement. Le masque d’eau du moteur est nécessaire pour cacher le bas du torse et les parties immergées; l’atlas affiché seul n’est pas la vue finale de la scène.
- **Chute :** l’asymétrie des bras et jambes correspond au plan 488. Visage, détails du gilet et projection complète restent reconstitués.
- **Berge :** le sprite relève davantage la tête et le torse que le plan 496. Les jambes et la vue latérale sont extrapolées. Les mains doivent être examinées contre la berge rendue.
- **Échelle et cadence :** les points d’appui sont mesurés indépendamment, sans modifier les images. Le cycle demeure une adaptation de jeu; le bon fonctionnement du lecteur ne prouve pas une fidélité image par image.

Les captures et actions réellement exécutées sont consignées séparément sous `../../qa/continuation-20261206/`. Ce document explique les références et décisions de production; il ne remplace pas le reçu de vérification du build final.

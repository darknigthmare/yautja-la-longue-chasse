# Revue visuelle du lot 08 — références et composants

Date : 4 décembre 2026. Revue des PNG natifs sans retouche logicielle, après comparaison aux photographies locales citées dans les fiches de production.

## Trois visuels éligibles

| Visuel | Usage retenu | Constat visuel | Limites |
|---|---|---|---|
| Warrior — fléau NECA, révision 2 | Nouveau modèle de fléau dans la famille de mêlée existante | Une tête principale à pointes, quatre éléments intermédiaires, liaisons argentées et manche cuivre/gris complet. L’ordre des éléments, la courbe descendante et la poignée pendante reprennent l’arrangement photographié. | Reliefs, grain métallique, épaisseurs des pointes et liaisons réinterprétés. La photographie ne fournit ni mesures ni face opposée. Aucune certification 1:1. |
| Feral — moitié à lame du combistick NECA | Vue alternative du groupe feral-combistick existant, composant incomplet | Une seule moitié longue : pointe irrégulière argentée, saillies asymétriques, tige sombre, courte prise cuivre et colliers métalliques. Le voisin à tête émoussée n’a pas été ajouté. | Ce PNG ne représente pas un combistick assemblé. Ne pas le nommer « état déployé complet », en faire une nouvelle arme ou le substituer au visuel principal replié. Texture et courbes ne sont pas strictement identiques à la photo. |
| City Hunter — main alternative ouverte, révision 2 | Aperçu de la pièce de personnalisation existante | Cinq extrémités griffues indépendantes : un pouce et quatre doigts. Quatre plots métalliques aux articulations, peau orange/noire et manchette courte complète. | L’édition a légèrement réarrangé les doigts. Pose et détails restent réinterprétés. Côté anatomique, verso, raccord au poignet et échelle du rig non validés. Ne pas appliquer automatiquement cette main au corps. |

## Fichiers et contrôle de conservation

| ID | Dimensions natives | SHA-256 |
|---|---:|---|
| warrior-flail-neca-r2 | 1024 × 1536 | 846b8ddf9666095857c50bf7904d7ad64be01ee76745afb3546cb35aac6c840c |
| feral-combistick-blade-half-neca | 724 × 2172 | b581881cbe5c036462e6276096f67f8a54796a5242157ad562422bc43d26029b |
| city-hand-open-r2 | 1199 × 1312 | dfe6c51bcbd0efed315b6d037735783cb80153e27367e1ed0b6fe7f46e353cd9 |

Les trois PNG sont RGBA avec un canal alpha effectivement transparent. Les bornes calculées sur tous les pixels alpha non nuls incluent de très faibles franges ; les fiches fournissent aussi les bornes alpha ≥ 128 pour le cadrage d’aperçu. Les couleurs RGB situées sous un alpha nul peuvent apparaître dans un visualiseur qui expose ces canaux : elles ne constituent pas un fond visible dans un rendu qui respecte l’alpha. Pour le fléau, plusieurs pixels gris du halo apparent contrôlés ont précisément alpha = 0.

Les PNG natifs n’ont été ni redimensionnés, ni détourés, ni repeints par script. Les deux armes ont été copiées sans modification dans public/assets/produced-arsenal. La main corrigée reste disponible à son chemin natif pour le raccord par l’agent chargé de la personnalisation.

Les trois blobs GitHub ont été créés seuls, sans branche, commit ou PR modifié par cette revue. Leurs empreintes correspondent exactement aux empreintes Git locales attendues ; voir ../produced-arsenal/lot08-weapon-blob-receipts.json.

## Résultats exclus et historique

- La première reprise de la main City a produit six doigts. Ce PNG est conservé comme production rejetée, exclu de la publication et de l’aperçu utilisateur. Une seule correction anatomique ultérieure a produit la révision 2 à cinq doigts.
- La tête City découverte a de nouveau été bloquée à la sortie, catégorie « other », lors de la reprise unique du prompt historique exact. Aucune nouvelle tête produite.
- L’épée Hornhead révision 2 a de nouveau été bloquée à l’entrée, catégorie « violence », lors de la reprise unique du prompt historique exact. L’ancienne épée est conservée.
- Alpha Sickle PHG n’a pas été produit : la référence locale exploitable concernait l’accessoire NECA déjà représenté par alpha-hook. Aucune source image suffisamment précise n’a établi une nouvelle pièce PHG distincte à produire.

Les prompts exacts, références, erreurs et revues sont conservés dans additional-component-retries-review.json, city-hand-open-r2-review.json et ../produced-arsenal/lot08-generated-review.json.

## Vérification ponctuelle du catalogue antérieur

Cette vérification porte sur quatre exemples, pas sur l’intégralité du catalogue.

- **Hornhead Champion Sword** : l’ancienne génération possède six petits creux arrondis réguliers, alors que la photographie NECA permet d’en résoudre cinq, les derniers beaucoup plus discrets. Les grandes découpes au talon sont distinctes et ne doivent pas être corrigées avec ces petites dentelures. Une frange claire apparente dans le visualiseur se trouve majoritairement sous un alpha de 1 ou 2 aux lignes contrôlées ; ce constat ne justifie pas un détourage supplémentaire.
- **Alpha Hook** : le crochet osseux en C et la poignée sombre correspondent à la famille visuelle de l’accessoire NECA. La texture fossile est plus détaillée que la petite photographie. Cet asset ne prouve pas l’existence d’une deuxième faucille PHG manquante.
- **Feral Spear Gun** : le dispositif étroit à rails multiples reprend une projection photographique presque frontale. Une rotation 2D ne donne pas une véritable autre face ou un profil latéral mesuré.
- **City Net Launcher révision 2** : le petit appendice sous le boîtier est mieux placé vers la moitié avant, mais nervures, colliers et bouche restent partiellement reconstruits. La correction locale ne valide pas toute la géométrie 1:1.

## Sources de conception

- Warrior NECA : https://necaonline.com/2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/ ; photographie locale lot06/warrior-Warrior-Predator-scaled.jpg.
- Feral NECA : https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator ; photographie locale lot03/feral-ultimate-neca-view1.jpg.
- City Hunter NECA : https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter ; photographie locale lot02/city-neca-accessories.jpg.
- Hornhead NECA : https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1 ; photographie locale lot04/hornhead-neca-viewfront.jpg.

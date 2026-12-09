# Filets vestimentaires indépendants — 7 décembre 2026

Quatre demandes distinctes au générateur intégré `image_gen.imagegen` ont produit **16 panneaux natifs ajourés**. Les images du torse et des membres sont des vêtements vides ; aucune peau ne remplit les losanges. Les prompts exacts et les reçus de chaque sortie sont conservés dans ce dossier. Le master de chaque planche se trouve sous `production/user-variants-series03/generated/*-net-20261207b.png`.

| Personnage | Panneaux ajoutés | Zones |
| --- | ---: | --- |
| Couronne osseuse, sujet 20 | 5 | Torse, deux bras supérieurs, deux cuisses |
| Trophées dorés et cape rouge, sujet 35 | 3 | Torse et deux cuisses |
| Hybride xéno, sujet 36 | 3 | Torse et deux bras supérieurs |
| Guerrier vert à hache, sujet 29 | 5 | Torse, deux bras supérieurs, deux cuisses |

La demande pour la couronne osseuse reprend un manque précédemment refusé, à la suite de la nouvelle instruction explicite de l’utilisateur. Le reçu historique reste inchangé. Les quatre demandes de ce complément ont produit une sortie ; aucun autre moteur n’a été utilisé.

## Extraction et articulation

Les layouts déclarent les crops natifs, leur `sourceFile`, leur placement et leur rotation. Le traitement se limite au nettoyage alpha déjà utilisé par le projet (alpha inférieur à 16 mis à zéro, supérieur à 240 rendu opaque), au recadrage des composantes et au placement uniforme. Les cordons ne sont ni redessinés ni remplacés par des motifs procéduraux.

Les nouveaux slots `torso-net`, `upper-arm-net-back`, `upper-arm-net-front`, `thigh-net-back` et `thigh-net-front` suivent respectivement le torse, les deux bras supérieurs et les deux cuisses. Ils se trouvent au-dessus de leur segment corporel et sous les armures. Chaque panneau peut être retiré, remplacé et sauvegardé indépendamment. Les panneaux ne couvrent que les zones visibles attestées ; aucune maille de mollet n’est inventée sous les jambières.

Le [relevé de registration](registration-proof.json) mesure les ouvertures totalement transparentes à l’intérieur de chaque pièce, les proportions avant rotation et les placements finaux. Les images `*-alpha-review.png` montrent le nettoyage technique ; `*-registration-review.png` montrent les pièces exportées sur le corps, sans les autres équipements. Il s’agit de composites de vérification des vrais pixels, pas de nouvelles illustrations.

## Conservation des productions existantes

Pour les sujets 20, 35 et 36, les **91 enregistrements de pièces déjà admis**, leurs **98 fichiers PNG de segments, équipements et armes** et leurs **sept modèles d’armes** sont inchangés. Les aperçus assemblés `full.png` sont recalculés pour inclure les filets, et les listes de défauts reçoivent uniquement les nouvelles pièces. Les 45 segments corporels de ces trois sujets reconstituent toujours les bases avec une erreur RGBA maximale de zéro.

Pour le guerrier à la hache, le point de comparaison est l’export antérieur effectué dans cette même continuation : les 15 segments, les 14 équipements et la hache restent identiques après ajout des cinq panneaux. Ce contrôle ne prétend pas qu’ils existaient dans le commit publié précédent.

## Limites de fidélité

Ces vêtements sont des adaptations générées à partir des références, avec densité des mailles, épaisseur des cordons et bordures interprétées. Les petits panneaux de bras couvrent les zones exposées, sans constituer une manche complète cachée sous les armures. Le filet qui faisait déjà partie du plastron du sujet 35 demeure groupé avec ce plastron ; les nouveaux panneaux sont indépendants. Les grandes côtes biologiques de l’hybride xéno restent sur son corps.

Statut : **`generated-unvalidated` ; fidélité 1:1 non certifiée**. La revue des poses et des sauvegardes se trouve dans le rapport navigateur de la continuation, après agrégation.

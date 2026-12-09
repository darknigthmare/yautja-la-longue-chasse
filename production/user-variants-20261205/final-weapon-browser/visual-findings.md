# Revue visuelle du premier passage équipé

Le passage navigateur est techniquement réussi : sélection, chargement, décodage et source native exacte. La revue des captures trouve toutefois un **défaut d’attache à corriger**.

Les cinq captures DOM vers la droite et les dix captures Homeworld dans les deux sens ont été inspectées. Les bouches et orientations des modèles natifs sont cohérentes. Sur ref02 et ref10, les supports historiques sont ajoutés aux supports déjà présents dans les images natives ; ils passent devant le visage, et les canons dépassent le haut de la prévisualisation DOM. Sur ref12, les deux assemblages flottent au-dessus ou à côté de la couronne.

Tous les pivots de montage natifs sont actuellement envoyés au point `(170,32)`. Les points historiques du rig sont `(151,32)` pour la tête de canon et `(100,110)` pour son montage d’épaule. Un assemblage natif comprenant déjà son bras doit recevoir un raccord adapté, sans les supports historiques supplémentaires.

`runtime_review` prend en charge le correctif partagé de rendu, bouche et visée. Une nouvelle exécution ciblée doit suivre ce correctif. Ce constat est distinct du résultat PASS des assertions de chargement du premier passage.

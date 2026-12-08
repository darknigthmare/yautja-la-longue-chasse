# Continuation NECA — Renegade et Golden Angel

Date : 7 décembre 2026.

Ce lot contient **trois masters complets et douze pièces natives**, préparés dans `next-wave-spec-second.json` et dans les trois fichiers individuels sous `specs/`. Les sorties de contrôle sont isolées dans `qa/next-wave-second/`. Le catalogue et le `spec.json` centraux ne sont pas modifiés par cette étape.

| Modèle | Pièces | Liaison gameplay | Prise en pixels du master | Articulation interne |
| --- | ---: | --- | --- | --- |
| Renegade Battle Blade, NECA TRU 2015 | 5 | `polearm` | (810, 296) | Toutes fixes |
| Renegade rifle, NECA TRU 2015 | 4 | `rifle` | (277, 611) ; bouche (1726, 343) | Toutes fixes |
| Golden Angel Smart Disc ouvert, NECA Ultimate | 3 | `smart-disc` | (769, 507) | Toutes fixes |

## Choix de découpe et références

La Battle Blade comporte le corps brun, la hampe annelée, la fourche opposée, la grande lame courbe et la pointe axiale. La [photo 044](https://www.toyark.com/wp-content/uploads/2015/08/TRU-Alien-vs-Predaator-Exclusive-044-scaled.jpg) montre une prise à deux mains, dont une sur le tube annelé retenu comme ancrage de jeu. La [photo 039](https://www.toyark.com/wp-content/uploads/2015/08/TRU-Alien-vs-Predaator-Exclusive-039-scaled.jpg) documente aussi une prise plus proche de la grande lame. Aucun coulissement ni démontage des arêtes n’est établi par ces photographies.

Le fusil est séparé en corps avec plaque supérieure et détente, poignée arrière complète, grande boucle inférieure et bloc avant. La [photo 046](https://www.toyark.com/wp-content/uploads/2015/08/TRU-Alien-vs-Predaator-Exclusive-046-scaled.jpg) et la photo 039 documentent sa silhouette brune et argentée. La boucle et les reliefs avant restent fixes ; aucune alimentation amovible ou cinématique de chargeur n’est créée. Le bloc avant reçoit le point de bouche utilisé par le rendu du projectile.

Le disque utilise le **master V2**, avec quatre ajours du moyeu et les ajours propres à chaque demi-couronne. Les [photos 034, ouverte](https://www.toyark.com/wp-content/uploads/2019/01/Elder-The-Golden-Angel-Predator-NECA-034.jpg) et [035, fermée](https://www.toyark.com/wp-content/uploads/2019/01/Elder-The-Golden-Angel-Predator-NECA-035.jpg) montrent deux accessoires distincts. Elles ne démontrent pas le chemin d’un mécanisme continu. Le moyeu et les deux demi-couronnes sont donc extractibles et examinables séparément, sans annoncer un repli animé validé. Les pivots de référence des demi-couronnes sont placés sur les reliefs circulaires visibles en (591, 425) et (950, 438).

## Vérification

- Les trois PNG sources sont identiques, octet pour octet, aux résultats de génération conservés ; aucune mise à l’échelle ni suppression de pixels alpha faible.
- Les douze pièces utilisent les coordonnées du même master et une unité égale à un pixel natif. Une reconstruction indépendante vérifie chaque pixel visible attribué exactement une fois, avec erreur maximale nulle sur l’alpha et les canaux RGB visibles.
- Chaque pièce possède une seule composante d’au moins huit pixels avec alpha ≥ 128 et connexité à huit voisins. Les douze pivots tombent sur leurs pièces visibles, avec alpha 252 ou 253.
- Les petites portions initialement laissées dans le corps au bord de la lame, de la garde et du disque ont été rattachées à leur pièce contiguë. La poignée du fusil conserve toute sa partie argentée et sa base brune.
- Dix sondes du disque, dont ses quatre ouvertures centrales, ont un alpha nul. Le brun visible dans certains aperçus provient de la couleur RGB sous alpha nul ; il n’a pas été effacé ni seuillé.
- La compilation isolée et son `--check` sont reproductibles : **3 kits / 12 pièces**. Voir `qa/next-wave-second/build-check.log`, `verification.json` et `native-review.json`.

Les statuts restent `generated-unvalidated` et `not-certified-1-to-1`. Les photographies ne sont pas des vues orthographiques calibrées : ni dimensions physiques, ni faces opposées, ni surfaces cachées ne sont certifiées. Les placements sur le chasseur restent des placements de travail. Cette preuve native ne constitue pas à elle seule une recette du gameplay ou de l’intégration au catalogue central.

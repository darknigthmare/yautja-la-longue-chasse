# Collision physique des projectiles Isles V283

## Reproduction avant correction

`repro-native-short-segment.test.mjs` utilise la carte livrée `islesMapTestV1.json`, son parseur et le callback `lineOfSightFreeV1` que la scène fournissait à l’équipement. `before.log/json` conserve **un contrôle réussi et quatre échecs attendus**, avec sources stables.

Le mur réel est la colonne `[20,34]`, de 5 mètres de haut et de 2 mètres de côté. Le callback laisse passer un segment horizontal de `(39,9 ; 1,35 ; 69)` à `(40,2 ; 1,35 ; 69)`, une descente verticale de 0,2 m à travers le sol voisin, et une diagonale de 4,24 cm qui entre puis ressort du coin du mur avec deux extrémités libres.

La reproduction lance aussi le vrai projectile City PHG, avec le pas de scène `1/60 s`. Une munition est payée (8 → 7), puis le projectile est conservé à `x=40,325`, `y≈1,349`, à l’intérieur du mur. Sa vitesse native de 1 020 px/s donne un déplacement horizontal de 0,425 m, inférieur au pas d’échantillonnage de l’ancien callback.

## Correction ciblée

Le nouveau `islesProjectileSegmentClearV283(map, from, to)` parcourt exactement chaque colonne traversée en X/Z, et compare l’altitude du segment à la hauteur physique de cette colonne. La convention de parcours est celle déjà utilisée par le traceur vocal natif ; la collision travaille directement à la hauteur du projectile.

Les buissons, roseaux et cultures laissent passer au-dessus de leur sol réel ; le relief sous ces plantes reste solide. La surface de l’eau laisse passer jusqu’à son fond natif. Les murs, arbres et autres colonnes physiques gardent leur hauteur. Une tangence exacte à un coin n’ajoute aucune épaisseur. Les cartes chargées à la demande passent par leur provider, une lecture par colonne. Le travail est borné et un reste non examiné est bloqué.

La fonction est pure et trace le centre du projectile, conformément au contrat existant. Les contacts avec les cibles, paiements, impacts, ramassages et états de vol restent possédés par l’équipement. Les fonctions de vision IA et de filtrage acoustique conservent leurs sources existantes. Le raccord de scène appartient au chantier principal.

## Vérification après correction

- `after.log/json` : **9 cas réussis sur 9**, dont le même tir City payé contre le mur natif, son passage au-dessus du mur, les segments verticaux/obliques, l’eau, la végétation, le sol relevé et le provider de carte ; sources stables.
- `lint.log/json` : les deux nouveaux fichiers passent ESLint.
- `types-targeted.log/json` : programme TypeScript strict limité au helper et à son import `islesMapV1` ; zéro diagnostic, sortie réussie. Ce reçu ne représente pas le typage de toute la scène.

La commande de régression normale est :

```bash
node --test tests/isles-projectile-collision-v283.test.mjs
```

La reproduction placée dans ce dossier reste volontairement rouge et séparée des tests de régression. Aucun navigateur n’a été lancé pour cette correction ; le chantier principal reprend sa preuve de scène après raccord.

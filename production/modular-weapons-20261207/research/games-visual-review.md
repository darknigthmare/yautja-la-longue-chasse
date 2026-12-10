# Seconde lecture visuelle — masters PHG

Les **10 masters / 36 pièces proposées** ont été comparés aux références inspectées. Les 10 PNG du dépôt sont identiques, octet pour octet, à leurs sorties natives, avec un canal RGBA. Chaque spec possède une seule région résiduelle et place ses parents avant leurs enfants. Les anchors de prise en main ont été corrigés en `hand-grip` par l'intégrateur.

Aucune fidélité canonique 1:1 n'est certifiée. La vérification d'intégrité est enregistrée dans `games-native-verification.json` ; la vérification d'assemblage exact dépend du compilateur du projet.

## Points restant à traiter comme reconstructions

| Modèle | Constat | Conséquence |
| --- | --- | --- |
| Witch Drone | Les six appendices sont présents, mais leurs angles d'éventail ont été réorientés dans la master. | La pose n'est pas une simple rotation de la vue promotionnelle. Les amplitudes de charnière restent un choix d'animation. |
| Jotun Gauntlet | Une bielle est découpée comme une seule pièce à pivot alors que l'autre contact et la tige restent fixes. | Rotation de démonstration ; une cinématique fermée à deux pivots n'est pas démontrée par cette découpe. |
| Father Sword | La partie visible du bandage de poignée est claire sur la source, tandis que le rendu généré est plus sombre. | La finition de poignée reste à revoir avant toute certification de fidélité. |
| Exalted Swords | Une seule épée est montrée sur la référence gros plan. | Une seconde lame identique ne peut pas être affirmée ; une duplication en jeu serait une représentation de gameplay. |
| Samurai Katana | Rétraction confirmée par la description intégrée au jeu, mais état fermé non observé. | La glissière de 180 px est une démonstration partielle, pas un cycle complet fidèle. |

## Lecture par modèle

| Modèle | Orientation et découpes | Repères visibles conservés | Limites |
| --- | --- | --- | --- |
| `father-yautja-sword-phg` | handle left / tip right; rig angle -70 degrees places point upward. 2 fixed pieces at hilt/blade junction. | bone dorsal ridges, curved silhouette, notch and red edge retained. | grip wrap finish differs; occluded grip and reverse reconstructed. |
| `jotun-shock-gauntlet-phg` | cuff left / emitter right; wrist anchor valid. housing, crank, stem, dish; 4 parts. | three red diagonal vents and flared sonic emitter retained. | depth of cuff and crank linkage reconstructed; independent crank motion not canonical mechanism. |
| `exalted-dual-swords-phg` | handle left / point right. hilt, guard, blade; fixed. | four red dorsal inserts, engraved blade panels, turquoise patina pommel, curved point retained. | grip under hand reconstructed; second sword unobserved. |
| `anubis-eye-of-ra-phg` | grip below / muzzle right. receiver, energy lens, muzzle; fixed. | red eye disc, smaller rear discs, stepped upper plates and finned underside retained. | grip occluded in source, thickness and reverse unseen. Muzzle pivot (1586,266) is at visible right aperture; no fabricated magazine. |
| `gladiator-trident-phg` | butt left / three points right. shaft, upper/lower/central tine, butt; fixed. | three barbed prongs, outer gold-brown crescents, ribbed shaft and red modules retained. | working ratio reconstructed from oblique full-body view. Visible hardware does not prove folding; fixed joints deliberately retained. |
| `witch-scout-drone-phg` | broad face rotated toward right; not a certified side elevation. body plus six appendages, authored small hinge ranges. | six appendages, paired shell forms, central red optic, two small red optics, lower stalk retained. | fan angles altered in reprojection; no laser muzzle or cannon identity assigned. |
| `cleopatra-ancient-disc-phg` | full circular broad face / horizontal grip. ring and grip; fixed. | three decorated panels, three gold crescents/medallions, gold/silver rim and central grip retained. | exact tooth count, thickness and reverse not certified from one oblique reference. |
| `war-club-phg` | handle left / head right. handle, head, pommel; fixed. | layered head, long upper hook, lower hooked tooth, carved grip and hooked pommel retained. | fine engravings and head depth interpreted. No pivot motion assigned despite visible round hardware. |
| `smart-disc-phg` | full circular broad face / central grip horizontal. ring, grip bars and two raised blocks; fixed. | silver disc, finger scallops, raised engraved blocks and paired rim marks retained. | reprojection of oblique official image; hole geometry, exact thickness and reverse not certified. |
| `samurai-katana-phg` | handle left / tip right; -70 degree hand rig. grip, housing, single blade; limited slide. | single curved edge, silver angled blade pattern, red guard indicators and pointed pommel retained. | closed state absent; no invented telescopic subdivision. |

## Vérification dans l'arsenal

Les captures `qa/browser/father-yautja-sword-phg.png` et `qa/browser/jotun-shock-gauntlet-phg.png` ont été inspectées. L'assemblage présenté est lisible sur damier. Father est orienté pointe vers le haut et sa poignée est placée dans la main. Le disque émetteur de Jotun apparaît au poignet. Les autres masters ont été revus comme PNG et specs ; ce rapport ne prétend pas avoir testé leurs animations dans le navigateur.

Les valeurs de placement dans le rig sont des placements de travail. Aucune mesure du personnage original n'établit leur échelle canonique.

## Transparence

Les previews de certains PNG affichent la couleur RGB de pixels pourtant complètement transparents. Mesure : les points (100,500) et (200,500) des masters Witch, Cleopatra et Smart Disc ont un alpha égal à zéro. Un résidu natif d'alpha faible existe ailleurs et a été conservé. Aucun seuil d'effacement, redessin ni changement de taille n'a été appliqué.

Le rapport détaillé `games-visual-review.json` conserve les observations par arme. Aucun fichier central, résultat compilé ou master natif n'a été modifié pendant cette revue.

# Table du salon de charte

La [bible de campagne](../../docs/campagne/BIBLE_DE_CAMPAGNE.md) propose quatre mesures pour le navire collectif dans « Navire de clan · gestion ». Les quatre platines transparentes utilisent un canevas commun de 512 × 128 pixels. Chaque identifiant possède une source SVG et un WebP sans perte.

| Platine | Mesure prévue |
|---|---|
| reserves | Vivres et matériaux du navire collectif |
| coque | Condition de sa coque |
| moral | Moral de l’équipage |
| fatigue | Fatigue individuelle du membre consulté |

Le fichier transparent `fill.webp` se superpose à chacune des platines à la même origine. Ses dix segments commencent aux abscisses 107, 143, 179, 215, 251, 287, 323, 359, 395 et 431. Le cadran reste vide si la donnée est inconnue. Les segments permettent de représenter une fraction connue avec un masque progressif.

Les états persistants de ClanShipOperations et ClanShipDocking ne fournissent actuellement aucune de ces quatre mesures pour la coque collective. Les quatre platines sont donc livrées comme kit graphique. Les états d’intégrité d’une formation engagée dans une mission spatiale et la fatigue des montures possèdent une portée distincte. La future table pourra employer ces platines dès que les valeurs et les bornes collectives seront définies.

Le HUD d’assaut intègre par ailleurs cinq signaux de l’avenant CW144-ASS-005 dans la ligne de commandes de chaque détachement. Visibilité, interposition, portée et ordre de priorité suivent l’état de la simulation V141/V142.

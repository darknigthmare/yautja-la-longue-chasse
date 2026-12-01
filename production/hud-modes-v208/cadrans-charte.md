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

## The PIT

L’extension 01 de la [bible de The PIT](../../docs/the-pit/BIBLE_THE_PIT.md) prévoit la lecture du soutien et une jauge d’équipe distincte de la Traque personnelle. Le kit `pit-team` fournit une plaque d’assistance de 384 × 96 px et sept sceaux de 128 × 128 px pour les états disponible, arrivée, intervention, sortie, touché, KO et indisponible. La partie gauche de la plaque reçoit le sceau, la partie droite le libellé localisé.

Le cadre de jauge mesure 512 × 80 px. Les deux cellules de 64 × 32 px, neutre et active, sont indépendantes et réutilisables. Le moteur du futur mode pourra en fixer le nombre ou masquer la cellule active en fonction d’une fraction de ressource. Le kit ne définit aucune capacité, consommation, récupération ou touche physique. Son intégration attend une horloge et des états de soutien opérationnels.

## Commandes RTS à la manette

Le kit `rts-pad` livre deux pictogrammes de 128 × 128 px, navigation et validation. Le client de campagne dispose déjà de la navigation générale par focus pour l’écran Guerre des clans. Le panneau multi-escouades propose des ordres clavier et boutons mais ne possède pas de profil de commande RTS par manette sélectionné. Ce kit d’aide reste disponible pour ce futur profil, sans attribuer de commande tactique ou de touche à la manette courante.

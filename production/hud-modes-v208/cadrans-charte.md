# Table du salon de charte

La [bible de campagne](../../docs/campagne/BIBLE_DE_CAMPAGNE.md) propose quatre mesures pour le navire collectif dans « Navire de clan · gestion ». Les quatre platines transparentes utilisent un canevas commun de 512 × 128 pixels. Chaque identifiant possède une source SVG et un WebP sans perte.

| Platine | Mesure prévue |
|---|---|
| reserves | Vivres et matériaux du navire collectif |
| coque | Condition de sa coque |
| moral | Moral de l’équipage |
| fatigue | Fatigue individuelle du membre consulté |

Le fichier transparent `fill.webp` se superpose à chacune des platines à la même origine. Ses dix segments commencent aux abscisses 107, 143, 179, 215, 251, 287, 323, 359, 395 et 431. Le cadran reste vide si la donnée est inconnue. Les segments permettent de représenter une fraction connue avec un masque progressif.

La table de charte utilise désormais l’état de campagne du Clan Ship. Le conseil répartit les vivres, le hangar décharge les soutes et répare la coque, les soins accordent une relève à un membre. Les sorties et leurs résultats mettent les compteurs à jour. Les valeurs d’ouverture et les coûts sont des paramètres d’équilibrage du projet.

Le HUD d’assaut intègre par ailleurs cinq signaux de l’avenant CW144-ASS-005 dans la ligne de commandes de chaque détachement. Visibilité, interposition, portée et ordre de priorité suivent l’état de la simulation V141/V142.

## The PIT

L’extension 01 de la [bible de The PIT](../../docs/the-pit/BIBLE_THE_PIT.md) prévoit la lecture du soutien et une jauge d’équipe distincte de la Traque personnelle. Le kit `pit-team` fournit une plaque d’assistance de 384 × 96 px et sept sceaux de 128 × 128 px pour les états disponible, arrivée, intervention, sortie, touché, KO et indisponible. La partie gauche de la plaque reçoit le sceau, la partie droite le libellé localisé.

Le cadre de jauge mesure 512 × 80 px. Les cellules de 64 × 32 px représentent quatre quarts de la jauge partagée. La recette locale démarre à 50 sur 100. Une assistance consomme 25 points et un relais volontaire 20. Le remplacement après élimination est gratuit dans les profils à relais. La Traque personnelle est conservée par combattant.

## Commandes RTS à la manette

Le panneau multi-escouades utilise les deux pictogrammes de navigation et de validation. Il lit les préférences de manette enregistrées. Le joueur choisit une escouade, se déplace par pressions successives et retrouve les boutons d’ordres à la sortie du pilotage de terrain.

# Flaying Tool — dépôt au poste physique

Base : I2e `e3d1429aeec95a88b6065b14419d67d808d7ac2e`. Lot séparé du premier gel de qualification. Les deux matières, trois gestes, usure 5 → 4 et tranchant conservé restent des réglages originaux du jeu, sans valeur canonique revendiquée.

## Postes réellement raccordés

- Homeworld : `market-armory/market-service` et `deep-forge/forge-service`. Le checkpoint du propriétaire est résolu par le moteur existant : niveau, porte extérieure, sol praticable et proximité du point natif.
- Vaisseau personnel : `wall-armory`, observer biomask vivant relu sous l’overlay, sélection de flotte relue et comparée à la coque React réellement montée, puis reçu V161 de la coque effectivement acquise. Une coque seulement débloquée ne reçoit pas d’identité inventée.
- Vaisseau de clan : indisponible dans ce lot. Une salle `armurerie` et un état `aboard` existent ; aucun observer de poste n’est exporté au client. Un nom de menu ne remplace pas cette preuve.

Le dépôt nouveau enregistre le poste. Travail, pause, reprise et remise refusent un autre poste, un écran distant et la seule permission historique `atForge`. Une sélection de flotte refusée ne peut pas faire attribuer le pont d’une autre coque à la coque par défaut. La forge Homeworld ne dépend pas de cette lecture de flotte. Le writer natif conserve le poste avec l’outil, les matières, l’avancement et les révisions. Pour le Homeworld il vérifie le lieu du prédécesseur durable, refusant déplacement et travail fabriqués dans la même écriture. La portée du poste du vaisseau reste vérifiée par l’observer du véritable appelant ; le writer revalide le reçu de coque, sans se déclarer moteur de scène.

## Anciennes commandes

L’absence de poste n’est pas une origine présumée. L’interface propose « Reprendre cette commande ici » au poste réel ; avant ce choix, les commandes historiques sont inertes dans les routes de production. Le choix conserve identité, propriétaire, statut, matières déjà payées et travail. Une révision enregistre la prise en charge avec origine non consignée. Aucun remboursement ou transfert entre ateliers n’est créé. Les anciennes fonctions pures V1 restent compatibles pour lire et éprouver les anciennes archives ; les routes de jeu utilisent toutes le contexte situé. Le writer conserve aussi la compatibilité de création et progression d’une commande V1 sans poste via l’ancienne API pure : cette voie ne prouve aucun lieu. La garantie de lieu concerne les routes UI actuelles et toutes les commandes une fois liées à leur poste.

## Vérification prévue

La suite conserve les 147 régressions du service et ajoute neuf tests sur poste, stockage réel, import, ancienne commande, refus d’écriture, accusé perdu et reçu de coque obtenu par les gestes V89. La recette navigateur utilise les panneaux réels, callback extrait de GameClient et localStorage ; elle prépare une position dans la géométrie native et vérifie refus aux autres Forges, reload et retour au dépôt. Elle ne prétend pas jouer un voyage ni monter tout GameClient. Workflow dédié à la branche isolée, lint ciblé et typecheck global. Aucun résultat PASS annoncé avant exécution Actions.

## Limites conservées

AUD-08 et SYS08-R6-02/09 restent ouverts : ce lot n’invente ni chaîne universelle d’exemplaires, transport de matières, spécialiste occupant un atelier, incident fermant le service, prêt interpropriétaires ni livraison partielle. Aucun PNG produit, déplacé ou déclaré validé 1:1.

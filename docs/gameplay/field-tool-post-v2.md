# Flaying Tool — dépôt au poste physique

Base : I2e `e3d1429aeec95a88b6065b14419d67d808d7ac2e`. Lot séparé du premier gel de qualification. Les deux matières, trois gestes, usure 5 → 4 et tranchant conservé restent des réglages originaux du jeu, sans valeur canonique revendiquée.

Le [dossier du service V1](field-tool-service-v1-20261210.md) conserve les recettes, les gestes et ses garanties historiques. Le présent contrat V2 précise le poste réel des routes UI et la prise en charge située d’une ancienne commande sans poste.

## Postes réellement raccordés

- Homeworld : `market-armory/market-service` et `deep-forge/forge-service`. Le checkpoint du propriétaire est résolu par le moteur existant : niveau, porte extérieure, sol praticable et proximité du point natif.
- Vaisseau personnel : `wall-armory`, observer biomask vivant relu sous l’overlay, sélection de flotte relue et comparée à la coque React réellement montée, puis reçu V161 de la coque effectivement acquise. Une coque seulement débloquée ne reçoit pas d’identité inventée.
- Vaisseau de clan : indisponible dans ce lot. Une salle `armurerie` et un état `aboard` existent ; aucun observer de poste n’est exporté au client. Un nom de menu ne remplace pas cette preuve.

Le dépôt nouveau enregistre le poste. Travail, pause, reprise et remise refusent un autre poste, un écran distant et la seule permission historique `atForge`. Une sélection de flotte refusée ne peut pas faire attribuer le pont d’une autre coque à la coque par défaut. La forge Homeworld ne dépend pas de cette lecture de flotte. Le writer natif conserve le poste avec l’outil, les matières, l’avancement et les révisions. Pour le Homeworld il vérifie le lieu du prédécesseur durable, refusant déplacement et travail fabriqués dans la même écriture. La portée du poste du vaisseau reste vérifiée par l’observer du véritable appelant ; le writer revalide le reçu de coque, sans se déclarer moteur de scène.

## Anciennes commandes

L’absence de poste n’est pas une origine présumée. L’interface propose « Reprendre cette commande ici » au poste réel ; avant ce choix, les commandes historiques sont inertes dans les routes de production. Le choix conserve identité, propriétaire, statut, matières déjà payées et travail. Une révision enregistre la prise en charge avec origine non consignée. Aucun remboursement ou transfert entre ateliers n’est créé. Les anciennes fonctions pures V1 restent compatibles pour lire et éprouver les anciennes archives ; les routes de jeu utilisent toutes le contexte situé. Le writer conserve aussi la compatibilité de création et progression d’une commande V1 sans poste via l’ancienne API pure : cette voie ne prouve aucun lieu. La garantie de lieu concerne les routes UI actuelles et toutes les commandes une fois liées à leur poste.

## Vérification et portée

La source `3a246356fb327486d7405e6f87aa2a5726ea2a79` a passé [156 tests, lint ciblé, typage et recette navigateur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688312501). Ce résultat appartient à cette source précise. La recette monte ConservationPanelV112, le callback extrait de GameClient et localStorage ; elle prépare une position dans la géométrie native, puis vérifie refus aux autres Forges, reload et retour au dépôt. Elle ne monte ni tout GameClient ni le pont personnel.

L’audit des entrées a relevé un défaut supplémentaire : lors d’une nouvelle visite à un artisan déjà salué, la marche jusqu’au comptoir n’était pas enregistrée avant l’ouverture d’armory ou customization. Le poste V2 lisait alors le checkpoint d’entrée de salle, trop éloigné. Ces deux services exigent désormais la confirmation du checkpoint avant de fermer le dialogue et d’ouvrir leur panneau, comme medbay.

La suite conserve les 156 cas précédents et ajoute une régression sur le vrai bouton extrait par AST, persistAction et recordLocationV77. Elle simule la marche du spawn au poste avec le planner, le moteur et les collisions natifs, puis utilise le writer et le rechargement réels. Un refus d’écriture conserve le dialogue et les données, sans ouverture ni débit ; la réussite conserve l’ordre checkpoint, fermeture, ouverture et le poste durable exact. Cette régression qualifie ce raccordement extrait ; elle ne constitue pas un parcours GameClient monté ou un voyage joué. Le workflow reste propre à la branche isolée, avec lint ciblé et typecheck global.

La source finale isolée `8782a9898e3e9e8f8746c972a44dd0ea3d005c02` a reçu sa [qualification dédiée](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48700772192). Ces résultats appartiennent à cette source ; ils ne qualifient pas automatiquement une composition ultérieure. Les positions et états sont préparés, et le GameClient complet n’est pas monté par cette recette.

Le périmètre R7 et les prérequis ouverts restent consignés dans [SYS08-R6 — armes, modules, usure et récupération](../campagne/approfondissement-systemique-20261207/SYS08-ARMES-MODULES-USURE-RECUPERATION-R6-20261208.md) et [SYS09-R3 — économie, provenance et ateliers](../campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md). Les deux entrées R7 sont partiellement implémentées pour le seul Field Tool et son paiement/devis ; leurs autres prérequis restent ouverts. Ce raccord n’établit pas une chaîne universelle des armes ou de leurs transports.

## Limites conservées

AUD-08 et SYS08-R6-02/09 restent ouverts : ce lot n’invente ni chaîne universelle d’exemplaires, transport de matières, spécialiste occupant un atelier, incident fermant le service, prêt interpropriétaires ni livraison partielle. Aucun PNG produit, déplacé ou déclaré validé 1:1.

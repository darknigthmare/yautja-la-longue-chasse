# V266 — remise en état complète à la Forge

11 décembre 2026 · suite des [services V263](freeroam-utility-crews-v263.md) et de
la [disponibilité V265](freeroam-utility-availability-v265.md).

Le poste des deux artisans propose maintenant **« Réparer et recharger »**.
Le joueur choisit un châssis possédé, lit le détail des deux opérations, puis
confirme une seule remise en état. Ce service appartient au comptoir déjà
jouable du Garage ; il ne remet pas la Forge mobile au joueur.

## Pourquoi cette tranche

L’audit du code V265 retrouve l’atelier ancestral dans la condition de
conception du catalogue et dans l’explication de la fiche. Il n’identifie aucun
parcours natif qui reconnaisse sa restauration puis remette `mobile_forge`.
Les deux récompenses voisines ont une autre identité : la livraison des Forges
permet de poser un échangeur sur la moto ordinaire de livraison ; le mandat
V23 restaure une moto ordinaire récupérée au ravin. Les réutiliser comme preuve
de restauration de la Forge accorderait un véhicule sans son parcours.

La tranche V266 complète donc l’entretien réellement accessible. L’acquisition
de la Forge, ses déplacements avec les artisans et le travail en campagne
restent ouverts. Le Hauler conserve son contrôle à vide ; aucun trophée ou
service Colossus ne découle de cet entretien.

Les fichiers et les recherches de l’audit sont consignés dans
[`source-audit.json`](../production/freeroam-continuation-v266/utility/source-audit.json).

## Devis et résultat

Le devis additionne les fonctions natives de réparation et de recharge. Il
ne crée aucun tarif ou rabais :

| État du châssis présenté | Facturation | Résultat confirmé |
| --- | --- | --- |
| Endommagé et réserve entamée | Réparation + recharge, chacune détaillée | État 100 %, réserve 100 %. |
| État 100 %, réserve entamée | Réparation à 0 ; recharge au tarif natif | Réserve 100 % ; compteur de réparation inchangé. |
| Endommagé, réserve pleine | Réparation au tarif natif ; recharge à 0 | État 100 % ; réserve conservée à 100 %. |
| État et réserve à 100 % | Aucun devis applicable | Le bouton reste indisponible ; aucun paiement. |

Sur la moto de recette à **62 % d’état et 27 % de réserve**, la réparation
coûte **67 marques**, la recharge **30**, soit **97 marques** au total.
Les tarifs sont ceux de ce véhicule dans le jeu, pas des valeurs canoniques
de la franchise.

Le panneau conserve le devis accepté et ses deux montants pendant le geste,
y compris en pause. Le reçu payé reste lisible après le contrôle. Le devis
suivant n’apparaît qu’une fois le geste terminé. Les commandes de réparation
seule, de recharge seule et de pose d’un module restent disponibles.

## Une seule autorité pour le paiement et le châssis

`mobilityMaintenanceQuoteV266` compose les deux devis existants dans
`systems/mobility/ledger.ts`. L’ordre `maintenance-v266` contient le
propriétaire, la révision, le modèle, le numéro éventuel du châssis, le prix
total et les deux montants attendus. La ventilation est vérifiée en plus du
total : un devis modifié ne passe pas parce que deux changements se compensent.

Le reducer natif `actMobility` prépare une copie du registre, vérifie les
droits, la dette de remorquage, l’immobilité et le solde, puis applique l’ensemble.
Il émet **une révision et un débit**. Le compteur de réparation augmente une
fois seulement si une réparation était nécessaire. Un refus renvoie aucun
registre de remplacement et conserve le solde d’entrée.

La sélection conserve l’identité physique du châssis : premier exemplaire,
exemplaire acheté V21 ou moto restaurée V23. Les autres véhicules restent
intacts, ainsi que les modules, la livrée, la distance et l’acte d’acquisition
du châssis traité. Une monture utilise toujours ses soins propres.

Le Garage passe le même writer à l’atelier. Sa garde relit le checkpoint au
moment du clic, même lorsqu’il est apparu après l’ouverture du panneau.
`GameClient` conserve la présence au comptoir, le verrouillage de session et
la persistance conjointe du registre et du solde. Aucun nouveau champ de
sauvegarde, horloge persistante ou registre de propriété parallèle n’est créé.

## Échec et reprise

Les deux ressources et leur coût appartiennent au même snapshot de campagne.
Le service n’envoie pas une réparation suivie d’une deuxième commande de
recharge. Il ne peut donc pas laisser un premier paiement confirmé avec la
seconde moitié seulement en mémoire.

- Si l’écriture primaire échoue avant stockage, les octets précédents restent
  conservés. Le même devis exact peut être retenté après réconciliation native.
- Si l’écriture entière a eu lieu mais que son accusé est perdu,
  `reconcileSaveWrite` reconnaît les octets de cette tentative. La confirmation
  ne refait ni débit ni écriture de service.
- Si une autre session a écrit une campagne plus récente, le writer refuse
  l’ancienne proposition. Le rechargement relit cet état et ne facture ensuite
  que le travail encore nécessaire.
- Un second clic, la fin de l’animation et la réouverture du panneau ne créent
  aucune nouvelle commande.

Ces cas suivent les API de sauvegarde existantes. Ils ne constituent pas une
garantie absolue contre la suppression volontaire du stockage ou une panne
extérieure au contrat du navigateur.

## Présence des artisans et portée artistique

Les deux artisans restent ceux de la Roche Chaude définis en V263. Ils
reçoivent une demande locale au comptoir et accompagnent le service confirmé.
L’horloge, leurs appuis, les prises mesurées, le rendu des outils et les passes
de profondeur restent ceux du panneau existant. Ce lot ne représente pas un
travail à distance ou la réparation physique d’un autre véhicule visible dans
la scène : le châssis sélectionné est identifié par le dossier du comptoir.

Fiche de relecture culturelle : **référence**, poste original V263 du jeu ;
**point de vue**, deux artisans présents et demande du propriétaire ;
**usage du clan**, entretien payé selon les règles de la campagne ;
**geste lisible**, contrôle coordonné existant ; **conséquence**, remise en état
du seul châssis confirmé, sans droit de rang ou propriété supplémentaire.

Les illustrations V261 et les personnages existants gardent leur statut
`generated-unvalidated`. Cette fonction n’ajoute ni sprite ni validation
artistique humaine 1:1.

## Vérification

Les **neuf tests directs** de
`tests/homeworld-utility-maintenance-v266.test.mjs` passent. Ils couvrent les
tarifs, les trois formes de châssis, la sélection du seul véhicule concerné,
les opérations nécessaires, les refus et devis périmés, les reçus incomplets,
la sérialisation, les deux types d’échec d’écriture et le conflit avec une
campagne plus récente. La fixture de châssis V23 utilise un état terminal
explicite du parcours historique ; elle ne prétend pas avoir joué une nouvelle
récupération du ravin.

La première tentative a été bloquée avant tout test par deux manifestes JSON
absents du checkout sparse. Les blobs de `HEAD` ont été restaurés à l’identique,
puis les neuf tests ont été exécutés. Ce blocage initial est conservé dans les
reçus, sans modification de production pour le contourner.

La recette navigateur dédiée est
`scripts/qa-utility-maintenance-v266.mjs`, avec le vrai `MobilityGarage`, son
panneau V263, le reducer et les fonctions natives de sauvegarde/réconciliation.
Ses **neuf contrôles passent** sur les sources finales : fiche et accès,
paiement unique du second châssis malgré deux clics, pause et reprise dans un
navigateur neuf, échec primaire et reprise du devis exact, accusé perdu et
réconciliation sans seconde écriture, campagne plus récente, checkpoint
arrivé après l’ouverture, crédit insuffisant et recharge seule.

Les **919 empreintes** des sources compilées correspondent à la fin de la
recette. Les **66 images demandées** ont été servies, sans erreur de page.
Les **quatre JPEG** ont été ouverts et relus : devis 67 + 30, reçu payé avec
les deux ressources à 100 %, reprise après échec d’écriture et nouveau devis
67 + 0 après la recharge d’une autre session. Les textes et les commandes
restent lisibles dans le panneau, qui se parcourt verticalement.

Le résultat est dans
[`browser.json`](../production/freeroam-continuation-v266/utility/browser.json),
avec la [relecture visuelle](../production/freeroam-continuation-v266/utility/visual-review.json).
Le marqueur technique `write-failed` de la capture d’échec est produit par la
fixture isolée ; `GameClient` conserve son message français existant de
confirmation indisponible. La fixture compose les API natives et ne monte
pas toute l’arborescence `GameClient`. Les rapports séparent la validation
comportementale, la relecture des captures et les limites artistiques.

La comparaison de source de six fonctions natives confirme que les tarifs
séparés, la validation du registre, l’énumération des châssis, le contrôle
d’accusé et l’horloge du geste sont inchangés. Son reçu est
[`native-contract-reconciliation.json`](../production/freeroam-continuation-v266/utility/native-contract-reconciliation.json).

Les guides consultés sont ceux du projet, `custom-engines` et `save-systems`
au commit upstream `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, ainsi que la
directive `use client` de la version Next verrouillée. Aucun exemple de moteur
tiers ou changement de dépendance n’est introduit.

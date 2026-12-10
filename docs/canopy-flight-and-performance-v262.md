# Canopy V262 — plané réel et coût du rendu

## Statut et identité

Le Canopy est une **création originale du projet**, pas la réplique certifiée d’un engin de film. Cette version relie son rôle de planeur à la Traversée libre. Elle conserve le master déployé V260 et la géométrie d’ailes V261. Elle ne modifie ni les proportions du chasseur ni ses longueurs de membres. Les sources générées restent non validées artistiquement.

## Départ, commandes et terrain

Le vol exige un Canopy effectivement monté, utilisable, sans convoi chargé, et un départ explicitement activé en V262. Après une remontée dans le harnais, les 48 pas de déploiement des ailes doivent être écoulés. Le planeur ne décolle pas d’un sol plat : le terrain situé 72 unités devant le pilote doit être au moins 40 unités plus bas, et la trajectoire de sortie doit être libre. Ces unités sont celles du moteur existant ; ce ne sont pas des mètres attestés par une source de franchise.

Seize repères sont calculés sur les vrais bords des terrasses de la Jungle-Pilier, du Désert de Verre et des Ruines. Ils ne créent ni hauteur supplémentaire ni téléportation dans une sortie normale. Le bouton de guidage conduit à un bord ; la flèche dessinée sur place indique l’orientation de lancement. Les courants sont des zones originales de gameplay, associées à ces bords et repérées sur la carte locale.

| Commande | Effet dans le modèle de vol |
| --- | --- |
| Prendre le vent | Impulsion de départ, après contrôle du bord et de l’ouverture des ailes |
| Aucune accélération | Plané compensé à la vitesse de trim, avec perte progressive d’altitude |
| Avancer | Piquer, gagner de la vitesse et perdre davantage d’altitude |
| Reculer | Arrondir et ralentir en gardant une vitesse minimale de vol |
| Tourner | Changer de cap et incliner le planeur, avec perte de portance supplémentaire |
| Frein | Ralentir davantage ; un maintien excessif provoque un décrochage |
| Poussée | Aucun moteur ni gain artificiel de propulsion en vol |
| F / portage | Refusés tant que le planeur est en l’air |

Le modèle conserve une altitude absolue, une altitude de terrain, une vitesse verticale, une vitesse dans l’air et une inclinaison. Les courants ajoutent une portance bornée et un plafond. Le vol ne consomme aucune énergie du véhicule. Sept sondes couvrent la largeur entière de 220 unités, harnais et ailes. La borne verticale basse des ailes est dérivée des masques V261 et de la projection existante ; deux terrasses trop encombrées sont écartées des repères. Une collision dévie et ralentit le planeur à sa position réelle, avec usure et délai entre impacts ; elle ne le téléporte pas à un point sûr.

L’atterrissage se produit au contact du terrain. Un contact suffisamment doux sur une surface praticable n’use pas le harnais ; une arrivée verticale trop rapide applique une usure bornée. L’eau, la lave, une faille ou une surface non praticable ne deviennent pas un emplacement de stationnement sûr : une arrivée impossible met le Canopy hors d’usage et permet le retour de sortie. L’interface avertit de ces surfaces. Les arbres et bâtiments sans hauteur de toit mesurée restent des volumes solides conservateurs ; cette livraison ne prétend pas disposer d’une géométrie 3D complète de leur cime.

Les attaques de contact et percussions au sol tiennent compte de la hauteur réelle du planeur. Les créatures dont le comportement était déjà aérien conservent leur logique de plongée. Les actions d’entrée, de dialogue et d’examen sont neutralisées pendant le vol. Le tir aérien spécialisé n’est pas introduit par ce module.

## Rendu et possession

Le pilote et le harnais utilisent toujours leurs couches et contacts réels. La hauteur déplace leur projection ; l’inclinaison fait tourner leur assemblage entier, sans déformer l’anatomie. L’ombre et le repère au sol restent sur le terrain. L’ombre interne du transport est supprimée en vol pour éviter une seconde ombre suspendue.

Le portage conserve son autorité séparée : un même exemplaire est monté, garé ou porté. Le vol exige l’état monté. Les gestes de reprise et de pose ne fabriquent donc pas un second Canopy.

## Sauvegarde et rejeu

`canopyFlightVersion: 262` est un choix de départ, conservé dans la baseline. Le bit 14 (`16384`) enregistre le lancement ; le bit 13 reste réservé au portage. La validation refuse ces commandes dans les anciens départs et conserve les limites de durée et de nombre de segments. Le rejeu reconstruit toutes les données du vol à partir des entrées, y compris les compteurs d’atterrissage et de courant. Un snapshot déclaré par le client ne constitue pas une preuve d’apprentissage.

L’état est cloné avant chaque pas : une étape ne modifie pas l’état précédent. Les trajets historiques sans version de vol gardent leur branche de déplacement et ne reçoivent aucun nouvel état aérien.

## Optimisation du raster

`canopyWingRasterV262.ts` réutilise les masques et triangles V261. Le corps fixe est composé une fois par image décodée et résolution ; le composite animé est conservé par propriétaire. Trois résolutions couvrent les largeurs affichées : 384, 768 ou 1 536 pixels. Une modification de zoom repeint aussi une pose en pause. Un remplacement d’image invalide le cache ; une image incomplète ou un contexte indisponible conserve l’image entière en secours.

La recomposition des colliers garde la même opération d’effacement puis de copie de pixels que V261. Une simple surimpression alpha laisserait apparaître de la membrane derrière des trous de leur source.

Le banc compare les deux implémentations sur le même navigateur logiciel. Chaque mesure force la fin du raster par une lecture des pixels, alterne l’ordre des méthodes et conserve 100 échantillons après échauffement.

| Largeur affichée | Raster V262 | Médiane V261 | Médiane V262 | P95 V261 | P95 V262 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 220 px | 384 × 256 | 9,6 ms | 3,8 ms | 23,6 ms | 11,4 ms |
| 440 px | 768 × 512 | 9,4 ms | 7,3 ms | 17,1 ms | 14,8 ms |
| 768 px | 768 × 512 | 8,4 ms | 6,6 ms | 18,3 ms | 11,8 ms |

À résolution égale de 768 pixels, les huit poses comparées ont **zéro pixel RGBA différent** de V261. Aux quatre largeurs de contrôle, le raccord de l’ouverture quasi complète au master ne perd ni n’ajoute de pixel opaque. Les différences normales de rééchantillonnage au raccord sont conservées dans le reçu ; cette assertion ne signifie pas une égalité RGBA entre deux résolutions différentes.

Ces chiffres décrivent ce banc isolé ; ils ne sont pas une mesure du framerate de tout le jeu ni une certification sur le matériel du joueur.

## Vérification

Le reçu `production/freeroam-continuation-v262/flight/verification.json` décrit 17 tests comportementaux et d’intégration réussis. Ils couvrent le lancement réel sur les 16 bords, le décrochage et sa récupération, les courants, la hauteur, le contact avec les ennemis, le refus de descendre, le maintien d’un exemplaire unique, l’absence de consommation en vol, le rejeu et l’immutabilité de l’état précédent. Les échecs initiaux de fixtures et leur correction sont conservés.

La mesure raster et ses captures se trouvent dans `production/freeroam-continuation-v262/canopy-performance/`. Les contrôles de portage, d’acquisition, de navigateur et les limites globales sont consignés séparément dans le rapport de livraison V262.

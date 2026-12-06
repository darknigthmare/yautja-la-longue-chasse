# Monde natal — Sorties mixtes V238

## Manquant traité et objectif de jeu

Cette passe poursuit le [réseau de traversée V237](homeworld-reseau-v237.md),
dont les sentiers à pied et les passages de monture avaient un accès physique
distinct. La limite explicitement conservée en V237 était le choix d'un seul
mode pour toute la sortie.

La V238 ajoute le parcours suivant : partir avec son véhicule ou sa monture,
s'arrêter sur un sol approprié, descendre, explorer à pied, retrouver le transport
stationné puis reprendre son trajet. Le transport appartient toujours au même
départ de campagne. Cette évolution n'ajoute pas la sélection d'un autre modèle
en pleine nature.

**État du document : implémentation intégrée et contrôles locaux terminés, sur la base
`dda4469`.** La suite combinée réussit 193 tests et le contrôle TypeScript strict
ciblé ne produit aucun diagnostic sur 13 fichiers réels. Les résultats de simulation,
de rendu, de sauvegarde et de navigateur sont distingués dans la
[recette V238](qa/homeworld-sorties-mixtes-v238.md). Les résultats V237 restent
historiques ; une branche de travail ne vaut pas déploiement en production.

## Parcours jouable

| Situation | Action et résultat attendus |
| --- | --- |
| Véhicule ou monture en mouvement | Le joueur freine avant de demander la descente. |
| Transport arrêté sur un emplacement compatible | La descente place le chasseur sur une approche proche, physiquement vérifiée, et conserve le transport à son emplacement. |
| Marche à pied | Le joueur suit les règles, le rayon de collision et les accès du chasseur ; le transport ne suit pas son déplacement. |
| Transport hors du champ | Le HUD et la carte conservent son identité et sa position ; le joueur peut demander de le retrouver. |
| Guidage de récupération | Le planner à pied calcule un trajet vers l'approche enregistrée, avec ses contrôles habituels. |
| Retour à proximité | La remontée vérifie la portée et l'accès local avant de restituer le contrôle du même transport. |
| Fermeture et reprise | Le relevé rejoue les transitions et les déplacements pour reconstruire le mode actif et le stationnement. |

La commande de transport est distincte de l'interaction E, utilisée par le
combat, les portes et les sites. Le contrat d'entrée est `toggleMobility` ; la
scène expose une action dédiée de descente ou de remontée, avec la touche F et
un bouton utilisable à la souris ou au toucher. Un refus doit expliquer la
condition à satisfaire, sans déclencher en même temps une interaction de site.

## Identité du départ et état actif

Le champ additionnel `traversalMobilityVersion: 238` sélectionne les règles de
sortie mixte, sur le monde 231 et le réseau 237. L'identité du terrain, des sites
et des routes n'est pas modifiée.

L'identifiant `modelId` et le booléen `isMount` restent ceux du transport choisi
au départ. Le champ `mode` décrit le moyen de déplacement actuellement contrôlé.
Le chasseur peut donc être à pied pendant une sortie dont le modèle d'origine
est un glisseur ou une monture.

L'état complémentaire `mobilityV238` conserve :

- Le transport stationné, ou `null` lorsqu'il est contrôlé : position, orientation,
  point d'approche, réserve, chaleur, état et surchauffe.
- La réserve, la chaleur et la surchauffe propres au déplacement à pied.
- La distance effectivement parcourue avec le transport.
- L'état d'appui de la commande de transition, pour qu'une touche maintenue ne
  provoque pas plusieurs descentes et remontées.

La distance totale de sortie et l'odomètre du transport répondent à deux usages
différents. Marcher n'ajoute pas de distance au véhicule et le repos du chasseur
ne recharge pas son noyau. Les effets de la marche et ceux du transport restent
séparés lors du rejeu et du règlement de campagne.

Un transport stationné conserve ses propres effets de temps et de terrain : sa
chaleur baisse ; une monture encore en état récupère de l'endurance au repos.
Les dangers naturels restent évalués à l'emplacement du transport. Descendre ne
répare donc pas son état et ne l'abrite pas d'une tempête par déplacement du seul
chasseur.

## Descendre et remonter localement

La descente n'est possible qu'après arrêt et avec une approche proche compatible
avec le chasseur. Le seuil partagé avec l'interface est une vitesse absolue de
3 unités au maximum. La recherche d'un point de sortie vérifie le terrain et le court
trajet à pied. Un passage réservé aux montures ne devient pas un emplacement de
descente utilisable par un piéton simplement parce que la monture peut y rester.

Un convoi chargé doit être livré avant la descente. Un chargement trop lourd
produit un refus visible dans le fil d'événements. Pendant que le chasseur est
à pied, le chargement et la livraison demandent de reprendre le transport. Le
chargement ne suit pas implicitement le chasseur.

La remontée demande de se trouver à 90 unités au plus de l'approche enregistrée.
Le déplacement à pied du chasseur vers cette approche, puis vers le transport,
doit être physiquement vérifié. L'emplacement du transport doit aussi accepter
son propre rayon et son mode. Une proximité apparente de l'autre côté d'un
obstacle ne suffit pas.

Le transport ne peut pas être rappelé depuis l'autre bout du monde. Le guidage
sert à le rejoindre. La sélection de son repère sur la carte ne change ni sa
position, ni celle du chasseur, ni le relevé de commandes.

## Retrouver le transport

Le repère de récupération possède une identité distincte des sites d'exploration :
`kind: 'parked-transport'` et `transportId`. Il n'utilise pas de faux `siteId` et
n'accorde aucune découverte ou récompense de site.

Le repère de carte est sélectionné autour de la position physique du transport.
La cible de marche est son **approche enregistrée**, pas son centre. Le libellé
reprend le nom réel du modèle, par exemple « Retrouver Glisseur antigrav de clan ».
Une nouvelle position de stationnement produit une nouvelle identité de repère.

Le helper de récupération fournit une cible structurelle au planner V237 existant,
exécuté en mode `foot`. Le graphe, la topologie et les règles d'accès V237 restent
inchangés. Le transport garé conserve un corps physique : un trajet qui le traverse
reçoit un contournement local, pour le retour au transport comme pour toute autre
destination choisie pendant la marche.

Ce correctif partage le rayon et le contrôle continu du corps avec la simulation.
Il vérifie les petits segments du détour contre les collisions, les restrictions
à pied et les sols dangereux. Sa recherche est limitée à 50 sommets, 176 liaisons
candidates et 8 192 échantillons ; elle intervient au calcul d'un trajet, pas à
chaque image. Si aucun passage sûr n'est vérifié autour du transport, l'itinéraire
est explicitement indisponible. Le suivi refuse aussi de couper à travers le
corps après un écart du joueur.

Un repère valide reste visible lorsque le planner ne peut pas vérifier son accès.
Le retour peut alors être signalé comme hors réseau, dangereux ou incompatible,
avec la même explication que tout autre trajet. La V238 ne fabrique pas une ligne
directe prétendument sûre au travers d'un obstacle. Le repère disparaît lorsque
le transport n'est plus stationné.

## Relevé, reprise et règlement

Les transitions sont des entrées rejouables. Elles doivent être enregistrées
avant leur application à la simulation, comme les autres commandes de la sortie.
La reconstruction après rechargement doit retrouver le même transport, la même
approche, le mode actif, les réserves et les distances.

Les anciennes sorties sans `traversalMobilityVersion` conservent leurs règles et
leurs empreintes de rejeu. Les anciens bits de commande, notamment ceux des ordres
du chien, ne changent pas de signification. Une version future ou un historique
incompatible ne doit pas être converti silencieusement.

Le règlement continue de reposer sur le départ et le rejeu de la sortie, avec
une seule application des gains et de l'usure. La marche ne change pas l'identité
du transport porté au registre. Les règles concernant les limites de trente
minutes actives, les vingt mille segments et le relevé local V236 restent en place.

Le retour à la capitale peut terminer la sortie pendant que le chasseur est à
pied. Cette clôture récupère le transport d'origine au garage et règle ses propres
réserves, son état et sa distance. Elle ne demande pas de remonter d'abord. Une
écriture de relevé refusée maintient la scène en pause et propose une nouvelle
tentative ; le parcours observé a conservé le même tick, les mêmes positions et
les mêmes réserves après cette tentative réussie.

## Critères et preuves de vérification

Les critères de réception de cette passe sont les suivants ; leur preuve et
leur portée sont consignées séparément dans la recette :

1. Une vraie séquence de simulation permet la descente, la marche, le retour et
   la remontée pour un véhicule et une monture.
2. Le transport et son approche ne se déplacent pas pendant la marche ; la carte
   et le HUD représentent ces positions, avec un repère de récupération distinct.
3. La descente ou la remontée refusée n'impose pas de repositionnement ni de
   passage à travers un obstacle ou une bande réservée.
4. Le guidage à pied vers le transport utilise le planner réel et respecte les
   mêmes restrictions que les autres destinations.
5. Une transition maintenue, une perte de focus, un échec de sauvegarde et une
   reprise ne créent pas de double action ou de double règlement.
6. La distance, l'énergie et l'état inscrits au registre correspondent au transport
   effectivement utilisé ; l'ancienne simulation reste identique sans activation V238.
7. Les preuves de rendu enregistré et les tests Node sont complétés par des
   observations dans la scène native, sans leur attribuer une mesure de FPS.

La régression de retour depuis l'autre côté du transport exécute la vraie marche
et la remontée pour le glisseur et la monture. Les essais navigateur ont également
observé une descente, une reprise après rechargement et une remontée du glisseur,
puis une sortie à pied depuis une monture et un refus sur son passage réservé.
Ces observations ne constituent pas une validation exhaustive de tous les secteurs.

## Périmètre et limites

La sortie mixte concerne le transport choisi au départ. Elle n'ajoute pas plusieurs
véhicules actifs, l'échange de monture à distance, un appel magique du transport,
une nouvelle IA de stationnement ou une nouvelle animation de franchissement.
Le réseau de guidage reste statique. Le correctif local traite le seul transport
stationné ; il ne prévoit pas les trajectoires des ennemis.

Les images de transport et les variantes provisoires conservent leur état de
production antérieur ; cette passe ne les transforme pas en lot graphique validé.
Le build de production complet demeure distinct des contrôles de sources, des
tests ciblés et des essais navigateur : il n'est pas déclaré réussi par cette passe.

## Fichiers du chantier

| Domaine | Fichier principal |
| --- | --- |
| État de mobilité, transitions et commandes rejouables | `app/game/systems/homeworldOpenWorldV225.ts` |
| Repère de récupération et sélection sur la carte | `app/game/systems/homeworldTraversalTransportGuidanceV238.ts` |
| Corps stationné partagé entre physique et guidage | `app/game/systems/homeworldTraversalParkingV238.ts` |
| Guidage existant, conservé | `app/game/systems/homeworldTraversalNavigationV237.ts` |
| Commandes de scène et choix du repère | `app/game/HomeworldOpenWorldV225.tsx` |
| Transport stationné et marqueur de carte | `app/game/homeworldTraversalRendererV231.ts` |
| Reprise et préparation du retour | `app/game/systems/homeworldTraversalCheckpointV236.ts` |
| Usure et odomètre de campagne | `app/game/systems/mobility/ledger.ts`, `app/game/systems/mobility/mountsV153.ts` |

Ce document est le cadrage unique de la passe. Les résultats et les captures
appartiennent à la [recette V238](qa/homeworld-sorties-mixtes-v238.md) ; les fiches
historiques V236 et V237 restent inchangées.

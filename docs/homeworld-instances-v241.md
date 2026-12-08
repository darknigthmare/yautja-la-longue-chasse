# Monde natal — Lieux instanciés et assemblages V241

## Portée de cette passe

La V241 prolonge le [réseau de routes V237](homeworld-reseau-v237.md) et les
[sorties mixtes V238](homeworld-sorties-mixtes-v238.md). Le chasseur peut laisser
son transport dehors, rejoindre un seuil à pied, explorer une carte intérieure,
changer de sous-sol puis retrouver son point de retour extérieur. Les salles
d’accueil relient également la traversée aux villages et au monde natal existants.

Le catalogue comporte **21 entrées extérieures et 31 zones intérieures** :

| Famille | Entrées | Zones | Liaison |
| --- | ---: | ---: | --- |
| Grottes régionales | 10 | 20 | Une galerie haute et une chambre profonde par région, reliées par un escalier. |
| Salles d’accueil des clans | 10 | 10 | Une sortie vers la traversée et une porte vers le village existant. |
| Maison du clan de la capitale | 1 | 1 | Une sortie vers la traversée et une porte vers le monde natal. |

Les identifiants, les transitions et les géométries sont définis dans
[`homeworldInstancesV241.ts`](../app/game/systems/homeworldInstancesV241.ts).
Ce document décrit les contrats implémentés ; les résultats de recette et les
conditions de publication relèvent des documents de QA.

## Régions, clans et lieux

Les noms des régions, des clans et des villages proviennent de
[`HOMEWORLD_REGIONS_V68`](../app/game/systems/homeworldRegionsV68.ts).
Les salles d’accueil utilisent ces identités, leurs introductions et leurs
couleurs. Leur raccord extérieur part du village ou du camp déjà présent dans
[`LIFE_POIS_V227`](../app/game/systems/openWorldLifeV227.ts). Les grottes sont
des lieux d’exploration ajoutés au catalogue V241 dans ces mêmes territoires.

| Région existante | Clan existant | Village ou poste desservi | Grotte V241 |
| --- | --- | --- | --- |
| Marches de Cendre | Maisons des Braises | Halte des Porte-Cendres | Tubes des Anciennes Coulées |
| Désert de Verre | Peuple des Citernes | Village des Citernes | Fissures du Verre Noir |
| Jungle des Piliers | Gardiens des Hautes Branches | Terrasses des Hautes Branches | Grotte des Piliers Creux |
| Marais Luminescents | Veilleurs des Eaux Calmes | Veillée des Racines | Cavernes des Racines Lumineuses |
| Chaîne des Orages | Veilleurs des Crêtes | Refuge des Trois Vents | Cavernes des Trois Tonnerres |
| Côte des Léviathans | Maisons du Rivage | Port des Marées Longues | Grottes de la Marée Haute |
| Grottes Thermiques | Artisans de la Roche Chaude | Enclave des Forges Basses | Galeries de la Roche Chaude |
| Couronne Froide | Maisons du Givre | Halte des Hautes Neiges | Grottes du Dernier Givre |
| Ruines de la Première Cité | Conservateurs des Anciennes Pierres | Camp des Archives Scellées | Soubassements de la Première Cité |
| Réserve Interdite | Gardiens du Confinement | Poste des Gardiens de Réserve | Galerie des Observateurs |

La capitale utilise l’entrée `capital-clan-heart`, intitulée « Maison du clan ·
Capitale », et la zone `capital-clan-heart-hall`. Elle porte l’identité du clan
du chasseur sans créer un onzième clan régional.

## Cartes et niveaux réellement distincts

Une grotte possède deux identifiants : `cave-${region}-upper`, au niveau −1,
et `cave-${region}-lower`, au niveau −2. Les escaliers changent la zone active,
la géométrie, le point d’arrivée et le rendu. Entrer dans la galerie haute ne
marque pas la chambre profonde comme visitée. Une salle de clan utilise
`clan-${poi.id}-hall`, au niveau 0.

Chaque niveau de grotte est délimité par une enveloppe de **4 800 × 2 560 unités
de simulation** ; les halls et la maison de la capitale utilisent **3 360 ×
2 560 unités**. Seules les pièces et les liaisons définies par `floors` sont
praticables. Ces dimensions ne représentent ni une surface entièrement marchable,
ni une mesure en mètres carrés.

| Topologie de grotte | Organisation du parcours |
| --- | --- |
| `gallery` | Chambres reliées par une galerie principale avec une branche latérale. |
| `loop` | Deux passages permettent de contourner un espace central et de former une boucle. |
| `ravine` | Des chambres séparées se rejoignent par un pont étroit, avec une poche latérale. |
| `branches` | Des bifurcations desservent une chambre secondaire et un passage de raccord. |

La variante haute dépend de l’ordre des régions V68 ; la variante profonde est
décalée de deux positions parmi les quatre. Les deux niveaux d’une grotte ont
donc des plans différents. Les halls partagent un plan fonctionnel `hall`,
adapté par les identités régionales ; le catalogue ne revendique pas 31 plans
entièrement uniques.

Chaque zone contient un point de relevé, une halte abritée et ses portails.
Le relevé des halls reprend la mémoire du clan ; celui des grottes décrit les
marques de passage et le retour. Les portails distinguent `exit`, `stairs-up`,
`stairs-down`, `village` et `capital`. Les définitions et les données de zone sont
gelées après construction dans le [catalogue](../app/game/systems/homeworldInstancesV241.ts).

## Seuils raccordés au terrain et lieux composés

`InstanceEntranceV241` associe une identité stable, une région, un clan, un
`sourceId`, une zone de destination et deux positions : le seuil physique `x/y`
et son raccord `approach` au réseau extérieur. Les grottes se rattachent à
l’approche du cinquième quartier de leur région ; les halls partent de l’ancrage
du village ou du camp existant. La capitale conserve son propre raccord.

[`homeworldLandmarkLayoutV241.ts`](../app/game/systems/homeworldLandmarkLayoutV241.ts)
cherche un emplacement qui accepte le seuil, les deux piédroits et le trajet
piéton depuis l’approche. La recherche d’une entrée de grotte peut remonter de
façon bornée sur la même approche. Une implantation impossible produit une
erreur explicite : elle ne déplace pas silencieusement le lieu au centre du monde.

[`homeworldLandmarkAssembliesV241.ts`](../app/game/systems/homeworldLandmarkAssembliesV241.ts)
construit **24 assemblages extérieurs** : les 21 entrées et les trois services
existants de la capitale, Forges, Salle des trophées et Chenil des Pisteurs.
Ces trois services gardent leurs positions historiques et ne comptent pas comme
trois nouvelles zones intérieures.

Les ensembles sont composés de pièces indépendantes : sols, piédroits, linteaux,
murs, toits, tours et accessoires. Chaque pièce possède son image, son pivot,
sa position, son échelle et sa couche `ground`, `solid` ou `canopy`. Une pièce
solide possède aussi une empreinte physique distincte de son image. Les éléments
d’un même groupe architectural conservent leur alignement ; le passage est
réservé autour du seuil et entre celui-ci et son approche. Le placement tient
compte du terrain et des routes V237, y compris les sentiers et les corridors
naturels sans route dessinée.

Les sources artistiques et le découpage sont documentés dans
[`art-source/homeworld-instances-v241/README.md`](../art-source/homeworld-instances-v241/README.md).
Le manifeste [`homeworldInstanceArtV241.json`](../app/game/data/homeworldInstanceArtV241.json)
contient les dimensions et pivots mesurés. Les images finales résident dans
[`public/game/homeworld/instances-v241/`](../public/game/homeworld/instances-v241/).

## Interactions et retour extérieur

Les règles sont partagées avec l’interface par `instanceInteractionV241`.
La commande E agit sur le point proche ; F reste dédiée au transport.

| Situation | Comportement |
| --- | --- |
| Approche d’une entrée | L’indication apparaît dans un rayon de 300 unités. L’interaction demande au plus 110 unités, un chasseur vivant, à pied et presque arrêté : vitesse absolue inférieure à 8. |
| Accès dangereux | Une menace en phase d’attaque ou d’avertissement à moins de 700 unités, un terrain dangereux, un obstacle ou un dénivelé incompatible refuse l’entrée avec une raison. Le combat extérieur garde sa priorité. |
| E maintenue | `interactHeld` impose un nouvel appui pour la transition suivante ; une entrée ou un escalier ne déclenche pas un aller-retour automatique. |
| F et E simultanées | F garde la priorité, et l’appui E reste mémorisé pour éviter une entrée automatique au pas suivant. À l’intérieur, F rappelle que le transport attend dehors. |
| Entrée acceptée | Le point extérieur réel, son orientation, son altitude et l’identité du seuil sont enregistrés ; le chasseur arrive au point d’entrée local, à vitesse nulle. |
| Escalier | La zone et le point d’arrivée changent ; le point de retour extérieur initial reste conservé. |
| Sortie vers la traversée | La position, l’orientation et l’altitude extérieures sont restaurées, avec une vitesse nulle. |
| Porte vers le village ou le monde natal | La sortie restaure d’abord l’état extérieur, puis émet l’événement existant `gate` ou `capital`. Les contrôles d’accès de campagne restent applicables. |

La sortie ordinaire et la porte de service sont deux portails distincts. Un
refus d’accès au village ne laisse donc pas le chasseur avec des coordonnées
intérieures dans la simulation extérieure. L’entrée dans un hall ne débloque
automatiquement ni rang, ni expédition, ni service de campagne. Le raccord des
événements est réalisé dans
[`HomeworldOpenWorldV225.tsx`](../app/game/HomeworldOpenWorldV225.tsx).

## Simulation, collisions et ressources

[`stepOpenWorldV225`](../app/game/systems/homeworldOpenWorldV225.ts) délègue à
`stepActiveInstanceV241` lorsqu’un niveau est actif. Les coordonnées du chasseur
deviennent alors locales. Le monde extérieur reste conservé dans l’état, sans
en créer une seconde copie complète et sans exécuter sa simulation pendant la
visite : ennemis, compagnons, raids et transport stationné attendent dehors.

Les réserves, la chaleur et l’état du transport stationné restent inchangés
durant ces pas intérieurs. Le chasseur conserve ses propres règles de mouvement,
d’endurance, de chaleur et de récupération. **Le tick global de la sortie
continue d’avancer** : la suspension concerne les traitements extérieurs,
pas l’existence d’une horloge extérieure indépendante. Au retour, les règles
extérieures reprennent au tick courant.

`instanceCollisionV241(zone, point, radius, from?)` contrôle l’union des surfaces
praticables, le contour de l’acteur et les obstacles circulaires. Avec `from`,
le segment est échantillonné pour bloquer la traversée d’un mur, d’un angle ou
du vide entre deux positions. Les jointures entre une pièce et un corridor
restent marchables. Les valeurs non finies, les rayons négatifs et les segments
excessifs sont refusés. À l’extérieur,
`homeworldLandmarkCollisionV241(point, radius, from?)` ajoute le contrôle des
empreintes rectangulaires des pièces solides aux collisions du terrain, seulement
pour les sorties V241.

Une halte intérieure peut être utilisée **une fois par zone et par sortie** :
elle rend 25 points de santé et 35 points d’énergie au chasseur, et retire
45 points de chaleur, dans les limites usuelles de 0 à 100. Revenir dans le
niveau ne réarme pas la halte. Les marques et le texte de halte peuvent être
relus. Le repos ne répare et ne recharge pas le transport.

Dans les sorties V241, les anciens points de repos de village ou de camp V227
indiquent désormais le véritable hall à rejoindre ; ils ne remplissent plus
instantanément les réserves à l’approche. Les sorties historiques sans activation
V241 conservent leur ancien comportement.

## Chargement et rendu séparés

Le catalogue des seuils et les métadonnées sont initialisés à la demande.
`instanceZoneV241(id)` construit la géométrie lorsqu’elle est nécessaire ;
son cache conserve au maximum **quatre zones**. Les métadonnées permettent de
lister les niveaux sans conserver toutes leurs géométries actives.

[`homeworldInstanceAssetsV241.ts`](../app/game/homeworldInstanceAssetsV241.ts)
gère **un seul lot intérieur actif** : douze pièces de grotte ou douze pièces de
clan, plus une texture de sol continue déjà présente dans les ressources V231.
Une demande répétée pour le même niveau est stable ; changer de niveau libère
les références du lot précédent et invalide ses anciens rappels de chargement.
Le cache des pièces extérieures, demandées lorsqu’elles doivent être dessinées,
est borné à 24 références et est vidé à l’entrée. Ces limites portent sur les
références contrôlées par le chargeur ; le cache réseau ou graphique du navigateur
reste géré par celui-ci.

Les états de chargement sont `idle`, `loading`, `ready` et `error`. Une image
doit être décodée et avoir des dimensions valides ; une erreur ou une attente
supérieure à quinze secondes rend le réessai disponible. Le composant de jeu
suspend les pas de simulation tant que le lot du niveau actif n’est pas prêt,
vide les commandes maintenues au changement de zone et conserve les commandes
de réessai et de retour.

[`homeworldTraversalRendererV231.ts`](../app/game/homeworldTraversalRendererV231.ts)
sélectionne le rendu extérieur ou
[`homeworldInstanceRendererV241.ts`](../app/game/homeworldInstanceRendererV241.ts).
L’intérieur utilise sa propre géométrie, ses portails et ses points d’intérêt ;
il ne dessine pas les acteurs et le territoire extérieurs derrière la scène.

## Carte, carnet et navigation

M ouvre la carte et J le carnet. À l’extérieur, les destinations de grotte et
de clan ciblent leur véritable seuil. À l’intérieur, la carte représente le
niveau actif ; les sorties, escaliers, relevés et haltes sont aussi accessibles
dans une liste de boutons. Les états « à explorer », « visité pendant la sortie »
et « rapporté au clan » distinguent la visite courante du registre de campagne.
Les **31 zones V241** disposent de leur propre suivi, séparé des **60 sites V232**.
Le compteur des zones connues réunit les visites de la sortie et celles déjà
rapportées à la campagne, en ne comptant chaque identité de zone qu’une fois.
Ces vues sont portées par
[`HomeworldInstancePanelV241.tsx`](../app/game/HomeworldInstancePanelV241.tsx)
et le composant de traversée.

[`homeworldInstanceNavigationV241.ts`](../app/game/systems/homeworldInstanceNavigationV241.ts)
calcule un trajet local A* sur une grille de 80 unités, avec un rayon de
12 unités. Les diagonales et les raccourcis sont vérifiés par la même collision
balayée que les déplacements. Le cache de grille est limité à deux niveaux.
Une cible dans le vide, une zone inconnue ou un trajet infranchissable donne un
refus explicite. Une arrivée exige aussi un segment libre jusqu’au repère.

Le guidage indique une direction et une distance ; le joueur garde le contrôle
de sa marche et doit utiliser E sur place. L’interface recalcule à la sélection
ou après un écart significatif du trajet. Changer de niveau efface le trajet
local précédent. L’intention de navigation extérieure V239 est conservée
séparément et n’est pas réinterprétée comme une cible intérieure.

## Activation, rejeu et sauvegarde

Les consommateurs partagent les API du catalogue et de la simulation :

| API ou type | Contrat |
| --- | --- |
| `instancesEnabledV241(context)` | Vérifie la combinaison complète de versions avant d’activer les règles. |
| `instanceEntrancesV241()` / `instanceEntranceV241(id)` | Fournissent les 21 seuils et leurs raccords ; une identité inconnue renvoie `null` lors de la recherche individuelle. |
| `instanceZoneMetadataV241()` | Fournit les 31 identités, leurs complexes, régions, types et niveaux. |
| `instanceZoneV241(id)` / `activeInstanceZoneV241(state)` | Fournissent une géométrie locale connue, ou `null` ; le second respecte l’activation du départ. |
| `instanceInteractionV241(state)` | Fournit le libellé, la disponibilité, la raison d’un refus et le seuil, portail ou point concerné ; renvoie `null` hors de portée. |
| `InstancesStateV241` | Contient `activeZoneId`, `returnPoint`, `visitedZones`, `recordedFeatures`, `restedZones` et `interactHeld`. |
| Événement `instance` | Signale `entered`, `exited`, `level`, `recorded` ou `refused`, avec `zoneId` et `text`. Le premier repos accepté émet l’événement de repos existant `rest`. |

L’activation exige la combinaison complète suivante dans `OpenTravelSetupV227` :

```ts
{
  worldVersion: 231,
  explorationVersion: 232,
  roadNetworkVersion: 237,
  traversalMobilityVersion: 238,
  instancesVersion: 241,
}
```

Les nouveaux départs du
[`MobilityGarage`](../app/game/MobilityGarage.tsx) utilisent cette combinaison.
Le validateur rejette les versions incompatibles ou mal typées. Le champ absent
d’une ancienne sortie reste absent à sa reprise : les nouvelles entrées, leurs
collisions et les règles de repos ne sont pas activées rétroactivement.

`InstancesStateV241` conserve la zone active, le point de retour, les zones
visitées, les points relevés, les haltes utilisées et l’état d’appui de E.
Ces données sont reconstruites par le **rejeu déterministe des commandes
enregistrées**, avec les versions du départ. Le relevé n’accorde aucune autorité
à une position ou à une transition intérieure fournie comme instantané externe.

[`homeworldTraversalCheckpointV236.ts`](../app/game/systems/homeworldTraversalCheckpointV236.ts)
conserve le format et la clé de stockage V236 ainsi que les segments de commandes
existants. La comparaison du départ reprend les options historiques exactes.
Une sauvegarde de structure invalide est refusée ; la protection par bail,
séquence et comparaison de la valeur observée reste en place pour les écritures
et les suppressions.

Le seul ajout de présentation est facultatif :

```ts
navigationV241?: {
  zoneId: string;
  target: { x: number; y: number; label: string } | null;
}
```

`cloneInstanceNavigationIntentV241` exige une zone connue, une cible finie et
praticable, et un libellé non vide d’au plus 180 caractères. `target: null`
exprime l’absence de repère local. Ce champ n’est accepté que pour un départ
V241 et n’influence pas la simulation. À la reprise, il est restitué uniquement
si sa zone correspond à celle effectivement reconstruite ; il est ignoré si le
rejeu termine dehors ou dans un autre niveau.

Les visites et les relevés ajoutent des identifiants `instance-${zoneId}` et
`instance-${feature.id}` aux découvertes. Le
[`registre des terres sauvages V229`](../app/game/systems/homeworldWildsV229.ts)
les conserve lors du règlement de la sortie. Leur découverte ne produit aucun
matériau, honneur ou trophée supplémentaire. Les récompenses réellement acquises
dehors suivent leurs règles existantes, et le règlement conserve son contrôle
d’idempotence par identité de sortie.

## Références de vérification et limites

Les tests ciblés décrivent les invariants à maintenir ; leur présence ne vaut
pas annonce d’une recette globale ou d’un déploiement terminé.

| Suite | Contrats couverts |
| --- | --- |
| [`homeworld-instances-v241.test.mjs`](../tests/homeworld-instances-v241.test.mjs) | Catalogue, accès, retour exact, niveaux, priorité des commandes, suspension extérieure, collisions, repos, services, rejeu, règlement et compatibilité historique. |
| [`homeworld-instance-navigation-v241.test.mjs`](../tests/homeworld-instance-navigation-v241.test.mjs) | Accès aux portails et points locaux, pont du ravin, refus des cibles invalides et séparation des niveaux. |
| [`homeworld-landmark-assemblies-v241.test.mjs`](../tests/homeworld-landmark-assemblies-v241.test.mjs) | Identités régionales, services historiques, pivots, empreintes, terrain, approches et maintien des routes. |
| [`homeworld-instance-assets-v241.test.mjs`](../tests/homeworld-instance-assets-v241.test.mjs) | Lot actif borné, erreurs, réessai, rappels périmés et chargement extérieur à la demande. |
| [`homeworld-instance-render-v241.test.mjs`](../tests/homeworld-instance-render-v241.test.mjs) | Séparation du rendu, parois, jointures, projection de carte, changements de niveau et assemblages visibles. |

Cette passe réalise l’exploration, les transitions, les relevés, les haltes et
les raccords de services. Les nouvelles cartes intérieures ne possèdent pas
encore de population ennemie, de combats ou de butin propres. Le monde extérieur
et les villages existants conservent leurs systèmes respectifs.

Les lieux sont des créations du jeu raccordées à son lore existant. La demande
inspirée de *Predator: Badlands* motive l’organisation en espaces intérieurs et
extérieurs ; elle n’établit pas une carte canonique à reproduire. Une fidélité
artistique « 1:1 » ne peut pas être déclarée à partir du fonctionnement des
transitions. Les ressources portent encore le statut explicite
`generated-awaiting-human-review` dans leur manifeste. Leur validation humaine,
les mesures de performance sur appareils et la recette complète restent des
travaux distincts des contrats décrits ici.

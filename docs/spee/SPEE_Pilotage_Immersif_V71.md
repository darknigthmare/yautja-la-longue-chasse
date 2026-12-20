# SPEE V7.1 — Pilotage spatial immersif

Statut : conception, aucun code ni test runtime. Sources contrôlées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. package.json : test:space:v14 et test:space-map:v14, non exécutés. Préserver les contrats natifs de pression, abordage, retour, équipage, radar et interception. Excel non inspecté.

## Parcours et commandes
Le joueur rejoint physiquement le cockpit, choisit une destination ou prend les commandes, quitte le hangar, navigue en orbite, descend dans l’atmosphère, atterrit, débarque puis revient au même appareil. Le voyage automatique natif reste disponible. FPS cockpit, TPS poursuite, caméra libre sans interaction à distance : une seule pose physique, un seul inventaire. Commandes configurables clavier/souris, manette et tactile ; tangage, lacet, roulis, translation, poussée, freinage assisté, verrouillage de cap. Mode assisté par défaut proposé, inertiel optionnel. Pas de vitesse ni de propulsion canonique inventée.

## États et transitions
Docked → launch → local-flight → orbital → approach → atmosphere → landing → landed. EVA et éjection sont des branches conditionnées par équipement, pression, vitesse relative et disponibilité du volume de sortie. L’éjection atmosphérique nécessite un dispositif adapté ; pas de garantie de survie. Annulation de l’approche possible. Voyage interstellaire via transition native, sans promettre une simulation continue de toutes les distances. Autopilote utilise les mêmes contraintes de collision et accès que le joueur.

## Contrat candidat
FlightState : shipInstanceId, worldKey, referenceFrameId, positionMeters, orientationQuaternion, velocityMetersPerSecond, angularVelocity, mode, controlOwner, destinationId, fuelState, damageState, pressureState, transitionId. Coordonnées ECEF double et repères locaux ENU ; repère inertiel en espace. Changement de repère conserve vitesse relative et orientation. Simulation fixe candidate 60 Hz ; interpolation visuelle seulement. Autorité unique sur les commandes ; transfert siège/EVA atomique. Sauvegarder état et transaction, jamais les particules. Aucune duplication de vaisseau lors du changement de caméra ou du retour.

## Streaming et HUD
Précharger corridor et site d’atterrissage ; à 28 000 km/h et 15 s, horizon théorique 116,67 km, en LOD grossier. Ne pas autoriser une approche à pleine vitesse si collision non prête ; ralentissement assisté explicite. HUD : horizon local, vitesse relative au sol, altitude avec datum, cap, vecteur vitesse, état propulsion, pression, destination, alerte collision. En orbite remplacer horizon par repère orbital. Symboles Yautja attestés ou marqués originaux. Références externes de gameplay : Elite Dangerous, No Man’s Sky, Star Citizen ; pas de reprise de leurs interfaces comme canon Yautja.

## Validation (ouverte)
| ID | Critère |
|---|---|
| FLT-01 | Voyage automatique natif préservé |
| FLT-02 | Même ID vaisseau dans toutes les vues |
| FLT-03 | Embarquement sans téléportation arbitraire |
| FLT-04 | Commandes remappables et accessibles |
| FLT-05 | Changement de repère sans saut de pose |
| FLT-06 | Vitesse relative conservée |
| FLT-07 | Approche sans terrain traversable |
| FLT-08 | Atterrissage sur volume autorisé |
| FLT-09 | Débarquement et retour au même appareil |
| FLT-10 | EVA conditionnée par pression et équipement |
| FLT-11 | Éjection cohérente avec état physique |
| FLT-12 | Rechargement pendant chaque transition |
| FLT-13 | Pas de duplication de cargo ou équipage |
| FLT-14 | Tests natifs sans régression |
| FLT-15 | Captures FPS/TPS et mesures PC/mobile |

P0 : vaisseau natif, Terre, Verdant, aller-retour. P1 : EVA, éjection, interception, stations. P2 : variantes de propulsion et autres atmosphères. Choix proposés, à valider par prototype. Aucun asset certifié. Suite V7.2 : cockpit interactif, commandes et sièges.

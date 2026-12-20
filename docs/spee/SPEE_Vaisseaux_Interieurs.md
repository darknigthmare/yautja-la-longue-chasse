# SPEE V0.5 — Vaisseaux et intérieurs

Statut : conception uniquement, 17 décembre 2026. Aucun modèle ni runtime produit.

## Sources et raccordement

Derniers commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Catalogue véhicule (34 notices) et galaxyRegistry.ts consultés directement. Le registre utilise des orbites normalisées pour la carte, non des distances physiques : ajouter un profil physique distinct, sans écraser les coordonnées existantes. Conserver missionPlanetName et les statuts active/surveyed/charted ; un corps cartographié ne devient pas automatiquement jouable.

Sources : https://github.com/darknigthmare/Yautja_Base/blob/main/catalog/vehicle.md ; https://github.com/darknigthmare/yautja-la-longue-chasse/blob/main/app/game/galaxyRegistry.ts . Les suites test:space:v7 à v11 précédemment repérées doivent être relues et exécutées avant toute migration.

## Catalogue prioritaire et provenance

| ID documentaire existant | Référence | Statut du catalogue |
|---|---|---|
| yautja-film-drop-pod-1987 | Capsule Predator | partial |
| yautja-film-mothership-1987 | Vaisseau mère | partial |
| yautja-film-ship-p2 | Predator 2 | partial |
| yautja-film-reference-vehicle-game-preserve-ship | Predators | to_verify |
| yautja-film-reference-vehicle-feral-scout | Prey | to_verify |
| yautja-film-reference-vehicle-avp-clan-ship | AVP | to_verify |
| yautja-film-reference-vehicle-wolf-cleaner-ship | AVP-R | to_verify |
| yautja-film-reference-vehicle-badlands-clan-craft | Badlands | to_verify |
| yautja-film-reference-vehicle-fugitive-escape-craft | The Predator | to_verify |
| yautja-print-zeere-za | Rage War | partial |
| yautja-print-blade-fighter | Figurine NECA | verified pour les fonctions du jouet |

Ne pas déduire une classe, une propulsion ou des dimensions officielles à partir d'une figurine ou d'une fiche générale. Helios, Perses, Liberté, Sandpiper : vérifier propriétaire et continuité avant classification. Les quatre créations Apex (barge, éclaireur, intercepteur, nettoyeur) doivent être évaluées pour réemploi, pas déclarées canoniques. Références primaires à collecter : plans larges, vues avant/arrière/profil, séquences de portes, cockpit et atterrissage, avec œuvre, édition et repère de scène. Les volumes non montrés sont des extensions originales signalées.

## Boucle embarquée

Réveil dans les quartiers, consultation des contrats, préparation à l'armurerie, soins, choix du compagnon, chargement de la soute, déplacement physique au cockpit, décollage, navigation, insertion, chasse, extraction, retour et exposition des trophées. Autoriser les raccourcis UI facultatifs sans supprimer la traversée immersive. Un vaisseau de clan peut héberger un appareil personnel ; son état reste persistant lorsque le joueur quitte le hangar.

## Modules et services

| Module | Interaction | Contraintes |
|---|---|---|
| Cockpit | pilotage, scanner, carte holo | siège, visibilité, commandes accessibles |
| Sas | entrée, sortie, cycle de pression | interverrouillage, état sauvegardé |
| Hangar | embarquer, amarrer, charger | gabarit appareil, réservation de place |
| Armurerie | équipement, maintenance | inventaire unique, pas de duplication |
| Atelier | customisation et réparations | pièces compatibles, aperçu avant achat |
| Médical | soins, diagnostic | réutiliser medicomp et blessures |
| Trophées | exposition et consultation | propriété et provenance conservées |
| Quartiers | repos, journal | sauvegarde sûre |
| Chenil | compagnon, soins | respecter le système existant |
| Soute | objets, véhicules | masse et volume de gameplay |
| Capsules | insertion et récupération | capacité et disponibilité par modèle |
| Salle machines | énergie, maintenance | accès selon classe |
| Poste de clan | mandats et ordres | ne pas fusionner archives stratégiques sans migration |

Les petites capsules n'ont pas toutes ces salles. Chaque plan est un graphe de pièces, portes, ponts et services ; tester la connexité, les collisions, les dégagements de tête et les accès de toutes morphologies compatibles. Les échelles sont en mètres ; un gabarit Super Predator doit disposer d'animations et dégagements adaptés. Les ascenseurs transportent effectivement le personnage, sans téléportation invisible.

## Contrat technique proposé

ShipDefinition : id local, referenceIds, provenance, meshId, collisionId, dimensions estimées ou sourcées, cockpitAnchors, roomGraph, sockets, flightProfileId, atmosphereCapability, landingCapability, cargoCapacity, supportedMorphologies. ShipInstance : instanceId, ownerId, definitionId, position et orientation, velocity, parentFrameId, damage, energy, cargoRefs, dockState, pressureZones, cosmeticSelections, schemaVersion. Ne jamais confondre une définition et un exemplaire possédé. Les IDs de pièces cosmétiques restent partagés entre vues, les ressources graphiques restent indépendantes.

Repères : inertiel système, planétaire tournant, local tangent, vaisseau, pièce. Transformer position ET vitesse lors du changement de repère. Le joueur dans une cabine est simulé relativement à la coque ; éviter les tremblements dus aux grandes coordonnées. Floating origin côté rendu, coordonnées stables en sauvegarde. Un seul propriétaire de la simulation physique par entité ; transfert atomique au changement de scène.

## Machine d'états

Docked -> Boarding -> Seated -> Launch -> SpaceFlight -> Approach -> AtmosphericFlight -> Landing -> Landed -> Exit. Branches : PodInsertion, Abort, EmergencyLanding, Recovery, ReturnToOrbit, Docking. Chaque transition a des préconditions, un état de chargement, une possibilité d'annulation lorsque sûre et un checkpoint. Ne pas permettre la sortie à travers une porte fermée ni la disparition du vaisseau lors d'une erreur réseau. Le pilote automatique et le pilotage manuel partagent la même instance.

## Systèmes embarqués

Énergie répartie entre propulsion, services, camouflage et équipements selon les capacités de chaque modèle. Pression par compartiment, portes et fuites simulées dans un graphe ; réutiliser les règles existantes avant d'ajouter un second moteur. Dégâts localisés, alertes visuelles/sonores, réparations au hangar, mode de secours. La destruction doit avoir une règle de récupération claire et ne pas supprimer arbitrairement la progression. Les données de trafic et incidents sont fictives. Les règles d'oxygène et de gravité artificielle non attestées sont des choix de gameplay.

## Production graphique et sonore

Pour chaque appareil : référence multi-angle, silhouette, maillage extérieur, LOD, collision simplifiée, intérieur séparé, matériaux, points lumineux, portes, trains, rampes, cockpit, sièges, effets propulsion et camouflage. Animations indépendantes : entrée, assise, commandes, ouverture/fermeture, amarrage, sortie, déploiement pod, maintenance. SFX par état : ambiance, moteur, vibrations, sas, alertes, commandes. Pas de sprite étiré pour remplacer un vrai modèle 3D. Contrôler silhouette, proportions, profondeur, occlusion et continuité extérieur/intérieur. Prévoir vues FPS, troisième personne et stratégie avec même ID et état cosmétique.

## Budgets et chargement

Charger l'extérieur avant l'approche ; intérieur détaillé seulement si accessible. Portails de visibilité entre pièces, instancing des modules répétés, LOD extérieur, collisions simplifiées, audio virtualisé. Conserver la simulation minimale du vaisseau distant. Définir les budgets GPU/mémoire après profilage sur matériel cible ; 60 FPS PC et 30 FPS mobile restent des objectifs. Mode dégradé : navigation stratégique et intérieurs 2D existants restent disponibles.

## Lots et recette

SHIP-01 inventaire et correspondances ; SHIP-02 références et provenance ; SHIP-03 contrat de données ; SHIP-04 repères physiques ; SHIP-05 cockpit ; SHIP-06 graphe intérieur ; SHIP-07 sas et pression ; SHIP-08 hangar et amarrage ; SHIP-09 pods ; SHIP-10 énergie et dégâts ; SHIP-11 customisation ; SHIP-12 assets et audio ; SHIP-13 sauvegardes ; SHIP-14 QA et performance.

Recette : parcourir un intérieur sans collision bloquante ; s'asseoir et décoller ; changer de caméra sans perte d'état ; amarrer et ressortir ; lancer un pod et retrouver son appareil ; interrompre un chargement ; reprendre après sauvegarde en vol ; vérifier une porte et un compartiment endommagés ; vérifier inventaire et trophées sans duplication ; tester deux appareils distincts ; comparer les vues aux références ; profiler une approche avec hangar ; exécuter les régressions spatiales et campagne existantes. Fournir captures ingame 16:9, traces de performance et SHA du build. Aucun test n'est déclaré exécuté dans cette passe documentaire.

# YAUTJA — Seamless Planetary Exploration Engine (SPEE)
## Bible de conception cumulative V9.2 — 18 décembre 2026
Statut : spécification proposée, non implémentée. Projet cible : Yautja — La Longue Chasse. Référentiel partagé : darknigthmare/Yautja_Base. Dépôt jeu : darknigthmare/yautja-la-longue-chasse. L'ébauche existante dans Yautja Base reste à retrouver et fusionner ; Des registres natifs ont été consultés; l'audit exhaustif du code, de l'Excel et de la Bible native reste ouvert.

## 1. Vision et principes
Créer un univers persistant où le joueur peut quitter son vaisseau de clan, rejoindre un hangar, piloter un appareil personnel, voyager dans l'espace, approcher une planète, traverser son atmosphère, atterrir, chasser, puis repartir. La carte stratégique reste disponible à tout moment compatible avec le gameplay. L'expérience immersive est facultative ; voyage rapide, pilote automatique et cinématiques abrégées évitent les trajets répétitifs. La continuité visuelle est un objectif mesurable, non une promesse de chargement nul. Références : No Man's Sky pour la continuité, Mass Effect pour la carte stratégique, Predator/AVP pour les technologies et l'identité visuelle. Ne pas copier leurs assets sans droits.

## 2. Contrat de fidélité
- Terre : coordonnées WGS84, distances et reliefs réels à l'échelle 1:1 lorsque les données le permettent ; compression temporelle facultative, pas de déformation géographique cachée.
- Univers Yautja : reproduire les éléments documentés à partir de plusieurs références, distinguer canon, continuités alternatives, adaptation gameplay et original lore-friendly. Une référence unique ou une image générée ne prouve pas une fidélité 1:1.
- The Isle : archipel fictif ajouté dans une zone océanique à valider, sans remplacer d'île réelle. Conserver son identité, ses cartes, ses règles et ses sauvegardes.
- Géométrie réelle ne signifie pas intérieur réel : façades, mobilier, habitants et intérieurs manquants sont synthétiques et signalés comme tels. Ne pas reproduire de données privées ni de dispositifs de sécurité réels ; les scénarios de chasse et installations sensibles sont fictifs.

## 3. Boucle de jeu et états
Carte spatiale → approche → orbite → choix destination → préparation → rentrée → vol atmosphérique → atterrissage/largage → exploration → extraction → ascension → orbite. Chaque transition possède conditions d'entrée, annulation, sauvegarde, reprise après erreur et solution de secours. Le joueur peut passer du pilotage manuel au pilote automatique sans téléportation incohérente. En cas de données absentes, afficher une zone simplifiée clairement identifiée, ou proposer une destination disponible. Ne jamais déposer le joueur dans une tuile non prête.

### Déploiements
| Mode | Fonction | Contraintes |
|---|---|---|
| Vaisseau personnel | Pilotage complet, stockage, extraction | Surface compatible, énergie, gabarit |
| Pod | Descente guidée, correction de trajectoire, ouverture | Récupération ou extraction selon modèle |
| Largage individuel | Chute et équipement de freinage adapté | Altitude, atmosphère, équipement ; pas de parachute universel |
| Vaisseau de clan | Transport collectif, hangar, opérations | Capacité, règles de mission, appareils embarqués |
| Voyage rapide | Transition abrégée | Hors combat, destination prête, coûts cohérents |

### Pilotage
Cockpit FPS, caméra extérieure, carte stratégique et caméra cinématique. Commandes clavier/souris, manette et mobile si compatible. Assistance de stabilité, accélération temporelle optionnelle, inversion axes, réduction secousses et flashes. En orbite : scanner, sélection lat/lon, météo fictive ou simulée, aperçu terrain, choix du déploiement. En atmosphère : gravité, densité, traînée, visibilité, échauffement stylisé, altitude, vitesse, énergie et alertes. Pas de simulation aérodynamique exhaustive imposée au prototype. Atterrissage : pente, dégagement, état du terrain, animation train, poussière, bruit, ouverture et sortie. Décollage inverse avec récupération des compagnons et objets embarqués.

## 4. Terre : données et licences
| Source candidate | Usage | Vérification préalable |
|---|---|---|
| Natural Earth | Globe, frontières, côtes | Version et attribution |
| NASA Blue Marble | Texture orbitale | Droits du produit précis |
| OpenStreetMap | Routes, bâtiments, occupation | ODbL, attribution et obligations base dérivée ; pas de téléchargement massif des serveurs publics |
| Overture Maps | Empreintes et attributs | Licence par thème et provenance |
| IGN / cadastre ouvert | France, relief, parcelles | Licence de chaque jeu, date, couverture |
| Copernicus DEM | Altitude | Conditions de redistribution |
| Sentinel | Occupation des sols | Conditions et résolution |
| GEBCO | Bathymétrie | Attribution et limites |
| Google Maps/Earth | Référence ou service autorisé | Pas d'extraction, cache ou redistribution hors conditions ; exclure du pipeline par défaut |

Pipeline : acquisition autorisée → manifeste provenance/licence/date → normalisation CRS et unités → validation géométrique → découpage tuiles → simplification LOD → extrusion bâtiments → matériaux régionaux → génération végétation → collisions/navigation → publication versionnée. Préférer des extraits régionaux hors ligne au prototype. Les hauteurs manquantes sont estimées avec marqueur de confiance. Les frontières contestées nécessitent une politique d'affichage neutre. Les époques historiques utilisent des couches distinctes, jamais la carte contemporaine présentée comme historique exacte.

## 5. Monde vivant
Biomes : désert, forêt, jungle, montagne, neige, littoral, rural, urbain, industriel, océan. Saisons, cycle jour/nuit, fuseaux, météo et végétation cohérents. PNJ fictifs par rôle : civils, travailleurs, touristes, services, gardes et factions de mission ; horaires, déplacements, réactions, mémoire et simulation statistique hors écran. Faune régionale, véhicules génériques, transports, bateaux, commerces et bâtiments interactifs. Intérieurs procéduraux par typologie, chargés à la demande ; aucune reconstruction d'intérieur privé réel. Réutiliser les systèmes The Isle après audit, sans dupliquer les catalogues. Honneur, Bad Blood, exposition, trophées, équipement, blessures, compagnons et extraction doivent utiliser les systèmes communs existants. Missions dans des lieux fictifs ou adaptés ; pas de modélisation de vulnérabilités réelles.

## 6. The Isle et DLC
Un identifiant d'archipel et des coordonnées fictives stables ; entrée depuis menu, orbite, pod, vaisseau ou mission. Adapter les règles de sauvegarde selon mode solo/multijoueur ; pas de fusion aveugle des états. Préserver relief, zones maritimes, souterrains, installations et progression existants. DLC Predator, Predator 2, Prey, AVP, AVP-R : couches temporelles et lieux fictifs/connus, degré de certitude documenté. Ne pas inventer de coordonnées canoniques. Les missions historiques peuvent instancier une version distincte du même secteur.

## 7. Architecture proposée (à confirmer après audit)
CesiumJS pour globe et géoréférencement ; Three.js ou moteur existant pour gameplay ; éviter deux contextes GPU actifs si inutile. WGS84 → ECEF en double précision → repère local ENU et origine flottante. Tuiles hiérarchiques quadtree/3D Tiles ; PMTiles pour données vectorielles ; glTF/GLB pour modèles ; workers pour décodage/génération ; IndexedDB pour cache versionné. Ne pas imposer une migration moteur avant benchmark. Interfaces : PlanetRegistry, GeoProvider, TileScheduler, TerrainSampler, FlightController, TransitionCoordinator, WorldSimulation, SaveAdapter, AssetRegistry, Telemetry. Chaque interface doit pouvoir être remplacée ou simulée en test.

### Contrats de données
- Planet: id, type, radius, gravity, atmosphere, rotation, terrainProvider, epoch, loreStatus, sourceRefs.
- GeoLocation: planetId, lat, lon, altitude, datum, epoch, sectorId ; coordonnées normalisées, unités SI.
- Tile: id, bounds, lod, sourceVersion, checksum, license, confidence, dependencies, state.
- LandingRequest: destination, vehicleId, deploymentMode, seed, missionId, readiness.
- WorldEntity: stableId, archetypeId, location, stateDelta, owner, simulationTier.
- Save: schemaVersion, planetId, epoch, position, vehicle, inventory, mission, worldDeltas, seed, lastSafeState.
Identifiants stables et migrations testées ; séparation données de référence, assets et état mutable. Déduplication par identifiant canonique et hash ; variantes cosmétiques ne deviennent pas de nouveaux objets sans raison.

## 8. Streaming et performances
| Niveau indicatif | Contenu |
|---|---|
| 400 km | Globe, continents, atmosphère |
| 100 km | Relief continental |
| 50 km | Régions et météo |
| 12 km | Routes, villes, forêt |
| 1 km | Bâtiments, végétation, véhicules simplifiés |
| 250 m | Collisions, interactions, PNJ détaillés |
| Sol | Simulation locale complète |
Les seuils sont des hypothèses : utiliser erreur écran, vitesse, budget mémoire et temps de frame. Précharger le corridor de vol et la destination, prioriser terrain/collisions avant décor, annuler les requêtes obsolètes, limiter concurrence, hystérésis LOD, cache LRU et quotas. Fallback parent si enfant absent. Transition atomique quand terrain, collisions, spawn et sauvegarde sont prêts. Origine flottante : déplacer monde, physique, particules et caméra ensemble ; conserver coordonnées absolues en double précision. Frustum/occlusion culling, HLOD, instancing, textures compressées, résolution dynamique, budgets par frame. Simulation hors écran par agrégats, promotion/démotion sans duplication de PNJ. Pas de téléchargement de la Terre entière au démarrage.

### Cibles initiales à mesurer
60 fps desktop (16,7 ms), 30 fps profil réduit (33,3 ms), budgets mémoire et réseau définis après mesure sur matériel cible. Mesurer p50/p95/p99 frame time, pics de mémoire, taille cache, débit, délai de préparation, trous terrain, erreurs de coordonnées, nombre d'entités actives. Tester réseau lent, hors ligne, perte de contexte GPU, reprise après crash, traversée antimeridien/pôles, altitude négative, changement rapide de direction. Les objectifs ne sont pas des résultats acquis.

## 9. Vaisseaux et perspectives
Intérieurs visitables : cockpit, table holo, trophées, armurerie, atelier, médical, quartiers, soute, hangar, sas, pods et compagnons selon classe. Modèles documentés fidèles, extensions originales étiquetées. Synchroniser équipement, skins et morphologies avec identifiants modulaires existants. Une même source géographique alimente vue 3D, FPS, guerre des clans RTS et 2.5D ; chaque mode possède sa géométrie, ses collisions et ses règles, sans étirer des sprites incompatibles. Les vues ne sont pas nécessairement interchangeables en temps réel au premier lot.

## 10. Autres planètes
Registre extensible : Yautja Prime (lore + original), réserves procédurales, mondes xénomorphes, Ingénieurs, planètes interdites, lunes, géantes gazeuses (pas de sol artificiel), stations (amarrage). Génération déterministe par seed et version ; gravité, atmosphère, météo, biomes, dangers et faune paramétrables. Partager le moteur, pas les textures ou comportements terrestres par défaut.

## 11. UI, audio et direction artistique
Globe rotatif, zoom continu, recherche géographique, filtres missions/biomes, repères The Isle, aperçu disponibilité des données, sélection déploiement, HUD altitude/vitesse/énergie/trajectoire, indicateur de chargement discret, mode accessible. VFX plasma, nuages, condensation, poussière, camouflage, transitions de vision. SFX moteurs, vibrations, sas, alarmes, silence spatial extérieur stylisé ; mixage intérieur distinct. Captures ingame 16:9 pour chaque jalon, avec comparaison aux références et mention des écarts. Les concepts générés ne sont jamais présentés comme captures réelles.

## 12. Prototype vertical
Zone proposée : secteur côtier de Marseille et environs, à confirmer ; scénario et population fictifs. Ajouter un secteur The Isle de test. Démontrer globe réel → sélection → vol → sol → déplacement → extraction → retour orbite → sauvegarde/reprise. Commencer par terrain et bâtiments simplifiés, puis enrichir. Ne pas attendre la couverture mondiale pour valider la boucle. Déploiement derrière feature flag, aucune régression des modes existants.

## 13. Documentation et validation
Chaque lot : ticket stable, sources et licences, décision technique, fichiers modifiés, tests exécutés et résultats, captures ingame, limitations, prochain lot. Synchroniser bible jeu, Excel existant et Yautja Base sans écraser les données. Statuts : proposé, audité, implémenté, testé, intégré, publié ; jamais confondre. Les décisions non validées incluent nom SPEE, Marseille, coordonnées The Isle, moteur, seuils et budgets. Aucun code ni asset publié par ce document.

## Avenant V0.2 — Raccordement aux fondations existantes
Lire SPEE_Audit_Integration.md avant toute implémentation. Le globe V96/V97, le registre galactique, les systèmes spatiaux, Preserve et Homeworld sont des points d'intégration, non des preuves d'un moteur 3D déjà disponible. Les archives de guerre restent isolées. La version Node du package diverge du README ; résoudre avec la CI. Conserver les identifiants Yautja Base et les statistiques propres au jeu.

## Avenant V0.3 — veille et pilotage
Avant chaque passe, actualiser les deux dépôts GitHub, comparer les SHA et les PR depuis le checkpoint précédent, puis documenter les impacts et les preuves. Voir `SPEE_Physique_Vol.md` pour le checkpoint du 17 décembre 2026, les contrats de vol, le streaming prédictif et les douze recettes VOL-01 à VOL-12. La PR #350 et la mention runtime V113 imposent une nouvelle inspection des interfaces The Isles ; ne pas se fier au README V99 seul. Conception uniquement, aucun code modifié.

## Avenant V0.4 — Géographie mondiale
Voir [SPEE_Terre_Geographie.md](SPEE_Terre_Geographie.md) pour le contrat WGS84/ECEF/ENU, les sources et licences, le pipeline de tuiles, les bâtiments, la population fictive, The Isles, les époques et les 14 lots GEO. Cette annexe prévaut sur les hypothèses géographiques antérieures en cas de divergence.

## V0.5 — Vaisseaux
Voir SPEE_Vaisseaux_Interieurs.md : catalogue sourcé, contrats, modules, transitions, production et QA.

## Avenant V0.6 — Monde vivant
Voir [Population et écosystèmes](SPEE_Population_Ecosystemes.md). Simulation multi-échelle, population fictive, faune régionale, persistance et contrats de transition. Statut documentaire uniquement.

## Avenant V0.7 — Générateur universel
Voir SPEE_Generateur_Planetes.md : profils physiques, cube-sphere, hydrologie, climat, biomes, civilisations, streaming et persistance. Préserver les IDs existants et séparer les contraintes sourcées des extensions originales.

## Avenant V0.8 — Optimisation
Voir SPEE_Optimisation_Streaming.md : ordonnanceur, repères, LOD, budgets, workers, résilience et 13 recettes. Les budgets et choix moteur restent à mesurer. Aucun développement effectué.

## V0.9 — The Isles
Voir [intégration planétaire](SPEE_The_Isles.md) : emprise fictive, adaptateur de coordonnées, transitions transactionnelles, navigation maritime et 12 lots ISL.

## V0.10 — Terre historique
Voir SPEE_Terre_Historique.md : profils temporels, continuités séparées, sources datées et 12 lots HIST.

## V0.11 — Maritime
Voir SPEE_Maritime.md : bathymétrie, immersion, véhicules, biomes, streaming et persistance. MAR-01 à MAR-14 restent à développer.


## Avenant V0.12 — économie et factions
Voir [SPEE_Economie_Factions.md](SPEE_Economie_Factions.md) : lots ECO-01 à ECO-12, marchés, trafic, diplomatie, transactions idempotentes, critères QA et prompt complémentaire. Dépôts revérifiés : 32018b8d et d9d23e0e, inchangés. Catalogue faction.md consulté (26 notices). Aucun runtime modifié ni testé.


## Avenant V0.13 — Persistance multiplanétaire
Voir [SPEE_Persistance.md](SPEE_Persistance.md), lots SAVE-01 à SAVE-13 : autorité des données, deltas, transactions, horloge, simulation distante, migrations et QA. Dépôts revérifiés : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Inchangés. Conception uniquement ; aucun test runtime.


## Avenant V0.14 — HUD et interfaces
Voir [SPEE_HUD_Interfaces.md](SPEE_HUD_Interfaces.md) : HUD-01 à HUD-14, états, télémétrie, biomask, perspectives, entrées, accessibilité et QA. Dépôts revérifiés : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Inchangés. Conception uniquement, aucun test runtime.


## Avenant V0.15 — Assets 3D
Voir [SPEE_Assets_3D.md](SPEE_Assets_3D.md) : ART-01 à ART-16, registre multi-vues, pipeline et lot vertical. Dépôts revérifiés : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Inchangés. Inventaire réel et Excel à auditer ; aucun asset ni code produit.


## Consolidation V1.0
Lire [SPEE_Guide_Reprise_V1.md](SPEE_Guide_Reprise_V1.md) en priorité : portes G0–G7, tranche verticale, arbitrages et révisions vérifiées. Aucun code ni test runtime effectué.

## Addendum V1.1 — audit ciblé
Consulter [SPEE_Audit_Technique_V11.md](SPEE_Audit_Technique_V11.md). Préserver bodyId, missionId, PlanetaryAccessV1 et horloge existante ; séparer coordonnées normalisées et physiques. Exécuter AUD-01 à AUD-10 avant intégration. Aucun test exécuté.

## Addendum V1.2 — Architecture
Voir [SPEE_Architecture_V12.md](SPEE_Architecture_V12.md). Contrats candidats, modules isolés, repères physiques distincts des projections de carte, transferts idempotents et tests ARCH-01 à ARCH-10. Avant implémentation, actualiser les deux dépôts (derniers commits retournés : Base 32018b8d, jeu d9d23e0e), vérifier Excel et conventions existantes. Aucun changement de code.

## Addendum V1.3 — Générateur urbain
Voir [SPEE_Villes_V13.md](SPEE_Villes_V13.md), CITY-01 à CITY-12. Sources et licences à valider, empreintes et hauteurs avec provenance, façades estimées signalées, intérieurs et missions fictifs, streaming et identifiants stables. Dépôts revérifiés : Base 32018b8d, jeu d9d23e0e. Aucun code ni test exécuté.

## Addendum V1.4 — Intérieurs
Consulter [SPEE_Interieurs_V14.md](SPEE_Interieurs_V14.md), INT-01 à INT-12. Enveloppe métrique, graphe de pièces, portails, morphologies, streaming et deltas persistants. Réutiliser V21/V22 après audit ; intérieurs privés fictifs. Dépôts revérifiés : Base 32018b8d, jeu d9d23e0e. Aucun code ni test runtime.

## Addendum V1.5 — IA
Voir SPEE_IA_V15.md : profils, perception, mémoire, navigation, simulation multi-échelle, contrats candidats et lots AI-01 à AI-14. Dépôts vérifiés inchangés (32018b8d / d9d23e0e). Aucun code modifié ni test runtime exécuté. Audit IA et Excel à faire. Prochaine passe V1.6 : chasse terrestre 3D.

## Extension V1.6 — Chasse 3D
Voir [SPEE_Chasse_3D_V16.md](SPEE_Chasse_3D_V16.md). Appliquer HUNT-01 à HUNT-13 après audit, préserver les IDs et valider le prototype avant extension. Statut documentaire uniquement.


## Mise à jour V1.7
V1.7 : voir SPEE_Vehicules_V17.md pour combat spatial, équipages, hangars et véhicules multimilieux.


## Extension V1.8 — Missions dynamiques
Voir [SPEE_Missions_V18.md](SPEE_Missions_V18.md), MIS-01 à MIS-13. Génération déterministe, validation de faisabilité, instances versionnées, réservations, récompenses idempotentes, conséquences et adaptateurs 2D/3D. Dépôts consultés inchangés : Base 32018b8d, jeu d9d23e0e. Aucun code modifié ni test runtime ; audit Excel et missions existantes ouvert. Prochaine passe V1.9 : production graphique détaillée.


## Extension V1.9 — Pipeline graphique
Consulter [SPEE_Production_Graphique_V19.md](SPEE_Production_Graphique_V19.md), PIPE-01 à PIPE-14. Inventorier et dédupliquer avant création ; glTF/PBR, rigs par morphologie, sockets, budgets candidats, LOD, provenance et QA multi-vues. Dépôts consultés inchangés : Base 32018b8d / jeu d9d23e0e. Aucun code ni asset produit ; audit Excel et droits ouvert. V2.0 consolidation technique à suivre.


## Consolidation V2.0 — 17/12/2026
Consulter `SPEE_Cahier_Technique_V20.md` pour les jalons P00–P13, QA-01–15, critères de sortie, risques et workflow PR. Commencer par P00, actualiser les deux dépôts, préserver les IDs et sauvegardes. Aucun code ni test runtime exécuté dans cette passe.


## Extension V2.1 — Terrain sphérique
Voir [SPEE_Terrain_Spherique_V21.md](SPEE_Terrain_Spherique_V21.md), TER-01 à TER-12. Cube-sphère, datums, LOD, streaming, collisions et tests. Commits retournés inchangés : Base 32018b8d, jeu d9d23e0e. Aucun code ni test runtime ; audit Excel et licences ouvert. Appliquer avant P03, après P00–P02.


## Extension V2.2 — Atmosphères et météo
Voir [SPEE_Atmospheres_V22.md](SPEE_Atmospheres_V22.md), ATM-01 à ATM-13. Profils physiques, météo déterministe, rendu multi-échelle, effets gameplay, persistance et QA. Commits retournés inchangés Base 32018b8d / jeu d9d23e0e. Appliquer après terrain V21 ; audit Excel et runtime ouvert. Prochaine passe V2.3 gravité et collisions.


## Extension V2.3 — Gravité et collisions
Voir [SPEE_Gravite_Physique_V23.md](SPEE_Gravite_Physique_V23.md), PHY-01 à PHY-14. Référentiels mobiles, pas fixe, CCD, locomotion morphologique, EVA et flottabilité. Commits retournés inchangés Base 32018b8d / jeu d9d23e0e. Choix moteur et seuils candidats ; aucun test runtime. Prochaine passe V2.4 biomes avancés.


## Extension V2.4 — Biomes avancés
Voir [SPEE_Biomes_V24.md](SPEE_Biomes_V24.md), BIO-01 à BIO-13. Réutiliser BiomeId après audit ; climat, écotones, habitats, instances stables, Predkour et persistance. Base 32018b8d / jeu d9d23e0e inchangés. Aucun code ni test runtime ; Excel et licences ouverts. Prochaine passe V2.5 routes et transports.


## Extension V2.5 — Routes et transports
Voir [SPEE_Transports_V25.md](SPEE_Transports_V25.md), TRN-01 à TRN-13. Graphe multimodal, provenance, géométrie, circulation agrégée, transitions et persistance. Base 32018b8d / jeu d9d23e0e inchangés. Aucun code ni test runtime ; Excel et licences ouverts. Prochaine passe V2.6 destruction persistante.


## Extension V2.6 — Destruction persistante
Voir [SPEE_Destruction_V26.md](SPEE_Destruction_V26.md), DST-01 à DST-13. États modulaires, mutations transactionnelles, patches locaux, collisions et navigation synchronisées, réparation et persistance. Base 32018b8d / jeu d9d23e0e inchangés. Aucun code ni test runtime ; Excel et audit des destructibles ouverts. Prochaine passe V2.7 audio spatial.


## Mise à jour V2.7 — Audio spatial
Voir [SPEE_Audio_V27.md](SPEE_Audio_V27.md). Lots AUD-01 à AUD-14 ; réutiliser le manifeste et les tests audio existants après audit. Commits inchangés : Base 32018b8d, jeu d9d23e0e. Web Audio et budgets candidats ; aucun code, son ni test runtime produit. Prochaine passe V2.8 : systèmes stellaires.


## Mise à jour V2.8 — Systèmes stellaires
Voir [SPEE_Systemes_Stellaires_V28.md](SPEE_Systemes_Stellaires_V28.md). STL-01 à STL-13 : audit, identités, unités, orbites, barycentres, génération, validation, éclairage, anneaux, stations, persistance, performances et fidélité. Séparer carte et physique ; conserver les IDs et la provenance. Commits vérifiés : Base 32018b8d, jeu d9d23e0e. Spécification uniquement ; Excel et tests runtime ouverts. Cycle 3 : 8/10.

## Mise à jour V2.9 — World Studio
Voir [SPEE_World_Studio_V29.md](SPEE_World_Studio_V29.md) : 16 modules, EDT-01 à EDT-14, schémas partagés, édition transactionnelle, export versionné et prototype The Isles. Audit préalable de la page dev et des deux dépôts ; commits inchangés depuis V2.8. Spécification uniquement, aucune implémentation ni validation runtime. Prochaine étape V3.0.

## Consolidation V3.0
Voir [SPEE_Consolidation_V30.md](SPEE_Consolidation_V30.md) : gates G00–G10, parcours vertical slice, critères mesurables candidats, risques et contrat de reprise. Commits retournés inchangés Base 32018b8d / jeu d9d23e0e. Priorité G00 : audit réel avant implémentation ; aucun code ni test runtime dans cette passe.

## V3.1 — Yautja Prime
Voir [annexe V3.1](SPEE_Yautja_Prime_V31.md), lots YP-01 à YP-13. Priorité aux identifiants existants, références par continuité, prototype port-forge-chasse, extensions originales explicites. Statut : conception uniquement ; audit Excel et validation ingame ouverts. Commits retournés Base 32018b8d et jeu d9d23e0e.

## Addendum V3.2 — priorité à l’existant
Consulter [SPEE_Isles_Existant_V32.md](SPEE_Isles_Existant_V32.md). Les registres natifs de The Isles et les dix régions du monde natal priment sur les cartes conceptuelles antérieures. Importer les identifiants et règles, vérifier les échelles, ne pas recréer les contenus déjà présents. Classeur 47 feuilles identifié mais non lu directement.


## Addendum V3.3 — DLC historiques
Consulter [SPEE_Terre_DLC_V33.md](SPEE_Terre_DLC_V33.md). Priorité aux identifiants natifs Base et aux scripts film-plates/dlc existants ; auditer les manifestes et le classeur avant toute production. Séparer continuités et époques, préserver les sauvegardes. Statut : conception, aucun test runtime.


## V3.4 — Réserves existantes
Voir SPEE_Reserves_V34.md. Priorité aux identifiants natifs, huit missions et profils de reconnaissance ; respecter campaign-hunt / survey-expedition / orbital-only. RSV-01 à RSV-13 à valider. Audit Excel et assets ouvert. Aucun code modifié.


## V3.5 — Civilisations et espèces
Voir [annexe V3.5](SPEE_Civilisations_V35.md). Priorité aux identifiants natifs, River Ghost, Arcturiens, Amengi et autres espèces du lore; continuités séparées, aucune hostilité ou civilisation présumée. Audit des catalogues 56 espèces/variantes et 26 factions effectué; Excel et preuves primaires ouverts. CIV-01 à CIV-14 à implémenter.


## V3.6 — Bestiaire
Voir SPEE_Bestiaire_V36.md. Réutiliser les 11 IDs compagnons V56 et les 56 fiches documentaires espèces sans fusion automatique. BST-01 à BST-14 ouverts ; aucun clip natif déclaré pour les 11 compagnons. Audit Excel et preuves 1:1 ouverts.


## Mise à jour V3.7
Voir [Technologies modulaires](SPEE_Technologies_V37.md). 162 références armes relevées, audit des autres technologies ouvert (chemin technology.md introuvable). Préserver instance unique, variantes, sockets par morphologie et vues, sprites natifs, états et sauvegardes. TEC-01 à TEC-14 non exécutés. Prochaine passe V3.8 compatibilité 2D/2.5D/3D.


## V3.8 — Interopérabilité
Voir SPEE_Interop_V38.md. Autorité campagne unique, domaines PIT/RTS isolés, représentations dédiées par morphologie et vue, transfert transactionnel, INT-01 à INT-15. Dépôts inchangés selon derniers commits retournés ; tests natifs identifiés, non exécutés. Excel et schémas réels à auditer.

## Mise à jour V3.9 — Audit assets
Voir [SPEE_Audit_Assets_V39.md](SPEE_Audit_Assets_V39.md). Exécuter les audits natifs avant génération, conserver les identifiants, distinguer présence documentaire, fichier, raccord, test, fidélité et droits. AST-01 à AST-14 restent à valider. Les deux commits sont inchangés; Excel non inspecté directement.


## V4.0 — Lancement
Lire [SPEE_Lancement_V40.md](SPEE_Lancement_V40.md) en priorité. Gates G00–G10, tranche verticale, sources épinglées, critères et blocages. Les annexes antérieures restent historiques; priorité aux registres natifs. Aucun test runtime exécuté.

## Extension V4.1 — Géologie
Voir [SPEE_Geologie_V41.md](SPEE_Geologie_V41.md). Priorité aux altitudes et formes natives The Isles, DEM réel pour la Terre, génération déterministe pour mondes originaux. GEO-01 à GEO-14 restent à tester. Dépôts inchangés, registre relief relu ; Excel et runtime non vérifiés. Suite V4.2 hydrologie.

## Mise à jour V4.2 — Hydrologie
Voir [SPEE_Hydrologie_V42.md](SPEE_Hydrologie_V42.md). Préserver les huit réseaux natifs, leurs seuils et identifiants ; tester HYD-01 à HYD-14 avant extension Pelagos-M. Deux dépôts revérifiés, Excel et tests runtime ouverts. Prochaine passe V4.3 civilisations procédurales.

## Addendum V4.3 — Civilisations procédurales
Voir [SPEE_Civilisations_Procedurales_V43.md](SPEE_Civilisations_Procedurales_V43.md). Préserver les paramètres people natifs de The Isles, séparer espèce/culture/faction, protéger les civils, simuler les cohortes et ressources sans duplication. CIV-01 à CIV-14 à valider. Spécification uniquement ; Excel et tests ouverts. Suite V4.4 langues extraterrestres.

## Addendum V4.4 — Langues et communication
Voir [SPEE_Langues_V44.md](SPEE_Langues_V44.md). Préserver les corpus natifs, distinguer provenance et invention, partager les connaissances et états biomask entre perspectives. LNG-01 à LNG-14 non exécutés. Deux commits inchangés ; trois scripts audio confirmés, Excel et audit des lexiques ouverts. Prochaine passe V4.5 archéologie.

## Addendum V4.5 — Archéologie
Voir [SPEE_Archeologie_V45.md](SPEE_Archeologie_V45.md). Préserver les IDs et continuités des sites natifs ; distinguer preuve, hypothèse et création originale. Prototype Acheron-Tau après The Isles, puis Acheron-Sigma et pyramide AVP. ARC-01 à ARC-14 à tester ; aucun résultat runtime acquis. Dépôts inchangés (32018b8d / d9d23e0e), Excel non inspecté. Prochaine passe V4.6.

## Addendum V4.6 — Évolution biologique
Voir [SPEE_Evolution_V46.md](SPEE_Evolution_V46.md). Préserver les paramètres natifs de prédation/migration, auditer les modèles de substitution, séparer taxon/individu/caste/asset et verrouiller les traits documentés. EVO-01 à EVO-14 restent à exécuter. Aucun changement runtime. Suite V4.7 : colonisation.

## Addendum V4.7 — Colonisation
Voir [SPEE_Colonisation_V47.md](SPEE_Colonisation_V47.md). Préserver les 30 archives RTS et leurs 1080 territoires ; domaine campagne séparé, droits explicites, transactions de ravitaillement idempotentes. COL-01 à COL-14 ouverts. Dépôts inchangés, tests et Excel non vérifiés.


## Addendum V4.8 — Simulation galactique
Voir [SPEE_Simulation_Galactique_V48.md](SPEE_Simulation_Galactique_V48.md). Préserver planetaryOrbitV1, temps actif sauvegardé et archives RTS isolées. Simulation événementielle déterministe, fret transactionnel, matérialisation unique, critères GAL-01 à GAL-14 ouverts. Commits Base 32018b8d / jeu d9d23e0e ; aucun test runtime ni Excel inspecté. Prochaine étape V4.9.


## Addendum V4.9 — Découvertes procédurales
Voir [SPEE_Decouvertes_V49.md](SPEE_Decouvertes_V49.md). Préserver les IDs et restrictions de planetaryDestinationsV1 ; génération déterministe, preuves distinctes des hypothèses, journal partagé et récompenses idempotentes. DSC-01 à DSC-14 ouverts. Commits inchangés ; Excel et tests runtime non vérifiés. Suite V5.0.


## Addendum V5.0 — Consolidation AAA
Voir [SPEE_Consolidation_AAA_V50.md](SPEE_Consolidation_AAA_V50.md) pour la matrice G00–G12, priorités P0–P3, blocages B01–B09 et critères AAA-01–15. Commencer par G00; aucun test runtime ni implémentation certifiés. Les deux commits sont inchangés. Les extensions restent subordonnées au prototype The Isles.


## Addendum V5.1 — moteur graphique
Voir [SPEE_Moteurs_V51.md](SPEE_Moteurs_V51.md). Three.js 0.186.1 déclaré dans le package natif ; conserver comme candidat prioritaire, valider par spike comparatif ENG-01 à ENG-15 avant décision. Aucun benchmark exécuté.

## Addendum V5.2 — Pipeline géographique
Voir [SPEE_Pipeline_Geographique_V52.md](SPEE_Pipeline_Geographique_V52.md). Réutiliser Natural Earth V97, valider licences par lot, ETL reproductible, datums et provenance par attribut, couche The Isles indépendante, 15 critères GEOETL ouverts. Aucun code ni test runtime ; commits Base 32018b8d et jeu d9d23e0e inchangés.

## V5.3 — Conversion des cartes
Voir [annexe MAP3D](SPEE_Conversion_Cartes_V53.md). Préserver IDs, graphes, missions et archives ; calibrer axes et échelle native avant conversion, profondeur inconnue documentée. Prototype Verdant puis Calder/Shallows/Ember. MAP3D-01 à 15 ouverts ; aucun test runtime. Dépôts inchangés : Base 32018b8d, jeu d9d23e0e.

## Addendum V5.4
Voir [pipeline modulaire](SPEE_Personnages_Modulaires_V54.md). Jungle Hunter étalon, IDs communs et représentations indépendantes, adaptation morphologique dédiée, MOD-01 à MOD-15 ouverts. Scripts natifs identifiés, non exécutés. Excel et inventaire 3D à vérifier.


## Addendum V5.5
Voir [SPEE_Batiments_Interieurs_V55.md](SPEE_Batiments_Interieurs_V55.md). Préserver les huit réseaux natifs et exceptions, valider BLD-01 à BLD-15, prototype Verdant puis Calder. Aucun code ni test exécuté ; Excel ouvert. Prochaine passe V5.6.

## Addendum V5.6
Voir [production des véhicules modulaires](SPEE_Vaisseaux_Modulaires_V56.md). Préserver les IDs et intérieurs natifs, auditer les assets, valider le parcours orbital de The Isles avant extension. VHC-01 à VHC-15 ouverts ; aucun code ni test runtime.


## Addendum V5.7
Voir [animations et locomotion](SPEE_Animations_V57.md). Base 32018b8d, jeu d9d23e0e. Préserver les fenêtres PIT, rigs dédiés et identité multivue. ANIM-01 à ANIM-15 ouverts. Aucun code ni test runtime; Excel non inspecté. Prototype Verdant, puis optimisation V5.8.


## Addendum V5.8
Voir [optimisation multiplateforme](SPEE_Optimisation_Multiplateforme_V58.md). Builds web vinext et desktop Vite confirmés dans package.json. PERF-01 à PERF-15 ouverts. Budgets expérimentaux, aucun benchmark ni code modifié. Excel ouvert. Prochaine passe V5.9.


## Addendum V5.9
Voir [validation automatisée et fidélité](SPEE_Validation_Visuelle_V59.md). QA3D-01 à QA3D-15 ouverts. Préserver les audits natifs, établir une baseline, capturer multivue calibrée et exiger revue humaine. Aucun test runtime exécuté ; Excel ouvert. Prochaine V6.0.


## Addendum V6.0 — Préproduction
Lire [SPEE_Preproduction_V60.md](SPEE_Preproduction_V60.md) en priorité pour les portes G00–G12 et PRE-01 à PRE-15. Les révisions sont contrôlées, les tests restent ouverts. Commencer par G00 ; ne pas engager les extensions avant la boucle jouable validée.


## Addendum V6.1
Voir SPEE_Inventaire_Personnages_V61.md : 16 identités relevées, 403 références globales annoncées, disponibilité 3D non vérifiée. Exécuter le rapprochement avant génération. CHAR3D-01 à 15 ouverts. Prochaine passe V6.2 : armes et équipements.


## Addendum V6.2
Consulter [inventaire équipements](SPEE_Inventaire_Equipements_V62.md). 162 références armes annoncées ; disponibilité 3D inconnue ; technology.md inaccessible (404). EQ3D-01 à 15 ouverts. Priorité Jungle Hunter, sans modification native.


## Addendum V6.3
Voir [SPEE_Inventaire_Vehicules_V63.md](SPEE_Inventaire_Vehicules_V63.md) : 34 fiches véhicules (6 verified, 8 partial, 20 to_verify), aucun statut 3D établi. Prochaine étape V6.4 espèces.


## Addendum V6.4
Voir [inventaire espèces](SPEE_Inventaire_Especes_V64.md). 56 fiches documentaires, pas 56 espèces uniques. Préserver IDs, continuités, castes et stades; vérifier les autres catalogues, Excel, fichiers et droits avant production. SPECINV-01 à 15 ouverts. Prochaine passe V6.5 faune et flore.

## Addendum V6.5
Voir [Inventaire faune et flore](SPEE_Inventaire_Faune_Flore_V65.md). Corriger les substitutions morphologiques après inventaire physique, conserver les IDs et règles natives, valider ECOINV-01 à 15. Excel et tests ouverts. Suite V6.6 bâtiments et architectures.


## Addendum V6.6
Voir SPEE_Inventaire_Architectures_V66.md : 43 zones natives relevées, 15 critères ARCHINV ouverts. Réutiliser les stamps, plans, coordonnées et réseaux existants ; vérifier les fichiers physiques et Excel avant production. Aucun code ni modèle produit. Prochaine passe V6.7 animations.


## Addendum V6.7 — Animations
Voir [inventaire V6.7](SPEE_Inventaire_Animations_V67.md). 18 familles candidates, 15 contrôles ANINV ouverts. Préserver les horloges PIT et les clips indépendants. Audit physique, Excel et tests à effectuer. Suite V6.8 VFX/SFX.


## Addendum V6.8
Voir SPEE_Inventaire_VFX_SFX_V68.md : 79 slots audio déclarés, matrice VFX/SFX et 15 critères ouverts. Réutiliser les IDs natifs, vérifier les fichiers et droits avant production. Prochaine passe V6.9 : matrice présents/manquants.


## Addendum V6.9
Voir [matrice de décision](SPEE_Matrice_Assets_V69.md). 13 lignes initiales, MAT-01 à MAT-15 ouverts. Séparer preuves documentaires, fichiers, compatibilité, intégration, fidélité et droits. Rechercher avant génération; aucune suppression automatique. Excel et audit physique ouverts. Suite V7.0.


## Addendum V7.0
Voir [SPEE_Production_Assets_V70.md](SPEE_Production_Assets_V70.md). Lots A00–A12 et critères PROD-01–15 ouverts. Priorité A00 : audit physique et Excel avant génération. Les sept cycles documentaires sont consolidés; aucun développement SPEE ni test runtime réalisé.

## Addendum V7.1
Voir [Pilotage immersif](SPEE_Pilotage_Immersif_V71.md). FLT-01 à FLT-15 ouverts ; conserver les voyages natifs, identité unique et transitions atomiques. Dépôts inchangés, Excel et tests runtime en attente.


## Addendum V7.2
Voir [Cockpits interactifs](SPEE_Cockpits_V72.md). Préserver V21/V22 et le voyage automatique ; contrôler CPK-01 à CPK-15 avant validation. Propositions non implémentées ; Excel et tests ouverts. Suite V7.3 exploration terrestre et Predkour.


## Addendum V7.3
Voir [Exploration et Predkour](SPEE_Exploration_Predkour_V73.md). Préserver les ancres stables, collisions et timings natifs ; prototype Verdant puis Calder. TRAV-01 à TRAV-15 ouverts. Excel et tests à vérifier. Prochaine passe V7.4 : exploration aquatique.

## Addendum V7.4 — Exploration aquatique
Voir [SPEE_Exploration_Aquatique_V74.md](SPEE_Exploration_Aquatique_V74.md). Préserver les seuils natifs V2 ; prototype Shallows puis Verdant/Calder et Pelagos-M. AQU-01 à AQU-15 ouverts ; aucune implémentation ni validation runtime.


## Addendum V7.5
Voir [Chasse et pistage](SPEE_Pistage_Chasse_V75.md). Préserver les onze identités légendaires natives, contrôler l’honneur séparément, traces déterministes et récompenses idempotentes. HTR-01 à HTR-15 ouverts. Revalider les deux dépôts, Excel et assets avant implémentation. Suite V7.6 : vie des civilisations.

## Addendum V7.6 — Vie des civilisations
Voir [annexe V7.6](SPEE_Vie_Civilisations_V76.md). Préserver les profils natifs jour/nuit et le code d’honneur ; simuler les routines par identité stable et temps actif. LIFE-01 à LIFE-15 ouverts. Excel et tests à vérifier. Suite V7.7.


## Addendum V7.7 — Vie à bord
Consulter [SPEE_Vie_Bord_V77.md](SPEE_Vie_Bord_V77.md). Préserver V21/V22, services et identités persistantes ; prototype P0 avant extensions. SHL-01 à SHL-15 ouverts. Actualiser les deux dépôts et inspecter Excel avant implémentation. Prochaine passe V7.8 : survie environnementale.


## Addendum V7.8 — Survie environnementale
Voir [SPEE_Survie_V78.md](SPEE_Survie_V78.md). Préserver les paramètres natifs, profils par espèce, exposition persistante, nutrition facultative. SUR-01 à SUR-15 ouverts. Actualiser les deux dépôts, inspecter Excel et tester avant intégration. Suite V7.9 : événements dynamiques.


## Addendum V7.9
Voir [Événements dynamiques](SPEE_Evenements_V79.md). Préserver les cinq événements natifs et les migrations ; ajouter un registre persistant déterministe, résolution hors écran et contrôles EVT-01 à EVT-15. Statut conception uniquement. Prochaine étape V8.0 consolidation immersive.


## Addendum V8.0 — Consolidation immersive
Voir [SPEE_Consolidation_Immersive_V80.md](SPEE_Consolidation_Immersive_V80.md). Lots I00–I07 et critères IMM-01 à IMM-15 ouverts. Parcours P0 continu, voyage rapide conservé, audit Excel et tests obligatoires avant validation. Aucun code modifié.


## Addendum V8.1 — Audit et migration
Voir [SPEE_Audit_Migration_V81.md](SPEE_Audit_Migration_V81.md). Bilan natif du 15 décembre relu, Excel non inspecté. MIG-01 à MIG-15 ouverts. Baseline, adaptateur lecture seule, migration à blanc, sauvegarde intacte et feature flag avant prototype. Suite V8.2 architecture des modules.


## Addendum V8.2 — Décision prioritaire de cohabitation
Les deux moteurs restent disponibles. Aucun remplacement ni migration destructive sans validation explicite de l’utilisateur. Mode historique par défaut proposé, SPEE facultatif avec sauvegardes isolées au départ et adaptateurs en lecture seule. La synchronisation de progression sera validée ultérieurement, jamais implicite. Voir [SPEE_Architecture_Cohabitation_V82.md](SPEE_Architecture_Cohabitation_V82.md). Critères COH-01 à COH-15 ouverts. Prochaine passe V8.3 : contrats de données.


## V8.3 — Contrats communs
Voir [SPEE_Contrats_Communs_V83.md](SPEE_Contrats_Communs_V83.md). Cohabitation obligatoire, catalogue documentaire en lecture seule, IDs locaux préservés, représentations indépendantes et sauvegardes isolées. DAT-01 à DAT-15 ouverts. Aucun code modifié.


## Addendum V8.4 — Yautja Base
Voir [Raccordement Base V8.4](SPEE_Raccordement_Base_V84.md). Réutiliser createRegistry et snapshot-v1 ; épingler commit, contrôler empreintes, staging et rollback. Aucun écrasement des IDs, stats ou saves ; deux moteurs cohabitent. BASE-01 à BASE-15 ouverts. Export non exécuté.


## V8.5 — Sauvegardes et cohabitation
Voir [SPEE_Sauvegardes_Cohabitation_V85.md](SPEE_Sauvegardes_Cohabitation_V85.md). Isolation initiale des slots et des écritures, import facultatif sur copie, aucune récompense remontée vers le moteur historique. SAVCO-01 à SAVCO-15 ouverts. Aucun code modifié. Prochaine passe V8.6 : pipeline automatisé.


## V8.6 — Pipeline automatisé
Voir [SPEE_Pipeline_Automatise_V86.md](SPEE_Pipeline_Automatise_V86.md). Préserver les pipelines historiques ; staging 3D isolé, inventaire en lecture seule, manifestes déterministes et CI séparée. PIPE86-01 à 15 ouverts. Aucun script exécuté. Suite V8.7.


## Addendum V8.7 — Validation parallèle
Voir [SPEE_Tests_NonRegression_V87.md](SPEE_Tests_NonRegression_V87.md). QA87-01 à QA87-15 ouverts. Baseline native obligatoire, SPEE désactivé par défaut, sauvegardes isolées, aucun remplacement ni régression accepté. Aucun test runtime exécuté.


## Addendum V8.8
Voir [SPEE_Diagnostics_V88.md](SPEE_Diagnostics_V88.md). Conserver /dev et les deux moteurs ; espace SPEE isolé, diagnostics en lecture seule, bac à sable sans écriture sur les saves réelles. DEV88-01 à DEV88-15 ouverts. Aucun test runtime exécuté.


## Addendum V8.9
Voir [tickets Codex](SPEE_Tickets_Codex_V89.md) : 15 tickets proposés, dépendances et critères ouverts. Cohabitation obligatoire, aucune écriture dans les sauvegardes historiques. Aucun code ni test runtime réalisé.


## Addendum V9.0 — lancement
Consulter [SPEE_Lancement_Codex_V90.md](SPEE_Lancement_Codex_V90.md). A01 audit seul en premier; cohabitation obligatoire, sauvegardes isolées, aucun remplacement ni publication sans autorisation. Tous les critères LAUNCH90 restent ouverts. Révisions vérifiées le 18 décembre 2026; recontrôler avant chaque lot.


## Addendum V9.1 — Biomask et visions
Voir [SPEE_Biomask_Visions_V91.md](SPEE_Biomask_Visions_V91.md). Profils par œuvre et morphologie, cycle physique du masque, détection séparée du rendu, sauvegardes isolées. VIS91-01 à 15 ouverts. Aucun code modifié ; audit natif des visions et Excel à faire. Prochaine passe V9.2 camouflage optique.


## Addendum V9.2
Voir [Camouflage optique](SPEE_Camouflage_V92.md). Préserver le moteur historique et les timings PIT ; profil 3D indépendant, détection multisensorielle, sauvegarde isolée. CLO92-01 à 15 ouverts. Prochaine passe V9.3 combat FPS/TPS.


## Addendum V9.3
Voir [SPEE_Combat_FPSTPS_V93.md](SPEE_Combat_FPSTPS_V93.md). Combat FPS/TPS à état unique dans SPEE, moteur historique intact, COM93-01 à 15 ouverts. Valeurs natives The Isles relues ; aucun test runtime. Suite V9.4 armes modulaires.


## V9.4 — Armes modulaires
Voir [SPEE_Armes_Projectiles_V94.md](SPEE_Armes_Projectiles_V94.md). Priorité Jungle Hunter, contrats séparés par moteur, références Base sans fusion des statistiques. ARM94-01 à 15 ouverts ; aucun code ou test runtime.


## V9.5 — Trophées et cérémonies
Voir [annexe V9.5](SPEE_Trophees_Ceremonies_V95.md). Préserver le moteur historique, les identifiants et les sauvegardes. P0 : acquisition unique, retour au vaisseau et dépôt persistant. TRO95-01 à 15 ouverts. Prochaine passe V9.6 : compagnons, acolytes et montures.


## Addendum V9.6
Voir [SPEE_Compagnons_Montures_V96.md](SPEE_Compagnons_Montures_V96.md). Préserver les onze identités V56, séparer originaux et références officielles, isoler les sauvegardes et valider COMP96-01 à 15 avant livraison. Prochaine passe V9.7.


## V9.7 — Prothèses et blessures
Voir [SPEE_Protheses_Blessures_V97.md](SPEE_Protheses_Blessures_V97.md). Préserver les six slots V180, cosmétique historique, choix volontaire, soins et atelier distincts. PRO97-01 à 15 ouverts. Aucun code ni test runtime.


## Addendum V9.8
Voir [SPEE_Pieges_Technologies_V98.md](SPEE_Pieges_Technologies_V98.md). Préserver les dispositifs natifs ; identités et événements uniques, sauvegardes séparées, effets de jeu abstraits. TRP98-01 à 15 ouverts. Aucun test runtime ni modification GitHub.


## Addendum V9.9
Voir [SPEE_Honneur_Alignement_V99.md](SPEE_Honneur_Alignement_V99.md). Honneur, rang, fonction, statut juridique et alerte locale distincts ; journal idempotent et sauvegardes séparées. HON99-01 à 15 ouverts. Aucun code modifié. Suite V10.0 consolidation.


## Addendum V10.0
Voir [SPEE_Consolidation_Interactions_V100.md](SPEE_Consolidation_Interactions_V100.md) : consolidation V9.1–V9.9, critères INT100 ouverts, P0 observation et retour, cohabitation obligatoire. Aucun code modifié. Audit Excel et preuves runtime à effectuer.


## Mise à jour V11.0 — 20 décembre 2026

La [consolidation V11](SPEE_Consolidation_V110.md) fixe le premier parcours à démontrer. Le Clan Ship sert de base. Le joueur doit partir dans un appareil personnel, se poser à Verdant, reconnaître le terrain et revenir dans le même appareil. Une reprise ne doit créer ni double de l'équipement ni second rapport. La sauvegarde du jeu historique reste séparée.

Pour toute évolution, consulter les [dépendances et arbitrages](SPEE_Dependances_V106.md) et les [scénarios de validation](SPEE_Validation_Ingame_V108.md). Les 150 critères de la [matrice Excel](SPEE_Matrice_V11.xlsx) restent ouverts. La boucle est un objectif de production.


## V12.0 — Audit post-PR du 24 décembre 2026

Lire [la consolidation V12](SPEE_Consolidation_V120.md) et [les contrats de production V12](SPEE_Contrats_Production_V120.md). Ils complètent la matrice V11 sans effacer ses critères historiques. Les PR fusionnées ne constituent pas une certification de gameplay; les PR ouvertes doivent être contrôlées avant intégration. Préserver la cohabitation 2D/3D.


### V12 — Parité fonctionnelle No Man's Sky
Voir [47 familles de mises à jour et adaptations Yautja](SPEE_NMS_Extensions_V120.md), du jeu initial à 7.16. Couverture par famille, sous-tickets et correctifs individuels à auditer. Aucun élément original ne doit être présenté comme canon.


### V12 — Backlog atomique NMS
[120 capacités à rapprocher du runtime](SPEE_NMS_Backlog_Atomique_V120.md), réparties en neuf domaines. Ne pas additionner mécaniquement aux critères V11 et tickets V12 : dédupliquer par fonctionnalité et preuve.


### V12 — Spécifications verticales NMS
- [Navigation et pilotage : 14 fiches](SPEE_NMS_Navigation_Detail_V120.md).
- [Chantier naval et vaisseaux habitables : 62 fiches](SPEE_NMS_Chantier_Naval_V120.md).
Ces exigences complètent les registres précédents; dédupliquer avant implémentation, préserver les coques officielles et la cohabitation 2D/3D.

- [Activités galactiques : 31 fiches stations, épaves, EVA, économie et abordages](SPEE_NMS_Activites_Galactiques_V120.md). Réutiliser les systèmes de signaux, avaries, abordage et soute existants; vérifier les PR avant développement.

- [Mondes, océans, atmosphères et écosystèmes : 47 fiches](SPEE_NMS_Mondes_V120.md). Réutiliser les générateurs, faune, climat et LOD existants; vérifier les 864 espèces, 208 colosses et 24 catastrophes annoncés, notamment les réactions des compagnons.

- [Bases, tanières, colonies, réserves et forteresses : 45 fiches](SPEE_NMS_Bases_Colonies_V120.md). Réutiliser camps, cités, salles, sièges et réserves existants; propriété, population et ressources persistantes.

- [Compagnons, montures, génétique et arènes : 42 fiches](SPEE_NMS_Compagnons_Arenes_V120.md). Réutiliser les meutes, montures et colosses existants; séparer espèces attestées, règles originales et modes PIT.

- [Survie, ressources, forge, agriculture et économie : 50 fiches](SPEE_NMS_Survie_Artisanat_V120.md). Préserver la priorité chasse/honneur, réutiliser inventaires et ateliers natifs, transactions atomiques et recettes originales identifiées.

- [Grandes Chasses et expéditions : 21 adaptations proposées et 12 contrats transversaux](SPEE_NMS_Grandes_Chasses_V120.md). Relevé exhaustif des expéditions officielles et redux encore requis; archives permanentes, sauvegardes isolées et récompenses idempotentes.

- [Factions, diplomatie, langues et flottes : 39 fiches](SPEE_NMS_Factions_Flottes_V120.md). Séparer espèce, clan, rang, fonction, honneur, réputation et statut juridique; réutiliser guerre de clans et systèmes d'honneur existants.

- [Véhicules, exosquelettes et logistique : 38 fiches](SPEE_NMS_Vehicules_Logistique_V120.md). Réutiliser speeder, montures, plongée, avaries et soute; véhicules officiels sourcés et variantes originales distinctes.

- [Technologies extraterrestres, synthétiques et anomalies : 38 fiches](SPEE_NMS_Technologies_Anomalies_V120.md). Réutiliser capteurs, visions, signaux et missions; séparer technologies attestées et extensions originales.

- [Rendu, animation, audio, performance et accessibilité : 48 fiches](SPEE_NMS_Rendu_Performance_V120.md). Réutiliser moteur et LOD existants, mesurer GPU réel et audio, VR conditionnelle, fidélité sourcée.


## V12 — Norme impérative transversale
**Lecture obligatoire avant tout lot Codex/Claude Code : [Fidélité absolue 1:1 et qualité AAA next-gen](SPEE_NORME_FIDELITE_AAA_V120.md).** Cette norme s'applique à toutes les annexes, aux références Yautja_Base/Alien_Base, à la production d'assets et aux choix technologiques. Une adaptation NMS ne peut contredire un élément attesté. Certification et performances exigent preuves réelles.

- [Coopération, crossplay, cross-save et hubs : 26 fiches](SPEE_NMS_Cooperation_V120.md). Norme AAA et fidélité obligatoire; autorité serveur, droits, reprise et solo intact.

- [Plan d'exécution AAA : 40 lots techniques mesurables](SPEE_AAA_PLAN_EXECUTION_V120.md). Appliquer la norme impérative de fidélité; chaque optimisation exige preuve avant/après, fallback et rollback.

## V12 — Production parallèle technique et contenu
- [IA, animation et physique AAA : 21 lots](SPEE_AAA_IA_Physique_V120.md).
- [Contenu jouable, chasses et découvertes : 21 lots](SPEE_NMS_Contenu_Chasses_Decouvertes_V120.md).
Les deux axes avancent conjointement : contrats techniques partagés, scènes de validation issues du contenu, intégration verticale et norme de fidélité absolue obligatoire. Aucun système parallèle redondant.

- [Génération procédurale AAA : 26 lots](SPEE_AAA_PCG_Terrain_V120.md).
- [Mondes, biomes et réserves : 37 lots](SPEE_NMS_Contenu_Mondes_Biomes_V120.md).
Les zones officielles sont verrouillées par références; PCG pour zones non documentées et mondes originaux, sans substitution du canon.

- [Personnages modulaires AAA : 20 lots](SPEE_AAA_Personnages_Modulaires_V120.md).
- [Races, personnages et customisation : 25 lots](SPEE_NMS_Contenu_Personnages_Custom_V120.md).
Presets officiels verrouillés par variante et provenance, rig dédié si anatomie incompatible, créations originales séparées; norme AAA et fidélité obligatoire.

- [Combat, VFX et audio AAA : 18 lots](SPEE_AAA_Combat_VFX_V120.md).
- [Arsenal, visions et chasse Yautja : 23 lots](SPEE_NMS_Contenu_Arsenal_Visions_V120.md).
Réutiliser arsenal, visions, pièges, blessures et PIT existants; séparer logique de combat et rendu, variantes officielles sourcées et créations originales.

- [Cinématiques temps réel AAA : 15 lots](SPEE_AAA_Cinematiques_V120.md).
- [Campagnes Predator et AVP : 21 lots](SPEE_NMS_Contenu_Campagnes_V120.md).
Transitions atomiques, séquences conditionnelles, références scène par scène et sauvegardes isolées; norme AAA et fidélité obligatoire.

- [Architecture et intérieurs AAA : 18 lots](SPEE_AAA_Interieurs_Architecture_V120.md).
- [Vaisseaux, intérieurs et équipages : 24 lots](SPEE_NMS_Contenu_Vaisseaux_Interieurs_V120.md).
Graphe de compartiments commun, streaming et pression fictive, plans officiels verrouillés; ne pas certifier l'hybride #473 comme coque film exacte.

- [Faune et écosystèmes AAA : 18 lots](SPEE_AAA_Faune_Ecosystemes_V120.md).
- [Faune, montures et espèces du lore : 25 lots](SPEE_NMS_Contenu_Faune_V120.md).
Presets officiels immuables, génétique originale distincte, populations persistantes et réactions aux catastrophes; espèces sapientes traitées séparément.

- [Économie et transactions AAA : 16 lots](SPEE_AAA_Economie_Transactions_V120.md).
- [Commerce, forge et contrats Yautja : 24 lots](SPEE_NMS_Contenu_Economie_Forge_V120.md).
Stocks persistants, transactions atomiques et idempotentes, recettes fictives et provenance; réutiliser inventaires, soute et guerre des clans.

- [Batailles et stratégie AAA : 16 lots](SPEE_AAA_Batailles_Strategie_V120.md).
- [Guerres des clans et conflits galactiques : 24 lots](SPEE_NMS_Contenu_Guerres_Clans_V120.md).
Réutiliser #474, autorité commune RTS/TPS, simulation agrégée et persistance; objectif 1000 unités à mesurer, pas capacité acquise.

- [Univers persistant et mécanique orbitale AAA : 19 lots](SPEE_AAA_Univers_Orbites_V120.md).
- [Systèmes stellaires et exploration galactique : 24 lots](SPEE_NMS_Contenu_Univers_Stellaire_V120.md).
Séparer astronomie mesurée, compression gameplay, canon et ORIGINAL; coordonnées hiérarchiques, temps partagé et persistance; réutiliser #455/#484.

- [Interfaces AAA et HUD : 18 lots](SPEE_AAA_UI_HUD_V120.md).
- [Interfaces Yautja et encyclopédie : 24 lots](SPEE_NMS_Contenu_Interfaces_Codex_V120.md).
HUD officiels par variante, extensions modernes distinctes, source d'état commune, accessibilité et profilage; réutiliser interfaces existantes.

- [Moteur audio spatial AAA : 18 lots](SPEE_AAA_Audio_Spatial_V120.md).
- [Bibliothèque sonore Predator et Alien : 24 lots](SPEE_NMS_Contenu_Audio_Yautja_V120.md).
Fidélité sonore par variante et droits, spatialisation et audio LOD, perception IA indépendante du mixage, écoute humaine et profilage obligatoires.

- [Survie et états persistants AAA : 16 lots](SPEE_AAA_Survie_Physiologie_V120.md).
- [Survie, medicomp et progression Yautja : 24 lots](SPEE_NMS_Contenu_Survie_Medicomp_V120.md).
Réutiliser exposition #467, blessures #479 et survie existante; physiologie fictive par espèce, états persistants et soins atomiques; fidélité sourcée obligatoire.

- [Construction et colonies AAA : 18 lots](SPEE_AAA_Construction_Colonies_V120.md).
- [Bases, domaines et colonies Yautja : 24 lots](SPEE_NMS_Contenu_Bases_Domaines_V120.md).
Construction modulaire, réseaux et production persistants, droits territoriaux, plans officiels verrouillés; réutiliser systèmes existants.

- [Physique des véhicules AAA : 18 lots](SPEE_AAA_Physique_Vehicules_V120.md).
- [Véhicules et transport Yautja/AVP : 24 lots](SPEE_NMS_Contenu_Vehicules_Transport_V120.md).
Réutiliser contrôleurs, speeder et avaries existants; physique adaptée aux milieux, occupants et cargaisons persistants, variantes officielles sourcées.

- [Fluides et rendu aquatique AAA : 18 lots](SPEE_AAA_Fluides_Abysses_V120.md).
- [Océans, abysses et chasses aquatiques : 24 lots](SPEE_NMS_Contenu_Oceans_Abysses_V120.md).
Profil liquide partagé entre rendu, physique, météo et IA; Oceanology-like à qualifier, variantes officielles sourcées et extensions originales distinctes.

- [Mondes souterrains AAA : 18 lots](SPEE_AAA_Souterrains_V120.md).
- [Pyramides, ruches et exploration souterraine : 24 lots](SPEE_NMS_Contenu_Souterrains_Ruines_V120.md).
Plans officiels verrouillés, génération volumétrique conditionnelle, solvabilité et persistance; réutiliser V241 et systèmes existants.

- [Climat et catastrophes AAA : 18 lots](SPEE_AAA_Climat_Catastrophes_V120.md).
- [Climats et événements planétaires : 24 lots](SPEE_NMS_Contenu_Climats_Planetaires_V120.md).
Réutiliser #467/#469/#471/#484, horloge climatique commune, réactions faune et compagnons, conséquences persistantes et profilage.

- [Végétation et canopée AAA : 18 lots](SPEE_AAA_Vegetation_Canopee_V120.md).
- [Flore extraterrestre et chasse en canopée : 24 lots](SPEE_NMS_Contenu_Flore_Canopee_V120.md).
Réutiliser #442/#480 après audit, graphe de branches, croissance et destruction persistantes; SpeedTree/Nanite-like à qualifier, flore officielle sourcée.

- [PNJ et simulation sociale AAA : 18 lots](SPEE_AAA_PNJ_Civilisations_V120.md).
- [Civilisations, habitants et culture Yautja : 24 lots](SPEE_NMS_Contenu_Civilisations_Culture_V120.md).
Identité persistante, horaires, relations, économie et réputation partagées; cultures attestées séparées des extensions originales; réutiliser PNJ existants.

- [Narration et missions AAA : 18 lots](SPEE_AAA_Narration_Missions_V120.md).
- [Campagnes, enquêtes et rivalités Yautja : 24 lots](SPEE_NMS_Contenu_Missions_Rivalites_V120.md).
Graphe de quêtes solvable, mémoire et rivaux persistants, récompenses idempotentes; réutiliser campagnes et grandes chasses. Prochaine consolidation : audit officiel NMS version par version et rapprochement code/PR/fiches.

- [Audit officiel NMS — tranche récente, 15 familles](SPEE_Audit_NMS_Officiel_Recent_V120.md). Source officielle consultée; rapprochements préliminaires, pas de verdict d'absence ni de nouveau décompte de fiches.

- [Audit historique NMS 1.x–4.x : 42 entrées](SPEE_Audit_NMS_Historique_V120.md). Résumés officiels et pistes de contrôle technique, lancement à sourcer séparément; pas de verdict runtime.

- [Registre NMS des 23 expéditions](SPEE_Audit_NMS_Expeditions_V120.md) — rapprochements candidats, jalons anciens à vérifier.
- [Contrat technique des expéditions](SPEE_AAA_Contrat_Expeditions_V120.md) — 12 exigences, déduplication avec grandes chasses obligatoire.

- [Audit approfondi expéditions 01–04](SPEE_Audit_Expeditions_01_04_V120.md) — 4 concepts existants, 28 jalons proposés, HUNTEXP-17 à rattacher à HUNTEXP-02 comme Redux; sources officielles et contrôles techniques.

- [Audit approfondi expéditions 05–08](SPEE_Audit_Expeditions_05_08_V120.md) — 4 concepts existants, 28 jalons proposés, sources officielles 2022, contrats de boucle isolée et Clan Ship.

- [Audit approfondi expéditions 09–12](SPEE_Audit_Expeditions_09_12_V120.md) — 4 concepts existants, 28 jalons proposés, sources officielles 2023–2024; fabrication en base, synthétiques, records et transfert Omega P0.

- [Audit approfondi expéditions 13–16](SPEE_Audit_Expeditions_13_16_V120.md) — 4 concepts existants, 28 jalons proposés; univers isolé, hordes, pêche et portails; sources officielles 2024.

- [Audit approfondi expéditions 17–20](SPEE_Audit_Expeditions_17_20_V120.md) — HUNTEXP-18–21, 28 jalons proposés, sources officielles 2025, contrats P0 construction navale et EVA.

- [Expéditions 21–23 et consolidation](SPEE_Audit_Expeditions_21_23_V120.md) — 21 jalons proposés, 3 candidats HUNTEXP-22–24, alias HUNTEXP-17 conservé; 23 familles rapprochées thématiquement, sources récentes à vérifier, audit code suivant.

- [Audit code P0 — stockage et transitions](SPEE_Audit_Code_P0_01_V120.md) — preuves statiques au SHA e20fdbf, cinq fichiers inspectés dont trois partiellement; aucun test exécuté.

- [Audit code naval 02](SPEE_Audit_Code_Naval_02_V120.md) — quatre coques, simulation V2, acquisition V89 et risques de persistance des avaries; cinq fichiers inspectés, deux partiellement, aucun test exécuté.

- [Audit code planétaire 03](SPEE_Audit_Code_Planetaire_03_V120.md) — culling WebGPU/CPU, terrain WGS84, nuages, herbes et écologie; cinq fichiers dont quatre partiellement inspectés, aucun benchmark.

- [Audit code aquatique et souterrain 04](SPEE_Audit_Code_Aquatique_Souterrain_04_V120.md) — six fichiers, houle analytique, lacs, crues, excavation et ruines; FFT et volumétrie non démontrées, aucun test exécuté.

- [Audit code galeries 05](SPEE_Audit_Code_Galeries_05_V120.md) — six fichiers, seconde couche praticable, limites 16 galeries/54 m, collisions, éboulements, streaming et recette proposée; aucun test exécuté.

- [Audit code faune 06](SPEE_Audit_Code_Faune_06_V120.md) — cinq fichiers, bestiaire déterministe, rendu instancié, chasse, chiens et montures; sept lots de recette, aucun test exécuté.

- [Audit code combat 07](SPEE_Audit_Code_Combat_07_V120.md) — cinq fichiers, arsenal V2, six visions, combat et camouflage; sept lots de contrôle, aucun test exécuté.

- [Audit code personnages 08](SPEE_Audit_Code_Personnages_08_V120.md) — sept fichiers, 22 presets, 19 types de masques, skinning et identité; huit lots de contrôle, aucun test exécuté.

- [Audit code civilisations 09](SPEE_Audit_Code_Civilisations_09_V120.md) — huit fichiers, villes, cinq PNJ, troc et trois types de missions; huit lots de contrôle, aucun test exécuté.

- [Audit code stellaire 10](SPEE_Audit_Code_Stellaire_10_V120.md) — sept fichiers, frontière 48 bits, orbites, navigation, registres bornés et rencontres; huit lots de contrôle, aucun test exécuté.

- [Audit code flottes 11](SPEE_Audit_Code_Flottes_11_V120.md) — six fichiers, trafic, Clan Ship, fret, siège et duel; huit lots de contrôle, aucun test exécuté.

- [Audit code industrie 12](SPEE_Audit_Code_Industrie_12_V120.md) — sept fichiers, inventaires Terre/exoplanètes, cinq améliorations, cinq recettes et récupération; huit lots de contrôle, aucun test exécuté.

- [Audit code construction 13](SPEE_Audit_Code_Construction_13_V120.md) — sept fichiers, quatre modules terrestres, vingt résidences, invités et forge; huit lots de contrôle, aucun test exécuté.

- [Audit code climats 14](SPEE_Audit_Code_Climats_14_V120.md) — neuf fichiers, huit profils, abris, météo, météores et migrations; huit lots de contrôle, aucun test exécuté.

- [Audit code audio 15](SPEE_Audit_Code_Audio_15_V120.md) — sept fichiers, synthèse, spatialisation stéréo, faune, météo et moteur partagé; huit lots de contrôle, aucun test exécuté.

- [Audit code graphismes 16](SPEE_Audit_Code_Graphismes_16_V120.md) — neuf fichiers, shaders, éclairage, textures, occlusion WebGL2 et ombres PCF; huit lots de contrôle, aucun benchmark exécuté.

- [Audit code véhicules 17](SPEE_Audit_Code_Vehicules_17_V120.md) — dix fichiers, Speeder, physique atmosphérique, insertion, atterrissage et treuil; huit lots de contrôle, aucun test exécuté.

- [Audit code interfaces 18](SPEE_Audit_Code_Interfaces_18_V120.md) — huit fichiers, neuf modes de commandes, HUD, atelier, atlas et accessibilité; huit lots de contrôle, aucun test exécuté.

- [Audit code coopération 19](SPEE_Audit_Code_Cooperation_19_V120.md) — six fichiers, salon trois joueurs, WebRTC, récompenses et contrat serveur Clan Wars; huit lots de contrôle, aucun test réseau exécuté.

- [Audit code persistance 20](SPEE_Audit_Code_Persistance_20_V120.md) — sept fichiers, 25 cas de tests déclarés, slots campagne et journal de reprise; huit lots, tests non exécutés.

- [Consolidation exécution 21](SPEE_Consolidation_Execution_21_V120.md) — dix PR SPEE ouvertes relues, dix gates de production et statuts de preuve; aucun test réexécuté.

- [Matrice maîtresse production 22](SPEE_Matrice_Production_22_V120.md) — quinze lots, dépendances, fichiers repères, critères et contrat agents; sprint initial proposé.

- [Tickets fondations 23](SPEE_Tickets_Fondations_23_V120.md) — seize tickets atomiques CORE/PERSIST/QA/HUNTER/COMBAT, dépendances, acceptation et rollback; non exécutés.

- [Tickets exploration et mondes 24](SPEE_Tickets_Exploration_24_V120.md) — 28 tickets SPACE/WORLD/TERRAIN/OCEAN/CAVE/CLIMATE/LIFE, dépendances et acceptation; non exécutés.

- [Tickets construction industrie flottes 25](SPEE_Tickets_Industrie_Flottes_25_V120.md) — 30 tickets BUILD/COLONY/INDUSTRY/ECONOMY/FLEET/VEHICLE/SHIPYARD; dépendances et acceptation, non exécutés.

- [Tickets narration et expéditions 26](SPEE_Tickets_Narration_26_V120.md) — 30 tickets QUEST/STORY/EXPEDITION/RITUAL/FACTION/DISCOVERY/EVENT; dépendances et acceptation, non exécutés.

- [Tickets chasseurs combat customisation 27](SPEE_Tickets_Chasseurs_Combat_27_V120.md) — 33 tickets HUNTER/ANATOMY/CUSTOM/ARMOR/WEAPON/COMBAT/MEDICOMP/TROPHY/VISION; non exécutés.

- [Tickets rendu audio performances 28](SPEE_Tickets_Rendu_Audio_28_V120.md) — 38 tickets RENDER/LIGHT/MATERIAL/STREAM/VFX/AUDIO/SFX/UI/PERF; non exécutés.

- [Tickets réseau cross-save publication 29](SPEE_Tickets_Online_Release_29_V120.md) — 27 tickets ONLINE/SERVER/SYNC/CROSSSAVE/COMMUNITY/SECURITY/RELEASE; non exécutés.

- [Index automatisable des 202 tickets](SPEE_Ticket_Index_V120.json) — extraction des sept annexes, 202 IDs uniques, graphe explicite sans cycle ni référence non résolue après mapping proposé NET-A03 vers SECURITY-002 + SERVER-001 + EXPEDITION-002. Priorités non explicites à revoir; aucun ticket exécuté.

- [Politique orchestrateur 31](SPEE_Orchestrator_Policy_V120.json) — 202 priorités (10 P0 explicites, 168 P1 et 24 P2 au total), 52 groupes de références partagées, 16 tickets sans référence structurée, transitions de statut et gates. Priorités proposées à revoir, conflits par nom de fichier non résolus, aucun agent lancé ni exécution automatique.

- [CLI orchestrateur 32](spee-orchestrator.mjs) — Node.js lecture seule : `node docs/spee/spee-orchestrator.mjs validate|next|conflicts|plan|status|report|evidence|fidelity|release-check`. Contrôle blob Git, IDs, dépendances et cycles; evidence/fidelity checklists seulement; publication refusée. CLI non exécutée dans cette passe.

- [Tests orchestrateur 33](spee-orchestrator.test.mjs) — neuf tests Node.js isolés, intégrité, doublon, dépendance, cycle, statut, altération, candidats et refus publication. Exécution : `node --test docs/spee/spee-orchestrator.test.mjs`. Tests écrits, non exécutés.

- [Cités extraterrestres et chasse aux primes — inspiration Prey 2](SPEE_Cites_Extraterrestres_Prey2_V120.md) — métropoles verticales originales, 12 quartiers, boucle de primes, technologies AAA et 12 tickets candidats hors index 202; références à vérifier.

- [Prey 2 — prototype urbain et carrière de primes](SPEE_Prey2_Vertical_Slice_V120.md) — trois fichiers déjà audités revisités, Khar'Vess original, contrats de données et 12 recettes proposées; aucun test exécuté.

- [Prey 2 — vie urbaine, commerces et transports](SPEE_Prey2_Vie_Urbaine_V120.md) — 24 lieux proposés, agendas persistants, économie, transport et 12 recettes; rattachement CITY existant, non exécuté.

- [Prey 2 — civilisations urbaines](SPEE_Prey2_Civilisations_Urbaines_V120.md) — 12 espèces originales candidates, séparation anatomie/culture, compatibilité habitats et 12 recettes; références officielles à vérifier, non exécuté.

- [Civilisations V2 — Mass Effect / Star Wars / Prey 2](SPEE_Prey2_Civilisations_V2_V120.md) — 24 espèces originales supplémentaires (36 candidates au total), six institutions, justice et compatibilité anatomique; non exécuté.

- [Civilisations V3 — mondes natals et flottes](SPEE_Prey2_Civilisations_V3_V120.md) — 24 nouvelles espèces originales candidates, total 60, habitats et compatibilité navale; non exécuté.

- [Civilisations V4 — fiches 01–12](SPEE_Prey2_Civilisations_Fiches_01_12_V120.md) — 12 mondes, 24 personnages, histoires, institutions, cultures et 12 quêtes originales proposées; non exécuté.

- [Civilisations V4 — fiches 13–24](SPEE_Prey2_Civilisations_Fiches_13_24_V120.md) — 12 mondes, 24 personnages, 12 quêtes supplémentaires; 24 fiches cumulées, non exécuté.

- [Civilisations V4 — fiches 25–36](SPEE_Prey2_Civilisations_Fiches_25_36_V120.md) — 12 mondes, 24 personnages, 12 quêtes et infrastructures multi-anatomies; 36 fiches cumulées, non exécuté.

- [Civilisations V4 — fiches 37–48](SPEE_Prey2_Civilisations_Fiches_37_48_V120.md) — 12 mondes, 24 personnages, 12 quêtes et habitats extrêmes; 48 fiches cumulées, non exécuté.

- [Civilisations V4 — fiches 49–60](SPEE_Prey2_Civilisations_Fiches_49_60_V120.md) — 12 origines, 24 personnages, 12 quêtes et flottes nomades; 60 fiches initiales cumulées, non exécuté.

- [Encyclopédie galactique JSON](SPEE_Galactic_Encyclopedia_V120.json) — extraction réelle des cinq annexes V4, 60 IDs uniques, aucun doublon normalisé de nom ou origine dans ce catalogue; rapprochement Base non effectué, anatomies et technologies structurées à compléter, aucun runtime.

- [Gouvernements et factions galactiques V1](SPEE_Galactic_Factions_V120.md) — 24 organisations candidates (6 reprises, 18 nouvelles), juridictions, traités, routes et simulation; non exécuté.

- [Civilisations V7 — 20 espèces et forces galactiques](SPEE_Civilisations_V7_Forces_Galactiques_V120.md) — 80 espèces candidates au total, 24 identités de factions, agriculture spatiale; JSON V5 reste à 60, non exécuté.

- [Civilisations V8 — fiches 61–80](SPEE_Civilisations_Fiches_61_80_V120.md) — 40 personnages, 20 quêtes, équipements et vaisseaux proposés, boucle agricole; encyclopédie JSON portée à 80 entrées, champs historiques/culturels des 20 nouvelles à compléter, non exécuté.

- [V9 — Stellar Dream et faune](SPEE_Civilisations_V9_Stellar_Dream_V120.md) — SUPPLANTE les entrées 076–080 Cloud Meadow des annexes V7/V8; registre actif corrigé, agriculture conservée, six familles de faune candidates; non exécuté.

- [Faune originale V1](SPEE_Faune_Originale_V1_V120.md) — 30 candidats non sapients, cinq familles de biomes, compagnons/montures conditionnels et simulation écologique; non exécuté.

- [Faune originale V2](SPEE_Faune_Originale_V2_V120.md) — 30 candidats supplémentaires, total documentaire 60, chasse, colosses, abyssaux et parasites fictifs; non exécuté.

- [Faune originale V3](SPEE_Faune_Originale_V3_V120.md) — 40 candidats supplémentaires, total 100 dont deux automates, chenils/écuries, montures et compagnons; non exécuté.

- [Registre faune JSON](SPEE_Fauna_Registry_V120.json) — 100 IDs uniques, 98 biologiques et 2 automates, extraction V1–V3; champs production non définis à null, rapprochement Base non effectué.
- [Contrat de production faune](SPEE_Faune_Production_V120.md) — fiche technique, prompt Codex/Claude Code et recette; non exécuté.

- [Faune V5 — fiches techniques 001–020](SPEE_Faune_Fiches_001_020_V120.md) — 20 profils chiffrés proposés, registre JSON actualisé, aucun équilibrage ni test validé.

- [Faune V6 — fiches techniques 021–040](SPEE_Faune_Fiches_021_040_V120.md) — 40 profils chiffrés cumulés, colosses et atmosphère, JSON actualisé; aucun test validé.

- [Faune V7 — fiches techniques 041–060](SPEE_Faune_Fiches_041_060_V120.md) — 60 profils chiffrés cumulés, léviathans, abyssaux, blindés et diagnostic fictif; JSON actualisé, aucun test validé.

- [Faune V8 — fiches techniques 061–080](SPEE_Faune_Fiches_061_080_V120.md) — 80 profils chiffrés cumulés, compagnons, chiens et montures, charge totale proposée; JSON actualisé, aucun test validé.

- [Faune V9 — fiches techniques 081–100](SPEE_Faune_Fiches_081_100_V120.md) — 100 profils chiffrés proposés cumulés, dont deux automates; JSON actualisé, zéro validé.

- [Faune V10 — 100 prompts individuels](SPEE_Fauna_Production_Prompts_V120.json) — profils épinglés, dépendances proposées et critères AAA; hors index 202, non exécuté.
- [Vagues de production faune](SPEE_Fauna_Production_Waves_V120.md) — 18 pilotes proposés et 82 extensions, gates 0–5.

- [Civilisations V11 — 80 prompts individuels](SPEE_Civilisations_Production_Prompts_V120.json) — registre actif épinglé, anatomies, vêtements, architectures, vaisseaux et critères AAA; hors index 202, non exécuté.
- [Vagues de production civilisations](SPEE_Civilisations_Production_Waves_V120.md) — 12 pilotes proposés et 68 extensions, gates 0–5.

- [Production galactique V12 — 24 prompts factions](SPEE_Galactic_Factions_Production_V120.json) — emblèmes, rôles, sièges, uniformes et flottes, sources épinglées; hors index 202, non exécuté.
- [Vagues de production factions](SPEE_Galactic_Factions_Production_Waves_V120.md) — 6 pilotes et 18 extensions, gates 0–5.

- [Production galactique V13 — villes et lieux](SPEE_Cities_Production_V120.json) — 6 villes et 24 modules, 30 prompts candidats; hors index 202.
- [Vagues de production urbaines](SPEE_Cities_Production_Waves_V120.md) — prototype Khar'Vess, recette et gates, non exécuté.

- [Production galactique V14 — 36 transports](SPEE_Transport_Production_V120.json) — 6 familles, prompts candidats hors index 202.
- [Vagues de production transports](SPEE_Transport_Production_Waves_V120.md) — 6 pilotes, 30 extensions, persistance et trafic; non exécuté.

- [Production galactique V15 — vaisseaux et stations](SPEE_Spacecraft_Production_V120.json) — 30 vaisseaux, 6 stations, 36 prompts candidats hors index 202.
- [Vagues de production spatiales](SPEE_Spacecraft_Production_Waves_V120.md) — 6 pilotes, 30 extensions, intérieurs et amarrage; non exécuté.

- [Production galactique V16 — mondes](SPEE_World_Production_V120.json) — 36 profils procéduraux, références d'origine extraites et non résolues; hors index 202.
- [Vagues de production mondes](SPEE_World_Production_Waves_V120.md) — 6 pilotes, 30 extensions, déterminisme et streaming; non exécuté.

- [Production galactique V17 — flore](SPEE_Flora_Production_V120.json) — 100 concepts et prompts, 10 familles, hors index 202.
- [Vagues de production flore](SPEE_Flora_Production_Waves_V120.md) — 10 pilotes, 90 extensions, Predkour, agriculture et rendu; non exécuté.

- [Production galactique V18 — ressources](SPEE_Resources_Production_V120.json) — 100 concepts et prompts, 10 familles, hors index 202.
- [Vagues de production ressources](SPEE_Resources_Production_Waves_V120.md) — 10 pilotes, 90 extensions, industrie et transactions; non exécuté.

- [Production galactique V19 — construction](SPEE_Building_Production_V120.json) — 100 modules et prompts, 10 familles, hors index 202.
- [Vagues de production construction](SPEE_Building_Production_Waves_V120.md) — 10 pilotes, 90 extensions, sockets et transactions; non exécuté.

- [Production galactique V20 — missions](SPEE_Missions_Production_V120.json) — 100 scénarios et prompts, 10 familles, hors index 202.
- [Vagues de production missions](SPEE_Missions_Production_Waves_V120.md) — 10 pilotes, 90 extensions, événements et persistance; non exécuté.

- [Production galactique V21 — découvertes](SPEE_Discovery_Production_V120.json) — 100 concepts et prompts, 10 familles, hors index 202.
- [Vagues de production archéologie](SPEE_Discovery_Production_Waves_V120.md) — 10 pilotes, 90 extensions, provenance et collections; non exécuté.

- [Production galactique V22 — climat](SPEE_Climate_Production_V120.json) — 100 profils et événements candidats, 10 familles, hors index 202.
- [Vagues de production climat](SPEE_Climate_Production_Waves_V120.md) — 10 pilotes, 90 extensions, météo et conséquences persistantes; non exécuté.

- [Production galactique V23 — biomes et sites](SPEE_Biomes_Production_V120.json) — 100 profils et prompts candidats, 10 familles, hors index 202.
- [Vagues de production biomes](SPEE_Biomes_Production_Waves_V120.md) — 10 pilotes, 90 extensions, terrain, cavernes et streaming; non exécuté.

- [Production galactique V24 — consolidation](SPEE_Content_Consolidation_V120.json) — 1042 IDs uniques, 14 sources épinglées, 170 candidats avec dépendance inconnue, 14 groupes de noms identiques.
- [Plan de consolidation et priorités](SPEE_Content_Consolidation_Plan_V120.md) — revue CITY, mutualisation, exécution non autorisée; index 202 inchangé.

- V25 — index technique étendu à 214 tickets (12 CITY), politique et fixture alignées, 1042 prompts sans référence inconnue; 11 vagues topologiques, zéro cycle selon recalcul JS. Tests Node non exécutés; aucun agent autorisé, merge ou deploy.

- [V26 — cartographie des références de fichiers](SPEE_File_Ownership_V120.json) — 107 noms documentaires, chemins non vérifiés, conflits potentiels.
- [Plan de coordination V26](SPEE_File_Ownership_Plan_V120.md) — lots d'audit et verrous exclusifs; non exécuté.

- [V27 — matrice de validation AAA](SPEE_Benchmark_Matrix_V120.json) — 214 tickets et 1042 contenus, preuves requises, NOT_RUN.
- [Protocole de benchmarks](SPEE_Benchmark_Protocol_V120.md) — trois profils provisoires, dix scènes, aucune mesure réelle.

- [V28 — matrice pipeline assets](SPEE_Asset_Pipeline_Matrix_V120.json) — 1042 candidats classés, audit requis.
- [Protocole assets 2D/3D](SPEE_Asset_Pipeline_Protocol_V120.md) — provenance, rigs, atlas, GLB, LOD et compression; non exécuté.

- [V29 — matrice audio](SPEE_Audio_Pipeline_Matrix_V120.json) — 70 catégories de cues candidates, liens techniques, audit requis.
- [Protocole audio AAA](SPEE_Audio_Pipeline_Protocol_V120.md) — spatialisation, mimicry, musique originale, droits et benchmarks; non exécuté.

- [V30 — matrice IA](SPEE_AI_Pipeline_Matrix_V120.json) — 80 capacités candidates, liens techniques, audit requis.
- [Protocole IA et populations](SPEE_AI_Pipeline_Protocol_V120.md) — décisions bornées, perception, simulation agrégée et validation; non exécuté.

- [V31 — matrice physique](SPEE_Physics_Pipeline_Matrix_V120.json) — 80 capacités candidates, audit requis.
- [Protocole physique AAA](SPEE_Physics_Pipeline_Protocol_V120.md) — repères, collisions, interactions et budgets; non exécuté.

- [V32 — matrice animation](SPEE_Animation_Pipeline_Matrix_V120.json) — 100 capacités candidates, audit requis.
- [Protocole animation AAA](SPEE_Animation_Pipeline_Protocol_V120.md) — rigs, IK, synchronisation et cinématiques; non exécuté.

- [V33 — matrice VFX](SPEE_VFX_Pipeline_Matrix_V120.json) — 100 capacités candidates, audit requis.
- [Protocole VFX AAA](SPEE_VFX_Pipeline_Protocol_V120.md) — shaders, effets, accessibilité et budgets; non exécuté.

- [V34 — matrice éclairage](SPEE_Lighting_Pipeline_Matrix_V120.json) — 100 capacités candidates, audit requis.
- [Protocole éclairage AAA](SPEE_Lighting_Pipeline_Protocol_V120.md) — illumination, ombres, HDR et budgets; non exécuté.

## Chapitre jouable 17 · Sillage

Depuis la [livraison 16](../spee-livraison/bible-spee-16.md), la [livraison 17](../spee-livraison/bible-spee-17.md) raccorde les éléments suivants au mode 3D.

- [Bord, cérémonies, comptoirs et capsule](../spee-livraison/bord-17.md). La première prise de quart, la remise du fret et le rappel d’une cérémonie sont jouables. Le rite et les quatre postes sont des créations du jeu. Les rubriques SHL et TRO restent à vérifier individuellement pour les autres situations.
- [Contacts des relevés et végétation](../spee-livraison/terre-17.md). La Terre garde sa protection. Les triangles mesurés sont des obstacles dans la zone chargée. Les bâtiments sans relevé utilisent les données cartographiques disponibles.
- [Visibilité](../spee-livraison/visibilite-17.md). Hi-Z et confirmation différée sur WebGL 2, repli conservateur si le test est indisponible. Mesurer sur un GPU physique avant d’attribuer un gain de cadence.
- [Passages et mémoire du vivant](../spee-livraison/persistance-17.md). Deux accès par galerie, identité de naissance et conservation bornée des régions.
- [Classeur de contrôle](../spee-livraison/SPEE-17-suivi.xlsx). Les essais manuels et les cotations initiales sont séparés des feuilles historiques.

## Chapitre jouable 18 · Traversées

Le [chapitre 18](../spee-livraison/bible-spee-18.md) prolonge le bord et les itinéraires de surface du chapitre précédent.

- [Vaisseau-mère](../spee-livraison/bord-18.md). Relève du pilote, équipement, consultation des archives, travail aux machines et intervention dans le sas.
- [Terre](../spee-livraison/terre-18.md). Accès aux toits par les rampes, franchissement des ponts à plusieurs niveaux et treuil depuis l’appui réel du joueur.
- [Univers](../spee-livraison/persistance-18.md). Accès latéraux aux galeries, éboulements partagés, reprise des pâturages et mémoire de 128 régions.
- [Rendu](../spee-livraison/visibilite-18.md). Dessin indirect du catalogue stellaire et préparation des anneaux de relief. Les essais logiciels ne mesurent pas la cadence sur matériel physique.
- [Classeur de contrôle](../spee-livraison/SPEE-18-suivi.xlsx). Deux feuilles nouvelles réunissent 19 parcours de recette et les 13 destinations du plan du bord. Les 32 feuilles précédentes sont conservées.

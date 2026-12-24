# SPEE V12 — Tickets exploration et mondes 24
Suite des fondations 23 et matrice 22. 28 tickets proposés, non exécutés. Priorité P1 sauf contrôles d'intégrité P0 hérités de PERSIST. TERRAIN/OCEAN/CAVE/CLIMATE sont sous-séries WORLD, pas nouveaux lots maîtres. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Fichiers repères à vérifier dans arbre et PR avant modification.

| Ticket | Dépendances | Fichiers repères | Travail | Acceptation |
|---|---|---|---|---|
| SPACE-001 | PERSIST-006 | starCatalog.ts, frontier.ts | Identités et génération versionnée | Même seed et ID après renommage/rechargement |
| SPACE-002 | CORE-003 | starflight.ts, spaceDrive.ts | Navigation et transitions | Aller-retour, inertie et arrivée sans collision |
| SPACE-003 | CORE-001 | solar.ts, starCatalog.ts; #484 | Orbites et étoiles accessibles | Comparer PR, continuité temporelle et repères |
| SPACE-004 | SPACE-001 | galaxyRoutes.ts | Atlas et découvertes | 65 systèmes, 257 observations, aucun crédit répété |
| SPACE-005 | SPACE-001 | starCatalog.ts; Base | Astres officiels et originaux | Source, continuité, coordonnées attestées ou estimées |
| WORLD-001 | CORE-001 | exoTerrain.ts; #476 | Réserves et biomes | Comparer quatre réserves, frontières et collisions |
| WORLD-002 | SPACE-001 | exoTerrain.ts, exoWeather.ts | PCG cohérent | Même monde après rechargement; climat adapté au biome |
| WORLD-003 | WORLD-002 | catalogues Base | Planètes officielles | LV-426, LV-223, monde natal et réserves : provenance avant certification |
| TERRAIN-001 | CORE-003 | PlanetTerrain.ts | Streaming et origine flottante | Rebase, pôles, antiméridien, aucune rupture visible |
| TERRAIN-002 | TERRAIN-001 | PlanetTerrain.ts, FrustumBatch.ts | Budget streaming/culling | Mesures p95, mémoire et files; comparer CPU/GPU |
| TERRAIN-003 | TERRAIN-001 | PlanetMaps.ts, planetWater.ts | Données géographiques | Distinguer DEM/OSM mesurés et détail procédural |
| TERRAIN-004 | PERSIST-006 | earthCuts.ts, exoTerrain.ts | Modifications durables | Retour après éviction, limites et migration |
| OCEAN-001 | TERRAIN-001 | planetOcean.ts, planetWater.ts | Continuité eau/terre | Côtes, profondeur, phase des vagues et collision |
| OCEAN-002 | OCEAN-001 | planetOcean.ts | FFT et flottabilité à évaluer | Prototype comparatif, conservation du fallback analytique |
| OCEAN-003 | OCEAN-001 | FloodView.ts, earthFlood.ts à inspecter | Crues et refuges | Séparer rendu et simulation, tests d'immersion |
| OCEAN-004 | OCEAN-002 | Base; modules aquatiques à rechercher | Abysses et espèces | Provenance, pression, vision et déplacement |
| CAVE-001 | TERRAIN-004 | gallery.ts, exoGalleries.ts | Galeries existantes | Entrée, plafond, obstruction, sauvegarde |
| CAVE-002 | CAVE-001 | ExoGround.ts, exoTerrain.ts | Branches et streaming souterrain | Prototype sans remplacer galeries; collision et budget |
| CAVE-003 | CAVE-001 | exoRuins.ts, exoRuinSession.ts | Ruines, pyramides et ruches | Identité site, lecture unique, source Base |
| CLIMATE-001 | WORLD-002 | exoClimate.ts, exoClimateSession.ts | Exposition et abris | Huit profils, fallback, reprise et dégâts |
| CLIMATE-002 | CLIMATE-001 | exoWeather.ts, ExoAtmosphere.ts | Météo et rendu | Transitions, vent, humidité, flash accessible |
| CLIMATE-003 | PERSIST-003 | exoEvents.ts, exoEventSession.ts | Événements durables | Éviction, collecte unique et reprise |
| CLIMATE-004 | CLIMATE-001 | exoEventSession.ts; autres catastrophes à inspecter | Réactions du monde | Faune, véhicules, bases; preuve par catégorie |
| LIFE-001 | SPACE-001 | exoBestiary.ts, ExoLife.ts | Identités espèces et individus | Seed stable, LOD et retour monde |
| LIFE-002 | LIFE-001 | exoHounds.ts, exoMounts.ts | Compagnons et montures | Adoption, rappel, identité et sauvegarde |
| LIFE-003 | CLIMATE-004 | planetEcology.ts, exoEvents.ts | Écologie et migrations | Réactions, cycles, simulation hors écran mesurée |
| LIFE-004 | PERSIST-003 | exoCitySession.ts, exoCampSession.ts | Civilisations et campements | Troc atomique, contrats, population persistante |
| LIFE-005 | LIFE-001 | Base; exoBestiary.ts | Espèces officielles et originales | River Ghost, Artucrian, Xénomorphes et autres : ID, source, anatomie et comportement |

## Contrats de livraison
Chaque ticket commence par comparer preuve main/PR et tests existants. Ajouter tests déterministes et rapport SHA, appareil, métriques et limites. Pour PCG conserver version générateur et ID stable; séparer cache et journal. Pour streaming mesurer CPU/GPU et mémoire avant fixer budgets. Pour contenu officiel, ID Base, source, variante, droits, dimensions et revue humaine; originaux distincts. Aucune technologie propriétaire UE5 déclarée native. Rollback : branche isolée, feature flag pour nouveaux chemins, sauvegarde exportée et migration testée, retour ancien rendu sans écraser données. Aucun merge/deploy. Préserver 2D/3D/PIT/RTS. Total 44 tickets planifiés cumulés, 1448 fiches et 135 fichiers inspectés inchangés; recouvrements, pas manquants uniques.

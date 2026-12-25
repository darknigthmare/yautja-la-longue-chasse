# SPEE V26 — Coordination des agents
214 tickets; 186 références renseignées, 28 absentes; 107 tokens de fichiers distincts, 51 partagés. Ce sont des noms documentaires, pas des chemins vérifiés. Recherche GitHub par exoCityPlan.ts sans résultat; elle couvre la branche par défaut, pas la branche audit. Inventaire exhaustif du tree non disponible via les actions actuelles. Ne pas inventer de chemin.

## Lots proposés
- CORE-001 : ancestry et inventaire Git, lecture seule.
- PERSIST-001 : clés et propriétaires de sauvegarde, lecture seule.
- HUNTER-001 : catalogue et provenance Base, lecture seule.
- COMBAT-001 : équipements et provenance Base, lecture seule.
- CITY-001 : audit exoCityPlan.ts, exoCityRules.ts, exoCitySession.ts, avant toute écriture CITY; condition opérationnelle, graphe inchangé.

## Conflits
- AudioScene.ts: TROPHY-002, AUDIO-001, AUDIO-002, AUDIO-004, AUDIO-005, SFX-001, SFX-003, SFX-004
- ExoCombatView.ts: WEAPON-003, COMBAT-004, MATERIAL-003, VFX-001, VFX-002
- starCatalog.ts: SPACE-001, SPACE-003, SPACE-005, SYNC-001
- galaxyRoutes.ts: SPACE-004, QUEST-003, DISCOVERY-001, EVENT-002
- exoTerrain.ts: WORLD-001, WORLD-002, TERRAIN-004, CAVE-002
- PlanetTerrain.ts: TERRAIN-001, TERRAIN-002, STREAM-004, PERF-002
- exoBestiary.ts: LIFE-001, LIFE-005, RITUAL-002, SYNC-003
- fieldHabitat.ts: BUILD-001, BUILD-002, COLONY-003, INDUSTRY-004
- fieldKit.ts: BUILD-001, INDUSTRY-001, INDUSTRY-003, ECONOMY-002
- exoHunt.ts: RITUAL-001, COMBAT-003, MEDICOMP-002, ONLINE-004
- ExoView.ts: RENDER-002, RENDER-004, LIGHT-001, LIGHT-003
- solarMaterials.ts: MATERIAL-003, STREAM-001, STREAM-002, PERF-002
- FrustumBatch.ts: TERRAIN-002, RENDER-001, PERF-001
- planetOcean.ts: OCEAN-001, OCEAN-002, VFX-004
- ExoAtmosphere.ts: CLIMATE-002, LIGHT-004, VFX-003
- exoEvents.ts: CLIMATE-003, LIFE-003, EVENT-001
- exoEventSession.ts: CLIMATE-003, CLIMATE-004, EVENT-001
- ExoLife.ts: LIFE-001, PERF-003, SYNC-003
- exoCampSession.ts: LIFE-004, COLONY-002, ECONOMY-001
- exoCityRules.ts: COLONY-002, QUEST-003, FACTION-002
- stationInterior.ts: INDUSTRY-003, ECONOMY-001, FLEET-005
- starTraffic.ts: FLEET-003, EVENT-002, PERF-003
- warSiege.ts: FLEET-004, FACTION-001, EVENT-003
- clanWarMultiplayerV126.ts: FACTION-004, SERVER-001, SECURITY-003
- yautjaHunter.ts: ANATOMY-002, CUSTOM-001, CUSTOM-004
- frontier.ts: SPACE-001, SYNC-001
- exoWeather.ts: WORLD-002, CLIMATE-002
- PlanetMaps.ts: TERRAIN-003, STREAM-001
- planetWater.ts: TERRAIN-003, OCEAN-001
- exoRuins.ts: CAVE-003, DISCOVERY-002
- exoRuinSession.ts: CAVE-003, DISCOVERY-002
- exoCitySession.ts: LIFE-004, COLONY-001
- spaceFinds.ts: INDUSTRY-002, DISCOVERY-003
- campaignCoopRewards.ts: ECONOMY-003, SECURITY-002
- hull.ts: FLEET-001, SHIPYARD-002
- starDamageSession.ts: FLEET-002, SHIPYARD-003
- clanDeck.ts: FLEET-004, FACTION-001
- planetFlight.ts: VEHICLE-002, SYNC-002
- exoMissions.ts: QUEST-001, QUEST-002
- exoHunter.ts: HUNTER-004, CUSTOM-001
- yautjaBody.ts: ANATOMY-001, MATERIAL-002
- yautjaArmour.ts: ARMOR-001, MATERIAL-002
- exoArsenal.ts: WEAPON-001, WEAPON-002
- VisibilityPass.ts: RENDER-001, PERF-001
- clanLight.ts: LIGHT-002, MATERIAL-001
- systems/sceneAudio.ts: AUDIO-001, AUDIO-003
- exoMonsters.ts: AUDIO-002, SFX-002
- inputs.ts: UI-001, PERF-004
- PlanetHud.tsx: UI-003, UI-004
- InstrumentPanel.tsx: UI-005, PERF-004
- campaignCoopNetV223.ts: ONLINE-001, SECURITY-001

## Contrat
Résoudre chaque token par git ls-files sur le SHA de travail; ambiguïté = bloqué. Verrou exclusif par chemin réel et propriétaire de système, revue des interfaces partagées, branches séparées, tests et preuve avant intégration. Aucun agent lancé, aucun test Node ou moteur, aucun merge/deploy. Index 214 inchangé.

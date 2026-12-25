# SPEE V12 — Tickets construction, industrie et flottes 25
Suite phases 23–24. 30 tickets proposés, non exécutés. COLONY sous BUILD, ECONOMY sous INDUSTRY, VEHICLE et SHIPYARD sous FLEET. Priorité P1 sauf intégrité transactionnelle P0 héritée. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Fichiers repères à vérifier avant modification.

| Ticket | Dépendances | Fichiers repères | Travail | Acceptation |
|---|---|---|---|---|
| BUILD-001 | PERSIST-003 | fieldHabitat.ts, fieldKit.ts | Construction/démontage atomique | Interruption à chaque écriture; aucun débit double |
| BUILD-002 | BUILD-001 | fieldHabitat.ts | Sockets et étages | Conserver quatre modules historiques; collision et migration |
| BUILD-003 | PERSIST-004 | systems/residenceV149.ts | Droits et propriété | Même propriétaire après transfert; refus accès non autorisé |
| BUILD-004 | BUILD-003 | systems/residenceForgeV1.ts | Mobilier et forge | Objet unique, matériaux et présence validés |
| COLONY-001 | BUILD-003 | systems/residenceLifeV150.ts, exoCitySession.ts | Population et métiers | Identité stable après absence |
| COLONY-002 | COLONY-001 | exoCampSession.ts, exoCityRules.ts | Production hors écran | Simulation bornée, résultats déterministes |
| COLONY-003 | BUILD-002 | fieldHabitat.ts | Réseau énergie et défense | Bilan énergétique, panne et reprise |
| COLONY-004 | COLONY-001 | Base; #476 | Architecture Yautja et colonies USCM | Source par bâtiment, originaux séparés |
| INDUSTRY-001 | PERSIST-002 | exoGear.ts, fieldKit.ts | Catalogue ressources et unités | Aucune équivalence implicite |
| INDUSTRY-002 | INDUSTRY-001 | spaceFinds.ts, ExoVeinView.ts | Extraction et récupération | Reçus uniques après éviction |
| INDUSTRY-003 | INDUSTRY-001 | fieldKit.ts, stationInterior.ts | Raffinage et recettes | Conservation quantités selon recette, refus sac plein |
| INDUSTRY-004 | INDUSTRY-003 | fieldHabitat.ts | Automatisation et recyclage | Files persistantes, annulation et reprise |
| ECONOMY-001 | PERSIST-003 | stationInterior.ts, exoCampSession.ts | Commerce atomique | Crash entre achat et retrait commande sans double débit |
| ECONOMY-002 | INDUSTRY-001 | fieldKit.ts | Stocks et prix | Stock non négatif, prix versionné |
| ECONOMY-003 | ECONOMY-001 | campaignCoopRewards.ts | Échanges et reçus | Identité propriétaire, replay refusé |
| ECONOMY-004 | ECONOMY-002 | Base; catalogues ressources | Marchands et économie du clan | Rôles et monnaies attestés ou originaux |
| FLEET-001 | PERSIST-004 | hull.ts, systems/shipAcquisitionV89.ts | Identité individuelle coque | Deux coques identiques avec avaries distinctes |
| FLEET-002 | FLEET-001 | starDamageSession.ts | Réparation et avaries | Paiement unique, interruption et reprise |
| FLEET-003 | FLEET-001 | starTraffic.ts | Équipages et trafic | Benchmark 32/128/512; distinguer PNJ et flotte possédée |
| FLEET-004 | FLEET-001 | warSiege.ts, clanDeck.ts | Commandement et batailles | Autorité siège, récompense et retour |
| FLEET-005 | FLEET-001 | stationInterior.ts | Fret et arrimage | Manifest unique, capacité et reprise |
| VEHICLE-001 | CORE-003 | systems/hunterSpeeder.ts | Adaptation Speeder 3D | Préserver 2D; unités et collisions validées |
| VEHICLE-002 | TERRAIN-001 | planetFlight.ts, physics.ts | Atterrissage et physique | Pente, obstacles, pas de temps |
| VEHICLE-003 | OCEAN-002 | modules aquatiques à rechercher | Flottabilité et submersibles | Prototype comparatif et fallback |
| VEHICLE-004 | VEHICLE-002 | planetRecall.ts, RetrievalRig.ts | Treuil et transport | Charge, vent, collision, annulation |
| VEHICLE-005 | SPACE-002 | spaceflight.ts | EVA libre à vérifier | Oxygène, retour sas, reprise; ne pas confondre insertion |
| SHIPYARD-001 | FLEET-001 | systems/flagshipHulls.ts, flagshipFlight.ts | Catalogue coques et ancrages | Quatre coques historiques conservées |
| SHIPYARD-002 | SHIPYARD-001 | hull.ts, ShuttleView.ts | Assemblage modulaire | Compatibilité sockets, centre masse estimé, collision |
| SHIPYARD-003 | SHIPYARD-002 | starDamageSession.ts | Composants et customisation | Identité pièce, démontage, réparation |
| SHIPYARD-004 | SHIPYARD-001 | Base; #457,#473 | Vaisseaux officiels et intérieurs | Source par variante, dimensions estimées signalées, hybride distinct |

## Contrat commun
Lire audits 02,11,12,13,17,20 et norme fidélité AAA. Vérifier PR et appelants; distinguer présent, partiel, non démontré et proposition. Tests ciblés sur chaque critère, SHA et environnement. Protéger inventaires, reçus, droits et identités; migrations sur copie, rollback testé, feature flag pour nouveaux chemins. Contenu parallèle : ID Base, source, continuité, droits, dimensions et revue humaine; originaux distincts. Aucun merge/deploy, aucun changement runtime. Préserver 2D/3D/PIT/RTS. Total 74 tickets cumulés avec recouvrements; 1448 fiches et 135 fichiers inspectés inchangés.

# SPEE V12 — Tickets atomiques fondations 23
Suite matrice 22, consolidation 21 et norme fidélité AAA. Tickets proposés, non exécutés. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Priorité P0 avant changement de progression; HUNTER/COMBAT en lecture seule en parallèle.

| Ticket | Priorité | Dépendances | Travail | Acceptation |
|---|---|---|---|---|
| CORE-001 | P0 | — | Comparer ancestry des heads #475–484 et main | Rapport SHA et diff incrémental; aucune fusion |
| CORE-002 | P0 | CORE-001 | Tracer entrée menu et feature flag #475 | Build web/bureau; zéro requête SPEE avant clic; retour focus |
| CORE-003 | P0 | CORE-001 | Tracer Expedition et transitions pilotTransition | Carte états et appelants; aucun second orchestrateur |
| QA-001 | P0 | CORE-001 | Exécuter tests storage, pilot-transition, planet-journal | 25 cas déclarés; rapport pass/fail/skip avec SHA |
| QA-002 | P0 | QA-001 | Exécuter suite SPEE et non-régression campagne/PIT/RTS | Commandes exactes, environnement, échecs conservés |
| PERSIST-001 | P0 | — | Inventorier clés IndexedDB/localStorage et propriétaires | Table clé/version/owner/lecteur/écrivain/limite |
| PERSIST-002 | P0 | PERSIST-001,QA-001 | Tracer transactions FieldKit, ExoGear, trophées et fret | Diagramme écritures et fenêtres crash; tests ciblés |
| PERSIST-003 | P0 | PERSIST-002 | Tester concurrence et interruption inter-registres | Aucun double crédit; échec récupérable; sauvegarde intacte |
| PERSIST-004 | P0 | CORE-003,PERSIST-003 | Spécifier manifest transfert campagne/SPEE | Mapping explicite, reçu unique, preview et annulation |
| PERSIST-005 | P0 | PERSIST-004 | Implémenter transfert minimal sur branche dédiée | Aller-retour, refus version future, crash et rollback |
| PERSIST-006 | P1 | PERSIST-003 | Séparer atlas durable et caches galaxyRoutes | Retour après 65 systèmes/257 observations sans double récompense |
| HUNTER-001 | P1 | — | Inventorier 22 presets et variantes Base | Chaque entrée source/continuité/ID ou provenance inconnue |
| HUNTER-002 | P1 | CORE-001,HUNTER-001 | Comparer #478–481,#483 aux presets main | Diff par variante, aucune duplication de modèle |
| COMBAT-001 | P1 | — | Inventorier arsenal et technologies Base | ID, source, slot, animation, statut; originaux distincts |
| COMBAT-002 | P1 | CORE-001,COMBAT-001 | Comparer #477–479 et règles exoHunt | Matrice rites/soins/voile, écarts déclarés et tests |
| QA-003 | P1 | CORE-002,QA-002 | Préparer protocole GPU/audio/mobile | Mesures p50/p95/p99, appareil, résolution, écoute, aucune valeur inventée |

## Fichiers et rollback
CORE : app/game/spee/Expedition.ts, pilotTransition.ts, entrée menu à localiser dans #475. QA : tests/spee-storage.test.mjs, spee-pilot-transition.test.mjs, spee-planet-journal.test.mjs; lire package.json avant commandes. PERSIST : storage.ts, fieldKit.ts, exoGearSession.ts, galaxyRoutes.ts, stationInterior.ts, systems/campaignSlots.ts, archiveTransaction.ts. HUNTER : yautjaRoster.ts, yautjaHunter.ts, data/yautjaHunters.json. COMBAT : exoArsenal.ts, exoHunt.ts, exoVision.ts. Chemins relatifs app/game/spee sauf systems et data campagne; vérifier arbre. Tickets lecture seule : rollback sans objet. Tickets mutation : branche isolée, fixtures de sauvegarde avant migration, export copie, revert commit sans écraser données joueur; tester restauration avant livraison. Aucun merge/deploy. PERSIST-005 bloqué tant que contrat et tests P0 non validés. QA-003 protocole, pas benchmark exécuté.
## Format de livraison
Ticket, SHA base/head, statut preuve, fichiers, diff, tests commandes/résultats, limites, rollback, provenance Base et revue humaine si contenu. Aucun changement de fournisseur. Préserver 2D/3D/PIT/RTS. 16 tickets de planification recouvrant audits existants, pas 16 manquants nouveaux. Total 1448 fiches et 135 fichiers inchangés.

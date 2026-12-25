# SPEE V12 — Matrice maîtresse de production 22
Référence main e20fdbfb740b69dffa328ccc69da496baacad08c et consolidation 21. Lots proposés, pas fonctionnalités absentes certifiées. Les gates numérotés renvoient à la consolidation 21. Fichiers indicatifs déjà audités, vérifier chemins et appelants avant modification.

| Lot | Gates | Priorité | Fichiers repères | Audit/PR | Acceptation | Tests |
|---|---|---|---|---|---|---|
| SPEE-CORE | 01,02 | P0 | storage.ts, Expedition.ts, pilotTransition.ts | P0-01; #475 | Transitions et feature flag; aucun chargement avant entrée; retour sans perte | Tests menu, transition, build |
| SPEE-PERSIST | 03,04,05 | P0 | storage.ts, campaignSlots.ts, archiveTransaction.ts, galaxyRoutes.ts | SAVE-A01–08; STAR-A02 | Reçus uniques, transfert explicite, atlas durable | Crash, quota, deux onglets, 65 mondes |
| SPEE-SPACE | 05,06 | P1 | starCatalog.ts, frontier.ts, starflight.ts, spaceDrive.ts | STAR-A01–08; #484 | Identité stable et voyage aller-retour | Pôles, orbites, rebase, reprise |
| SPEE-WORLD | 06,08 | P1 | PlanetTerrain.ts, exoTerrain.ts, exoWeather.ts, planetOcean.ts | PLAN, WATER, CAVE, CLIM; #476 | Terrain continu, biomes et abris cohérents | Streaming, collision, météo, mémoire |
| SPEE-HUNTER | 06,07 | P1 | yautjaRoster.ts, yautjaBody.ts, yautjaHunter.ts | CHAR-A01–08; #478–481,#483 | Variantes distinctes, équipement compatible, provenance | 100 changements, animation, masques |
| SPEE-COMBAT | 04,06,07 | P1 | exoArsenal.ts, exoHunt.ts, exoVision.ts | COM-A01–07; #477–479 | Combat et trophées sans double crédit | Contact, vision, soin, interruption |
| SPEE-LIFE | 05,07 | P1 | exoBestiary.ts, ExoLife.ts, exoCitySession.ts | FAUNA,CIV | Identités faune/PNJ, réactions et culture | Retour monde, adoption, LOD |
| SPEE-BUILD | 04,05 | P1 | fieldHabitat.ts, residenceV149.ts, residenceLifeV150.ts | BASE-A01–08 | Propriété unique, modules et énergie | Démontage, stock, pente, migration |
| SPEE-FLEET | 04,06 | P1 | hull.ts, starTraffic.ts, stationInterior.ts, warSiege.ts | NAV,FLEET,VEH | Instance coque, fret, équipage, siège partagé | Arrimage, crash collecte, trafic |
| SPEE-INDUSTRY | 03,04 | P1 | fieldKit.ts, exoGear.ts, spaceFinds.ts | IND-A01–08 | Recettes, provenance ressources, transfert explicite | Sac plein, éviction, reprise |
| SPEE-QUEST | 04,05,07 | P1 | exoMissions.ts, exoRuinSession.ts, galaxyRoutes.ts | CIV-A07; expéditions | RunId, cible, récompense et archives | Abandon, reprise, rejouabilité |
| SPEE-RENDER | 06,08 | P1 | VisibilityPass.ts, FrustumBatch.ts, ExoView.ts, solarMaterials.ts | GFX-A01–08; #483 | Culling fiable, budgets mesurés, matériaux | GPU réel, 100 transitions, occultant mobile |
| SPEE-AUDIO | 07,08 | P1 | AudioScene.ts, sceneAudio.ts, exoMonsters.ts | AUD-A01–08 | Sons autorisés, spatialisation, alertes | Écoute, saturation, pause/reprise |
| SPEE-ONLINE | 03,04,09 | P2 | campaignCoopNetV223.ts, campaignCoopRewards.ts, clanWarMultiplayerV126.ts | NET-A01–08 | Coop isolée puis autorité serveur | NAT, replay, reconnexion, récompenses |
| SPEE-QA | 01–10 | P0 transversal | tests/spee-storage.test.mjs, tests/spee-pilot-transition.test.mjs, tests/spee-planet-journal.test.mjs | SAVE-A01; UI-A01–08 | Preuves SHA, tests modes, accessibilité et fidélité | CI, GPU, audio, mobile, long play |

## Contrat commun Codex / Claude Code
1. Lire Bible, norme fidélité AAA, consolidation 21 et annexes référencées. Vérifier head et diff incrémental avant écrire.
2. Pour chaque lot, distinguer code main, PR ouverte, preuve testée, manquant confirmé et proposition. Ne pas dupliquer les systèmes.
3. Créer branche de travail isolée; aucun merge/deploy automatique. Préserver sauvegardes et modes 2D/3D/PIT/RTS. Toute migration doit avoir test de reprise et rollback documenté.
4. Axe contenu parallèle : DefinitionId Base, variante, source précise, droits, dimensions attestées ou estimées, matériaux, animations, sons, revue humaine. Aucun asset générique certifié 1:1.
5. Livrer diff minimal, tests exécutés avec SHA et environnement, limites, captures si pertinent, métriques réelles, rollback. Si blocage, marquer BLOCKED sans inventer résultat.
6. QA transversal : ne pas attendre gate 10 pour commencer. GATE-02 exécute tests existants avant nouvelles fonctionnalités; chaque lot ajoute tests ciblés.

## Premier sprint proposé
CORE + QA : vérifier ancestry #475–484, build et tests existants; PERSIST : cartographie des clés et autorités en parallèle en lecture seule; HUNTER/COMBAT : inventaire provenance Base sans changement runtime. Ensuite seulement transferts et atlas. Aucun fournisseur choisi. Total 1448 fiches avec recouvrement, 135 fichiers inspectés inchangés. Aucun test exécuté dans cette passe.

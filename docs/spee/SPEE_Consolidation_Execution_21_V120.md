# SPEE V12 — Consolidation opérationnelle 21
Référence audit main e20fdbfb740b69dffa328ccc69da496baacad08c. Liste PR ouvertes relue le 24/12/2026, descriptions #475–484 relues. Résultats QA ci-dessous déclarés par auteurs, non réexécutés. 135 fichiers cumulés, 1448 fiches documentaires avec recouvrements, 57 correspondances NMS et 23 familles expéditions non assimilées à des manquants uniques.
## Registre PR à ne pas redévelopper
| PR | Head | Contenu déclaré | Reste / gate |
|---|---|---|---|
|475|5087bcf883b1dc7ec5f69f0e6a0c47a04234bac4|menu, lazy load, focus retour|build production, transfert campagne absent déclaré|
|476|d6269e7ec52b6117e7209401ab84f5280b57bf33|4 réserves Vor'Keth, proies et lois|vérifier continuité et persistance|
|477|325e8e92e8894414ac9af90744cf2b3a4119cfab|rites, corde, trophées|sons corde absents déclarés, proies humaines non couvertes|
|478|c3a80cb88fabe81b43d9193635cea24b0d08b17d|voile réfractif, visage, postures|armes disparaissent brusquement, variantes à tester|
|479|58c05bd9f8ef92ca6e95c6a9591f4cde5a62e436|plaies membres, 5 soins|suite entière après dernière retouche non faite, sons non écoutés|
|480|d000d0ce6e9c3119ac105c043acfec763d5b39ef|predkour branches réelles|9 tests déclarés, suite avant dernière retouche|
|481|de1bf2ff6835ed52c282461950e48a8c50b61c73|tresses physiques, 30 rivaux|pas collision inter-tresses; rivaux non jouables dans ce lot|
|482|d769de82cec07acdaa5e2f0588a1ce196570c230|Fosse, 18 soirées, entraînement|équilibrage manuel et sortie guidée 2D non faits|
|483|4e513a14664c8f556c87c0a398182802d7e3bf99|6 matières, visages, 3 LOD|armes/proies/vaisseaux sans ces matières selon PR|
|484|673ab7b3fe397f191c895dcf7292ab11dfa69659|étoiles accessibles, couches air|persistance universelle à étendre, GPU réel non mesuré|
PR empilées : ne pas additionner changed_files, ne pas fusionner automatiquement. Autres ouvertes #472 ruches, #470 améliorations armes, #465 fins Bad Blood, #323 FPS draft : titres seulement relus, intégration à vérifier.
## Matrice exécution
| Lot | Priorité | Dépendances | Validation attendue |
|---|---|---|---|
| GATE-01 | P0 | aucune | figer main et heads, vérifier ancestry et diff incrémental, CI sur head exact |
| GATE-02 | P0 | 01 | exécuter 25 cas SAVE-A01, puis suite SPEE complète et modes existants |
| GATE-03 | P0 | 02 | inventaire clés/owners/versions, crash et deux onglets, reçus uniques |
| GATE-04 | P0 | 03 | transfert campagne/SPEE explicite, aucun crédit double, rollback |
| GATE-05 | P1 | 03 | atlas durable séparé caches, retour monde après éviction |
| GATE-06 | P1 | 01,02 | comparer 475–484, ne compléter que différences résiduelles |
| GATE-07 | P1 | 06 | provenance Base par asset, variante, source, droits, revue humaine |
| GATE-08 | P1 | 02,06 | benchmark GPU réel, audio, mobile, accessibilité, long play |
| GATE-09 | P1 | 04,05,07 | contenu vertical chasse/retour/trophée/colonie/vol |
| GATE-10 | P2 | 09 | extensions NMS, coop, industrie, expéditions selon preuves |
Statuts obligatoires : PRESENT_STATIC, PRESENT_TESTED (preuve exécution SHA), PARTIAL, OPEN_PR_DECLARED, NOT_DEMONSTRATED, CONFIRMED_GAP (preuve explicite), PROPOSED. Chaque ticket doit pointer audit/PR/source, dépendances, critères, test et rollback. Aucun fournisseur imposé, aucune fusion ni déploiement. Préserver 2D/3D/PIT/RTS. Fidélité selon SPEE_NORME_FIDELITE_AAA_V120.md. Ne pas déclarer absent ce qui n'a pas été recherché.

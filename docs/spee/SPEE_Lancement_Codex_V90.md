# SPEE V9.0 — Dossier maître de lancement
18 décembre 2026 — spécification, aucun développement exécuté.

## Révisions contrôlées
- Yautja_Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f
- yautja-la-longue-chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189
Recontrôler les deux dépôts au démarrage de chaque lot, y compris branches et PR pertinentes. Ne pas traiter ces SHA comme une garantie de fraîcheur future.

## Instructions impératives
Le moteur historique reste le défaut et entièrement jouable. SPEE est facultatif, isolé et désactivable. Aucun remplacement ni suppression, aucune fusion des sauvegardes sans autorisation explicite. PIT et RTS gardent leurs domaines. Les références communes sont en lecture seule. Les ressources graphiques restent propres à chaque perspective. Préserver les IDs natifs, distinguer variantes par œuvre, morphologie et continuité. Ne jamais certifier 1:1 sans comparaison multi-angle et preuve ingame. Ne pas distribuer de ressources sans droits.

## Ordre de lecture
1. SPEE_Bible.md et SPEE_Architecture_Cohabitation_V82.md (contraintes prioritaires).
2. SPEE_Audit_Migration_V81.md, SPEE_Audit_Integration.md, SPEE_Raccordement_Base_V84.md.
3. SPEE_Contrats_Communs_V83.md, SPEE_Sauvegardes_Cohabitation_V85.md.
4. SPEE_Tickets_Codex_V89.md, SPEE_Roadmap.md, SPEE_Tests_NonRegression_V87.md.
5. Annexes spécifiques au ticket. Les addenda récents priment sur les propositions antérieures contradictoires; signaler tout conflit restant.

## Jalons et preuves de sortie
| Jalon | Ticket(s) | Preuve exigée |
|---|---|---|
| M0 | A01 | inventaire code/Excel/bible/branches/LFS, baseline QA, licences et liste de blocages |
| M1 | A02 H01 H02 J01 | menu facultatif, snapshot épinglé, sauvegardes séparées, aucun changement de save historique |
| M2 | B01 | globe et conversions déterministes, tests pôles et antiméridien |
| M3 | C01 I01 | tuiles et collision avant déplacement, manifeste reproductible |
| M4 | D01 | cockpit accessible physiquement, siège exclusif, sortie sûre |
| M5 | E01 | Jungle Hunter modulaire, contrôles face/profil/dos, équipement compatible |
| M6 | D02 F01 | entrée atmosphérique, atterrissage, FPS/TPS, Predkour |
| M7 | F02 | Verdant, reconnaissance, retour au même vaisseau et orbite |
| M8 | J02 | QA historique et SPEE, reprise à chaque transition, 20 alternances, preuves sur appareils |
| M9 | G01 puis extensions | événements natifs, Shallows/Calder/Ember, réserves, monde natal et DLC |

## Premier ordre de travail Codex
Exécuter uniquement A01 en premier : relever les révisions, lire les fichiers réels et le classeur production/progression-20261214/PROGRESSION.xlsx, rechercher l'ébauche SPEE/Terre dans Base, vérifier les ressources et les droits, relever les commandes QA et lancer la baseline dans un environnement isolé. Produire un rapport avec chemins, SHA, résultats, erreurs et écarts. Ne pas écrire dans les saves réelles. Ne pas lancer de conversion massive. Proposer la PR suivante A02 après revue. Ne pas publier sans autorisation applicable.

## Critères d'acceptation (tous ouverts)
- [ ] LAUNCH90-01 — Deux dépôts et branches pertinentes vérifiés
- [ ] LAUNCH90-02 — Excel et Bible native lus et rapprochés
- [ ] LAUNCH90-03 — Ébauche Terre/Base retrouvée ou absence documentée
- [ ] LAUNCH90-04 — Baseline historique reproductible
- [ ] LAUNCH90-05 — Aucun remplacement du moteur historique
- [ ] LAUNCH90-06 — Activation facultative et retour au menu
- [ ] LAUNCH90-07 — Sauvegardes isolées et original intact
- [ ] LAUNCH90-08 — Snapshot Base épinglé et validé
- [ ] LAUNCH90-09 — IDs et variantes conservés
- [ ] LAUNCH90-10 — Inventaire physique et droits contrôlés
- [ ] LAUNCH90-11 — Globe et collisions validés
- [ ] LAUNCH90-12 — Parcours complet Verdant et retour
- [ ] LAUNCH90-13 — Fidélité visuelle multi-angle documentée
- [ ] LAUNCH90-14 — Mesures PC/mobile et tests de reprise
- [ ] LAUNCH90-15 — Rapport final avec preuves, écarts et autorisation avant publication

## Blocages et décisions proposées
Excel non lu directement, inventaire physique non exhaustif, ébauche Terre non retrouvée, ancrage fictif de The Isles à valider, licences non contrôlées, performances et QA non exécutées. Three.js et route /dev/spee sont des candidats, pas des décisions irréversibles. Aucun modèle 3D ni capture SPEE produit. Aucun commit ni PR créé. Les cibles 60 FPS PC / 30 FPS mobile sont expérimentales. Les 98 documents sont un dossier de conception, pas un taux de finition.

## Index cumulatif
- [SPEE_Animations_V57.md](SPEE_Animations_V57.md)
- [SPEE_Archeologie_V45.md](SPEE_Archeologie_V45.md)
- [SPEE_Architecture_Cohabitation_V82.md](SPEE_Architecture_Cohabitation_V82.md)
- [SPEE_Architecture_V12.md](SPEE_Architecture_V12.md)
- [SPEE_Assets_3D.md](SPEE_Assets_3D.md)
- [SPEE_Atmospheres_V22.md](SPEE_Atmospheres_V22.md)
- [SPEE_Audio_V27.md](SPEE_Audio_V27.md)
- [SPEE_Audit_Assets_V39.md](SPEE_Audit_Assets_V39.md)
- [SPEE_Audit_Integration.md](SPEE_Audit_Integration.md)
- [SPEE_Audit_Migration_V81.md](SPEE_Audit_Migration_V81.md)
- [SPEE_Audit_Technique_V11.md](SPEE_Audit_Technique_V11.md)
- [SPEE_Batiments_Interieurs_V55.md](SPEE_Batiments_Interieurs_V55.md)
- [SPEE_Bestiaire_V36.md](SPEE_Bestiaire_V36.md)
- [SPEE_Bible.md](SPEE_Bible.md)
- [SPEE_Biomes_V24.md](SPEE_Biomes_V24.md)
- [SPEE_Cahier_Technique_V20.md](SPEE_Cahier_Technique_V20.md)
- [SPEE_Chasse_3D_V16.md](SPEE_Chasse_3D_V16.md)
- [SPEE_Civilisations_Procedurales_V43.md](SPEE_Civilisations_Procedurales_V43.md)
- [SPEE_Civilisations_V35.md](SPEE_Civilisations_V35.md)
- [SPEE_Cockpits_V72.md](SPEE_Cockpits_V72.md)
- [SPEE_Colonisation_V47.md](SPEE_Colonisation_V47.md)
- [SPEE_Consolidation_AAA_V50.md](SPEE_Consolidation_AAA_V50.md)
- [SPEE_Consolidation_Immersive_V80.md](SPEE_Consolidation_Immersive_V80.md)
- [SPEE_Consolidation_V30.md](SPEE_Consolidation_V30.md)
- [SPEE_Contrats_Communs_V83.md](SPEE_Contrats_Communs_V83.md)
- [SPEE_Conversion_Cartes_V53.md](SPEE_Conversion_Cartes_V53.md)
- [SPEE_Decouvertes_V49.md](SPEE_Decouvertes_V49.md)
- [SPEE_Destruction_V26.md](SPEE_Destruction_V26.md)
- [SPEE_Diagnostics_V88.md](SPEE_Diagnostics_V88.md)
- [SPEE_Economie_Factions.md](SPEE_Economie_Factions.md)
- [SPEE_Evenements_V79.md](SPEE_Evenements_V79.md)
- [SPEE_Evolution_V46.md](SPEE_Evolution_V46.md)
- [SPEE_Exploration_Aquatique_V74.md](SPEE_Exploration_Aquatique_V74.md)
- [SPEE_Exploration_Predkour_V73.md](SPEE_Exploration_Predkour_V73.md)
- [SPEE_Generateur_Planetes.md](SPEE_Generateur_Planetes.md)
- [SPEE_Geologie_V41.md](SPEE_Geologie_V41.md)
- [SPEE_Gravite_Physique_V23.md](SPEE_Gravite_Physique_V23.md)
- [SPEE_Guide_Reprise_V1.md](SPEE_Guide_Reprise_V1.md)
- [SPEE_HUD_Interfaces.md](SPEE_HUD_Interfaces.md)
- [SPEE_Hydrologie_V42.md](SPEE_Hydrologie_V42.md)
- [SPEE_IA_V15.md](SPEE_IA_V15.md)
- [SPEE_Interieurs_V14.md](SPEE_Interieurs_V14.md)
- [SPEE_Interop_V38.md](SPEE_Interop_V38.md)
- [SPEE_Inventaire_Animations_V67.md](SPEE_Inventaire_Animations_V67.md)
- [SPEE_Inventaire_Architectures_V66.md](SPEE_Inventaire_Architectures_V66.md)
- [SPEE_Inventaire_Equipements_V62.md](SPEE_Inventaire_Equipements_V62.md)
- [SPEE_Inventaire_Especes_V64.md](SPEE_Inventaire_Especes_V64.md)
- [SPEE_Inventaire_Faune_Flore_V65.md](SPEE_Inventaire_Faune_Flore_V65.md)
- [SPEE_Inventaire_Personnages_V61.md](SPEE_Inventaire_Personnages_V61.md)
- [SPEE_Inventaire_VFX_SFX_V68.md](SPEE_Inventaire_VFX_SFX_V68.md)
- [SPEE_Inventaire_Vehicules_V63.md](SPEE_Inventaire_Vehicules_V63.md)
- [SPEE_Isles_Existant_V32.md](SPEE_Isles_Existant_V32.md)
- [SPEE_Lancement_V40.md](SPEE_Lancement_V40.md)
- [SPEE_Langues_V44.md](SPEE_Langues_V44.md)
- [SPEE_Maritime.md](SPEE_Maritime.md)
- [SPEE_Matrice_Assets_V69.md](SPEE_Matrice_Assets_V69.md)
- [SPEE_Missions_V18.md](SPEE_Missions_V18.md)
- [SPEE_Moteurs_V51.md](SPEE_Moteurs_V51.md)
- [SPEE_Optimisation_Multiplateforme_V58.md](SPEE_Optimisation_Multiplateforme_V58.md)
- [SPEE_Optimisation_Streaming.md](SPEE_Optimisation_Streaming.md)
- [SPEE_Persistance.md](SPEE_Persistance.md)
- [SPEE_Personnages_Modulaires_V54.md](SPEE_Personnages_Modulaires_V54.md)
- [SPEE_Physique_Vol.md](SPEE_Physique_Vol.md)
- [SPEE_Pilotage_Immersif_V71.md](SPEE_Pilotage_Immersif_V71.md)
- [SPEE_Pipeline_Automatise_V86.md](SPEE_Pipeline_Automatise_V86.md)
- [SPEE_Pipeline_Geographique_V52.md](SPEE_Pipeline_Geographique_V52.md)
- [SPEE_Pistage_Chasse_V75.md](SPEE_Pistage_Chasse_V75.md)
- [SPEE_Population_Ecosystemes.md](SPEE_Population_Ecosystemes.md)
- [SPEE_Preproduction_V60.md](SPEE_Preproduction_V60.md)
- [SPEE_Production_Assets_V70.md](SPEE_Production_Assets_V70.md)
- [SPEE_Production_Graphique_V19.md](SPEE_Production_Graphique_V19.md)
- [SPEE_Prompt_Astra.md](SPEE_Prompt_Astra.md)
- [SPEE_Raccordement_Base_V84.md](SPEE_Raccordement_Base_V84.md)
- [SPEE_Reserves_V34.md](SPEE_Reserves_V34.md)
- [SPEE_Roadmap.md](SPEE_Roadmap.md)
- [SPEE_Sauvegardes_Cohabitation_V85.md](SPEE_Sauvegardes_Cohabitation_V85.md)
- [SPEE_Simulation_Galactique_V48.md](SPEE_Simulation_Galactique_V48.md)
- [SPEE_Survie_V78.md](SPEE_Survie_V78.md)
- [SPEE_Systemes_Stellaires_V28.md](SPEE_Systemes_Stellaires_V28.md)
- [SPEE_Technologies_V37.md](SPEE_Technologies_V37.md)
- [SPEE_Terrain_Spherique_V21.md](SPEE_Terrain_Spherique_V21.md)
- [SPEE_Terre_DLC_V33.md](SPEE_Terre_DLC_V33.md)
- [SPEE_Terre_Geographie.md](SPEE_Terre_Geographie.md)
- [SPEE_Terre_Historique.md](SPEE_Terre_Historique.md)
- [SPEE_Tests_NonRegression_V87.md](SPEE_Tests_NonRegression_V87.md)
- [SPEE_The_Isles.md](SPEE_The_Isles.md)
- [SPEE_Tickets_Codex_V89.md](SPEE_Tickets_Codex_V89.md)
- [SPEE_Transports_V25.md](SPEE_Transports_V25.md)
- [SPEE_Vaisseaux_Interieurs.md](SPEE_Vaisseaux_Interieurs.md)
- [SPEE_Vaisseaux_Modulaires_V56.md](SPEE_Vaisseaux_Modulaires_V56.md)
- [SPEE_Validation_Visuelle_V59.md](SPEE_Validation_Visuelle_V59.md)
- [SPEE_Vehicules_V17.md](SPEE_Vehicules_V17.md)
- [SPEE_Vie_Bord_V77.md](SPEE_Vie_Bord_V77.md)
- [SPEE_Vie_Civilisations_V76.md](SPEE_Vie_Civilisations_V76.md)
- [SPEE_Villes_V13.md](SPEE_Villes_V13.md)
- [SPEE_World_Studio_V29.md](SPEE_World_Studio_V29.md)
- [SPEE_Yautja_Prime_V31.md](SPEE_Yautja_Prime_V31.md)
- [SPEE_Lancement_Codex_V90.md](SPEE_Lancement_Codex_V90.md)

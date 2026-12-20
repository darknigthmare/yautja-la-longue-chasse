# SPEE V6.0 — Dossier de préproduction
18 décembre 2026 — spécification, pas une livraison jouable.

## Révisions contrôlées
- Yautja Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`.
- La Longue Chasse : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.
- Recontrôler branches, PR, Bible et Excel avant chaque lot. Les annexes historiques restent des instantanés, non des preuves de l’état actuel.
- Excel `production/progression-20261214/PROGRESSION.xlsx` : lecture directe encore ouverte. Ne pas convertir les chiffres du BILAN en pourcentage de jeu terminé.

## Ordre exécutable proposé
| Lot | Dépendances | Livrable | Porte de sortie |
|---|---|---|---|
| G00 | aucune | inventaire des deux dépôts, Excel, licences, baseline QA | rapport avec SHA et chemins, manquants explicites |
| G01 | G00 | branche isolée, feature flag, adaptateurs d'identité | campagne 2D inchangée, retour arrière testé |
| G02 | G01 | globe WGS84, ECEF/ENU, repères locaux | tests pôles, antiméridien, aller-retour |
| G03 | G02 | terrain quadtree, streaming, collisions | aucune traversée de sol, budgets mesurés |
| G04 | G03 | vol orbital et atmosphérique | transition continue, contrôle manuel et assisté |
| G05 | G04 | atterrissage, rampe, sortie et retour | même instance, sauvegarde à chaque phase |
| G06 | G01,G03 | Jungle Hunter modulaire | identité et équipement communs, vues indépendantes |
| G07 | G05,G06 | Verdant, bâtiment, reconnaissance et retour | boucle complète sans duplication |
| G08 | G07 | QA web/desktop/mobile, migration et reprise | preuves reproductibles, défauts bloquants résolus |
| G09 | G08 | World Studio minimal | export versionné et reproductible |
| G10 | G08,G09 | Calder, Shallows, monde natal, réserves | réutilisation des IDs et missions natives |
| G11 | G10 | DLC et civilisations | continuités séparées, provenance |
| G12 | G11 | simulation galactique et découvertes | déterminisme, budgets et conservation des ressources |

## Premier parcours
Vaisseau du clan → carte galactique → Terre → entrée atmosphérique → Verdant → atterrissage → sortie TPS/FPS → bâtiment visitable → reconnaissance fictive → retour au même appareil → orbite. Pas de chasse automatique contre les civils. Voyage rapide conservé. Pas de promesse de chargement nul. Localisation géographique de The Isles à arbitrer ; utiliser un repère fictif de test sans modifier les coordonnées natives. Les exercices RTS et The PIT gardent leurs domaines de sauvegarde indépendants.

## Contrat de réalisation
- Three.js 0.186.1 déclaré dans package.json ; WebGL2 premier essai, WebGPU et Rapier WASM candidats seulement. Node 24.x déclaré. Tester `vinext build` et `vite build --config desktop/vite.config.ts`.
- Snapshot Yautja Base épinglé (SHA + hash), identités natives prioritaires ; aucun remplacement des statistiques locales par la base documentaire.
- Contrats proposés dans `SPEE_Architecture_V12.md` et `SPEE_Persistance.md` : WorldKey, Pose, TileKey, Transfer, AssetLink. Vérifier les contrats existants avant de créer des doublons.
- Production graphique : références primaires par continuité, vues calibrées, modèles GLB indépendants, textures KTX2 candidates, pivots et collisions. Les parties inconnues sont originales et signalées. Aucun asset 1:1 certifié sans preuve.
- Chaque PR contient périmètre, fichiers, tests exécutés et résultats, captures ingame réelles, métriques, licences, migration et procédure de rollback. Ne jamais présenter une maquette comme capture ingame.

## Plan de validation initial (tous ouverts)
- PRE-01 — Révisions : SHA des deux dépôts et snapshot vérifiés. Statut : ouvert.
- PRE-02 — Excel : lecture et correspondance des lignes avec les IDs. Statut : ouvert.
- PRE-03 — Non-régression : baseline native avant/après, échecs documentés. Statut : ouvert.
- PRE-04 — Coordonnées : pôles, antiméridien, changement de repère sans saut. Statut : ouvert.
- PRE-05 — Terrain : coutures, collisions et disponibilité avant entrée. Statut : ouvert.
- PRE-06 — Vol : orbite/surface/orbite, manuel et assisté. Statut : ouvert.
- PRE-07 — Vaisseau : même instance et inventaire à chaque transition. Statut : ouvert.
- PRE-08 — Personnage : même identité et couleurs dans chaque vue. Statut : ouvert.
- PRE-09 — Morphologie : masque adapté, aucun clipping bloquant. Statut : ouvert.
- PRE-10 — Bâtiment : volume intérieur compatible, accès et collisions. Statut : ouvert.
- PRE-11 — Mission : objectif natif et récompense unique. Statut : ouvert.
- PRE-12 — Sauvegarde : interruption à chaque phase, reprise idempotente. Statut : ouvert.
- PRE-13 — GPU : perte de contexte et reprise contrôlée. Statut : ouvert.
- PRE-14 — Performance : mesurer p50/p95/p99, mémoire et saccades sur appareils identifiés. Statut : ouvert.
- PRE-15 — Fidélité : comparaison multivue, droits et validation humaine. Statut : ouvert.

## Blocages et décisions
Excel non lu directement ; ébauche Terre de Base non localisée ; ancrage The Isles non approuvé ; licences géographiques à vérifier ; inventaire 3D incomplet ; moteur et budgets non mesurés ; aucune nouvelle capture SPEE. Les choix G00–G12, Verdant et Three.js sont des propositions. Ne pas lancer G10 avant validation de G08. Les objectifs 60 FPS PC et 30 FPS mobile ne sont pas des résultats.

## Commandes de départ (à exécuter dans une copie de travail)
`npm run lint`, `npm run typecheck`, `npm run sprites:qa`, `npm run ships:audit`, `npm run ship-interior:v22:audit`, `npm run test:space:v14`, `npm run qa:release`. Examiner les effets des scripts générateurs avant `npm run qa`. Aucun de ces tests n'a été exécuté dans cette passe documentaire.

## Index cumulatif
- [SPEE_Animations_V57.md](SPEE_Animations_V57.md)
- [SPEE_Archeologie_V45.md](SPEE_Archeologie_V45.md)
- [SPEE_Architecture_V12.md](SPEE_Architecture_V12.md)
- [SPEE_Assets_3D.md](SPEE_Assets_3D.md)
- [SPEE_Atmospheres_V22.md](SPEE_Atmospheres_V22.md)
- [SPEE_Audio_V27.md](SPEE_Audio_V27.md)
- [SPEE_Audit_Assets_V39.md](SPEE_Audit_Assets_V39.md)
- [SPEE_Audit_Integration.md](SPEE_Audit_Integration.md)
- [SPEE_Audit_Technique_V11.md](SPEE_Audit_Technique_V11.md)
- [SPEE_Batiments_Interieurs_V55.md](SPEE_Batiments_Interieurs_V55.md)
- [SPEE_Bestiaire_V36.md](SPEE_Bestiaire_V36.md)
- [SPEE_Bible.md](SPEE_Bible.md)
- [SPEE_Biomes_V24.md](SPEE_Biomes_V24.md)
- [SPEE_Cahier_Technique_V20.md](SPEE_Cahier_Technique_V20.md)
- [SPEE_Chasse_3D_V16.md](SPEE_Chasse_3D_V16.md)
- [SPEE_Civilisations_Procedurales_V43.md](SPEE_Civilisations_Procedurales_V43.md)
- [SPEE_Civilisations_V35.md](SPEE_Civilisations_V35.md)
- [SPEE_Colonisation_V47.md](SPEE_Colonisation_V47.md)
- [SPEE_Consolidation_AAA_V50.md](SPEE_Consolidation_AAA_V50.md)
- [SPEE_Consolidation_V30.md](SPEE_Consolidation_V30.md)
- [SPEE_Conversion_Cartes_V53.md](SPEE_Conversion_Cartes_V53.md)
- [SPEE_Decouvertes_V49.md](SPEE_Decouvertes_V49.md)
- [SPEE_Destruction_V26.md](SPEE_Destruction_V26.md)
- [SPEE_Economie_Factions.md](SPEE_Economie_Factions.md)
- [SPEE_Evolution_V46.md](SPEE_Evolution_V46.md)
- [SPEE_Generateur_Planetes.md](SPEE_Generateur_Planetes.md)
- [SPEE_Geologie_V41.md](SPEE_Geologie_V41.md)
- [SPEE_Gravite_Physique_V23.md](SPEE_Gravite_Physique_V23.md)
- [SPEE_Guide_Reprise_V1.md](SPEE_Guide_Reprise_V1.md)
- [SPEE_HUD_Interfaces.md](SPEE_HUD_Interfaces.md)
- [SPEE_Hydrologie_V42.md](SPEE_Hydrologie_V42.md)
- [SPEE_IA_V15.md](SPEE_IA_V15.md)
- [SPEE_Interieurs_V14.md](SPEE_Interieurs_V14.md)
- [SPEE_Interop_V38.md](SPEE_Interop_V38.md)
- [SPEE_Isles_Existant_V32.md](SPEE_Isles_Existant_V32.md)
- [SPEE_Lancement_V40.md](SPEE_Lancement_V40.md)
- [SPEE_Langues_V44.md](SPEE_Langues_V44.md)
- [SPEE_Maritime.md](SPEE_Maritime.md)
- [SPEE_Missions_V18.md](SPEE_Missions_V18.md)
- [SPEE_Moteurs_V51.md](SPEE_Moteurs_V51.md)
- [SPEE_Optimisation_Multiplateforme_V58.md](SPEE_Optimisation_Multiplateforme_V58.md)
- [SPEE_Optimisation_Streaming.md](SPEE_Optimisation_Streaming.md)
- [SPEE_Persistance.md](SPEE_Persistance.md)
- [SPEE_Personnages_Modulaires_V54.md](SPEE_Personnages_Modulaires_V54.md)
- [SPEE_Physique_Vol.md](SPEE_Physique_Vol.md)
- [SPEE_Pipeline_Geographique_V52.md](SPEE_Pipeline_Geographique_V52.md)
- [SPEE_Population_Ecosystemes.md](SPEE_Population_Ecosystemes.md)
- [SPEE_Preproduction_V60.md](SPEE_Preproduction_V60.md)
- [SPEE_Production_Graphique_V19.md](SPEE_Production_Graphique_V19.md)
- [SPEE_Prompt_Astra.md](SPEE_Prompt_Astra.md)
- [SPEE_Reserves_V34.md](SPEE_Reserves_V34.md)
- [SPEE_Roadmap.md](SPEE_Roadmap.md)
- [SPEE_Simulation_Galactique_V48.md](SPEE_Simulation_Galactique_V48.md)
- [SPEE_Systemes_Stellaires_V28.md](SPEE_Systemes_Stellaires_V28.md)
- [SPEE_Technologies_V37.md](SPEE_Technologies_V37.md)
- [SPEE_Terrain_Spherique_V21.md](SPEE_Terrain_Spherique_V21.md)
- [SPEE_Terre_DLC_V33.md](SPEE_Terre_DLC_V33.md)
- [SPEE_Terre_Geographie.md](SPEE_Terre_Geographie.md)
- [SPEE_Terre_Historique.md](SPEE_Terre_Historique.md)
- [SPEE_The_Isles.md](SPEE_The_Isles.md)
- [SPEE_Transports_V25.md](SPEE_Transports_V25.md)
- [SPEE_Vaisseaux_Interieurs.md](SPEE_Vaisseaux_Interieurs.md)
- [SPEE_Vaisseaux_Modulaires_V56.md](SPEE_Vaisseaux_Modulaires_V56.md)
- [SPEE_Validation_Visuelle_V59.md](SPEE_Validation_Visuelle_V59.md)
- [SPEE_Vehicules_V17.md](SPEE_Vehicules_V17.md)
- [SPEE_Villes_V13.md](SPEE_Villes_V13.md)
- [SPEE_World_Studio_V29.md](SPEE_World_Studio_V29.md)
- [SPEE_Yautja_Prime_V31.md](SPEE_Yautja_Prime_V31.md)

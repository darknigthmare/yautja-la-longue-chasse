# SPEE V5.0 — Consolidation AAA et contrat de production
18 décembre 2026 — spécification, pas implémentation.

## Sources et état
- Yautja_Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- yautja-la-longue-chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- Commits retournés inchangés. Relire les deux dépôts, branches et PR avant chaque lot. Ne pas traiter les annexes historiques comme des preuves de l'état courant.
- Excel natif 47 feuilles signalé, non inspecté directement. Bible native et inventaire exhaustif non audités. Aucun test runtime exécuté dans cette passe.

## Autorité des données
Le code et les sauvegardes natives gouvernent le comportement existant. La Bible et l'Excel natifs documentent les exigences à réconcilier. Yautja Base gouverne les identités documentaires avec provenance et continuité, non les statistiques locales. Les annexes SPEE sont des propositions. En cas de conflit, consigner le conflit, conserver les données natives et demander arbitrage si changement irréversible. Les valeurs 1:1 inconnues restent inconnues.

## Matrice de livraison
| Lot | Priorité | Dépendances | Livrable vérifiable |
|---|---|---|---|
| G00 | P0 | aucune | snapshot des deux dépôts, inventaire Excel/Bible/assets, licences, baseline tests |
| G01 | P0 | G00 | adaptateurs en lecture seule, feature flag désactivé, sauvegardes isolées |
| G02 | P0 | G01 | globe Terre, ECEF/ENU, sélection de site, provenance géographique |
| G03 | P0 | G02 | terrain sphérique, LOD, collisions, streaming et budget mesuré |
| G04 | P0 | G03 | vol, entrée atmosphérique, pilote automatique et reprise |
| G05 | P0 | G04 | atterrissage, sortie, retour au même vaisseau, transfert atomique |
| G06 | P0 | G01,G05 | Jungle Hunter, biomask, équipements, FPS/TPS, état commun |
| G07 | P0 | G03,G05,G06 | The Isles : Verdant puis Calder puis Shallows, IDs natifs |
| G08 | P0 | G07 | boucle complète, sauvegarde/recharge, non-régression |
| G09 | P1 | G08 | World Studio minimal, export validé, undo/redo |
| G10a | P1 | G08 | Yautja Prime 10 régions natives, Oseris-IV et Oseris-II |
| G10b | P2 | G10a | DLC historiques, Pelagos-M, civilisations et bestiaire |
| G11 | P2 | G08,G09 | géologie, hydrologie, langues, archéologie, évolution |
| G12 | P3 | G11 | colonisation, simulation galactique, découvertes procédurales |

P0 est le chemin critique; les extensions P2/P3 ne bloquent pas le prototype. Les priorités sont proposées et non des engagements calendaires.

## Contrat du prototype
Depuis le vaisseau de clan, sélectionner Terre, rejoindre un appareil, entrer dans l'atmosphère, atterrir à Verdant, sortir, explorer un site fictif, accomplir une reconnaissance, revenir au même appareil et rejoindre l'orbite. Préserver inventaire, honneur, santé, équipement, compagnon et position. Mode rapide facultatif. The Isles reste une couche fictive dont l'ancrage terrestre est à arbitrer. Ne pas assimiler les théâtres RTS à la campagne. Pas de transfert de récompenses RTS libres.

## Production graphique
P0 : Jungle Hunter multi-vues, biomask, wristblades, plasmacaster, appareil pilote, intérieur minimal, terrain Verdant, végétation et collisions. P1 : Super Predator, modèles dédiés pour substitutions animales, Calder et Shallows, compagnons existants. P2 : personnages nommés, armes et véhicules par œuvre, espèces rares (River Ghost, Arcturiens, Amengi, Drukathi, Ingénieurs, autres), DLC. P3 : créations originales procédurales. Chaque asset exige ID, provenance, licence, hash, dimensions, pivots, rig, animations, LOD, raccordement et capture ingame. Ne pas certifier 1:1 sur une image seule. Les glyphes inventés, probabilités et statistiques proposées ne sont pas canon.

## Tests et seuils
- AAA-01 : snapshots et licences vérifiables, aucun ID dupliqué.
- AAA-02 : feature flag désactivé = comportement natif inchangé.
- AAA-03 : coordonnées aller-retour, raccords de tuiles, précision locale mesurée; cible expérimentale 1 cm.
- AAA-04 : collisions prêtes avant accès; aucun passage dans terrain non chargé.
- AAA-05 : vol et transitions, repli sûr si données indisponibles.
- AAA-06 : sauvegarde à chaque transition, reprise idempotente et récompense unique.
- AAA-07 : identité, équipement, couleurs et dommages identiques entre vues.
- AAA-08 : morphologies et pièces dédiées validées multi-angle.
- AAA-09 : conservation des zones, quêtes et restrictions natives.
- AAA-10 : archives RTS/The PIT indépendantes.
- AAA-11 : simulation déterministe, mêmes seeds et événements; pas de progression hors connexion par défaut.
- AAA-12 : budgets CPU/GPU/mémoire/IO mesurés sur matériel cible; objectifs 60/30 FPS non garantis.
- AAA-13 : accessibilité, clavier/manette, mobile et perte de contexte graphique.
- AAA-14 : typecheck, lint, build, suites natives et parcours navigateur réellement exécutés.
- AAA-15 : Bible/Excel, captures, rapports, PR et procédure de rollback.
Tous ouverts. Un test non exécuté n'est jamais un succès.

## Registre des blocages
| ID | Blocage | Action de levée |
|---|---|---|
| B01 | Excel natif non lu | récupérer et inspecter feuilles et IDs, conserver historique |
| B02 | Ébauche Terre Base non localisée | recherche dans branches et fichiers, fusion sans doublon |
| B03 | Moteur graphique non choisi | spike comparatif WebGL2/WebGPU, compatibilité navigateur et GPU |
| B04 | Licences géographiques | vérifier sources, redistribution et attribution avant import |
| B05 | Ancrage The Isles | arbitrer coordonnées et transform native |
| B06 | Modèles 3D non inventoriés | exécuter audits natifs et examiner fichiers, rigs et droits |
| B07 | Lore rare incomplet | sources primaires par propriété, statut inconnu sinon |
| B08 | Performances non mesurées | profilage réel, budgets par appareil |
| B09 | Sauvegardes et migrations | cartographier schémas, tests de reprise et rollback |

## Instruction de reprise
Commencer uniquement par G00. Produire un rapport sourcé et un plan de changements par fichier, puis G01 sous branche dédiée. Ne pas publier de code ou de contenu sans autorisation applicable. Conserver les anciens modes et archives. Exécuter les tests réellement et joindre leurs sorties; mettre à jour Bible/Excel natifs et suivi SPEE. Ne pas lancer toutes les extensions en parallèle avant le passage des portes P0. Le choix du modèle et du moteur reste ouvert.

## Index des annexes
- [SPEE V4.5 — Archéologie extraterrestre](SPEE_Archeologie_V45.md)
- [SPEE V1.2 — Architecture logicielle](SPEE_Architecture_V12.md)
- [SPEE V0.15 — Production des assets 3D](SPEE_Assets_3D.md)
- [SPEE V2.2 — Atmosphères et météo dynamique](SPEE_Atmospheres_V22.md)
- [SPEE V2.7 — Audio spatial et acoustique](SPEE_Audio_V27.md)
- [SPEE V3.9 — Audit et admission des assets](SPEE_Audit_Assets_V39.md)
- [SPEE V0.2 — Audit ciblé et architecture de raccordement](SPEE_Audit_Integration.md)
- [SPEE V1.1 — Audit technique ciblé](SPEE_Audit_Technique_V11.md)
- [SPEE V3.6 — Bestiaire et flore](SPEE_Bestiaire_V36.md)
- [YAUTJA — Seamless Planetary Exploration Engine (SPEE)](SPEE_Bible.md)
- [SPEE V2.4 — Biomes avancés](SPEE_Biomes_V24.md)
- [SPEE V2.0 — Cahier des charges technique et plan de livraison](SPEE_Cahier_Technique_V20.md)
- [SPEE V1.6 — Chasse terrestre 3D](SPEE_Chasse_3D_V16.md)
- [SPEE V4.3 — Civilisations procédurales avancées](SPEE_Civilisations_Procedurales_V43.md)
- [SPEE V3.5 — Civilisations, espèces et continuités](SPEE_Civilisations_V35.md)
- [SPEE V4.7 — Colonisation et expansion](SPEE_Colonisation_V47.md)
- [SPEE V3.0 — Consolidation et contrat du prototype](SPEE_Consolidation_V30.md)
- [SPEE V4.9 — Découvertes procédurales avancées](SPEE_Decouvertes_V49.md)
- [SPEE V2.6 — Destruction et modifications persistantes](SPEE_Destruction_V26.md)
- [SPEE V0.12 — Économie, trafic et factions](SPEE_Economie_Factions.md)
- [SPEE V4.6 — Évolution biologique et écosystèmes](SPEE_Evolution_V46.md)
- [SPEE V0.7 — Générateur planétaire universel](SPEE_Generateur_Planetes.md)
- [SPEE V4.1 — Géologie et reliefs](SPEE_Geologie_V41.md)
- [SPEE V2.3 — Gravité, physique et collisions](SPEE_Gravite_Physique_V23.md)
- [SPEE V1.0 — Guide de reprise et arbitrages](SPEE_Guide_Reprise_V1.md)
- [SPEE V0.14 — HUD, interfaces et commandes](SPEE_HUD_Interfaces.md)
- [SPEE V4.2 — Hydrologie avancée](SPEE_Hydrologie_V42.md)
- [SPEE V1.5 — IA et simulation du vivant](SPEE_IA_V15.md)
- [SPEE V1.4 — Intérieurs visitables](SPEE_Interieurs_V14.md)
- [SPEE V3.8 — Interopérabilité des perspectives](SPEE_Interop_V38.md)
- [SPEE V3.2 — The Isles : migration de l'existant](SPEE_Isles_Existant_V32.md)
- [SPEE V4.0 — Dossier de lancement](SPEE_Lancement_V40.md)
- [SPEE V4.4 — Langues et communication extraterrestres](SPEE_Langues_V44.md)
- [SPEE V0.11 — Exploration maritime et sous-marine](SPEE_Maritime.md)
- [SPEE V1.8 — Missions dynamiques](SPEE_Missions_V18.md)
- [SPEE V0.8 — Optimisation et streaming planétaire](SPEE_Optimisation_Streaming.md)
- [SPEE V0.13 — Persistance multiplanétaire](SPEE_Persistance.md)
- [SPEE V0.3 — Physique, pilotage et transitions](SPEE_Physique_Vol.md)
- [SPEE V0.6 — Population et écosystèmes](SPEE_Population_Ecosystemes.md)
- [SPEE V1.9 — Pipeline graphique détaillé](SPEE_Production_Graphique_V19.md)
- [Prompt maître — reprise SPEE / Earth Hunting Grounds](SPEE_Prompt_Astra.md)
- [SPEE V3.4 — Réserves existantes](SPEE_Reserves_V34.md)
- [SPEE — Roadmap et registre de validation](SPEE_Roadmap.md)
- [SPEE V4.8 — Simulation galactique persistante](SPEE_Simulation_Galactique_V48.md)
- [SPEE V2.8 — Systèmes stellaires](SPEE_Systemes_Stellaires_V28.md)
- [SPEE V3.7 — Technologies modulaires](SPEE_Technologies_V37.md)
- [SPEE V2.1 — Terrain sphérique et streaming](SPEE_Terrain_Spherique_V21.md)
- [SPEE V3.3 — Terre historique et DLC : migration de l'existant](SPEE_Terre_DLC_V33.md)
- [SPEE V0.4 — Terre géographique et génération mondiale](SPEE_Terre_Geographie.md)
- [SPEE V0.10 — Terre historique et DLC](SPEE_Terre_Historique.md)
- [SPEE V0.9 — The Isles : intégration planétaire](SPEE_The_Isles.md)
- [SPEE V2.5 — Réseaux de transport et circulation](SPEE_Transports_V25.md)
- [SPEE V0.5 — Vaisseaux et intérieurs](SPEE_Vaisseaux_Interieurs.md)
- [SPEE V1.7 — Combat spatial et véhicules](SPEE_Vehicules_V17.md)
- [SPEE V1.3 — Générateur urbain universel](SPEE_Villes_V13.md)
- [SPEE V2.9 — World Studio](SPEE_World_Studio_V29.md)
- [SPEE V3.1 — Yautja Prime](SPEE_Yautja_Prime_V31.md)

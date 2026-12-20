# SPEE V0.2 — Audit ciblé et architecture de raccordement
Date : 17 décembre 2026. Lecture GitHub de sept fichiers sur les branches par défaut ; aucune compilation ni modification distante. Les SHA ci-dessous sont des blobs, pas des commits. Les chiffres historiques ne sont pas un inventaire exhaustif actuel.

## Sources effectivement lues
| Dépôt | Fichier | SHA blob |
|---|---|---|
| Yautja_Base | README.md | 94341e26fdc4a7d5d3684b4c6871ac8d47df4661 |
| Yautja_Base | docs/INTEGRATION.md | 9cbfda641283a8ffb80b566b8ad290f1d11c04b2 |
| yautja-la-longue-chasse | README.md | non consigné ici |
| yautja-la-longue-chasse | docs/clan-war-planets-v96.md | c188bc40647c61bf216bcf026a013141864c4fce |
| yautja-la-longue-chasse | docs/planet-coastline-references-v97.md | 0ceab700a4f480a5655f6b7a34f0af66cd656b72 |
| yautja-la-longue-chasse | docs/integration-v99.md | 625d524b9a4c86959f92e01041e3103477ac8ca1 |
| yautja-la-longue-chasse | package.json | 5d235029e05e58648c973ded74e7a4bf3d7201eb |

## Matrice de raccordement
| Domaine | Preuve documentaire | Action SPEE | Limite |
|---|---|---|---|
| Atlas | V96/V97 : 30 fronts, 36 territoires chacun, globe orientable | Adaptateur de sélection et couche stratégique | Ne pas transformer les 30 fronts fictifs en planètes canoniques |
| Géographie | Natural Earth 110m et 50m étudiés en V97 | Importer les véritables côtes terrestres, sans déformation | Les études radiales existantes ne sont pas une Terre 1:1 |
| Galaxie | app/game/galaxyRegistry.ts référencé | Résoudre les identités planétaires | Lire le code avant de définir les interfaces |
| Preserve | V99 : interception, huit dépôts, récupération physique | Réutiliser les contrats d'IA et de mission dans des lieux fictifs | Preserve Hunt et The Isle ne sont pas présumés identiques |
| Homeworld | V99 : guidage, collisions, cache | Adapter navigation et portes | Géométrie 2.5D non convertible automatiquement en 3D |
| Vaisseaux | README historique : huit salles, deux ponts | Inventorier plans, portes, équipements et services | Aucun modèle 3D certifié par cette lecture |
| Espace | package.json : suites test:space:v7 à v11, ascenseurs, pression, stations, abordage, retour, équipage | Reprendre les contrats et exécuter les suites existantes | Présence de scripts ≠ succès des tests |
| Sauvegarde | Archives des fronts indépendantes ; export campagne distinct | Adaptateur transactionnel avec espaces de noms | Aucun transfert de gains des exercices sans décision explicite |
| Base | snapshot-v1, resolveLocal, export hors ligne | Épingler commit, checksum et correspondances | Aucun écrasement des statistiques runtime |
| Excel | docs/YAUTJA_V99_SUIVI.xlsx et script de vérification | Ajouter un registre SPEE après lecture du classeur | Classeur non inspecté directement |
| Build | React/Canvas, Next/Vinext, package engines Node 24.x | Prototype 3D isolé et chargé à la demande | README mentionne Node 22.13 : vérifier CI/lockfile avant de choisir |

## Priorités de vérification avant codage
1. Énumérer branches, PR, arbres et derniers commits des deux dépôts ; retrouver l'ébauche Terre/The Isle par noms et contenu, y compris branches non fusionnées.
2. Lire registre galactique, routeurs de modes, runtime des vaisseaux, sauvegardes, tests espace, atlas, Preserve, The Isle et bible de campagne. Ne pas confondre documentation historique et état courant.
3. Exporter Yautja Base avec le profil consommateur, vérifier dataset_sha256 et conserver les identifiants locaux. Les originaux sont une couche explicitement autorisée, distincte du canon.
4. Lire Excel et ses générateurs ; ajouter les tâches sans écraser les feuilles historiques. Relever les actifs réellement présents et les références multiples.
5. Exécuter baseline lint/typecheck/tests/build et enregistrer commit, environnement, échecs préexistants. Pas de fusion massive ni migration moteur sans preuves.

## Décisions d'architecture proposées
- Le globe stratégique demeure intact ; un adaptateur PlanetSelection fournit une destination au module SPEE optionnel. Pas de second registre de planètes concurrent.
- Un seul propriétaire de la simulation et de la sauvegarde à tout instant. Le module 3D reçoit un snapshot immuable, puis renvoie un résultat transactionnel validé. Le runtime 2D reste accessible.
- États de transition : idle, preparing, ready, entering, active, returning, committed, aborted. Identifiant de transaction idempotent ; annulation avant commit ; reprise au dernier état sûr après crash.
- Les coordonnées ECEF double précision servent au monde global ; ENU local pour rendu/physique. Changement d'origine atomique pour caméra, corps, particules, audio et navigation. Ne pas déplacer les coordonnées persistantes.
- Les scènes 3D et 2D partagent les IDs et états, pas nécessairement les meshes ou sprites. Chaque perspective possède des actifs dédiés si nécessaire.
- Une Terre moderne géographique et des instances historiques ou fictives séparées. Pas de données personnelles, de plans privés ni de reproduction de dispositifs de sécurité réels. Les scénarios hostiles utilisent des sites fictifs et une population synthétique.

## Critères de passage du prototype
- Ouvrir la carte existante, choisir Terre, entrer en 3D, annuler puis revenir sans perte d'état.
- Une zone géographique publique non sensible et une zone fictive de chasse, avec attribution et date de données visibles.
- Traversée orbitale, descente, atterrissage, sortie, retour au vaisseau et remontée ; journal de transition et capture vidéo réelle.
- Test de coupure réseau, quota cache, données invalides, perte du contexte GPU et fermeture pendant transition.
- Mesurer p50/p95/p99 frame time, mémoire CPU/GPU, temps de préparation, débit et trous de terrain. Cibles initiales à calibrer : 60 FPS desktop, 30 FPS profil réduit ; aucune garantie avant mesure.
- Régression des 30 archives de fronts, sauvegardes de campagne, commandes tactiles et clavier. Aucun gain du mode exercice transféré par erreur.

## État
Audit documentaire ciblé terminé ; ébauche Terre non retrouvée par la première recherche. Arbre complet, branches, PR, sources runtime, classeur et assets non audités exhaustivement. Aucun code, test ou capture ingame nouvellement produit.

## Avenant V0.3 — veille et pilotage
Avant chaque passe, actualiser les deux dépôts GitHub, comparer les SHA et les PR depuis le checkpoint précédent, puis documenter les impacts et les preuves. Voir `SPEE_Physique_Vol.md` pour le checkpoint du 17 décembre 2026, les contrats de vol, le streaming prédictif et les douze recettes VOL-01 à VOL-12. La PR #350 et la mention runtime V113 imposent une nouvelle inspection des interfaces The Isles ; ne pas se fier au README V99 seul. Conception uniquement, aucun code modifié.

## Actualisation V0.4 — 17 décembre 2026
Recherche des derniers commits renouvelée : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Identiques aux résultats V0.3. Ce contrôle ne couvre pas toutes les branches ni PR ouvertes. Ébauche Terre et classeur non inspectés dans cette passe. Aucun changement GitHub ni test runtime effectué.

## Actualisation V0.5
Commits retournés inchangés : Base 32018b8d, jeu d9d23e0e. Lecture directe de catalog/vehicle.md et app/game/galaxyRegistry.ts. Catalogue 34 notices ; orbites normalisées non physiques. Audit des branches, Excel et ébauche Terre toujours ouvert.

## Vérification V0.6
Derniers commits retournés inchangés : Base 32018b8d, jeu d9d23e0e. Aucun nouvel audit exhaustif ni test runtime.

## Checkpoint V0.7
17 décembre 2026 : dernière recherche de commits inchangée, Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Pas de nouvel audit exhaustif des branches ni de tests runtime.

## Checkpoint V0.8 — 17 décembre 2026
Recherche des derniers commits renouvelée : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Identiques au checkpoint V0.7. Cette vérification ne couvre pas toutes les branches/PR. Aucun test runtime exécuté. Ébauche Terre et Excel toujours à inspecter.

## Actualisation V0.9
Derniers commits retournés inchangés : Base 32018b8d ; jeu d9d23e0e. Diff PR350, Excel et ébauche Terre non inspectés dans cette passe.

## Passe V0.10 — 17 décembre 2026
Derniers commits retournés inchangés : Base 32018b8d, jeu d9d23e0e. Lecture des titres du catalogue location.md : Grandes Plaines, Los Angeles 1997, Gunnison, Bouvetøya, pyramide AVP, PHG, Concrete Jungle. Pas de validation exhaustive des fiches ni du runtime.

## Vérification V0.11
Derniers commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Inchangés. Aucun audit supplémentaire des fichiers runtime ou Excel ni modification GitHub.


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

## Vérification V1.6 — 17/12/2026
Derniers commits retournés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Audit des contrôleurs, Excel et assets encore ouvert.


## Mise à jour V1.7
V1.7 : commits retournés inchangés (Base 32018b8d, jeu d9d23e0e). Aucun nouveau fichier source inspecté ni test exécuté.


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

Le [relevé G00](SPEE_G00.md) documente la révision de référence du jeu et les limites du contrôle. La [traçabilité](SPEE_Tracabilite_V101.md) relie 150 critères à 25 tickets et 65 scénarios. Neuf classeurs et 239 feuilles ont été lus. Les 97 tests historiques ciblés et les 9 contrôles complémentaires ont réussi dans les copies de travail.

La validation de Yautja_Base à la révision `77621eb9` remonte 130 erreurs. L'ancien export reproductible sert de témoin isolé. Le raccordement au catalogue actuel reste bloqué. Voir les [décisions V11](SPEE_Consolidation_V110.md) pour les vérifications restantes et les limites de réutilisation des ressources.

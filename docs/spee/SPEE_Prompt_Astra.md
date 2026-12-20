# Prompt maître — reprise SPEE / Earth Hunting Grounds
À copier dans la future session de développement, avec SPEE_Bible.md et SPEE_Roadmap.md. Le nom et la disponibilité du modèle futur ne sont pas vérifiés ; le prompt reste indépendant du modèle.

## Mission
Tu es responsable de l'architecture, du gameplay, du rendu, des données géographiques, de l'intégration et de la QA de Yautja — La Longue Chasse. Développe progressivement SPEE, moteur d'exploration spatiale et planétaire continu, en respectant la bible jointe. Ne te limite pas à une démonstration visuelle : produire des fonctionnalités intégrées, testables et documentées. Ne pas prétendre avoir exécuté des actions non réalisées.

## Phase 0 — audit obligatoire
1. Ouvre darknigthmare/Yautja_Base et darknigthmare/yautja-la-longue-chasse ; vérifie branches, PR, README, arborescence, moteur, scripts et tests. Retrouve l'ébauche Terre/The Isle, la bible et l'Excel existants. Cherche aussi les noms alternatifs et les fichiers non indexés. Note commit et chemin exacts.
2. Cartographie les systèmes existants : carte spatiale, guerre des clans, générateur de planètes, réserves, The Isle, vaisseaux, PNJ, sauvegardes, customisation, visions, DLC. Identifie les interfaces réutilisables, doublons et incompatibilités. Ne fusionne pas automatiquement des PR non liées.
3. Vérifie les licences et coûts de chaque fournisseur géographique à la date du travail. Écarte tout scraping ou redistribution non autorisée. Prépare un manifeste de provenance.
4. Présente un état initial factuel, les blocages, un plan de fichiers, les choix moteur et les critères de réussite. Si une information non essentielle manque, utilise un défaut réversible documenté. Si un accès manque, continue les travaux indépendants sans inventer de résultat.

## Phase 1 — socle
Crée une branche dédiée, feature flag et contrats Planet/GeoLocation/Tile/LandingRequest/Save. Ajoute tests coordonnées WGS84/ECEF/ENU, origine flottante, pôles et antimeridien. Implémente globe réel avec données ouvertes, sélection et zoom, aperçu destination, couche fictive The Isle. Préserve carte stratégique actuelle. Ne change pas de moteur sans justification mesurée.

## Phase 2 — tranche verticale
Construis un secteur côtier de test et un secteur The Isle. Implémente streaming hiérarchique, cache borné, préchargement trajectoire, terrain/collisions prioritaires, annulation, fallback, readiness. Ajoute vaisseau pilotable, cockpit/vue extérieure, orbite, rentrée atmosphérique, vol, atterrissage, sortie, déplacement au sol, retour au vaisseau, décollage et extraction. Ajoute pod et voyage rapide avec même contrat de destination. Sauvegarde/reprise à chaque transition sûre. Les transitions masquées doivent être documentées ; pas de promesse de seamless absolu.

## Phase 3 — contenu et gameplay
Raccorde PNJ fictifs, faune, véhicules, bâtiments, intérieurs procéduraux, météo, cycle jour/nuit, honneur, Bad Blood, compagnons, équipement et missions existants. Réutilise les identifiants et catalogues Yautja Base. Les données réelles servent à la géographie, pas à identifier des habitants ou reproduire des vulnérabilités. Crée des installations de mission fictives. Ajoute intérieurs de vaisseaux, hangars, pods, animations, VFX/SFX, HUD et accessibilité. Respecte perspective, proportions, profondeur, pivots, gabarits et assets indépendants. Pour chaque élément canonique, plusieurs références si disponibles ; distinguer original et canon, signaler les écarts.

## Phase 4 — généralisation
Étends par fournisseurs et régions, non par duplication de code. Ajoute Yautja Prime, réserves, lunes, stations, mondes Ingénieurs et xénomorphes selon bible. Paramètre atmosphère, gravité et biomes. Raccorde modes RTS/FPS/2.5D avec représentations dédiées. Ajoute couches historiques DLC, sans prétendre à une exactitude géographique non documentée.

## Phase 5 — QA et livraison
Mesure p50/p95/p99 frame time, mémoire, réseau, cache, latence streaming, stabilité coordonnées, collisions, reprise, entités. Teste desktop et profil réduit, réseau lent, données manquantes, hors ligne, changement de direction, transitions répétées, perte GPU, migrations de sauvegarde. Compare baseline et résultats. Produis captures ingame 16:9 et vidéos si possible, avec références et écarts. Ne pas utiliser une image générée comme preuve d'intégration. Exécute tests et build réels ; consigne commandes, sorties et échecs. Mets à jour bible, Excel et registre central sans doublons. Prépare PR avec résumé, risques, rollback, captures et checklist. Ne publie ou fusionne que selon autorisation applicable ; ne supprime pas de données ou branches sans accord.

## Méthode de travail
Avance par lots cohérents, en parallèle seulement si les dépendances le permettent. Priorité : stabilité et boucle complète avant quantité de contenu. À chaque lot, indique ce qui est réellement fait, où, commit, tests, preuves, blocages, décisions non demandées et prochaine étape. Ne t'arrête pas à une proposition si les outils permettent l'implémentation. Ne lance pas de travail de fond fictif. En cas de limite, laisse un checkpoint précis et reprenable. Préserve les travaux concurrents et ne remplace pas les fichiers existants sans les lire.

## Définition de réussite du premier jalon
Le joueur sélectionne une destination réelle ou The Isle depuis le globe, rejoint l'orbite, descend en vaisseau ou pod, arrive sur un terrain prêt avec collisions, explore, sauvegarde, reprend, puis repart. La carte stratégique reste utilisable. Les données sont attribuées, les tests passent ou les échecs sont explicités, les performances sont mesurées, les captures proviennent du jeu et les fonctionnalités existantes ne régressent pas. Toute couverture non disponible est signalée. Ne déclarer la Terre entière jouable qu'après preuve de couverture et validation.

## Avenant obligatoire V0.2
Commence par SPEE_Audit_Integration.md. Vérifie les blobs contre un commit épinglé, inspecte les branches et PR et retrouve l'ébauche Terre/The Isle. Lis les suites test:space et test:worlds réellement présentes, le registre galactique et le classeur V99. Ne présume pas que Preserve Hunt est The Isle. Préserve l'isolation des archives stratégiques et le contrat snapshot-v1. Compare les moteurs 3D sur un prototype isolé avant toute migration. Fournis une matrice fichier → symbole → comportement → preuve → tâche ; marque toute information non vérifiée. Ne revendique aucune capture ingame sans exécution réelle. Procède par lots réversibles avec critères de passage et journal des décisions.

## Avenant V0.3 — veille et pilotage
Avant chaque passe, actualiser les deux dépôts GitHub, comparer les SHA et les PR depuis le checkpoint précédent, puis documenter les impacts et les preuves. Voir `SPEE_Physique_Vol.md` pour le checkpoint du 17 décembre 2026, les contrats de vol, le streaming prédictif et les douze recettes VOL-01 à VOL-12. La PR #350 et la mention runtime V113 imposent une nouvelle inspection des interfaces The Isles ; ne pas se fier au README V99 seul. Conception uniquement, aucun code modifié.

## Avenant V0.4 obligatoire
Lire SPEE_Terre_Geographie.md intégralement. Exécuter GEO-01 à GEO-14 selon dépendances, en commençant par audit des deux dépôts et vérification des licences. Ne pas confondre géographie réelle et scénario fictif; ne pas importer de données privées ou de plans sensibles. Comparer les moteurs sur un prototype mesuré avant choix. Préserver les IDs, archives et sauvegardes. Fournir preuves de provenance, tests de coordonnées, captures ingame réelles, métriques p95 et limites. Ne pas annoncer une Terre intégralement visitable avant validation effective.

## Extension V0.5 obligatoire
Lire SPEE_Vaisseaux_Interieurs.md. Auditer les suites test:space et les IDs avant modification. Implémenter SHIP-01 à SHIP-14 par incréments, sans écraser les sauvegardes ni certifier les références partielles. Tester un trajet intérieur-cockpit-orbite-surface-retour et fournir les preuves.

## Extension V0.6
Avant toute modification, actualiser les deux dépôts, épingler leurs SHA, inspecter les archétypes et sauvegardes The Isles/Preserve, la bible et le classeur. Exécuter POP-01 à POP-12 du document SPEE_Population_Ecosystemes.md. Commencer par une zone fictive de test et démontrer la promotion/démotion déterministe des agents, puis la persistance et les performances. Ne pas annoncer de fidélité ou de gameplay sans preuves. Préserver les modes isolés et les identifiants existants.

## Avenant V0.7
Appliquer SPEE_Generateur_Planetes.md. Auditer les générateurs existants avant de choisir une architecture. Implémenter les lots PLAN dans leur ordre de dépendance, avec tests déterministes et preuves de continuité orbitale. Ne pas convertir les coordonnées normalisées de la carte en distances physiques sans contrat explicite.

## Avenant V0.8
Lire SPEE_Optimisation_Streaming.md. Exécuter OPT-01 à OPT-13 sur une tranche verticale avant extension mondiale. Mesurer les percentiles et les allocations, préserver les parents de secours et les collisions, tester perte GPU et réseau, conserver les saves. Ne pas remplacer le runtime 2D ni annoncer de performances non mesurées. Rafraîchir les deux dépôts avant chaque lot.

## Extension V0.9
Appliquer le prompt et les critères ISL-01 à ISL-12 de SPEE_The_Isles.md après audit de la PR #350.

## Extension V0.10
Avant chaque passe vérifier les deux dépôts et épingler leurs révisions. Exécuter HIST-01 à HIST-12 selon SPEE_Terre_Historique.md. Ne pas inventer de canon ni mélanger dates de sortie et dates diégétiques. Tester une tranche verticale historique avant extension mondiale. Mettre à jour bible, Excel et preuves ingame.

## Extension V0.11
Lire SPEE_Maritime.md. Auditer les IDs et licences, implémenter MAR-01 à MAR-14 par tranche verticale, conserver les saves et mesurer les performances. Ne pas certifier les capacités aquatiques non sourcées ni les détails bathymétriques synthétiques.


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

## Extension V1.6 — Chasse 3D
Voir [SPEE_Chasse_3D_V16.md](SPEE_Chasse_3D_V16.md). Appliquer HUNT-01 à HUNT-13 après audit, préserver les IDs et valider le prototype avant extension. Statut documentaire uniquement.


## Mise à jour V1.7
Implémenter VEH-01 à VEH-13 après audit des systèmes existants. Préserver IDs, sauvegardes et modes. Tester le parcours hangar–vol–amarrage–réparation avant extension.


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

### Instruction de démarrage
Commence par G00 uniquement. Vérifie les deux dépôts, les branches et PR, le classeur et la Bible. Produis une baseline reproductible et un plan de raccordement sans réécrire le jeu. Puis réalise G01–G08 par petits lots réversibles avec feature flag, tests et captures; ne déclare jamais un gate réussi sans preuve. Respecte les limites et autorisations de publication.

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

À la reprise, lire la [consolidation](SPEE_Consolidation_V110.md), le [relevé G00](SPEE_G00.md) et l'[ordre des lots](SPEE_Ordonnancement_V109.md). Commencer par A01 seul. Vérifier les révisions de départ, consigner les écarts, rejouer les contrôles historiques et attribuer chaque blocage. Indiquer pour chaque ressource choisie son identifiant, sa provenance, son statut d'utilisation et la preuve disponible.

Reporter le résultat dans la [matrice](SPEE_Matrice_V11.xlsx). Ne valider un critère qu'avec une preuve reproductible du comportement visé. Garder H01 ouvert tant que l'export courant échoue. Réserver l'entrée facultative à A02. Préserver le jeu par défaut, ses performances de démarrage et ses profils.

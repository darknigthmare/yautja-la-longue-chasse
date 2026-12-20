# SPEE V3.6 — Bestiaire et flore
Statut : spécification, pas implémentation. 17 décembre 2026.
## Sources natives
- Yautja Base commit 32018b8d4240b2ec550cffc3c40d43a3d111c01f : https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/species.md (56 fiches, pas 56 espèces uniques).
- La Longue Chasse commit d9d23e0ecc69d9c695de9da8afa4c85cd1298189 : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/companionCatalogueV56.json (11 entrées, chacune une pose native et zéro clip natif déclaré).
- Conserver les sources, hashes, pivots et identifiants. Le chien 2018 est une interprétation utilisateur, non certifiée 1:1.
## Compagnons natifs
| ID | Nom | Morphologie de référence |
|---|---|---|
| original-companion-01 | Kharok | cornu, épines dorsales |
| original-companion-02 | Drash | crête, épaules cuirassées |
| original-companion-03 | Threk | trapu, plaques |
| original-companion-04 | Vrashak | pointes longues |
| original-companion-05 | Skaarn | museau allongé |
| original-companion-06 | Neshk | reptilien bas |
| original-companion-07 | Kreshar | tusques, queue longue |
| original-companion-08 | Vashrok | élancé, queue bouclée |
| original-companion-09 | Rhazhek | tête à lame, queue cuirassée |
| original-companion-10 | Khaaz | museau effilé, plaques dorsales |
| user-preddog-2018 | Chien Yautja 2018 | interprétation utilisateur |
## Registre de recherche
- Films : River Ghost, chiens 2010 et 2018 distincts, Kalisk, Bud (individu, taxonomie à vérifier), organismes de Genna (plantes mobiles, faune volante et autres formes à relever plan par plan), Xénomorphes et Predalien. Ne pas inventer noms officiels.
- Comics/romans : Rhynth de Ryushi, hybrides volants de Rift War, plante de LV-363, Drukathi, Amengi, Arcturiens, humanoïdes tétrabrachiaux et autres peuples : voir V3.5 ; ne pas convertir les peuples en animaux. Sources primaires et morphologies à confirmer.
- Jeux : Vy’drach mentionné dans Extinction ; variantes Capcom Arachnoid, Chrysalis, Razor Claws, Defender, Smasher, Stalker, Warrior ; variantes SNES Crocodile, Gorilla, Gargoyle, Snake à vérifier sur la version originale. Alien_Base reste référentiel des castes et cycles biologiques.
- Trophées : crânes non identifiés de Predator 2 et autres œuvres, identifier par scène et géométrie ; ne pas déduire une espèce complète d'un crâne. Reconstruction hypothétique explicitement originale.
- Originaux Hive Warriors déjà indexés : coureur de lianes VARA-KESH, rampeur de vase ESHRA, coureur des canyons KHARUUN, nuée des puits TEREK-VA, rôdeur blanc NERETH, pince de récif OSHARA, lézard de cendre RUKH TAL, charognard des rues DHAROS. Vérifier les liens interprojets avant fusion.
## Contrats proposés
SpeciesRecord : id, continuityId, sourceRefs, taxonKind, verification, anatomyRef, habitatRefs, behaviorRef, assetRefs, sizeEvidence, unknownFields. CreatureInstance : entityId, speciesId, worldKey, pose, health, ageStage, affiliation, persistentFlags. FloraPatch : patchId, speciesId, seed, density, growthStage, season, damageDelta. Les données inconnues restent null, pas de fausse précision.
## Écologie
Générer habitats à partir de température, pression, eau, substrat et ressources ; profils de tolérance par espèce, capacité de charge, prédation, migration, reproduction et mortalité. Simulation individuelle proche, cohortes distantes, événements déterministes. Aucun spawn dans roche, vide ou milieu incompatible. Préserver les populations uniques. Les organismes intelligents ont leur propre système social et ne sont pas des proies par défaut.
## Production visuelle
Référence multi-angle et échelle documentée, silhouette, anatomie, matériaux PBR, rig dédié si incompatible, locomotion (marche/course/nage/vol selon anatomie), repos, alimentation, alerte, interactions, réactions, audio, LOD et collisions. Pour les compagnons : points d'attache de harnais, ordres, rappel, soins, transport, sauvegarde de loyauté. Monture uniquement si anatomie et lore compatibles. Les sprites 2D natifs restent indépendants et ne sont pas écrasés par le GLB.
## Flore
Strates sol/canopée, plantes aquatiques, fongiques, bioluminescentes, épineuses, symbiotiques et mobiles. Les familles génériques sont des outils de génération, pas des espèces canoniques. Propagation et repousse déterministes, interaction avec météo et dégâts V2.6. Références de Genna et LV-363 à relever avant certification.
## Acceptation
- BST-01 : Inventaire et déduplication par continuité ; preuve requise, statut ouvert.
- BST-02 : Sources primaires et droits ; preuve requise, statut ouvert.
- BST-03 : Morphologie et échelle ; preuve requise, statut ouvert.
- BST-04 : Rig et locomotion ; preuve requise, statut ouvert.
- BST-05 : Matériaux et LOD ; preuve requise, statut ouvert.
- BST-06 : Habitat compatible ; preuve requise, statut ouvert.
- BST-07 : Prédation et migration ; preuve requise, statut ouvert.
- BST-08 : Flore et croissance ; preuve requise, statut ouvert.
- BST-09 : Compagnons et montures ; preuve requise, statut ouvert.
- BST-10 : Trophées et provenance ; preuve requise, statut ouvert.
- BST-11 : Persistance sans duplication ; preuve requise, statut ouvert.
- BST-12 : Performance et simulation distante ; preuve requise, statut ouvert.
- BST-13 : Validation visuelle multi-angle ; preuve requise, statut ouvert.
- BST-14 : Régression 2D et 3D ; preuve requise, statut ouvert.
## Prototype
Importer les 11 identifiants V56 sans modifier les sprites ; choisir Kharok et le chien 2018 comme cas de rigs distincts, puis une créature sauvage de référence. Tester sauvegarde, rappel, changement de vue, transition planète/vaisseau, absence de doublons et fidélité à la référence disponible. Aucun test exécuté ici. Excel 47 feuilles non inspecté directement. Prochaine V3.7 : technologies Yautja existantes.

# SPEE — Faune originale V1 : 30 candidats
Suite V9 Stellar Dream. Faune non sapiente originale, noms provisoires, collisions Base non vérifiées. Origines reprises du catalogue actif; présence non canon et non implémentée. Les usages conditionnels nécessitent validation biologique et bien-être.

| ID | Biome | Origine | Morphotype | Nom | Régime | Gameplay |
|---|---|---|---|---|---|---|
| FAUNA-ORIG-001 | Canopée | Kor-Venn | planeur | Velkir | frugivore | compagnon conditionnel |
| FAUNA-ORIG-002 | Canopée | Ish-Tala | grimpeur à six membres | Tavoli | insectivore | observation |
| FAUNA-ORIG-003 | Canopée | Myr-Sylva | brouteur mycophage | Myrak | mycophage | élevage conditionnel |
| FAUNA-ORIG-004 | Canopée | Ela-Syl | pollinisateur ailé | Elari | nectarivore | agriculture |
| FAUNA-ORIG-005 | Canopée | Elyn-Vara | prédateur arboricole | Veyrak | carnivore | chasse réglementée |
| FAUNA-ORIG-006 | Canopée | Ruva-Tess | oiseau à quatre yeux | Ruvik | omnivore | compagnon conditionnel |
| FAUNA-ORIG-007 | Steppes | Vor-Ruun | herbivore hexapode | Vorrak | herbivore | monture conditionnelle |
| FAUNA-ORIG-008 | Steppes | Kaal-Vent | coureur quadrupède | Kaalor | herbivore | monture conditionnelle |
| FAUNA-ORIG-009 | Steppes | Tav-Kel | brouteur laineux | Tavuun | herbivore | élevage conditionnel |
| FAUNA-ORIG-010 | Steppes | Ur-Tundra | fouisseur isolé | Urdak | omnivore | observation |
| FAUNA-ORIG-011 | Steppes | Arkh-Ter | brouteur cuirassé | Arkhonel | herbivore | observation |
| FAUNA-ORIG-012 | Steppes | Draa-Kel | prédateur digitigrade | Draavik | carnivore | chasse réglementée |
| FAUNA-ORIG-013 | Aquatique | Vhal-Deep | nageur abyssal | Vhalik | détritivore | observation |
| FAUNA-ORIG-014 | Aquatique | Qel-Reef | nageur récifal | Qelari | algivore | aquaculture conditionnelle |
| FAUNA-ORIG-015 | Aquatique | Oryn-Tide | amphibien à nageoires | Oryvik | omnivore | compagnon conditionnel |
| FAUNA-ORIG-016 | Aquatique | Nyr-Esse | grand nageur | Nyraal | herbivore | monture conditionnelle |
| FAUNA-ORIG-017 | Aquatique | Ivra-Sol | nageur isolé | Ivrak | carnivore | observation |
| FAUNA-ORIG-018 | Aquatique | Yss-Marek | prédateur des marais | Yssor | carnivore | chasse réglementée |
| FAUNA-ORIG-019 | Souterrain | Vesh-Duun | fouisseur minéral | Veshik | détritivore | observation |
| FAUNA-ORIG-020 | Souterrain | Ekra-Duun | ver segmenté | Ekril | détritivore | observation |
| FAUNA-ORIG-021 | Souterrain | Nyss-Lux | pollinisateur nocturne | Nyssil | nectarivore | agriculture |
| FAUNA-ORIG-022 | Souterrain | Sael-Lux | brouteur luminescent | Saelor | herbivore | observation |
| FAUNA-ORIG-023 | Souterrain | Syr-Glace | fouisseur cryophile | Syrak | omnivore | observation |
| FAUNA-ORIG-024 | Souterrain | Nex-Veil | insectoïde électrosensible | Nexil | insectivore | observation |
| FAUNA-ORIG-025 | Extrême | Aur-Nebel | flotteur atmosphérique | Aurav | filtreur | observation |
| FAUNA-ORIG-026 | Extrême | Hess-Aer | planeur atmosphérique | Hessik | insectivore | monture conditionnelle |
| FAUNA-ORIG-027 | Extrême | Drev-Ignis | reptile thermophile | Drevik | omnivore | observation |
| FAUNA-ORIG-028 | Extrême | Tor-Sal | brouteur salin | Torgal | herbivore | élevage conditionnel |
| FAUNA-ORIG-029 | Extrême | Mek-Shaar | coureur désertique | Mekril | omnivore | monture conditionnelle |
| FAUNA-ORIG-030 | Extrême | Kal-Aure | charognard thermique | Kalyor | charognard | observation |

## Contrat technique
SpeciesId distinct AnimalId, populationId, habitatId, provenance, régime, besoins, locomotion, perception, âge, santé, protection des jeunes, état reproductif, socialité, migration. Génération déterministe par niche; capacité de charge et stocks alimentaires bornés; pas de respawn d'individu nommé. Compagnons/montures : consentement comportemental fictif, apprivoisement progressif, repos, soins, compatibilité selle et charge, refus si blessé, rappel sûr. Élevage uniquement non sapient et profil compatible. Réutiliser exoBestiary/exoLife/ExoLife/exoHounds/exoMounts après audit, éviter nouveaux registres concurrents. LOD anatomique, instancing, frustum/occlusion culling, IK, animation contextuelle, audio spatial, simulation agrégée hors écran, promotion/démotion sans duplication. Prototype : Velkir, Vorrak, Qelari, Nyssil, Aurav et Yssor; tester migration, alimentation, protection, apprivoisement, charge, nage, vol, reprise après éviction, identité, performance. Rattacher LIFE-001/002/003, WORLD-002, AUDIO-002, RENDER-001. Aucun test/runtime/merge/deploy. 80 civilisations actives inchangées.

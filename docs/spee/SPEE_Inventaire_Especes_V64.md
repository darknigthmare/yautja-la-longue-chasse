# SPEE V6.4 — Inventaire des espèces et castes
18 décembre 2026 — conception, pas implémentation.

## Sources et limites
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f, jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Catalogue https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/species.md : 56 fiches, 14 verified, 15 partial, 27 to_verify (comptage à confirmer avant import). Ne pas assimiler fiches, espèces biologiques et modèles. Excel non lu, fichiers 3D non audités.

## Registre de rapprochement
| Groupe | Références relevées | Action |
|---|---|---|
| Films | Aliens pyramide, Alien Dead End, hounds 2018, Kalisk, Predalien Requiem, Queen/Facehugger/egg/Chestburster AVP, hounds 2010, River Ghost | Continuité et morphologie distinctes; Dead End fan |
| Capcom | Stalker, Warrior, Arachnoid, Chestburster, Chrysalis, Defender, Facehugger, Infectoid, Queen, Razor Claws, Smasher | Captures de la révision précise, ne pas déduire une caste biologique du nom |
| Extinction | Vy’drach, Runner, Drone, Praetorian | Relever sprites et comportement |
| AVP 2010 | Facehugger, Warrior, Predalien, Queen | Vérifier les modèles et animations |
| AVP2 / Primal Hunt | Predalien, Queen, Predalien Primal Hunt | Rapprocher sans fusion automatique |
| Last Clan | Queen | Vérifier adaptation |
| SNES | Crocodile, Gorilla, Gargoyle, Snake Alien | Candidats à vérifier |
| Imprimés | Hish-Qu-Ten, Rhynth, hybrides volants Rift War, plante LV-363 | Séparer continuités et flore |
| Originaux Hive | VARA-KESH, ESHRA, KHARUUN, TEREK-VA, NERETH, OSHARA, RUKH TAL, DHAROS | Rapprocher les IDs natifs, ne pas présenter comme canon |
| Faune terrestre | Scorpions NES, scorpion et serpent 1987, ours/loup/serpent Prey | Reporter V6.5 |

## Extensions candidates hors de ce registre
Ingénieurs, Amengi, Arcturiens, Drukathi, humanoïdes tétrabrachiaux, Neomorphes, Deacons, Protomorphes : rechercher dans les autres catalogues et sources primaires avant de conclure à une absence. River Ghost : ID yautja-film-predators10-river-ghost, to_verify. Kalisk : yautja-film-kalisk, partial. Hish : yautja-print-hish, partial. Ne pas attribuer une civilisation, une langue, un rang ou une planète sans preuve.

## Contrat proposé
SpeciesProfile : stableId, continuityId, sourceRefs, taxonKind (species/caste/stage/hybrid/unknown), parentId nullable, morphologyId, habitatRefs, behaviorProfile, rigId nullable, assetLinks, evidenceStatus, rightsStatus. Les propriétés inconnues restent null. CreatureInstance : instanceId, profileId, worldKey, pose, health, lifecycleState, ownership, persistentDelta. Le changement de stade conserve la filiation sans dupliquer l'individu. Les représentations 2D et 3D partagent l'identité, pas nécessairement le rig. Les modèles de substitution sont étiquetés provisoires.

## Production
P0 Jungle Hunter et une proie native The Isles; P1 River Ghost, hounds 2010/2018, Kalisk et cycle xénomorphe minimal; P2 castes des adaptations, Ingénieurs et autres espèces documentées; P3 civilisations et originaux. Pour chaque lot : sources face/profil/dos, dimensions attestées ou estimées étiquetées, rig, locomotion, interactions, collisions, LOD, audio, habitat, tests et captures ingame. Ne pas générer les apparences inconnues comme canon. Préserver les règles de chasse et les accès de reconnaissance.

## Acceptation (tous ouverts)

- SPECINV-01 — IDs et alias sans doublon : ouvert.
- SPECINV-02 — Continuité explicite : ouvert.
- SPECINV-03 — Espèce/caste/stade/hybride distincts : ouvert.
- SPECINV-04 — Sources primaires et incertitudes : ouvert.
- SPECINV-05 — Morphologie et échelle : ouvert.
- SPECINV-06 — Rig dédié si incompatible : ouvert.
- SPECINV-07 — Locomotion et contacts : ouvert.
- SPECINV-08 — Cycle biologique sans duplication : ouvert.
- SPECINV-09 — Habitat cohérent : ouvert.
- SPECINV-10 — Comportement et honneur natifs : ouvert.
- SPECINV-11 — Compatibilité compagnons : ouvert.
- SPECINV-12 — LOD sans perte logique : ouvert.
- SPECINV-13 — Sauvegarde et migration : ouvert.
- SPECINV-14 — Droits et provenance : ouvert.
- SPECINV-15 — Captures runtime et revue humaine : ouvert.

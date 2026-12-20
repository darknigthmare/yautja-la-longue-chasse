# SPEE V6.5 — Inventaire faune et flore

18 décembre 2026. Conception, pas implémentation. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Source native relue : app/game/data/islesLivingWorldV1.json. Excel non inspecté.

## Substitutions natives à résoudre
Les associations ci-dessous sont celles du registre, pas une preuve d’absence de fichiers ailleurs. Conserver les IDs et les statistiques ; rechercher les modèles existants avant production. Les teintes seules ne corrigent pas une anatomie incompatible.

| Modèle référencé | Espèces associées à contrôler |
|---|---|
| ours-brun | ours-polaire, mutant |
| loup | loup-arctique, coyote, hyene |
| chien | chien-errant, chien-de-garde |
| cerf | cerf-des-landes, antilope, mouflon, chevre, chevre-sauvage, elan, renne, poney-des-landes, zebre, cheval-sauvage |
| sanglier | mouton, phacochere, tapir |
| jaguar | puma, guepard, panthere, lynx |
| lion | fauve-du-zoo (identité à déterminer) |
| buffle | rhinoceros, morse, vache, gnou |
| crocodile | alligator, anaconda, python, crocodile-marin |
| requin | barracuda, dauphin |

Le registre précise que les autres espèces restent des volumes simples. Contrôler le runtime et les fichiers avant de qualifier un manque. P0 : morphologies radicalement incompatibles (morse, dauphin, serpents, rhinocéros, zèbre, chevaux). P1 : autres substitutions et espèces du prototype Verdant. P2 : reste des biomes et extensions extraterrestres.

## Flore native
| ID | Hauteur déclarée (m) | Couverture |
|---|---|---|
| pine | 9–24 | tronc |
| tree | 7–18 | tronc et canopée |
| palm | 6–14 | tronc |
| jungle-giant | 28–45 | canopée praticable |
| mangrove | 4–8 | racines dans l’eau |
| cypress | 10–22 | tronc dans l’eau |
| olive | 4–12 | tronc |
| acacia | 6–16 | ombre large |
| dead-tree | 5–14 | tronc nu |
| cactus | 2–7 | faible, contact blessant |
| bush | 1–1,6 | accroupi |
| tall-grass | 1,2–1,8 | debout immobile |
| reed | 1,5–2,5 | dans l’eau |
| crop | 1–2,4 | debout, rangs |
| lichen | 0–0 | aucune |
| kelp | 0–0 | aucune |

Les deux dernières hauteurs sont des valeurs natives, pas des dimensions biologiques. Corail = animal, herbier = végétal ; chauve-souris = mammifère malgré classe gameplay oiseau. Séparer taxonomie biologique et classes gameplay. Les regroupements pine/tree/acacia etc ne sont pas des espèces uniques. Prévoir sous-variantes par climat, âge, saison, état, sans changer les IDs parents.

## Écologie native
Prédation : rayon 60 m, intervalle moyen 20 s, fuite 30 m, abandon 12 s, alimentation 40 s. Exemples lion → antilope/buffle/zèbre/gnou ; lynx → lapin/écureuil ; jaguar → singe/sanglier ; requin → raie/tortue. Migration : 48 h de jeu, rayon 300–900 m selon espèce. Conserver la logique native en compatibilité ; extension SPEE via cohortes et événements déterministes. Pas de progression hors ligne par défaut. Ne pas assimiler valeurs gameplay à des mesures zoologiques.

## Extraterrestres et compagnons
Reprendre V36 et V64 : Kalisk, Rhynth, Vy’drach, chiens 2010 et 2018 distincts, plante LV-363, hybrides Rift War, huit originaux Hive Ascension et onze entrées compagnon V56. Références primaires et droits à confirmer. Les plantes de Genna et les organismes bioluminescents sont des candidats de relevé filmique ; ne pas inventer de taxonomie canonique. Pour les originaux : profil habitat, alimentation, reproduction, activité, locomotion, interactions, statut de protection, variation et migration. Compagnons/montures : même identité, rig dédié, points de selle, soins, loyauté, transport, sauvegarde ; pas de duplication sauvage/domestique.

## Contrat candidat
SpeciesVisualLink : speciesId, continuityId, modelId, rigId, provenance, assetHash, dimensionsMeters, locomotion, compatibility, validationStatus. FloraVariant : parentId, variantId, biome, heightRange, collisionProfile, climbSockets, coverProfile, seasonalMaterial, seed. PopulationCohort : worldKey, speciesId, count, habitatCell, nextEventTick, seed, materializedIds. Les IDs individuels restent stables lors du passage simulation agrégée/rendu.

## Critères ouverts
| ID | Acceptation |
|---|---|
| ECOINV-01 | Inventaire des fichiers et hash |
| ECOINV-02 | Correspondance ID native |
| ECOINV-03 | Substitutions incompatibles résolues |
| ECOINV-04 | Dimensions et silhouettes multivues |
| ECOINV-05 | Rig serpentin dédié |
| ECOINV-06 | Locomotion aquatique et terrestre |
| ECOINV-07 | Vol et perchoirs |
| ECOINV-08 | 16 profils flore conservés |
| ECOINV-09 | Couverture et escalade cohérentes |
| ECOINV-10 | Prédation native sans régression |
| ECOINV-11 | Migration et sauvegarde |
| ECOINV-12 | Compagnons sans duplication |
| ECOINV-13 | Continuités et provenance |
| ECOINV-14 | Droits et références primaires |
| ECOINV-15 | Captures ingame et budgets mesurés |

Tous ouverts. Prototype Verdant : jaguar, tapir, singe, canopée ; puis Shallows : dauphin, requin, raie, corail. Aucun asset généré, aucun test exécuté, aucun changement GitHub.

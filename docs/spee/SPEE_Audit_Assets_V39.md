# SPEE V3.9 — Audit et admission des assets
17 décembre 2026 — spécification, pas un inventaire exhaustif exécuté.

## Sources épinglées
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- package.json consulté : scripts sprites:qa, sprites:preview, ships:audit, hunter-kit:audit, trophies:audit, franchise-trophies:audit, enemy-trophies:audit, enemy-trophies:gameplay-audit, biome-decor:v19:audit, biome-decor:v19:audit-batch, biome-decor:v19:audit-available, ship-interior:audit, ship-interior:v22:audit, film-plates:audit, audio:manifest, dlc:build-manifest. Non exécutés ici.
- Bilan PR350 : 9265 entrées contrôlées selon la PR, pas 9265 modèles 3D ni un comptage des fichiers uniques. Classeur production/progression-20261214/PROGRESSION.xlsx (47 feuilles) à inspecter directement.

## Registre d'admission
Une ligne par identité + continuité + représentation + morphologie + variante fonctionnelle. Une couleur ne crée pas une nouvelle espèce ou arme. Conserver les ID natifs et les alias. Champs : baseId, localId, continuity, representation, morphology, variant, path, sourceCommit, sha256, license, referenceIds, dimensions, pivot, rig, clips, runtimeBinding, evidence, status, nextAction, priority. Les champs inconnus restent null. Ne jamais confondre présence documentaire et disponibilité du fichier.

Statuts indépendants : documenté, fichier vérifié, raccordé, testé, fidélité validée, droits validés. Décision : réutiliser / adapter / compléter / créer / bloquer / à vérifier. Un hash identique autorise la déduplication des octets mais pas la fusion automatique des identités. Un hash différent ne prouve pas une variante fonctionnelle. Ne supprimer aucun original sans analyse des références et autorisation.

## Matrice initiale
| Famille | Preuve actuelle | Travail proposé |
|---|---|---|
| Jungle Hunter et autres Yautja | scripts de roster et atlas | vérifier les sprites, produire rig 3D et vues manquantes |
| Compagnons V56 | 11 entrées, une pose chacune, zéro clip déclaré dans ce registre | inspecter autres clips, rig quadrupède et animations dédiées |
| Armes | 162 fiches Base V3.7 | lier chaque fiche aux pièces, sockets, animations et effets |
| Biomasks | chantier modulaire antérieur | vérifier compatibilité par tête, dommages, vision, retrait |
| Espèces | 56 fiches Base V3.5 | distinguer taxons, castes, individus, continuités; River Ghost, Arcturiens, Amengi et autres espèces à vérifier individuellement |
| The Isles | 102 zones, 33 lignes | conserver tracés, générer relief, bâtiments et props 3D après audit |
| Monde natal | 10 régions, 200 quêtes documentées | conserver identités, adapter géométrie |
| Réserves | 8 associations mission, 40 profils de reconnaissance | terrain, faune, indices et accès |
| Vaisseaux | audits natifs V21/V22 | vérifier pièces et dimensions, adapter intérieurs et collisions |
| Audio | PR350 : 67/81 emplacements alimentés dans bilan | vérifier fichiers, spatialisation, provenance et écoute |
| DLC | scripts film-plates et manifeste | relier plans sources, droits et décors |
| HUD/VFX | non audités exhaustivement | inventorier par événement, caméra et accessibilité |

## Pipeline
1. Épingler les deux dépôts, lire Bible et Excel réels, exporter snapshot Base. 2. Exécuter audits natifs en environnement isolé et conserver sorties, codes retour et versions. 3. Énumérer fichiers Git et LFS, résoudre pointeurs, mesurer dimensions et hash sans modifier les sources. 4. Croiser manifestes, imports runtime et références documentaires. 5. Générer rapport de couverture par représentation; les dénominateurs sont les besoins explicites, pas le nombre de fiches. 6. Revue visuelle multi-angle sur captures sources; distinguer référence officielle et interprétation. 7. Produire uniquement les lacunes confirmées, enregistrer provenance et licence. 8. Tester en scène et vérifier absence de régression.

## Critères AST-01 à AST-14
- AST-01 snapshot et commit reproductibles; AST-02 identité unique et alias; AST-03 existence et décodage; AST-04 hash et provenance; AST-05 licence; AST-06 dimensions et unités; AST-07 pivot et sockets; AST-08 rig et morphologie; AST-09 clips et événements; AST-10 LOD et budgets; AST-11 raccord runtime; AST-12 comparaison multi-angle; AST-13 non-régression; AST-14 export rapport et liste des lacunes. Aucun critère n'est déclaré passé pour SPEE.

## Priorités
P0 : Jungle Hunter, biomask, vaisseau et intérieur minimal, terrain The Isles, une proie, HUD et audio de transition. P1 : Super Predator, compagnon V56, transport, une ville et un souterrain. P2 : huit réserves, DLC et civilisations, bestiaire élargi. Les priorités ne suppriment aucun contenu existant.

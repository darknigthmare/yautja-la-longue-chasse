# SPEE V5.9 — Validation automatisée et fidélité 1:1
18 décembre 2026 — spécification, non implémentée. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189.

## Sources natives et non-régression
[package.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/package.json) relu : qa enchaîne lint, typecheck, génération de manifestes, build, audits et tests *.test.mjs/ts. qa:release, qa:desktop, qa:desktop:package, qa:production, sprites:qa, audio:qa, hunter-kit:audit, ships:audit, ship-interior:v22:audit, film-plates:audit, trophies:audit, biome-decor:v19:audit existent. Aucun exécuté. Exécuter sur branche isolée avec lockfile et Node déclarés, consigner les fichiers générés et ne pas écraser les assets. Comparer baseline avant/après. Excel natif non lu.

## Contrat de preuve
Chaque AssetEvidence contient entityId, continuityId, representationId, morphologyId, variantId, sourceRevision, sourceURLs, sourceRights, knownDimensions, unknownDimensions, assetHash, rigHash, cameraPreset, lightingPreset, gameCommit, capturePaths, testResults, reviewer, verdict. Une preuve par variante réellement distincte ; une recoloration ne crée pas une nouvelle identité. Ne jamais certifier 1:1 une face cachée extrapolée. Distinguer identité, fidélité, droits, présence, raccordement, tests et performance. Statuts : à documenter, référence partielle, reconstruction, prêt à contrôler, validé sur périmètre, rejeté. Une source contradictoire exige arbitrage de continuité, pas moyenne arbitraire.

## Protocole visuel
Captures orthographiques face/profil/dos/3-4, dessus si pertinent, plus FPS/TPS en jeu. Fixer résolution, FOV, focale, pose, éclairage, distance, échelle et seed. Comparer silhouettes segmentées, repères anatomiques, proportions, pivots, couleurs sous éclairage comparable, matériaux et détails. IoU silhouette et erreur normalisée des repères sont indicateurs, pas preuve suffisante. Cibles initiales sur références calibrées : IoU >= 0,95 et erreur moyenne <= 2% de la hauteur ; à calibrer, jamais appliquer à des perspectives non comparables. Diff pixel pour régression du même rendu, tolérance selon GPU, masquer seulement zones explicitement variables. Validation humaine obligatoire des écarts. Conserver références multiples et droits ; ne pas redistribuer de captures sans autorisation.

## Cas par famille
- Jungle Hunter : crâne, mandibules, dreads, filet, armure, biomask, canon, proportions, vues dédiées. Super Predator : adaptation spécifique du masque et collisions, sans simple étirement. Feral, Alpha, Upgraded, tétrabrachiaux : rig distinct si nécessaire.
- Armes : dimensions attestées, pivots, prise, articulation, skin, trajectoire VFX et SFX synchronisés ; test équipement gauche/droite et changement de vue.
- Animations : contacts pieds/mains, glissement, pénétration, phases et événements ; préserver 5/3/10 ticks PIT natifs, ne pas appliquer à la 3D sans décision gameplay.
- Vaisseaux : silhouette, échelle, enveloppe/intérieur, sas, rampes, pression, continuité de l'instance et de l'inventaire.
- Cartes : contours, coordonnées, relief, routes, accès, collisions, volumes, navigation, absence de trous de tuiles. Préserver IDs et plans The Isles. Tester transitions orbitales et rechargements.
- Audio : événements, spatialisation, cycle du biomask, sons attestés vs originaux ; absence de duplication après reload.

## Automatisation proposée
Unitaires (schémas, IDs, coordonnées, transactions), intégration (adaptateurs, équipement, missions), E2E (parcours complet), visuel (captures fixes), performance (p50/p95/p99, mémoire, streaming), revue lore et droits. Artefacts CI : manifest.json, résultats JUnit/JSON, captures avant/après/diff, trace de performance, journal de migration, version du navigateur/GPU. Pas de mise à jour automatique des images de référence pour faire passer un test. Tests de panne réseau, perte contexte GPU, stockage plein, reload en transition, rollback. Les tests de fidélité ne remplacent pas la revue humaine.

## Critères ouverts
- QA3D-01 — IDs et continuités sans doublon : ouvert.
- QA3D-02 — Provenance et droits documentés : ouvert.
- QA3D-03 — Dimensions attestées séparées des estimations : ouvert.
- QA3D-04 — Captures multivues calibrées : ouvert.
- QA3D-05 — Silhouette et repères comparés : ouvert.
- QA3D-06 — Matériaux et pigments vérifiés : ouvert.
- QA3D-07 — Biomasks adaptés aux morphologies : ouvert.
- QA3D-08 — Animations et contacts validés : ouvert.
- QA3D-09 — Équipements synchronisés multivue : ouvert.
- QA3D-10 — Vaisseaux et intérieurs cohérents : ouvert.
- QA3D-11 — Géographie et collisions préservées : ouvert.
- QA3D-12 — Sauvegarde et transitions idempotentes : ouvert.
- QA3D-13 — Non-régression native web et desktop : ouvert.
- QA3D-14 — Performance mesurée par profil : ouvert.
- QA3D-15 — Revue humaine et preuve archivée avant certification : ouvert.

## Ordre de validation
P0 : baseline native, Jungle Hunter, biomask, plasmacaster, vaisseau minimal, Verdant et aller-retour orbite. P1 : Super Predator, Calder, Shallows, compagnon. P2 : Yautja Prime, réserves et DLC. P3 : univers procédural. Aucun test runtime ni capture SPEE produit. Prochaine V6.0 : consolidation de préproduction.

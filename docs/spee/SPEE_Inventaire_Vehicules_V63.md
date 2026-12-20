# SPEE V6.3 — Inventaire véhicules

Source : https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/vehicle.md

Jeu : d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté.

## Registre intégral des 34 fiches

| ID Base | Statut documentaire | Asset 3D |
|---|---|---|
| yautja-film-drop-pod-1987 | partial | Non contrôlé |
| yautja-film-mothership-1987 | partial | Non contrôlé |
| yautja-film-ship-p2 | partial | Non contrôlé |
| yautja-game-capcom-power-loader | partial | Non contrôlé |
| yautja-print-helios | partial | Non contrôlé |
| yautja-print-liberte | partial | Non contrôlé |
| yautja-print-perses | partial | Non contrôlé |
| yautja-print-zeere-za | partial | Non contrôlé |
| yautja-print-blade-fighter | verified | Non contrôlé |
| yautja-print-sandpiper | verified | Non contrôlé |
| yautja-project-apex-vehicle-apex-trophy-barge | verified | Non contrôlé |
| yautja-project-apex-vehicle-apex-scout-shuttle | verified | Non contrôlé |
| yautja-project-apex-vehicle-apex-clan-interceptor | verified | Non contrôlé |
| yautja-project-apex-vehicle-apex-cleaner-shuttle | verified | Non contrôlé |
| yautja-film-reference-vehicle-game-preserve-ship | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-feral-scout | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-avp-clan-ship | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-wolf-cleaner-ship | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-badlands-clan-craft | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-fugitive-escape-craft | to_verify | Non contrôlé |
| yautja-film-reference-vehicle-avpr-scout-wreck | to_verify | Non contrôlé |
| yautja-game-vehicle-avp2-primal-hunt-uss-verloc | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-evolution-predator-ship | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-evolution-power-loader | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-evolution-dropship | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-evolution-apc | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-jaguar-predator-ship | to_verify | Non contrôlé |
| yautja-game-vehicle-avp-jaguar-alien-ship | to_verify | Non contrôlé |
| yautja-film-p87-helicopter | to_verify | Non contrôlé |
| yautja-film-p87-detail-guerrilla-truck | to_verify | Non contrôlé |
| yautja-film-p2018-upgrade-predator-ship | to_verify | Non contrôlé |
| yautja-film-kok25-aerial-hunter-spacecraft | to_verify | Non contrôlé |
| yautja-film-kok25-human-fighter-aircraft | to_verify | Non contrôlé |
| yautja-film-badlands25-skiff | to_verify | Non contrôlé |

## Raccordement
Les quatre appareils Apex sont des originaux distincts. Les associations Apex de la capsule 1987 et du vaisseau P2 sont candidates, pas des équivalences géométriques. Le Blade Fighter possède un cockpit ouvrant et des composants mobiles attestés pour le jouet uniquement. Ne pas convertir ses dimensions en dimensions diégétiques sans preuve. Sandpiper est documenté par Marvel. Les épaves sont des états candidats, non des classes nouvelles par défaut. Les variantes Evolution et Jaguar restent distinctes jusqu’à comparaison.

## Production
P0 : auditer un appareil natif pilotable, coque et intérieur, réutiliser les exports V21/V22 et conserver les identifiants. P1 : capsule, vaisseau de clan, véhicules terrestres et skiff après vérification. P2 : USCM (Sulaco, APC, dropship), Ingénieurs, Weyland-Yutani, véhicules aquatiques et stations : candidats complémentaires, non déclarés absents. P3 : originaux interprojets après validation des droits et compatibilité.

Contrat proposé : VehicleAsset { baseId, localId, continuity, representation, sourceRevision, dimensionsMeters?, dimensionEvidence?, hull, interior?, sockets, rig, clips, collision, lods, licenseStatus, evidenceStatus }. Séparer définition, variante et instance persistante. Préserver les données de campagne et les archives RTS indépendantes. Les dimensions inconnues restent nulles; les dimensions de gameplay proposées sont étiquetées. Tester les exports natifs ships:audit, ship-interior:v22:audit, test:space:v14 et test:space-map:v14 avant extension.

## Critères ouverts
- VEHINV-01 — 34 IDs uniques : ouvert.
- VEHINV-02 — provenance et continuité : ouvert.
- VEHINV-03 — association Apex non forcée : ouvert.
- VEHINV-04 — dimensions sourcées : ouvert.
- VEHINV-05 — coque multivue : ouvert.
- VEHINV-06 — intérieur contenu dans coque : ouvert.
- VEHINV-07 — pivots et articulations : ouvert.
- VEHINV-08 — collisions et accès : ouvert.
- VEHINV-09 — pilotage et débarquement : ouvert.
- VEHINV-10 — états épave distincts : ouvert.
- VEHINV-11 — LOD et matériaux : ouvert.
- VEHINV-12 — persistance sans duplication : ouvert.
- VEHINV-13 — tests natifs sans régression : ouvert.
- VEHINV-14 — droits de redistribution : ouvert.
- VEHINV-15 — captures ingame et validation humaine : ouvert.

Blocages : Excel non inspecté, fichiers 3D non inventoriés, tests non exécutés. Aucun changement GitHub.

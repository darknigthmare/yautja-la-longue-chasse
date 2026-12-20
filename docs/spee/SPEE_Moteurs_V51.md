# SPEE V5.1 — Architecture graphique et choix du moteur
Statut : décision candidate, aucun benchmark exécuté. 18 décembre 2026.

## Sources natives
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. package.json : three 0.186.1, next 16.3.5, react/react-dom 19.2.8, drizzle-orm 0.45.2, Node 24.x. Dépendances déclarées, installation non vérifiée. Inspecter les usages réels de Three avant toute modification.

## Décision candidate ADR-051
Conserver Next/React pour menus et HUD, Three pour le rendu, logique TypeScript indépendante du renderer. WebGL2 comme référence de compatibilité à tester ; WebGPU optionnel après détection et tests. Ne pas imposer deux moteurs graphiques simultanés. CesiumJS candidat pour ingestion/visualisation géographique, pas autorité de sauvegarde. Babylon alternative si les mesures démontrent un avantage net. Godot, Unity et Unreal impliquent un portage distinct ; ne pas migrer sans décision explicite. Rapier WASM candidat physique, à évaluer face aux collisions natives. Aucun ajout de dépendance sans audit de licence, taille, maintenance et compatibilité.

## Contrats proposés
- RenderBridge : init(surface, capabilities), publish(snapshot), resize, dispose, diagnostics ; aucune mutation de campagne depuis le renderer.
- GeoProvider : queryTile(bodyId, tileKey, lod, abortSignal), metadata, provenance ; données en mètres et référentiel explicite.
- PhysicsBridge : step(fixedDt), contacts, raycast, rebase ; simulation autoritaire indépendante de la caméra.
- AssetProvider : resolve(assetId, morphologyId, representation), release ; glTF/GLB candidat, textures compressées KTX2 après vérification support ; conserver sprites natifs.
- WorldSnapshot : tick, worldKey, originECEF, localPoses, visibleCells, revision ; immutable et transférable.
- Worker jobs : génération terrain, décodage, navigation ; files bornées, annulation et rejet des résultats obsolètes par révision.

## Rendu et précision
ECEF double précision côté simulation, ENU local pour rendu et collisions. Recentrage atomique de caméra, objets, particules, audio et physique ; pas de saut apparent. Cube-sphere et quadtree, erreur écran pour LOD, coutures et colliders cohérents. Séparer échelle carte et physique. Rendu orbital et surface par passes coordonnées ; profondeur adaptée à chaque plage, transitions sans téléportation logique. Atmosphère LUT candidate, océan par niveaux de détail, ombres locales. Instancing pour végétation, culling, pooling, textures mipmap. Ne pas déclarer la fidélité 1:1 à partir d'un placeholder.

## Spike comparatif
A : Three existant + terrain synthétique ; B : Three + fournisseur géographique ; C : Babylon uniquement si A échoue sur un critère bloquant. Même géométrie, résolution, caméra, matériel, scénario et durée. Mesurer p50/p95/p99 frame time, mémoire CPU/GPU lorsque disponible, temps de première image, débit de tuiles, pauses de compilation, taille transférée, pertes de contexte. 3 répétitions à froid et à chaud, 120 s par scénario ; conserver traces et captures. PC de référence à définir, mobile réel et navigateur sans WebGPU. Objectifs candidats 60 FPS PC (16,7 ms), 30 FPS mobile (33,3 ms), p95 dans budget ; pas de promesse avant mesure. Scénarios : orbite, descente, Verdant, Calder, retour orbital. Test de charge 28 000 km/h et prévision 15 s = 116,7 km théoriques, budget borné et réduction de vitesse si terrain critique absent.

## Intégration
Feature flag SPEE désactivé par défaut ; branche dédiée. Adaptateurs de campagne en lecture puis transactions natives pour changements autorisés. Aucune fusion des archives RTS/PIT. Préserver identifiants Yautja Base et morphologies. Baseline typecheck/lint/build/tests natifs avant spike, comparaison après. Pas de nouveau modèle avant inventaire des assets et références. Déploiement preview seulement après autorisation appropriée.

## Critères ENG (ouverts)
| ID | Validation |
|---|---|
| ENG-01 | Versions et usages réels inventoriés |
| ENG-02 | Baseline native reproductible |
| ENG-03 | Feature flag et retour mode natif |
| ENG-04 | Renderer sans mutation de sauvegarde |
| ENG-05 | WebGL2 testé sur appareils cibles |
| ENG-06 | WebGPU facultatif avec repli |
| ENG-07 | Recentrage sans discontinuité de pose |
| ENG-08 | Coutures terrain et collisions vérifiées |
| ENG-09 | Jobs annulables et mémoire bornée |
| ENG-10 | Perte de contexte et restauration |
| ENG-11 | Comparatif mesuré avec traces |
| ENG-12 | Licences et taille des dépendances |
| ENG-13 | Identité modulaire conservée |
| ENG-14 | Sauvegarde/rechargement sans duplication |
| ENG-15 | Décision ADR validée et documentée |

## Suite
V5.2 : données géographiques, licences, tuiles, datums et intégration de The Isles. Excel natif et inventaire 3D toujours ouverts. Aucun code ni capture ingame produit.

# SPEE V5.4 — Pipeline personnages et équipements modulaires

Statut : spécification, non implémentée. Sources vérifiées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189, package.json. Scripts hunter-kit:audit, sprites:qa, sprites:preview V26–28 ; tests hunterSpriteAtlas, hunterSpriteMotion, known-hunter-preview-v28. Non exécutés. Excel à inspecter.

## Identité et contrat
Un ID d'objet logique stable référence des représentations indépendantes par perspective et morphologie. Ne pas confondre ID d'instance (inventaire) et ID de définition (catalogue). L'adaptateur conserve les IDs natifs et les statistiques de campagne. Les couleurs sont des paramètres de matériaux par canal, pas des nouveaux objets. Les pièces incompatibles exigent une variante dédiée, jamais un étirement arbitraire.

```ts
interface Representation { assetId:string; view:'side'|'top'|'back'|'fps'|'tps'; morphologyId:string; revision:string; sockets:string[]; sourceRefs:string[]; fidelity:'unverified'|'reviewed'|'approved'; }
interface EquipmentInstance { instanceId:string; definitionId:string; palette:Record<string,string>; condition:number; }
interface AvatarAppearance { morphologyId:string; skinId:string; equipment:Record<string,EquipmentInstance>; dreadStyleId:string; }
```
Contrats candidats, à adapter aux types réels. Résolution exacte par définition/vue/morphologie ; fallback explicitement provisoire ou refus si incompatible. Aucun fallback présenté comme 1:1. L'état de santé, blessures, masque et inventaire appartient à la campagne, pas au renderer.

## Production
1. Jungle Hunter : références film face/profil/dos, détails armure, masque, mains et pieds ; PHG et figurines séparés par continuité. Mesures relatives et échelle documentées ; inconnues marquées.
2. Corps nu, tête, mandibules articulées, yeux, dreadlocks et parures, filet, armures, ceinture, brassards, biomask, backpack, plasmacaster, trophées et armes séparés. UV, matériaux PBR, rig, skinning, morph targets, sockets. Pas de fusion irréversible.
3. Export GLB en mètres, axes et origine testés ; textures KTX2 candidates, LODs, bounds, collisions simplifiées. Sprite indépendant par vue et animation, pas de simple rotation d'une image latérale. Générer les sprites depuis un modèle uniquement après comparaison au matériel source.
4. Gabarits Super, Feral, Upgraded, Spiked, Horned, tétrabrachial, prothèses : vérifier la nomenclature native avant création ; chaque gabarit possède ses limites de mouvement, sockets et volumes. Retarget seulement si compatible. Les quatre bras exigent des animations et contrôles spécifiques.
5. Biomask : pose, retrait, fuite d'air, transition de vision, dommage, chute et récupération transactionnelle ; collision et adaptation des mandibules. Dreads : chaînes de simulation avec collisions tête/épaules, LOD simplifié. Plasmacaster : pivot épaule, articulation, canon interchangeable, visée, recul, VFX et SFX liés aux événements, éviter intersections. Prothèses : état du membre, pose au service dédié, équipement compatible et locomotion.
6. Humains, compagnons et autres espèces : rigs dédiés selon anatomie, pas de squelette Yautja imposé. Préserver les IDs des compagnons V56 et les variantes originales.

## Matrice de validation
Tester Jungle Hunter avec/sans masque, armure complète/nue, palettes, arme rangée/déployée, vision FPS/TPS, dos/top-down/latéral, changement de morphologie, sauvegarde et retour. Captures face/profil/dos/3-4 avec focale et éclairage fixes. Comparer silhouette, proportions, motifs, couleur, pivots, profondeur et animations. Références externes ne prouvent pas les droits de redistribution. Mesures de performance sur PC et mobile, pas de budget définitif avant benchmark.

## Critères ouverts
- MOD-01 : IDs natifs conservés.
- MOD-02 : instance unique dans inventaire.
- MOD-03 : palette synchronisée toutes vues.
- MOD-04 : sprites indépendants.
- MOD-05 : morphologies incompatibles refusées ou adaptées.
- MOD-06 : pivots et échelle vérifiés.
- MOD-07 : masque sans intersection.
- MOD-08 : cycle masque persistant.
- MOD-09 : mandibules articulées.
- MOD-10 : dreads et collisions.
- MOD-11 : plasmacaster articulé.
- MOD-12 : prothèses cohérentes.
- MOD-13 : LOD sans perte d'identité.
- MOD-14 : captures comparatives et provenance.
- MOD-15 : tests natifs et régression sauvegarde.

P0 Jungle Hunter, P1 Super/Feral et équipements, P2 autres morphologies et espèces. Prochaine passe V5.5 bâtiments et intérieurs. Aucun modèle créé ni code modifié.

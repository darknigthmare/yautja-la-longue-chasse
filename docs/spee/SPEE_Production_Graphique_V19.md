# SPEE V1.9 — Pipeline graphique détaillé
17 décembre 2026. Spécification candidate, aucun asset produit.

## 1. Autorité et provenance
Rechercher d'abord dans les deux dépôts, la bible et le classeur. Base 32018b8d, jeu d9d23e0e : derniers commits retournés inchangés. Épingler les révisions effectivement lues lors de la production. Conserver les IDs locaux, liens documentaires et continuités séparés. Références de films, PHG, AVP, figurines : plusieurs angles et poses neutres, dimensions attestées ou estimation signalée. Ne pas redistribuer de fichiers extraits sans droits. Une image générée n'est pas une preuve canonique.

## 2. Chaîne de production
Inventaire → fiche de référence → blocage des volumes → master haute résolution → retopologie → UV → bake → matériaux → rig → animations → collisions → LOD → export → intégration → captures comparatives → approbation. Chaque étape a un responsable, un statut et une preuve. Les échecs retournent à l'étape concernée, sans écraser les versions validées. Séparer sources éditables, exports runtime et miniatures. Hash SHA256 des exports ; détecter les doublons exacts et examiner les ressemblances avant fusion.

## 3. Standards candidats
- Master Blender ou format éditable équivalent ; runtime glTF 2.0/GLB, mètres, repère Y haut à l'export, conversion explicite du repère source. Vérifier orientation avant et unités avec mannequin étalon.
- PBR metallic-roughness : base color sRGB, normal et ORM linéaires ; alpha selon matériau ; KTX2/Basis si compatible. Dreads, filets et accessoires : tester transparence et surcoût GPU.
- Rig par famille morphologique, mapping sémantique des os, sockets nommés (mask, wrist_l/r, shoulder_caster, backpack, trophy, seat). Bind pose, amplitudes, IK pieds/mains, root motion explicitement choisi par clip. Pas de retarget automatique accepté sans contrôle des intersections.
- Matériaux paramétriques pour pigmentation, décalcomanies, usure et skins. Géométrie dédiée si masque ou armure incompatible. Collision simplifiée distincte du rendu ; pas de réduction du personnage pour passer une porte.
- Vaisseaux : repère local, points d'amarrage, sièges, portes, hangars, compartiments et enveloppe extérieure cohérents. Terrain : tuiles, coutures, matériaux régionaux, végétation instanciée.

## 4. Budgets initiaux à mesurer (non exigences certifiées)
| Famille | LOD0 triangles | LOD1 | LOD2 | Texture maximale initiale |
|---|---:|---:|---:|---|
| Héros complet équipé | 80000 | 40000 | 15000 | 2K–4K |
| PNJ standard | 25000 | 12000 | 4000 | 1K–2K |
| Arme | 12000 | 6000 | 2000 | 1K–2K |
| Petit véhicule | 60000 | 30000 | 10000 | 2K |
| Arbre | 12000 | 5000 | 1000 | 1K–2K atlas |
| Bâtiment modulaire | 20000 | 8000 | 2000 | 1K–2K partagé |
Budgets par asset visibles, non par scène. Les grands vaisseaux sont découpés par compartiment. LOD3 impostor si pertinent. Seuils par erreur écran avec hystérésis, préserver silhouettes et sockets. Mesurer mémoire GPU, draw calls, overdraw, temps CPU/GPU et streaming ; ne pas promettre 60 FPS sans profil matériel. Cible initiale desktop 60 FPS (16,7 ms), profil réduit 30 FPS (33,3 ms), mobile à qualifier.

## 5. Animation et effets
Bibliothèque locomotion, bonds, Predkour, nage, poses cockpit, embarquement, biomask, medicomp, équipements et compagnons. Événements synchronisés avec gameplay, audio et VFX. Transitions interruptibles avec états de récupération. Camouflage : matériau de distorsion avec fallback, ne pas modifier la collision. Visions : passes séparées, catégories thermiques fictives, tests de lisibilité et accessibilité. SFX : sources autorisées, boucles sans clic, spatialisation, niveaux cohérents ; pas de fichiers audio extraits sans droits.

## 6. Registre candidat
```ts
interface ArtRepresentation {
 entityId: string; localId: string; representationId: string;
 morphologyId: string; perspective: '2d'|'fps'|'tps'|'topdown'|'cinematic';
 lod: number; sourceCommit: string; sourceWorkIds: string[];
 referenceUrls: string[]; licenseStatus: 'unknown'|'cleared'|'restricted';
 uri: string; sha256: string; triangles?: number; boundsMeters?: [number,number,number];
 rigId?: string; sockets: string[]; materialSlots: string[];
 status: 'candidate'|'master'|'optimized'|'integrated'|'tested'|'approved';
 qaEvidence: string[];
}
```
Validation runtime : IDs uniques, références résolues, licence autorisée, checksum, géométrie finie, dimensions positives, textures disponibles, sockets compatibles. Fallback explicite si représentation manquante ; jamais annoncer une fidélité 1:1 sans preuve.

## 7. Lots et critères de réception
| ID | Livrable | Critère |
|---|---|---|
| PIPE-01 | Inventaire | IDs, hashes et doublons documentés |
| PIPE-02 | Références | angles multiples, provenance, échelle |
| PIPE-03 | Jungle Hunter étalon | silhouette, proportions, sockets contrôlés |
| PIPE-04 | Super Predator | incompatibilités et géométrie dédiée testées |
| PIPE-05 | Matériaux | pigmentation synchronisée 2D/3D |
| PIPE-06 | Rig | clips sans déformation critique |
| PIPE-07 | Vaisseau/pod | intérieur et extérieur raccordés |
| PIPE-08 | Kit urbain | modules, collisions, façades et toits |
| PIPE-09 | Biomes | végétation, faune, transitions |
| PIPE-10 | VFX/SFX | synchronisation et fallback |
| PIPE-11 | Export | glTF validé, textures et licences |
| PIPE-12 | Optimisation | profilage scène réelle et LOD |
| PIPE-13 | QA visuelle | captures comparatives multi-vues |
| PIPE-14 | Livraison | manifestes versionnés, rollback possible |

## 8. Premier lot vertical
Jungle Hunter + masque + armure + plasmacaster + pod + cockpit + terrain côtier fictif + bâtiment visitable. Tester vue FPS/TPS, équipement, entrée/sortie, sauvegarde, LOD et retour orbital. Ajouter ensuite Super Predator, variante de pigmentation et masque adapté. Capturer les mêmes angles, éclairage et poses ; consigner écarts de silhouette, profondeur, attaches et animation. Aucun asset n'est déclaré terminé avant intégration et preuve ingame.

## 9. Blocages
Excel, inventaire réel des assets, droits, mesures de référence, matériel cible et moteur de rendu restent à confirmer. Aucun test ni modification GitHub. Les budgets et formats sont des décisions candidates. Prochaine passe V2.0 : consolidation des contrats, dépendances, critères et prompt de reprise.

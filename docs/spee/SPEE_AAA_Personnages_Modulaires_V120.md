# SPEE V12 — Personnages modulaires AAA

Norme obligatoire SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #458, #478–483, les gabarits historiques et Yautja_Base/Alien_Base avec SHA et IDs avant production. Les références ci-dessous sont des pistes à vérifier, pas un inventaire canon certifié ni des absences confirmées. Préserver 2D/3D et PIT.

## Morphologie

### CHAR12-1-01 — Gabarits indépendants
**Action :** Auditer les six gabarits historiques et créer un rig dédié si anatomie incompatible.

**Acceptation :** Comparaison silhouette face/profil/dos et poses. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-1-02 — Skeletal mesh modulaire
**Action :** Partager squelette uniquement entre morphologies compatibles; sockets versionnés.

**Acceptation :** Assemblage sans interpenetration majeure. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-1-03 — Morph targets
**Action :** Limiter aux variations anatomiques attestées ou originales identifiées.

**Acceptation :** Visage et proportions stables en animation. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-1-04 — Mandibules
**Action :** Rig articulé par variante, expressions et ouverture.

**Acceptation :** Comparaison séquences sourcées. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-1-05 — Retargeting
**Action :** Cartographie os, IK et corrections spécifiques.

**Acceptation :** Marche, combat et interactions sans déformation. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

## Matériaux

### CHAR12-2-01 — Layered materials
**Action :** Peau, pigments, motifs, cicatrices et salissures en couches.

**Acceptation :** Combinaisons préservent identité officielle. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-2-02 — Subsurface scattering
**Action :** Approximation peau adaptée au renderer.

**Acceptation :** Comparaison éclairage neutre et jeu. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-2-03 — Microdetails
**Action :** Normal maps, pores et écailles high-poly bake.

**Acceptation :** Détails proches sans coût excessif. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-2-04 — Decals
**Action :** Tatouages, marques tribales et dégâts par provenance.

**Acceptation :** Placement stable et variantes distinctes. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-2-05 — Hair cards et strands
**Action :** Dreads selon profil matériel et référence.

**Acceptation :** Silhouette et mouvement cohérents. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

## Équipement

### CHAR12-3-01 — Sockets
**Action :** Armes, biomask, backpack, plasmacaster et trophées.

**Acceptation :** Attaches compatibles et animations. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-3-02 — Cloth physics
**Action :** Capes, pagnes et accessoires avec contraintes.

**Acceptation :** Collision et fallback LOD. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-3-03 — Dread physics
**Action :** Contraintes, collisions et simulation bornée.

**Acceptation :** Stabilité pendant combat. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-3-04 — Armures modulaires
**Action :** Masques d'occlusion du corps et compatibilité par pièce.

**Acceptation :** Pas de disparition de parties visibles. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-3-05 — Prothèses
**Action :** Rig, membre et équipement adaptés.

**Acceptation :** État persistant et locomotion cohérente. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-3-06 — Personnalisation
**Action :** Prévisualisation, validation et sauvegarde par IDs.

**Acceptation :** Retour exact après reprise. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

## Performance

### CHAR12-4-01 — LOD skinné
**Action :** Simplifier géométrie et fréquence animation.

**Acceptation :** Signes distinctifs préservés. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-4-02 — Texture arrays et atlases
**Action :** Regrouper matériaux compatibles sans écraser variantes.

**Acceptation :** Mesures mémoire et draw calls. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-4-03 — GPU skinning
**Action :** Évaluer support et fallback.

**Acceptation :** Comparaison CPU/GPU. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

### CHAR12-4-04 — Streaming personnage
**Action :** Charger équipement à la demande, précharger changements.

**Acceptation :** Pas de placeholder définitif ni blocage durable. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts et rollback.

## Coordination
Les personnages officiels sont des presets verrouillés par variante; les créations originales utilisent des pièces compatibles sans modifier les références. Pipeline high-poly→bake→PBR→rig→LOD→intégration→revue humaine. Tester personnalisation, changement de masque, combat, blessures, sauvegarde et reprise; mesurer GPU réel. Aucun test runtime effectué.

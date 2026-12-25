# SPEE V12 — Combat, VFX et audio AAA

Norme obligatoire SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #449–454, #459, #461, #463, #478–482 et les catalogues Yautja_Base/Alien_Base avec SHA et IDs. Les fiches sont des exigences proposées, non des absences confirmées. Tout comportement d'arme ou blessure est une mécanique fictive de jeu; aucune instruction de fabrication réelle. Préserver PIT, 2D et 3D.

## Combat

### COMAAA12-1-01 — Hitbox et hurtbox
**Action :** Volumes par anatomie et animation, distincts des collisions de déplacement.

**Acceptation :** Tests contact, esquive et parade. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-1-02 — Animation events
**Action :** Synchroniser fenêtre de frappe, son et effet.

**Acceptation :** Pas de dégâts doubles à la reprise. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-1-03 — Physical animation
**Action :** Réactions d'impact bornées et contraintes anatomiques.

**Acceptation :** Stabilité et cohérence visuelle. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-1-04 — Projectile simulation
**Action :** Réutiliser moteur natif, CCD ciblée et pooling.

**Acceptation :** Trajectoire et impact reproductibles. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-1-05 — Combat caméra
**Action :** FPS/TPS, recul fictif et mouvements réduits.

**Acceptation :** Même état entre vues. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-1-06 — Damage state
**Action :** Blessures fictives localisées et états visuels par espèce.

**Acceptation :** Soins et reprise cohérents. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## VFX

### COMAAA12-2-01 — GPU particles
**Action :** Évaluer compute ou instancing selon support.

**Acceptation :** Mesure CPU/GPU et fallback. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-02 — Plasma shaders
**Action :** Émissivité, distorsion, traînées et impacts sourcés.

**Acceptation :** Comparaison vidéo. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-03 — Decals
**Action :** Impacts, sang fictif et traces avec durée et budget.

**Acceptation :** Pas de fuite mémoire. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-04 — Volumetric effects
**Action :** Fumée, poussière et éclairage local.

**Acceptation :** Lisibilité et performance. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-05 — Camouflage
**Action :** Distorsion, réfraction approximée et panne.

**Acceptation :** Détection indépendante du shader. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-06 — Vision pipeline
**Action :** Passes thermique, signatures et filtres par référence.

**Acceptation :** Aucun changement arbitraire de perception. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-2-07 — Destruction locale
**Action :** États de surface et fragments bornés.

**Acceptation :** Persistance des conséquences pertinentes. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## Audio

### COMAAA12-3-01 — Spatial audio
**Action :** Atténuation, HRTF si supporté et occlusion.

**Acceptation :** Écoute humaine intérieur/extérieur. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-3-02 — Weapon audio
**Action :** Couches activation, tir, impact et recharge selon source.

**Acceptation :** Synchronisation et fidélité. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-3-03 — Mimicry
**Action :** Enregistrements autorisés et lecture contextualisée.

**Acceptation :** Identité et limites persistantes. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-3-04 — Vocalisations
**Action :** Bibliothèque par espèce et état.

**Acceptation :** Aucune confusion de variantes. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

### COMAAA12-3-05 — Dynamic mixing
**Action :** Priorités, limiteur et volumes indépendants.

**Acceptation :** Alertes audibles et sous-titres. Documenter source œuvre/scène/page ou ORIGINAL, ID Base, fichiers réels, droits, tests, coûts, fallback et rollback.

## Coordination
Catalogue immuable par variante, instances persistantes, événements de combat idempotents. Séparer logique de dégâts, perception et rendu. Pipeline source→modèle→rig/sockets→animation→VFX/SFX→comparaison humaine. Tranches : entraînement→combat→blessure→soin; scan→camouflage→chasse→trophée; changement FPS/TPS→reprise. Mesurer GPU réel et écouter audio; aucun test runtime effectué.

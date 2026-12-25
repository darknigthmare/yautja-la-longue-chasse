# SPEE V12 — Fluides et rendu aquatique AAA

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #451, #467, #471 et annexes fluides, véhicules et biomes. Consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Oceanology/UE5 sont références de qualité, pas dépendances web acquises. Séparer canon attesté, interprétation et ORIGINAL.

### WATERTECH12-01 — FFT Ocean
**Action :** Spectres multi-échelles et raccords de tuiles, fallback Gerstner.

**Acceptation :** Mesurer coût GPU et continuité horizon. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-02 — Ocean LOD
**Action :** Clipmaps et tessellation adaptative si supportée.

**Acceptation :** Pas de couture ni popping majeur. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-03 — Flottabilité
**Action :** Échantillons de hauteur et forces bornées.

**Acceptation :** Tester skiff chargé et houle. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-04 — Courants
**Action :** Champs de vitesse par région et profondeur.

**Acceptation :** Trajectoires reproductibles. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-05 — Hydrologie
**Action :** Graphe bassins, fleuves et cascades.

**Acceptation :** Raccord terrain et débit fictif cohérents. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-06 — Eau interactive
**Action :** Ondulations locales, écume et sillages.

**Acceptation :** Réaction au passage et budget stable. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-07 — Fluides locaux
**Action :** Comparer grille Eulerian et SPH/PBF selon coût.

**Acceptation :** Obstacles et conservation approximative documentée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-08 — Rendu sous-marin
**Action :** Absorption spectrale, diffusion et brouillard.

**Acceptation :** Transition surface sans flash. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-09 — Caustiques
**Action :** Projection dynamique ou approximation.

**Acceptation :** Cohérence lumière et profondeur. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-10 — Réfraction
**Action :** SSR ou approximation avec fallback.

**Acceptation :** Pas d'artefact majeur à la ligne d'eau. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-11 — Volumétrie
**Action :** Particules et faisceaux lumineux.

**Acceptation :** Profil GPU et accessibilité. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-12 — Locomotion amphibie
**Action :** Transitions nage/marche et IK par anatomie.

**Acceptation :** Pas de blocage au rivage. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-13 — Navigation aquatique
**Action :** Volumes 3D et obstacles, steering.

**Acceptation :** Faune et véhicules évitent géométrie. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-14 — Acoustique
**Action :** Filtrage et propagation sous-marine approximée.

**Acceptation :** Écoute humaine et perception IA indépendante. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-15 — Écosystème marin
**Action :** Strates, ressources et migrations agrégées.

**Acceptation :** Population stable après revisite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-16 — Liquides extraterrestres
**Action :** Profils viscosité, densité et matériaux fictifs.

**Acceptation :** Effets distincts sans canon inventé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-17 — Streaming abyssal
**Action :** Cellules verticales, préchargement et collisions.

**Acceptation :** Descente rapide sans traversée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WATERTECH12-18 — Profilage
**Action :** Scènes côte, tempête, plongée et grotte.

**Acceptation :** CPU/GPU, mémoire et p95 avant/après. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
Profil liquide partagé entre rendu, flottabilité, locomotion, météo et IA; coordonnées et instances persistantes. Tranches : orbite→côte→skiff→plongée→épave→retour; tempête→refuge→secours; grotte→sortie→revisite. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.

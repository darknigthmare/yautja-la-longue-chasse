# SPEE V12 — Plan d'exécution technique AAA et fidélité

Norme obligatoire : SPEE_NORME_FIDELITE_AAA_V120.md. Ce document transforme les exigences en lots vérifiables, non en technologies déjà implémentées. Auditer le moteur actuel avant choix; les équivalents UE5 ne sont pas des plugins natifs web. Ne pas remplacer les modes historiques.

## Pipeline assets

### AAA12-ASSET-01 — Inventaire Base
**Action :** Résoudre les dépôts et SHA, importer uniquement les références autorisées.

**Preuve obligatoire :** Rapport IDs et conflits. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-02 — Références multi-angle
**Action :** Comparer variante exacte, échelle et détails.

**Preuve obligatoire :** Planche sourcée et inconnues signalées. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-03 — High-poly et bake
**Action :** Sculpture de proximité, normal/AO bake et retopologie.

**Preuve obligatoire :** Comparaison silhouette et détails. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-04 — PBR
**Action :** Albedo, normal, roughness, metallic, emissive et matériaux spécifiques.

**Preuve obligatoire :** Contrôle sous trois éclairages. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-05 — Rig et sockets
**Action :** Gabarits, articulations et points d'attache.

**Preuve obligatoire :** Tests poses et accessoires. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-06 — LOD/HLOD
**Action :** Générer variantes et transitions avec hystérésis.

**Preuve obligatoire :** Aucune perte de signe distinctif proche. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-ASSET-07 — Compression
**Action :** GLB, meshopt et KTX2 selon support.

**Preuve obligatoire :** Comparaison poids, décodage et qualité. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Architecture GPU

### AAA12-GPU-01 — Détection capacités
**Action :** Identifier API et limites réelles.

**Preuve obligatoire :** Fallback testé. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-02 — Frame graph
**Action :** Organiser passes et ressources temporaires.

**Preuve obligatoire :** Mesure GPU par passe. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-03 — GPU culling
**Action :** Frustum et occlusion conservatrice, indirect si disponible.

**Preuve obligatoire :** Aucun objet visible supprimé. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-04 — Clusters
**Action :** Meshlets et streaming géométrique si justifié.

**Preuve obligatoire :** Budget mémoire et erreurs visuelles mesurés. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-05 — Instancing
**Action :** Regrouper géométrie et matériaux compatibles.

**Preuve obligatoire :** Draw calls avant/après. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-06 — Shaders
**Action :** Précompiler variantes utiles et limiter permutations.

**Preuve obligatoire :** Stutters mesurés. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-07 — Upscaling
**Action :** Résolution dynamique et reconstruction si supportées.

**Preuve obligatoire :** Lisibilité HUD et mouvement. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-GPU-08 — Context loss
**Action :** Restaurer ressources et état.

**Preuve obligatoire :** Test perte contexte sans perte campagne. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Streaming

### AAA12-WORLD-01 — Coordonnées
**Action :** Floating origin et repères hiérarchiques.

**Preuve obligatoire :** Précision sol-orbite. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-02 — Cellules
**Action :** Quadtree/octree, priorités et voisinage.

**Preuve obligatoire :** Aucune couture visible. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-03 — Préchargement
**Action :** Prédire trajectoire et annuler requêtes obsolètes.

**Preuve obligatoire :** FTL et vol rapide sans blocage durable. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-04 — Textures
**Action :** Mipmaps, budget et cache.

**Preuve obligatoire :** Pas de croissance mémoire continue. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-05 — Data layers
**Action :** Quêtes, époques et météo séparées.

**Preuve obligatoire :** Reprise cohérente. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-06 — Navmesh
**Action :** Streaming et liens entre cellules.

**Preuve obligatoire :** PNJ franchissent frontières. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-WORLD-07 — Persistance
**Action :** Simulation distante indépendante du rendu.

**Preuve obligatoire :** Même population après revisite. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Éclairage

### AAA12-LIGHT-01 — GI
**Action :** Comparer probes, SSGI et solutions hybrides.

**Preuve obligatoire :** Mesures et captures avant/après. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-LIGHT-02 — Ombres
**Action :** Cascades ou tuiles adaptatives, contact shadows.

**Preuve obligatoire :** Stabilité temporelle. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-LIGHT-03 — Volumétrie
**Action :** Nuages, brouillard et diffusion.

**Preuve obligatoire :** Transitions atmosphériques cohérentes. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-LIGHT-04 — Météo
**Action :** Wetness, neige, vent et éclairage.

**Preuve obligatoire :** État partagé avec IA. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-LIGHT-05 — Reflets
**Action :** IBL, probes et SSR selon support.

**Preuve obligatoire :** Fallback sans artefacts majeurs. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Fluides

### AAA12-FLUID-01 — Océan spectral
**Action :** FFT ou équivalent multi-échelle.

**Preuve obligatoire :** Vagues et horizon continus. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-FLUID-02 — Flottabilité
**Action :** Échantillons de hauteur et forces bornées.

**Preuve obligatoire :** Objets et bateaux réagissent. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-FLUID-03 — Interaction locale
**Action :** Ripples, écume et sillage.

**Preuve obligatoire :** Réponse au mouvement. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-FLUID-04 — Sous-marin
**Action :** Absorption, caustiques et réfraction.

**Preuve obligatoire :** Transition surface/profondeur. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-FLUID-05 — Fluides locaux
**Action :** Grille ou particules selon coût.

**Preuve obligatoire :** Budget stable et obstacles. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-FLUID-06 — Liquides extraterrestres
**Action :** Viscosité et matériaux distincts.

**Preuve obligatoire :** Comportement et provenance. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Qualification

### AAA12-QA-01 — Baseline
**Action :** SHA, GPU, navigateur, résolution et seed.

**Preuve obligatoire :** Rapport reproductible. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-02 — Profilage
**Action :** CPU/GPU, p95/p99, mémoire et draw calls.

**Preuve obligatoire :** Comparaison par scène. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-03 — Stress
**Action :** Session longue, transitions répétées et réseau dégradé.

**Preuve obligatoire :** Pas de fuite ou perte d'état. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-04 — Fidélité
**Action :** Captures et vidéo comparées aux sources.

**Preuve obligatoire :** Revue humaine avant certification. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-05 — Accessibilité
**Action :** Contraste, mouvements réduits et commandes.

**Preuve obligatoire :** Tests par profil. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-06 — CI
**Action :** Tests et contrôles de provenance automatisés.

**Preuve obligatoire :** Échec bloque livraison. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

### AAA12-QA-07 — Rollback
**Action :** Feature flags et migration réversible.

**Preuve obligatoire :** Retour version précédente testé. Documenter état natif, dépendances, coût, fallback et rollback; aucun label AAA/1:1 sans preuve.

## Ordre et contrat agent
Audit Base et moteur → baseline → une tranche verticale Clan Ship/Verdant → streaming → géométrie → éclairage → fluides → qualification. Pour chaque lot, lire AGENTS.md/CLAUDE.md si présents, relever SHA, identifier fichiers réels et PR empilées, dédupliquer V11/V12, tester avant/après. Toute fonctionnalité officielle doit respecter la variante exacte, aucune invention présentée comme canon. Cibles de performance à fixer après baseline, pas de garantie. Aucun test runtime exécuté dans cet avenant.

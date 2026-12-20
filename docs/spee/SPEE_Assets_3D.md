# SPEE V0.15 — Production des assets 3D
17 décembre 2026 — spécification, pas inventaire vérifié du disque.

## Contrat de production
Un identifiant logique permanent par objet, plusieurs représentations par perspective, morphologie et niveau de détail. Ne jamais écraser les sprites existants. Un masque incompatible avec un gabarit reçoit une géométrie dédiée ; un simple changement de couleur est une variante de matériau, non une nouvelle identité. Jungle Hunter sert de référence de calibration. Conserver les dimensions en mètres, axes, pivots, attaches et références d'échelle. Les dimensions non attestées sont des estimations explicites.

## Registre proposé
Champs : entityId, localId, representationId, sourceWork, continuity, provenance, referenceUrls, referenceFrames, morphologyId, view, lod, units, bounds, pivot, sockets, materialSlots, animationSet, collisionId, license, checksum, status, qaEvidence. Statuts : à inventorier, référencé, concept, master, optimisé, intégré, testé, fidélité validée. Un fichier présent ne prouve pas son utilisation. Une fiche vérifiée ne certifie pas la géométrie.

## Lots et critères d'acceptation
| ID | Production | Critère |
|---|---|---|
| ART-01 | Audit des manifests, sprites, modèles, Excel et Yautja Base | Inventaire dédupliqué, provenance et chemins réels |
| ART-02 | Corps et morphologies | Silhouettes distinctes, échelle et rig testés |
| ART-03 | Têtes, mandibules, dreads | Expressions et mouvements sans intersections majeures |
| ART-04 | Masques et armures modulaires | Compatibilité par gabarit, retrait et pose testés |
| ART-05 | Armes et équipements | Attaches, rangement, animations et états endommagés |
| ART-06 | Vaisseaux et pods | Extérieur, intérieur, portes, collisions et échelle cohérente |
| ART-07 | Véhicules terrestres et maritimes | Roues, propulsion, sièges et transitions |
| ART-08 | Bâtiments et mobilier | Emprises, volumes, intérieurs synthétiques cohérents |
| ART-09 | Terrain et planètes | Raccords sans fissures, textures et matériaux régionaux |
| ART-10 | Faune et végétation | Profils de biome, rigs, variantes et instancing |
| ART-11 | PNJ fictifs | Vêtements, silhouettes, métiers et périodes |
| ART-12 | Animations | Locomotion, vol, nage, interactions, transitions et reprises |
| ART-13 | VFX/SFX | Effets et sons contextualisés, budgets et provenance |
| ART-14 | LOD et compression | Mesures GPU, silhouette conservée, transitions stables |
| ART-15 | Synchronisation multi-vues | Même équipement et couleurs après chaque transition |
| ART-16 | QA et traçabilité | Captures 16:9 réelles, comparaison multi-angle, tests et Excel |

## Pipeline
1. Collecter plusieurs références licites : vues avant, arrière, profil, trois-quarts, détails, séquences de mouvement. Épingler œuvre et édition. Distinguer concept, film, figurine et adaptation jeu.
2. Créer master indépendant (format de travail éditable), UV, matériaux PBR, rig, sockets et collisions. Export glTF/GLB proposé ; textures KTX2 si compatible. Vérifier les normales, unités et orientation.
3. Produire LOD par erreur projetée plutôt que distance fixe ; garder les contours et attaches critiques. Impostors pour silhouettes lointaines. Prévoir des collisions simplifiées distinctes du rendu. Charger les intérieurs à la demande.
4. Intégrer dans une scène de test isolée puis dans le vrai parcours. Mesurer temps CPU/GPU, mémoire, taille réseau, draw calls et temps de décodage. Ne fixer les budgets de triangles qu'après benchmark sur matériel cible.
5. Comparer aux références dans la même perspective, éclairage comparable et focale connue si possible. Consigner les écarts non résolus ; ne pas certifier 1:1 sans preuve.

## Premier lot vertical recommandé
Jungle Hunter modulaire, un biomask compatible, wristblades, plasmacaster, backpack, un pod, un cockpit et une zone fictive de forêt côtière. Animations : marche, course, saut, accroupissement, entrée/sortie du cockpit, pose/retrait du masque, largage, atterrissage et extraction. Vérifier la continuité d'identité avec la campagne existante. Ajouter ensuite un gabarit Super Predator distinct pour tester l'incompatibilité des pièces. Aucun de ces éléments n'est déclaré manquant avec certitude avant audit.

## Prompt complémentaire Astra
Actualise les deux dépôts avant chaque passe, épingle les SHA, inspecte branches/PR, bible, Excel et manifests. Construis la matrice des représentations réellement disponibles, sans doublons. Ne génère que les manquants validés. Préserve les IDs, les sprites et les sauvegardes. Commence par le lot vertical, derrière un flag expérimental. Mesure les performances, produis des preuves ingame 16:9, documente les écarts et n'annonce pas une intégration ou fidélité non testée. Ne publie pas de ressources sans droits ni de données privées. Les assets issus de références sous licence restent distincts des originaux.

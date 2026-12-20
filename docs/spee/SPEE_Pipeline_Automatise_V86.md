# SPEE V8.6 — Pipeline automatisé

Statut : conception, aucun script exécuté ni dépôt modifié. Sources épinglées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. package.json relu : prebuild enchaîne dlc:prepare, audio:manifest, biome-decor:v19:runtime-data ; sprites:qa contrôle roster, batch, previews V27/V28 et trois tests. Audits natifs ships, hunter-kit, trophies, franchise-trophies, enemy-trophies, film-plates, ship-interior V21/V22, biome-decor V19. Ne pas modifier ces chaînes initialement.

## Étapes proposées
1. Inventaire en lecture seule : chemins, SHA-256, taille, format, provenance, licence, commit, identifiant logique, continuité, morphologie, représentation, composant. Résoudre LFS et archives sans supprimer les originaux. Excel 47 feuilles à inspecter.
2. Déduplication : hash identique = candidat au partage physique, jamais fusion automatique des identités ; variantes par œuvre conservées. Rapport des conflits et liens manquants.
3. Plan de production : réutiliser, adapter, compléter, créer, bloquer. Priorité Jungle Hunter, biomask, plasmacaster, vaisseau, Verdant. Références multi-angles et dimensions sourcées ; dimensions inconnues explicitement estimées.
4. Staging isolé : masters intacts, GLB en mètres, axes documentés, pivots, sockets, rig, textures PBR et KTX2 si compatible, LOD et collision séparés. Pas de conversion destructive des sprites. Vérifier UV, normales, poids, clips, matériaux, limites de mémoire. Outils candidats Blender CLI et glTF Validator ; versions épinglées après essai.
5. Contrôle artistique : vues face/profil/dos, FPS/TPS, équipement sur morphologie cible, animation et effets en situation. Validation humaine obligatoire pour 1:1 ; un test automatique ne certifie pas le lore.
6. Manifeste déterministe : schemaVersion, entityId, representationId, sourceHash, outputHash, toolVersion, settingsHash, dependencies, rightsStatus, qaStatus. Chemins relatifs, pas de secrets. Tri stable ; publication atomique après validation. Cache par hash des entrées et paramètres ; échec conserve dernier lot valide.
7. CI séparée : scripts proposés spee:inventory, spee:plan, spee:convert, spee:validate, spee:manifest, spee:qa. Exécution à blanc par défaut, rapports JSON et Markdown, artefacts de CI ; pas de publication automatique. Build historique et tests de référence inchangés ; build SPEE optionnel. Vérifier absence de chargement des GLB en mode historique. Repli par désactivation du mode expérimental.

## Critères d’acceptation (tous ouverts)
- PIPE86-01 : Inventaire reproductible — ouvert.
- PIPE86-02 : Sources et droits traçables — ouvert.
- PIPE86-03 : Excel rapproché — ouvert.
- PIPE86-04 : Doublons physiques signalés sans fusion logique — ouvert.
- PIPE86-05 : Masters inchangés — ouvert.
- PIPE86-06 : Échelle et axes contrôlés — ouvert.
- PIPE86-07 : Pivots et sockets compatibles — ouvert.
- PIPE86-08 : Rig et clips valides — ouvert.
- PIPE86-09 : Textures et LOD dans budgets mesurés — ouvert.
- PIPE86-10 : Collisions indépendantes — ouvert.
- PIPE86-11 : Manifeste déterministe — ouvert.
- PIPE86-12 : Échec sans publication partielle — ouvert.
- PIPE86-13 : Build historique sans régression — ouvert.
- PIPE86-14 : SPEE chargé à la demande — ouvert.
- PIPE86-15 : Preuves ingame et validation artistique — ouvert.

Suite : V8.7 tests et non-régression. Aucun remplacement du moteur historique autorisé.

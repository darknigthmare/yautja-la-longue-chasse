# SPEE V6.1 — Inventaire personnages et modèles
Statut : audit documentaire partiel, aucune certification de fichier 3D.

## Sources épinglées
- Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f, catalog/character.md : 403 références de personnages, toutes espèces confondues.
- Jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189 : scripts hunter-kit:audit, sprites:qa, sprites:preview identifiés lors des passes précédentes, non exécutés.
- Excel PROGRESSION.xlsx : inspection ouverte.

## Correspondances effectivement relevées dans le catalogue
| Identité | ID Base | Statut documentaire | Modèle 3D | Priorité proposée |
|---|---|---|---|---|
| Jungle Hunter | `yautja-film-jungle-hunter` | partial | Non vérifié | P0 |
| City Hunter | `yautja-film-city-hunter` | verified | Non vérifié | P1 |
| Grayback | `yautja-film-elder` | verified | Non vérifié | P1 |
| Elder AVP | `yautja-film-elder-avp` | partial | Non vérifié | P2 |
| Celtic | `yautja-film-celtic` | partial | Non vérifié | P1 |
| Chopper | `yautja-film-chopper` | partial | Non vérifié | P1 |
| Berserker | `yautja-film-berserker` | partial | Non vérifié | P1 |
| Classic | `yautja-film-classic` | partial | Non vérifié | P1 |
| Falconer | `yautja-film-falconer` | partial | Non vérifié | P2 |
| Feral | `yautja-film-feral` | partial | Non vérifié | P1 |
| Fugitive | `yautja-film-fugitive` | partial | Non vérifié | P2 |
| Dek | `yautja-film-dek` | verified | Non vérifié | P1 |
| Grendel King | `yautja-film-grendel-king` | partial | Non vérifié | P2 |
| Pilot | `yautja-film-killer-pilot` | partial | Non vérifié | P2 |
| Ninja | `yautja-film-killer-samurai` | partial | Non vérifié | P2 |
| Viking | `yautja-film-killer-viking` | partial | Non vérifié | P2 |

## File complémentaire à rapprocher des ID natifs
Scar, Wolf, Tracker, Upgrade, Lost Tribe (chaque individu), PHG Alpha, Samurai, Viking, Valkyrie, Cleopatra, Exiled, Bionic, Pirate, Amazon, Captured, Wolf, Scar, Celtic, Chopper, Falconer, Tracker, Berserker, Feral ; Concrete Jungle Scarface ; AVP 2010 Rookie/Spartan et Dark (vérifier les désignations et espèces avant création, Rookie est humain) ; AVP2 et Primal Hunt ; Extinction ; Evolution ; comics Machiko (humaine), Ahab, Dachande, Broken Tusk (alias à rapprocher), Bad Blood, Enforcer, clan Kraken ; figurines NECA et Sideshow, originaux du jeu. Cette file est une liste de candidats, pas un relevé de fichiers ni une liste exhaustive. Les versions film/jeu/figurine sont des représentations distinctes, pas automatiquement de nouveaux individus. Ne pas confondre Viking et Grendel King, Grayback et Elder AVP.

## Contrat d'inventaire proposé
Chaque ligne : canonicalId, continuityId, depictionId, nativeId, morphologyId, sourceRefs, sourceCommit, filePath, sha256, format, rigId, materials, slots, dimensions, animationSet, licenseStatus, evidenceStatus, integrationStatus, fidelityStatus, decision. Valeurs indépendantes : inconnu, absent confirmé, présent vérifié, adapté, testé. Absence d'une preuve ne signifie pas absence du fichier. Ne pas inventer les tailles.

## Procédure de rapprochement
1. Épingler les deux commits, exporter le snapshot Base et lire le classeur natif.
2. Inventorier GLB/glTF/FBX/OBJ/BLEND et archives avec hashes ; distinguer mesh, sprite, référence, modèle source, export runtime. Vérifier les fichiers réellement chargés, pas uniquement leur extension.
3. Joindre par ID stable, puis alias avec revue humaine ; aucune fusion automatique entre continuités.
4. Vérifier unité mètre, orientation, squelette, pivots, UV, matériaux, poids, collisions et droits.
5. Réutiliser les pièces compatibles ; adapter biomask et armure aux morphologies incompatibles ; préserver sprites et sauvegardes.
6. Générer seulement les manquants confirmés ; capturer face/profil/dos/3-4/FPS avec caméra calibrée ; documenter les parties inconnues comme originales.

## Lots
P0 Jungle Hunter : corps nu, tête, mandibules, dreads, filet, masque, armures, armes, pivots, rig et clips de locomotion ; comparer à la version film et distinguer PHG. P1 City Hunter, Super Predator/Berserker, Feral, Dek, AVP trio. P2 autres films, jeux, comics, figurines et originaux. Les morphologies à quatre bras et prothèses exigent des rigs dédiés. Les humains et autres espèces ont leur propre inventaire.

## Critères ouverts
- CHAR3D-01 — ID et continuité uniques : ouvert.
- CHAR3D-02 — Alias revus : ouvert.
- CHAR3D-03 — Source primaire par assertion : ouvert.
- CHAR3D-04 — Fichier et hash vérifiés : ouvert.
- CHAR3D-05 — Licence contrôlée : ouvert.
- CHAR3D-06 — Dimensions attestées ou estimées explicitement : ouvert.
- CHAR3D-07 — Rig adapté à la morphologie : ouvert.
- CHAR3D-08 — Masque sans intersection : ouvert.
- CHAR3D-09 — Armures indépendantes : ouvert.
- CHAR3D-10 — Dreads et mandibules articulées : ouvert.
- CHAR3D-11 — Armes et pivots corrects : ouvert.
- CHAR3D-12 — Synchronisation des vues : ouvert.
- CHAR3D-13 — Animations et collisions testées : ouvert.
- CHAR3D-14 — Captures ingame reproductibles : ouvert.
- CHAR3D-15 — Aucune régression ni doublon : ouvert.

## Limites
Pas de scan exhaustif des arbres Git, pas de lecture Excel, pas de modèle généré, pas de tests exécutés. Les 16 lignes relevées ne couvrent pas les 403 références. Aucun asset déclaré manquant sans preuve.

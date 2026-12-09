# Vérification Node — consolidation du 9 décembre 2026

## Résultat

Aucune régression de comportement ni dépendance manquante de fixture métier observée dans cette sélection. Les 24 échecs initiaux provenaient uniquement de fichiers suivis Git mais absents du checkout partiel local. Tous les cas concernés ont ensuite réussi après restauration exacte des blobs HEAD, sans modification de source ou d’assertion.

| Lot | Portée | Résultat |
| --- | --- | --- |
| Persistance initiale | Badlands/base, arsenal/save, Warp/époques, save-v2 ; 4 fichiers | 73 tests : 71 réussis, 2 images Warp absentes |
| Réserve initiale | Sélection complète du workflow reserve-hunt-tactics ; 27 fichiers | 311 tests : 289 réussis, 22 contrôles d’images absentes dans 3 fichiers |
| Revalidation | Workflow Badlands complet (11 fichiers), Warp et les 3 fichiers Réserve affectés | 321/321 réussis ; 0 ignoré ; 34,60 s |
| Amengi | Sélection « twenty Amengi » du workflow Badlands | 1/1 réussi ; 0 ignoré |

Les lots se recoupent : ces nombres ne doivent pas être additionnés comme un total de tests distincts.

## Portée vérifiée

La persistance couvre les sélections et familles de l’arsenal, le refus du matériel Badlands avant une chronologie confirmée, la conservation des anciens choix enregistrés, les retours export/import, les comptes rendus natifs et le trajet réel du skiff. Les sauvegardes Warp et les anciennes formes de sauvegarde sont aussi exercées.

La Réserve couvre les quatre mondes et leurs 28 secteurs, les anciens départs et les nouvelles règles d’habitat, les déplacements simulés, les appuis et branches, les traversées et reprises, les transactions de sauvegarde, les refus d’écriture, le secours, les conséquences médicales, le rendu testé par appels et la continuité avec les anciennes règles. Cela ne constitue pas une recette navigateur ni une certification artistique.

Les tests Badlands du workflow comprennent les moteurs historiques et actuels du DLC, le kit, les mouvements, les rôles, la physique PIT et les déclarations de construction. Le contrôle Amengi vérifie que les vingt entrées restent dans le catalogue source et ne remplacent pas un corps Yautja.

## Exécution et identité

Tous les lots utilisent Node v24.22.3, `--max-old-space-size=640`, `--test-concurrency=1`, et le rapport TAP. Les workflows CI utilisent Node 22 : les présents résultats sont locaux, les gates officielles restent nécessaires.

La demande visait HEAD `94bd52a57`. Pendant les premiers lots, l’intégration parent a ajouté `islesSceneV1.ts`, puis le correctif de matérialisation. Les sources de jeu et de tests de cette sélection sont restées inchangées ; le détail des chemins modifiés et les empreintes des 42 fichiers de tests sont dans le JSON compagnon. Le dernier lot complet a démarré et terminé sur `1db12c046776c653ea6c431b53e362de84555e46`.

35 fichiers ont été restaurés : 14 sources/tests DLC et 21 images (Warp + Réserve), pour 5 312 115 octets. Les manifestes consignent chemin, taille, Git blob et SHA-256. Aucun sparse-checkout add dans le dépôt partagé, aucune substitution d’image, aucun changement de garde.

## Preuves

- `/tmp/consolidation-94bd52a57-persistence.log`
- `/tmp/consolidation-94bd52a57-reserve.log`
- `/tmp/consolidation-node-followup.log`
- `/tmp/consolidation-node-amengi.log`
- `/tmp/consolidation-node-scope-20261209.json`
- `/tmp/consolidation-node-followup-metadata.json`
- `/tmp/consolidation-94bd52a57-materialize.json`
- `/tmp/reserve-materialization-missing-paths.json`

Aucun navigateur, build, typecheck global, commit ou push exécuté pour cette tâche. Aucun code de jeu ou de fixture modifié.

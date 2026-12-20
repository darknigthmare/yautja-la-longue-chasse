# SPEE V2.9 — World Studio
17 décembre 2026 — spécification, non implémentée.

## Sources et limites
Derniers commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté depuis V2.8. Audit Excel et code éditeur existant à compléter. Ne pas remplacer la page dev sans audit.

## Architecture
Éditeur isolé du runtime, partageant les schémas, validateurs et générateurs. Prévisualisation dans un bac à sable distinct des sauvegardes joueur. Panneau gauche : hiérarchie galaxie/système/planète/région/tuile/entité ; centre : viewport 3D, carte et vues orthographiques ; droite : inspecteur typé, références et provenance ; bas : journal, diagnostics et historique. Navigation clavier, sélection multiple, gizmos translation/rotation/échelle, unités SI, coordonnées globales double précision et repère local ENU. Les opérations sur la carte ne modifient pas les données sources.

## Modules
| Module | Entrées | Sorties et validation |
|---|---|---|
| Galaxy | registre, seed, continuité | systèmes, liens, orbites sans cycles |
| Planet | rayon, masse, rotation, atmosphère | profil validé, gravité dérivée |
| Terrain | DEM autorisé, tuiles, masques | patches versionnés, raccords sans fissure |
| Biome | climat, sols, espèces | règles de placement, densités et écotones |
| City | routes, parcelles, bâtiments | graphe et géométrie, niveaux pont/tunnel |
| Interior | enveloppe, étages, portes | volumes compatibles, accès et collisions |
| Hunt | zones fictives, proies, rangs | réserves accessibles et règles d'honneur |
| NPC | archétypes, horaires, factions | cohortes et entités uniques |
| Mission | objectifs, conditions, récompenses | graphe atteignable et idempotent |
| Ship | coque, compartiments, sockets | plan traversable, transitions et hangars |
| Asset | GLB, textures, rig, références | manifest, LOD, compatibilité morphologique |
| Audio | événements, zones, médias autorisés | banques et profils acoustiques |
| Timeline | époque, continuité, événements | couches isolées et migrations |
| Lore | sources et identifiants Base | rapport canon/original/inconnu |
| Performance | traces CPU/GPU, mémoire | budgets, percentiles et régressions |
| Export | sélection et dépendances | pack signé par empreinte, rapport de validation |

## Contrats candidats
```ts
type StudioCommand = { id: string; worldKey: string; entityId: string; baseRevision: number; operation: string; payload: unknown; inverse?: unknown };
type StudioPack = { schemaVersion: number; generatorVersion: string; baseCommit: string; baseDatasetSha256: string; gameCommit: string; dependencies: string[]; files: {path:string; sha256:string; bytes:number}[] };
```
Valider les payloads par opération ; refuser les chemins hors racine, références absentes, conflits de révision et fichiers non autorisés. Undo/redo transactionnel ; autosave brouillon ; journal append-only ; snapshots compactés. Import en staging, diff lisible, validation puis commit atomique. Aucun écrasement silencieux. Les packs ne contiennent ni secrets ni données privées. Les ressources externes non redistribuables restent des références, jamais des copies intégrées.

## Workflow The Isles
Créer une couche fictive indépendante, emplacement géographique à confirmer. Importer le relief autorisé ou générer un relief original, placer littoral et routes, attribuer biomes, créer village et intérieur visitable, peupler avec PNJ fictifs, poser une réserve et un mandat, tester arrivée en pod puis exploration à pied et retour. Capturer vues orbitale, aérienne, TPS, FPS et diagnostic. Exporter le pack avec seed, sources, version et preuves. Ne pas confondre maquette et capture runtime.

## Validation et production
| ID | Critère d'acceptation |
|---|---|
| EDT-01 | Audit page dev et Excel, réutilisation des fonctions compatibles |
| EDT-02 | Schémas communs et identifiants stables |
| EDT-03 | Sélection et édition en repère local sans dérive globale |
| EDT-04 | Undo/redo restaure exactement l'état logique |
| EDT-05 | Import invalide ne modifie aucun état publié |
| EDT-06 | Terrain et biomes reproductibles à seed/version identiques |
| EDT-07 | Graphe routes/intérieurs sans liens invalides |
| EDT-08 | Missions atteignables et récompenses uniques |
| EDT-09 | Contrôle morphologies, sockets, LOD et provenance |
| EDT-10 | Rapport lore distingue attesté, original et inconnu |
| EDT-11 | Profilage sur scène de référence avec p50/p95/p99 |
| EDT-12 | Export/import aller-retour conserve identités et empreintes |
| EDT-13 | Bac à sable ne touche pas aux sauvegardes joueur |
| EDT-14 | Prototype The Isles validé par parcours et captures ingame |

## Priorités
P0 inspecteur, schémas, validation, undo/redo et export ; P1 terrain, biomes et points d'intérêt ; P2 villes, missions et populations ; P3 vaisseaux, audio et diagnostic avancé. Feature flag développeur, aucun accès édition dans la version publique normale. CI valide les packs sans lancer l'éditeur graphique. Publication par PR après revue. Aucun test runtime effectué à ce stade.

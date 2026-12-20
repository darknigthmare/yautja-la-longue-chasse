# SPEE V8.8 — World Studio et diagnostics

Statut : conception, aucun code modifié. Sources épinglées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Bilan natif production/progression-20261214/BILAN.md : six séries, vingt scènes, F8 retour catalogue, remarques perdues au rechargement, 21 contrôles Chromium historiques. Ne pas confondre avec des tests SPEE.

## Architecture proposée
Conserver /dev et ses raccourcis. Ajouter /dev/spee derrière activation explicite, chargement différé et autorisation côté serveur pour les opérations privilégiées. Aucun accès aux secrets ni aux sauvegardes réelles. Un seul renderer actif. Inspecteurs en lecture seule par défaut ; modifications dans un bac à sable isolé, export de patch soumis à revue. Aucun bouton de publication directe.

| Module | Données et contrôles |
|---|---|
| Galaxy/Planet | IDs natifs, ECEF/ENU, orbites, échelles, ancrages |
| Terrain/Biome | tuiles, LOD, colliders, météo, habitat, graine |
| City/AI | navigation, populations, agenda, perception, simulation agrégée |
| Ship | ponts, sas, pression, sockets, occupation, énergie |
| Hunter/Animation | vues 2D/3D indépendantes, gabarits, pivots, IK, clips, contacts |
| Asset/Lore | empreintes, provenance, droits, continuité, correspondances ambiguës |
| Save | copie anonymisée, schéma, migrations à blanc, journal transactionnel |
| Performance | frame CPU/GPU, mémoire estimée, draw calls, cache, latence streaming |
| QA | scénarios déterministes, captures, journaux, comparaison baseline |

## Contrats candidats
DiagnosticSample : runId, tick, engine, worldKey, metric, value, unit, source, supported. DiagnosticIssue : code, severity, entityId, evidence, status. StudioSession : sandboxId, seed, sourceCommit, snapshotHash, revision. Ne jamais présenter une mesure GPU indisponible comme zéro. Échantillonnage proposé 2 Hz, tampon borné 600 échantillons par métrique ; mesurer le surcoût, désactiver en production. Export JSON sans secrets ni données personnelles. Capture PNG avec caméra, FOV, résolution, commit, graine et identifiants des assets ; distinguer capture réelle, SSR et maquette.

## Scénarios
P0 : comparer Jungle Hunter et biomask dans deux vues successives, contrôler sockets ; parcourir Clan Ship → orbite → Verdant → retour ; afficher tuiles et colliders avant arrivée ; vérifier hash de sauvegarde historique inchangé. P1 : Calder, Shallows, Ember, événements et populations. P2 : autres espèces et planètes. Aucune modification du moteur historique pour satisfaire un test SPEE.

## Critères ouverts
- DEV88-01 — /dev historique accessible : ouvert.
- DEV88-02 — SPEE désactivable : ouvert.
- DEV88-03 — aucun accès aux saves réelles en écriture : ouvert.
- DEV88-04 — un seul renderer actif : ouvert.
- DEV88-05 — libération GPU au changement de mode : ouvert.
- DEV88-06 — coordonnées et unités affichées : ouvert.
- DEV88-07 — colliders distincts du rendu : ouvert.
- DEV88-08 — LOD et streaming inspectables : ouvert.
- DEV88-09 — comparaison morphologique sans étirement : ouvert.
- DEV88-10 — provenance et droits visibles : ouvert.
- DEV88-11 — mesures indisponibles explicitement signalées : ouvert.
- DEV88-12 — tampon borné et surcoût mesuré : ouvert.
- DEV88-13 — export anonymisé reproductible : ouvert.
- DEV88-14 — captures étiquetées avec métadonnées : ouvert.
- DEV88-15 — retour au moteur historique sans régression : ouvert.

Blocages : Excel non inspecté, arborescence /dev et permissions à auditer, aucune mesure ni capture SPEE réelle. Prochaine passe V8.9 : tickets Codex et dépendances.

# SPEE V8.4 — Raccordement documentaire à Yautja Base

Statut : conception, aucun changement GitHub. Cohabitation obligatoire, moteur historique intact, sauvegardes SPEE isolées.

## Sources inspectées
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Base `data/consumers.v1.json` : export_ready_not_installed, preserve_local_ids=true, runtime_network_dependency=false, gameplay_stats_shared=false. `src/index.mjs` : createRegistry valide schema et IDs uniques, clone les données, expose get/work/source/find/resolveLocal/resolveExternal/relations. selectSnapshot filtre origin licensed par défaut, verifiedOnly vérifie entité et traits ; conserve bibliographie, relations et bindings compatibles. Licensed ne signifie ni canon universel ni droits de redistribution des assets. Aucun test exécuté.

## Pipeline proposé
1. Épingler le commit Base et exécuter npm run check dans son checkout.
2. Exporter avec `node scripts/export.mjs --consumer yautja-la-longue-chasse --out /tmp/yautja-base.snapshot.json`.
3. Vérifier dataset_sha256 selon le calcul natif ; calculer séparément SHA256 des octets exportés. Enregistrer commit, version, options, empreintes.
4. Comparer les snapshots : ajouts, retraits, modifications de traits, sources, relations et bindings. Ne jamais supprimer automatiquement un ID local.
5. Publier dans staging, valider références et schéma, puis promouvoir atomiquement. Garder le snapshot précédent pour rollback.
6. Utiliser createRegistry via adaptateur en lecture seule ; chargement local sans réseau. Aucun accès aux saves depuis cet adaptateur.
7. Résoudre par consumer + collection + localId. Zéro résultat = non raccordé ; plusieurs = ambiguïté à examiner, jamais premier résultat automatique. Conserver variantes par œuvre.
8. Maintenir les originaux dans un registre local distinct ; export fan éventuel explicitement isolé. Ne pas confondre origin et continuité.
9. Relier les représentations par moteur, vue, morphologie et variante fonctionnelle. Hash identique permet partage physique, pas fusion narrative. Contrôler présence, licence, fidélité et test runtime indépendamment.
10. P0 Jungle Hunter, biomask, plasmacaster, Verdant et clan ship ; P1 autres chasseurs et réserves ; P2 DLC et espèces rares. Aucun changement de statistiques ni récompenses.

## Critères ouverts
- BASE-01 — Snapshot épinglé : ouvert.
- BASE-02 — Empreinte dataset vérifiée : ouvert.
- BASE-03 — Empreinte fichier distincte : ouvert.
- BASE-04 — Schéma invalide refusé : ouvert.
- BASE-05 — IDs dupliqués refusés : ouvert.
- BASE-06 — Références orphelines signalées : ouvert.
- BASE-07 — Correspondance ambiguë non résolue automatiquement : ouvert.
- BASE-08 — IDs locaux préservés : ouvert.
- BASE-09 — Originaux séparés : ouvert.
- BASE-10 — Variantes par œuvre préservées : ouvert.
- BASE-11 — Chargement hors ligne : ouvert.
- BASE-12 — Aucune écriture sauvegarde : ouvert.
- BASE-13 — Rollback snapshot : ouvert.
- BASE-14 — Matrice assets et droits indépendante : ouvert.
- BASE-15 — Affichage contrôlé dans les deux moteurs sans régression : ouvert.

## Blocages
Excel non lu, export non exécuté, installation réelle non vérifiée, assets et droits à contrôler. Prochaine V8.5 : sauvegardes isolées et transfert explicite.

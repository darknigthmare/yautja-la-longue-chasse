# V8.1 — Audit de préparation et migration
18 décembre 2026 — conception, aucun changement GitHub.

## Sources contrôlées
- Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`.
- Jeu : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.
- [Bilan du 15 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/production/progression-20261214/BILAN.md), consulté directement. Classeur PROGRESSION.xlsx (47 feuilles) annoncé, non inspecté.
- 112/213 lignes raccordées, 90 avec suivi ; 200/200 retours monde natal (choix 2, 80 départs préparés), 24 contrats clan, 119/146 voyages avec preuve, 240/240 extractions, 20/20 retours Amengi, 67/81 emplacements audio alimentés. Résultats historiques, pas tests SPEE. Temple : retour tactile ouvert ; personnalisation PR331 : 153 tests sur révision distincte, intégration à vérifier.

## Plan de migration
| Domaine | Autorité | Adaptation | Preuve attendue |
|---|---|---|---|
| Campagne | moteur natif | adaptateur lecture/commandes | même quête et reçu |
| Planètes | registre natif | coordonnées physiques distinctes | ID stable |
| The Isles | cartes et registres natifs | terrain et volumes | mêmes zones et accès |
| Vaisseau | layout V21/V22 | intérieur 3D | même instance et inventaire |
| Avatar | customisation native | représentations par morphologie | mêmes pièces et couleurs |
| Chenil | sauvegarde native | compagnon 3D | identité et loyauté conservées |
| Trophées | inventaire natif | affichage 3D | aucun doublon |
| PIT/RTS | archives indépendantes | aucun transfert implicite | non-régression |
| DLC | continuité et époque | couches dédiées | aucun mélange automatique |

## Exécution future
1. Relever branches, PR, LFS, archives et commits exacts. Comparer les sources à la bible et aux 47 feuilles ; exporter une matrice de provenance par ligne, sans confondre absence de preuve et absence de fichier.
2. Installer les dépendances selon lockfile et version Node native. Capturer lint, typecheck, build et tests avant changement ; enregistrer échecs préexistants, commandes, logs et environnement.
3. Créer branche isolée et feature flag SPEE désactivé par défaut. Ne pas modifier le schéma natif avant cartographie des lecteurs et écrivains. Snapshot de sauvegardes anonymisées de test, checksum et version.
4. Adaptateur en lecture seule, puis simulation de migration à blanc : rapport IDs résolus, inconnus, collisions, valeurs perdues. Bloquer les cas ambigus. Ne pas inventer d'ID de remplacement.
5. Écrire dans un espace versionné distinct, transaction atomique avec journal et reprise idempotente. Source intacte ; retour arrière par sélection de la sauvegarde originale, sans prétendre fusionner les progrès SPEE automatiquement. Export explicite avant bascule.
6. Prototype P0 : vaisseau → Terre → Verdant → reconnaissance → retour au même vaisseau. Tester rechargement à chaque frontière, coupure réseau, quota et arrêt brutal. Vérifier non-régression du mode historique.
7. Publier uniquement après validation des preuves et autorisation appropriée. Les modèles et droits restent des contrôles indépendants.

## Critères ouverts
| ID | Critère |
|---|---|
| MIG-01 | Commits et branches épinglés — ouvert |
| MIG-02 | Excel et bible rapprochés — ouvert |
| MIG-03 | Inventaire physique et droits — ouvert |
| MIG-04 | Baseline tests reproductible — ouvert |
| MIG-05 | Feature flag désactivé par défaut — ouvert |
| MIG-06 | Sauvegarde originale intacte — ouvert |
| MIG-07 | Migration à blanc sans perte silencieuse — ouvert |
| MIG-08 | IDs stables et collisions bloquées — ouvert |
| MIG-09 | Transaction atomique — ouvert |
| MIG-10 | Reprise idempotente après interruption — ouvert |
| MIG-11 | Retour arrière vérifié — ouvert |
| MIG-12 | PIT et RTS isolés — ouvert |
| MIG-13 | Customisation et chenil conservés — ouvert |
| MIG-14 | Parcours P0 et preuves visuelles — ouvert |
| MIG-15 | Rapport final et validation utilisateur — ouvert |

## Suite
V8.2 architecture des fichiers et modules. Tous les critères sont proposés, non exécutés.

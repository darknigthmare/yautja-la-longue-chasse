# SPEE V4.9 — Découvertes procédurales avancées
Statut : conception, aucun code ni test runtime. 18 décembre 2026.

## Sources natives et limites
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189, vérifiés via recherche de commits. Source relue : [planetaryDestinationsV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/systems/planetaryDestinationsV1.ts). 44 identités historiques et 40 profils de reconnaissance, non additifs. Les six cartes de systèmes supplémentaires sont des reconstructions originales, pas une récupération exacte du registre 92 corps. Préserver bodyId, systemId, missionId nullable, accessReason, access et surface (terrain, region, landing, landmark, evidence, ecology, lowRoute, highRoute). Les catégories campaign-hunt, survey-expedition et orbital-only sont des contraintes, pas des suggestions. Aucun accès de surface créé par défaut.

## Catalogue de découverte
| Famille | Exemple natif ou candidat | Preuve attendue | Extension proposée |
|---|---|---|---|
| Astronomique | giant-tempest | Spectre et observation | Étude orbitale sans sol fictif |
| Minérale | belt-saal | Analyse spectrale | Échantillon autorisé |
| Épave | belt-ghar-wreck-reef | Signal et silhouette | Inspection distante puis accès si autorisé |
| Biologique | anomaly-spore-drift | Mesure et prélèvement | Quarantaine, identification |
| Archéologique | planet-acheron-tau | Relevé contextualisé | Archives et comparaison |
| Historique | moon-ossuary | Cartographie | Attribution incertaine |
| Technique | station-pilgrim-relay | Journal ou signal | Dialogue ou accès validé |
| Atmosphérique | giant-tempest | Mesures météo | Suivi temporel |
| Écologique | planet-oseris-ii | Traces et observations | Bestiaire sans chasse imposée |
| Signal inconnu | station-watcher-platform | Triangulation | Enquête sans attribution automatique |
| Biologique confinée | moon-quarantine | Diagnostic distant | Accès soumis aux règles natives |
| Vestige | moon-khepri | Relevé orbital | Étude sans supposer de constructeur |

## Contrat de données proposé
```ts
type DiscoveryStage = 'rumor'|'detected'|'localized'|'observed'|'analyzed'|'catalogued';
interface DiscoveryRecord {
 id: string; worldKey: string; bodyId: string; generatorVersion: string;
 kind: string; origin: 'native'|'project-original'|'documented-lore';
 anchorId: string; evidenceIds: string[]; stage: DiscoveryStage;
 confidence: number; sourceRefs: string[]; firstSeenGameMs: number|null;
 access: 'campaign-hunt'|'survey-expedition'|'orbital-only';
 rewardTransactionId: string|null;
}
```
Identité dérivée du WorldKey, ancre stable, type et ordinal, jamais du temps de chargement ou du LOD. Le seed de génération est épinglé au manifeste du monde. Une migration conserve les anciens IDs via table d'alias. Les coordonnées physiques sont distinctes des coordonnées cartographiques. Les données de preuve restent immuables ; les hypothèses peuvent être révisées sans effacer l'historique.

## Génération et validation
1. Importer les ancres natives et les zones protégées, puis générer uniquement dans les espaces autorisés.
2. Évaluer compatibilité géologique, biologique, chronologique, continuité et accès. Une géante gazeuse ne reçoit pas de terrain solide. Un lieu civil ne devient pas automatiquement une cible.
3. Tirer les candidats avec un PRNG déterministe par cellule et catégorie ; filtrer les collisions et la proximité excessive. Dédupliquer par ancre et identité, non par nom.
4. Créer une preuve observable (signal, trace, spectre, inscription, silhouette). Le signal ne garantit pas une récompense ni une origine extraterrestre précise.
5. Vérifier chemin d'accès et possibilité de retour avant toute mission. En cas de manque d'asset, conserver le statut documentaire et ne pas afficher une substitution comme fidèle.
6. Enregistrer observation et analyse via transaction idempotente ; attribuer une récompense seulement si autorisée. Une seconde visite ne duplique pas l'objet.

## Journal du chasseur
Filtres par système, époque, espèce, famille, confiance, provenance et statut. Carte avec coordonnées et incertitude, photos ingame, historique des observations, références documentaires, notes du joueur. Les spécimens physiques et entrées documentaires sont distincts. Musée V4.5 : exposition liée à l'inventaire, jamais une copie gratuite. Les connaissances linguistiques V4.4 améliorent l'interprétation, pas la certitude arbitraire. Les découvertes originales restent identifiées comme telles dans Yautja Base et la Bible.

## Rareté et performances
Proposition : candidats communs 65 %, inhabituels 25 %, rares 9 %, exceptionnels 1 % parmi les tirages éligibles, sans garantie par planète. Les ancres scénarisées ne participent pas au tirage. Budget initial expérimental : 32 candidats actifs par région, 8 analyses par lot, 2 ms de publication par frame ; calcul asynchrone, annulation par génération de requête. Aucun balayage exhaustif de la galaxie à chaque frame. Simulation distante événementielle V4.8. Mesurer sur appareils cibles avant de figer ces valeurs.

## Prototype
Après la boucle complète The Isles : Oseris-II (reconnaissance native), Acheron-Tau (preuve archéologique sans attribution forcée), Dérive des Spores (observation orbitale si accès natif l'impose). Recharger avant et après analyse ; changer de perspective ; vérifier journal et retour au vaisseau. Aucun ajout de boss ou de récompense automatique.

## Critères d'acceptation — tous ouverts
| ID | Vérification |
|---|---|
| DSC-01 | Import des IDs natifs sans doublon |
| DSC-02 | Respect des trois catégories d'accès |
| DSC-03 | Seed reproductible après rechargement |
| DSC-04 | Stabilité lors du changement de LOD |
| DSC-05 | Cohérence du biome et de la géologie |
| DSC-06 | Continuité et provenance explicites |
| DSC-07 | Preuves distinctes des hypothèses |
| DSC-08 | Journal synchronisé entre perspectives |
| DSC-09 | Récompense idempotente |
| DSC-10 | Musée sans duplication |
| DSC-11 | Reprise après interruption |
| DSC-12 | Aucun conflit avec les missions natives |
| DSC-13 | Budget CPU/mémoire mesuré |
| DSC-14 | Capture ingame et validation multi-angle |

## Blocages et décisions
Excel 47 feuilles non inspecté directement ; inventaire exhaustif et sources primaires encore ouverts. Les seuils de rareté, budgets et prototype secondaire sont des choix proposés, non validés par le joueur ni testés. Aucun changement GitHub. Suite V5.0 : consolidation, index des annexes, matrice des dépendances et plan de lancement.

# SPEE V4.3 — Civilisations procédurales avancées
17 décembre 2026 — spécification, non implémentée.

## Sources natives
Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. `app/game/data/islesLivingWorldV1.json`, section people : cellules 64 m, activation 150 m, désactivation 220 m, maximum actif 36, réapparition 20 min ; proportions jour/nuit, non recensement réel. Alerte 5 persistante jusqu'au retour vivant au repaire ; les îles sans services ne reçoivent pas de renforts. Préserver le code d'honneur natif et la protection des civils et mineurs. Ne pas convertir la population entière en cibles.

## Identités et provenance
Séparer SpeciesId, CultureId, FactionId, SettlementId et PersonId. Une espèce peut avoir plusieurs cultures et factions ; une faction peut être multi-espèces. Conserver les identifiants natifs et les continuités. Une mention seule ne prouve ni anatomie, ni planète natale, ni civilisation active. Chaque propriété porte source, statut et version ; créations originales explicites. Voir V3.5 et V3.6.

| Groupe | Direction de conception | Limite |
|---|---|---|
| Yautja | clans, forges, chenils, rites, ports, marchés | réutiliser les dix régions natives |
| Humains | colonies, industries, habitats, services, corporations | distinguer époques et factions |
| Amengi | archéologie, installations, campagne native | société contemporaine non présumée |
| Ingénieurs | monuments, biotechnologie, installations | distinguer les œuvres |
| Arcturiens | échanges, communautés candidates | anatomie et culture à sourcer |
| River Ghosts | individus, captifs, comportements attestés | monde natal et organisation inconnus |
| Drukathi | ruines et artefacts candidats | survie actuelle non présumée |
| Xénomorphes | ruches, castes, hôtes, expansion | pas de commerce humanoïde |
| Synthétiques | opérateurs, maintenance, autonomie | entités artificielles distinctes |

## Génération des établissements
1. Charger les ancrages narratifs et zones protégées. 2. Évaluer eau, climat, ressources, relief, accès et risques. 3. Construire un graphe de transport et services. 4. Attribuer quartiers, parcelles et bâtiments avec grammaire culturelle versionnée. 5. Générer foyers et cohortes de métiers compatibles. 6. Relier horaires, lieux de travail, services, déplacements. 7. Valider accès, collisions, dimensions, ressources et provenance. Ne jamais écraser une zone native par un résultat procédural. Les intérieurs doivent tenir dans les volumes extérieurs et respecter les morphologies.

## Contrats candidats
```ts
interface Settlement { id:string; bodyId:string; continuityId:string; cultureIds:string[]; factionIds:string[]; seed:string; generatorVersion:string; population:number; districtIds:string[]; resourceLedgerId:string; sourceRefs:string[] }
interface Cohort { id:string; settlementId:string; speciesId:string; roleId:string; count:number; scheduleId:string; factionId:string|null }
interface SocietyEvent { id:string; tick:number; settlementId:string; kind:string; payload:unknown; sourceEventId:string|null }
```
Les nombres sont des paramètres de simulation, jamais des données canoniques sans preuve. Les PNJ nommés sont persistants ; les cohortes anonymes sont matérialisées à proximité sans duplication. Les personnages protégés ne sont pas des cibles de chasse.

## Simulation et économie
Bilan de ressources par période : stock suivant = stock courant + production + importations - consommation - exportations - pertes. Interdire stocks négatifs ; pénuries entraînent demandes non satisfaites et événements, non création gratuite. Transactions idempotentes. Métiers : production, maintenance, soin, recherche, transport, commerce, diplomatie, sécurité, artisanat ; disponibilité selon culture. Horaires locaux, jours de repos, déplacements et événements. Réputation par faction, individu et territoire ; distinguer diplomatie et honneur. Pas de transfert automatique entre modes autonomes. Simulation distante agrégée, événements déterministes ; proximité individuelle avec hystérésis 150/220 m native pour The Isles, autres mondes calibrés. Budget initial proposé 36 actifs pour compatibilité, puis benchmark 72/144 ; ne pas promettre ces performances. Aucun tick hors écran ne doit supprimer un PNJ nommé ou modifier une quête protégée sans événement explicite.

## Prototype
Calder : quartier civil, commerces, port et transports natifs, jour/nuit, alerte et retour au repaire. Puis un établissement Yautja natif avec forge et chenil, puis une colonie extraterrestre originale clairement étiquetée. Amengi et Arcturiens après audit primaire. Captures comparatives multi-angle, profils CPU/GPU, sauvegarde et reprise.

## Acceptation
- CIV-01 identités stables et continuités séparées.
- CIV-02 import des paramètres natifs sans écrasement.
- CIV-03 déterminisme seed/version.
- CIV-04 bâtiments et accès cohérents avec morphologie.
- CIV-05 horaires jour/nuit et trajets réalisables.
- CIV-06 conservation des effectifs lors des transitions LOD.
- CIV-07 ressources non négatives et transactions uniques.
- CIV-08 civils et mineurs protégés, honneur natif préservé.
- CIV-09 alerte et renforts conformes aux services disponibles.
- CIV-10 diplomatie indépendante de l'espèce.
- CIV-11 persistance des PNJ nommés et quêtes.
- CIV-12 sources par propriété et inconnues explicites.
- CIV-13 benchmark et dégradation progressive.
- CIV-14 tests de sauvegarde, migration, retour et non-régression.

## Limites
Aucun code, modèle ou test runtime produit. Excel non inspecté directement. Les sources primaires des espèces rares et les registres de colonies restent à auditer. Les contrats et budgets sont des propositions. Suite V4.4 : langues, communication, traduction et vocalisations extraterrestres.

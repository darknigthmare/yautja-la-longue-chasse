# SPEE V4.7 — Colonisation et expansion
Statut : spécification, aucun code exécuté. Sources épinglées : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189, docs/clan-war-planets-v96.md.

## Existant et limites
30 théâtres (16 classiques, 14 exotiques), chacun 6 régions et 36 territoires. Korthas garde ses routes historiques ; 29 graphes supplémentaires. V97 conserve les graphes, archives et objectifs. Les régions administratives ne sont pas les continents physiques (2 à 6). Dix familles de surfaces : eau, acide, glace, sable, lave, saumure, radiations, cristaux, spores, brume. Les surfaces non jouables ne deviennent pas des territoires. Domination native : 36 sites intacts et ravitaillés, garnison apte dans chaque région, deux fins de tour avec entretien payé. Archives locales indépendantes, hors campagne et cloud. Aucun transfert de matériel, XP ou combattants. Nivalis distinct de Nivalis-K/C ; Thalassa distinct de Thalassa-8. Les 30 mondes sont originaux, non canoniques.

## Architecture proposée
Créer un domaine campaign-colonies séparé des exercices, derrière feature flag. Réutiliser la géométrie uniquement via références immuables et correspondances explicitement validées. Aucun rapprochement par nom. Une colonie est un établissement, un territoire une juridiction, une réserve un droit d'accès ; ne pas confondre. Les droits de passage, de chasse, de propriété et de contrôle sont indépendants. Les habitants neutres ne deviennent pas des cibles par changement de drapeau.

```ts
type Colony = { id: string; worldKey: string; settlementId: string; factionId: string; stage: 'survey'|'outpost'|'settled'|'abandoned'; population: number; revision: number };
type TerritoryClaim = { id: string; worldKey: string; regionId: string; factionId: string; rights: ('access'|'hunt'|'build'|'admin')[]; status: 'proposed'|'active'|'disputed'|'revoked' };
type SupplyRoute = { id: string; from: string; to: string; capacityPerTick: number; status: 'open'|'blocked'; revision: number };
```
Contrats candidats, à adapter aux types natifs. Identifiants stables, provenance par champ, transactions idempotentes et journal des événements. Les colonies nommées du lore sont protégées par continuité et époque ; les extensions originales sont étiquetées.

## Boucle de jeu
Reconnaissance orbitale → analyse du milieu → autorisation de la faction → choix du site → balise → livraison des modules → énergie et habitat → personnel → ravitaillement → développement ou évacuation. Les réserves Yautja privilégient l'équilibre écologique et les règles d'honneur. Les humains ont des besoins de vie et de transport ; les Ingénieurs et Amengi n'obtiennent pas de capacités inventées présentées comme canon. Les ruches xénomorphes ont une logique biologique distincte, pas une économie humaine. River Ghosts et Arcturiens : capacités et organisation inconnues restent inconnues.

## Modules et simulation
Habitat, énergie, eau, atmosphère, stockage, atelier, infirmerie, chenil, hangar, communication, défense, recherche, quarantaine. Préconditions par biome, pente, accès, pression, ressources et droits. Les modules ont des sockets, collisions et variantes par morphologie. Budget distant agrégé : stock suivant = stock courant + production + livraisons - consommation - pertes, borné à zéro ; pénurie explicite, pas de création de ressources. Les convois ont un ID et un état de livraison unique. Simulation par ticks déterministes, cadence candidate 1 heure de jeu distante, sans progression hors ligne par défaut. Les acteurs proches sont matérialisés depuis les cohortes sans duplication. Les conflits produisent des événements et non des changements de sauvegarde RTS. Les infestations sont des états biologiques fictionnels localisés ; quarantaine, évacuation et récupération possibles. Les bâtiments persistants sont des deltas de terrain, avec invalidation navigation/collision. Pas de modification destructive de lieux réels protégés.

## Prototype
Après le vertical slice The Isles : avant-poste original sur une zone autorisée de réserve, sans modifier la mission native. Construire une balise et un habitat, livrer une cargaison, simuler une pénurie, évacuer, recharger et vérifier l'absence de doublons. Comparer les archives RTS avant/après. Puis ajouter un établissement habité et une station orbitale. Les 30 théâtres RTS restent accessibles sans SPEE.

## Acceptation (ouverte)
| ID | Critère |
|---|---|
| COL-01 | 30 archives RTS inchangées |
| COL-02 | 1080 territoires natifs conservés |
| COL-03 | Aucune fusion par homonymie |
| COL-04 | Droits d'accès distincts du contrôle |
| COL-05 | Site valide géologie et hydrologie |
| COL-06 | Modules compatibles avec morphologie |
| COL-07 | Conservation des ressources |
| COL-08 | Livraison idempotente |
| COL-09 | Pénurie et évacuation cohérentes |
| COL-10 | Cohortes sans duplication |
| COL-11 | Continuités et époque respectées |
| COL-12 | Civils non automatiquement hostiles |
| COL-13 | Reprise après interruption |
| COL-14 | Tests natifs et captures réelles |

Tests natifs à lancer : node --test tests/clan-war-coastlines-v97.test.mjs tests/clan-war-planets-v96.test.mjs tests/clan-war-planets-engine-v96.test.mjs tests/clan-war-atlas-ui-v96.test.mjs tests/clan-war-planet-archive-boundaries-v96.test.mjs ; npm run typecheck ; npm run lint ; npm run build. Parcours navigateur scripts/qa-clan-war-planets-v96.mjs et scripts/qa-clan-fence-browser-v94.mjs. Non exécutés ici. Excel non inspecté directement. Prochaine V4.8 : simulation galactique persistante.

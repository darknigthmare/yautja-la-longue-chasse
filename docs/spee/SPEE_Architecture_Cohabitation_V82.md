# V8.2 — Architecture et cohabitation obligatoire
18 décembre 2026 — spécification, non implémentée.

## Décision utilisateur prioritaire
Les deux moteurs cohabitent. Le moteur actuel reste accessible et demeure le choix par défaut au lancement initial. Aucun remplacement, suppression, migration destructive, basculement automatique ou retrait de fonctionnalité sans autorisation explicite. Cette décision prévaut sur toute formulation antérieure de migration. La coexistence n'a pas de date de fin imposée.

## Références contrôlées
- Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`.
- Jeu : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.
- package.json : Three.js 0.186.1, Next.js 16.3.5 ; scripts build, lint, typecheck, qa, qa:release, build:desktop, qa:desktop, build:production, qa:production. Déclarations inspectées, tests non exécutés.

## Arborescence candidate (à comparer au dépôt avant création)
```text
app/game/spee/
  index.ts                 # façade publique
  core/                    # horloge, cycle de vie, erreurs
  contracts/               # identités, unités, schémas versionnés
  adapters/legacy/         # lecture contrôlée du jeu existant
  adapters/base/           # snapshot documentaire épinglé
  adapters/save/           # copie et transactions explicites
  universe/                # corps et référentiels
  terrain/                 # tuiles, relief, collisions
  streaming/               # cache, priorités, annulation
  renderer/                # Three.js, ressources GPU
  physics/                 # simulation indépendante du rendu
  vehicles/                # vol, sièges, intérieurs
  characters/              # rigs et locomotion
  simulation/              # agents et événements
  ui/                      # HUD, sélection, diagnostics
  persistence/             # sauvegardes SPEE isolées
  diagnostics/             # métriques, traces
public/game/spee/          # assets dédiés, pas de copie aveugle
 tests/spee/               # tests unitaires et intégration
```
Les chemins sont proposés, pas des fichiers existants. Réutiliser les modules natifs compatibles via adaptateurs, sans imports circulaires. Le noyau et les contrats ne dépendent ni de React ni de Three.js. Le rendu ne modifie pas les données métier directement. Le mode historique ne doit jamais importer le renderer SPEE au démarrage.

## Cycle de vie
Menu commun → sélection explicite → chargement dynamique SPEE → validation des capacités → session isolée → checkpoint SPEE → arrêt des workers, entrées, audio et GPU → retour menu → mode historique. Si WebGL indisponible ou erreur, retour sûr au menu ; aucune écriture dans la sauvegarde historique. Une seule boucle de rendu active. Les données documentaires communes sont en lecture seule. La progression commune est un objectif ultérieur via transactions validées ; aucune synchronisation automatique au premier lot.

## Contrat candidat
```ts
type EngineMode = 'legacy' | 'spee';
interface EngineSession {
  start(signal: AbortSignal): Promise<void>;
  checkpoint(): Promise<void>;
  dispose(): Promise<void>;
}
```
Le coordinateur sérialise les transitions, annule un démarrage obsolète, libère les ressources même après erreur et ne démarre le second moteur qu'après arrêt confirmé du premier. En cas d'échec de checkpoint, proposer réessai ou abandon explicite de la session expérimentale. Le flag SPEE est désactivable indépendamment de la sauvegarde historique.

## Ordre de réalisation
A : audit arbre, branches, Excel, sauvegardes et tests de référence. B : menu et façade sans renderer. C : session isolée et scène technique minimale. D : adaptateurs lecture seule et identité commune. E : prototype Verdant. F : transfert optionnel sur copie, seulement après validation des contrats et autorisation. Aucun lot ne retire le moteur actuel.

## Critères ouverts
- COH-01 — Mode historique par défaut et accessible : ouvert, preuve à produire.
- COH-02 — SPEE facultatif et désactivable : ouvert, preuve à produire.
- COH-03 — Aucun fichier historique supprimé : ouvert, preuve à produire.
- COH-04 — Aucune écriture historique par SPEE initial : ouvert, preuve à produire.
- COH-05 — PIT et RTS inchangés : ouvert, preuve à produire.
- COH-06 — Chargement dynamique du renderer : ouvert, preuve à produire.
- COH-07 — Une seule boucle active : ouvert, preuve à produire.
- COH-08 — Libération GPU et workers : ouvert, preuve à produire.
- COH-09 — Entrées clavier/manette/tactile sans conflit : ouvert, preuve à produire.
- COH-10 — Audio arrêté au changement : ouvert, preuve à produire.
- COH-11 — Retour menu après erreur de démarrage : ouvert, preuve à produire.
- COH-12 — Identités stables et snapshot Base épinglé : ouvert, preuve à produire.
- COH-13 — Sauvegardes distinctes et exportables : ouvert, preuve à produire.
- COH-14 — Tests de non-régression avant/après : ouvert, preuve à produire.
- COH-15 — Autorisation explicite avant tout remplacement : ouvert, preuve à produire.

## Limites
Excel non inspecté, inventaire physique et arbre complet non contrôlés, aucun test ni capture ingame SPEE. Aucun code GitHub modifié. Choix du mode historique par défaut et isolation initiale proposés pour satisfaire la cohabitation.

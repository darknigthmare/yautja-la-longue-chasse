# SPEE V3.8 — Interopérabilité des perspectives

Statut : spécification, non implémentée. Sources consultées le 17 décembre 2026 : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. package.json : test:space:v7 à v14, test:space-map:v4 et v14. Leur présence ne prouve pas leur réussite. PR350 : raccords du voyage et personnalisation encore séparés. Excel 47 feuilles non inspecté.

## Architecture
Le domaine campagne existant reste autorité pour inventaire, honneur, quêtes, santé, énergie et compagnons. Les moteurs sont des adaptateurs, pas des copies de sauvegarde. The PIT et RTS gardent leurs domaines propres ; transfert de récompenses uniquement si règle explicite existante. Yautja Base fournit identité documentaire et provenance, pas statistiques runtime. Aucune migration destructive.

| Mode | Représentation | Raccord |
|---|---|---|
| Latéral | sprites natifs indépendants | campagne |
| FPS | bras, armes et HUD dédiés | avatar campagne |
| TPS | corps complet, caméra et collisions | avatar campagne |
| Top-down | sprites ou modèles dédiés | selon domaine |
| 2.5D | profondeur et occultation | scène native |
| SPEE | terrain sphérique et repères locaux | adaptateur campagne |
| PIT | sprites combat et hitboxes spécifiques | domaine isolé |
| RTS | unités, cohortes et objectifs | domaine isolé |

## Contrats candidats
```ts
type ViewMode = 'side'|'fps'|'tps'|'top'|'2.5d'|'spee'|'pit'|'rts';
interface RepresentationKey { entityId:string; morphologyId:string; equipmentId:string; view:ViewMode; variantId:string; revision:string }
interface TransferReceipt { id:string; source:string; target:string; worldKey:string; saveRevision:number; phase:'prepared'|'committed'|'arrived'|'finalized' }
```
Le résolveur recherche une représentation exacte puis une compatibilité explicitement validée. Un proxy de développement est signalé, jamais déclaré fidèle. Les couleurs, matériaux, dommages et pièces équipées viennent de l'état logique commun. Les sprites 2D ne sont pas obtenus par rotation d'un sprite latéral ; chaque vue possède ses pivots et références. Les animations FPS et TPS partagent les événements sémantiques (contact, consommation, récupération), pas nécessairement les durées ni les courbes.

## Transition transactionnelle
1. Vérifier autorisation, destination, morphologie, ressources et état de mission.
2. Précharger collision, navigation, caméra, représentation et audio ; conserver source active.
3. Capturer révision et reçu idempotent ; verrouiller écritures concurrentes.
4. Convertir position via portail stable, orientation locale et vitesse si applicable ; jamais déduire une altitude d'un pixel 2D.
5. Publier arrivée atomique, reprendre simulation, libérer source après confirmation.
6. Si échec avant commit, retour source intact ; après commit, reprise depuis reçu sans double récompense.

## Contrôles
Entrées clavier/manette/tactile remappées par contexte ; aucune touche de combat ne doit déclencher un menu lors du changement. Caméra FPS/TPS : préserver cible, orientation, occlusion, état biomask, visée et animation. Les scènes 2D et 3D peuvent avoir une géométrie différente mais les portails, objectifs et identités doivent correspondre. Les objets déposés, compagnons et états de masque restent persistants. Les simulations distantes utilisent cohortes et horloge commune ; pas de double tick. Les modes isolés ne peuvent modifier directement la campagne.

## Matrice d'acceptation (à exécuter)
| ID | Critère |
|---|---|
| INT-01 | Audit des routes, saves et tests natifs avant modification |
| INT-02 | Identité Jungle Hunter stable dans toutes les vues |
| INT-03 | Couleur et équipement identiques sémantiquement |
| INT-04 | Super Predator : adaptation morphologique validée |
| INT-05 | Biomask retiré, posé, récupéré sans duplication |
| INT-06 | Santé, énergie et munitions conservées |
| INT-07 | Compagnon et monture transférés ou refus explicite |
| INT-08 | Portail aller-retour sans perte de position logique |
| INT-09 | Échec streaming : source intacte |
| INT-10 | Rechargement à chaque phase du reçu |
| INT-11 | Récompense idempotente et domaine PIT/RTS isolé |
| INT-12 | FPS/TPS : visée, HUD, collisions et entrées cohérents |
| INT-13 | Tests natifs espace v7–v14 et carte v4/v14 sans régression |
| INT-14 | Comparaison visuelle multi-vues à échelle et perspective correctes |
| INT-15 | Mesures CPU/GPU/mémoire et absence de double simulation |

Prototype : Jungle Hunter dans le vaisseau natif, transfert vers SPEE, arrivée Verdant (The Isles), FPS/TPS, retour au vaisseau puis scène latérale. Vérifier sauvegarde avant/après, échec de chargement, retour F8 en dev sans mutation campagne. Les coordonnées exactes, schémas de sauvegarde, assets et budgets restent à auditer. Aucun code ni test exécuté dans cette passe.

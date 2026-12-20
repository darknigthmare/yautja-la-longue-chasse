# SPEE V2.5 — Réseaux de transport et circulation
Statut : spécification candidate, non implémentée. 17 décembre 2026.
Commits retournés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun audit nouveau du contenu des fichiers.

## Architecture
Graphe multimodal hiérarchique : planète, région, quartier, segment. Séparer topologie logique, géométrie 3D, collision et rendu. Les intersections à niveaux différents ne sont pas connectées sans liaison explicite. Les frontières de tuiles partagent des IDs de portails stables. Coordonnées WGS84/ECEF sur Terre, ENU local pour les véhicules. Sur les mondes fictifs, référentiel planétaire propre. Routes maritimes et aériennes utilisent des graphes distincts et des transferts explicites.

## Sources et provenance
OSM, IGN, Overture et archives historiques sont des candidats ; contrôler licence, attribution, millésime et redistribution avant import. Conserver source, version, confiance et statut mesuré/estimé/original par segment. Ne pas inventer une route réelle manquante sans l'identifier comme approximation. Ne pas importer de données privées ni de plans sensibles. Les infrastructures fictives de The Isles sont une couche indépendante. Ne pas confondre les époques historiques.

## Contrats candidats TypeScript
```ts
type Mode = 'walk'|'mount'|'road'|'rail'|'sea'|'air'|'predkour';
interface TransportNode { id:string; worldKey:string; positionECEF:readonly [number,number,number]; level:number; }
interface TransportEdge { id:string; from:string; to:string; modes:readonly Mode[]; lengthM:number; speedMps:number; sourceRef:string; revision:number; oneWay:boolean; }
interface RouteRequest { worldKey:string; from:string; to:string; modes:readonly Mode[]; graphRevision:number; }
interface TrafficCohort { id:string; edgeId:string; count:number; progress01:number; gameTimeMs:number; }
```
Les types WorldKey et Pose déjà proposés restent autoritaires ; remplacer les chaînes simplifiées ci-dessus par leurs types partagés lors de l'intégration. Arêtes dirigées, vitesse strictement positive, longueur non négative, références valides. Une arête bidirectionnelle doit avoir une représentation inverse explicite ou une règle de parcours unique.

## Géométrie et navigation
Échantillonner le relief puis construire profils de chaussée et raccordements. Les ponts et tunnels utilisent leur propre altitude, sans coller au sol. Les voies ferrées imposent des rayons et pentes adaptés au véhicule fictif. Navigation hiérarchique A* avec coût temps, contraintes de mode et accessibilité ; heuristique admissible distance/vitesse maximale. Si données absentes, annoncer trajet indisponible ou utiliser une route fictive explicitement marquée. Les chemins naturels et Predkour sont distincts du réseau routier ; vérifier les points d'attache et les gabarits.

## Simulation de circulation
Près du joueur : véhicules individuels, feux, priorité, arrêt, stationnement et animations. À distance : cohortes agrégées avec conservation des effectifs, destinations et temps. Promouvoir/démouvoir sans duplication ; préserver les agents nommés. Événements météo et travaux fictifs modifient les coûts ou ferment les segments. Recalculer les itinéraires affectés uniquement. Ne pas simuler de trafic réel en direct par défaut. Les transports publics fictifs suivent des horaires en temps de jeu. Aucun calcul de trafic ne dépend de la caméra.

## Transitions et persistance
Embarquement et débarquement via transaction idempotente ; un personnage ne peut occuper deux véhicules. Conserver véhicule, équipage, cargaison, position, état et propriétaire. Les fermetures et réparations sont des deltas versionnés, non des mutations du jeu de données source. Sauvegarder les cohortes et le graphe de référence ; migration explicite si une arête disparaît. Réutiliser les IDs et systèmes de véhicules existants après audit.

## Streaming et budgets candidats
Précharger les corridors selon vitesse, latence et embranchements probables. À 28 000 km/h et 15 s, portée théorique 116,67 km ; charger d'abord relief et topologie grossière, puis détails proches. Les graphes peuvent être chargés sans meshes. Workers pour import et calcul de route ; annulation des demandes obsolètes. Mesurer temps de calcul p95, mémoire, nombre d'agents, pertes de trames. Pas de garantie de performance avant benchmark.

## Lots et critères d'acceptation
- TRN-01 — Audit : Inventaire des graphes et véhicules existants, sans doublons.
- TRN-02 — Import : Provenance et licence pour chaque source.
- TRN-03 — Topologie : Aucune connexion erronée entre pont et route inférieure.
- TRN-04 — Géométrie : Raccordements continus aux limites des tuiles.
- TRN-05 — Routage : Itinéraire valide par mode ou erreur explicite.
- TRN-06 — Circulation : Respect des règles fictives et absence de duplication.
- TRN-07 — Transport public : Horaires cohérents avec le temps de jeu.
- TRN-08 — Montures et Predkour : Passages validés pour deux morphologies.
- TRN-09 — Mer et air : Transferts multimodaux transactionnels.
- TRN-10 — Simulation distante : Conservation des effectifs et identités.
- TRN-11 — Persistance : Rechargement des fermetures et véhicules sans duplication.
- TRN-12 — Streaming : Test de traversée rapide et reprise après interruption.
- TRN-13 — QA : Parcours complet The Isles, puis comparaison géographique autorisée.

## Prototype prioritaire
Archipel fictif The Isles : port, village, route côtière, pont, sentier forestier, réseau Predkour, aire d'atterrissage. Tester à pied, monture, rover, bateau et vaisseau ; changer de mode, sauvegarder et reprendre. Tester une fermeture fictive et le recalcul d'itinéraire. Captures et traces runtime requises avant validation.

## Risques et décisions ouvertes
Licences, couverture géographique, intégration Excel, ébauche Terre, moteur graphique et budgets restent ouverts. Aucun code ni test runtime exécuté. Les références externes sont des inspirations, pas des preuves de fidélité. Prochaine passe V2.6 : destruction et modifications persistantes.

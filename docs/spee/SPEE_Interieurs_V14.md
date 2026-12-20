# SPEE V1.4 — Intérieurs visitables

Statut : spécification candidate, 17 décembre 2026. Aucun runtime modifié.

## Principes
Un bâtiment extérieur et son intérieur partagent un buildingId stable, une enveloppe métrique et un référentiel local. Les intérieurs privés terrestres sont fictifs, sans import de plans privés ni de réseaux de sécurité réels. Les lieux de fiction documentés utilisent des références licenciées vérifiées ; les portions inconnues sont étiquetées originales. Réutiliser les pipelines ship-interior V21/V22 et leurs audits après inspection, sans présumer leur compatibilité 3D.

## Génération
1. Normaliser empreinte, altitude, orientation, hauteur et ouvertures avec provenance. Les ouvertures non documentées sont estimées.
2. Déduire les volumes utiles après épaisseur des murs, planchers et toiture. Découper les niveaux selon le profil architectural et l'époque.
3. Choisir un programme fonctionnel : habitation, commerce, hôtel, atelier, usine fictive, musée, gare, temple, grotte, station, vaisseau, forge Yautja, ruche. Chaque programme définit des pièces obligatoires, facultatives et incompatibles.
4. Générer un graphe de pièces puis placer volumes, portes, escaliers et ascenseurs. Vérifier connexité, absence de chevauchement, dégagement vertical et correspondance des ouvertures avec l'enveloppe. Si échec, utiliser un gabarit simple validé ou déclarer le bâtiment non visitable.
5. Meubler par zones fonctionnelles, sans bloquer les chemins. Générer éclairage, matériaux, acoustique, ventilation fictive et états interactifs. Les installations techniques ne reproduisent pas les plans sensibles du monde réel.
6. Générer navmesh par morphologie et capacités. Un passage trop étroit est inaccessible ; ne pas réduire artificiellement le personnage. Les bâtiments Yautja utilisent des dimensions adaptées à leurs occupants.
7. Charger les cellules proches des portails et conserver une représentation extérieure indépendante. Ne jamais ouvrir un portail vers une cellule sans collision prête.

## Contrats candidats
```ts
type InteriorKey = { worldKey: string; buildingId: string; layoutVersion: number; seed: string };
type Room = { id: string; floor: number; purpose: string; polygonLocalM: readonly [number, number][]; heightM: number };
type Portal = { id: string; from: string; to: string; widthM: number; heightM: number; state: 'open'|'closed'|'blocked'; kind: 'door'|'stairs'|'lift'|'exterior' };
type InteriorDelta = { key: InteriorKey; entityId: string; revision: number; state: unknown };
```
Valider unités, valeurs finies, références, unicité et schéma de state à l'exécution. Identifiants dérivés de la graine et de clés sémantiques stables, jamais de l'ordre de chargement. Les plans déjà visités restent épinglés à leur version ; migration explicite avec sauvegarde préalable.

## Gameplay et rendu
Portes animées, ascenseurs avec position persistante, escaliers continus, mobilier interactif, fenêtres cohérentes avec la façade, lumière extérieure issue de l'horloge existante, réverbération par pièce et occlusion audio. La coupure électrique d'une installation fictive affecte uniquement ses circuits simulés ; prévoir éclairage de secours et sortie accessible. Les visions biomask lisent les matériaux et sources thermiques du monde, sans révéler arbitrairement tout l'intérieur. Les dégâts et objets déplacés sont des deltas ; les objets purement décoratifs peuvent être régénérés.

## Streaming et performances
Graphe de portails pour visibilité et préchargement ; cellules par étage ou groupe de pièces, priorités selon distance et mouvement. Conserver une cellule de retour, limiter les requêtes concurrentes, annuler les tâches obsolètes. Les PNJ distants utilisent des horaires agrégés ; matérialiser une identité une seule fois. Les intérieurs non chargés restent opaques ou affichent un proxy cohérent. Budgets à mesurer, pas de promesse de FPS.

## Recettes de production
| ID | Travail | Acceptation |
|---|---|---|
| INT-01 | Audit V21/V22 et Excel | Inventaire des contrats et assets réutilisables, preuves par chemin et SHA |
| INT-02 | Enveloppe métrique | Aucun volume hors empreinte ni toiture |
| INT-03 | Graphe fonctionnel | Pièces requises accessibles selon programme |
| INT-04 | Étages et portails | Escaliers, ascenseurs et portes raccordés sans collision incohérente |
| INT-05 | Façades | Fenêtres et entrées concordent avec intérieur |
| INT-06 | Mobilier | Aucun blocage des chemins obligatoires |
| INT-07 | Morphologies | Tests Jungle Hunter et Super Predator, dégagements vérifiés |
| INT-08 | Éclairage et audio | Jour/nuit, occlusion et états électriques cohérents |
| INT-09 | Streaming | Aller-retour sans chute dans le vide, réseau interrompu testé |
| INT-10 | Persistance | Objets et portes restaurés sans duplication |
| INT-11 | Époques et espèces | Profils distincts, provenance visible |
| INT-12 | QA | Captures 16:9 et vidéo du parcours extérieur-intérieur-toit, mesures et régressions |

## Prototype
Bâtiment fictif côtier à The Isles : deux niveaux, escalier, toiture accessible, mobilier et porte persistante. Ajouter une forge Yautja et un compartiment de vaisseau comme tests de réutilisation. Vérifier sortie et retour après sauvegarde, puis changer de morphologie. Références ergonomiques : Cyberpunk 2077, Hitman, Alien Isolation, Star Citizen ; aucune capture SPEE ni certification 1:1 disponible.

## Traçabilité
Commits retournés : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Audit complet des fichiers, Excel, licences et runtime encore ouvert.

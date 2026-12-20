# SPEE V2.6 — Destruction et modifications persistantes
17 décembre 2026 — spécification candidate, non implémentée.

## 1. Périmètre et autorité
Conserver le terrain géographique de référence immuable. Les modifications jouables sont des couches locales versionnées, réservées aux espaces fictifs autorisés. Les lieux réels protégés ne reçoivent pas de simulation de vulnérabilité. Les données de campagne restent sous autorité du jeu existant. Réutiliser les contrats WorldKey et EntityState de V0.13, les tuiles V2.1 et les collisions V2.3. Les références Teardown, Battlefield 4, No Man’s Sky et Far Cry 2 sont des inspirations techniques, pas des assets à copier. Les stalactites et équipements de Badlands exigent une vérification des références avant certification 1:1.

## 2. Modèle de destruction hybride
- Décor non interactif : aucun état physique supplémentaire.
- Objet interactif : états intact, marqué, endommagé, détruit, réparé.
- Objet modulaire : composants identifiés, variantes visuelles et colliders préfabriqués.
- Terrain fictif : delta local de hauteur pour relief simple ; volumes SDF limités pour grottes, jamais voxelisation intégrale de la planète.
- Débris proches : rigid bodies temporaires, pool borné ; débris importants convertis en objets persistants.
- Structures organiques : croissance et régression selon simulation écologique, sans modifier la continuité canonique.

## 3. Contrats candidats
```ts
type DamageState = 'intact'|'marked'|'damaged'|'destroyed'|'repaired';
interface WorldMutation {
  eventId: string; worldKey: WorldKey; entityId: string;
  expectedRevision: number; tick: number;
  kind: 'damage'|'repair'|'move'|'terrainPatch'|'regrowth';
  payload: unknown; schemaVersion: number;
}
interface DestructibleComponent {
  id: string; assetId: string; state: DamageState;
  revision: number; integrity01: number;
  collisionVariantId: string; visualVariantId: string;
}
```
Payload validé par union discriminée au runtime avant application. Identifiants stables, intégrité bornée, événements uniques et révision monotone. Les opérations incompatibles avec la politique du monde sont rejetées. Les types sont des esquisses, pas du code compilé.

## 4. Transaction et reconstruction
1. Vérifier autorité, WorldKey, révision, politique de zone et validité des données.
2. Calculer le nouvel état sans modifier les ressources de base.
3. Écrire événement et état dans une transaction atomique ; répétition du même eventId sans effet supplémentaire.
4. Publier les invalidations du rendu, des collisions, de la navigation et de l'acoustique.
5. Reconstruire les ressources en tâche asynchrone ; conserver un collider sûr jusqu'au remplacement atomique.
6. Sauvegarder un snapshot compact et journal résiduel. Ne supprimer le journal qu'après validation du snapshot et possibilité de reprise.

## 5. Streaming et tuiles
Les patches traversant une frontière de tuile utilisent une identité commune et un index spatial multi-tuile. Une seule autorité applique le changement. Les bords partagent les mêmes échantillons de hauteur. LOD éloigné reconstruit une représentation simplifiée à partir du même état. Les travaux obsolètes sont annulés par revision token. En cas de manque mémoire, supprimer d'abord les effets temporaires, jamais les modifications durables.

## 6. Évolution et réparation
Distinguer réparation manuelle, maintenance PNJ, repousse biologique et reconstruction narrative. Toute évolution dépend du temps de jeu sauvegardé, sans progression hors ligne par défaut. Les règles de restauration sont explicites par type et monde. Un objet unique détruit ne réapparaît pas sans événement de restauration autorisé. Les épaves et trophées persistants ne sont pas assimilés aux particules. Les missions revalident les objectifs si une modification rend un chemin inaccessible ; proposer une alternative fictive, jamais une récompense automatique.

## 7. Budgets candidats
Prototype desktop : 128 corps de débris actifs maximum, 16 reconstructions locales en attente, budget de publication main thread 2 ms/image ; ajuster après profilage. Limiter les patches par région et taille sérialisée ; avertir avant quota, compacter, permettre export. Ne pas supprimer silencieusement les modifications du joueur. Les effets visuels peuvent être dégradés indépendamment de la collision et de la sauvegarde.

## 8. Matrice de livraison
| ID | Lot | Critère d’acceptation |
|---|---|---|
| DST-01 | Audit | Identifier les systèmes existants et leurs propriétaires |
| DST-02 | Politique des zones | Les zones protégées refusent les mutations |
| DST-03 | États modulaires | Rendu et collider reflètent la même révision |
| DST-04 | Débris | Pool borné, aucun objet important perdu |
| DST-05 | Terrain local | Patch cohérent aux frontières de tuiles |
| DST-06 | Transactions | Rejouer un événement ne duplique pas ses effets |
| DST-07 | Navigation | Graphe invalidé et recalculé après changement |
| DST-08 | Évolution | Repousse et réparation reproductibles au même tick |
| DST-09 | Équipements | Identité et état conservés entre perspectives |
| DST-10 | Sauvegarde | Retour sur planète après rechargement identique |
| DST-11 | Migration | Ancienne sauvegarde lisible sans perte |
| DST-12 | Performance | Mesures p95, mémoire et files de travail consignées |
| DST-13 | QA ingame | Captures avant/après, départ et retour, tests de régression |

## 9. Prototype
Zone fictive The Isles : arbre, mobilier, roche, stalactite et bâtiment modulaire. Modifier des objets, quitter la zone, changer de perspective, revenir, sauvegarder puis recharger. Vérifier états, collisions, navigation, absence de doublons et réparation. Tester une interruption pendant la transaction et une limite de quota. Aucun test exécuté à cette étape.

## 10. Traçabilité
Commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Aucun nouveau fichier source inspecté cette passe. Excel, inventaire réel des destructibles, références 1:1 et budgets restent à valider. Prochaine passe V2.7 audio spatial et acoustique.

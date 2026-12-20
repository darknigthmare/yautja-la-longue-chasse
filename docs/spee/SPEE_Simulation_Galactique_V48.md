# SPEE V4.8 — Simulation galactique persistante

Statut : spécification proposée, non implémentée. Sources vérifiées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Fichier natif app/game/systems/planetaryOrbitV1.ts : projection absolue depuis elapsedGameMs, parent orbital, validation des cycles et doublons, saisons héritées par satellites, unités cartographiques normalisées. Ne pas les convertir implicitement en mètres. Préserver planetaryClockV1 et ses limites. Documentation clan-war-planets-v96.md : 30 archives stratégiques isolées, aucun transfert automatique vers campagne.

## Architecture
Un seul temps de campagne monotone, sans progression hors connexion par défaut. Les horloges des exercices restent séparées. Simulation analytique des orbites, événements discrets pour les flottes et cohortes, simulation locale détaillée seulement près du joueur. Aucun calcul individuel de tous les habitants. Les identités et événements écrits restent stables à travers les changements de LOD.

| Niveau | Résolution proposée | Fréquence candidate |
|---|---|---|
| Local | Individus, collisions, navigation | 60 Hz physique, IA 5–10 Hz |
| Régional | Cohortes, stocks, trajets | 1–2 Hz |
| Système | Flottes, ports, marchés | événements ou minute de jeu |
| Galaxie | Flux, diplomatie, territoires | heure de jeu ou événement |

Ces budgets sont des hypothèses à mesurer. Une file prioritaire ordonnée par (gameTime, priorité, eventId) traite les événements dus par tranches bornées. Ne pas sauter les événements critiques ; retarder les tâches non critiques et afficher le retard. Générateur pseudo-aléatoire déterministe par domaine et événement. Les événements récurrents sont agrégés uniquement si leur résultat est équivalent et ne masque pas un événement narratif.

## Contrats candidats
```ts
type GalaxyEvent = { id: string; domain: string; atGameMs: number; priority: number; kind: string; entityIds: string[]; seed: string; revision: number };
type FleetState = { id: string; factionId: string; routeId: string; departureGameMs: number; arrivalGameMs: number; cargoLedgerId: string; status: 'docked'|'transit'|'delayed'|'arrived' };
type SystemAggregate = { systemId: string; populationByCohort: Record<string,number>; stockByResource: Record<string,number>; revision: number; lastGameMs: number };
```
Chaque événement possède un journal de transaction et un identifiant d'idempotence. Une livraison débite le départ, réserve le fret en transit et crédite une seule fois la destination. Les pertes sont des écritures explicites. Une flotte ne se matérialise localement qu'après réservation de son identité ; au départ elle restitue son état au registre. Sauvegarder file, curseur, révisions et seed. Reprise après interruption sans double récompense ni double fret.

## Factions et événements
Clans Yautja : patrouilles, mandats, expéditions, réserves, rivalités. Humains : transport, colonies, recherche. Xénomorphes : expansion biologique selon continuité et conditions locales. Ingénieurs, Amengi, Arcturiens, Drukathi, River Ghosts : capacités attestées uniquement ; inconnues explicites, extensions originales facultatives. Pas de flotte ou empire inventé présenté comme canon. Bad Blood et Enforcers suivent les règles natives. Événements : pénuries, détresse, arrivée de convois, découverte, fermeture de route, quarantaine, changement diplomatique, missions. Aucun civil transformé automatiquement en cible. Les événements scénarisés et sites protégés priment sur la génération.

## Interface et persistance
Carte galactique : couches de trafic, commerce, territoire, anomalies, historique et filtres de continuité. Distinction observation confirmée / information ancienne / inconnue. Les informations distantes ne sont pas omniscientes. Notifications regroupées, aucune interruption obligatoire du combat. Le mode RTS libre reste en lecture isolée ; aucune synchronisation d'état implicite. Adapter les IDs natifs, ne pas recréer les mondes portant des noms proches.

## Prototype
The Isles reste la première boucle espace-surface-espace. Ajouter une station fictive et deux flottes originales, une livraison et un retard déterministe pendant une chasse. Recharger à chaque phase ; vérifier bilan des stocks, identité, horloge et notification. Puis tester un deuxième système, une route interrompue, et une quarantaine fictive. Mesurer coût CPU, mémoire, taille du journal, temps de reprise et latence. Objectif expérimental : tranche de traitement 2 ms sur thread principal, tâches lourdes en worker ; à confirmer sur matériel cible.

## Critères ouverts
- GAL-01 : IDs natifs et continuités conservés.
- GAL-02 : horloge monotone et aucune progression hors connexion implicite.
- GAL-03 : projection orbitale native inchangée.
- GAL-04 : déterminisme à seed et temps identiques.
- GAL-05 : ordre stable des événements simultanés.
- GAL-06 : conservation du fret et stocks non négatifs.
- GAL-07 : livraison idempotente après interruption.
- GAL-08 : matérialisation sans duplication.
- GAL-09 : sauvegarde et reprise de file.
- GAL-10 : archives RTS isolées.
- GAL-11 : provenance des capacités de factions.
- GAL-12 : événements scénarisés protégés.
- GAL-13 : budget mesuré et retard observable.
- GAL-14 : captures ingame et non-régression native.

## Limites
Aucun code, test runtime, capture SPEE ni Excel inspecté dans cette passe. Les valeurs de fréquence et budgets sont des choix de conception à valider. Prochaine passe V4.9 : découvertes procédurales, anomalies et journal d'exploration.

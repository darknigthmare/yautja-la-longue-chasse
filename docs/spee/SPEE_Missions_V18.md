# SPEE V1.8 — Missions dynamiques
Statut : conception, non implémentée. Dépôts consultés le 17/12/2026 : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun nouveau commit retourné. Audit des missions et Excel à compléter.

## Principes
Réutiliser les MissionId existants et les contrats de progression. Ne pas modifier les campagnes scénarisées. Générer des instances originales distinctes, compatibles avec la continuité, le rang, les capacités et les ressources disponibles. Les chasses hostiles se déroulent dans des scénarios fictifs, sans reproduire les dispositifs de sécurité ou les occupants de lieux réels. Les références canoniques nécessitent œuvre, scène, continuité et preuve ; une inspiration ne devient pas canon.

## Catalogue initial
| Famille | Déclencheur | Objectif | Conséquence |
|---|---|---|---|
| Chasse | Mandat de clan | Contrat fictif | Trophée et réputation |
| Rite | Rang admissible | Épreuve scénarisée | Promotion conditionnelle |
| Enforcer | Mandat valide | Résoudre un conflit Bad Blood | Réputation de faction |
| Clan | Événement territorial | Défense ou négociation | Relation et contrôle |
| Reconnaissance | Monde accessible | Documenter une espèce | Codex |
| Ruines | Découverte | Relevé ou récupération | Archive |
| Épave | Signal fictif | Exploration ou secours | Ressources |
| Ruche | Incident fictif | Confinement ou évacuation | État régional |
| Biomask mémoire | Objet identifié | Reconstitution | Archive, quête de suite |
| Mentorat | Apprenti disponible | Épreuve adaptée | Expérience et loyauté |
| Compagnon | Besoin ou événement | Soins ou recherche | Relation |
| Artisanat | Demande de forge | Collecte | Matériaux |
| Diplomatie | Relation admissible | Accord | Alliance |
| Rare | Conditions écologiques | Observation exceptionnelle | Codex ou trophée |
| Campagne | Arc scénarisé | Étape narrative | Branche persistante |
| The Isles | Événement local fictif | Exploration ou contrat | État de l’archipel |

## Génération et validation
1. Échantillonner un snapshot immuable du monde et du temps de jeu. Sélectionner les templates par continuité, biome, accès, rang et disponibilité des assets. Ne jamais inventer un ID canonique.
2. Pondérer par nouveauté, intérêts du joueur, besoins de faction et événements ; exclure les signatures récemment proposées. RNG déterministe à graine versionnée.
3. Construire un graphe acyclique d’objectifs avec conditions, alternatives et sorties explicites. Vérifier navigation, capacités, ressources, compatibilité morphologique, météo et existence des destinations. Réserver les entités uniques lors de l’acceptation, pas lors de l’affichage.
4. Si impossible, rejeter avec diagnostic ; nombre d’essais borné (proposition 20), puis proposer un contrat authored valide ou aucun contrat. Ne jamais forcer un objectif impossible.
5. Enregistrer instance, version, graine, snapshot de paramètres et état. Les mises à jour du générateur ne réécrivent pas les missions acceptées.

## Contrats candidats TypeScript
```ts
type MissionState = 'offered'|'accepted'|'active'|'completed'|'failed'|'abandoned'|'expired';
interface ObjectiveSpec { id:string; kind:string; requires:readonly string[]; entityIds:readonly string[]; optional:boolean; }
interface MissionSpec { instanceId:string; templateId:string; templateVersion:number; seed:string; worldKey:string; continuityId:string; origin:'project-original'|'adaptation'; legacyMissionId?:string; objectiveGraph:readonly ObjectiveSpec[]; issuedGameMs:number; expiresGameMs?:number; rewardPolicyId:string; }
interface MissionProgress { instanceId:string; state:MissionState; completedObjectiveIds:readonly string[]; revision:number; appliedEventIds:readonly string[]; }
```
Types à adapter aux contrats existants, notamment WorldKey structuré. Ne pas utiliser les chaînes comme substitut à la validation de schéma. Les événements portent eventId, instanceId, revision et temps monotone. Les transitions sont validées par une machine d’état. Les objectifs facultatifs ne bloquent pas la conclusion. Une récompense est une transaction idempotente indexée par instance et politique ; le rechargement ne la duplique pas. Annulation libère les réservations ; expiration uniquement sur temps de jeu par défaut. Les missions scénarisées gardent leurs propres règles.

## Variété et conséquences
Signature = famille + biome + structure du graphe + rôle des participants + type de résolution. Historique glissant configurable ; éviter répétitions exactes, proposer plusieurs familles et permettre refus sans pénalité par défaut. Les arcs de clan et événements régionaux ont budgets et délais ; pas de croissance illimitée. Les conséquences passent par les services autoritaires de réputation, inventaire et monde ; jamais de modification directe depuis le HUD. Les choix diplomatiques et d’observation peuvent réussir sans combat. Honneur selon code, contexte et continuité, pas selon simple nombre de victimes. Les récompenses d’honneur ne s’achètent pas. Les échecs et abandons doivent être lisibles et récupérables sans bloquer la campagne.

## Interface et persistance
Tableau de chasse du clan, carte galactique, globe, biomask et journal utilisent la même instance. Afficher prérequis, destination, risque fictif, durée estimée, expiration et récompense ; distinguer connu/inconnu. Les marqueurs pointent vers des zones de jeu, pas des personnes réelles. Précharger les ressources à l’acceptation et confirmer leur disponibilité avant transfert. Sauvegarder l’état des objectifs, les réservations, le journal et les transactions ; tester reprise après crash à chaque transition. Le mode 2D et le mode 3D partagent les événements de progression via adaptateurs, sans doubler les récompenses.

## Lots et critères d’acceptation
| ID | Travail | Test attendu |
|---|---|---|
| MIS-01 | Audit des missions et Excel | IDs et chemins réels recensés, aucune duplication |
| MIS-02 | Catalogue versionné | Origine et continuité obligatoires |
| MIS-03 | Filtrage | Contrats incompatibles exclus |
| MIS-04 | RNG | Même snapshot et graine = même résultat |
| MIS-05 | Graphe | Cycles et objectifs inaccessibles rejetés |
| MIS-06 | Variété | Mesurer répétitions sur 1000 générations synthétiques |
| MIS-07 | Réservations | Deux contrats exclusifs ne partagent pas une cible unique |
| MIS-08 | États | Transitions invalides refusées |
| MIS-09 | Récompenses | Rejeu d’événement sans duplication |
| MIS-10 | Persistance | Reprise après interruption et migration |
| MIS-11 | Conséquences | Événements de faction et monde cohérents |
| MIS-12 | UI et adaptateurs | Même progression 2D/3D |
| MIS-13 | QA | Parcours jouable, captures et mesures réelles |

## Prototype
The Isles fictif : mandat de reconnaissance, découverte d’un signal, exploration d’un site fictif, choix observation ou retour, rapport au clan, récompense unique. Tester refus, abandon, reprise, destination indisponible et changement de mode. Ajouter ensuite un rite et un contrat de compagnon. Dépendances ARCH, AI, HUNT, SAVE, VEH et HUD. Ne pas annoncer de fidélité 1:1 avant comparaison documentée.

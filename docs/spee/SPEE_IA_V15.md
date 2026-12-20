# SPEE V1.5 — IA et simulation du vivant

Statut : spécification candidate, non implémentée. 17 décembre 2026. Dépôts consultés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; longue chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Audit des modules IA et Excel encore requis.

## Architecture
Réutiliser les comportements existants via adaptateurs. Séparer perception, mémoire, décision, navigation, animation et persistance. Une machine à états gère les transitions critiques, un système d'utilité sélectionne les activités, un arbre de comportement exécute les actions. Aucun modèle génératif nécessaire dans la boucle temps réel. Les décisions utilisent des observations locales et non la position omnisciente du joueur. Les personnages et événements sont fictifs.

## Contrats candidats
```ts
type AgentTier = 'full' | 'reduced' | 'aggregate';
interface AgentState { id: string; speciesId: string; worldKey: string; profileId: string; health: number; fatigue: number; morale: number; activityId: string; lastTick: number; revision: number; }
interface Observation { subjectId: string; channel: 'visual'|'audio'|'thermal'|'social'; confidence: number; tick: number; expiresTick: number; }
interface AgentIntent { agentId: string; actionId: string; priority: number; validUntilTick: number; }
```
Ces interfaces ne remplacent pas les contrats existants. Valider unités, bornes, identifiants et versions. Les coordonnées suivent Pose de V1.2. Les événements durables utilisent des IDs idempotents.

## Profils
Yautja : rang, mentor, clan, rites, honneur, obligations, repos, équipement, rivalités ; Bad Blood et Enforcers sont des profils comportementaux, non des espèces. Humains fictifs : travail, repos, liens sociaux, déplacement, réactions à la météo et aux événements. Xénomorphes : profils par caste et œuvre, états de ruche ; ne pas généraliser une capacité non attestée. Ingénieurs : comportement limité aux sources, compléter les lacunes comme original. Synthétiques : directives, autonomie, maintenance. Faune : besoins, habitat, migration, reproduction agrégée. Compagnons : ordres, loyauté, fatigue, récupération, localisation persistante ; aucune perte hors écran arbitraire.

## Perception et mémoire
Observations horodatées, confiance bornée, expiration et incertitude. Occlusion et portée dépendent du moteur et de l'espèce ; les sens spéciaux exigent un profil documenté. La mémoire collective transmet des événements fictifs avec délai et provenance. Les agents ne connaissent pas les informations non observées. Les actions civiles restent non hostiles par défaut. Les missions de combat se déroulent dans des lieux fictifs et scénarios dédiés.

## Simulation multi-échelle
Proche : animation et physique à fréquence fixe, décision candidate 5–10 Hz ; intermédiaire : décision 1–2 Hz et déplacement simplifié ; distant : agrégats par région et événements discrets. Ces fréquences sont des hypothèses à mesurer. Promotion avec hystérésis, restauration des agents nommés, conservation des effectifs et inventaires. Aucun double comptage lors des transitions. Les travailleurs asynchrones proposent des intentions ; le thread autoritaire valide et applique. Ordre stable des événements, graine par agent et tick. Rattrapage temporel borné et par lots, temps arrêté hors jeu par défaut. Les quotas de V0.8 sont des budgets initiaux et non des résultats mesurés.

## Navigation
Graphe régional, navigation locale, portails entre intérieur et extérieur, liens d'animation pour escaliers et montures. Dimensions de collision par morphologie. Recalcul local si obstacle modifié. Si chemin impossible : attente, autre activité ou retour sûr, sans téléportation visible. Le système de vaisseau utilise son référentiel local. Les groupes distants ne nécessitent pas de navmesh détaillé.

## Lots et critères d'acceptation
| ID | Travail | Acceptation |
|---|---|---|
| AI-01 | Audit des IA existantes | Inventaire fichier/ID/test, aucun doublon |
| AI-02 | Profils par espèce | Provenance et continuité explicites |
| AI-03 | Perception | Tests d'occlusion et expiration |
| AI-04 | Mémoire | Pas de connaissance non observée |
| AI-05 | Décision | Priorités stables et absence de boucle bloquée |
| AI-06 | Navigation | Parcours intérieur/extérieur et gabarits validés |
| AI-07 | Activités civiles | Cycle quotidien reproductible |
| AI-08 | Culture Yautja | Règles documentées, extensions signalées |
| AI-09 | Compagnons | Ordres et état conservés après voyage |
| AI-10 | Faune et ruches | Agrégats cohérents et bornés |
| AI-11 | LOD simulation | Promotion sans duplication ni perte |
| AI-12 | Persistance | Reprise déterministe et migration testée |
| AI-13 | Performance | Mesures p95/p99 et mémoire sur profils cibles |
| AI-14 | QA ingame | Vidéos 16:9, traces de décisions et tests de régression |

## Prototype
Zone côtière fictive de The Isles : habitants adultes aux activités variées, faune, un compagnon Yautja, intérieur visitable. Tester une journée, quitter la région, avancer le temps ingame, revenir et comparer les états. Ajouter un scénario séparé de ruche fictive. Tester la même graine avec ordres de streaming différents. Références visuelles : PHG, Alien Isolation, RDR2 et X4, à relever précisément avant production ; aucune capture SPEE disponible.

## Reprise Astra
Actualiser les deux dépôts, lire Bible et Excel, localiser les modules IA et sauvegarde, épingler les commits. Produire un inventaire avant toute implémentation. Implémenter une tranche verticale avec tests, mesurer avant d'étendre, conserver les modes existants. Ne déclarer aucun comportement canonique ou asset 1:1 sans preuve. Prochaine passe V1.6 : chasse terrestre 3D.

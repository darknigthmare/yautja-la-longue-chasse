# SPEE V7.9 — Événements dynamiques et rencontres

Statut : conception, aucun code modifié. Sources contrôlées : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189.

## Socle natif
[islesLivingWorldV1.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesLivingWorldV1.json), section events : tirage quotidien par graine, cinq événements forceables. Le code islesEventsV1.ts est cité par le registre mais non inspecté ici.

| ID | Région | Chance/jour | Début | Durée | Effet |
|---|---|---:|---:|---:|---|
| evasion-blackrock | blackrock | .25 | 22h | 6h | remplacement population B.1 |
| eruption-ember | ember | .20 | 14h | 6h | cendres, danger volcanique 3.1, population 3.1 et 3.4 |
| battue-hollowpine | hollowpine | .34 | 7h | 5h | population 2.2 et 2.6 |
| battue-garrigue | solana | .34 | 7h | 5h | population 11.3 |
| battue-tallgrass | tallgrass | .34 | 6h | 5h | population 14.1 et 14.4 |

Migration native : cycle 48h, rayon 300–900m selon espèce. Prédation : rayon 60m, intervalle moyen 20s, fuite 30m, abandon 12s, alimentation 40s. Conserver les règles existantes via adaptateur, ne pas les universaliser.

## Extensions proposées
| Famille | Déclencheur | Évolution | Résolution |
|---|---|---|---|
| Bad Blood / Enforcer | mandat ou réputation | enquête, déplacement | arrestation, retrait ou confrontation fictive |
| Clan | relations et ressources | négociation, compétition | traité, mandat, retrait |
| Faune | saison, ressources | migration | nouvel habitat |
| Infestation xénomorphe | présence biologique attestée dans scénario | croissance, quarantaine | confinement, évacuation |
| Signal de détresse | incident de navigation | dérive, secours | sauvetage ou clôture |
| Épave | incident persistant | dérive ou immobilisation | découverte, récupération autorisée |
| Anomalie | profil astronomique | relevés | catalogue |
| Catastrophe | météo ou géologie | alerte, perturbation | reconstruction |
| Cérémonie | calendrier du clan | rassemblement | rite, rapport |
| Commerce | pénurie ou livraison | transport | transaction unique |
| Archéologie | découverte documentée | étude | archivage |

## Contrat candidat
```ts
type EventState = 'scheduled'|'active'|'resolved'|'expired'|'cancelled';
interface WorldEvent { id:string; worldKey:string; definitionId:string; seed:string; startTick:number; endTick:number; state:EventState; participants:string[]; revision:number; provenance:string; }
```
ID stable par monde, définition, occurrence ; horloge de campagne sauvegardée, jamais horloge murale par défaut. Résolution hors écran agrégée, matérialisation unique des participants, journal idempotent. Aucun transfert automatique vers archives PIT/RTS. Les événements natifs gardent leur calendrier et leurs règles. Les conflits entre événements utilisent priorité explicite et composition des modifications par attribut, jamais écrasement silencieux. Les événements traversant minuit conservent leur identité. Les récompenses nécessitent une participation validée ; pas de gain automatique à distance. Les civils ne deviennent pas des cibles par simple changement de population. Les événements de lore sont séparés des originaux et des hypothèses. Les commandes de forçage restent réservées au bac à sable QA.

## Prototype
P0 Ember : éruption native, changement météo, danger, sauvegarde avant/après minuit ; Blackrock : événement traversant minuit, population et fin cohérentes. P1 migrations et battues, P2 détresse spatiale et événements de clan, P3 simulation interplanétaire. Budget expérimental : 32 événements actifs proches, 8 résolutions par lot, 2ms de publication par frame ; mesurer avant validation. Journal de bord : signal, source, fiabilité, état, conséquence, accès autorisé. Aucun événement ne doit imposer une mission ou un déplacement.

## Critères ouverts
- EVT-01 — Reproduire les cinq événements natifs : ouvert.
- EVT-02 — Déterminisme graine et tick : ouvert.
- EVT-03 — Continuité au passage de minuit : ouvert.
- EVT-04 — Sauvegarde/rechargement sans duplication : ouvert.
- EVT-05 — Résolution hors écran cohérente : ouvert.
- EVT-06 — Pas de progression hors session par défaut : ouvert.
- EVT-07 — Composition des événements simultanés : ouvert.
- EVT-08 — Préservation des règles d’honneur : ouvert.
- EVT-09 — Identités et participants uniques : ouvert.
- EVT-10 — Récompenses idempotentes : ouvert.
- EVT-11 — Accès et autorisations respectés : ouvert.
- EVT-12 — Séparation des archives PIT/RTS : ouvert.
- EVT-13 — Provenance canon/original explicite : ouvert.
- EVT-14 — Budget et tests de charge mesurés : ouvert.
- EVT-15 — Captures ingame et rapport de régression : ouvert.

Blocages : Excel natif non lu, code de résolution non inspecté, aucun test exécuté ni capture SPEE.

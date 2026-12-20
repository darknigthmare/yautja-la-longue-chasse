# SPEE V7.6 — Vie quotidienne des civilisations
18 décembre 2026 — conception, non implémentée.

## Sources natives
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Derniers commits retournés inchangés.
Source : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesLivingWorldV1.json, people.
Population native : cellules 64 m, activation 150 m, désactivation 220 m, maximum actif 36, réapparition 20 minutes. Tables jour/nuit : proportions, non effectifs exacts. Alerte cinq niveaux, niveau 5 persistant selon règles natives. Faute honneur -100, alerte 2 ; personne non armée ou se rendant protégée ; provocation initiale par le chasseur ne rapporte aucun honneur. Mineurs exclus des cibles et interactions violentes dans SPEE. Ne pas modifier le mode natif.

## Simulation proposée
Chaque habitant possède une identité stable, espèce, foyer, rôle, affiliation, emploi, besoins, agenda, état et localisation. Les profils de population ne créent pas automatiquement des personnes nommées. Les lieux publics fictifs sont distincts des adresses privées réelles. Les routines combinent repos, repas, travail, transport, commerce, loisirs et événements. Les agents proches utilisent navigation et animation ; les cohortes éloignées évoluent par événements déterministes sur le temps de jeu actif, sans progression hors connexion par défaut. Matérialisation unique et conservation des stocks, occupants et relations.

| Civilisation | Activités proposées | Limite documentaire |
|---|---|---|
| Humains | Travail, école, commerce, services, transports, familles | Époques et régions distinctes |
| Yautja | Entraînement, forge, chenil, cérémonies, mentorat, chasse, conseil de clan | Ne pas présenter les routines inventées comme canon |
| Ingénieurs | Maintenance, recherche, navigation | Organisation sociale à documenter |
| Xénomorphes | Nid, cycle biologique, défense, collecte | Pas de métiers humains transposés |
| River Ghost, Amengi, Arcturiens, Drukathi | Profils distincts, observation avant extrapolation | Sources primaires requises |

## Contrats candidats
CitizenDefinition : id, speciesId, continuityId, roleId, scheduleId, morphologyId, protectionFlags.
CitizenState : instanceId, homeId, locationRef, activity, nextEventTick, needs, relationshipIds.
SettlementState : worldKey, districtId, populationCohorts, inventory, serviceStatus, alertState.
ActivityEvent : eventId, actorId, startTick, endTick, resourceDelta, destination, status.
Transactions idempotentes, occupation exclusive, conservation des individus entre cohortes et agents. Les absences et fermetures affectent les services ; aucune génération de récompense par changement de caméra. Les enfants restent des personnages non combattants. Les personnes réelles ne sont pas modélisées à partir de données personnelles.

## Prototype
P0 Verdant : village, port et commerce, horaires, déplacement vers le foyer, observation sans combat, sauvegarde et retour. P1 Calder : transports, équipes de travail et fermeture des services. P2 Yautja Prime : forge, mentor et cérémonie. P3 autres civilisations après validation des sources. Budgets expérimentaux 36/72/144 agents proches selon profil, 5–10 Hz décision proche, 1–2 Hz intermédiaire, événements distants ; mesurer avant validation.

## Critères ouverts
- LIFE-01 — Identités uniques : ouvert.
- LIFE-02 — Conservation population : ouvert.
- LIFE-03 — Horaires jour/nuit : ouvert.
- LIFE-04 — Navigation vers lieux accessibles : ouvert.
- LIFE-05 — Travail et stocks cohérents : ouvert.
- LIFE-06 — Services ouverts/fermés : ouvert.
- LIFE-07 — Protection des civils : ouvert.
- LIFE-08 — Mineurs non combattants : ouvert.
- LIFE-09 — Alerte native préservée : ouvert.
- LIFE-10 — Routines par espèce : ouvert.
- LIFE-11 — Provenance canon/original : ouvert.
- LIFE-12 — Simulation distante déterministe : ouvert.
- LIFE-13 — Sauvegarde/reprise : ouvert.
- LIFE-14 — Budgets mesurés : ouvert.
- LIFE-15 — Captures et tests multivues : ouvert.

Excel non inspecté ; aucun code, modèle ou test ingame produit. Priorités proposées. Suite V7.7 : vie à bord.

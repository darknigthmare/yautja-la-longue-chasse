# The Isles — couverture de la Bible, suite 2 (14 décembre 2026)

Story : ISLES-BIBLE-SUITE2. Bible : `docs/campagne/MODE_THE_ISLES_20261121.md` (sections 11 à 18) et ses annexes
`ISLES_SUITE_*_20261213.md`. Base : `origin/main` après #344. Audit fait par lecture du code (`app/game/isles/`,
`app/game/IslesModeV1.tsx`) : un module est « fait » quand `IslesModeV1` l'appelle en jeu, « partiel » quand une partie
de la règle manque en jeu, « absent » quand rien ne la porte ou que le module existe sans être branché (orphelin).

Zones exclues de ce lot (PR ouvertes) : HUD et Bio-mask (#347), odeur et réaction de la faune (#346), verticalité,
panneaux et passerelles (#342), carte stellaire (#345).

| § Bible | Élément jouable | État | Module · test | Impact joueur |
| --- | --- | --- | --- | --- |
| 4 | Caméra iso 4 rotations, 3 zooms, transparence | fait | `islesCameraV1` · `isles-view-v1` | fort |
| 6-7 | Archipel, 10 îles et îlots | fait | `islesArchipelagoGenV1`, `islesBibleWorldZonesV1` · `isles-archipelago-world-v1`, `isles-bible-world-zones` | fort |
| 9.1 | Humains par zone et par heure | fait | `islesPeopleV1`, `islesVieResidentsV1` · `isles-people-v1`, `isles-vie-residents-traffic-v1` | fort |
| 9.2 | Faune, apex | fait | `islesFaunaV1`, `islesEcosystemV1` · `isles-fauna-v1`, `isles-ecosystem-*` | fort |
| 9.3 / 10 | Véhicules, trafic, transports, K1 | fait | `islesTransportV1`, `islesTrafficRoadV1`, `islesStoryCableCarV2` · `isles-transport-v1`, `isles-bible-suite-v2` | moyen |
| 11.1 | Boucle : chasse, trophée, rapport au repaire | fait | `islesTrophyV1` · `isles-trophy-v1` | fort |
| 11.2 | Contrats de l'autel, primes mobiles | fait | `islesArchipelagoHuntV1` · `isles-archipelago-hunt-v1` | fort |
| 11.2 | Légendaires d'île | fait | `islesFaunaV1` (`islesFaunaSpawnLegendaryV1`) · `isles-legendary-v1` | moyen |
| 11.2 | Événements aléatoires | fait | `islesEventsV1`, `islesBibleSuiteEventsV1` · `isles-events-v1`, `isles-bible-suite-events-v1` | moyen |
| 11.2 | Épreuves chronométrées (12) | fait | `islesBibleSuiteTrialsV1` · `isles-bible-suite-trial-rings-v1` | moyen |
| 11.2 | Repaires, services, amélioration | fait | `islesBibleSuiteRewardsV1` · `isles-bible-suite-rewards-v1` | moyen |
| 11.2 | Collection de fragments de l'autel | fait | `islesAltarFragmentsV211` · `isles-altar-fragments-v211` | faible |
| 11.2 | Siège d'Ironhook | fait | `islesBibleSuiteSiegeV1` · `isles-bible-suite-islands-v1` | fort |
| 11.3 / 14.2 | Code d'honneur, fautes, Bad Blood des Îles, chasse de rachat | fait | `islesHunterBadBloodStatusV1`, `islesHunterReputationV1` · tests homonymes | fort |
| **11.4** | **Mort : réapparition au dernier repaire visité** | **partiel** : le chasseur se relève à côté du lieu de sa mort ; trophées tombés (fait) et alerte 5 → 3 (fait) | `IslesModeV1` (bloc `deadFor`), `islesPeopleAfterDeathV1` · `isles-people-v1` | **fort** |
| 11.4 | « Réapparaître au repaire ne compte pas comme y être rentré vivant » | absent (sans objet tant que la réapparition n'a pas lieu au repaire) | — | moyen |
| 11.4 | Trophées tombés repris par un autre joueur (« trophée repris ») | absent | — (réseau) | faible |
| 12 | Marques 0 à 5, zone de recherche, chute hors zone ou camouflé immobile, niveau 5 collant | fait | `islesPeopleV1` · `isles-people-v1` | fort |
| 12 | « Image envoyée » et appareils détruits | partiel : les témoins filment (`islesResidentsReactionsV1`), sans effet sur les marques | `islesResidentsNotorietyV1` · `isles-residents-*` | moyen (touche la réaction des résidents, proche de #346) |
| 13 | Sessions, salle, PvP Bad Blood, modes en ligne | fait | `islesRealtimeV1`, `islesHunterPvpV1`, `islesBibleModesV1` · `isles-realtime-v1`, `isles-bible-modes-v1` | moyen |
| 13.3 | Chasse inversée | fait | `islesReverseHuntV1`, `islesReverseHuntV2Maps` · `isles-reverse-hunt-*` | fort |
| 13.3 | Réseau de la Chasse inversée V2 | absent en jeu (`islesReverseHuntV2Net` orphelin) | · `isles-reverse-hunt-v2-net` | moyen (réseau, hors compétence de ce lot) |
| 14.1 | Cordon naval et ouverture des îles | fait | `islesCordonV1` · `isles-cordon-v1` | fort |
| 14.2 | Récompenses par niveau de réputation | fait | `islesHunterReputationV1` · `isles-hunter-reputation-v1` | moyen |
| 14.3 | Salle des trophées | fait | `islesHunterTrophyRoomV1` · `isles-hunter-trophy-room-v1` | moyen |
| 17 | Arc Hale, 8 étapes, combat final et choix | fait | `islesStory*V2`, `islesBossV1` · `isles-story-v2`, `isles-boss-v1` | fort |
| 18.1 | Calendrier des saisons, contrats de saison, classement | fait | `islesSeasonsV1`, `islesSeasonLeaderboardV1` · `isles-seasons-v1`, `isles-season-leaderboard-v1` | moyen |
| **18.1 / 18.2** | **Événement de monde de la saison** (ouragan, mutinerie, cendres : peuplement, météo, projectiles, transports arrêtés) | **absent** : `islesSeasonEventsV1` est orphelin | `islesSeasonEventsV1` · `isles-season-events-v1` (module seul) | **fort** |
| **18.1** | **Deux légendaires de saison** | **absent** : `islesSeasonLegendariesV1` n'est appelé nulle part ; les contrats de saison qui les visent ne peuvent pas aboutir | `islesSeasonsV1` · `isles-seasons-v1` (données seules) | **fort** |
| 18.2 | Inondation, routes coupées, contamination de saison | absent (fonctions pures sans consommateur) | `islesSeasonEventsV1` | moyen |
| 18.2 | « La grande roue » (Gull Pier) | absent : il faut une roue de 30 m à gravir à Eastbank 6.4, qui n'existe pas en volume | `islesSeasonEventsV1` | moyen (dépend de la verticalité, #342) |
| 15.1 | Éditeur de tuiles | absent | — | faible (outil interne) |

## Les 3 chantiers de ce lot

1. **Événement de monde de la saison (18.1, 18.2).** La saison réelle en cours est l'ouragan (du 23 novembre 2026 au
   18 janvier 2027) et le monde n'en montre rien : le brancher change la météo, le peuplement, les dangers et les ferries
   de six îles, avec un module déjà testé.
2. **Légendaires de saison (18.1).** Deux grands animaux nommés par saison sont promis, et des contrats de saison les visent.
   Sans eux, ces contrats ne peuvent pas aboutir. Le moteur des légendaires d'île sert tel quel.
3. **Réapparition au dernier repaire visité (11.4).** Aujourd'hui, mourir n'a presque pas de coût de déplacement. Avec ce
   chantier, la boucle « rapporter ses trophées » prend son sens : le chasseur doit revenir chercher ce qu'il a perdu, et
   réapparaître au repaire n'efface pas les marques.

Écartés : la grande roue, faute de volume à gravir, et parce qu'elle touche la verticalité (#342) ; « image envoyée »,
parce qu'elle touche la réaction des résidents (#346) ; les chantiers réseau, dont le gain ne se vérifie pas en solo.

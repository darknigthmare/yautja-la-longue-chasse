# SPEE 21 · Registres du chasseur

## Ce qui suit le joueur

Une partie SPEE emporte ses armes, sa progression et son historique. Dans la pause, le panneau des sauvegardes montre l’honneur, le nombre de trophées et les mondes étudiés. L’aperçu d’un fichier donne les mêmes indications avant toute importation. Une copie a son propre emplacement. Modifier la copie laisse l’original intact.

En reprenant une ancienne partie principale locale, le jeu lit les registres compatibles du navigateur et les joint à la prochaine sauvegarde. Un registre illisible reste en place et un avertissement le signale. La partie reprend avec les autres registres lisibles. Un nouveau départ, une copie ancienne ou un import ne récupère aucun de ces registres de chasse locaux. La campagne et The Isles gardent leurs propres sauvegardes.

## Propriétaires des données

La [table des lecteurs](../../app/game/spee/personalRecords.ts) autorise les 24 clés ci-dessous. Le nom historique de chaque clé sert d’identifiant dans `SpeeState.records.entries`. Une nouvelle session commence à chaque changement de partie. Les sessions restent responsables de leurs formats et règles de progression. Le [contrôleur de l’expédition](../../app/game/spee/Expedition.ts) les rattache avec `openPersonal` et rétablit les liens entre combats, climat, armement et justice avec `connectPersonal`.

| Contenu | Clé historique | Lecture et validation |
|---|---|---|
| Santé, souffle, réserves, catalogue, prises et honneur | `spee.exo.hunt` | [readExoHuntState](../../app/game/spee/exoHuntState.ts) |
| Première traque et rapport | `spee.exo.first-outing` | [readOuting](../../app/game/spee/exoFirstOuting.ts) |
| Quatre emplacements d’armes | `spee.exo.arsenal` | [readLoadout](../../app/game/spee/exoArsenal.ts) |
| Poursuites et adversaires bannis | `spee.exo.banned` | [readBanned](../../app/game/spee/exoBanned.ts) |
| Appels et état de départ | `spee.exo.calls` | [readCallRegister](../../app/game/spee/exoCalls.ts) |
| Camp et contenu | `spee.exo.camp` | [readCampRegister](../../app/game/spee/exoCamp.ts) |
| Rencontres et contrats | `spee.exo.cities` | [readCities](../../app/game/spee/exoCityRules.ts) |
| Protection contre les éléments | `spee.exo.exposure` | [readGuard](../../app/game/spee/exoClimate.ts) |
| Événements et collectes | `spee.exo.events` | [readEventRegister](../../app/game/spee/exoEvents.ts) |
| Jugements et exil | `spee.exo.hearing` | [readHearings](../../app/game/spee/exoHonor.ts) |
| Mandats | `spee.exo.mandates` | [readMandates](../../app/game/spee/exoMandates.ts) |
| Objectifs et récompenses | `spee.exo.missions` | [readMissionRegister](../../app/game/spee/exoMissions.ts) |
| Alliés en chemin | `spee.exo.party` | [readParty](../../app/game/spee/exoParty.ts) |
| Dépouilles et atelier de trophées | `spee.exo.rites` | [readRites](../../app/game/spee/exoRites.ts) |
| Rivales et souvenirs des combats | `spee.exo.rivals` | [readRivals](../../app/game/spee/exoRivals.ts) |
| Exploration des vestiges | `spee.exo.ruins` | [readRuinRegister](../../app/game/spee/exoRuins.ts) |
| Colosses observés et rencontrés | `spee.exo.colossi` | [readTitans](../../app/game/spee/exoTitanRules.ts) |
| Campagnes et points conquis | `yautja-spee-conquete-v1` | [readConquest](../../app/game/spee/exoWar.ts) |
| Herbier, rencontres et spécimens | `spee.exo.naturalist` | [readNaturalist](../../app/game/spee/exoNaturalist.ts) |
| Catastrophes et découvertes | `spee.exo.wrath` | [readWrathRegister](../../app/game/spee/exoWrath.ts) |
| Épaves et fret | `spee.star.finds` | [readFindRegister](../../app/game/spee/spaceFinds.ts) |
| Affrontements spatiaux | `spee.star.duels` | [readDuelRegister](../../app/game/spee/starDuel.ts) |
| Sièges | `yautja-spee-war-v1` | [readWarRegister](../../app/game/spee/warSiege.ts) |
| Combats d’arène | `spee.exo.arena` | [readArena](../../app/game/spee/exoArena.ts) |

### Autres données de la partie

- Les registres historiques `spee.exo.hunter`, `spee.exo.body` et `spee.exo.gear` alimentent déjà `survivor`, avec le masque et les soins.
- `spee.exo.montures`, `spee.exo.hounds`, `spee.star.damage` et `yautja-spee-reserve-v1` ont leurs propres champs. La traque et le bilan de réserve en cours sont dans `pursuit`. Les visiteurs de l’arène sont dans `guests`.
- `provinces.motors` garde la réservation, le pilote à bord, le permis, chaque châssis, le contenu de l’attelage, les livraisons, la dette et les reçus de l’atelier. L’absence de ce champ conserve les anciennes parties. Le trajet jusqu’au dépôt est indépendant du Hunter Speeder. Une réservation à zéro tour reste au dépôt et peut être annulée. La reprise en conduite vérifie le lieu et la position du pilote avec la même projection que la machine.
- [Le registre des Forges](../../app/game/spee/motorLedger.ts) relit avec [les règles communes du garage](../../app/game/systems/mobility/garageLedger.ts) les preuves de propriété et les reçus unitaires. Les marques disponibles viennent des rapports et des contrats, diminuées des achats et augmentées une seule fois du prix de la livraison. Le registre sépare les dépenses de service des achats durables. Un échangeur offert et une plaque refondue remplacent chacun un niveau précis sur leur châssis.
- Les mondes modifiés du même emplacement sont paginés dans la base du jeu. Les maillages générés, textures décodées et tuiles en cache restent reconstruisibles.

### Données terrestres et préférences du poste

La restauration de l’**expédition complète** propose séparément de remplacer le registre terrestre `spee.earth.register.v1` et le paquetage `spee.earth.field-kit.v2`. La copie de la mission seule préserve ces deux données locales. Le vol terrestre autonome `spee.earth.free-flight.v2`, son écologie `spee.earth.ecology.v1` et le carnet photographique `spee.earth.field-journal.v1` gardent leur stockage local. Les unités `spee.flight-units` et la caméra `yautja.spee.visual-v1` sont des préférences du poste.

## Intégrité et limites

Le corps de mission conserve 512 Kio. Les registres peuvent prendre 4 Mio supplémentaires, les pages de systèmes en mémoire 6 Mio. Seule la taille réelle de chaque section admissible est déduite du calcul de la limite principale. Le format de transfert conserve les limites des en-têtes et de la partie terrain. Le quota du navigateur peut être inférieur à ces plafonds.

La sauvegarde rassemble les registres avant la copie de l’état. Le calcul du condensat porte sur cet instantané. Le contrôle de révision et la transaction IndexedDB couvrent ensemble la mission et ses registres. Deux onglets ne doivent pas se remplacer en silence. Un refus de quota ou une transaction interrompue garde la version courante et le secours antérieur. Un export redemande les registres vivants pour inclure un gain survenu depuis la dernière image du menu.

Le condensat contrôle l’intégrité du fichier. Il ne garantit pas la provenance d’une partie hors ligne. Une version future, un identifiant de registre inconnu ou un total d’honneur incompatible avec les prises empêche l’import. Les anciennes versions du jeu peuvent refuser ce nouveau champ. Conserver une copie de la version de départ avant de revenir à une version antérieure.

## Vérifications du 29 décembre 2026

Référence de code `2c5d3ad3b54a2ef47481d08831b1e26217a036cb`. Les identifiants de fichiers ci-dessous sont les objets Git des sources exécutées. Le [relevé de persistance V12](SPEE_Audit_Code_Persistance_20_V120.md) dénombrait 25 scénarios sur trois fichiers. Depuis, un onzième scénario de stockage vérifie le fret, les reçus et le bon consommé.

| Source | Objet Git |
|---|---|
| `tests/spee-armory-sheets.test.mjs` | `6321308e29e3be5b74c87f6f95f5e9f9361433b6` |
| `tests/spee-personal-records.test.mjs` | `85d1fa8b621bf8d35a51e9ca133dc490cbd54271` |
| `tests/spee-pilot-transition.test.mjs` | `a0fc0f66d46d4be82ee2671949616129577bdbca` |
| `tests/spee-planet-journal.test.mjs` | `5de7200a5dea63c5911ca9cde2cf8eb8e103d0e7` |
| `tests/spee-storage.test.mjs` | `b7cad451af5d2014d8dadd168201c5f7a2e3fd06` |

Dans Node et Chromium local, **26 tests sur 26** pour les trois fichiers demandés par SAVE-A01. Les 11 contrôles du stockage incluent la rotation de secours, les deux onglets, l’annulation de la transaction après demande d’écriture et le refus de quota. L’état de protection 30 du secours et 40 de la sauvegarde active reste distinct. L’essai à 50 avec nouvelle progression du premier départ ne doit modifier aucun des deux. Les 10 scénarios de transition de pilotage et les 5 du carnet terrestre passent également.

Les 5 contrôles des registres individuels et les 2 des aperçus d’arsenal passent. Les essais de menu ont chargé trois parties par le navigateur. Les cinq trophées et les 220 points d’honneur de la première sont restés absents d’une copie vide issue de l’ancien format. Une seconde copie importée avec 73 points de santé a été enregistrée à 86. Après alternance des chargements, l’original est resté à 100. Sur Oth-Varr, une capture suivie d’une sauvegarde en orbite puis d’un retour au hangar a laissé exactement deux trousses sur un départ à zéro.

### Reproduire les contrôles

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node --experimental-strip-types --test --test-concurrency=2 tests/spee-storage.test.mjs tests/spee-pilot-transition.test.mjs tests/spee-planet-journal.test.mjs tests/spee-personal-records.test.mjs tests/spee-armory-sheets.test.mjs
SPEE_QA_TIMEOUT=115000 node scripts/qa-spee-exo-hunt.mjs ratelier
```

Le chemin du navigateur dépend de la machine. Un démarrage de menu, une lecture d’archive et un test d’image ne mesurent pas la cadence sur une carte graphique de jeu.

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
- Les mondes modifiés du même emplacement sont paginés dans la base du jeu. Les maillages générés, textures décodées et tuiles en cache restent reconstruisibles.

### Données terrestres et préférences du poste

La restauration de l’**expédition complète** propose séparément de remplacer le registre terrestre `spee.earth.register.v1` et le paquetage `spee.earth.field-kit.v2`. La copie de la mission seule préserve ces deux données locales. Le vol terrestre autonome `spee.earth.free-flight.v2`, son écologie `spee.earth.ecology.v1` et le carnet photographique `spee.earth.field-journal.v1` gardent leur stockage local. Les unités `spee.flight-units` et la caméra `yautja.spee.visual-v1` sont des préférences du poste.

## Intégrité et limites

Le corps de mission conserve 512 Kio. Les registres peuvent prendre 4 Mio supplémentaires, les pages de systèmes en mémoire 6 Mio. Seule la taille réelle de chaque section admissible est déduite du calcul de la limite principale. Le format de transfert conserve les limites des en-têtes et de la partie terrain. Le quota du navigateur peut être inférieur à ces plafonds.

La sauvegarde rassemble les registres avant la copie de l’état. Le calcul du condensat porte sur cet instantané. Le contrôle de révision et la transaction IndexedDB couvrent ensemble la mission et ses registres. Deux onglets ne doivent pas se remplacer en silence. Un refus de quota ou une transaction interrompue garde la version courante et le secours antérieur. Un export redemande les registres vivants pour inclure un gain survenu depuis la dernière image du menu.

Le condensat contrôle l’intégrité du fichier. Il ne garantit pas la provenance d’une partie hors ligne. Une version future, un identifiant de registre inconnu ou un total d’honneur incompatible avec les prises empêche l’import. Les anciennes versions du jeu peuvent refuser ce nouveau champ. Conserver une copie de la version de départ avant de revenir à une version antérieure.

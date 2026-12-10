# Accès direct aux lieux de test

## Utilisation

Ouvrir **`/dev`** sur le domaine du jeu. Cette page n’est pas liée au menu principal
et demande aux moteurs de recherche de ne pas l’indexer. Elle reste une page de
test accessible par son adresse ; elle ne donne aucun accès administratif.

Choisir un lieu, ou ouvrir directement un favori :

- `/dev?lieu=ship` : intérieur du vaisseau personnel.
- `/dev?lieu=clan-docking` : approche et amarrage au vaisseau-mère AVP.
- `/dev?lieu=clan-hangar` : apparition à bord du Clan Ship.
- `/dev?lieu=clan-conseil` : salle du conseil.
- `/dev?lieu=wolf-approach` : approche du château orbital dans le système Wolf.
- `/dev?lieu=wolf-royal-audience` : salle d’audience du château.
- `/dev?lieu=wolf-royal-court` : cour d’épreuve du château.
- `/dev?lieu=homeworld-port` : Port des Chasses.
- `/dev?lieu=homeworld-market` : Marché des Clans.
- `/dev?lieu=homeworld-citadel` : seuil de la Citadelle du Trône.
- `/dev?lieu=homeworld-slums` : Sous-Cité.
- `/dev?lieu=arrival-jungle-vey` : arrivée sur Oseris-IV, suivie de la chasse.
- `/dev?lieu=mission-jungle-vey` : accès direct à la chasse d’Oseris-IV.

La barre supérieure permet de choisir un autre point, de recommencer, de copier
le lien ou de revenir au jeu. Le changement de lieu et le rechargement démarrent
un nouvel essai. Les commandes de déplacement restent celles des scènes du jeu.
La touche **F8** ramène au catalogue, même quand une scène ouvre sa pause ou son
panneau de préparation. La page fonctionne également sans campagne existante.

## Ajouts récents — revue du 10 décembre 2026

Le bloc **Retrouver les derniers ajouts** présente quatorze accès documentés :
Réserve, prélèvements, arsenal PHG et mimicry, visage/VFX/SFX, visions, biomasks,
Badlands, Amengi, enfance et Bad Blood, mentorat, reconstruction, chronologie,
abordage et traversée du monde natal. La recherche accepte les mots sans accents
et combine plusieurs termes. Le filtre distingue quatre usages :

| Type d’accès | Ce que le bouton ouvre |
| --- | --- |
| Essai temporaire | Une destination réelle de `/dev`, détenue en mémoire par cet essai |
| Atelier autonome | Le laboratoire existant de visage ou de visions |
| Parcours de campagne | Le menu du jeu ; la fiche donne le trajet et les prérequis, sans simuler une campagne |
| Dossier de production | La présentation des personnages et références Amengi |

Chaque fiche conserve des étapes, une limite de portée et un lien vers son suivi
sur GitHub. Ces fiches ne constituent pas une nouvelle validation artistique ou
une déclaration d’achèvement des chantiers. Les développements présents seulement
dans une branche locale ne deviennent pas des accès jouables. Le groupe de
destinations précédemment appelé « Ajouts récents » devient **Essais guidés** :
il contient aussi des exercices plus anciens.

### Nouvel essai Réserve

`/dev?lieu=dev-reserve-hunt` ouvre `ReserveHuntCommandV1`, puis
`ReserveHuntFieldV2` après confirmation du manifeste. Les six étapes, le marché,
la capture locale, les règles de terrain `habitat-v4`, le largage `airdrop-v1`,
la pause, l’extraction et le bilan utilisent leurs composants et réducteurs natifs.
Le port audio et les préférences de mouvement réduit proviennent de la session.

L’admission est explicitement préparée : rang Élite, coque de test et 3 000
marques. Le registre de stase est vide ; le joueur doit acheter un caisson ou
préparer une capture de faune. Aucun compagnon, captif, résultat, rite ou reçu
de propriété n’est ajouté pour ouvrir l’essai. L’admission de captifs venant d’une
autre campagne garde ses conditions et n’est pas déclarée testée par cet accès.

Les commandes sont reconnues après publication synchrone dans la référence mémoire
de `/dev`. Elles n’appellent pas l’écrivain de campagne. La dernière série d’entrées
déjà jouées peut être confirmée pendant la suspension ; une nouvelle action de
préparation reste refusée. F8 et Recommencer démontent la scène et son audio.
Recharger ou recommencer retrouve les 3 000 marques et un registre vide.

## Périmètre

Le catalogue affiche son nombre de destinations depuis `DEV_DESTINATIONS`.
Les anciens décomptes de 49 points ne décrivent plus les essais guidés et les
insertions supplémentaires présents dans la branche courante.

| Groupe | Points d’accès |
| --- | --- |
| Vaisseau personnel | Intérieur parcourable, deux ponts et huit stations |
| Clan Ship | Approche/amarrage et sept salles : hangar, armurerie, entraînement, conseil, archives, trophées, soins |
| Château Wolf | Approche/amarrage et neuf salles : baie royale, sas, vestibule, galerie des trophées, audience, conseil, archives, cour d’épreuve et passage latéral |
| Cité Homeworld | Port, marché, poste extérieur du personnel du chenil, citadelle, Sous-Cité |
| Régions Homeworld | Neuf villages ordinaires, avec leurs terrains et chemins du retour |
| Arrivées planétaires | Les huit cinématiques d’arrivée du catalogue courant, avec leur passage vers la chasse |
| Chasses | Les huit missions du catalogue courant |
| Essais guidés | Réserve, personnalisation, mobilité, guerre des clans, carte stellaire, abordage, monde natal, rites, Warp et autres scènes préparées |

Le poste du personnel du chenil désigne le lieu extérieur existant ; il ne
prétend pas ouvrir un bâtiment supplémentaire. La Réserve Interdite conserve
ses conditions de campagne. Les lieux d’une autre branche ou seulement prévus
dans les classeurs ne deviennent pas des destinations jouables par ce catalogue.

Les scènes utilisent les véritables `PhysicalShipDeck`, `ClanShipHub`,
`WolfCastleScene`, `PlanetArrivalCinematic`, `HomeworldHub`, `HomeworldRegionV68`
et `HuntCanvas`. Les panneaux autonomes de
soins et d’entraînement réutilisent `ShipHub` avec son état contrôlé. Les
paramètres, l’armurerie, l’apparence et le choix de mission disposent de commandes
de test. Les exercices dédiés de guerre des clans ou de Réserve gardent leurs
propriétaires temporaires. Les accès ordinaires de THE PIT, de justice, du
mausolée et les parcours signalés « campagne » conservent leur progression propre.

## Château et arrivées planétaires

Le château dispose d’une invitation de test et de points de départ praticables.
Ses portes, déplacements, consultations et épreuves utilisent les actions
natives du château. Le départ par la baie ramène au vaisseau personnel. Les
éventuels changements de progression ou récompenses restent dans l’essai.

Une arrivée planétaire conserve la planète, la mission, le vaisseau et
l’apparence choisis dans son propre contexte temporaire. Le bouton natif pour
passer la séquence et sa fin naturelle conduisent à la même chasse, avec le même
chasseur. La pause et la reprise restent celles de la cinématique. L’adresse
conserve l’identifiant `arrival-…` : **Recommencer** dans la barre de développement
ou recharger la page rejoue l’arrivée depuis le début.

## Isolation de la campagne

`app/dev/destinations.ts` construit un nouvel état synthétique avec une identité
distincte et des objets profondément copiés. Le rang et l’équipement servent aux
essais ; aucune mission terminée ni collection réelle n’est chargée ou fabriquée.
`app/dev/session.tsx` possède cet état en mémoire et remonte le véritable résultat
des transitions. Aucun gestionnaire `GameClient`, emplacement de campagne,
import/export ou service de sauvegarde cloud n’est monté par la page.

Les sauvegardes de récupération de `HomeworldHub` utilisent le stockage mémoire
passé dans `recoveryStorage`. La campagne habituelle garde son stockage existant
quand cette option est absente. Les services `ShipHub` reçoivent leur progression
contrôlée et n’annoncent aucune écriture durable. Le bouton Recommencer remonte
le propriétaire de scène entier, ce qui libère ses entrées et ses boucles.
Le mode temporaire garde également les ascenseurs dans la scène : il ne recharge
ni n’enregistre leur cache intersession du Homeworld.

Une chasse suspendue peut reprendre dans le même essai tant que l’onglet n’est
pas rechargé et que la destination ne change pas. Ses résultats ne sont jamais
attribués à une partie de campagne.

Les contextes d’arrivée sont gardés séparément de `SaveGame` : la validation
normale d’une sauvegarde referme les missions dont les étapes antérieures ne
sont pas accomplies. Cette page ne modifie pas cette règle et ne fabrique aucun
accomplissement pour permettre un essai. Les checkpoints du château et de
l’arrivée sont acceptés par leur propriétaire en mémoire. Aucun de ces
acquittements n’écrit dans un emplacement de campagne. Les voix et boucles audio
propres à l’essai sont libérées lors d’un reset, d’un retour ou d’un changement
de destination.

## Vérification

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/dev-travel-*.test.mjs
node --experimental-strip-types --test tests/dev-travel-recent-additions-20261210.test.mjs
node node_modules/eslint/bin/eslint.js --max-warnings=0 app/dev app/game/HomeworldHub.tsx tests/dev-travel-*.test.mjs scripts/qa-dev-travel-browser.mjs
npm run typecheck
npm run build:production
DEV_TRAVEL_QA_START_SERVER=1 node scripts/qa-dev-travel-browser.mjs
```

Le script navigateur utilise la véritable route Next `/dev`, les véritables
scènes et leurs entrées. Il crée une campagne témoin et un emplacement de
sauvegarde avant les essais, compare leurs octets, et observe sans les bloquer
les écritures de stockage pendant les visites. Les rapports et captures vont
dans `outputs/qa-dev-travel` (non versionné). Pour vérifier le serveur construit,
utiliser `DEV_TRAVEL_QA_SERVER_MODE=production` après le build réussi.

Les tests de modèle vérifient les destinations courantes via le parseur réel de sauvegarde,
les points d’arrivée praticables, la restauration du bon étage, les états
d’amarrage, les entrées des villages et les visites Wolf. Les contextes d’arrivée
utilisent aussi leurs validateurs natifs. L’absence de données partagées entre
essais reste contrôlée. Ces vérifications ne constituent pas une validation de tout le contenu
de chaque campagne ou de chaque mission.

Les contrôles du catalogue récent vérifient aussi les destinations et documents
référencés, la recherche, les contrôles avant hydratation, l’achat réel d’un
caisson dans la fixture et le lancement puis l’avancement de sa simulation native.
Ils n’affirment pas qu’une chasse entière a été parcourue dans un navigateur.

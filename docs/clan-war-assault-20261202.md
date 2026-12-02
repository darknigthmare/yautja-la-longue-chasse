# Assaut de clans et silhouettes natives — 2 décembre 2026

Base : `0a56eb56ed0a59a531c86ce228523ef9488e6b88`.
Code intégré observé : `790a527257482179c157e15f0453bb028dcaacc6`.

## Raccord artistique

Le manifeste historique `public/game/p0-sprites-20261113/manifest.json` contient
déjà les silhouettes des 30 unités W3 de la Bible V6 : une pose fixe droite et
une pose fixe gauche chacune, réparties dans dix atlas 1536 × 1024. Le panneau
d'assaut représentait encore ces unités par des cercles et des bâtons.

`clanWarUnitSprites.json` projette seulement les 60 entrées utiles : source,
empreinte SHA256, rectangle 512 × 512, bornes alpha, pivot proposé et ligne
de la Bible. Le manifeste historique et les PNG ne sont pas modifiés.
`ClanWarUnitSprite` affiche la cellule native correspondante dans un SVG
imbriqué. L'orientation gauche utilise sa propre source ; aucun miroir,
réencodage, filtre de couleur ou nouvelle animation n'est ajouté.

L'échelle commune utilise la référence de corps debout de 480 pixels.
Une silhouette accroupie reste donc plus basse. Le bas de l'alpha mesuré
sert d'ancre de rendu ; il ne crée ni collision ni capacité tactique.
L'identifiant W3 reste distinct des anciens RTS-U. Un libellé de source
privée différent peut être refusé par `expectedSourceLabel`, afin de
conserver une représentation tactique explicite plutôt que l'identité
artistique d'une autre unité.

Les dix atlas, soit les 60 poses, ont été inspectés par l'agent : silhouettes
entières et orientations distinctes. Cette inspection ne constitue pas une
validation artistique humaine ni une certification de fidélité canonique.
Le statut original `generated-candidate` et les réserves de cadrage du
manifeste sont conservés. Une pose fixe déplacée par la simulation reste
une pose fixe.

Le raccord est présent dans les deux champs de bataille du panneau autonome
`ClanWarOperationsV115` : la ligne d'assaut et la grille RTS V115. Les acteurs
conservent leurs identifiants, leurs coordonnées de simulation et leur santé.
Leur silhouette native est ancrée au sol ; les côtés allié et adverse utilisent
respectivement les sources droite et gauche. La grille RTS garde ses cases,
ses objectifs et ses commandes clavier. Un profil de source non reconnu
conserve une représentation tactique explicite.

Le commandement RTS propose également des ordres groupés pour deux à quatre
détachements réellement présents. Le point de rassemblement attribue des
destinations distinctes et accessibles ; l'ordre de défense conserve leurs
positions actuelles. La confirmation écrit un seul état, sans déplacer
immédiatement les acteurs ni avancer le combat. Les prochains ticks réels
exécutent les déplacements et les échanges. Les ordres persistent dans
l'archive V115 et restent soumis au verrou d'écriture du panneau.

## Renforts différés et défense du bastion

Deux défauts du combat latéral sont corrigés :

- Une vague n'était recherchée qu'au tick exactement prévu. Si sa ligne
  d'arrivée était occupée ou si sept groupes adverses étaient vivants,
  le détachement source disparaissait définitivement. Une file retient
  désormais la première vague réellement due et non émise ; elle n'entre
  qu'une fois, un groupe par tick au maximum, lorsque la place se libère.
  Identifiants, PC, membres et tour planifié restent ceux de la Bible.
- Un combattant au contact d'un bastion pouvait tirer sur sa garde et
  infliger aussi un second coup à la fortification dans le même échange.
  Le tir sur une formation prend désormais la priorité, symétriquement
  pour les deux armées. Un bastion sans défenseur reste attaquable.

Le marqueur optionnel `reinforcementsSinceTick` est enregistré au premier
tick joué avec ce code. La file ne rattrape pas les vagues antérieures à
ce seuil : charger une ancienne bataille au tick 40 ne ressuscite pas les
arrivées historiquement perdues entre les ticks 8 et 40. Les archives sans
ce marqueur restent admises ; les valeurs invalides sont refusées.

Aucune modification de SaveGame, de la conquête V85, des règles PC/RAV,
du recrutement ou des résultats de campagne. Les quatre modes V115
restent l'exercice autonome du projet. Les blessures, rapports et replays
passent par leurs propriétaires existants.

## Intégration et vérification

Le modèle, son lecteur d'archive, le tick d'assaut et les deux rendus du
panneau sont intégrés. Les renforts différés utilisent
`clanWarAssaultWaveQueueV115.ts` ; la priorité de l'échange est résolue dans
`clanWarAssaultContactV141.ts`. Le rendu commun repose sur
`ClanWarUnitSprite.tsx` et la projection
`app/game/data/clanWarUnitSprites.json`.

Régressions propres à ce lot :

- `tests/clan-war-unit-sprites.test.mjs` : correspondance des 30 identités,
  60 cellules et dix fichiers, empreintes et alpha natifs, échelle commune,
  pivot, libellé accessible et refus des mauvais profils.
- `tests/clan-war-assault-arrivals-and-contact.test.mjs` : attente réelle
  à l'entrée, plafond de sept groupes, arrivée après libération d'une place,
  conservation du budget, reprise sérialisée, admission des anciennes
  archives et priorité de cible symétrique aux deux bastions.
- `tests/clan-war-four-modes-pr57-v144.test.mjs` : l'écran du bastion
  dépense toujours 16 AP et absorbe exactement six points d'une véritable
  frappe. Le défenseur reste près de sa base, hors de portée de l'attaquant
  de mêlée ; le scénario ne dépend plus d'un double coup sur formation
  et fortification.
- `tests/clan-war-rts-group-orders.test.mjs` : destinations distinctes,
  trajets bornés, confirmation atomique, mouvement au tick suivant,
  reprise sérialisée et refus des groupes indisponibles.

Commande de régression ciblée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/clan-war-unit-sprites.test.mjs tests/clan-war-assault-arrivals-and-contact.test.mjs tests/clan-war-four-modes-v141.test.mjs tests/clan-war-four-modes-pr57-v144.test.mjs tests/clan-war-assault-special-v117.test.mjs tests/clan-war-assault-replay-v115.test.mjs tests/clan-war-assault-coop-v115.test.mjs tests/clan-war-rts-group-orders.test.mjs
```

Le contrôle nécessite les dix PNG et le manifeste historique. La sélection complète,
les vrais parcours d'assaut et de RTS sur ordinateur/mobile, leurs empreintes et leurs
limites sont identifiés dans le [bilan de qualification](qa/clan-war-sprites-integration-20261202.md)
et dans `production/CLAN_WAR_SPRITES_20261202.xlsx`. Les échecs des recettes antérieures
y restent consultables ; aucun PASS n'est déduit de la présence du code.

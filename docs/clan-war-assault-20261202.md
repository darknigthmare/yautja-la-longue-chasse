# Assaut de clans et silhouettes natives — 2 décembre 2026

Base : `0a56eb56ed0a59a531c86ce228523ef9488e6b88`.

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

Les fichiers centraux sont détenus par l'agent d'intégration.
`production/clan-assault-20261202/integration-patches.json` fournit huit
remplacements à ancre unique : modèle, validation, tick, import et rendu
du panneau. Ils doivent être appliqués une seule fois après intégration
des fichiers propres ; ce document n'affirme pas qu'ils sont déjà appliqués.

Tests ajoutés :

- `tests/clan-war-unit-sprites.test.mjs` : correspondance des 30 identités,
  60 cellules et dix fichiers, empreintes et alpha natifs, échelle commune,
  pivot, libellé accessible et refus des mauvais profils.
- `tests/clan-war-assault-arrivals-and-contact.test.mjs` : attente réelle
  à l'entrée, plafond de sept groupes, arrivée après libération d'une place,
  conservation du budget, reprise sérialisée, admission des anciennes
  archives et priorité de cible symétrique aux deux bastions.

Commande prévue après application des fragments centraux :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/clan-war-unit-sprites.test.mjs tests/clan-war-assault-arrivals-and-contact.test.mjs tests/clan-war-four-modes-v141.test.mjs tests/clan-war-assault-special-v117.test.mjs tests/clan-war-assault-replay-v115.test.mjs tests/clan-war-assault-coop-v115.test.mjs
```

Le contrôle nécessite les dix PNG et le manifeste historique. L'environnement
sélectionné a échoué au démarrage ; aucune exécution locale ni interaction
navigateur n'est déclarée. La qualification de l'intégration doit exécuter
ces tests, le lint et le build, puis inspecter les silhouettes dans les
vrais panneaux d'assaut et RTS, sur ordinateur et mobile.

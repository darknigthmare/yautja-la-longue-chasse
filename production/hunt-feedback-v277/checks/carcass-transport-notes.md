# V277 — trajet physique de la carcasse portée

## Défaut observé sur V276

Base publiée : `16c05dc`. Avec un acteur réellement vaincu et dépecé, la commande de portage plaçait immédiatement son rectangle à l’ancre calculée depuis l’orientation du chasseur. Chaque demi-tour changeait cette ancre de 76 px et déplaçait le corps dans le même tick.

Reproduction par `stepGame`, cinq ticks de direction droite puis un tick de direction gauche, à 60 Hz :

```text
avant : joueur x = 1108.3331802111625 ; corps x central = 1182.3331802111625 ; facing = 1
après : joueur x = 1109.474324498744  ; corps x central = 1107.474324498744  ; facing = -1
déplacement joueur = +1.1411442875814828 px
déplacement corps  = -74.85885571241852 px
carryingCorpseId = body
```

Le corps traversait donc brutalement le chasseur alors que celui-ci avançait encore dans sa direction précédente par inertie. Le nouveau test révèle également un saut de prise initiale de 34 px (`x` du rectangle : 1120 → 1154).

## Correction et raccord

`stepCarcassTransportV277` suit l’ancre désirée à **360 px/s maximum**, soit **6 px par tick à 60 Hz**, sans dépassement ni ressort. Le transfert entre deux côtés distants de 76 px prend environ 0,21 s lorsque le chasseur reste immobile. Il déplace le véritable acteur ; le registre suit cette même position.

Le helper est pur, sans horloge ou champ de sauvegarde supplémentaire. Un delta nul ou invalide conserve exactement l’ancre actuelle ; le delta positif est borné à 0,1 s. Le raccord de `HuntCanvas`, détenu par root, transmet le delta au premier `syncCarcassTransportV112` du tick. Le second appel et celui du menu utilisent zéro. Les gardes existantes d’obstruction restent en place avant application de la nouvelle position.

## Preuves ciblées

```sh
node --test tests/hunt-carcass-transport-v277.test.mjs
```

Sur les sources corrigées : **4/4 réussis**.

- La prise initiale conserve l’ancre du vrai corps, puis progresse une seule fois par tick.
- Le demi-tour reste borné à 6 px ; les synchronisations sans delta et la pause ne déplacent pas le corps. Le suivi rejoint le nouveau côté sans créer d’acteur supplémentaire.
- Un mur ou un surplomb bas libère la prise avant que le rectangle réel traverse la face solide.
- Le saut dépose le corps au sol, sa récupération conserve le crâne déjà prélevé, et le checkpoint du registre reste valide.

Le même fichier a été exécuté contre le contenu de `git show 16c05dc:app/game/HuntCanvas.tsx`, substitué **en mémoire uniquement** dans l’entrée esbuild : **2/4 réussis, 2/4 échoués**. Les deux échecs correspondent à la prise instantanée de 34 px et au demi-tour de −74,85885571241852 px. Aucun remplacement de `HuntCanvas` sur disque n’a eu lieu pendant la preuve navigateur de root.

```sh
node_modules/.bin/eslint app/game/systems/carcassTransportV277.ts tests/hunt-carcass-transport-v277.test.mjs
git diff --check
```

Les deux commandes sortent avec le code 0. Aucun build complet ni suite globale relancée par cet agent ; aucun commit/push et aucune modification des preuves V275/V276.

La fixture assemble les fonctions natives de `HuntCanvas` et exerce les directions et le saut via `stepGame`. Elle contrôle la géométrie, le décès initial et la disponibilité de l’outil ; elle ne prétend pas être un parcours DOM monté ni une validation artistique. Root détient la preuve navigateur distincte.

## Empreintes des fichiers détenus

```text
b1743287769de3034f41a6a3c91d8dc1b46206a523db2d800bfccb851d1d9fb1  app/game/systems/carcassTransportV277.ts
309da324fd2ef3c97875ab8a9bc3cf1b85e58dd6db28f0021f712aff7e61f561  tests/hunt-carcass-transport-v277.test.mjs
```

Ces deux fichiers sont gelés pour la consolidation V277.

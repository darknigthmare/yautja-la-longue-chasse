# Impacts sur le biomask déposé — V4

Cette tranche rend le biomask du chasseur local vulnérable aux **contacts directs des projectiles de HuntCanvas lorsqu’il est déjà au sol**. Le tir atteint la même pièce que celle qui a été déposée. Son identité, sa position et son intégrité restent celles du cycle physique existant ; aucune récompense, coque de remplacement ou réparation n’est créée.

Le raccord se trouve dans [`HuntCanvas.tsx`](../../app/game/HuntCanvas.tsx), le calcul de contact dans [`biomaskGroundContactV4.ts`](../../app/game/biomaskGroundContactV4.ts) et la mutation de l’objet dans [`biomaskLifecycleV1.ts`](../../app/game/systems/biomaskLifecycleV1.ts). Les références visuelles, les commandes et les profils Classic/Feral restent documentés dans [le dossier V1](biomask-lifecycle-v1.md). Il s’agit d’une adaptation de gameplay ; cette nouvelle collision n’apporte pas une preuve de résistance canonique des matériaux ou de fragmentation fidèle aux films.

## Géométrie liée à la pièce réellement dessinée

Le host choisit la même image que le rendu de l’objet : `assets.hunterMask` pour le masque enregistré classique, ou `assets.hunterUserVariants[layer.part.id]` pour une pièce modulaire. Il vérifie aussi que l’identité de l’apparence correspond à celle de l’objet déposé. Il ne dépend pas d’une image de rendu précédente pour activer la collision : les éléments chargés sont transmis explicitement par `stepGame`, puis `stepHuntSimulation`, à `updateProjectiles`.

Les bornes visibles sont mesurées sur l’alpha réel de l’image, avec le seuil natif supérieur à 16 sur 255 déjà utilisé pour les dispositifs. Le cache est attaché à l’image décodée, à son URL source et à ses dimensions. Le même masque utilisé par un autre gabarit ne demande pas une seconde lecture de ses pixels. Une source absente, non décodée, vide, illisible ou dépassant 16 777 216 pixels ne produit aucun collider invisible. Les sources graphiques ne sont pas modifiées.

Les bornes en pixels de l’image sont converties dans son `placement`, puis transformées par la matrice `biomaskGroundMatrixV1` du rendu. Le réglage d’ajustement, l’échelle et l’inclinaison sont donc appliqués une seule fois. Le point `ground` représente la **prise sur le rebord du masque**, pas le centre d’une boîte approximative. Le frame commun au rendu et à la collision reste immobile lorsque le propriétaire marche ou change d’orientation.

Le volume obtenu est le quadrilatère du **rectangle serré autour de l’alpha**. Les coins vides de sa boîte englobante mondiale ne deviennent pas solides lorsqu’il est incliné. En revanche, les trous transparents internes à ce rectangle ne sont pas modélisés : ce n’est pas une collision au pixel près ni une coque en trois dimensions. Une grande planche enregistrée de 256 × 384 pixels exige des bornes alpha explicites ; sa marge transparente ne sert jamais de repli géométrique. Le host mesure aussi les pièces compactes.

## Trajectoire et premier contact

Toutes les coordonnées du helper sont des **pixels du monde HuntCanvas** : `x` va vers la droite et `y` vers le bas. Le rayon du projectile reste la demi-largeur de sa boîte carrée existante. Le calcul balaie le segment entier du pas de simulation, ce qui permet de rencontrer une petite pièce même si un tir rapide passe complètement au-delà entre deux positions simulées.

Le sweep utilise les axes de séparation du carré du projectile et du rectangle transformé du masque. Il retourne la fraction du segment au premier contact, le centre du projectile à cet instant, une normale, l’identité du masque et une copie de son point au sol. Il ne modifie ni l’objet ni le projectile.

L’intégration conserve les règles de priorité physiques du moteur :

| Situation sur le segment | Résultat |
| --- | --- |
| Couverture ou corps rencontré avant le masque | Le contact existant est traité ; le masque reste intact. |
| Couverture ou corps exactement au même instant | Cet obstacle garde la priorité sur le masque. |
| Dispositif rencontré avant le masque | Le résolveur existant traite ce dispositif. |
| Dispositif situé derrière le masque | La recherche est tronquée au contact du masque avant toute mutation ; le dispositif n’est pas détruit par anticipation. |
| Masque rencontré en premier | L’usure s’applique à cette pièce, puis le projectile suit sa règle existante d’arrêt ou de récupération. |

La limite temporelle `maxTime` du helper est exclusive lorsqu’elle représente un autre contact. Sans limite, le bout du segment, à `t = 1`, reste admissible. Les objets déjà transformés en munitions récupérables passent par leur branche `spentPickup`, sans appliquer un second dégât. Les armes récupérables conservent leurs chemins `pickup` ou `return` ; ce changement ne donne pas une munition supplémentaire. La grâce de sortie et les autres règles de vol existantes restent actives.

## Intégrité, casse et récupération

`damageGroundBiomaskV4(state, { amount, maskId, ground })` est une API distincte de `damageBiomaskV1`. Cette dernière continue d’exiger une pièce physiquement portée et un impact localisé à la tête. Aucun dégât de santé agrégé n’est converti en impact au sol.

Pour un contact direct admis dans HuntCanvas, le montant brut du projectile est soustrait à l’intégrité du masque, jusqu’à zéro. Il n’utilise ni l’armure corporelle ni le facteur de dégâts à la tête. Ce sont des points d’état de la coque, séparés des points de vie du chasseur. Les quantités nulles ne produisent pas d’événement ; les montants négatifs ou non finis sont refusés.

La mutation compare l’identité et le point au sol capturés par la requête de collision. Un contact devenu périmé après déplacement ou prise ne peut pas user une autre position ni une pièce déjà rangée. L’opération en cours conserve son horloge : le tir n’ajoute pas un geste de retrait à un masque détaché.

| État au moment de l’impact | Comportement |
| --- | --- |
| Dépôt avant le repère de contact au sol | Pas de collider de pièce déposée. |
| Dépôt après le contact au sol, geste encore en cours | La coque peut être touchée ; la fin du geste et l’identité sont conservées. |
| Récupération avant la prise à 0,48 s | La coque est encore au sol et peut être endommagée ou cassée. |
| Récupération après la prise | La coque est rangée ; l’API de dégâts au sol refuse un ancien contact. |
| Intégrité déjà à zéro | La pièce reste solide et récupérable ; un nouveau tir produit son impact physique, sans répéter l’événement de casse. |

À zéro, l’objet reste au même point. La récupération permet de conserver cette pièce cassée ; la remise en service est refusée par la règle existante. Il n’y a pas de création de fragments indépendants, de nouveau retrait forcé, de raccordement automatique ou de réparation sur place.

Les repères du dépôt restent ceux de chaque profil : 1,42 s pour Jungle/Classic/standard et 0,96 s pour Feral. Le changement n’ajoute aucune durite à Feral et ne rejoue pas un souffle de déconnexion sur une coque déjà posée.

## Retours perceptibles et sauvegarde

Les événements `ground-damage` et `ground-failure` sont distincts de la panne du masque porté. Le premier utilise le son synthétique d’impact `mask-damage` ; le passage initial à zéro ajoute le choc physique `mask-ground`, sans alarme de panne électronique portée. Le host émet aussi un petit bruit localisé au point de la pièce et un message de casse. Le rendu existant de l’usure reçoit la nouvelle intégrité ; aucun nouvel élément graphique ou extrait sonore de film n’est ajouté. Le mapping demeure dans [`biomaskPresentationV1.ts`](../../app/game/biomaskPresentationV1.ts).

L’intégrité, le point au sol et l’horloge d’une prise inachevée utilisent le même schéma de sauvegarde V1. La capture et le codec réels des checkpoints conservent la coque à zéro. Une restauration ne la répare pas. La pause reste gouvernée par l’horloge de simulation ; un pas nul n’avance pas la manipulation et ne rejoue pas les impacts déjà traités.

La présence de l’état dans le checkpoint ne signifie pas une écriture disque synchrone à chaque tir. L’autosauvegarde ordinaire conserve ses déclencheurs existants, dont la pause, les changements de checkpoint et son intervalle de 15 secondes. Les hôtes spécialisés gardent leur protocole de sauvegarde. Cette tranche n’introduit pas un second propriétaire des données ni un journal de combat persistant.

## Vérification exécutée

La suite pure [`biomask-ground-contact-v4.test.mjs`](../../tests/biomask-ground-contact-v4.test.mjs) a passé **16 tests sur 16**. Elle couvre les bornes alpha et leur conversion, l’absence de boîte géante, l’application unique du fit aux deux orientations et à plusieurs échelles, les tirs rapides, les coins vides d’un masque incliné, les égalités de contact, les paramètres invalides, l’identité périmée, la casse répétée, le transfert de récupération, le dépôt Classic/Feral et la reprise d’une horloge sauvegardée. Elle conserve aussi une assertion explicite sur le contrat de dégâts à la tête déjà existant.

La suite [`biomask-ground-hunt-v4.test.mjs`](../../tests/biomask-ground-hunt-v4.test.mjs) a passé **13 tests sur 13** avec les vraies fonctions du host exportées en mémoire par le harness. Les collisions, les dégâts, les gestes, le codec et `stepGame` sont ceux de production. Seule la lecture Canvas est adaptée pour fournir les pixels décodés de l’image native exacte :

| Pièce utilisée dans cette preuve | Valeur |
| --- | --- |
| Source existante | `/game/sprites/v62/masks/jungle.png` |
| Dimensions | 1 254 × 1 254 pixels |
| SHA-256 du fichier | `8200cc50718767c07ec461808688a1f3e7135e8e325a71dc16a172a2e29ae709` |

Les contrôles réels vérifient une seule lecture alpha, un autre gabarit, l’absence de rotation avec le propriétaire, les couvertures et corps avant le masque, les dispositifs avant/après, les sources illisibles, la coque cassée encore solide, le codec, les deux côtés du transfert de prise et les chemins des armes récupérables. Le dernier test traverse le vrai `stepGame` avec ses éléments graphiques chargés. Les [sorties](../../production/biomask-lifecycle-v4/ground/runtime-tests-initial.log) et les [métadonnées du processus](../../production/biomask-lifecycle-v4/ground/runtime-tests-initial-process.json) sont conservées : sortie 0, durée totale 7,063 s, RSS maximal 226 352 Kio.

Commandes ciblées, à lancer séquentiellement :

```sh
node --max-old-space-size=512 --experimental-strip-types --test --test-concurrency=1 tests/biomask-ground-contact-v4.test.mjs
NODE_OPTIONS=--max-old-space-size=512 GOMEMLIMIT=128MiB node --test --test-concurrency=1 tests/biomask-ground-hunt-v4.test.mjs
```

Ces résultats établissent la logique testée. Ils ne certifient pas un parcours navigateur complet, toutes les silhouettes modulaires, le ressenti sonore ou une validation artistique image par image.

## Limites restantes

La collision V4 concerne le **masque local déposé dans HuntCanvas et les projectiles dommageables qui traversent son sweep existant**. Elle n’ajoute pas les explosions de proximité, le feu diffus, l’acide, les dégâts de chute, l’écrasement, les attaques de mêlée, des rebonds ou un déplacement du masque par impulsion.

The Isles conserve son cycle physique et ses [contacts portés V3](isles-biomask-contacts-v3.md), mais la pièce déjà au sol n’y reçoit pas ce raccord de projectile. Ses coordonnées sont en mètres et ses producteurs de tirs exigent un canal d’objet séparé du corps du chasseur. Ajouter le masque à la liste des cibles d’arsenal aurait aussi ajouté à tort des comportements de visée ou de capture ; cette tranche ne fait pas ce mélange. Les représentations des masques des pairs restent visuelles, sans nouvelle autorité de dégât ou de transfert.

Méthode suivie : séparation du contact, de la mutation et des retours selon [game-feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md), et conservation des unités et du moteur selon [custom-engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md), références épinglées par le guide du dépôt.

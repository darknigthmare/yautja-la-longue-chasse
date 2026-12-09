# Suite gameplay — projections, réception et gantelet Feral

Date : 8 décembre 2026. Base inspectée : `bf2f02d3065eff26a3b18f3d08935a9fa339530e`, branche `feat/yautja-arsenal-continuation-20261207`, PR #268.

## Résultat

Les réactions verticales provoquées par les armes respectent maintenant les plafonds et les supports de la chasse. Le mouvement horizontal et vertical d'une cible touchée est balayé ensemble par le solveur de plateformes existant. Une cible au sol projetée hors d'une plateforme tombe vers un support réel. Une espèce dont la mobilité est `flying` conserve son altitude de reprise.

La correction des réactions complète le mouvement horizontal de la vague précédente. Elle ne modifie ni les dégâts, ni les coûts, ni les durées des techniques, ni les images ou pivots des armes. Les six nouveaux profils NECA de la vague du 7 décembre sont conservés. Les constantes de la réaction, dont sa gravité de 1 180 pixels de simulation par seconde carrée et son pas vertical plafonné à 0,05 seconde, restent celles du module existant ; elles ne représentent pas des mesures canoniques.

## Défauts effectivement reproduits

Le nouveau test compile le module complet `HuntCanvas.tsx`, crée une vraie partie et utilise `playerMeleeTechnique`, `updatePlayerMeleeCombat`, puis `updateRegularEnemy` ou `updateBoss`. Il ne remplace ni les dégâts ni l'impulsion par une simulation factice. La projection des proies utilise la vraie technique `throw` des lames Jungle. Les boss restent interdits à la projection : leurs cas utilisent le véritable coup lourd et sa réaction réduite.

Avant la correction, quatre des cinq premiers cas échouaient :

| Reproduction | Résultat observé avant correction | Comportement attendu |
| --- | --- | --- |
| Projection sous un plafond solide | Haut de la cible à y=538,161111, sous-face à y=541,8 : pénétration de 3,638889 pixels après une frame | Arrêt contre la sous-face et annulation de la vitesse ascendante |
| Retour sur une plateforme traversable | Pieds à y=624 malgré un support à y=612 | Traversée depuis le dessous, puis réception sur le dessus pendant la descente |
| Projection hors d'un support élevé | Retour au niveau initial, sans atteindre le support situé 55 pixels plus bas | Chute vers le premier support réel sous la trajectoire |
| Espèce volante sous un plafond | Traversée du plafond pendant son arc | Collision avec le plafond puis retour à son altitude de vol capturée |
| Sauvegarde en pleine projection | Déjà conforme | Conservation de l'impulsion, pause et indépendance des copies |

Le reçu de reproduction et les empreintes des sources utilisées sont conservés dans [`qa/continuation-20261208/reaction-physics-before.json`](qa/continuation-20261208/reaction-physics-before.json). Cette preuve porte sur la première version à cinq tests ; le cas de collision simultanée mur/plafond a été ajouté ensuite.

## Implémentation

Le propriétaire de la réaction reste `EnemyState` dans `HuntCanvas`. Les champs `knockbackVelocityX`, `knockbackVelocityY` et `knockbackRestY` sont conservés. Le helper `stepHuntMeleeVerticalReaction` calcule toujours l'arc. Son point de repos sert d'altitude de reprise aux espèces volantes ; pour les autres, le plancher global constitue la limite de chute, et les plateformes intermédiaires sont rencontrées par le solveur.

`resolvePlatformMotion` reçoit désormais la destination combinée x/y. Son balayage traite les contacts dans l'ordre du trajet : mur, plafond et support peuvent donc intervenir dans la même frame. La vitesse verticale renvoyée annule la montée contre un plafond et la descente à la réception. Quand la cible est réellement au sol, `knockbackRestY` prend la hauteur de ce support. Si ce support disparaît pendant la réaction, la chute reprend. Une plateforme traversable garde sa règle existante : elle bloque seulement la descente amorcée au-dessus de son sommet.

Le recul horizontal conserve son amortissement et s'arrête sur la face du mur. La gravité reprend au tick suivant un contact avec le plafond ; le coin mur/plafond ne laisse pas la cible suspendue. Un tick de durée nulle conserve l'état complet de la réaction. Les contacts d'armes restent responsables du seul dégât initial, du stun et de l'impulsion. Le déplacement ne répète pas ces dégâts.

Les deux appels existants, proie ordinaire et boss, utilisent le même correctif. Le checkpoint garde son schéma : aucune migration ni propriété supplémentaire n'est nécessaire. La vraie sérialisation, le contrôle d'intégrité, le décodage et la reprise conservent les champs de réaction. La pause de reprise arrête la simulation, et reprendre ne modifie aucune des copies sauvegardées.

## Vérification

Commande consolidée :

```bash
node --test --test-reporter=spec --test-concurrency=1 \
  tests/weapon-model-reaction-physics.test.mjs \
  tests/weapon-model-world-collision.test.mjs \
  tests/hunt-melee-combat.test.mjs \
  tests/platform-collision.test.mjs \
  tests/weapon-model-checkpoint.test.mjs
```

Résultat observé de la commande consolidée : **58 tests réussis, aucun échec, aucune exclusion**. Le nouveau fichier contient six tests et 33 variantes de scénario : plafonds solides/traversables, proie/boss, deux directions, pas de 1/60 et 0,05 seconde, réception traversable, disparition du support, départ d'une plateforme vers le premier support inférieur, espèce volante, coin mur/plafond, puis sauvegarde/pause/reprise. Les scénarios contrôlent également l'absence de dégâts supplémentaires pendant le mouvement.

Les suites conservées exercent notamment les 24 kits de mêlée et les 18 kits à projectiles déjà installés, ainsi que les 24 combinaisons de recul Jotun contre murs solides, plateformes traversables et terrain ouvert. Ces nombres décrivent le catalogue de 53 kits au moment de cette recette ; le parent maintient le relevé consolidé après intégration d'autres kits.

Le journal et le reçu final de cette passe sont [`reaction-physics-tests.log`](qa/continuation-20261208/reaction-physics-tests.log) et [`reaction-physics-after.json`](qa/continuation-20261208/reaction-physics-after.json). La vérification TypeScript, la recette navigateur et la publication finale sont consolidées séparément par le parent.

## Limites conservées

La collision utilise le volume rectangulaire de gameplay de chaque cible et la géométrie des plateformes. Elle ne simule pas chaque pixel, chaque os ou chaque pièce d'arme. Les couverts restent régis par leur rôle de protection existant ; cette modification ne les transforme pas en plateformes de déplacement des ennemis.

La gravité ajoutée à une réception hors support agit pendant une réaction active. Cette passe ne réécrit pas le déplacement ordinaire, le vol, la navigation ou les plateformes mobiles de toute l'IA. Elle ne prétend pas mesurer le ressenti en mission ou les performances du navigateur. Les refus de génération connus restent exclus, et aucune identité d'arme bloquée n'est ajoutée au gameplay.

## Gantelet Feral — profil de repérage propre au jeu

Le nouveau modèle `feral-gauntlet-neca` appartient à la famille `wrist-gauntlet`, avec le mécanisme `targeting`. Son usage est une adaptation de La Longue Chasse : le visuel ne prouve ni une fonction de détonateur ni une fonction de bouclier. Le profil n'ajoute donc aucune de ces capacités.

Au niveau zéro, sans équipement modificateur :

| Paramètre de jeu | Valeur |
| --- | ---: |
| Portée | 248 pixels de simulation |
| Coût énergétique | 11,9 |
| Récupération entre activations | 2,16 secondes |
| Cibles marquées au maximum | 2 |
| Ouverture du cône existant | 120 degrés |
| Dégâts appliqués, projectiles, saignement, immobilisation, traction ou poussée | Aucun |

Les coefficients sont respectivement 0,8 pour la portée, 0,85 pour l'énergie et 1,2 pour le délai de la famille. Le compromis choisi réduit la portée et le nombre de cibles, consomme moins d'énergie, et impose une récupération plus longue. Les cibles actives et vivantes sont filtrées par portée, cône et visibilité avant le tri par distance. Les deux plus proches qui restent dans cette sélection reçoivent uniquement `scanned = true`. Une cible située derrière un mur ou un couvert protecteur ne consomme donc pas une des deux places.

L'entrée d'action des gantelets de repérage emploie désormais le même verrou d'avant-bras que l'onde sonique : escalade, extraction de trophée, victoire encore en cours, soin actif, opération rituelle, mêlée, défense, embarquement et départ interdisent l'activation. Les contrôles existants d'énergie, de brouillage, de cooldown et de fin de chasse s'appliquent également. Un refus ne consomme pas l'énergie et ne crée pas de nouvel état mécanique. Libérer le verrou rend l'action disponible, avec paiement normal lors de l'activation acceptée. Cette règle est appliquée et vérifiée aussi pour les modèles Jungle et City.

Les deux tests ajoutés à `tests/produced-arsenal-hunt-runtime.test.mjs` exécutent la vraie fonction `playerWeapon`, le vrai contrôle de visibilité et le verrou d'avant-bras extrait de la production. Ils observent les champs des cibles et les appels de dégâts ; ils ne prétendent pas constituer une session complète de mission. La recette Feral est exécutée seulement après la compilation de son entrée de catalogue et de son kit natif.

Le test de collision globale lie maintenant chaque kit à son `modelId` et à son `visualId`, puis déduplique les modèles. Les deux états du Combistick City restent deux kits et une seule arme dans les tests de combat. Un kit dont l'entrée ou le visuel propriétaire manque fait échouer la suite au lieu d'être omis silencieusement.

Résultat après compilation du catalogue : **37 tests réussis, aucun échec, aucune exclusion**, en 3,77 secondes. Commande :

```bash
node --test --test-reporter=spec --test-concurrency=1 \
  tests/produced-arsenal-hunt-runtime.test.mjs \
  tests/weapon-model-world-collision.test.mjs
```

Le cas positif Feral vérifie les deux cibles les plus proches après filtrage, les coûts exacts, l'absence de dégâts et de contrôle, puis le refus d'une deuxième demande pendant la récupération. Le deuxième test couvre 39 combinaisons de blocage puis reprise : 13 situations pour chacun des gantelets Feral, Jungle et City. La suite de collision couvre 27 modèles de mêlée et 23 modèles à projectiles uniques du lot, dont les modèles historiques à plusieurs vues ; elle contrôle aussi le budget partagé du vol aller/retour de tous les Smart Discs du lot.

Le catalogue de cette recette contient 61 kits, 60 modèles de lot et 224 pièces. Le journal est [`feral-gauntlet-tests.log`](qa/continuation-20261208/feral-gauntlet-tests.log), avec les empreintes des fichiers vérifiés et la comparaison des six profils historiques dans [`feral-gauntlet-verification.json`](qa/continuation-20261208/feral-gauntlet-verification.json).

## Six modèles historiques complétés sans rééquilibrage

Les nouveaux kits de découpe des masters existants gardent leur identité de catalogue et leurs réglages. Six notes de gameplay propres aux modèles explicitent les actions effectivement présentes et les limites des vues. Une comparaison des profils résolus avant et après l'ajout des notes a vérifié l'égalité exacte de tous les champs mécaniques et des attaques de niveau zéro ; seul `gameplayNote` change.

Valeurs de l'attaque résolue au niveau zéro, sans charge ni modificateur d'équipement. Les pixels sont ceux de la simulation. Les coefficients des techniques de mêlée et de charge s'appliquent ensuite dans leurs systèmes respectifs.

| Modèle | Dégâts de référence | Portée | Récupération entre attaques | Ressource / limite conservée |
| --- | ---: | --- | --- | --- |
| Combistick City | 30 | Lancer 550 px ; mêlée 145 px | 0,43 s | 12 endurance ; un exemplaire porté, récupérable |
| Combistick Feral | 30 | Lancer 550 px ; mêlée 145 px | 0,43 s | 12 endurance ; un exemplaire porté, récupérable |
| Épée Golden Angel | 29 | Mêlée 124 px | 0,36 s | 10 endurance ; deux cibles au maximum par coup |
| Lance-lances Feral | 38 | 1 000 px | 0,68 s | 2 endurance et une munition par tir ; trois tirs avant réarmement de 1,25 s |
| Plasmacaster Jungle | 34 | 820 px | 0,65 s | 22 énergie ; chauffe 22 sans charge, refroidissement 18 par seconde |
| Smart Disc City | 70 | 760 px | 7 s | 20 énergie ; un disque en vol, quatre contacts sur l'aller et le retour réunis |

Le Combistick City présente deux états historiques pour une seule arme. La vue compacte et la demi-lame séparée du Feral ne constituent pas une vue complète étendue ni une preuve de cinématique interne. Les deux armes utilisent déjà la mêlée, le lancer et la récupération physique ; en l'absence de l'exemplaire porté, la mêlée utilise les lames de secours.

L'épée Golden Angel conserve sa lame fixe visible et son fourreau compagnon, sans transformation cachée. Le lance-lances Feral produit un projectile et consomme une munition par tir : les trois canaux visibles ne commandent pas trois tirs indépendants ou simultanés. Son profil possédait déjà une capacité abstraite de trois tirs et un réarmement de 1,25 seconde ; ces réglages sont conservés exactement et ne certifient pas un chargeur amovible.

Le canon Jungle conserve tir, charge, chauffe et refroidissement. Son support visuel reste un accessoire compagnon ; le bras articulé équipé séparément garde son action propre de stabilisation. Le Smart Disc City garde son guidage, son rappel, sa limite globale de quatre contacts et sa récupération de sécurité quand le retour échoue. La découpe de sa vue frontale n'ajoute pas d'état plié.

## Contrats et guides consultés

- `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, `package.json` et les suites de combat voisines de la branche inspectée.
- Documentation locale Next 16.3.5 : `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`. Le calcul demeure dans la simulation cliente existante.
- Références externes figées au commit `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9` : [moteurs personnalisés](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md), [game feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md) et [physique](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/physics-tuning/SKILL.md). Leur adaptation réutilise le solveur du projet, sans moteur ni dépendance ajoutés.

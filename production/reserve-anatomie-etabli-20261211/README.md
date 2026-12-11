# Réserve, anatomie et établi — preuves du 11 décembre 2026

## Portée de cette livraison

Ce dossier accompagne [la description du changement](../../docs/reserve-anatomie-etabli-v264-20261211.md), préparée sur `fix/reserve-anatomie-etabli-20261211` depuis `a7fc0084ca74bf8974ec9629da40019b8034bb28` (branche d’intégration de la PR 321). Les nouveaux fichiers sont destinés à la revue du lot ; leur présence ne déclare pas le jeu déployé ni l’ensemble de la Bible terminé.

Les trois périmètres sont : pupitre et grands secteurs de Réserve avec largage 2D ; familles Hornhead/Spiked/Upgraded, mandibules, biomasks et raccord de peau ; inspection et options visibles de l’établi.

## Résultats après gel des sources

| Contrôle | Résultat | Preuve et portée |
| --- | --- | --- |
| TypeScript strict du delta | **57 fichiers, PASS** | [Rapport détaillé](checks/typescript-details.json), dépendances réelles résolues, aucun fichier changé pendant le contrôle. Il ne s’agit pas du `tsc` complet du dépôt. |
| ESLint | **75 fichiers, PASS** | [Rapport détaillé](checks/eslint-details.json), zéro erreur et zéro avertissement. La note Babel sur la taille de HuntCanvas est une information du générateur, pas une suppression d’erreur. |
| Réserve desktop/mobile | **21 contrôles, PASS** | [Rapport navigateur](../reserve-expanse-v3-20261211/report.json), 87 assets natifs, aucune image manquante ni erreur JS, aucune source modifiée pendant la recette. |
| Établi desktop/mobile | **18 contrôles, PASS** | [Rapport navigateur](workshop/report.json) et [79 empreintes](workshop/source-hashes.json), aucune image manquante ni erreur JS. |
| Habitat historique et attache biomask | **29/29** | [Journal TAP](checks/habitat-and-biomask-tests.tap) et [contexte](checks/habitat-and-biomask-tests.json). |
| Cinq suites de terrains historiques | **80 contrôles réussis** | [Journal](../reserve-expanse-v3-20261211/historical-fixtures-regression.log), scénarios et assertions conservés. Ce journal contient aussi la première tentative de composition, corrigée dans la ligne suivante. |
| Composition dense du largage | **9/9** | [Journal final](../reserve-expanse-v3-20261211/historical-composition-regression.log), inclut le renderer mobile et le cartouche focal compact. |
| Anatomie et son contrôle navigateur | **20/20** | Résultat de l’exécution de l’agent anatomie et [captures](../workshop-v264/anatomy-review/). Le stdout de cette commande n’a pas été enregistré dans un fichier ; il n’est pas reconstitué ici. |

Les invocations se recoupent : **ces nombres ne s’additionnent pas en un total de tests uniques**. Les empreintes des sources vérifiées ont été comparées une dernière fois aux fichiers préparés pour le commit. Le [résumé machine](validation-summary.json) décrit exactement cette portée.

## Ce que les recettes ont exercé

La Réserve lance la préparation par son interface, affiche le vaisseau équipé et les individus du manifeste, laisse jouer la chute et l’ouverture du parachute, rejoint le terrain, déplace le joueur, puis vérifie pause/rechargement et passage de la séquence. Les résolutions sont 1440 × 960 et 390 × 844 ; le mouvement réduit est également contrôlé. Les tests physiques vérifient les quatre réserves ; la recette jouée est celle de Vharuun.

L’établi sélectionne puis recharge Hornhead, Spiked et Upgraded, décode les neuf vues arrière, emprunte le masque Hornhead sur Upgraded, ajoute des mèches modulaires avec couleur et parure, compare les pixels après changement des crocs, fait jouer une expression et contrôle la conservation de l’équipement. Le passage de l’ancienne tête statique à la tête de référence vérifie la désactivation puis la réactivation des contrôles, avec conservation des crocs longs. Aucun débordement horizontal à 390 px.

Le contrôle anatomique compare DOM et Canvas, vérifie la conservation du bitmap pendant douze changements de pose et examine **427 pixels communs entre tête et torse Upgraded sans écart de couleur**. Les attaches de lentilles/respirateur sont testées au repos et en course dans les deux orientations. Les captures ont aussi permis d’identifier puis de corriger le visage absent dans l’ancienne tête Spiked.

## Échecs rencontrés et résolution

La [première passe regroupée](checks/behavioral-tests-initial.json) comportait 173 tests, dont 148 réussis et 25 échecs. Le [journal original](checks/behavioral-tests-initial.log) est conservé. Vingt assertions échouaient parce que sept images natives n’étaient pas présentes dans ce checkout partiel ; elles ont été restaurées avec vérification de leur SHA Git au commit de base. Cinq scénarios utilisaient le nouveau monde par défaut avec les identifiants et coordonnées de l’ancien monde.

Les préparations de six suites historiques précisent désormais `worldId: 'vharuun'`. Les scénarios, coordonnées, options de surcharge et assertions sont conservés. Le test de composition a ensuite révélé un défaut de présentation réel sur une ancienne formation mobile serrée : un nom focal compact de 110 px a été ajouté lorsque les formats ordinaires ne tiennent pas, en conservant l’interdiction de recouvrir corps et HUD. La recette Réserve a été rejouée après ce changement.

Un processus Chromium de l’établi s’est arrêté lors d’une tentative sous plusieurs contrôles simultanés, sans erreur JavaScript de page. La cause exacte n’a pas été établie. La relance à froid, puis la dernière recette avec le contrôle de l’ancienne tête, passent ; aucune correction de moteur n’a été présentée comme nécessaire pour cet arrêt isolé.

Les tentatives de TypeScript global ont dépassé la mémoire disponible. Elles ne sont pas comptées comme réussies. Le contrôle strict ciblé ci-dessus est réussi ; la construction et le GameClient complets restent à vérifier dans l’intégration.

## Reproduction des principaux contrôles

```bash
YAUTJA_RESTORATION_TYPES_BASE=a7fc0084ca74bf8974ec9629da40019b8034bb28 \
YAUTJA_RESTORATION_CHECKS_OUTPUT=production/reserve-anatomie-etabli-20261211/checks \
node --max-old-space-size=4096 scripts/check-restoration-types-20261208.mjs

node scripts/qa-reserve-expanse-browser-v3.mjs
node scripts/qa-hunter-workshop-v264.mjs

CHROMIUM_PATH=/tmp/chromium \
ANATOMY_V264_OUTPUT=production/workshop-v264/anatomy-review \
node --test tests/hunter-anatomy-v264.test.mjs \
  tests/hunter-anatomy-browser-v264.test.mjs \
  tests/biomask-modular-fit-v1.test.mjs tests/hunter-morphology-v186.test.mjs
```

Le chemin du navigateur doit correspondre à une installation Chromium disponible. Les commandes détaillées des invocations racine sont enregistrées dans les JSON de `checks/`. Les images natives manquantes dans un checkout partiel ne sont pas remplacées par des placeholders dans les preuves.

## Art, inventaire et limites

Le [manifeste de livraison](release-manifest.json) distingue code/documentation et **33 nouveaux fichiers PNG intégrés**. Ce compte comprend dix études (neuf dos et une face Upgraded), un atlas et ses quatre parures exportées, le kit Upgraded (corps complet, quinze parties, coiffure), et la tête Spiked corrigée. Il ne représente pas 33 créations anatomiques indépendantes.

[Registre graphique](../workshop-v264/art-export.json), [découpes et pivots Upgraded](../workshop-v264/upgraded-registration.json), [prompt exact de correction Spiked](../workshop-v264/spiked-head-generation.json), [briefs de production](../workshop-v264/generation-prompts.json).

Les dos sont des études fixes du gabarit équilibré. Les quatre nouveaux agencements de mèches sont des créations du jeu inspirées de PHG. Les faces ou surfaces cachées par les références sont reconstruites ; les quinze parties Upgraded proviennent de fenêtres chevauchantes du même dessin. Les statuts restent `generated-unvalidated` et `not-certified-1-to-1`. Les captures et tests techniques ne remplacent pas une validation artistique humaine.

Les recettes utilisent les composants et moteurs de production dans des fixtures isolées. Elles ne montent pas tout GameClient, ne certifient pas toutes les quêtes ni chaque équipement et ne constituent pas une mesure générale des performances.

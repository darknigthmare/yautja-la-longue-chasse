# V278 — preuves et reproduction

Le [rapport fonctionnel](../../docs/hunt-feedback-v278.md) décrit la prise à deux
mains, le repère dégagé et les limites de cette passe. Base locale comparée :
V277 `c0f430ad20ea52e8b129e6b4346ca1380c60497b`.

## Résultats à retenir

| Domaine | Résultat | Preuve |
| --- | --- | --- |
| Tests natifs | 169 cas distincts ; première suite 168/169, puis 30/30 sur les deux fichiers affectés | [Notes et décompte](checks/notes-validation.md), [première suite](checks/final-tests.json), [reprise finale](checks/final-runtime-cue-tests.json) |
| TypeScript strict ciblé | 3 fichiers de production, 865 sources résolues, zéro diagnostic | [Contrôle après correction du viewport](checks/final-types-after-viewport/typescript-details.json) |
| ESLint | 10 fichiers distincts, zéro erreur ou avertissement | [Sources V278](checks/final-eslint.json), [test runtime](checks/final-eslint-runtime.json), [recette finale](checks/final-eslint-browser.json) |
| Rendu natif Chromium | 12/12 contrôles, 96 ressources, 24 captures et une planche | [Essai final 05](visual/attempt05/report.json) |
| Revues indépendantes | Défaut hors champ corrigé ; recette de camouflage corrigée | [Repère](checks/review-trophy-cue.md), [portage et recette](checks/review-carry.md) |

Les 30 cas repris font partie des 169 cas distincts ; ils ne s'ajoutent pas à la
première suite. Aucun passage final unique 169/169 n'a été exécuté. Les contrôles
des 76 anatomies sont géométriques, et une variante modulaire est chargée dans la
comparaison native.

**Parcours monté en cours à la rédaction :** `mounted/attempt01` rejoue la recette
V277 sur les sources V278. Aucun résultat de réussite n'est encore attribué à ce
parcours. Le responsable de la passe doit finaliser ce bloc après lecture du rapport.

## Captures de l'essai final

- [Planche avant/après](visual/attempt05/carry-and-trophies-v278.png).
- [Portage vers la droite](visual/attempt05/current-01-carry-right.png) et [vers la gauche](visual/attempt05/current-02-carry-left.png).
- [Demi-tour avec inertie réelle](visual/attempt05/current-03-carry-turn.png).
- [Mouvements réduits](visual/attempt05/current-04-reduced-motion.png) et [gore réduit](visual/attempt05/current-05-reduced-gore.png).
- [Variante modulaire et bouclier rangé](visual/attempt05/current-06-modular.png).
- [Transition de camouflage après dépôt et réadmission](visual/attempt05/current-07-cloak.png).
- [Thermique](visual/attempt05/current-08-thermal.png), [électromagnétique](visual/attempt05/current-09-electro.png), [technologie Yautja](visual/attempt05/current-10-predtech.png).
- [Corps suspendu, repère à côté](visual/attempt05/current-11-suspended-right.png) et [orientation gauche](visual/attempt05/current-12-suspended-left.png).

Les PNG `baseline-*` du même dossier montrent V277 avec la même scène et les
mêmes ressources. Les empreintes des fichiers, sources et assets sont dans le
rapport de l'essai, avec les états physiques comparés.

## Reproduction

La comparaison crée un nouveau dossier `attemptNN` sans remplacer les précédents :

```sh
node scripts/qa-hunt-carry-visibility-v278.mjs
```

Elle ouvre trois processus distincts pour V277, V278 puis la comparaison exacte
des PNG. Les deux premiers chargent le véritable Canvas du jeu et ses ressources ;
le dernier ne recharge pas le jeu. Chromium est lancé avec
`--disable-accelerated-2d-canvas`. Aucun changement de production ne découle de
cette isolation. Les snapshots du driver et de la fixture utilisés sont conservés
dans l'essai final.

Les tableaux `command` des rapports de tests donnent les chemins exacts exécutés.
Reprise finale des deux fichiers concernés :

```sh
node --experimental-strip-types --test --test-concurrency=1 --test-reporter=spec tests/hunt-rituals-runtime-v270.test.mjs tests/hunt-trophy-cue-v278.test.mjs
```

Contrôle strict final :

```sh
YAUTJA_FEEDBACK_BASE_REF=c0f430ad20ea52e8b129e6b4346ca1380c60497b YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v278/checks/final-types-after-viewport node scripts/check-hunt-feedback-v270.mjs
```

Pour une nouvelle exécution à conserver, choisir un autre dossier de sortie du
contrôle strict afin de ne pas réécrire la preuve référencée ci-dessus.

## Historique et limites

- [Essai 01](visual/attempt01/report.json) : échec de la recette de camouflage ; la simulation avait correctement déposé le corps.
- [Essai 02](visual/attempt02/report.json), [essai 03](visual/attempt03/report.json), [essai 04](visual/attempt04/report.json) : arrêts de Chromium conservés ; cause indéterminée.
- [Essai 05](visual/attempt05/report.json) : 12 contrôles réussis, aucune erreur de page ou ressource manquante ; les essais ne s'additionnent pas.

Les corps suspendus des comparaisons utilisent un socket natif hydraté ; ce volet
ne prouve pas une interaction de hissage complète. Les changements ne déplacent
ni le véritable point de collecte ni ses règles de portée. Les preuves ne constituent
ni build complet, ni campagne intégrale, ni benchmark, ni certification artistique
1:1, ni déploiement.

Les revues sont datées de leur propre instant ; leurs mentions d'essais alors en
cours ne remplacent pas le résultat final 05. Les références externes épinglées
`game-feel` et `custom-engines` n'étaient pas accessibles, tandis que le guide local
et la documentation Next du dépôt ont été consultés.

La PR #290 reste la destination prévue, avec base `main`, brouillon et conflit
connu. Aucune publication ou fusion n'est attestée par ce README à ce stade.

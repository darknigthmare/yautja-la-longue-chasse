# V277 — preuves et reproduction

Le [rapport fonctionnel](../../docs/hunt-feedback-v277.md) explique les quatre changements et leurs limites. La base de cette passe est le commit V276 `16c05dc941aa4b8bcd0e7367a39f794fac069699`.

## Résultats finaux

| Domaine | Résultat | Rapport |
| --- | --- | --- |
| Régressions natives | 149/149, 19 fichiers | [JSON](checks/tests.json), [sortie complète](checks/tests.log) |
| TypeScript strict | 5 fichiers, 867 sources résolues, zéro diagnostic | [Détails](checks/typescript-details.json) |
| ESLint | 14 fichiers, zéro erreur, un avertissement préexistant `img` | [Détails](checks/eslint.json) |
| Composant monté | 9/9, 152 assets, 16 captures | [Parcours et portée](mounted/README.md), [attempt02](mounted/attempt02/report.json) |
| Visibilité et occlusion | 13/13, 65 assets | [Rapport](visibility/README.md), [attempt04](visibility/attempt04/report.json) |
| Mémoire vocale | 8/8 nouveaux parcours, 3/3 régressions V274 | [Rapport](biomask/README.md) |

Les nombres des essais précédents ne s’ajoutent pas aux résultats finaux. Les sources, ressources et captures des parcours finaux sont rapprochées dans [verification.json](verification.json). [evidence-manifest.json](evidence-manifest.json) inventorie les fichiers de preuve avec leurs empreintes.

## Captures à examiner

- [Suspension, avant/après vers la droite](visibility/attempt04/01-right.png).
- [Suspension, avant/après vers la gauche](visibility/attempt04/02-left.png).
- [Mouvements réduits](visibility/attempt04/03-reduced-motion.png) et [gore réduit](visibility/attempt04/04-reduced-gore.png).
- [Extraction effective vers la gauche](visibility/attempt04/08-extraction-left.png).
- [Corps suspendu dans le parcours jouable](mounted/attempt02/06-corpse-suspended-canvas.png).
- [Même corps après éloignement du joueur](mounted/attempt02/08-corpse-clear-view-canvas.png).
- [Empreinte sonore conservée après changement de sortie](biomask/qa/02-capture-output-choice.png).

Les comparaisons conservent le marqueur réel de la plaque d’unité, qui peut encore chevaucher la suspension. Les captures ne certifient pas une composition artistique complète.

## Reproduction

Le tableau `command` de [checks/tests.json](checks/tests.json) donne la commande exacte des 19 fichiers de tests, lancés séquentiellement avec Node et `--experimental-strip-types`. Les versions utilisées sont celles du verrou du dépôt et du cache de dépendances partagé décrit dans V276.

```sh
YAUTJA_FEEDBACK_BASE_REF=16c05dc941aa4b8bcd0e7367a39f794fac069699 YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v277/checks node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs
HUNT_MOUNTED_QA_SCOPE=full HUNT_MOUNTED_QA_SOFTWARE_CANVAS=1 node scripts/qa-hunt-feedback-mounted-v277.mjs
CHROMIUM_PATH=/tmp/chromium HUNT_VISIBILITY_OUTPUT=production/hunt-feedback-v277/visibility/reproduction node scripts/qa-hunt-ritual-visibility-v277.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium BIOMASK_QA_OUTPUT=production/hunt-feedback-v277/biomask/reproduction node scripts/qa-biomask-continuity-v277.mjs
```

Utiliser un dossier de sortie neuf pour conserver les preuves existantes. Le runner monté crée automatiquement le prochain dossier `attemptNN`. Le runner de visibilité lit ses deux fichiers de comparaison depuis `HEAD` : pour reproduire exactement la comparaison V276/V277 publiée, conserver V276 comme base dans une copie de travail et y appliquer les changements V277, comme lors de la recette.

## Essais conservés et portée

- [Tests avant adaptation de la préparation de portage](checks/tests-attempt01.json) : 144/149, puis correction du temps de préparation de la fixture ; aucune garde d’admission supprimée.
- [Sang avant correction](checks/blood-motion-baseline.log.gz) : trois régressions exposées ; elles sont incluses dans les 149 tests finaux.
- [Portage, reproduction avant/après](checks/carcass-transport-notes.md).
- [Historique de la recette montée](mounted/README.md) et [historique des comparaisons](visibility/README.md).
- [Baseline audio](biomask/baseline/report.json) : cinq échecs sur six parcours avant le raccord terminal.

La scène montée utilise les vrais boutons et le rAF, mais sa rencontre est préparée. La comparaison de rendu est une série de cadres natifs contrôlés. L’audio utilise le vrai lecteur et les MP3 d’origine. Aucun build complet, parcours intégral de campagne, benchmark, déploiement ou validation artistique humaine n’est revendiqué. La branche de PR demeure séparée du chantier général d’intégration avec `main`.

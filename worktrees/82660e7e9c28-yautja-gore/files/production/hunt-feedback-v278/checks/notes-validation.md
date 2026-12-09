# V278 — validation indépendante ciblée

Base locale : `c0f430ad20ea52e8b129e6b4346ca1380c60497b` (V277). Contrôles effectués le 9 décembre 2026 dans la copie isolée. Aucun fichier de production modifié par cette validation.

## Tests natifs

- Première suite : **169 tests, 168 réussis, 1 échec**, 22 fichiers ; aucun cas ignoré. Le module et le test du repère ont changé pendant la suite : `final-tests.json` le signale, et cette exécution n’est pas une preuve d’un instantané final uniforme.
- L’échec V270 attendait le retour d’un bouclier/trophée immédiatement après interruption du hissage. Le registre natif conserve pourtant `carryingCorpseId = body` après cette interruption ; les mains doivent donc continuer à tirer la sangle V278.
- Avec accord du responsable de la passe, seul `tests/hunt-rituals-runtime-v270.test.mjs` a été adapté : il vérifie le maintien du portage et le rangement des accessoires après interruption, puis appelle le vrai `drop` et exige mains libérées/accessoires visibles, sans reçu de suspension.
- Reprise finale des deux fichiers affectés : **30/30 réussis** (20 runtime V270, 10 repère V278), zéro cas ignoré et empreintes inchangées. Voir `final-runtime-cue-tests.json` et `.log`.
- Le sous-ensemble repère seul avait aussi réussi **10/10** ; il ne s’ajoute pas aux 30 cas. La couverture distincte porte sur **169 cas**, et non 199. Aucun unique parcours final « 169/169 » n’a été exécuté après les ajustements.

Les tableaux `command` des JSON donnent les commandes exactes. La commande de base est `node --experimental-strip-types --test --test-concurrency=1 --test-reporter=spec`, suivie des chemins de tests enregistrés.

## TypeScript et ESLint

- `scripts/check-hunt-feedback-v270.mjs` relancé après la garde de viewport avec `YAUTJA_FEEDBACK_BASE_REF=c0f430ad20ea52e8b129e6b4346ca1380c60497b` et `YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v278/checks/final-types-after-viewport` : **3 sources de production intégralement contrôlées**, 865 sources résolues, strict actif, zéro diagnostic/cible omise/mutation. Il ne s’agit pas du typecheck global ou d’un build de production.
- `final-eslint.json` : huit fichiers V278 ; `final-eslint-runtime.json` ajoute le test V270 adapté. Après isolation de la comparaison d’images, `final-eslint-browser.json` remplace les contrôles du driver et de la fixture et ajoute leur nouveau module de comparaison : **dix fichiers distincts** couverts, zéro erreur/avertissement, empreintes stables. Ce ne sont pas douze fichiers différents.

Dernière commande ESLint de la recette : `node node_modules/eslint/bin/eslint.js scripts/qa-hunt-carry-visibility-v278.mjs tests/browser/hunt-carry-visibility-v278.fixture.jsx tests/browser/hunt-carry-image-comparison-v278.mjs --format json`.

Reprise finale des tests : `node --experimental-strip-types --test --test-concurrency=1 --test-reporter=spec tests/hunt-rituals-runtime-v270.test.mjs tests/hunt-trophy-cue-v278.test.mjs`.

Les premiers résultats et leur échec restent conservés. Les contrôles Node et statiques ne certifient ni apparence dans le navigateur, ni fidélité artistique 1:1, ni performances.

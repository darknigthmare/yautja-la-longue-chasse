# V285 — correction du périmètre CI et audit V284

## Portée

Audit distant observé le **11 décembre 2026 à 10:33 UTC**, sur la tête V284
`e181d65f8fd5efa44cdf32b3717c72c3d12a31da` de la
[PR 312](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/312).
Le fichier [v284-github-audit.json](v284-github-audit.json) conserve les 47 workflows,
les 61 check runs, les causes observées et leurs liens sources.

Les vérifications locales ci-dessous concernent les corrections de configuration
et le raccordement des régressions V285 dans le checkout. Elles ne constituent ni une relance des workflows GitHub,
ni un typecheck complet, ni une nouvelle recette navigateur, ni une admission
de l'inventaire officiel.

## État distant V284

- 47 workflows `pull_request` : **38 succès, 9 échecs** ; aucun workflow `push`
  associé à cette tête.
- 61 check runs : **50 succès, 11 échecs**.
- Vercel : **READY** sur le commit V284 exact, en aperçu ; déploiement terminé
  le 10 décembre 2026 à 15:56:07 UTC.

### Quatre problèmes techniques de qualification

| Contrôle | Constat d'origine | Suite nécessaire |
| --- | --- | --- |
| [Companion V23 — combat-progression](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837529/job/149277420279) | 132 tests passent, puis quatre TS2307 proviennent de la copie archivée `production/phg-mimicry-arsenal-20261210/v284/isles/compile-diagnostic-01/harness-source/tests/browser/isles-phg-v284.fixture.tsx`. Ses imports relatifs se résolvent depuis l'archive. | Exclure ce fichier exact des racines TypeScript, garder ses octets et la vraie fixture de `tests/browser`. Correction locale vérifiée ci-dessous. |
| [Modular weapons — weapon-runtime](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837076/job/149277415318) | 516 tests passent, un fichier de test échoue au chargement : `tests/mimicry-qa-diagnostics-v282.test.mjs:9` reçoit ENOENT pour `scripts/qa-hunt-mimicry-management-v276.mjs`. | Ajouter ce script exact au sparse checkout `weapon-runtime`. Le job navigateur le sélectionnait déjà. Correction locale vérifiée ci-dessous. |
| [PHG native HuntCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837076/job/149277414400) | La recette Crossbolt rend 34 cas et charge 56 assets, sans ressource manquante ni exception navigateur. Deux gates sur 17 échouent : nombre exact de composants chargé/vide/compact/distant ; retour du carreau chargé après cooldown pendant que le projectile précédent est encore vivant. | Partir du rapport et de la capture d'origine conservés dans ce dossier. Le rapport reste `passed: false`. Les assertions de lifecycle et de rendu doivent être conservées. |
| [Universal colors](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837918/job/149277400078) | Le générateur de pigments refuse trois sources non affectées : `elder-sword-phg`, `feral-crossbolt-gun-phg`, `war-club-phg`. | Affecter explicitement les sources conservées après les révisions PHG, puis régénérer les données courantes depuis leurs PNG. |

Avant Crossbolt, le job PHG valide l'obstruction mobile avec Web Audio, la
programmation et gestion des dispositifs, la fin réelle des voix, l'expiration
des voix interrompues, la pause/stéréo/musique Isles, l'obstruction vocale distante,
les reçus faciaux continus, le masque PCM en cours de voix et les révisions visuelles
PHG. La recette artistique précédente valide également 26 poses, 62 assets et
10 contrôles. L'étape Isles PHG V284 qui suit Crossbolt est **skipped** dans ce run.
Les jobs Isles V277 multiclient et receiver sont verts.

### Inventaire officiel : cinq comparaisons refusées

Les jobs [dialogue](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837791/job/149277399517),
[pod-systems](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837273/job/149277398489),
[candidat Asset raccords](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837034/job/149277405443),
[interior](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837031/job/149277396740)
et [V94 models](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837324/job/149281273302)
échouent sur la même comparaison V113 :

| État | Octets | SHA-256 |
| --- | ---: | --- |
| Inventaire courant déclaré | 1 296 281 | `bcff72b31e1635e2fc471cc42f436b3e31f6e6c318f2d301a7ed08c09682cf88` |
| Candidat produit par le générateur officiel | 1 306 469 | `879ee9e458f61b9a94695ae2a654d99fd9eb6ae60e0a947907d4d5464b025848` |

Le reçu du candidat identifie **6 742 fichiers runtime**, 2 764 309 338 octets
d'entrées, le commit V284 exact, `committedInventoryUnchanged: true`,
`CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`.
Le candidat demeure non admis. La comparaison et les inventaires protégés sont
préservés ; aucune ancienne preuve n'est remplacée.

Le [job fonctionnel Asset raccords](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837034/job/149277404933)
passe. Dans V94, les groupes application, history et les régressions ciblées
passent. L'[agrégateur final](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837324/job/149353644113)
échoue parce que le groupe models a échoué ; ce rouge n'ajoute pas une nouvelle
erreur de compilation.

### V131 : acquisition du runner

L'[annotation GitHub V131](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837717/job/149277399069)
a été lue dans la page publique : « The job was not started because it repeatedly
failed to be acquired (5 attempts). » Aucune étape ni aucun code n'a été exécuté ;
les logs renvoient 404 BlobNotFound. Aucune relance n'a été faite pendant cet audit.

### Vercel

Le [déploiement HSY5b61dWXiYBcNVFpctoFWDEqDC](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/HSY5b61dWXiYBcNVFpctoFWDEqDC)
est READY, sans erreur d'alias, sur la branche et le commit V284 exacts.
L'[aperçu correspondant](https://yautja-la-longue-chasse-5nthrg6ak-darknigthmares-projects.vercel.app)
est issu de Git, avec `target: null`. Ce constat établit la construction et le
déploiement de l'aperçu ; la jouabilité du navigateur déployé n'a pas été vérifiée
dans cet audit.

## Corrections locales V285

Les changements de configuration suivants sont pris en charge par ce lot CI :

1. `tsconfig.json` ajoute l'exclusion du fichier TSX archivé exact qui a produit
   les quatre TS2307. Les options du compilateur et les motifs `include` restent
   identiques. La vraie fixture V284 demeure une racine du programme.
2. `.github/workflows/modular-weapons-gameplay.yml` ajoute
   `/scripts/qa-hunt-mimicry-management-v276.mjs` au sparse checkout
   du job `weapon-runtime`. Les autres fichiers, étapes, assertions et gates
   de ce workflow restent sélectionnés comme auparavant.
3. `.github/workflows/yautja-universal-colors.yml` sélectionne le nouveau reçu
   `production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json`
   et le rapport `production/phg-mimicry-arsenal-20261211/v285/pigments/coverage.json`
   dans son sparse checkout et ses filtres de déclenchement `pull_request` et `push`.
   Les cinq régressions Python de provenance `revisionOf` sont exécutées avant
   le `--check` du générateur déjà présent. `/app/` et `/tests/` sélectionnent déjà
   les nouvelles données et le test Python ; aucun autre périmètre n'est élargi.
4. Le runner `scripts/test-phg-continuation-v276.mjs` ajoute le test
   `tests/yautja-click-articulation-v285.test.mjs`, en conservant ses 52 fichiers
   précédents. Le workflow modular ajoute les chemins exacts, le lint et le script
   navigateur nécessaires. La nouvelle étape écrit dans
   `${{ runner.temp }}/phg-native-ui-v285/click-articulation`. Les quatre têtes V62
   sont servies par le serveur existant depuis les blobs Git du HEAD épinglé ;
   aucun dossier public supplémentaire n'est sélectionné. Le nom de l'artefact et
   son préfixe temporaire deviennent `phg-native-ui-v285`. Les noms des recettes
   et variables d'environnement antérieures, notamment V284, sont conservés.

### Vérifications exécutées

Le reçu [local-ci-scope-verification.json](local-ci-scope-verification.json)
conserve les commandes, les versions, les différences exactes et les empreintes.

- TypeScript **5.9.3** : `parseJsonConfigFileContent` sur les
  configurations avant/après, dans le checkout local. **2 265 → 2 264 racines**,
  aucun diagnostic de configuration, exactement la copie archivée retirée,
  aucune autre racine ajoutée ou retirée. La fixture native reste incluse.
- Git : `sparse-checkout check-rules --no-cone --rules-file` appliqué aux motifs
  réels du workflow et à tous les chemins suivis du commit V284.
  **11 295 → 11 296 chemins sélectionnés**, exactement le script attendu ajouté,
  aucun chemin retiré.
- `node --test --test-reporter=tap --test-concurrency=1 tests/mimicry-qa-diagnostics-v282.test.mjs` :
  **6 réussites, 0 échec**, sortie conservée dans
  [mimicry-qa-diagnostics-v282.tap](mimicry-qa-diagnostics-v282.tap).
- Octets de la copie archivée, de la vraie fixture et du script de diagnostic
  comparés au commit V284 et conservés intégralement.

Le comptage TypeScript porte sur les fichiers matérialisés dans ce checkout.
La comparaison des sélections sparse porte sur tout l'arbre Git V284.
Cette vérification ne remplace pas un futur typecheck complet ou les contrôles
distants de la nouvelle tête.

Le suivi [pigment-ci-scope-verification.json](pigment-ci-scope-verification.json)
enregistre l'inspection des **136 workflows YAML** du checkout. Seul
`yautja-universal-colors.yml` exécute directement le générateur et les tests arsenal
concernés. Les sélecteurs dynamiques V112/V113 du workflow V94 ont aussi été relus
et ne sélectionnent pas ce test. Git `sparse-checkout check-rules` vérifie, sur
tous les chemins suivis V284 et les deux nouveaux chemins, **11 395 → 11 396**
fichiers sélectionnés : seul le nouveau reçu s'ajoute, aucun chemin n'est retiré.
Le test Python était déjà couvert par `/tests/`. Une comparaison structurelle YAML
confirme que les autres options et gates de ce workflow sont inchangés.

Le suivi complémentaire
[pigment-ci-scope-verification-v2.json](pigment-ci-scope-verification-v2.json)
ajoute ensuite le nouveau rapport `coverage.json`, conformément au raccordement
du catalogue actif V285. La première observation est conservée. Le contrôle final
de sélection devient **11 395 → 11 397** : exactement le reçu et le rapport V285
s'ajoutent aux deux filtres et au sparse checkout, sans autre modification du
périmètre. L'audit de couverture est lui aussi invoqué par ce seul workflow.

Le suivi [face-ci-scope-verification.json](face-ci-scope-verification.json)
vérifie ensuite le raccord des visages sur l'arbre V284 complété des sept sources
concernées. Le runner contient **53 fichiers de test**, avec une seule addition ;
sa syntaxe et son lint passent. Git sélectionne **11 298 → 11 300** fichiers pour
`weapon-runtime` (script de diagnostic déjà documenté et nouvelle recette) et
**9 987 → 9 988** pour `phg-native-ui` (nouvelle recette seulement), sans retrait.
Les sept sources visages sont couvertes, ainsi que le serveur natif requis.
Les neuf nouveaux chemins de déclenchement et cinq ajouts au lint sont contrôlés
exactement. Après retrait de ces ajouts autorisés et restauration du nom temporaire,
la structure YAML est identique à V284 : les anciennes gates sont conservées.
TypeScript sélectionne alors **2 267 → 2 266 racines** dans le checkout enrichi,
sans diagnostic de configuration. L'unique retrait reste l'archive diagnostique ;
les fixtures natives V284 et V285 et le nouveau module de timing sont inclus.

## Protocole d'admission étudié en lecture seule

Le [plan d'admission](inventory-admission-protocol.md) détaille les commandes
existantes, le commit source à figer, les preuves brutes, les deux revues
indépendantes, la conservation de l'admission précédente et les coûts observés.
Aucun candidat V285, aucune décision d'admission et aucune modification de
politique ou de gate d'inventaire ne sont produits par cet audit.

## Artefact Crossbolt d'origine

Artefact GitHub **16427272961**, `phg-native-ui-v284`, du workflow **48581837076**.
Le ZIP téléchargé compte 4 849 414 octets ; son SHA-256 est
`8b5711dbec635138ec4720c3b98dda1d5f1d7a96c480e2aed1154e499f96808a`.
Seuls les deux fichiers Crossbolt utiles sont copiés ici, sans transformation :

- [Rapport natif V284](v284-artifact/crossbolt-v284/report.json)
  — SHA-256 `1312293842927bc802e05451f98549b861f306b7a3fb469b77c2e22a51d09470`.
- [Capture native V284](v284-artifact/crossbolt-v284/crossbolt-native.png)
  — SHA-256 `3a7ecceb23aec84fb036c213984782d2619948b4308b3571ab156263d32066ae`.

La [provenance](v284-artifact/artifact-provenance.json) conserve le chemin original
dans l'archive, les tailles, les empreintes, le commit et les identifiants GitHub.
Ces fichiers documentent l'échec V284 et ne sont pas une qualification du runtime V285.

## Références de mise en œuvre consultées

`AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, `docs/gamedev-skill-sources.json`,
`package.json`, les scripts CI et diagnostics de la branche, ainsi que la
documentation TypeScript livrée avec Next 16.3.5 dans `node_modules/next/dist/docs/`.
Le [routeur gamedev épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/SKILL.md)
et sa [référence moteurs personnalisés](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md)
servent à garder les vérifications proportionnées au changement de configuration.

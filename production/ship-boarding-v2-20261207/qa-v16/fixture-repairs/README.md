# V16 — réparations des vérifications historiques et revues croisées

## Portée et chronologie

Ce dossier conserve les preuves du lot de réparations exécuté le **8 décembre
2026**, depuis le commit publié
`1b221962caa98157764ec91f8ea2d58dbb36d756`, avec les modifications locales décrites
ci-dessous. **Les 30 tests et le contrôle natif de l'instrumentation ont précédé
la fin de l'intégration parallèle de la navigation, du rendu et du catalogue
V16. Ils ne qualifient donc pas à eux seuls l'arbre final V16.** Le rapport
global et son manifeste portent la qualification de cet ensemble intégré.

Ordre des opérations conservées :

1. Reproduction des trois suites historiques : **21 réussites, 9 échecs**.
2. Réparation des extractions et liaisons, puis **30/30 tests réussis** en
   **18 383,09588 ms**, sans échec, annulation ni test ignoré.
3. Vérification du nouvel observateur sur **deux issues du transport natif** :
   succès et repli physique, 471 frames chacune.
4. ESLint normal sur les quatre fichiers réparés : sortie vide, code de sortie
   observé **0**.
5. Trois tentatives du parcours navigateur `field`, toutes **non qualifiées**,
   détaillées plus bas. La première s'est arrêtée à 19:03:29 heure de Paris
   (18:03:29 UTC). Le journal de la troisième confirme Chromium prêt à
   19:08:22 heure de Paris (18:08:22 UTC).
6. Nouvelle vérification ESLint des quatre fichiers après l'ajout de l'option
   de rendu logiciel : sortie vide, code de sortie observé **0**.
7. Revues croisées en lecture seule de la navigation, du rendu et de la fixture
   V16 ; les constats et corrections relus sont résumés ci-dessous.

La constitution de ce dossier est une **copie documentaire** : aucun nouveau
test, navigateur, build ou commit n'a été exécuté pour la réaliser. Les neuf
fichiers de preuve ont été copiés octet pour octet ; leurs empreintes ont été
comparées aux fichiers temporaires d'origine lors de la copie. Le manifeste
global V16 est maintenu séparément.

## Réparations des quatre fichiers

| Fichier | Défaut reproduit et correction |
| --- | --- |
| `tests/gauntlet-mission-v141.test.mjs` | La recherche limitée aux 1 200 caractères suivant `<HuntCanvas` coupait l'attribut attendu. L'AST trouve maintenant l'unique montage JSX et vérifie structurellement le contrat `huntResumePayload?.gauntletVariantId ?? hunterGauntlet.equippedId`. |
| `tests/hunt-exploration-save-runtime.test.mjs` | Le contexte VM omettait `huntRetreatCheckpointValidV1`, et l'extraction historique de `stepGame` omettait sa nouvelle liaison de cycle natif. Le validateur réel est exporté ; le test d'ordre découverte/checkpoint exécute désormais le véritable `stepGame`, son déplacement et son checkpoint sur la même frame. Les substituts de cette simulation ont été supprimés. |
| `tests/hunt-jump-assist-runtime.test.mjs` | Les fermetures extraites omettaient notamment `openingActive` et `boardingNativeHuntLifecycleV14`. Les liaisons nécessaires sont fournies ; les attachements d'héritage et de persistance sont extraits de la production. Le substitut vide `attachHeritageField` a été supprimé. |
| `scripts/qa-skinning-canopy-durable-browser-20261109.mjs` | Le marqueur textuel cherchait un ancien `finish(..., "success")`. L'AST cible maintenant `updatePlayer → shipStep.completed → finish` et conserve intégralement l'expression native du résultat, notamment le choix succès/repli. Une option explicite de rendu logiciel et des jalons de lancement facilitent le diagnostic du navigateur. |

Les exigences de déplacement, de reprise, d'identité du gant et de validation
des sauvegardes sont conservées. Aucun stub métier permissif ni désactivation
de règle lint n'a été ajouté. Ce lot n'a modifié aucun fichier de production ni
workflow. Les modifications de production V16 appartiennent aux autres lots.

## Commandes et preuves locales

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/gauntlet-mission-v141.test.mjs \
  tests/hunt-exploration-save-runtime.test.mjs \
  tests/hunt-jump-assist-runtime.test.mjs
```

- [Reproduction avant correction](node-before.log) : 21/30, neuf échecs du harnais.
- [Résultat après correction](node-after-30-pass.log) : 30/30.

```sh
node scripts/qa-skinning-canopy-durable-browser-20261109.mjs \
  --check-instrumentation
```

Le [journal des deux issues natives](native-instrumentation-2-cases.log)
identifie le source `HuntCanvas` vérifié par SHA-256 :
`418a2f2e7430c8cc8b73d16a871cfc4cfbdcab8cdbcd10219830fad73f17808a`.
Le contrôle fait progresser le véritable transport avec `updatePlayer` et
`interact`, à partir de prérequis terminaux déclarés. Pour chaque issue,
l'observateur reçoit exactement le même objet que `finish`, juste avant lui,
et chacun est appelé une seule fois. Le succès reste `success` ; le repli reste
`abandoned` avec `physicalExtractionV1: true`. Les champs du résultat sont
comparés avec le véritable `resultFor`, en contrôlant séparément l'horodatage
de ses deux appels. Ce contrôle s'exécute dans Node : son rapport indique
explicitement `browserExecuted: false`.

```sh
node_modules/.bin/eslint \
  tests/gauntlet-mission-v141.test.mjs \
  tests/hunt-exploration-save-runtime.test.mjs \
  tests/hunt-jump-assist-runtime.test.mjs \
  scripts/qa-skinning-canopy-durable-browser-20261109.mjs
```

[Premier journal lint](eslint-four-files.log) et
[journal lint final](eslint-four-files-final.log) : fichiers vides conformes
aux exécutions réussies observées, code 0. Un fichier vide ne contient pas,
à lui seul, de code de sortie ; celui-ci est rapporté depuis le résultat de
la commande de la session. `git diff --check` ciblé était également propre.
Aucun full TSC local ni build Next n'a été lancé dans ce lot.

## Tentatives navigateur — aucune qualification de gameplay

Les trois tentatives utilisent une sortie distincte sous
`/tmp/boarding-v16-canopy`, avec un seul Chromium à la fois. Aucun de leurs
résultats ne doit être présenté comme un parcours réussi.

| Tentative | Configuration et observation | Preuves conservées |
| --- | --- | --- |
| 01 | `TMPDIR=/tmp/boarding-v16-canopy`, `SKINNING_CANOPY_QA_CASE=field`, exécutable par défaut `/usr/bin/chromium`. Le wrapper tente `/usr/lib/chromium/chromium`, absent, avec sortie enfant 127. Échec avant toute page ; `browserExecuted: false`, zéro check et zéro capture. | [Journal](browser-attempt-01.log), [rapport natif du runner](browser-attempt-01-report.json). |
| 02 | Même cas, avec `CHROMIUM_EXECUTABLE=/tmp/chromium`. Un profil Chromium apparaît, mais aucun contrôle métier ni capture n'est produit. Tentative interrompue par Ctrl-C, code de sortie 130. | [Journal d'observation](browser-attempt-02.log). Le processus n'avait produit aucune sortie ; la note est ajoutée après l'arrêt. Aucun `report.json` n'a été produit. |
| 03 | Même exécutable, `DEBUG=pw:browser` et `SKINNING_CANOPY_QA_SOFTWARE_RENDERING=1` : `--disable-gpu` et retrait de `--disable-dev-shm-usage` des arguments par défaut. Chromium **158.0.8127.0** est prêt et la page est créée, puis aucun check/capture n'est atteint après environ quatre minutes. Interruption par Ctrl-C, code 130. | [Journal de lancement et d'observation](browser-attempt-03.log). La dernière ligne est une note ajoutée après l'arrêt ; aucun `report.json` n'a été produit. |

Les sorties d'origine étaient respectivement
`SKINNING_CANOPY_QA_OUTPUT=/tmp/boarding-v16-canopy/field-attempt-01`,
`field-attempt-02` et `field-attempt-03`. Chaque commande lançait
`node scripts/qa-skinning-canopy-durable-browser-20261109.mjs`.

Le journal 03 contient une erreur d'accès à `localStorage` sur le document
initial ainsi que des messages système Chromium. **Ces messages ne permettent
pas d'établir la cause du blocage après création de la page.** Aucun OOM observé
ne justifie de l'attribuer formellement à la mémoire ; aucune régression métier
n'a été démontrée par ces tentatives. Aucun rapport manquant n'a été reconstitué
ou remplacé par un rapport de réussite. Le créneau navigateur a été libéré
après l'arrêt de la dernière tentative.

## Audits V16 et corrections relues

Ces constats proviennent de revues de sources, sans nouveau test ni navigateur
lancé par le relecteur. Les exécutions des suites et du parcours V16 final sont
suivies dans le rapport global.

### Navigation

Fichiers relus : `shipBoardingDeckNavigationV16.ts`,
`shipBoardingFollowerNavigationV12.ts`, `huntInsertion.ts` et
`shipBoardingCaptivesV10.ts`.

**Cache d'échelles :** le cache était signé par valeurs géométriques, mais la
liaison avec un corps en escalade comparait les références des objets échelle.
Remplacer seulement `climbables` par des copies identiques, en conservant les
plateformes, pouvait donc faire perdre un trajet inchangé. Le constat a été
transmis à l'auteur ; la comparaison utilise maintenant l'identifiant unique
d'échelle. Le test ajouté conserve les plateformes, copie les échelles et
vérifie la poursuite du trajet. Cette correction a été relue.

L'auteur a aussi corrigé une limite de région praticable décalée d'un pixel
par rapport à la paroi : un corps réellement arrêté au contact pouvait sortir
du domaine du graphe. La frontière utilise désormais la tangence exacte du
solveur ; cette correction a été relue.

Aucun autre blocage concret trouvé lors de cette revue : chemin d'abordage
borné à son contexte, branches ordinaires conservées, dégâts et statuts
traités après le mouvement, cache et trajets transitoires. Les captifs
recopient explicitement leurs champs existants, sans nouveau `climbing` ni
waypoint dans leur sauvegarde. Ces observations ne constituent pas une mesure
de performance ni une garantie générale de tous les mondes possibles.

### Rendu et vérification artistique

Fichiers relus : `shipBoardingArtV16.ts`, raccords `HuntCanvas.tsx` et
`ShipBoardingV1.tsx`, `ship-boarding-art-v16.test.mjs`, fixture et runner V16.

- **Complétude :** les tests pouvaient accepter un catalogue ne contenant que
  l'attente et le portage. Le contrat exige maintenant l'ensemble exact des
  14 IDs ; le catalogue était encore en cours de livraison pendant la revue.
- **Secours visible en portage :** la passe dépendait de la disponibilité de
  l'image portée. En cas d'échec, le personnage de secours était dessiné
  derrière le chasseur opaque. Elle dépend maintenant du véritable statut
  `carried`, avec vérifications d'image absente et de mauvaises dimensions sur
  les deux passes. La correction a été relue.
- **Preuve en situation :** le runner attend maintenant les dessins réels de
  13 ressources pendant le parcours, avant de créer la galerie. L'attente est
  facultative dans ce parcours. La galerie travaille sur des clones et ne
  peut pas alimenter rétroactivement les compteurs capturés auparavant.
- **Montages déclarés :** ennemis initialement désactivés, positions/caméra
  préparées, appel direct du helper de dégâts et placement au sas sont
  explicités. La fermeture attend le vrai hold, `hatchSealed` et le passager
  `embarked`, sans écrire ces champs.

Les mécanismes suivent les points d'interaction du reducer sous la
transformation de caméra existante. Le préchargement est gardé par le contexte
d'abordage natif ; le rendu n'ajoute pas de demande de ces textures aux
chasses ordinaires ni de champ aux checkpoints. Les passagers embarqués sont
masqués. Aucun autre blocage concret n'a été trouvé dans la revue finale.

**La revue de code, le décodage PNG et les contrôles d'alpha ne sont pas une
approbation artistique humaine ni une certification de fidélité canonique
1:1.** Cette qualification reste distincte, comme l'indiquent les métadonnées
et le rapport global V16.

# Réserve V9 — preuves de continuation du 11 décembre 2026

## Résultat et source qualifiée

La recette locale finale termine avec **23 contrôles navigateur réussis et 13 captures**, sans exception de page ni ressource manquante imprévue. Les régressions ciblées terminent à **119/119**, le typage strict à **14 cibles sans diagnostic** (`PASS_SCOPED`), le lint à **25 fichiers sans diagnostic ESLint**, et le contrôle des exports à **8 modèles / 16 vues**.

Le [rapport navigateur brut](report.json) reste disponible seul, sans réécriture. La [synthèse structurée](summary.json), la [vérification des entrées](input-verification.json), le [manifeste des membres](evidence-manifest.json) et le [reçu d’intégrité](archive-receipt.json) sont des documents nouveaux, distincts des reçus originaux. L’[archive complète](reserve-v9-proofs.zip) contient les sorties finales, les trois tentatives antérieures et les journaux locaux.

La source publiée est [`b1b95cb70b925251f4edcd374646c47f3459d24c`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/b1b95cb70b925251f4edcd374646c47f3459d24c), arbre `fc26bb1f4bf7d6ce7a01237b5dec82a4365343d3`, sur la branche de la [PR 314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314). Le `gitHead` des rapports bruts reste `d51d165e76fbd6731d8d6d38e4ee7270bc70e909` : il désigne la base utilisée pour lire les ressources absentes du checkout clairsemé, alors que le code exécuté venait du worktree V9 et possédait ses propres empreintes. Cette différence est explicitée dans `sourceBasis`, sans remplacement rétroactif du SHA des rapports.

**973 sources et 156 ressources, soit 1 129 chemins distincts, correspondent exactement aux blobs du commit publié.** Chaque blob a été relu avec `git cat-file --batch`, puis haché indépendamment. La vérification ne se fonde pas sur le seul nom de branche ou sur le HEAD local.

Ce dossier n’annonce aucun résultat de CI distante, aucune admission de l’inventaire runtime officiel, aucune fusion et aucun déploiement. Ces opérations possèdent leurs propres reçus. Les preuves V8 restent intactes dans leur dossier historique.

## Ce que joue la recette navigateur

Exécution finale le **11 décembre 2026, de 11:51:21 à 11:53:18, Europe/Paris (CET)**. Les horodatages UTC originaux sont conservés dans les JSON. Navigateur : **Chromium 158.0.8127.0**, quatre processus de scénario fermés, aucune page déclarée en crash.

| Scénario | Surface | Parcours effectivement contrôlé |
| --- | --- | --- |
| Jaguar natif, capture et recapture | 1440 × 900 | Repli d’origine pendant le retard des PNG ; chargement natif en pause ; déplacement, filet et sécurisation à portée ; rechargement ; retour physique au vaisseau ; admission unique en stase ; largage ; rechargement en vol ; recapture vivante ; retour et archivage du même individu. |
| PNG facultatifs retardés sur mobile | 390 × 844, mouvements réduits | Départ avec le repli disponible ; arrivée tardive de l’image native ; tick et manifeste inchangés pendant la pause. |
| PNG facultatifs absents | 1440 × 900, mouvements réduits | Réponses 404 délibérées sur les deux vues du jaguar ; représentation d’origine conservée ; départ payé autorisé. |
| Sol obligatoire absent, puis rétabli | 1440 × 900, mouvements réduits | Réponse 404 délibérée sur le sol ; terrain bloqué avant son premier tick ; nouvelle tentative sur la vraie ressource ; reprise du même départ sans nouveau coût ni manifeste. |

Les composants de production `HuntCanvas`, capture, registre de stase et terrain Réserve sont montés avec leurs réducteurs et writer canoniques. Les commandes de déplacement, de filet, d’interaction et de retour sont jouées au clavier et au pointeur. Le rang, les chasses passées et la possession d’un netgun sont des **prérequis déclarés**. La fondation du clan et l’acquisition du vaisseau personnel V161 passent par leurs réducteurs. Aucune position de corps, santé, contention, preuve de capture ou compteur n’est injecté pour obtenir le parcours.

`GameClient` n’est pas monté : ce résultat ne vaut pas navigation personnelle complète depuis le menu principal. Les points d’observation renvoient des copies de l’état ; le compteur de `drawImage` transmet les arguments originaux. Les fautes réseau affectent la livraison des ressources. Le rapport distingue **14 enregistrements de fautes délibérées** des erreurs imprévues, qui sont absentes.

Les reçus complets (`browser-receipts.json`) conservent quatre scénarios, 29 enregistrements d’entrées et une transition graphique mobile avant/après. Les checkpoints joués sont conservés dans `played-checkpoints.json`.

### Captures conservées

Les trois PNG sont des exports des pixels du Canvas natif sous le dialogue DOM de pause. Les dix JPEG montrent le viewport réel. Aucun montage ni remplacement d’animal n’a été effectué dans ces captures. Les fichiers se trouvent dans le membre `outputs/reserve-native-models-v9-final/` de l’archive.

| Fichier | Nature |
| --- | --- |
| `desktop-canvas-original-fallback.png` | PNG, pixels Canvas natifs |
| `desktop-canvas-native-jaguar.png` | PNG, pixels Canvas natifs |
| `desktop-jaguar-secured.png` | PNG, pixels Canvas natifs |
| `desktop-jaguar-stasis.jpg` | JPEG, viewport réel |
| `desktop-jaguar-freefall.jpg` | JPEG, viewport réel |
| `desktop-jaguar-recaptured.jpg` | JPEG, viewport réel |
| `desktop-jaguar-returned.jpg` | JPEG, viewport réel |
| `mobile-stasis-delayed-source.jpg` | JPEG, viewport réel |
| `mobile-deployment-delayed-source.jpg` | JPEG, viewport réel |
| `mobile-deployment-loaded-native.jpg` | JPEG, viewport réel |
| `desktop-deployment-missing-optional.jpg` | JPEG, viewport réel |
| `desktop-required-terrain-blocked.jpg` | JPEG, viewport réel |
| `desktop-required-terrain-recovered.jpg` | JPEG, viewport réel |

## Raccord exact des octets

| Entrées relues | Nombre | Résultat et portée |
| --- | ---: | --- |
| `sourceHashes` du navigateur final | 973 | 21 353 141 octets ; worktree et commit publié identiques à chaque empreinte enregistrée. |
| `assetHashes` du navigateur final | 156 | 41 127 555 octets ; 154 ressources du worktree et 2 blobs lus à la base Git exacte ; toutes identiques aussi au commit publié. |
| Entrées résolues du typage | 1 638 | Toutes les empreintes locales correspondent au reçu, dépendances incluses ; cela ne signifie pas 1 638 fichiers contrôlés sémantiquement. |
| Configuration du typage | 6 | Options, packages, compilateur et script conformes aux empreintes finales. |
| Cibles du lint | 25 | Octets actuels identiques aux blobs publiés ; le journal brut de lint ne contient pas lui-même un inventaire de sources. |
| Sources et exports graphiques | 24 | 8 GLB et 16 PNG conformes au manifeste, au worktree et au commit publié ; les 8 GLB correspondent également à la base V8 exacte. |

Les deux lectures de ressources depuis Git sont `/game/sprites/v8/ecology/earth/jaguar-sheet.png` et `/game/hud/field/target-acquiring.webp`, au commit `d51d165e76fbd6731d8d6d38e4ee7270bc70e909`. Aucune lecture d’une branche flottante n’est substituée à cette origine.

La [vérification graphique et des sources de qualité](native-and-quality-verification.json) conserve aussi les empreintes du manifeste, du générateur et des deux références de modèle/rendu. Le rapport navigateur conserve les empreintes de ses bundles JavaScript/CSS, servis en mémoire ; les octets de ces bundles ne font pas partie de cette archive. Les sources publiées, la recette et les dépendances verrouillées permettent leur reconstruction.

## Qualité locale et reproduction

Les résultats sont bornés aux commandes ci-dessous. Le [relevé des commandes](quality-execution-receipt.json) est rédigé après exécution à partir des résultats observés par l’agent racine ; les journaux originaux sont archivés sans transformation. Il ne se fait pas passer pour un reçu produit au lancement du processus.

Les **119 tests** du journal `outputs/reserve-native-v9-local/regressions-final.log` proviennent de cette commande, terminée avec le code 0 :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/reserve-isles-native-art-v9.test.mjs \
  tests/reserve-required-assets-v9.test.mjs \
  tests/reserve-capture-native-preload-v9.test.mjs \
  tests/reserve-hunt-art-canvas-v5.test.mjs \
  tests/reserve-hunt-art-presentation-v5.test.mjs \
  tests/reserve-hunt-renderer-v1.test.mjs \
  tests/reserve-hunt-renderer-v2.test.mjs \
  tests/reserve-hunt-deployment-renderer-v1.test.mjs \
  tests/reserve-capture-catalogue-v2.test.mjs \
  tests/reserve-capture-panel-renderer-v2.test.mjs \
  tests/reserve-hunt-deployment-native-bounds-v9.test.mjs \
  tests/reserve-hunt-deployment-composition-v2.test.mjs
```

Le typage utilise les options du dépôt et la résolution réelle des imports. Il vérifie les diagnostics syntaxiques et sémantiques des **14 cibles nommées**, avec `strict: true`. Les **1 638 fichiers résolus** sont des entrées de compilation, pas autant de cibles de diagnostic. Ce contrôle ne remplace ni `tsc` sur tout le dépôt ni un build de production.

```bash
node --max-old-space-size=3072 scripts/check-reserve-continuation-v9-types.mjs \
  outputs/reserve-native-v9-local/types-final.json
node scripts/render-reserve-isles-native-v9.mjs --check
```

Le lint a été lancé par `subprocess` avec `node_modules/.bin/eslint` et les **25 chemins exacts** de `lint-final-targets.txt`. Son code de sortie est 0. Le journal conserve une note Babel sur la taille de `HuntCanvas.tsx`, sans diagnostic ESLint. Tous les chemins et arguments sont dans le relevé structuré ; ils ne sont pas remplacés par un glob plus large.

Pour une nouvelle recette navigateur, utiliser la version publiée du script, un Chromium compatible, et un **nouveau dossier de sortie**. `RESERVE_QA_CHROMIUM` sélectionne le binaire ; `RESERVE_NATIVE_V9_QA_OUTPUT` sélectionne le dossier. Une nouvelle exécution produit ses propres dates, empreintes et rapports ; elle n’écrase pas les présents reçus.

```bash
RESERVE_QA_CHROMIUM=/chemin/vers/chromium \
RESERVE_NATIVE_V9_QA_OUTPUT=outputs/reserve-native-models-v9-reproduction \
node scripts/qa-reserve-native-models-browser-v9.mjs
```

### Cas du débordement sous le pivot

Le défaut des vues trois-quarts est mesuré dans un **test de rendu SSR et de pixels source décodés**, avec une transformation affine indépendante. Pour huit animaux à Vharuun, zone `near`, tick **295**, viewport **390 × 600**, l’ancien emplacement du libellé Sanglier recouvrait **302 pixels alpha du PNG crocodile, dont 224 opaques**. Après correction, aucun pixel natif visible du groupe n’est recouvert par les libellés de ce scénario. Ces nombres comptent des pixels de l’image source ; ils ne prétendent pas mesurer autant de pixels écran.

Le test contrôle aussi les masques de transports étrangers, les portions sous l’origine au sol, les retournements et les rotations réels. L’état sérialisé et le prochain tick de simulation sont identiques avant/après rendu. La correction ne déplace ni le corps ni le transport source. Ce cas ne certifie pas toutes les compositions possibles ni une inspection navigateur exhaustive des huit espèces.

## Tentatives antérieures préservées

| Tentative | Statut original | Contrôles / captures listées | Trace conservée |
| --- | --- | --- | --- |
| 1 | `failed` | 1 / 0 | Timeout de 60 s dans `nativeReady` pendant le scénario de PNG retardés ; `failure.jpg` supplémentaire conservé. |
| 2 | `failed` | 7 / 4 | Timeout de 20 s dans `waitNativeArt` ; la recette attendait le profil dans une scène choisissant le trois-quarts ; `failure.jpg` conservé. |
| 3 | `passed` | 23 / 13 | Réussite intermédiaire, antérieure aux dernières modifications de composition, de typage et de capture de preuve. |
| Finale | `passed` | 23 / 13 | Source raccordée au commit publié par la vérification des 1 129 chemins. |

Les trois tentatives précédentes gardent leurs propres rapports, reçus, checkpoints, captures et logs. Leurs empreintes de source diffèrent de celles de la finale : elles ne sont pas requalifiées et leurs contrôles ne sont pas additionnés aux 23 contrôles finaux. Les différences exactes figurent dans `summary.json`.

Les diagnostics locaux précédents restent également présents : premier typage avec deux erreurs d’inférence de clé `Map`, ancien test de terrain avec une attente de cellule de mort pour un individu vivant, résultats intermédiaires de régression et de catalogue. Les fichiers `types.json`, `field-tests.log` et autres journaux initiaux ne sont ni remplacés ni présentés comme la validation finale.

## Fidélité native et travail ouvert

Les huit modèles existants donnent seize vues transparentes pour onze associations exactes de source. L’export conserve leurs géométries, textures, dimensions natives et origine au sol. La [planche et la provenance](../../../production/reserve-isles-v9-20261211/README.md) ainsi que leurs octets bruts sont conservés dans l’archive. La présentation de terrain utilise 60 unités de monde par mètre natif ; les anciennes collisions et statistiques restent inchangées.

Les GLB n’ont ni skin ni animation : il s’agit de poses fixes. Les cycles de locomotion, attaque, impact, chute, mort, contention et stase restent **OPEN**. Le statut demeure **`human-review-pending`**. Une fidélité aux modèles du projet ne constitue ni une validation artistique humaine ni une certification canonique aux films. Le parcours navigateur concerne le jaguar ; les autres espèces bénéficient des contrôles d’identité, de manifeste, d’export et de rendu ciblé, pas de huit parcours de capture complets.

## Intégrité de l’archive

| Élément | Valeur |
| --- | --- |
| Archive | `reserve-v9-proofs.zip` |
| Taille | 9,510,306 octets |
| SHA-256 | `d9014ab9b3481aac199cc487fb534e11bff1d0fd7ab6fd2258a99ed3d311ab31` |
| CRC32 de l’archive entière | `31957f1b` |
| Membres | 70 |
| Taille décompressée | 13,609,499 octets |
| Contrôle des membres | Tous les CRC et SHA-256 relus ; aucun membre invalide. |

Le CRC sert au contrôle de transport ; l’empreinte SHA-256 lie les octets. Le manifeste conserve séparément taille, SHA-256 et CRC de chaque membre. Le rapport autonome est identique à son original et au membre de l’archive. Aucun ancien rapport n’a été parsé puis réécrit pour entrer dans le ZIP.

Depuis la racine du dépôt, après téléchargement des fichiers de ce dossier :

```python
from pathlib import Path
import hashlib, json, zipfile

folder = Path("docs/qa/reserve-continuation-v9-20261211")
manifest = json.loads((folder / "evidence-manifest.json").read_text())
archive = folder / manifest["archive"]["file"]
assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest["archive"]["sha256"]
with zipfile.ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    for entry in manifest["entries"]:
        data = bundle.read(entry["path"])
        assert len(data) == entry["bytes"]
        assert hashlib.sha256(data).hexdigest() == entry["sha256"]
    assert bundle.read("outputs/reserve-native-models-v9-final/report.json") == (folder / "report.json").read_bytes()
```

## Les 23 contrôles finaux, dans l’ordre du rapport

Les libellés suivants sont repris du rapport original pour permettre un rapprochement exact avec le log :

1. desktop-jaguar-native-capture-recapture: the played checkpoint reopens unchanged
2. Source Canvas begins with its exact procedural source while both optional jaguar PNGs are delayed
3. Loading the native side PNG while paused changes pixels without changing the saved capture or proof
4. Real movement, net ammunition and hand-reach interaction secure the live jaguar
5. Reload preserves the same net proof, source individual and consumed net ammunition
6. The native physical return supplies a boarding proof for that jaguar
7. Admission creates one exact jaguar occupant, with its native quarter portrait
8. The scene-appropriate native view accompanies the same captured identity in freefall
9. Mid-air reload preserves tick, manifest, equipment and one paid departure
10. Physical field controls recapture the same jaguar alive
11. The physical ship return restores exactly that individual to stasis with one recapture
12. Archival and reload preserve the unique original captive
13. mobile-delayed-optional-jaguar: the played checkpoint reopens unchanged
14. Mobile deployment starts while optional PNG requests remain unsettled
15. Late native rendering preserves the paused mobile timeline and saved manifest
16. desktop-missing-optional-jaguar: the played checkpoint reopens unchanged
17. Unavailable optional jaguar images retain the exact source and allow paid deployment
18. desktop-missing-required-terrain: the played checkpoint reopens unchanged
19. A missing required floor still blocks the territory before its first tick
20. Retrying a real required resource resumes the same paid run without a duplicate charge or manifest
21. All V9 scenarios finish without page exceptions
22. Every unexpected asset request succeeds; deliberate optional/required faults are recorded separately
23. Executed source files and served original bytes remain unchanged throughout the run

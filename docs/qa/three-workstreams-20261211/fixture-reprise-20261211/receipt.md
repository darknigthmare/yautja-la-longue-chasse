# Reçu de correctifs des fixtures d’intégration

**Résultat : les 52 assertions des six suites ciblées passent dans les exécutions détaillées ci-dessous.** ESLint se termine avec code 0, aucune erreur et deux avertissements préexistants. La vérification navigateur du sélecteur passe ses quatre contrôles. Aucun processus ne reste actif.

Aucun commit, publication, changement de workflow ou modification de source applicative par cet agent.

## Modifications

Sept fichiers modifiés dans `/workspace/scratch/51b6b89c6452/yautja-integration` :

| Fichier | Correction |
| --- | --- |
| `scripts/qa-isles-vocal-v272.mjs` | Deux sélecteurs ciblent le vrai Canvas interactif `[data-isles-play-v1] > canvas[tabindex="0"]`. |
| `scripts/qa-isles-multiclient-v272.mjs` | Même correction pour le focus et le geste pointeur. |
| `tests/hunt-opening-v78.test.mjs` | Référence `firstPersonPresentationRefV1` au format natif, initialisée en mode classique. |
| `tests/hunt-support-native-v4.test.mjs` | Hôte du vrai callback pointeur : mode classique et caractéristiques de l’arme réellement équipée, dérivées de `game.player.activeWeaponSlot`. |
| `tests/companion-death-campaign-v4.test.mjs` | Raccordement au helper existant des références de transaction et d’horloge planétaires. |
| `tests/helpers/game-client-life-v5.mjs` | Même raccordement dans l’hôte des callbacks de vie. |
| `tests/helpers/chronology-campaign-v8.mjs` | Même raccordement dans l’hôte commun aux campagnes chronologiques V8/V9. |

Le helper partagé `tests/helpers/game-client-planetary-write-v1.mjs`, créé dans le volet clinique, est utilisé sans modification. Il initialise explicitement la session planétaire au repos, conserve les références fournies et valide l’horloge avec le vrai lecteur `readPlanetaryClockV1`. Il ne remplace aucun callback ni garde de sauvegarde.

Les callbacks et fonctions de gameplay restent ceux des sources actuelles. Les assertions physiques, de ressources, de persistance, de reprise et de chronologie sont conservées. Les références manquantes continuent de provoquer des erreurs ; aucun hôte permissif ou intercepteur générique n’est ajouté.

## Vérification finale

| Suite | Assertions réussies | Journal et portée |
| --- | ---: | --- |
| `hunt-opening-v78` | 5/5 | `after-02.tap`, cinq tests nommés de cette suite. |
| `hunt-support-native-v4` | 15/15 | `after-02.tap`, quinze tests nommés de cette suite. |
| `chronology-campaign-v8` et `chronology-deceased-v9` | 17/17 | `after-campaigns-03.tap`, les 17 assertions de chronologie. |
| `companion-death-campaign-v4` | 7/7 | `after-companion-04.tap`, processus isolé, code 0. |
| `life-campaign-v5` | 8/8 | `after-life-05.tap`, processus isolé, code 0. |
| ESLint, sept fichiers modifiés | 0 erreur | `lint-02.log`, code 0, deux avertissements préexistants sur la variable `image` inutilisée dans les deux scripts Isles. |

Les journaux combinés contiennent aussi des tentatives interrompues ou des erreurs de dépendances antérieures aux derniers raccordements. Les succès ci-dessus sont attribués aux suites précises ; le reçu ne transforme pas ces anciens processus combinés en commandes globalement réussies. Les deux derniers fichiers ont ensuite été exécutés seuls avec succès. `verification-summary.json` décrit cette attribution et `fixtures.patch` conserve la modification exacte.

Les limites mémoire du runtime des deux dernières suites n’altèrent ni les scénarios ni leurs assertions :

```sh
GOGC=25 GOMEMLIMIT=256MiB node --max-old-space-size=768 --experimental-strip-types --test --test-isolation=none --test-reporter=tap tests/companion-death-campaign-v4.test.mjs
GOGC=10 GOMEMLIMIT=128MiB node --max-old-space-size=512 --experimental-strip-types --test --test-isolation=none --test-reporter=tap tests/life-campaign-v5.test.mjs
```

Les deux scripts Isles ont également passé `node --check`.

## Sélecteur navigateur

`isles-selector-report.json` et `isles-selector-02.log` : **4/4 contrôles réussis** avec Chromium réel `/tmp/chromium`.

Le vrai composant `IslesPlayV1` est rendu côté serveur, puis son DOM est chargé dans Chromium. L’ancien sélecteur correspond à deux Canvas et reproduit le refus strict de Playwright. Le nouveau correspond à un seul Canvas, reçoit réellement le focus, et exclut le Canvas de surimpression portant `aria-hidden="true"`.

Cette preuve couvre le sélecteur et le focus du DOM réel. Elle ne constitue pas un parcours complet de scène, de rendu 3D ou de transport multiclient. Le script de diagnostic est conservé dans `verify-native-isles-selector.mjs`, hors dépôt. Aucun navigateur supplémentaire n’a été lancé pendant le créneau final.

## Reproduction et incidents conservés

- `before.tap` : 39 tests, 24 réussis, 15 échecs. Références FPS manquantes, référence planétaire manquante, deux fichiers initialement bloqués par des fixtures non matérialisées dans le checkout partiel.
- Le parent a ensuite restauré les fixtures apprentice-native-v3 depuis les bytes vérifiés de HEAD.
- `before-restored-campaign-02.tap` : 8 tests, 4 réussis, 4 échecs ; trois erreurs de référence planétaire et un arrêt esbuild avant les assertions de la suite vie.
- `after-hunt-01.tap` : ouverture 5/5 et support 14/15. La référence de slot d’arme de l’hôte a ensuite été corrigée en `game.player.activeWeaponSlot`.
- `after-01.tap`, `after-support-02.tap`, les blocs companion/vie des journaux combinés et `after-life-04.tap` documentent les services arrêtés ou SIGKILL. Ils ne sont pas déclarés réussis.
- La machine avait environ 1,39 Go disponibles et 7,50 Go de mémoire partagée lors du premier incident. Après libération de copies identiques par le parent, des plafonds mémoire et des exécutions isolées ont permis de terminer les suites restantes sans modifier leurs assertions.

## Provenance

`before-inputs.json`, `after-inputs.json` et `final-inputs.json` conservent tailles et SHA-256 des entrées. Le dernier manifeste inclut les sept fichiers modifiés, le helper planétaire partagé, les trois fichiers de tests inchangés et les trois sources applicatives lues directement. `before/` conserve les fichiers avant modification. `fixtures.patch` est produit par comparaison des fichiers, sans opération Git.

Les trois sources applicatives lues directement par ces fixtures sont restées identiques pendant les vérifications :

- GameClient : `903494e4120831bd0bb6e3b301e3058a45ccd5e57f83ef6c8fae8349f3808171`
- HuntCanvas : `9bc74a8abecf724ea9b081af1ad3f05701fc8bfd99beaeff77aa595c081ffd23`
- IslesModeV1 : `3e4536ffbabab8d27941721ae8c5b3092353800e1b979d8a694b549bfec27ea0`

L’agent audit a été informé de la fin de ce créneau de calcul.

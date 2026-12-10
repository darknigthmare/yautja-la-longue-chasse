# Revue de `/dev` — 10 décembre 2026

## Objet vérifié

Base inspectée : `main` au commit `c8345f74`. Cette livraison ajoute un catalogue
de **14 fiches** pour retrouver les travaux récents : six essais temporaires,
deux ateliers autonomes, cinq parcours de campagne et un dossier de production.
Chaque fiche comporte une action réelle, un parcours, ses limites et le document
source. La recherche ignore les accents et se combine au filtre d’accès.

Le nouvel essai Réserve utilise le bureau natif, le reducer de commandes, le
largage et `ReserveHuntFieldV2`, sous le propriétaire en mémoire de `/dev`.
L’admission préparée donne le rang Élite, une coque de test et 3 000 marques ; le
registre de stase est vide. Le bureau et le terrain indiquent explicitement le
caractère temporaire de l’essai. Leur comportement de campagne conserve les
libellés habituels lorsque la nouvelle prop `temporary` n’est pas passée.

Les chemins de campagne ouvrent le menu du jeu et donnent les étapes à suivre.
Les fiches n’inventent ni raccourci direct, ni compagnon recruté, ni preuve de
progression, ni qualification artistique.

## Résultats

| Contrôle | Résultat et portée |
| --- | --- |
| Suites de tests ciblées | **29/29** : ajouts, hydratation, destinations et sessions natives. Voir `tests.log`. |
| Compatibilité CI après renommage | **6/6** au nouveau passage ciblé. La suite s’appelle `dev-travel-recent-additions-20261210.test.mjs`, incluse dans le glob `tests/dev-travel-*.test.mjs`. Ses documents sources sont vérifiés par leurs chemins exacts dans `git ls-tree HEAD`, sans lire ni télécharger les blobs exclus du sparse checkout. Voir `ci-targeted-tests.log`. |
| Navigateur | **8 contrôles réussis**, aucune erreur JavaScript. Voir `browser-report.json`. |
| TypeScript ciblé | **0 diagnostic sur les dix fichiers TS/TSX modifiés**, avec les options strictes du dépôt et le graphe réel de **2 551 fichiers**. Voir `typecheck-targeted.json`. |
| TypeScript global | Commande interrompue par la limite mémoire, **exit 137**, avant tout diagnostic. Aucune validation globale n’est revendiquée. |
| ESLint ciblé | Réussi sur les dix fichiers TS/TSX et les deux tests modifiés. |
| Diff | `git diff --check` réussi. |

Le contrôle TypeScript ciblé demande les diagnostics syntaxiques et sémantiques
des dix fichiers concernés. Il charge leurs vrais imports, sans déclaration
factice des composants ou des systèmes. Les types ambiants Next installés sont
fournis directement car le fichier généré `next-env.d.ts` est absent du checkout.
Le contrôle ne certifie pas le corps de chaque dépendance du dépôt.

## Parcours navigateur exécuté

1. Afficher les 14 fiches dans le vrai client React de `/dev`.
2. Rechercher `prothese`, combiner avec le filtre temporaire, constater la liste
   vide puis réinitialiser les filtres.
3. Vérifier le panneau à **390 px**, sans débordement horizontal.
4. Lancer la Réserve avec Entrée depuis sa fiche, ouvrir le vrai bureau et
   constater l’URL `?lieu=dev-reserve-hunt`.
5. Choisir la capture de faune dans Stase, mémoriser le manifeste et constater la
   confirmation temporaire native.
6. Recommencer : nouvelle session, révision zéro et registre vide.
7. Revenir avec F8 : URL du catalogue et focus restitué au bouton de la fiche.
8. Vérifier l’absence d’appel à `Storage.setItem` pendant ces actions et la
   conservation d’une valeur locale sentinelle créée avant le parcours.

### Limites de cette preuve

Le harnais sert le **client React réel et ses composants natifs** dans un hôte
esbuild isolé. Il conserve les appels et reducers de production. Il résout le
chemin exact des deux modules Biomask dont la casse diffère et importe l’export
réel `Image` de Next pour reproduire son interopérabilité CommonJS. Les variables
de compilation Next absentes de cet hôte reçoivent leurs valeurs par défaut.
Ces adaptations ne constituent ni un déploiement Next ni une simulation des
fonctions métier.

Les cinq images listées dans le rapport navigateur sont dans l’arbre Git mais
absentes des fichiers et objets disponibles localement. Les requêtes 404 sont
donc rapportées explicitement. Les captures ci-dessous montrent le catalogue,
dont les éléments ne dépendent pas de ces images. Aucune revue artistique du
bureau ou du terrain complet n’est revendiquée.

La configuration hybride, le démarrage du largage, le passage de 30 trames et
les libellés de sortie du terrain sont couverts par les tests du reducer et du
rendu natifs. La chasse complète, l’extraction, le déploiement Vercel et la
qualification de tous les autres parcours restent hors de cette recette.

## Captures

### Catalogue sur écran large

![Catalogue des ajouts récents](./recent-desktop.png)

### Réserve filtrée à 390 px

![Fiche Réserve sur mobile](./recent-mobile.png)

## Reproduction

Depuis la racine du dépôt, avec les dépendances installées :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/dev-travel-recent-additions-20261210.test.mjs tests/dev-travel-hydration.test.mjs tests/dev-travel-destinations.test.mjs tests/dev-travel-session.test.mjs
node --max-old-space-size=4096 docs/qa/dev-recent-20261210/typecheck-targeted.mjs
DEV_RECENT_CHROMIUM_PATH=/chemin/vers/chromium node docs/qa/dev-recent-20261210/browser-harness.mjs
git diff --check
```

Les deux petits scripts de revue écrivent leurs résultats et bundles temporaires
dans `outputs/qa-dev-recent-20261210`, hors de ce dossier versionné. Ils ne
modifient ni les sources ni l’index Git. Le harnais navigateur nécessite
`esbuild`, `playwright-core` et un Chromium disponible. Les fichiers générés de
jeu et les médias nécessaires doivent être matérialisés pour une revue visuelle
plus étendue.

Commande globale tentée, interrompue par manque de mémoire :

```sh
node --max-old-space-size=8192 node_modules/typescript/bin/tsc --noEmit --incremental false --pretty false
```

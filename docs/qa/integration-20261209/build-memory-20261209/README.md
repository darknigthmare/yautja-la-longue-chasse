# Réduction ciblée du coût de compilation Next — 9 décembre 2026

## Constat vérifié

La tête `290284a2580baf1058cb027208977b5da9cd9639` a échoué sur le preview Vercel `dpl_Eo9xnqiC5EncXmGT59Qeq9SnH7gQ` avec `errorCode: out_of_memory`. La machine déclarée possède deux cœurs et 8 Gio. Le worker Next a reçu `SIGKILL` pendant la compilation, avant TypeScript. Le budget conditionnel fonctionnait : ancien heap effectif de 8 384 Mio remplacé par 4 288 Mio, correspondant à `--max-old-space-size=4096`. Ce plafond JS ne borne pas la mémoire native de tous les processus.

Le [job pod 148272609463](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48295187068/job/148272609463) a, lui, réellement réussi `npm run build:production` : Next 16.3.5 avec Webpack, compilation en 78 secondes, TypeScript, 16 pages et les trois contrôles finaux. Son runner annonçait 15 701,55 Mio de RAM, contre 8 192 Mio chez Vercel. Il utilisait un checkout partiel et Node 22.23.5 ; Vercel utilisait le dépôt complet et Node 24.22.3. Ce succès ne qualifie donc pas la tenue du build dans 8 Gio. Le succès V136 est une preuve différente : son étape frontend exécute `vinext build`, pas ce pipeline Next.

Le journal complet de Vercel et ses métadonnées sont conservés dans `vercel-290284a-oom.json`. Le relevé final `ci-290284a-status.json` compte 73 workflows terminés sur cette tête : 56 réussis et 17 échoués. L’inventaire obligatoire de cette tête avait réussi ; des recettes appartenant au même workflow avaient échoué au lint déjà diagnostiqué.

Les logs complets du dernier audit sont maintenant disponibles dans `models-290284a.log.gz`. Le job `148272612417` du run `48295187564` a échoué à l’étape 10, modèles V112 actuels, de 12:03:57 à 12:11:04 UTC : 605 tests réussis sur 614, avec une dépendance de contexte manquante dans le harnais conservation et huit cas de fixture de corps porté. L’étape 33, régressions historiques de persistance, de 12:12:47 à 12:16:33 UTC, compte 223 réussites sur 224 : la fixture `campaign-menu-ui.test.mjs` ne fournissait pas `screen` au callback de checkpoint.

Ces causes sont reliées précisément à la source corrective `06ce89577d40f76aca8a8afa3aa1e5c37ef7e286` dans `models-290284a-followup.json` : les suites ciblées conservation, corps porté et menu de campagne ont respectivement réussi leurs 12, 22 et 5 tests. Les cinq derniers font partie des 38 tests archivés dans `../ci-886d455/medical-autosave/`. Il s’agit de validations ciblées sur des fichiers identifiés par empreinte avant leur publication dans 06ce ; aucune nouvelle réussite de l’audit global n’est revendiquée.

## Modifications et justification

`app/globals.css` emploie désormais `source(none)` puis douze déclarations explicites : tout `app`, `desktop`, `content`, huit manifestes publics effectivement importés et `scripts/game-build-identity.ts`. Les règles CSS écrites dans le fichier sont inchangées. Ce choix conserve les lieux actuels où l’application obtient ses classes et ses données, y compris les modules CSS et les chaînes utilisées par les écrans médicaux.

La version installée de Tailwind et Oxide est 4.2.1. Dans cette version, les getters de fichiers et de globs déclenchent eux-mêmes la découverte, qui lit les contenus en parallèle. Ils ne constituent donc pas une méthode gratuite d’inspection du dépôt réel. Pour mesurer le périmètre, un miroir de chemins a été construit depuis l’arbre Git exact : 60 980 fichiers vides, les quatre fichiers d’exclusion conservés à l’octet près, et quatre sous-modules représentés par des répertoires non initialisés. Aucun contenu lourd du jeu ou des archives n’a été scanné.

| Mesure de découverte sur ce miroir | Résultat |
| --- | ---: |
| Découverte automatique depuis la racine | 23 455 fichiers |
| Périmètre explicite proposé | 2 749 fichiers |
| Chemins retirés de la découverte | 20 706, soit 88,3 % |
| Sources locales du graphe d’imports initial toutes couvertes | 2 387 |
| Sources locales couvertes par le nouveau test, CSS et JSON inclus | 2 748 |

La réduction porte sur le périmètre découvert. Elle ne représente pas une mesure de baisse de RSS en compilation complète. Les rapports compressés conservent les listes de chemins, les globs, les imports hors des racines principales et les éventuelles absences ; aucune absence n’a été constatée.

Le wrapper ajoute `RAYON_NUM_THREADS=1` uniquement à l’étape Next, avec une surcharge explicite bornée à un ou deux threads. Le pool libuv restait déjà à un ; celui-ci ne limite pas les threads Rust de Rayon utilisés par Oxide/SWC. Une mesure sur une fixture de 23 octets le démontre : à libuv constant, Rayon=1 ajoute un thread et Rayon=2 en ajoute deux. Les huit étapes, la compilation Webpack, la minification, TypeScript, le plafond mémoire conditionnel et le parallélisme de modules fixé à deux restent en place.

Six recettes esbuild retiraient littéralement l’ancien import Tailwind. Elles utilisent maintenant `fixtureGlobalCssV94`, qui analyse le CSS avec PostCSS et retire seulement les directives de construction Tailwind. Leurs règles écrites et leurs autres imports sont conservés. Leur choix antérieur de ne pas générer les utilitaires Tailwind n’est pas transformé en preuve du CSS de production.

## Vérification légère effectuée

```bash
RAYON_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 node --max-old-space-size=768 --test --test-concurrency=1 tests/production-pipeline-v94.test.mjs tests/tailwind-source-boundary-v94.test.mjs
```

Résultat : **35/35 tests réussis, aucun saut**, en environ dix secondes. Les 31 tests du pipeline contrôlent notamment le vrai Worker Next, ses limites héritées et le maintien des huit étapes. Les quatre nouveaux tests vérifient le compilateur installé, une découverte Oxide sur une petite fixture privée, le graphe réel des imports locaux sans compilation TypeScript, et la conservation des règles CSS des recettes.

Le compilateur produit un résultat identique pour les mêmes candidats avant et après le changement de découverte. La petite fixture vérifie douze sources positives et cinq racines négatives. Elle ne scanne pas les archives réelles. Le graphe peut lire les petits fichiers absents du checkout directement depuis l’index Git ; il ne modifie pas le checkout. ESLint ciblé et `git diff --check` réussissent. Les journaux, les empreintes des onze fichiers testés et les empreintes des preuves figurent dans `manifest.json`.

**La qualification mémoire réelle reste le prochain build Vercel.** Aucun build local complet ni navigateur supplémentaire n’a été lancé pour cette correction. Aucune suppression de contrôle, de minification ou de TypeScript n’a été introduite.

## Sources techniques

- [Tailwind : déclaration des sources](https://tailwindcss.com/docs/detecting-classes-in-source-files). La syntaxe a aussi été vérifiée avec le compilateur 4.2.1 installé.
- [Oxide 4.2.1 : scanner](https://github.com/tailwindlabs/tailwindcss/blob/v4.2.1/crates/oxide/src/scanner/mod.rs), notamment `get_files`, `get_globs` et la lecture parallèle dans la découverte.
- [Rayon : configuration du nombre de threads](https://docs.rs/rayon/latest/rayon/struct.ThreadPoolBuilder.html#method.num_threads).
- [Next : utilisation mémoire](https://nextjs.org/docs/app/guides/memory-usage), complété par le code réellement installé de Next 16.3.5. Les compilers du worker Webpack s’exécutent déjà successivement ; aucune nouvelle concurrence entre eux n’a été ajoutée.
- [Vercel : erreurs SIGKILL et mémoire](https://vercel.com/kb/guide/troubleshooting-sigkill-out-of-memory-errors).

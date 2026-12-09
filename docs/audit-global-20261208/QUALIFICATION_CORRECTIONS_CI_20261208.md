# Complément de qualification — corrections CI de l’audit du 8 décembre 2026

La base publiée reste `b59fbd7f9aebda82eace3f31421b420334cb8c69`. Au point de revue, **la nouvelle publication n’existe pas encore**. Cette note consigne des qualifications limitées à leurs fichiers et à leurs révisions ; elle ne déclare pas le nouveau HEAD globalement qualifié. Les preuves historiques, les dix priorités et le XLSX restent inchangés. Le [relevé JSON associé](QUALIFICATION_CORRECTIONS_CI_20261208.json) conserve les révisions, empreintes, commandes et références de preuves.

## Couleurs et chenil — commit local `760b996c8`

Les onze fichiers de `760b996c887f490347ca131ccaec017d5b70c481` correspondent exactement aux octets vérifiés, et restent identiques dans le snapshot local `bc64cae43e27544bab2df71df2647733d42f8b42` relu pour cette note.

Le chenil rétablit le garde du manifeste livré : le Tracker 2010 garde une identité unique et devient non recrutable si son manifeste manque ou est invalide. Les libellés V251 ne contournent plus ce contrôle. Les producteurs de couleurs ajoutent les **huit palettes d’armes manquantes**, puis les palettes mères de **Spiked Tail, Hornhead et Couronne osseuse**. Les **100 échantillons étendus supplémentaires** correspondent à leurs 92 pièces et aux huit sources de modèles.

Les **229 anciennes palettes d’arsenal**, les **320 palettes mères antérieures**, les **3 265 anciens échantillons étendus**, les **1 887 échantillons modulaires supplémentaires antérieurs** et les **sept reçus d’archives** sont conservés à l’identique. Les trois nouvelles notices utilisent les vrais fichiers et les réserves des variantes ; `generated-unvalidated` et `officialPixels=false` restent explicites. Aucun PNG natif n’est modifié.

| Périmètre local | Résultat observé |
|---|---|
| Chenil et art des hounds | 32/32 contrôles, aucun cas ignoré |
| Bibliothèque de couleurs, arsenal et pigments étendus | 32/32 ; les 21 contrôles de bibliothèque ont aussi été repassés après nettoyage lint, sans les additionner |
| Prélèvement des pigments sur pixels | 6/6 tests Python |
| Producteurs bibliothèque, arsenal, pigments étendus et couverture | Les quatre contrôles `--check` passent ; les hashes des entrées liées correspondent |
| Lint ciblé et intégrité du diff | 0 erreur, 0 warning ; `git diff --check` propre |

Ces résultats ne comprennent aucun nouveau parcours navigateur ni typecheck global local. Ils n’établissent aucune certification artistique 1:1.

## Audio : sources exactes et rejeu du step V112

Les commits locaux `9abef7333` et `1dc17dc38` rétablissent les **38 enregistrements natifs vérifiés contre Git**, dont **12 manquaient dans le sparse historique**. Le manifeste des **78 slots est reproduit octet pour octet** ; l’inventaire et le reçu historiques, ainsi que l’admission intermédiaire de 57 slots, restent inchangés. Aucun enregistrement de remplacement n’est introduit.

Les **14 tests du fichier `runtime-replacements-20261203.test.mjs` passent**, sans cas ignoré. Le vrai step V112 de matérialisation et de validation des sources a aussi été rejoué avec succès depuis un checkout sparse isolé : **289 assets historiques, 305 fichiers matérialisés**, empreinte audio historique vérifiée. Ce rejeu du step de sources n’est pas un rejeu du scénario navigateur V112.

## Sept corrections de recettes — commit local `33a2054f8`

Le commit `33a2054f88ba05a1675bb37d9573fc7aab7e2b14` modifie sept fichiers de recettes, fixtures et workflows ; aucun module du jeu. Leurs octets sont encore identiques dans le snapshot relu.

| Fichier | Correction établie par lecture du diff |
|---|---|
| `.github/workflows/ship-motion.yml` | Collecte des coupes natives réellement enregistrées pour le joueur et la triade : 29 coupes `classic` suivies par Git couvrent les 21 chemins précédemment manquants. |
| `.github/workflows/v152-main-rts-integration.yml` | Conservation des logs et des artefacts même après échec, avec propagation du code de sortie. |
| `scripts/qa-clan-war-rts-two-tabs-v152.mjs` | Entrée V115 RTS déclarée, briefing et bouton de lancement actuels, attente des animations, rapport négatif conservé en cas d’échec. |
| `tests/browser/clan-war-v151-four-modes.fixture.tsx` | Passage de `initialMode=rts` à la vraie prop ; aucune mission, archive ou situation de combat injectée. |
| `scripts/qa-mobility-native.mjs` | Sélecteurs alignés sur « Confirmer l’achat », en conservant les assertions de permis et de débit unique. |
| `scripts/qa-ship-motion.mjs` | Retrait de la propriété `dorsal` dupliquée qui écrasait les mesures détaillées. |
| `tests/fixtures/wolf-arrival-browser-assets.json` | Retrait de deux doublons exacts de `chest-classic` ; les 390 chemins uniques de la fixture sont conservés. |

**18 contrôles locaux sont observés** : V151 3/3, guidage mobilité 6/6, V152 3/3 lors d’une relance séquentielle et mouvement de vaisseau 6/6. Le premier log groupé reste en échec, avec neuf réussites et l’arrêt initial de V152 durant son chargement ; il n’est pas réécrit en succès. **Aucune de ces recettes Chromium n’a encore été rejouée après correction.** Le contrôle des chemins d’assets reste un contrôle de sources.

## Parcours médical encore à qualifier

Le [workflow player-prosthetics-v1](../../.github/workflows/player-prosthetics-v1.yml), ajouté dans le commit local `5d9561093f0bf9cfec7814ea6277a4bf5b04062d`, prépare le GameClient original en bundle sur un runner propre, sans captures, et conserve les preuves même si l’exécution échoue. Son analyse statique recense 2 491 entrées de sources et 346 JSON, sans import JSON manquant ; cela ne constitue pas une exécution navigateur.

Le workflow devra notamment réussir **le départ du poste médical au clan après l’électif, puis le rechargement complet du soin et de son reçu**. Il exige aussi le reload médical à bord, l’absence d’exception navigateur, une exécution complète et un manifeste incluant le GameClient. Les résultats médicaux partiels du [complément précédent](QUALIFICATION_COMPLEMENT_FINAL_20261208.md) gardent leur portée : le départ et le reload clanique restent non qualifiés. Ce workflow ne certifie ni Next, ni une création artistique.

La revue indépendante a renforcé les deux contrôles de rechargement : ils comparent désormais tout le dossier médical, les reçus complets et les valeurs stables du profil au résultat effectivement obtenu avant reload. Un tronc redevenu blessé ou une prothèse disparue fait échouer la comparaison même si le solde et les reçus restent identiques. **Huit nouveaux tests et treize tests médicaux existants passent** ; 26 altérations à solde et nombre de reçus identiques sont rejetées. Ces tests sont inscrits dans le workflow avant Chromium. Ils qualifient les assertions et les transactions, sans constituer encore une réussite du parcours navigateur.

## Trois typechecks verts associés à la base publiée

Les trois jobs ci-dessous sont réussis. Leurs logs identifient tous le checkout **`1d646897bd676d04abd9a0477bcaca63986b859d`**, merge de `b59fbd7f9aebda82eace3f31421b420334cb8c69` dans `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c` ; ils ne portent pas sur les commits locaux suivants.

La lecture de l’objet de commit GitHub confirme que ce merge et la tête publiée portent le même arbre `98410611951e2a2d1b5f969ee9859e0dfc382a3a`. Les identités de commits restent distinctes ; les fichiers testés correspondent donc exactement à cette publication.

| Job | Commande TypeScript observée |
|---|---|
| [Full repository TypeScript graph](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48177356802/job/147870814834) | `npm run typecheck -- --pretty false` → `tsc --noEmit --pretty false` |
| [TypeScript and lint complete game source](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48177354887/job/147870808795) | `npm run typecheck` → `tsc --noEmit` |
| [Full application TypeScript](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48177354417/job/147870805474) | `npm run typecheck` → `tsc --noEmit`, avec 6 144 Mio de heap Node |

Ils qualifient le graphe TypeScript selon la configuration du projet sur ce checkout. Aucun total global de tests, succès navigateur, déploiement ou nouveau verdict artistique n’est déduit de ces trois jobs.

## Compilation Next sur GitHub et échec Vercel : deux résultats distincts

Sur le **checkout direct `b59fbd7`**, les étapes de [V94 Application](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48177355281/job/147875783434) réussissent : `next build --webpack` termine la compilation et les 16 pages ; `npm run qa:next-production` passe **14 contrôles HTTP** du serveur compilé, du menu, du JavaScript client et des cinq routes QA protégées. **Le job reste globalement en échec** pour son lint et sa fixture Mausoleum. Ces étapes n’attestent pas le packaging complet de publication ou l’ensemble des assets.

La [tentative Vercel sur cette même tête](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/DxyYb35XCdFbv31T5SrwmjGhRRKp) échoue pendant la compilation optimisée **Next 16.3.5 / webpack** : l’API signale `out_of_memory` et le worker est interrompu par **SIGKILL**, sur une machine **2 cœurs / 8 Go**. Les préparations natives, PIT et audio avaient abouti ; aucun diagnostic de code localisé n’est fourni. Cet échec mémoire est distinct de l’ancienne notification de quota quotidien. Le succès des étapes GitHub ne valide donc ni ce déploiement Vercel, ni le prochain HEAD local.

## Tentative de réduction de la pression mémoire de publication

Le pipeline de production transmet désormais `NEXT_WEBPACK_PARALLELISM=4` à sa seule étape Next, sauf valeur explicitement définie. Le code installé de Next 16.3.5 lit cette option ; elle borne les tâches de modules concurrentes, sans créer quatre processus ni remplacer son worker. Les huit étapes du pipeline, l’environnement parent, le typecheck et les contrôles de production restent conservés.

Les **17 tests du contrat de pipeline passent**, ainsi que la syntaxe JavaScript et le lint ciblé. Aucun build local lourd n’est exécuté pour cette modification. Le prochain déploiement doit encore établir si cette limite suffit : aucune baisse mesurée de mémoire ni résolution de l’OOM n’est revendiquée. Vercel utilise ce pipeline ; l’appel direct à `next build --webpack` dans `audit-v94.yml` conserve son environnement actuel.

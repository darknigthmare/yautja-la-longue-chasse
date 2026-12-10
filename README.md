# Yautja — sauvegarde des fichiers locaux du 10 décembre 2026

Cette branche conserve les travaux Yautja locaux qui manquaient dans le dépôt au moment de l'inventaire. Elle constitue une sauvegarde datée ; les changements en cours ne sont pas déclarés intégrés ou validés en jeu.

## Contenu

| Archive | Contenu |
| --- | --- |
| `Yautja_Travaux_Locaux_20261210.zip` | 107 fichiers de travaux en cours, séparés par copie de travail et branche : biomasks sans équipement, Réserve, personnages modulaires, parcours de vie et autres chantiers présents. Le manifeste associe chaque fichier à sa branche, son chemin et son empreinte. |
| `Yautja_Fichiers_Locaux_Hors_Depots_20261210.zip` | 141 fichiers absents de `main`, parmi 145 fichiers locaux inventoriés : classeur d'audit, archives, références, scripts de recherche et ressources de transport. Les quatre images déjà identiques à `main` sont référencées dans le manifeste interne avec leur chemin Git. |
| `Yautja_Variantes_Archives_20261210.zip` | 71 variantes de fichiers sauvegardés dont les octets diffèrent des homonymes dans `main`. Les originaux sont conservés sans écrasement des versions du jeu. |
| `Yautja_Versions_Intermediaires_20261210.zip` | 9 versions intermédiaires distinctes retrouvées dans le premier instantané, notamment sur les chasses, l’enfance, les compagnons et le son de la Réserve. Les chemins et branches d’origine sont conservés ; elles ne remplacent pas les versions courantes. |

Les archives conservent les copies stables de l'inventaire. Les autres conversations peuvent continuer à modifier leurs copies de travail après cet instant. Les dossiers de travail d'origine ont été préservés.

`MANIFEST.json` fournit les tailles, SHA-256 et empreintes de blobs Git. Chaque ZIP contient également un manifeste détaillé. Les métadonnées de transfert et les caches reproductibles ne sont pas des livrables et restent exclus.

## Vérification et récupération

1. Télécharger les quatre ZIP, `MANIFEST.json` et `verify_backups.py` depuis cette branche.
2. Exécuter `python3 verify_backups.py` dans le dossier contenant ces fichiers. Le contrôle vérifie les empreintes des ZIP, leur CRC et les chemins des entrées.
3. Extraire **chaque ZIP dans son propre nouveau dossier vide**, avec un dossier distinct par archive. Certaines versions portent les mêmes chemins : ne pas superposer les extractions. Sélectionner ensuite la copie de travail et la branche indiquées dans son manifeste avant toute reprise dans un projet.
4. Les quatre ressources déjà présentes sur GitHub se retrouvent aux chemins `already_on_main` du manifeste, au commit `c8345f74a01ef491f1145fd20d71f72c0cf04766`.

Ne pas fusionner cette branche de sauvegarde dans `main` : son arborescence est volontairement limitée aux archives et preuves de conservation. L'amélioration de la page développeur est livrée séparément dans une branche de code.

## Nettoyage réalisé

Trois installations de dépendances ont été comparées fichier par fichier, puis remplacées par des liens vers la même installation vérifiée. Le gain d’espace libre mesuré pendant cette opération est de **2 797 158 400 octets, soit environ 2,6 Gio**. Le reçu `proofs/cleanup-local-result.json` précise les mesures et la résolution des dépendances après remplacement.

Les 536 fichiers sauvegardés comparés disposent d’une conservation vérifiée : 465 copies identiques dans le commit source et 71 variantes dans le troisième ZIP. Les reçus du service confirment **535 mises à la corbeille**, soit **636 749 869 octets** : 464 copies déjà dans Git et les 71 variantes archivées.

Un seul résultat reste incertain : `kwei.png`, **2 392 389 octets**, a reçu une réponse HTTP 429. Les lectures officielles suivantes n’ont pas confirmé son état. L’opération n’a jamais été répétée. Sa copie Git immuable et son empreinte restent dans le manifeste de restauration. Le résultat public complet figure dans `proofs/saved-files-cleanup-result.json` ; aucun identifiant privé de fichier n’est publié.

Les 536 identifiants ont été tentés une seule fois, avec 190 reçus réconciliés. Le quota du compte GPT n’a pas été mesuré : le volume déplacé à la corbeille ne doit pas être présenté comme une baisse de quota constatée. Les gros lots de customisation qui n’ont pas encore été vérifiés intégralement restent conservés.

Les copies temporaires de vérification et le clone de livraison ont été retirés. Les 76 fichiers de la livraison ont été comparés aux objets du commit publié avant ce retrait ; le reçu est dans `proofs/final-temporary-clone-removal.json`. Leur retrait et celui d’un téléchargement interrompu annulent seulement l’espace utilisé par ce travail ; ils ne sont pas ajoutés au gain initial d’environ 2,6 Gio.

La comparaison finale des instantanés a retrouvé neuf versions intermédiaires supplémentaires. Le quatrième ZIP les conserve séparément ; le manifeste détaillé est dans `proofs/intermediate-manifest.json`. Les quatre ZIP ont été relus depuis GitHub et leurs contenus comparés aux copies locales. Le reçu complémentaire est dans `proofs/github-intermediate-readback.json`. Les copies locales des ZIP et les deux instantanés ont ensuite été retirés ; les reçus de retrait gardent leurs mesures séparées du gain initial. Les originaux des autres chantiers sont conservés.

## Page développeur

L’amélioration du catalogue `/dev` est **fusionnée dans `main`** par la [PR 313](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/313), commit `47e43fe35612d761af98f25980b3b424db43290c`. Son arbre est identique à la source validée `f34c9ac2cf167ee07fd9d630f9dda3f4db83682a`. La relecture des 76 fichiers publiés est conservée dans `proofs/dev-final-published-readback.json`.

Elle ajoute 14 fiches récentes, la recherche sans accents, le filtre d’accès, les parcours et limites réels, ainsi qu’un essai temporaire de la Réserve. Le registre démarre vide ; les préparatifs, le déploiement et le terrain utilisent les composants existants. La session possède sa remise à zéro et son retour F8.

La compilation de production et le parcours développeur sur la source applicative `74a20326` ont réussi dans [l’exécution 48504186205](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48504186205). Les 86 régressions, 9 tests des entrées DLC et 20 contrôles navigateur de production sont documentés dans [le dossier de preuves](proofs/dev-production-74a/README.md). La nouvelle source conserve ces octets applicatifs et actualise seulement l’inventaire documentaire après deux revues indépendantes. Les deux contrôles du nouvel inventaire ont réussi dans les jobs Clan `149020871702` et Ship `149020870827`. Le reçu de fusion conserve les états et limites exacts dans `proofs/dev-merge-20261210.json`. La livraison du site est encore en cours de compilation ; cette sauvegarde ne prétend pas que le nouveau site est déjà en ligne.

La source corrigée `f34c9ac2` dispose aussi de sa [recette Ship de production réussie](proofs/dev-production-f34/README.md) : inventaire officiel conforme, véritable compilation Next et TypeScript, 14 régressions, 9 tests des entrées DLC et 17 contrôles navigateur. Aucun échec ni actif manquant n’a été observé dans cette recette. Le résumé précise les limites de la CI et fournit le journal officiel compressé ; il ne remplace pas les vérifications du site Vercel.

Cette branche d’archives ne produit pas de site. Son `vercel.json` désactive les déploiements automatiques pour son seul nom de branche, conformément à la [configuration Git de Vercel](https://vercel.com/docs/project-configuration/git-configuration#gitdeploymentenabled).


## Reprise : complément des travaux locaux

Le [complément du 10 décembre à 09:55 UTC](complements/20261210-095555/README.md) conserve **423 versions de fichiers**, réparties en **sept ZIP indépendants**. Sources, tests, captures et preuves de chantiers en cours sont accompagnés de leurs empreintes ; cette sauvegarde ne vaut pas intégration dans le jeu.

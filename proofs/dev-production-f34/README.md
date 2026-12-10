# Preuve CI Ship sur la source f34c9ac2

Le job officiel **Physical ship interior 2.5D** a terminé en **succès** sur
`f34c9ac2cf167ee07fd9d630f9dda3f4db83682a`. Ce dossier conserve son journal et un résumé des observations
vérifiées dans ce journal. Les métadonnées du job et de l’artefact ont aussi
été relues directement depuis GitHub.

- [Exécution 48508634137](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48508634137)
- [Job 149020870827](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48508634137/job/149020870827)
- [Artefact 16390306763](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48508634137/artifacts/16390306763)
- Arbre de la source : `8220237e351031b3a21b2c86e18bb80babcb518e`.

## Résultats effectivement observés

| Contrôle | Observation dans le journal officiel |
|---|---|
| Checkout | Le SHA complet f34c9ac2 est demandé, extrait et confirmé. |
| Inventaire V113 | Génération puis commande `--check` inchangée : **PASS**. |
| JSON d’inventaire | **1 297 106 octets**, SHA-256 `2d10352a02539aeb35fea216161bb529939f769fc4877fce98263724987748de`. |
| Build de production | `npm run build:production` appelle `node scripts/build-production-v94.mjs`, puis **Next.js 16.3.5 avec webpack**. Compilation et TypeScript terminent ; 16 pages statiques sont générées et `/dev` figure dans les routes compilées. |
| Régressions Ship et chargement | **14 tests réussis, 0 échec, 0 ignoré**. |
| Entrées de build DLC | **9 tests réussis, 0 échec, 0 ignoré**. |
| Recette navigateur Ship | **17 contrôles, 0 échec, 0 actif manquant**. |

Le contrôle de l’inventaire passe à **09:34:38 UTC le 10 décembre 2026**.
Le build compile l’application réelle avec son contrôle TypeScript ; la recette
navigateur s’exécute ensuite via `scripts/qa-ship-interior-25d.mjs` sous Xvfb.
Les 17 messages PASS couvrent notamment les déplacements clavier, les obstacles
et services du vaisseau, les formats mobiles 390 et 320 px, le démontage par F8,
le rechargement de l’URL, la préservation de la campagne et l’absence d’erreur
de navigateur ou d’actif manquant dans cette recette.

## Fichiers et provenance

- `job.log.gz` : copie compressée du journal UTF-8 officiel, sans modification
  de ses octets décompressés. Compression gzip déterministe, date interne nulle.
- `report-from-ci-log.json` : **résumé reconstruit depuis le journal et les
  métadonnées API**. Il conserve les horodatages et numéros de ligne des preuves,
  les 17 messages PASS, les étapes GitHub et les limites de portée.
- `artifact-metadata.json` : métadonnées officielles de l’artefact, dont la taille
  et le digest également annoncés par son téléversement dans le journal.

Journal décompressé : **92,806 octets**, SHA-256
`9531d8f2c667f5872fe1943907ae69c4f76d499a6dc84877cd73418d7345ff71`.

Fichier gzip : **21,592 octets**, SHA-256
`c9575c2ab6e32d86812b8057aadea93fd97b443a3b8d36438b0ddd40964e473c`.

Le scan statique du journal entier n’a trouvé aucun des motifs recherchés de
clé privée, jeton GitHub/OpenAI/AWS, autorisation littérale, URL signée ou jeton
npm. Le journal n’a pas été réécrit ni expurgé pendant cette préparation.

## Limites de cette preuve

Le **rapport navigateur brut, les captures et les vidéos ne sont pas inclus**.
Le journal ne contient pas de bloc `QA_REVIEW_JSON` ; aucune reconstruction
d’un tel rapport n’a été effectuée. Son résumé final annonce un rapport produit
dans `outputs/qa-ship-interior-25d/report.json`, mais ce fichier n’a pas été
téléchargé ou relu pour ce dossier.

L’artefact officiel pèse **28 071 023 octets**. Son digest déclaré est
`50914d2b6c23ddef782a64ca72b367f2fc9b46e1cd6bc727f5e8bbcc5b9289e7`.
Cette valeur est corroborée par les métadonnées et le journal de téléversement ;
**les octets du ZIP n’ont pas été téléchargés ni vérifiés ici**. L’expiration
annoncée de l’artefact est le 24 décembre 2026 ; les présents fichiers conservent
séparément les observations textuelles.

Ce succès concerne cette recette Ship et le contrôle d’inventaire sur ce commit.
Il ne qualifie pas toute la campagne ni toutes les améliorations de `/dev`.
Les sous-étapes de build `native-git`, `native-origin` et `static-output` restent
explicitement ignorées en CI pour le motif `not-exact-linux-vercel-build-root`.
Le déploiement Vercel, les actifs servis et les réécritures CDN demandent leurs
preuves propres. Aucun nouveau test n’a été lancé pour préparer ce dossier.

# Hunt closure — source corrigée `06ce895`

Source exacte : [`06ce89577d40f76aca8a8afa3aa1e5c37ef7e286`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/06ce89577d40f76aca8a8afa3aa1e5c37ef7e286), arbre `1c7e8d0ea502222643405485e172a457ea85308e`.

Workflow [48303455645](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48303455645). Les preuves de ce dossier appartiennent à cette source, qui contient le correctif médical distinguant les autosauvegardes des sauvegardes manuelles. Les archives antérieures `ci-886d455` restent inchangées.

## Statut du workflow au gel de ce dossier

| Job | Identifiant | État observé | Conclusion |
| --- | --- | --- | --- |
| Mounted hunting controls, guide, lifecycle and durable workshop | `148301558362` | completed | success |
| Native rules, types, CPU and reproducible workbook | `148301558897` | completed | success |
| Native GameClient skinning, sidecar resume and canopy | `148301558902` | completed | success |

[workflow-jobs-observed.json](workflow-jobs-observed.json) conserve les étapes exactes retournées par GitHub. Si un job reste en cours, ce dossier ne revendique pas le succès global du workflow ; une observation finale peut être conservée dans un reçu séparé ultérieur. Aucun nouveau test local n’a été exécuté pour cette archive.

## Lifecycle monté : 12/12 PASS

Job **148301558362**, artefact officiel **16284902785**. Le rapport confirme les commandes natives, analyse, dépeçage, prélèvement physique, extraction, refus/réconciliation d’écriture, rechargement, atelier, interface de 390 px et commandes remappées. Aucune erreur JavaScript ni requête de ressource de remplacement.

| Geste | Temps mural | Avance de chacune des horloges jeu et rites | Durée native requise |
| --- | ---: | ---: | ---: |
| Analyse | 5,37 s | 1,90 s | 1,40 s |
| Dépeçage | 10,73 s | 3,70 s | 3,20 s |
| Prélèvement de peau | 12,58 s | 4,40 s | 3,9235 s |

Chaque opération a été observée en cours. Les contrôles de durée entière et de travail restant passent ; les reçus sont uniques et le prélèvement brut conserve l’identité exacte du Hell-Hound. Le waiter n’injecte aucun tick et ne change aucune durée du jeu.

Le ZIP [github-artifact-16284902785.zip](github-artifact-16284902785.zip) est conservé octet pour octet : **3 310 902 octets**, SHA-256 `005dd9d98fe1c52d6b2286970869b4c69983d217de4abb76a3ceff0bdf734efe`. Les trois captures natives restent uniquement dans ce ZIP, sous `qa-hunt-lifecycle-v112/` : deux vues de 1120 × 900 et une vue de 390 × 2462. Leurs octets, empreintes et dimensions PNG ont été contrôlés.

- [Rapport brut](lifecycle-report.json)
- [Vérification indépendante](lifecycle-independent-verification.json)
- [Métadonnées API du job et de l’artefact](mounted-job-api-metadata.json)
- [Journal exact, gzip déterministe](job-148301558362.log.gz)

Le rapport imprimé dans le journal est identique à celui du ZIP. Les empreintes de `GameClient`, `HuntCanvas`, du waiter et des deux tests concernés correspondent aux blobs Git de la source exacte.

## GameClient natif : 17/17 PASS

Job **148301558902**, classification **BOUNDED_NATIVE_DURABLE_PASS** : 17 contrôles et 17 captures, aucune erreur JavaScript ni défaillance d’asset. Le rapport déclare une arborescence propre, sans surcouche. Les **32 empreintes de sources** ont été comparées aux vrais blobs Git de `06ce895`. Les 17 captures ont été lues dans le ZIP officiel et vérifiées en taille, SHA-256 et dimensions.

- [Rapport natif brut](native-gameclient-report.json)
- [Vérification indépendante](native-gameclient-independent-verification.json)
- [Liaison exacte aux sources](native-gameclient-source-binding.json)
- [Manifeste des captures contrôlées](native-gameclient-capture-manifest.json)
- [Métadonnées API](native-gameclient-api-metadata.json)
- [Journal exact, gzip déterministe](job-148301558902.log.gz)

L’artefact natif **16284759361**, **12 715 581 octets**, porte le SHA-256 `707bcaafc124f3a1390761b1bec5849b7a297139ab613170b57ce449a690579f`. Son expiration GitHub déclarée est le **8 janvier 2027 à 12:42:41 UTC**. Le ZIP original est conservé temporairement dans `/tmp/hunt-native-gameclient-06ce895.zip` ; il n’est pas recopié dans Git et ses captures ne sont pas dupliquées. Les fichiers JSON et le journal ci-dessus conservent la preuve de source et les résultats examinés.

## Cohérence avec la correction médicale et limites

Les deux recettes embarquent `GameClient.tsx` avec le SHA-256 `9e51830f4e823228a7cf13a9cf92a8c9cb16ad15cc115ace9e3d9d7e41e77b7e`, celui du correctif médical relu. Le parcours médical complet a son propre artefact et sa propre vérification ; il n’est pas reconstitué par les tests de chasse de ce dossier.

Le lifecycle admet une rencontre déterminée et exécute les callbacks de persistance extraits de `GameClient`. La recette GameClient natif monte le composant de production, utilise une proie initiale déclarée créée par les dégâts natifs, puis un segment terminal dont les prérequis et la position sont explicitement préparés ; elle ne prouve pas tout le trajet intermédiaire. Les deux utilisent la boucle et les commandes natives.

Ces preuves ne qualifient pas une campagne intégrale jouée, les huit missions, un téléphone ou une manette physiques, l’écoute audio ni la fidélité artistique 1:1. Les limites originales sont conservées dans les rapports.

## Intégrité de l’archive

[archive-integrity.json](archive-integrity.json) consigne les tailles et SHA-256 après écriture. Les journaux sont compressés avec MTIME nul, sans nom d’en-tête et au niveau 9 ; leur décompression a été comparée aux octets d’origine. Les vérifications dérivées restent distinctes des rapports et métadonnées bruts.

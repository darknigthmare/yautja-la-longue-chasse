# CI du 9 décembre 2026 — source `886d455`

## Origine et résultat

Source exacte : [`886d455016dc14517590e6bd6018c2a8325c5ef6`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/886d455016dc14517590e6bd6018c2a8325c5ef6), arbre `fff4afcc7186077eb1c03d06286e24127f6511f0`.

Workflow [48301230668](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48301230668), job monté [148293752763](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48301230668/job/148293752763), artefact officiel **16284146654**. Le job est terminé avec succès. Le rapport lifecycle contient **12 scénarios PASS sur 12**, aucune erreur JavaScript et aucune requête de ressource de remplacement.

L’analyse, le dépeçage et le prélèvement ont été observés en cours puis terminés avec leurs reçus exacts. L’extraction, le refus puis la réconciliation d’écriture, le rechargement, la conservation, l’interface de 390 px et les commandes remappées passent également.

| Geste | Temps mural observé | Avance de chacune des horloges jeu et rites | Durée native requise |
| --- | ---: | ---: | ---: |
| Analyse | 7,57 s | 1,90 s | 1,40 s |
| Dépeçage | 14,86 s | 3,70 s | 3,20 s |
| Prélèvement de peau | 17,67 s | 4,40 s | 3,9235 s |

Le contrôle du temps restant depuis la dernière observation passe pour chaque geste. Le waiter observe les horloges natives ; il ne fait avancer aucun tick artificiellement. Les durées de chasse sont inchangées. Le prélèvement crée une seule peau brute du Hell-Hound attendu, avec identité de rencontre et de carcasse exacte.

## Fichiers conservés

Le ZIP est l’archive officielle originale, conservée octet pour octet. Le rapport brut, le contrôle indépendant et les métadonnées API sont également des copies exactes. Le journal distant est conservé en gzip déterministe (MTIME nul, aucun nom dans l’en-tête, niveau 9). Sa décompression reproduit exactement les **1 389 743 octets** d’origine, SHA-256 `89d0aea6cb421346fcec1fd802683c51a7de7d91bc4faab106d0a6069482b902`.

| Fichier | Octets archivés | SHA-256 |
| --- | ---: | --- |
| `github-artifact-16284146654.zip` | 3310573 | `d12138515a83cd41d32d25a182fd67a6366a590fc40f83666a9285c8ab6571a6` |
| `lifecycle-report.json` | 182451 | `bc42cc91b6c2d5e31ed9fec0137641fc0da19a24620f9e0e83333e06a7cf6739` |
| `lifecycle-verification.json` | 8487 | `663afd7b41924c074f3b493cdd7361c19cf568402a6517950b28a51e5bc4001c` |
| `github-api-metadata.json` | 5752 | `d8574f6c906a1252cd467d42f68f5d0de1d00745864bf6c39cb96931e0ea87e5` |
| `job-148293752763.log.gz` | 608570 | `6481e262422dafd87a41ce12e646bd69a0b5f64d1726595289d2126429e2f7b6` |
| `medical-autosave-independent-review.json` | 3757 | `ee0743e3174aedfd7b4d6e557000d1c8a2fcc86e1a104a469d7b71d2e67f4856` |

[archive-integrity.json](archive-integrity.json) consigne les vérifications après copie, la correspondance avec les fichiers d’origine et l’empreinte du journal décompressé. Le rapport JSON indépendant conserve ses chemins temporaires d’origine pour ne pas réécrire la preuve ; leurs équivalents archivés sont indiqués dans ce tableau.

## Captures incluses dans le ZIP

Les trois captures natives restent dans `github-artifact-16284146654.zip`, sous `qa-hunt-lifecycle-v112/`. Elles ne sont pas dupliquées dans ce dossier :

- `mounted-harvest-native.png` — 1120 × 900, 710 437 octets ;
- `mounted-conservation-native.png` — 1120 × 900, 260 244 octets ;
- `mapped-workshop-phone-native.png` — 390 × 2462, 446 522 octets.

Leurs tailles, dimensions PNG et SHA-256 ont été vérifiés contre le rapport. Les aperçus réduits sont également dans le ZIP et ne remplacent pas les images natives. Le ZIP contient aussi les autres preuves du job ; le présent contrôle indépendant porte sur le rapport lifecycle et ses trois captures natives.

## Portée de la qualification

La fixture monte le vrai `HuntCanvas`, sa boucle native et ses commandes. Elle admet une rencontre déterminée et prépare uniquement les prérequis explicitement déclarés avant l’extraction. Le pont de persistance exécute les callbacks extraits du vrai `GameClient`, avec le stockage navigateur et l’atelier monté. Les empreintes runtime de `HuntCanvas` et de `GameClient`, ainsi que celles de la recette et de son test de gardes, ont été comparées aux blobs Git de la source exacte.

Cette preuve ne qualifie pas une campagne intégrale jouée, l’intégralité de `GameClient`, un téléphone ou une manette physiques, ni la fidélité artistique 1:1. Le job natif GameClient du même run a également réussi, mais son artefact distinct ne fait pas partie de cette vérification.

## Revue médicale postérieure, séparée

[medical-autosave-independent-review.json](medical-autosave-independent-review.json) consigne une revue de source favorable du correctif qui distingue autosauvegarde et sauvegarde manuelle pour la suspension de `ShipInterior25D`. Les gardes transactionnelles médicales restent actives pour les deux. Les 10 tests de l’auteur ont été relus avec leur échec ciblé avant correction ; le relecteur ne les a pas réexécutés.

Cette revue porte sur les deux SHA enregistrés dans son JSON. Le correctif médical est postérieur à la source navigateur `886d455` : la réussite lifecycle de ce dossier ne doit pas lui être réattribuée. Le parcours médical complet doit encore être exécuté et attesté sur une source qui contient ce correctif.

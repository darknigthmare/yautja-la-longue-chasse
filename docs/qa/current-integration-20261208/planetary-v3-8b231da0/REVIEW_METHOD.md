# Préparation de la revue de l’inventaire V3

État : lecture seule du dépôt ; candidat V3 officiel non reçu dans cette préparation, aucune admission effectuée. Aucun générateur de runtime n’a été exécuté et aucun inventaire V3 n’a été reconstruit.

## Base publiée effectivement retrouvée

Le commit V3 `8b231da0f4eb6768df0185f0a6de7b266b076617`, arbre `be12fa37c88776d20d58ab24a5e74fc5b40a36da`, a pour parent direct D `d390d16e99d6abdd9d750ed6e2830df5ee2c6b22`. D, arbre `0c51d7c0cf0c696cd460ca5dc4afe53b728f49ab`, a pour parent S2 `70d8f6f58d964b885b858bd61bc6a830b9ae7904`, arbre `45bb4a74646d21cb58617f093d4083ee68c41ad9`. D ne change que le dossier d’admission, et ce dossier est inchangé dans V3 : arbre `dafc856b654f028d49425f97e8fdffccf62a30df`.

L’inventaire admis dans D mesure **1 300 420 octets**, SHA256 `078087e36b5f8daf4cf2bd18388b9003809275dfd73d008e313a8d797d037242`, blob Git `6d92749665140aca44b6b9e134ababf6e3bf3ec0`. Il décrit S2, **6 710 fichiers et 2 761 159 104 octets d’entrées**. La copie locale courante du dossier docs/qa ne constitue pas la base de cette revue.

Les 43 fichiers directs de l’admission D ont été lus depuis leurs blobs Git et copiés exactement dans `published-D/`, soit **17 587 342 octets**. La liste, les tailles et les empreintes sont dans `source-delta-precheck.json`. Les sous-dossiers historiques restent dans leurs arbres publiés ; aucune archive du dépôt n’a été modifiée. Le ZIP S2 historique, artifact `16465446047`, a été vérifié contre son blob dans D : 352 707 octets, SHA256 `a87ec67416cd0bfe4f2cf0cd6e3e737c0802e8c8b0fe2553de70e12b7109eda8`, CRC valides, unique membre identique à l’inventaire publié. Voir `previous-official-artifact-precheck.json`.

## Seize entrées source affectées

Le précontrôle des objets Git attend **4 ajouts, 12 modifications et aucun retrait**, soit **6 714 entrées et 2 761 235 683 octets inventoriés**. Les **6 698 autres lignes**, dont **1 796 entrées publiques**, doivent rester identiques avec leurs triplets mode/type/blob. Ces comptes sont dérivés des sources ; ils ne remplacent pas l’examen du futur candidat officiel.

| Changement | Entrée | Octets D | Octets V3 |
| --- | --- | ---: | ---: |
| Modification | `.github/workflows/player-prosthetics-v1.yml` | 19431 | 19677 |
| Modification | `app/dev/recent-additions.ts` | 15440 | 15755 |
| Modification | `app/game/GameClient.tsx` | 729095 | 729524 |
| Modification | `app/game/HuntCanvas.tsx` | 1037565 | 1042284 |
| Modification | `app/game/PlanetaryExpeditionV1.tsx` | 16931 | 19900 |
| Ajout | `app/game/huntPlanetaryFaunaSpriteV3.ts` | — | 4903 |
| Modification | `app/game/save.ts` | 186110 | 186110 |
| Modification | `app/game/systems/huntAuthoredObjectivesV1.ts` | 19433 | 20277 |
| Modification | `app/game/systems/huntCaptureCheckpointCodecV2.ts` | 38051 | 39101 |
| Ajout | `app/game/systems/planetaryExpeditionV3.ts` | — | 35635 |
| Ajout | `app/game/systems/planetaryFaunaV3.ts` | — | 13971 |
| Modification | `app/game/systems/planetaryJournalV2.ts` | 1145 | 1731 |
| Modification | `app/game/systems/planetaryPersistenceV1.ts` | 5663 | 5888 |
| Modification | `app/game/systems/planetaryRegionsV2.ts` | 4702 | 4711 |
| Ajout | `app/game/systems/planetarySceneCheckpointV3.ts` | — | 10493 |
| Modification | `app/game/types.ts` | 41915 | 42100 |

Les 16 contenus V3 et les 12 préimages D ont été relus depuis leurs objets Git, puis hachés : `source-delta-precheck.json` contient tous les SHA256 et blobs. Les objets de toutes les entrées non modifiées sont identiques entre S2, D et V3. Le helper de sprites publié porte le SHA256 `dd363799cce722ddfee91b20837755bc1a0296f520022f4c1531155dfc96a640` ; cette valeur est celle des octets du commit publié, après la correction d’espaces documentée par la preuve distincte.

Le workflow médical était déjà inventorié. Le workflow planétaire, les nouveaux tests, leur fixture, le script navigateur et les documents de campagne restent hors du périmètre figé V113 ; leurs preuves dédiées sont distinctes. Les sources app sont toutes couvertes par le parcours dynamique de `app/`. Les générateurs, déclarations et recettes incluses n’ont pas changé ; aucun ajout public n’intervient dans ce commit. Rien ne justifie de modifier le périmètre de l’inventaire pendant cette admission.

## Treize gardes

`guard-precheck.json` vérifie indépendamment les 13 fichiers protégés par objets Git, octets et SHA256 entre D et V3. Ils correspondent aux empreintes de la preuve V3 publiée. Aucun fichier protégé, générateur, seuil, assertion ou règle d’admission n’a été changé pour contourner le contrôle.

## Procédure dès disponibilité de l’artefact officiel

1. Conserver les exports GitHub du run `48676331208`, du job `149615224289` et de l’artefact produit. Vérifier le dépôt, le workflow, le SHA V3 exact, le run et l’essai. Sauvegarder le journal brut officiel et distinguer le succès de `--write` de l’échec attendu de `--check` face à l’inventaire D.
2. Télécharger le ZIP officiel, vérifier sa taille et son digest contre les métadonnées, contrôler ses CRC et lister ses membres. Extraire `runtime-inputs.json` sans réécriture, reformatage ou recalcul. Conserver l’archive originale et l’empreinte des octets extraits.
3. Le job dialogue `149615223340`, d’après le relevé root, a annoncé le courant V3 **1 301 124 octets**, SHA256 `cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d`. Exiger l’accord avec les octets du producteur ; toute divergence impose une explication avant admission. Ce relevé n’est pas un reçu d’artefact.
4. Exécuter le comparateur en lecture seule ci-dessous. Il exige les clés, la portée et la référence historique inchangées, des chemins sûrs et uniques, l’ordre trié, les sommes exactes, les seize contenus Git, les 6 698 lignes inchangées et la couverture de tous les fichiers app. Son rapport reste un contrôle d’octets ; la provenance officielle reste à confirmer séparément.
5. Si le ZIP contient un reçu brut, le conserver exactement. S’il n’en contient pas, toute dérivation depuis le journal officiel doit utiliser la fonction bornée existante, être explicitement étiquetée comme dérivée et conserver `CANDIDATE_GENERATED_NOT_ADMITTED` / `pending-independent-review`. Une décision d’admission ultérieure appartient à son propre document.
6. Faire une seconde revue distincte du candidat et de sa provenance. Préserver les 43 fichiers directs de l’admission D octet pour octet, par exemple dans `history/70d8f6f5/`, avec manifeste lié à D. Préserver aussi les archives antérieures, `planetary-s2-70d8f6f5/` et les autres preuves existantes, avec leurs statuts historiques. Les vieux fichiers directs gardent leur portée d’origine.
7. Préparer ensuite seulement une admission documentaire séparée, parent du source V3 exact, limitée à `docs/qa/current-integration-20261208/`. Ne toucher ni à l’application, ni aux 13 gardes, ni à l’inventaire historique du 3 novembre. Le `--check` officiel inchangé devra réussir sur ce nouveau commit ; cette vérification ne se déduit ni de la revue ni de la CI S2/D.

```sh
python /tmp/planetary-v3-admission-review-24f872a9a2b1/compare-official-candidate.py /chemin/vers/runtime-inputs.json
```

Le comparateur écrit uniquement `candidate-byte-comparison.json` dans ce dossier temporaire. Il n’a pas été exécuté faute de candidat officiel reçu ici. Sa syntaxe a été contrôlée. Il ne modifie jamais le candidat et ne prononce aucune admission.

Le contrôle global de typage, le build, le gameplay, le navigateur, la publication, la fusion et la validation artistique restent des qualifications distinctes de cet inventaire. Aucun push ni aucune modification de docs/qa courant n’a été réalisé par cette préparation.

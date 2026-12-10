# Reprise de la Bible — 3 décembre 2026

## Livraison intermédiaire PHASE E2

Les deux Excel vérifiés, l’archive de leurs originaux et les preuves ci-dessous sont ajoutés à la branche de la PR252 pour revue. Le statut est **CORE_WORKBOOKS_QUALIFIED_CANONICAL_PENDING**. La PR reste un brouillon ; aucune fusion dans main ni publication de production n’est attestée ici.

Le [candidat C6](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/3b195c107905765c573dc6a901ba4aaa2eda3c8a) a réussi les 14 groupes de [qualification](qualified/qualification.json), avec 1 065 tests Node réussis, sans échec ni test sauté. L’arbre applicatif qualifié est `b288ee4d1a5a518a14051cedd24914e10f027866`. Le [run source](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47148704078) et le [reçu final](qualified/final-summary.json) distinguent cette qualification technique des limites encore ouvertes.

## Excel et reproduction

- [Inventaire de la Bible](../INVENTAIRE_BIBLE_20261203.xlsx) et [lots P0–P3](../YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx) : copies DEFLATE vérifiées, avec membres, contenus OOXML et CRC identiques aux originaux ; les conteneurs ont des empreintes distinctes.
- [original-workbooks.zip](original-workbooks.zip) conserve les deux XLSX originaux ZIP_STORED sans modifier leurs octets. L’archive externe et ses deux membres ont été relus et leurs empreintes vérifiées indépendamment.
- [Compression](qualified/compression-result.json), [originaux](qualified/original-workbooks-receipt.json) et [résultat des classeurs](qualified/workbook-result.json) : preuves exactes de génération et de lecture des 5 + 6 feuilles.
- [Entrées préparatoires](qualified/inputs/) : utiliser ces entrées et les dépendances verrouillées sur le commit source C6 avec `scripts/export-bible-reprise-20261203.mjs`, puis `--check`. Ne pas réexporter les JSON déjà qualifiés : l’exporteur n’est pas idempotent. Les builders historiques comparent les originaux ZIP_STORED, pas les copies DEFLATE.

Les rapports conservés sont les octets originaux des sorties CI ; leurs chemins internes décrivent l’arborescence d’artefacts du run. L’[index de transport](qualified/proof-transport-index.json) préserve les identités des sorties C6 et les preuves restées dans Actions. Le [reçu d’intégration](delivery-integration-receipt.json) énumère les entrées ajoutées à PHASE E2. Le contrôle XML ne constitue pas une ouverture dans Excel ou LibreOffice natif.

## Raccordements et recettes

Les audits d’image ont réellement contrôlé les 800 paires master/runtime V19 et les 258 nouveaux PNG originaux après hydratation des 1 859 entrées déclarées. Cela ne certifie pas le placement de chaque décor dans chaque scène. Le [manifeste natif original](qualified/native-assets.json) décrit les ressources contrôlées.

## Canonical encore en attente

Le fichier courant `docs/qa/current-integration-20261103/runtime-inputs.json` reste inchangé : **3 083 entrées**, Git `398edafcc7e9e059fd9d60ec981e7c33a619a3d8`.

Le générateur officiel a réellement produit sur C6 un candidat de **5 111 entrées**, 1 012 327 octets, Git calculé `8a1ad3d6543541dc4295259f013334ece5d7ae42`, SHA256 `471346d0225d0d53d58b72362594ffdae2e3d27fa84fd145b59b9007d4d9b1c4`. Son [reçu original](qualified/runtime-generator-receipt.json) est conservé ; les octets du candidat restent dans l’artefact C6 et ne sont pas copiés dans le canonical par cette phase.

Il reste à persister ce candidat exact dans le package final, puis à exécuter la commande officielle inchangée `node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261103/runtime-inputs.json` sur la source exacte de ce package. Aucun succès de cette future vérification n’est attribué à PHASE E2. Les snapshots et certificats historiques restent inchangés.

## Parcours et recettes réellement qualifiés

La page `/dev` contient les parcours de personnalisation, forge, guerre, orbite, abordage, compagnons et déplacement ; ses quatre simulations stratégiques utilisent leur propre état en mémoire. Les 17 images d’apprentissage raccordées sont des portraits. La recette principale couvre 21 contextes à 1 440, 390 et 320 pixels et quatre exercices existants. L’abordage utilise le vrai objectif et le SAS du pont central ; la carte orbitale et les zooms de références ont été corrigés pour les petits écrans.

La [recette guerre complémentaire](tail-war8-47152068048/qualification.json) a réussi 8 scénarios et 2 gardes sur sa propre source QA, avec le même arbre applicatif. Les fixtures d’admission et les limites sont décrites dans les preuves ; elles ne certifient pas une campagne complète.

La [recette de raccords GameClient](tail-assets-47186692528/qualification.json) a réussi les 12 contrôles sur sa source QA `b24e49e64f904a98bede2e01b60a0d55152d05d0` : 186 ressources originales HEAD, 14 captures, aucune ressource manquante ni erreur page ou console. Son [reçu de référence](tail-assets-47186692528/report-reference.json) pointe le vrai rapport de 717 645 octets et l’artefact contenant rapport et captures ; le rapport complet n’est pas prétendu copié ici. Les deux sorties et le rechargement sont des parcours bornés avec admissions d’équipement déclarées.

Les [recettes d’entraînement et de services du vaisseau](../../docs/qa/bible-tail-ship-training-20261203/qualification.json) réussissent respectivement **29/29**, **8/8** et **10/10** cas sur la source `4161e810ba6422b520a1e88e81a630c171ed62eb`. Le checkout prépare 61 feuilles natives supplémentaires avant Chromium : 63 fichiers sont matérialisés et contrôlés. Les recettes, les assertions et le délai d’attente natif de 15 secondes restent inchangés. Les JSON stdout originaux sont conservés ; [leur référence](../../docs/qa/bible-tail-ship-training-20261203/report-reference.json) précise que les rapports détaillés de ce run n’ont pas été archivés.

La [recette originale du cycle de chasse](../../docs/qa/bible-tail-20261203/hunt-original-47209011706.confirmation.stdout.log) réussit **12/12** scénarios sur la source `225c2262a71601d43cf3387b537179f6bb40ab1a`, avec ses délais de 12 secondes, sans copie modifiée ni observateur. Elle vérifie 155 ressources natives et les parcours de récolte, extraction, stockage réel, refus puis récupération et atelier. Les [rapports et captures](../../docs/qa/bible-tail-20261203/hunt-original-47209011706.artifact-reference.json) restent liés à leur artefact exact.

Le premier run `47192284890` garde son échec de délai et sa cause non déterminée. Un [diagnostic distinct](../../docs/qa/bible-tail-20261203/hunt-diagnostic-47207435575.artifact-reference.json) a également réussi ; sa récolte a duré 9 906 ms réelles pour 3,8 s simulées et n’a utilisé aucun budget supplémentaire. Il ne constitue pas une qualification de performance. Sa recette temporaire est conservée dans son commit source, en dehors de l’arbre livré.

## Points restant ouverts

Les 67 missions historiquement raccordées, R2-M017 partielle et leurs certificats sont préservés. Six nouvelles lignes sont qualifiées dans leur portée technique ; les trois lignes artistiques restent ouvertes. Les cinq études Ahab proviennent du même original et restent des aperçus en lecture seule, alpha HOLD, hors équipement et hors du rig ; cinq autres études du lot prévu et 357 sprites d’équipement dédiés restent à produire. Les nouveaux ajouts The PIT de la PR236 restent une tranche séparée.

La fidélité canonique 1:1, la validation artistique humaine, le multijoueur entre appareils, les appareils physiques, la victoire native complète et l’exécutable Windows ne sont pas certifiés. Les tentatives précédentes gardent leurs résultats initiaux dans `attempt-*`. Le [rapprochement documentaire](../../docs/campagne/complements-20261203/RAPPROCHEMENT_20261203.md) préserve la Bible courante et les nouveaux compléments.

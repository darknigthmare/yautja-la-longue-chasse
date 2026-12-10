# Inventaire courant — planètes vivantes, source S2

L’inventaire reprend sans reformatage les octets produits par le générateur officiel sur `70d8f6f58d964b885b858bd61bc6a830b9ae7904`, arbre `45bb4a74646d21cb58617f093d4083ee68c41ad9`. Ce commit documentaire a cette source pour parent et modifie uniquement le dossier d’admission. Les développements de faune V3 en cours n’en font pas partie.

## Production et double revue

L’[exécution officielle](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48659347368/jobs/149555763461) a produit le candidat de **1 300 420 octets**, SHA256 `078087e36b5f8daf4cf2bd18388b9003809275dfd73d008e313a8d797d037242`. L’artefact `16465446047` pèse **352 707 octets** ; son SHA256 `a87ec67416cd0bfe4f2cf0cd6e3e737c0802e8c8b0fe2553de70e12b7109eda8` et son CRC ont été vérifiés.

Le JSON contient **6 710 entrées**, représentant **2 761 159 104 octets** : 19 ajouts, 41 modifications, aucun retrait. Les 6 650 autres lignes et objets Git, dont 1 796 entrées publiques, sont identiques à la source de génération précédente `74a20326`. Les 60 contenus ajoutés ou modifiés ont été rehashés depuis leurs objets Git S2. Le périmètre, la référence historique et les treize contrôles examinés sont inchangés. Tous les fichiers applicatifs réguliers sont couverts.

La [revue indépendante intégrale](planetary-s2-70d8f6f5/candidate-review.json), la [revue root](planetary-s2-70d8f6f5/candidate-root-review.json), leurs scripts, les métadonnées GitHub, le ZIP et les journaux sont conservés dans `planetary-s2-70d8f6f5/`. Les preuves antérieures restent dans leur archive ; un ancien fichier portant une autre source garde sa portée historique.

## Statut historique préservé

Le `--write` officiel a réussi. Le `--check` suivant a recalculé exactement ce candidat, puis refusé l’ancien inventaire engagé `2d10352a…`. Le job garde donc **failure**, le contrôle son **code 1**, et ses étapes suivantes leur état **skipped**. Le contrôle inchangé doit passer sur ce commit documentaire après publication. Cette exigence n’est pas remplacée par la revue locale.

Le ZIP ne contient aucun reçu brut. `runtime-generator-receipt.json` est explicitement dérivé du journal officiel et du ZIP, via la fonction bornée existante. Il garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et son champ `pending-independent-review` inchangés. La décision ultérieure figure exclusivement dans `admission.json`.

```sh
node scripts/snapshot-runtime-v113.mjs --write outputs/qa-ship-interior-25d/runtime-inputs.json
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

## Conservation et portée

Les **43 fichiers directs** de l’admission précédente, **17 585 184 octets**, sont archivés octet pour octet dans `history/74a20326/`. Le manifeste conserve leurs tailles, SHA256 et objets Git. Les archives antérieures, les preuves `post-admission-v274/` et l’inventaire du 3 novembre ne changent pas. Le dossier d’admission est exclu des entrées du générateur.

La revue vérifie l’identité de l’inventaire officiel et sa correspondance avec la source publiée. Elle ne qualifie ni le gameplay, ni l’art, ni un déploiement. Le typage et la compilation de production réussis sur S2 sont des preuves distinctes. Aucun snapshot complet local n’a été annoncé sur le checkout partiel.

# Inventaire courant admis — consolidation de 32 PR, 9 décembre 2026

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `2bb340e4130caca66bd30bd86dd4c8ac2af112ad`, arbre `0f3a84f043111e64d4840542de15a03bd0107adc`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48389651647](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48389651647) : succès sur le SHA indiqué, tentative 1.
- Artefact `16328437892`, archive `official-artifact-2bb340e4.zip` : 1,296,541 octets ; SHA-256 `863a68e34b6f2bcac9c4a1afc8c98d8d52a22e58f344a555865ed6f2043173f0`.
- Inventaire : 6,576 entrées, 2,756,492,535 octets inventoriés ; JSON de 1,276,845 octets, SHA-256 `24157f750c96d3221c400494ccfad67cab7c6bb178088a2f7c057a6652003b83`.
- 0 entrées ajoutées, 2 modifiées, aucune retirée, 6574 identiques avec le même objet Git. Les 2 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,257 fichiers, 201,521,037 octets ; SHA-256 `de1791ba60b759d617807841a514a8191f4aefa3e610a3786e7b47edf5a150e6`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 32 têtes de PR gelées jusqu’à #303 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 19 anciens fichiers courants sont archivés octet pour octet dans `history/9a09e65a/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

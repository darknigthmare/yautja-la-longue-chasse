# Inventaire courant admis — consolidation de 37 PR

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `bb237ada04ec487bbfd3c4ae2b380582a8cbe180`, arbre `809f98079d904b01c96e2d32f57757434eb156ed`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48451057365](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48451057365) : succès sur le SHA indiqué, tentative 1.
- Artefact `16357146263`, archive `official-artifact-bb237ada.zip` : 1,309,425 octets ; SHA-256 `300388bc1f4d4c0b2901e8c603ba744b55478bf9a8837c2fc904e80985d918e9`.
- Inventaire : 6,685 entrées, 2,760,812,236 octets inventoriés ; JSON de 1,296,109 octets, SHA-256 `6821de4020be8be47744b230dc04e816c34eda5f2a13ca4c45de24f4c7930fd0`.
- 0 entrées ajoutées, 1 modifiées, aucune retirée, 6684 identiques avec le même objet Git. Les 1 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,317 fichiers, 202,332,010 octets ; SHA-256 `ac11f8225664d3ebc1624a9919effc8c2a989df1b353931f92ef6b2438a93cfe`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 37 têtes de PR gelées jusqu’à #310 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 37 anciens fichiers courants sont archivés octet pour octet dans `history/5397f06e/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

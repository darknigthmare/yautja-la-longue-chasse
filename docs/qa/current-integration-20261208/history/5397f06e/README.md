# Inventaire courant admis — consolidation de 37 PR

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `5397f06e086169b02e9b349dd8a7f0ddd514940f`, arbre `bb73662eaa33793360bf6acd2c1d630483712aea`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48442871641](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48442871641) : succès sur le SHA indiqué, tentative 1.
- Artefact `16353216051`, archive `official-artifact-5397f06e.zip` : 1,309,450 octets ; SHA-256 `c49b745ea102384fc8c300471b95f028ea5bd3232f4b065824ec7f92af0cc6e8`.
- Inventaire : 6,685 entrées, 2,760,811,297 octets inventoriés ; JSON de 1,296,109 octets, SHA-256 `ac62ccf8d7788443cd7a7153361ea5d53af66b971bc831478bd72efa40ca323f`.
- 6 entrées ajoutées, 5 modifiées, aucune retirée, 6674 identiques avec le même objet Git. Les 11 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,317 fichiers, 202,331,071 octets ; SHA-256 `4c047e5a8bcdb8a07c866e7a85d2a1633116e384c432a965c4bc213acc45a316`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 37 têtes de PR gelées jusqu’à #310 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 36 anciens fichiers courants sont archivés octet pour octet dans `history/5ad1aa6b/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

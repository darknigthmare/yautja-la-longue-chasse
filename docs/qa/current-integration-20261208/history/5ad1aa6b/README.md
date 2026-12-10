# Inventaire courant admis — consolidation de 37 PR

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `5ad1aa6bbfe389fdac1cfac634b539079493d74b`, arbre `f60a8f485eb96459aa7ab17391b98231a70da3ed`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48437196136](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48437196136) : succès sur le SHA indiqué, tentative 1.
- Artefact `16348444437`, archive `official-artifact-5ad1aa6b.zip` : 1,308,825 octets ; SHA-256 `4eed9446a82df2969ccef129cdb915767111e1f9da2d424c8cceb452d2e8b0b5`.
- Inventaire : 6,679 entrées, 2,760,720,941 octets inventoriés ; JSON de 1,295,009 octets, SHA-256 `86b4e6c913ca98b4c50b0591247ea27edddf899a84b47b998d2508f9d27040d3`.
- 103 entrées ajoutées, 76 modifiées, aucune retirée, 6500 identiques avec le même objet Git. Les 179 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,317 fichiers, 202,324,412 octets ; SHA-256 `214ebed5de3f4a2aad2b2f73cc841fc876a602120792771c55f7672285082f61`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 37 têtes de PR gelées jusqu’à #310 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 35 anciens fichiers courants sont archivés octet pour octet dans `history/f33a2902/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

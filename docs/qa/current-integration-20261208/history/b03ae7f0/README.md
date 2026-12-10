# Inventaire courant admis — consolidation de 37 PR

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `b03ae7f07c028d9daf3003eae094c79560a99623`, arbre `46a9ba16c5f3ff24ee86ae7dad560eb40b0abcab`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48460882066](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48460882066) : succès sur le SHA indiqué, tentative 1.
- Artefact `16361577788`, archive `official-artifact-b03ae7f0.zip` : 1,309,564 octets ; SHA-256 `81a5eab4322e4313ebff494807a81a20f66bebc01ab4eb06a79d2a9caa7c6df2`.
- Inventaire : 6,686 entrées, 2,760,817,392 octets inventoriés ; JSON de 1,296,278 octets, SHA-256 `21cac2d450b09cbd38df03bc3cce3beb2cfe97100a64d679ba38574c7aecb604`.
- 1 entrées ajoutées, 1 modifiées, aucune retirée, 6684 identiques avec le même objet Git. Les 2 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,317 fichiers, 202,332,378 octets ; SHA-256 `d9d41bbde9fb5f2f1e666060d11cb14a46bbe34f0af2050f4a647434bc981571`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 37 têtes de PR gelées jusqu’à #310 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 38 anciens fichiers courants sont archivés octet pour octet dans `history/bb237ada/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

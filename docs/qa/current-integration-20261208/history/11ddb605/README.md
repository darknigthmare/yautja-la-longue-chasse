# Inventaire courant admis — consolidation de 31 PR, 9 décembre 2026

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `11ddb605df8698a5f81353f47e667a9f1053d62c`, arbre `4628631e9d9359a38be1db4e25deefd31d930fbf`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48369047515](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48369047515) : succès sur le SHA indiqué, tentative 1.
- Artefact `16316306598`, archive `official-artifact-11ddb605.zip` : 1,288,880 octets ; SHA-256 `0d945d4afe7d54b88f58f1589f056ba959bc5cfb56eda6893b81d16694d45e8b`.
- Inventaire : 6,507 entrées, 2,755,307,965 octets inventoriés ; JSON de 1,264,471 octets, SHA-256 `76dc2861701837d9baf68da2c4396b3aed627c030c5e3fe504b8960968851a53`.
- 3 entrées ajoutées, 6 modifiées, aucune retirée, 6498 identiques avec le même objet Git. Les 9 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,224 fichiers, 200,709,771 octets ; SHA-256 `703a3e434cba9030b4c361890e063fafbc3e5001cabb895fb603fa6e00c5b618`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 31 têtes de PR gelées jusqu’à #302 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 17 anciens fichiers courants sont archivés octet pour octet dans `history/75986d47/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

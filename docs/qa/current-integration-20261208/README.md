# Inventaire courant admis — consolidation de 32 PR, 9 décembre 2026

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `9a09e65a86522048d6f54c1cb0b2cbde00da2e8c`, arbre `f378b3dd9732192a4335e2c75928ded01335c074`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48385703304](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48385703304) : succès sur le SHA indiqué, tentative 1.
- Artefact `16326623042`, archive `official-artifact-9a09e65a.zip` : 1,296,535 octets ; SHA-256 `172c1f192bf3903550bd6523b1e16b4d18062ebe63f24f25cee609a2c36861df`.
- Inventaire : 6,576 entrées, 2,756,490,763 octets inventoriés ; JSON de 1,276,845 octets, SHA-256 `0bddcbd420bcd4b018874adeaceb48b7d81bf3ae10389e226ef8de6b6c12e711`.
- 69 entrées ajoutées, 34 modifiées, aucune retirée, 6473 identiques avec le même objet Git. Les 103 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,257 fichiers, 201,521,017 octets ; SHA-256 `c66bb356c40330cf70a9c92a73848ba730db6c18a0049e5e440544fda50f9e58`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 32 têtes de PR gelées jusqu’à #303 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 18 anciens fichiers courants sont archivés octet pour octet dans `history/11ddb605/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

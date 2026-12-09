# Inventaire courant admis — consolidation de 29 PR, 9 décembre 2026

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `1c60a7b943be65499cb09dd8760c19ca86dc5269`, arbre `b86b4b4b78dec7caf6169543e1fffbbd03761373`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48330693307](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48330693307) : succès sur le SHA indiqué, tentative 1.
- Artefact `16298556770`, archive `official-artifact-1c60a7b9.zip` : 1,242,183 octets ; SHA-256 `67276b0e1e5e0164bfdb4f938284d8fef374429ee53604e161dce0007bbd5819`.
- Inventaire : 6,136 entrées, 2,469,934,933 octets inventoriés ; JSON de 1,194,588 octets, SHA-256 `8692fc2e2aa0ed568c089df6e10beaec5dffb4362022e95ea80a32ffa282a1bf`.
- 178 entrées ajoutées, 53 modifiées, aucune retirée, 5905 identiques avec le même objet Git. Les 231 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,167 fichiers, 199,759,957 octets ; SHA-256 `b3daf3e3e6f5fe1e81741be2d84e704e2af3311ab4138017ca406deeb64c1009`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 29 têtes de PR gelées jusqu’à #300 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 15 anciens fichiers courants sont archivés octet pour octet dans `history/1e3f1ed4/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

## Parcours médical vérifié séparément

La preuve clinique native est conservée dans [clinical-6e95ebd5](clinical-6e95ebd5/README.md), avec son ZIP officiel, ses rapports et ses limites. Son exécution demeure attachée à 6e95ebd5 ; les 2 548 entrées vérifiées sont identiques à la source courante. Elle ne remplace pas le workflow de la PR sur le commit d’admission.

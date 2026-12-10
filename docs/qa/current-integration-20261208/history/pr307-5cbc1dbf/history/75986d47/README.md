# Inventaire courant admis — consolidation de 31 PR, 9 décembre 2026

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `75986d47b3a8289c64871f8a7d14359f618188c0`, arbre `2f0a73c17931c3bd69b9f735e302f4f785a83356`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution 48355610226](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48355610226) : succès sur le SHA indiqué, tentative 1.
- Artefact `16310937209`, archive `official-artifact-75986d47.zip` : 1,288,480 octets ; SHA-256 `bd7d837de7a77648874728df3ec05604eeb130f83a12a0c39d8555ab4855e1d5`.
- Inventaire : 6,504 entrées, 2,755,235,943 octets inventoriés ; JSON de 1,263,945 octets, SHA-256 `42235f2078d3424872fa0f1f1232e836430c9c7611dd8b7feb4e04821889f0ea`.
- 368 entrées ajoutées, 59 modifiées, aucune retirée, 6077 identiques avec le même objet Git. Les 427 entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : 6,224 fichiers, 200,706,271 octets ; SHA-256 `fc23ed50a887b429d70e50b51e37d18f155b49f20d68606937d6180193a7b28e`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les 31 têtes de PR gelées jusqu’à #302 sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les 16 anciens fichiers courants sont archivés octet pour octet dans `history/1c60a7b9/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve 11 exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.

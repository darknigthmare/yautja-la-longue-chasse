# Contrôle des conversations « Old » avant archivage

**Date : 11 décembre 2026, Europe/Paris.** Référence principale inspectée : [`47e43fe35612`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/47e43fe35612d761af98f25980b3b424db43290c).

**Résultat : conservation intégrale non certifiée ; aucune conversation archivée.** Les concepts des sept grandes familles examinées disposent de documents sur GitHub. Les extraits d’historique accessibles ne permettent toutefois pas de comparer l’intégralité de chaque discussion et de ses livrables.

## Documents de contrôle

- [Concepts connus et références du dépôt](CONCEPTS_CONNUS.md).
- [Inventaire, correspondances, commits, empreintes et limites](VERIFICATION.json).
- [Relecture distante indépendante du premier original de customisation C1](REMOTE_READBACK_C1_2026-12-11.json).

## Périmètre réellement vérifié

- 20 titres contenant « Old » directement observés dans les extraits disponibles ; deux autres titres seulement cités et un titre ambigu « -Olc ». Le nombre total de fils « Old » du projet reste inconnu.
- 31 lectures de fichiers GitHub : 24 documents/manifestes et des extraits de sept modules de code, sur huit arbres de développement.
- 984 références de branche énumérées ; les quatre branches d’archives identifiées ont été examinées selon les limites détaillées ci-dessous.
- 21 chemins d’images choisis dans les manifestes Réserve, Canopy et planètes : tous présents dans leurs arbres. Un fichier relu et contrôlé par SHA-256 ; vingt vérifiés uniquement par présence dans l’arbre.
- C1 récupéré depuis GitHub dans un dépôt neuf, reconstitué et contrôlé indépendamment : 7/7 morceaux et 32/32 membres conformes.

Le critère demandé est la conservation des contenus et des concepts. Une PR ouverte ou un chantier de gameplay encore inachevé ne rend pas à lui seul une discussion inarchivable si ses sources et ses décisions sont intégralement conservées et identifiables.

## Les vingt titres directement observés

| Repère | Titre observé | Famille | Archivage |
| --- | --- | --- | --- |
| OLD-01 | Corrections personnages modulaires 6-Old | Personnages modulaires | Non validé : fil complet inaccessible |
| OLD-02 | nterface de chasse Réserve 5-Old | Réserve | Non validé : fil complet inaccessible |
| OLD-03 | Interface de chasse Réserve 4-Old | Réserve | Non validé : fil complet inaccessible |
| OLD-04 | Vérifier et développer le code 3-Old | Parcours de vie et code | Non validé : fil complet inaccessible |
| OLD-05 | État des planètes 1-Old | Planètes | Non validé : fil complet inaccessible |
| OLD-06 | Synchroniser GitHub et améliorer la page dev1-Old | Synchronisation et nettoyage | Non validé : fil complet inaccessible |
| OLD-07 | Synchroniser GitHub et améliorer la page dev 3-Old | Synchronisation et nettoyage | Non validé : fil complet inaccessible |
| OLD-08 | Synchroniser GitHub et améliorer la page dev 2-Old | Synchronisation et nettoyage | Non validé : fil complet inaccessible |
| OLD-09 | envois github terminée 4-Old | Envois, audit et prothèses | Non validé : fil complet inaccessible |
| OLD-10 | Vérifier et développer le code 2-Old | Parcours de vie et code | Non validé : fil complet inaccessible |
| OLD-11 | Améliorer les animations gore 6-Old | Animations gore | Non validé : fil complet inaccessible |
| OLD-12 | envois github terminée 3-Old | Envois, audit et prothèses | Non validé : fil complet inaccessible |
| OLD-13 | Corrections personnages modulaires 5-Old | Personnages modulaires | Non validé : fil complet inaccessible |
| OLD-14 | Implémentation animations vocalisations 3-Old | Vocalisations et PHG | Non validé : fil complet inaccessible |
| OLD-15 | Interface de chasse Réserve 3-Old | Réserve | Non validé : fil complet inaccessible |
| OLD-16 | Nettoyer les fichiers GitHub-Old | Synchronisation et nettoyage | Non validé : fil complet inaccessible |
| OLD-17 | Implémentation animations vocalisations 2-Old | Vocalisations et PHG | Non validé : fil complet inaccessible |
| OLD-18 | Interface de chasse Réserve 2-Old | Réserve | Non validé : fil complet inaccessible |
| OLD-19 | Vérifier et développer le code 1-Old | Parcours de vie et code | Non validé : fil complet inaccessible |
| OLD-20 | Corrections personnages modulaires 4-Old | Personnages modulaires | Non validé : fil complet inaccessible |

Le titre « nterface de chasse Réserve 5-Old » est conservé tel qu’il apparaît ; « Interface de chasse Réserve 5-Old » est un alias observé. « Corrections personnages modulaires 6Old » est également un alias cité. Aucun lien de conversation n’est inventé à partir d’un titre.

### Titres supplémentaires à identifier

- « Interface de chasse Réserve 1 - Old » : seulement cité dans une reprise.
- « Améliorer les animations gore 8-Old » : seulement cité dans une reprise.
- « État des planètes 2-Olc » : titre observé avec une autre lettre finale ; une reprise cite « etat des planete 2-Old ». Leur identité commune reste à confirmer.

## Où sont écrits les concepts

| Domaine | Document de référence lu | Suite inspectée |
| --- | --- | --- |
| Réserve | [reserve-hunt-command-v1.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/reserve-hunt-command-v1.md) | [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314) ; `d51d165e76fb` |
| Personnages modulaires | [freeroam-modular-suite-v253.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/freeroam-modular-suite-v253.md) | [PR #318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318) ; `d64af65411c8` |
| Vocalisations et PHG | [reprise-vocalisations-phg-v275-20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/reprise-vocalisations-phg-v275-20261209.md) | [PR #312](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/312) ; `e181d65f8fd5` |
| Animations gore | [hunt-feedback-v281.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/hunt-feedback-v281.md) | [PR #317](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/317) ; `f8e21b0206c6` |
| Planètes | [BIBLE_PLANETES_VIVANTES.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/71c55f15722b0b7cad3264535c14950b07da59b7/docs/campagne/planetes-vivantes-20261210/BIBLE_PLANETES_VIVANTES.md) | [PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) ; `71c55f15722b` |
| Parcours de vie et code | [life-paths-lore-v1.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/life-paths-lore-v1.md) | [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315) ; `6ca7b965a291` |
| Envois, audit et prothèses | [REPRISE_ENVOIS_GITHUB_2_20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/audit-global-20261209/REPRISE_ENVOIS_GITHUB_2_20261209.md) | [PR #321](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/321) ; `821a91f98015` |

Les liens sont figés sur les commits inspectés. Les champs `main_status` du registre JSON indiquent si le même contenu était déjà dans la branche principale, différent, ou absent à la référence de départ. Le registre de concepts rassemble aussi les exigences connues des discussions de synchronisation.

## Conservation des archives

| Ensemble | Constat | Portée de la preuve |
| --- | --- | --- |
| Complément A | 423 versions, sept ZIP et reçu distant présents. Les dix chemins du reçu concordent avec l’arbre actuel. | Relecture des octets effectuée le 10/12, reçu et identifiants Git recoupés le 11/12. |
| B | 2 596 versions dans 11 ZIP préparés. ZIP non présents dans la branche de sauvegarde prévue. | Publication de ces conteneurs non démontrée. |
| D | 833 versions dans six ZIP préparés. Même absence à la destination prévue. | Publication de ces conteneurs non démontrée. |
| D2 | Dix versions dans un ZIP préparé. Même absence à la destination prévue. | Publication de ce conteneur non démontrée. |
| Customisation C1 | 53 992 491 octets, sept morceaux, 32 membres : tous contrôlés depuis une copie distante neuve. | Conservation exacte de cet original confirmée par le nouveau reçu. |
| Customisation C2 à C7 | Six branches prévues non retrouvées dans le relevé. | Conservation de ces six originaux sur GitHub non certifiée ; les fichiers originaux sont encore retrouvés dans les fichiers enregistrés. |

Les lots B/D/D2 totalisent **3 439 versions dans 18 ZIP**. L’absence de leurs conteneurs à la destination prévue ne signifie pas que leurs fichiers individuels sont tous absents des branches de développement. Le contrôle n’en déduit donc pas un pourcentage global de perte.

Sources : [reçu A](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/bfdd6a760ce9baf447890c15c4cdf336aca91bcf/complements/20261210-095555/REMOTE-READBACK.json), [branche d’archives du 10/12](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/bfdd6a760ce9baf447890c15c4cdf336aca91bcf), [manifeste historique C1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/ef015fcfab5187f4b0600090f4ac08fc634d4c2b/MANIFEST.json), [nouveau contrôle C1](REMOTE_READBACK_C1_2026-12-11.json). Le manifeste C1 historique conserve son ancien état `remote_verified:false` ; le présent reçu ajoute la preuve du 11/12 sans modifier ce témoin historique.

Deux autres sauvegardes ont été contrôlées : le [01/12](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/86f3a24526714aaae56208d6a44c45ba9b322eb1/archives/chatgpt-sources-20261201) contient deux recettes de ZIP ; le [09/12](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d2f234c50900e2d17a032832e235c2102e048649/manifest/files.json) inventorie 861 entrées et 451 000 202 octets. Aucun export complet de discussion n’y a été identifié dans le périmètre inspecté. Les ZIP du 01/12 n’ont pas été reconstruits dans ce contrôle, et les 861 contenus du 09/12 n’ont pas tous été relus.

## Cinq états historiques non retrouvés

Le manifeste de préparation B signalait cinq captures exactes indisponibles, pour **54 181 octets**. Les cinq identifiants d’objet ont été interrogés sur GitHub le 11/12 : les cinq réponses sont `404 Not Found`.

| Fichier de l’instantané | Octets | Objet Git attendu |
| --- | ---: | --- |
| `gore-v283/tests/browser/hunt-carcass-v283.fixture.jsx` | 8 457 | `beba36e6ee0e4667c8de7d7eaf5c83186c8c89c8` |
| `catalogue-audits/research_v6/package_delivery.py` | 15 825 | `18cfd33d2a01bff0b912ad877ae6adf5b4cae80e` |
| `modular-continuation/yautja-modular/docs/official-arsenal-references-v260.md` | 8 447 | `24dbb6d76e019b7c21dc80146c3552be491301be` |
| `modular-continuation/yautja-modular/scripts/qa-official-arsenal-v260.mjs` | 13 546 | `8cdbb7344d03f6b5c4b79db5a37316851cbe28d6` |
| `vocalisations-continuation/yautja-vocalisations-v281/docs/gameplay/reprise-vocalisations-phg-v281-20261210.md` | 7 906 | `aa830d4738530f69dfeec23dd6f60816b3ce5846` |

Ces réponses portent sur les objets Git demandés. Elles ne prouvent pas l’absence des mêmes octets à l’intérieur de toutes les archives compressées. Les SHA-256, tailles et résultats de contrôle sont conservés dans le registre JSON. Une version actuelle ou une reconstruction ne remplace pas une preuve d’identité des anciens octets.

La [note de reprise V281](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/hunt-feedback-v281.md) rapporte également que le dossier V280 était inaccessible et que ses corrections avaient été reconstruites ; elle ne prétend pas restituer l’ancien commit ou ses preuves visuelles. Un sauvetage ultérieur de ces éléments reste à établir.

## Ce qui manque pour autoriser l’archivage à 100 %

1. Obtenir l’inventaire complet des discussions réellement intitulées « -Old », avec leur identité certaine.
2. Relire le contenu intégral de chaque discussion et relever chacun de ses fichiers, images, archives, décisions et corrections.
3. Rapprocher chaque livrable de sa copie vérifiée sur GitHub et chaque concept de son document et de sa section. Les éléments encore à réaliser doivent rester explicitement suivis.
4. Résoudre les éléments manquants et les correspondances inconnues. Une exception documentée reste une exception ; elle ne doit pas être présentée comme une conservation exacte de 100 %.
5. Archiver uniquement les discussions ayant satisfait ces contrôles, puis vérifier leur état dans l’interface. Aucun archivage groupé fondé seulement sur le suffixe du titre.

Le service d’historique était indisponible pendant ce contrôle et l’interface ChatGPT consultée n’était pas connectée. Aucun fil complet n’a donc pu être relu. Ce contrôle n’a supprimé aucune discussion ni aucun fichier source ; ce dossier n’annonce aucun archivage, aucune suppression, aucune fusion de PR ni validation artistique.

# Enquête du prototype V9 — transactions de campagne

## Résultat

La passe finale comporte **19 tests réussis, zéro échec et zéro test ignoré**, en 24,30 secondes. Dix-huit tests couvrent les réducteurs et les services de campagne ; le dix-neuvième vérifie uniquement six projections partielles d'activité Réserve. Les résultats ne sont pas additionnés aux passes préparatoires.

Commande exécutée avec un plafond de tas de 640 Mio :

```bash
NODE_OPTIONS=--max-old-space-size=640 node --test --test-concurrency=1 tests/warp-prototype-campaign-v9.test.mjs
```

Le [journal final](prototype-campaign-final.log) contient la sortie brute. Le [reçu et ses empreintes](prototype-campaign-verification.json) conserve les quatorze entrées directes contrôlées avant et après l'exécution ; aucun de ces fichiers n'a changé pendant la passe. Ce relevé n'est pas une empreinte exhaustive de toutes les dépendances transitives.

## Campagne de départ et limites de la recette

La préparation réutilise `playedWarpContractAdmission20261203` : routes d'enfance et de formation existantes, chasse Quatza, commandes du temple Blooded, acquisition de coque V161, extraction vide et rapport du Berceau, coordination M028, retour de la meute, nomination M029 et trajet commun Warp. Cette recette conserve ses admissions déclarées d'honneur de carrière et de prérequis historiques des missions principales ; elle ne prétend pas rejouer toutes les victoires de campagne ou une victoire contre la reine.

Le cas sans Warp reconstruit la frontière antérieure à la quête commune en retirant seulement son registre et sa preuve `warp-module-quest`, puis exige un import valide par le vrai service. La coque et la nomination restent issues des commandes existantes. Aucun simple booléen d'accès ne remplace ces documents. Le contexte est lu avec `mainMenuShipContextV81` et le nouveau helper de campagne.

Seul le stockage navigateur est simulé pour provoquer un refus de quota ou une erreur de relecture. Le réducteur d'enquête, le wrapper Warp, la composition Tantalus, le garde de campagne, `writeSaveWithStatus`, `reconcileSaveWrite`, `loadSaveWithStatus`, l'export et l'import sont les fonctions de production. Les propositions assemblent les mêmes états que le panneau, mais cette recette ne monte pas GameClient et ne prétend pas exécuter ses callbacks React ou un parcours navigateur.

## Comportements vérifiés

| Groupe | Vérification |
| --- | --- |
| Premier accès | Une sauvegarde importable avec coque et nomination ouvre l'enquête sans ancien registre Warp. La normalisation et un ordre différent des clés ne bloquent pas le premier geste. |
| Parcours et reprise | 26 déplacements, trois observations et le rapport donnent la révision 31. Chaque déplacement vers les postes est relu depuis le stockage ; les observations et le rapport survivent à l'export/import. |
| Portée du résultat | Aucun module, voyage, conclusion terminale ou changement de profil n'est attribué par la piste. La récupération d'un module et l'attribution du départ à Spiked Tail restent refusées. |
| Écritures incertaines | Quota et relecture sont provoqués au démarrage puis au rapport. L'état confirmé reste affichable ; une réconciliation exacte détermine s'il faut réessayer. Une seule écriture primaire confirme le geste. |
| Autorité des reçus | Autre propriétaire, autre stockage ou copie inventée du résultat d'écriture ne peuvent réconcilier la tentative. |
| Versions et causalité | Une ancienne révision, un journal supprimé ou un saut de deux commandes sont refusés par l'écriture ordinaire. Les propriétaires/coques étrangers, positions et observations impossibles sont refusés à l'import. Une version future reste protégée. |
| Effets collatéraux | Une commande d'enquête ne peut ajouter honneur, marques, amélioration d'arme ou changement de branche Warp. Réglages et temps de jeu peuvent accompagner la commande. Une écriture ultérieure sans commande conserve le journal. |
| Import explicite | Restaurer volontairement une archive du même propriétaire reste distinct d'une ancienne écriture de gameplay. |
| Tantalus historique | Un registre V164 vide, créé par sa fonction existante, migre avec le démarrage dans une seule proposition. Garder une deuxième copie de l'ancien registre est refusé. Aucun voyage ou choix Echo-8 n'est inventé. |
| Tantalus actif | Un vrai départ, choix Echo-8 et retour sont exécutés avec les réducteurs et écritures natives. Le voyage actif bloque l'enquête ; son retour et sa mémoire restent exacts lorsqu'elle commence ensuite. |
| Amengi | Un départ produit par `beginAmengiMissionV1`, puis validé à l'import, bloque la proposition d'enquête. Une tentative directe avec une forme de journal valide est aussi refusée par le service d'écriture. |

Le parcours Amengi vérifie l'ouverture du départ et sa propriété de campagne ; il ne joue pas la mission Amengi. Le parcours Tantalus vérifie les décisions et écritures existantes de cette branche ; il ne simule pas toute une expédition dans HuntCanvas.

## Régression découverte et corrigée

La relecture indépendante a identifié que le contexte initial ne bloquait pas un `activeRun` Amengi. Le [reproducteur avant correction](prototype-campaign-amengi-before.log) échoue sur l'acceptation de l'enquête pendant ce départ. Après correction du helper de production, la passe finale vérifie le refus de la proposition et celui de l'écriture directe, en conservant exactement le départ Amengi.

La projection Réserve utilise des échantillons partiels expressément signalés dans le test. Une chasse active, y compris revenue mais non archivée, bloque l'enquête ; son archive libère l'accès. Une capture active ou terminale bloque l'accès jusqu'à son règlement `settled`. Ces six échantillons ne sont jamais importés ni écrits comme des campagnes valides. **Le parcours combiné Élite + nomination M029 + lancement Réserve n'est pas qualifié par cette recette.**

## Diagnostics conservés

- La première passe ciblée couvre trois cas et réussit : [journal initial](prototype-campaign-initial.log).
- La première passe étendue obtient 16/17 : [diagnostic](prototype-campaign-expanded-initial.log). Son seul échec vient du test qui utilisait un champ `inventory.medicomps` inexistant, supprimé par la normalisation. Il a été remplacé par une véritable amélioration d'arme 0 → 1, avec un libellé précis pour chaque mutation. Aucun garde de production n'a été affaibli.
- La passe suivante réussit 17/17 avant l'ajout de la régression Amengi et des projections Réserve : [journal](prototype-campaign-17-tests.log).
- Les 19 cas actuels sont tous exécutés dans une seule passe finale, conservée séparément.

La saturation temporaire du disque a interrompu une écriture du fichier de test. Son contenu a été restauré, puis la passe finale a été exécutée dans son chemin normal du dépôt. Les logs bruts sont conservés sans reconstitution de résultats.

Cette qualification est locale. Elle ne remplace pas le TypeScript global, les contrôles GitHub, une fusion, un déploiement, un parcours complet de campagne ou une certification artistique.

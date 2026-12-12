# Biomask V4 — reprise explicite d’une ancienne capture

## Problème résolu

Une ancienne capture de réserve peut annoncer un masque intact alors que le
registre de campagne connaît déjà une intégrité plus faible. V3 bloquait la
scène avant son montage afin de ne pas guérir la pièce. V4 propose une reprise
explicite lorsque les deux relevés concernent la même pièce et que leur état
est entièrement reconnu.

Le joueur voit l’intégrité relevée dans l’archive, celle du registre et la valeur
qui sera conservée. Si l’ancienne archive ne mesurait pas le masque, l’interface
le dit. Le bouton de confirmation conserve la moindre intégrité connue ; le
bouton de retour permet toujours de garder l’archive sans l’adopter.

Cette résolution concerne les anciennes captures de réserve dépourvues du
contrat biomask V3. Elle ne modifie pas automatiquement les autres archives,
ne répare pas l’objet et ne recrée pas une pièce enregistrée comme perdue.

## Contrat de sauvegarde

Le module pur `app/game/systems/biomaskReserveReconciliationV4.ts` prépare le
candidat. Le reducer existant de la capture reste propriétaire de sa révision,
et le writer de campagne reste propriétaire de l’écriture confirmée.

La commande `reconcile-biomask-v4` lie la décision au propriétaire, au départ,
à l’identité de pièce, aux révisions de la capture et du registre, à l’empreinte
du snapshot et à l’intégrité proposée. Une décision périmée ou étrangère est
refusée avant l’écriture.

Le candidat ouvre le véritable contrat de sortie V2 avec l’état de départ
conservateur. Il modifie ensemble le registre de campagne et la capture. Le
snapshot de travail reçoit seulement le biomask réconcilié, son état
électronique, le contrat de sortie et l’empreinte recalculée. Les autres
champs de l’enveloppe restent conservés, y compris les extensions JSON que la
reprise n’interprète pas.

Un reçu `biomaskReconciliationV4` garde l’enveloppe JSON d’origine complète.
Il reste immuable pendant les checkpoints, le retour et le règlement de la
capture. Le validateur de succession rejoue la préparation puis compare le
résultat complet ; les garde-fous généraux de succession V2 ne sont pas
assouplis. La représentation validée par le normaliseur est aussi celle que
le candidat remet au writer.

La révision historique de capture continue de progresser. Le reçu mémorise
la révision d’adoption afin que le nouveau contrat de sortie commence à la
séquence zéro et que le checkpoint suivant devienne la séquence un. Rejouer
la même adoption reconnue ne crée ni nouveau contrat ni nouvelle écriture.

## Présence de l’objet et cas limites

| État de l’ancienne capture | Comportement de la reprise |
| --- | --- |
| Aucun snapshot, registre à 37 % | Départ avec la même pièce à 37 %, après confirmation. |
| Snapshot à 100 %, registre à 37 % | Copie de travail à 37 %, enveloppe d’origine à 100 % conservée dans le reçu. |
| Masque stable au sol | Position exacte conservée ; le joueur doit toujours le récupérer. |
| Masque porté positif, registre à zéro | Appel de la véritable API V1 de panne avec la position et le corps enregistrés ; retrait forcé repris par la simulation. |
| Aucun snapshot, registre à zéro | Coque déjà cassée rangée ; aucune chronologie de retrait n’est inventée. |
| Masque rangé ou au sol, registre à zéro | Même emplacement avec la coque cassée, sans nouveau retrait du visage. |
| Pièce perdue, autre identité, autre propriétaire ou autre sortie active | Proposition refusée, archive conservée. |
| Geste historique déjà en cours, schéma futur ou extension inconnue dans le biomask | Proposition refusée, données conservées sans conversion. |
| Absence de masque explicitement enregistrée | Aucun objet de remplacement n’est créé. |
| Copie complète trop volumineuse | Refus avant écriture et avant rétention d’un candidat impossible ; aucune troncature. |

Le snapshot d’origine et celui de travail restent soumis aux validateurs
existants et à la limite de 512 Kio du snapshot. La sauvegarde complète garde
sa limite de 1 Mio. Le module partagé `campaignSaveLimitsV1.ts` ne change pas
la valeur exportée par `save.ts` ; il évite d’importer le writer dans le
préparateur pur.

## Confirmation et reprise réelle

Le wrapper n’instancie pas `HuntCanvas` tant que l’archive est contradictoire.
Le callback réel de `GameClient` envoie la commande au reducer puis au writer
habituel. La scène n’est remontée qu’après la confirmation durable. Sa clé
contient la révision d’adoption, ce qui évite de remonter Canvas à chaque
checkpoint ultérieur.

Une erreur de quota ou une relecture non confirmée garde le candidat exact
pour la tentative suivante et maintient la scène bloquée. Elle ne présente
pas la reprise comme réussie et ne permet pas de quitter en perdant cette
écriture en attente.

Une restauration de `HuntCanvas` reste en pause, conformément à son contrat
existant. Un retrait forcé créé par la résolution ne progresse pas pendant
cette pause ; la véritable commande de reprise réactive ensuite la simulation.

## Preuves et limites

Les résultats et leurs empreintes sont conservés dans
[`production/biomask-lifecycle-v4/reserve-reconciliation/`](../../production/biomask-lifecycle-v4/reserve-reconciliation/).
Les six suites finales totalisent **69 cas distincts réussis** : 16 nouveaux
cas, 19 cas d’hôtes spécialisés, 15 cas GameClient/capture, 11 cas de reducer
de capture, un cas de codec et sept cas du writer biomask V2.

Le nouveau harness extrait les callbacks et le wrapper réels par l’AST
TypeScript. Les tests emploient les reducers, le writer et la restauration
Canvas de production ; seuls l’environnement React, le stockage et ses
pannes sont contrôlés. Ils couvrent notamment la confirmation avant montage,
le rechargement, la pause réelle, la commande de reprise, le maintien de
l’objet au sol, l’abandon, les reçus immuables et les refus d’import.

Les deux premières exécutions ont échoué et leurs journaux restent séparés.
Ils ont révélé une représentation JSON non canonique dans le candidat, un
seed cassé non normalisé et une fixture qui tentait d’avancer la simulation
pendant la pause normale de restauration. Ces points ont été corrigés sans
affaiblir le writer ni contourner la pause.

Ces tests Node ne constituent pas une recette visuelle de ce panneau dans
un navigateur, un build Next global ou une validation artistique de la
manipulation. Les vérifications TypeScript, lint et navigateur de l’ensemble
V4 sont rapportées séparément avec leur propre périmètre.

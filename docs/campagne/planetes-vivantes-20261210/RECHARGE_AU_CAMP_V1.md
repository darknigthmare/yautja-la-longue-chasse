# Recharge des outils Wolf au camp

Suite du **11 décembre 2026**, après le dépôt régional du source `323774a6`.
Le [suivi d’implémentation](SUIVI_IMPLEMENTATION.md) porte les résultats réellement
exécutés. Cette fiche décrit le comportement et ses limites.

## Utilisation

Le chasseur emporte des doses possédées depuis la mallette du vaisseau, rejoint
l’abri établi et ouvre son dépôt depuis la pause. Pour recharger, il laisse
d’abord une dose dans ce dépôt, puis choisit **Recharger l’outil · 1 dose** sous
l’outil correspondant. Le panneau présente les charges disponibles et leur
maximum, le stock régional et le motif d’une indisponibilité.

Une opération ouvre **une seule dose du dépôt** et ajoute **une seule charge** à
l’outil porté. La seringue de traçage recharge la seringue ; le dissolvant
recharge le dissolvant. L’outil doit être débloqué, équipé dans l’emplacement
enregistré au départ, en dessous de sa capacité et avoir terminé sa récupération.
Une dose restant dans le cargo doit être déposée avant cet usage.

| État constaté | Conséquence |
| --- | --- |
| Outil porté, charge manquante, dose au camp | Recharge proposée |
| Outil plein | Bouton désactivé ; stock conservé |
| Outil absent ou emplacement incohérent | Recharge refusée |
| Dépôt vide | Invitation à déposer une dose scellée |
| Soin, prélèvement, rite ou manipulation d’arme en cours | Fin de la manipulation requise |
| Camp non établi ou chasseur hors de l’abri | Service inaccessible |
| Confirmation de sauvegarde refusée | Même commande retenue ; fermeture et autres opérations bloquées |

L’accès reprend les contrôles du dépôt : camp installé, vérification de l’abri
accomplie, chasseur vivant au sol, même appui, portée de 64 unités et ligne de vue.
Le panneau s’ouvre depuis la pause réelle du moteur après confirmation de cette
position. La pause n’est pas inventée comme un champ de checkpoint inexistant.

## Ressources et sauvegarde

La mallette centrale, le cargo porté, les réserves régionales et les charges de
l’arsenal sont quatre états distincts. La recharge est leur transfert explicite
du **dépôt vers l’outil**. Elle ne modifie ni santé, ni énergie, ni Medicomp, ni
munitions des armes, ni charges de l’autre outil. Les consommables ouverts ne
redeviennent pas des doses scellées au retour.

La commande conserve le run, la révision attendue, l’identité de l’outil, le sens
`reload` et la quantité obligatoire `1`. Elle réutilise le reçu de transfert du
cargo et ses clés existantes. Les anciens départs et transferts restent lisibles ;
aucune migration ne fournit de doses. Un ancien lecteur ne connaissant pas cette
commande doit refuser ce reçu, conformément à sa validation stricte.

Le réducteur produit ensemble le débit du dépôt et le nouveau checkpoint natif.
Le checksum est recalculé par le codec existant ; le journal V3 vérifie ce candidat
sans changer le temps, la position, les objectifs ou l’individu de faune. Le writer
reproduit la commande depuis la sauvegarde précédente et compare les deux états.
Un checkpoint ordinaire peut dépenser une charge Wolf ; il ne peut pas en ajouter
sans le reçu et la dose correspondants.

La vue conserve les derniers compteurs confirmés. Après une panne avant écriture,
le réessai soumet le même candidat. Après une écriture dont la relecture a échoué,
la réconciliation reconnaît les octets déjà enregistrés. La même opération ne
produit alors aucun second débit et aucune seconde charge.

## Raccord à la scène en cours

Le terrain, la géométrie et les conditions du départ restent figés. Une recharge
confirmée fournit un **snapshot de reprise distinct** à HuntCanvas, uniquement
pour la nouvelle révision du reçu de service. Le moteur le restaure en pause,
avec la charge enregistrée. Fermer le panneau revient à la pause ; le joueur
choisit ensuite de reprendre.

Les checkpoints ordinaires, un simple transfert scellé, une mise à jour de la
campagne ou le maintien d’un ancien reçu ne remplacent pas ce snapshot. Cette
distinction évite de reconstruire la scène lors de chaque sauvegarde. La reprise
utilise les règles natives existantes, y compris leurs pilotes visuels réinitialisés ;
elle ne constitue pas une nouvelle animation de manipulation de la dose.

| Contrat | Point d’entrée |
| --- | --- |
| Présence, équipement, capacité et transaction | `app/game/systems/planetaryCampCargoV1.ts` |
| Commande et confirmation de campagne | `transferPlanetaryCampV1` dans `app/game/GameClient.tsx` |
| Présentation, focus, refus et réessai | `app/game/PlanetaryCampCargoPanelV1.tsx` |
| Snapshot reçu après service confirmé | `app/game/PlanetaryExpeditionV1.tsx` |
| Restauration native | `HuntCanvas`, `restoreCheckpoint`, mode `resume` |
| Persistance conjointe | `writeSaveWithStatus`, `keepsPlanetaryCampCargoV1` |

## Culture, art et suite

La logistique du camp et l’équivalence d’une dose pour une charge sont des règles
originales de **La Longue Chasse**. Le service réutilise les identités Wolf déjà
présentes au jeu. Cette halte d’entretien n’établit pas une coutume universelle
yautja, une pénalité d’honneur ou une scène filmique reproduite. Le chapitre
[Corps, soins et compagnons](../culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md)
sépare les gestes attestés des propositions du jeu.

Le lot utilise le panneau, l’abri et les ressources déjà existants. Il n’ajoute
aucun PNG et ne revendique aucune nouvelle animation ni validation artistique 1:1.
La [réserve médicale régionale](RESERVE_MEDICALE_V1.md) prolonge désormais le
dépôt avec des charges Medicomp prises dans l’équipement du chasseur. Elle
partage les six places sans modifier la mallette Wolf ni le soin natif. Les
réparations, un personnel soignant, les objets libres, les trophées et la
récupération du cargo perdu restent des développements distincts.

La diversité de la faune demande également son prochain contrat : l’individu V3,
son espèce, sa blessure et sa mort doivent être conservés. Les huit mondes ayant
des espèces endémiques dans le catalogue V8 appartiennent aux chasses historiques,
pas aux quarante reconnaissances. Leurs animaux ne sont donc pas distribués aux
nouvelles planètes par simple correspondance de biome. Une extension V4 devra
ajouter des contacts identifiés sans remplacer les anciens, et laisser toute
sortie V3 active se clore avec son codec et son terrain de départ.

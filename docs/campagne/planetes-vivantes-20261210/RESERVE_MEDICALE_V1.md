# Réserve régionale de Medicomp

Suite du **11 décembre 2026**, préparée sur la tête documentaire
`52666602d9a6139014d5520b20b65cabb2af5944`. Cette fiche décrit le nouveau
comportement ; le [suivi](SUIVI_IMPLEMENTATION.md) sépare ses preuves de celles
des dépôts Wolf et des rencontres V4 déjà publiées.

## Choix du chasseur

Une charge de Medicomp peut rester dans l’équipement du chasseur ou être laissée
dans un camp régional établi. Déposer la charge réduit immédiatement la réserve
portée, après confirmation de la sauvegarde. La reprendre rend une charge au
Medicomp, dans sa capacité actuelle. Le dépôt ne soigne pas le personnage.

Le choix rend utile un retour au camp : préparer une prochaine visite ou garder
ses soins d’urgence pour le trajet présent. La réserve démarre vide. Le joueur
peut déposer sa dernière charge ; le panneau montre alors explicitement zéro
charge portée. Il n’applique aucune pénalité d’honneur à la préparation ou au soin.

| Manipulation | Medicomp porté | Réserve médicale du camp |
| --- | --- | --- |
| Déposer une charge | −1 | +1 |
| Reprendre une charge | +1, sous le maximum de l’équipement | −1 |
| Employer le Medicomp après avoir fermé le dépôt | Débit par le soin natif | Inchangée |
| Abandonner la sortie | Fin de l’équipement de cette sortie | Conservée dans la région |
| Revenir par l’autre voie | Dotation du nouveau départ | Même réserve régionale |

Le dépôt possède toujours **six places au total** : doses de traçage Wolf, doses
de dissolvant Wolf et charges médicales occupent les mêmes emplacements. Il ne
contient pas une seconde réserve médicale de six places. Les autres régions et
les autres campagnes conservent leurs propres dépôts.

## Accès et usage

Le chasseur rejoint le camp, accomplit sa vérification, puis ouvre son dépôt
depuis la pause. L’accès exige un camp établi, un personnage vivant et au sol,
le même appui que l’abri, une distance maximale de 64 unités et une ligne de vue
dégagée. Un simple passage à proximité ne valide pas la halte.

Le panneau distingue **Medicomp porté**, sa capacité et **Dans ce camp**. Les
boutons proposent un seul transfert à la fois et affichent le motif d’un refus.
Le dossier de destination présente aussi le nombre de charges conservées avant
le choix de la voie. Aucun outil Wolf, déblocage Wolf ou stock central Wolf n’est
nécessaire pour gérer uniquement des charges médicales.

Une préparation ou application de soin, même interrompue, bloque les transferts.
Le chasseur doit terminer ou résoudre son action native avant de manipuler la
réserve. Les exclusions existantes de prélèvement, rite, portage de dépouille,
arme en récupération, visée et embarquement restent appliquées. La récupération
du Medicomp doit être terminée.

Pour se soigner, le joueur ferme le dépôt, reprend la chasse et utilise la
commande Medicomp. Le moteur conserve sa préparation, son application, ses
gestes, ses sons, sa douleur et ses interruptions. La charge est consommée par
ce moteur au passage à l’application ; la santé n’augmente qu’à la fin du soin.
Le camp n’ajoute ni protection contre les attaques, ni guérison instantanée,
ni suppression d’une blessure persistante.

## Limite économique actuelle

**Chaque nouvelle sortie attribue déjà ses charges initiales selon l’armure,
son amélioration et la difficulté. Cette règle est conservée.** Le maximum de la
réserve portée utilise exactement cette même définition native.

Il est donc possible d’alimenter progressivement un camp au cours de plusieurs
départs. Cette tranche propose une réserve régionale bornée, pas une économie
médicale finie de campagne. Elle ne crée aucun achat, stock médical au vaisseau,
fabrication, crédit au retour ou transfert de charges médicales vers la mallette
Wolf. Un éventuel ravitaillement médical fini demanderait son propre contrat
de départ, de retour et de compatibilité.

## Sauvegarde et compatibilité

Le champ de campagne existant `planetaryCampCargoV1` conserve les dépôts. Son
registre passe explicitement à la **version 2 lors du premier transfert médical**.
Chaque dépôt reçoit alors un champ `medicomps`, initialisé à zéro, sauf la charge
effectivement retirée au personnage par cette opération. La version 1 conserve
ses clés strictes ; un champ médical ajouté à une ancienne version est refusé.
Les transferts Wolf historiques restent utilisables avant et après cette migration.

Les commandes gardent les cinq propriétés communes : sortie, révision attendue,
sens, identité du consommable et quantité. Une commande médicale accepte
`gearId: 'medicomp'`, `deposit` ou `reload`, et exactement une charge. Il n’existe
pas de retrait médical vers le cargo scellé.

Le réducteur prépare ensemble le stock régional et le checkpoint natif. Le
writer rejoue cette commande depuis la dernière sauvegarde confirmée et compare
les deux résultats. Une sauvegarde de progression ordinaire peut consommer des
charges médicales ; elle ne peut pas en ajouter sans le retrait correspondant.
Le premier checkpoint d’une sortie avec manifeste doit aussi rester dans la
dotation calculée depuis l’équipement et la difficulté de la sauvegarde
précédente. Des charges déjà consommées ou un soin engagé restent recevables.
La santé, les autres consommables, les munitions, la faune, les objectifs, la
position et le temps ne sont pas modifiés par le transfert.

Les deux sens du transfert médical changent le nombre natif de charges. Ils
fournissent donc tous les deux un snapshot confirmé au même pont de reprise que
la recharge Wolf. Le moteur reçoit ce snapshot une seule fois par révision,
en pause. Une sauvegarde ordinaire ne reconstruit pas la scène.

Après un refus avant écriture, le panneau conserve la commande et les derniers
compteurs confirmés. Après une écriture dont la relecture échoue, la
réconciliation reconnaît le candidat déjà enregistré. Le réessai ne retire ni
n’ajoute une seconde charge. Tant que la confirmation manque, les autres
transferts et la fermeture restent bloqués.

Les scènes V3 et V4 utilisent leur constructeur et leur codec existants. La
migration du dépôt ne change pas la géométrie, le roster ou la version d’une
sortie engagée. Les sorties antérieures sans manifeste régional conservent
leur contrat jusqu’au retour.

## Raccords

| Responsabilité | Source |
| --- | --- |
| Lecture V1/V2, capacité, accès, transferts et replay | `app/game/systems/planetaryCampCargoV1.ts` |
| Panneau, focus, commande conservée et réessai | `app/game/PlanetaryCampCargoPanelV1.tsx` |
| Dossier de destination et reprise après les deux transferts | `app/game/PlanetaryExpeditionV1.tsx` |
| Confirmation de campagne | `transferPlanetaryCampV1` dans `app/game/GameClient.tsx` |
| Soin et consommation effective | `playerHeal` et `stepPlayerMedicomp` dans `app/game/HuntCanvas.tsx` |
| Recette de domaine avec moteur et writer réels | `tests/planetary-camp-medical-v1.test.mjs` |
| Recette navigateur | `scripts/qa-planetary-camp-medical-browser-v1.mjs` |

## Culture et art

La réserve de six places et ses règles de transfert sont des choix originaux de
**La Longue Chasse**. Le [chapitre Corps, soins et compagnons](../culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md)
situe les soins du Jungle Hunter et du City Hunter et distingue ces scènes des
propositions de campagne. Ce lot n’invente ni honte universelle du soin,
ni présence d’un soigneur, ni rituel médical dans tous les clans.

Le soin utilise les ressources déjà raccordées au Medicomp. Le dépôt reste une
interaction de panneau : aucune nouvelle animation de remise de charge ni
nouvelle planche de sprites n’est produite. La validation fonctionnelle ne vaut
pas approbation artistique humaine ou certification de fidélité 1:1.

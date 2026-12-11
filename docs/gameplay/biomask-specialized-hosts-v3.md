# Biomask V3 — capture de Réserve et abordage de route

## Portée

Cette tranche raccorde le registre campagne `biomaskCampaignV2` à deux hôtes de
`HuntCanvas` qui disposent déjà d’un propriétaire et d’une sauvegarde durables :

| Hôte | Archive physique | Transaction propriétaire |
| --- | --- | --- |
| Expédition de capture de Réserve | `reserveCaptureExpeditionV2` | Commande de capture, snapshot et registre biomask dans la même écriture campagne. |
| Abordage d’attaque d’un contact de route | `spaceBoardingResumeV4`, version native 3 | Départ/checkpoint avec les réserves existantes ; retour avec route, journal, passagers et registre biomask. |

Les champs ajoutés sont optionnels et versionnés. Leur absence représente une
ancienne partie ; un champ présent mais illisible, étranger ou d’une version
future est refusé avant normalisation. Il n’est pas effacé pour permettre un
chargement apparemment valide.

Les autres hôtes `HuntCanvas`, les abordages indépendants et les défenses de
vaisseau ne reçoivent pas de contrat campagne fictif. `ReserveHuntFieldV1/V2`
utilisent un autre moteur et restent hors de ce raccord. Le profil indépendant
des Isles garde son propre registre ; il ne débite pas le registre campagne.

## Comportement commun

Le départ résout l’identité de la pièce équipée, y compris les masques de
variantes modulaires. Il reprend l’intégrité déjà connue dans la campagne.
Une coque à zéro part rangée et hors service ; une pièce perdue ne réapparaît
pas au visage. Aucun départ ni rechargement ne constitue une réparation.

Le checkpoint conserve l’objet complet : identité, intégrité, position au sol,
état porté/rangé, opération en cours et phase de déconnexion ou de remontage.
L’état du registre doit correspondre au snapshot de l’hôte. Un retour ne peut
ni augmenter l’intégrité ni substituer une autre pièce.

Au retour, une pièce encore au sol devient perdue. Une pièce portée ou rangée
reste disponible avec ses dégâts. L’échec ou l’abandon ne produit pas une
destruction supplémentaire inventée. Les réparations et la remise à
disposition passent toujours par l’atelier V2 et son coût confirmé.

Le propriétaire n’acquitte une sauvegarde qu’après confirmation de l’écriture
de la campagne. Une erreur de quota conserve le candidat à réessayer ; une
écriture réellement effectuée mais dont la relecture a échoué est réconciliée
avant reprise. Le masque et l’archive de la scène ne sont jamais confirmés par
deux écritures indépendantes.

## Capture de Réserve

`ReserveCaptureExpeditionSessionV2.biomaskV3` contient :

```ts
{
  version: 3;
  appearance: HunterAppearance;
  flight: BiomaskFlightV2 | null;
  terminal: BiomaskSortieReportV2 | null;
}
```

La tenue de campagne déjà normalisée est figée au départ. Le wrapper monte
`HuntCanvas` avec cette tenue et le contrat enregistré, et conserve ses entrées
initiales lors des écritures de checkpoint. Une vraie fermeture puis reprise
utilise le dernier snapshot confirmé.

La commande `start` prépare le biomask et l’expédition en une transition.
`checkpoint` conserve les deux états. `finish` ferme le contrat biomask avec
le relevé terminal réel ; `settle` traite ensuite l’admission de la prise sans
réappliquer l’usure ni créer une seconde pièce. Le successeur de capture
rejoue la commande exacte et vérifie aussi la projection du registre biomask.

Une expédition ancienne sans contrat reste ancienne pendant son exécution.
Son retour importe le relevé réellement fourni par Canvas, ou son dernier
relevé physique enregistré si le producteur historique n’en fournit pas.
`flight: null` identifie uniquement cette importation terminale ; ce champ
n’est jamais utilisé comme nouveau départ jouable. La migration refuse une
réparation, une substitution ou la résurrection d’un objet explicitement absent.

Une ancienne archive peut déjà contredire le registre campagne : par exemple
un départ V1 sans snapshot, ou un snapshot indiquant 100, face à une pièce
enregistrée à 37. Le wrapper refuse alors le montage de Canvas et explique le
conflit. Son bouton revient au menu sans écrire ni supprimer l’archive. Il
reste possible de la conserver/exporter et de choisir une sauvegarde cohérente.
Cette livraison ne réconcilie pas automatiquement ces archives contradictoires
et ne transforme pas leur masque en pièce intacte. Le garde est propre à
l’entrée de cette ancienne scène ; les nouveaux départs V3 continuent normalement.

## Abordage de route

`BoardingNativeConfigurationV14.biomaskFlightV2` fige le départ auprès du même
contact et du même propriétaire que l’archive native. La configuration du
briefing est un brouillon pur : ouvrir ou fermer le briefing ne réserve rien.
Le premier checkpoint à temps zéro doit contenir exactement le masque de
départ. C’est cette écriture qui engage sa pièce avec le reste du paquetage.

Les checkpoints suivants attestent le même contrat et enregistrent l’état
physique observé avec une séquence monotone. Le masque est ajouté à la clé
d’autosauvegarde native par étapes discrètes : début du geste, changement de
repère, déconnexion, sol et récupération. Le temps écoulé à l’intérieur d’un
même segment ne provoque pas une écriture à chaque image.

`ShipBoardingV1` conserve les rapports biomask du vrai `MissionResult` avec
ses rapports de soutien et de consommables. Le retour physique au sas ferme
le contrat dans la transaction du résultat spatial. Un retrait garde le
résultat `abandoned` de son rapport natif ; une incapacité garde `failed`.
Le raccord n’invente pas une extraction à partir d’un simple résultat de menu.

Le writer exige que la fermeture du contrat accompagne la clôture du contact,
son entrée de journal et le retrait de l’archive. Il refuse un effacement seul
ou un registre divergent. La validation détaillée du résultat spatial reste
celle du préparateur V15 déjà utilisé par le propriétaire.

Les anciennes reprises natives sans contrat sont restaurées sans migration
en vol. Leur usure est importée au retour. Pour les anciennes archives V13
qui possédaient déjà une action explicite d’abandon, cette même action conserve
d’abord le relevé du masque dans l’écriture qui supprime l’archive. Le reçu
de migration a une identité de retrait distincte, afin que le contact encore
en attente puisse ensuite ouvrir un véritable nouveau départ V14. Le nouveau
départ respecte la perte et l’intégrité enregistrées.

## Vérification

Le fichier `tests/biomask-specialized-hosts-v3.test.mjs` exécute les fonctions
réelles de Canvas, les closures extraites de `GameClient` et de
`ShipBoardingV1`, les codecs, les réducteurs et le writer campagne. Les slots
React et les pannes de stockage constituent les frontières contrôlées de la
fixture. Aucune seconde machine de persistance n’y reproduit le code testé.

Les **19 cas passent**. Le résultat du fichier est consigné dans le rapport de
vérification de la tranche V3. La commande reproductible, bornée en mémoire, est :

```sh
NODE_DISABLE_COMPILE_CACHE=1 GOMAXPROCS=1 GOMEMLIMIT=128MiB node --max-old-space-size=512 --experimental-strip-types --test --test-isolation=none --test-concurrency=1 tests/biomask-specialized-hosts-v3.test.mjs
```

Les cas couvrent le départ avec une pièce usée ou déjà cassée, le masque au
sol après rechargement, les refus de quota et de confirmation, la perte et le
départ suivant, la conservation de la tenue, les schémas étrangers/futurs,
la clé d’autosauvegarde discrète, le retour au sas, l’incapacité et les trois
frontières de migration historique, ainsi que le refus avant montage des deux
archives contradictoires et leur retour au menu sans écriture. La simulation du
retour teste les vraies commandes et durées du sas depuis une pose initiale à l’insertion ; elle ne
prétend pas parcourir tout le combat ni effectuer une revue visuelle des ponts.

Les cinq suites de compatibilité — propriétaire de capture, reprise et supports
natifs d’abordage, propriétaire et règlement campagne V15 — passent également :
**70/70**, soit **89/89 contrôles distincts** avec les 19 cas spécialisés. Le
test historique de mort native confirme désormais le refus d’effacer seul son
objet, puis le règlement biomask réel dans l’écriture qui clôt le contact.

La suite existante de capture et son codec biomask avaient également donné
**12/12**, avec les **528 profils ouverts** montés et repris par le vrai moteur.
Cette preuve antérieure est conservée séparément ; elle n’est pas ajoutée au
total final de 89. Le lint standard couvre 18 fichiers ; le contrôle des hooks
de `GameClient` est séparé et ne prétend pas effectuer tout son lint Next.
Ces contrôles sont comportementaux et de persistance. Ils ne constituent pas
une preuve de build global, de performance graphique ou de fidélité artistique.
Les durées et coûts du système restent des choix de gameplay documentés en V1/V2.

## Fichiers principaux

- `app/game/systems/biomaskReserveCaptureV3.ts` et `reserveCaptureExpeditionV2.ts` : contrat de capture, migration et validation.
- `app/game/systems/biomaskReserveEntryV3.ts` : admission en lecture seule des anciennes reprises avant montage du moteur.
- `app/game/systems/biomaskBoardingV3.ts` : départ, relevé, règlement, ancien abandon et guards croisés d’abordage.
- `app/game/systems/shipBoardingNativeResumeV14.ts` : validation du contrat dans le snapshot et progression sans réparation.
- `app/game/ReserveCaptureExpeditionRunV2.tsx`, `ShipBoardingV1.tsx` et `SpaceTravelBoardingHandoffV1.tsx` : transport des entrées figées et des rapports.
- `app/game/GameClient.tsx` et `save.ts` : propriétaire, confirmation durable et frontières d’import/écriture.

Références : [cycle de vie V1](biomask-lifecycle-v1.md),
[campagne et atelier V2](biomask-campaign-workshop-v2.md),
[cycle des Isles](isles-biomask-lifecycle-v1.md).

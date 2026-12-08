# Mallette de Wolf V3 — consommables persistants

## Contrat et références

La mallette sert à préparer les deux gadgets déjà jouables : seringue de traçage
`wolf-trace-syringe` et dissolvant `wolf-cleaner`. La fiche licenciée
[Hot Toys / Sideshow MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/)
décrit une mallette ouvrable et une seringue détachable qui peut y être rangée.
Le flacon de dissolvant figure aussi parmi les accessoires. La page a été
consultée le 8 décembre 2026. Elle ne documente pas une fabrique de doses, un prix
ou une capacité canonique : les règles ci-dessous sont celles de **La Longue
Chasse**. Le modèle artistique et sa revue sont suivis séparément.

La mine laser Wolf conserve son verrou de production ; cette mallette ne
débloque pas la famille `laser-mine`.

## Raccord dans le poste et dans la chasse

Le raccord est présent dans `GameClient`, `HuntCanvas`, `ClanShipInterior`,
`HuntSupportFacilitySceneV2` et les composants `FieldSupplyCaseV3` /
`FieldSupplyPanelV3`. Le poste de reconnaissance affiche la mallette fermée
au repos et ouverte pendant son usage actif. Les deux outils sont des couches
séparées dont la présence et les compteurs suivent les doses au dépôt ; ils ne
sont pas peints dans une mallette toujours pleine.

Le panneau propose **Ajouter une dose** et **Compléter la réserve**. La commande
relit l’observation spatiale à l’activation ; `GameClient` recontrôle la campagne,
le focus, la pause, la chasse suspendue, les déblocages, la capacité et le solde.
Le parent enregistre le stock et la dépense ensemble et bloque les nouvelles
opérations tant qu’une écriture précédente reste incertaine.

La configuration de départ contient `fieldSupplyFlightV3`. Elle rejoint le
runtime par la prop homonyme de `HuntCanvas`, puis le résultat porte
`MissionResult.fieldSupplyV3`. Départ et retour sont enregistrés avec les
réserves des éclaireurs V2 et le dossier d’arrivée, dans une seule écriture de
campagne. Une ancienne chasse sans flight V3 conserve son comportement V1.

La [note de reprise](hunt-support-continuation-v3.md) distingue les six images
V2 récupérées des **deux nouveaux PNG** de mallette. Le
[journal de provenance V3](field-supply-art-provenance-v3.json) et le manifeste
`app/game/data/fieldSupplyArtV3.json` suivent les fichiers ouverts/fermés. Leur
statut reste `generated-unvalidated` ; une fidélité canonique 1:1 n’est pas
certifiée par les contrôles techniques.

## Un propriétaire des doses à chaque étape

`SaveGame.fieldSupplyV3` conserve uniquement le stock disponible au dépôt. Au
départ, les doses emportées sont retirées de ce stock et copiées dans les vrais
`arsenal.slots` de la chasse. Le contrat de départ garde une copie immuable de la
dotation pour vérifier le retour ; ce n'est pas une seconde réserve disponible.

| Étape | Source de vérité et règle |
| --- | --- |
| Au dépôt | `fieldSupplyV3.supplies`, un entier par gadget. |
| Départ | Transfert du minimum entre stock et capacité du slot réellement résolu par `createArsenalRuntimeFromSave`. Un gadget non équipé reste au dépôt. |
| Chasse | Les actions de terrain V1 débitent les charges natives d'arsenal ; aucun compteur de mission parallèle. |
| Checkpoint | Copie de l'arsenal natif et du contrat `fieldSupplyFlightV3`. Le contrat ne réinitialise pas les charges lors d'une reprise. |
| Retour | Seules les doses restantes vérifiées sont replacées au dépôt, une seule fois. Succès, échec et abandon ont chacun leur rapport explicite. |
| Abandon sans checkpoint | Aucune preuve de doses restantes : aucune dose emportée n'est restituée. Le stock non équipé reste au dépôt. |
| Relevé corrompu | Refus sans mutation ; une action explicite peut renoncer au bail courant sans crédit, puis libérer une nouvelle sortie. |

La capacité vient de `effectiveGearStats` : seringue **3/4/5 doses** et
dissolvant **2/3/4 doses** aux niveaux d'amélioration 0/1/2. Un changement de
visuel, de slot ou de niveau ne remplit rien. Si une capacité est réduite, seul
le nombre transportable quitte le dépôt ; le reliquat y demeure.

## Service dans la baie de reconnaissance

Le ravitaillement est immédiat et exige une observation fraîche du bon
propriétaire, de la salle `reconnaissance` et du lieu
`clan-ship:reconnaissance`, à **64 unités ou moins**. La scène doit être active,
accessible et sans pause. Aucune chasse, même une ancienne chasse V1 suspendue,
ne peut être active. Les doses ne se téléportent pas vers un arsenal de terrain.

| Gadget | Coût par dose | Plafond du service |
| --- | ---: | --- |
| Seringue | 2 marques de clan | Capacité effective de son niveau. |
| Dissolvant | 3 marques de clan | Capacité effective de son niveau. |

La commande utilise une quantité entière positive et `expectedRevision`.
Une révision ancienne, un gadget verrouillé, un stock plein, un solde invalide
ou insuffisant, une mauvaise salle et une distance excessive sont refusés sans
mutation. Le propriétaire de campagne enregistre **stock et solde ensemble** ;
une écriture refusée ne doit modifier ni l'interface confirmée ni les réserves.

## API d'intégration

### Module pur `app/game/systems/fieldSupplyV3.ts`

```ts
initializeFieldSupplyV3(raw, access)
quoteFieldSupplyRestockV3(state, command, context, clanMarks)
applyFieldSupplyRestockV3(state, command, context, clanMarks)
startFieldSupplySortieV3(state, request)
seedFieldSupplyArsenalV3(freshArsenal, flight)
fieldSupplyReportFromArsenalV3(flight, nativeArsenal, outcome)
settleFieldSupplySortieV3(state, report)
forfeitFieldSupplySortieV3(state, { lease, expectedRevision })
```

`FieldSupplyRestockCommandV3` contient `gearId`, `quantity` et
`expectedRevision`. `FieldSupplyFacilityContextV3` contient `ownerCreatedAt`,
`unlockedGearIds`, `capacities`, `roomId`, `locationId`, `ownerDistancePx`,
`active`, `accessible`, `paused` et `huntActive`. L'observation spatiale réelle
appartient à la scène, pas au panneau.

`FieldSupplyFlightV3` contient `version: 3`, un bail
`{ownerCreatedAt, serial, runId, missionId}` et les seuls slots concernés :
`{slotIndex, gearId, maxCharges, charges}`. Le `runId` est celui du départ figé ;
un renouvellement de session navigateur ne le remplace pas.

`seedFieldSupplyArsenalV3` est réservé à un arsenal neuf : horloge et séquence à
zéro, aucun effet actif, slots compatibles et charges initiales non consommées.
Le constructeur natif applique ce seed avant la première simulation. La reprise
restaure ensuite le checkpoint avec ses charges réelles. Un arsenal déjà utilisé
est refusé par le seed.

`fieldSupplyReportFromArsenalV3` vérifie les identités, positions des slots,
capacités et charges restantes. Il refuse une charge supérieure à la dotation
emportée. Le résultat est le rapport `MissionResult.fieldSupplyV3` ; le bilan de
mission ne doit pas créditer de doses si ce rapport est absent ou invalide.

### Frontière campagne `app/game/fieldSupplyCampaignV3.ts`

```ts
campaignFieldSupplyAccessV3(save)
campaignFieldSupplyStateV3(save)
prepareCampaignFieldSupplyV3(save, runId, missionId)
readCampaignFieldSupplyFlightV3(save, configuration)
settleCampaignFieldSupplyV3(save, configuration, result)
abandonCampaignFieldSupplyV3(save, configuration, snapshot, terminalReport?)
forfeitCampaignFieldSupplyV3(save, { runId, missionId, expectedRevision })
```

Le départ renvoie `{state, flight}` à enregistrer ensemble, dans
`SaveGame.fieldSupplyV3` et `configuration.fieldSupplyFlightV3`. La préparation
résout les slots depuis le vrai arsenal pour conserver ses règles d'équipement.
Le retour renvoie un nouveau registre à enregistrer dans la même transaction que
la clôture de la chasse. Un callback répété ne restitue pas une seconde fois les
charges. Une autre mission ou un autre bail ne peut pas clore la sortie.

Pour un abandon après fermeture, le snapshot existant est vérifié : enveloppe V1,
index borné, checksum, `checkpoint.bossMechanics.missionId`, contrat complet
`checkpoint.fieldSupplyFlightV3` identique au départ, puis
`checkpoint.arsenal`. Les contrats ou stocks malformés sont refusés avant toute
normalisation susceptible de recréer des charges par défaut.

Le paramètre `terminalReport` est réservé au résultat vivant de l'échec définitif
de la chasse ; il peut être plus récent que le dernier checkpoint durable. Il
doit porter l'issue `failed`.

Le renoncement à une reprise illisible est un choix explicite dans `GameClient`.
Le parent garde la révision et le bail de sortie présentés, les vérifie à nouveau,
et ferme le registre de doses avec celui des éclaireurs. Le checkpoint n’est
retiré qu’après la confirmation du résultat ; une campagne différente ou une
nouvelle session de chasse ne peut pas être écrasée par une ancienne demande.

Une panne de lecture après un `setItem` terminal réussi conserve son reçu
`SaveWriteResult`. Le retry utilise `reconcileSaveWrite` pour reconnaître les
octets exacts et éviter de réécrire ou recréditer le résultat déjà enregistré.
Cette voie garde le même contrôle du propriétaire et du sidecar de chasse.

### Identité stable des gestes de terrain

Le bridge V1 utilise en priorité `insertion.runId`, l’identité locale stable
de la rencontre partagée avec `huntRites.runId`. `insertionRunId`, identifiant
de la session navigateur renouvelable à la reprise, reste un repli pour les
anciens états. La mission et les rites doivent toujours correspondre. Cette
distinction maintient les gestes Wolf après une reprise sans autoriser les
traces d’une autre chasse.

## Migration et protection de sauvegarde

Seule l'absence du champ permet une dotation historique unique aux gadgets déjà
débloqués. Cette migration est un brouillon jusqu'à son enregistrement avec le
service ou le nouveau départ. Un gadget débloqué plus tard obtient l'accès au
ravitaillement, sans dotation ajoutée à chaque lecture.

Une chasse V1 déjà active sans contrat V3 reste V1 jusqu'à sa clôture. Lire ou
normaliser une sauvegarde ne crée jamais de registre. Un champ présent mais nul,
invalide, futur ou d'un autre propriétaire est refusé. Une sauvegarde de secours
ancienne ne doit pas remplacer automatiquement ce registre et recréer une
dotation. Les écritures ordinaires refusent la suppression d'un registre déjà
persisté, le recul de révision et les mutations à révision identique. Un import
d'archive explicitement demandé conserve son contrat de remplacement existant.

Les validateurs ne sont pas une signature cryptographique : ils préservent les
contrats du jeu et détectent les incohérences, pas une modification manuelle
cohérente de toutes les données d'une sauvegarde.

## Vérification ciblée de ce module

```sh
node --experimental-strip-types --test --test-reporter=spec tests/field-supply-v3.test.mjs tests/field-supply-save-v3.test.mjs
```

**20 tests** vérifient les modules réels : dépenses atomiques, lieu/proximité,
capacités, migration unique, déplacement du stock, consommation via
`stepArsenalFieldGadgetsV1`, absence de recharge par changement de slot/visuel,
reprise, trois issues, répétition du retour, données falsifiées, renonciation,
ancienne chasse V1, sérialisation, protection des backups et panne de stockage.
Ils ne certifient pas à eux seuls les interactions du panneau, le parcours en
scène ni la fidélité artistique de la mallette.

Les régressions du panneau résident dans `field-supply-ui-v3.test.mjs`, celles
du runtime natif dans `field-supply-native-v3.test.mjs` et les départs/retours
réels dans `game-client-ship-flow.test.mjs`. La passe ciblée du dernier correctif
de reçu terminal a réussi **5/5 cas**, avec le filtre
`--test-name-pattern='Wolf|terminal reward storage'` ; elle couvre notamment
l’écriture terminale réussie suivie d’une lecture interrompue. Le
[rapport navigateur V3](hunt-support-facilities-v3-browser-qa.json) consigne
**12/12 contrôles**, dont stock réel, achat unique, capacité, couches de contenu,
changement de salle et pause/reprise de la mallette. Il utilise les vrais
composants avec un adaptateur `localStorage` isolé et ne valide pas toute la
campagne de production. Les [captures du poste](field-supply-v3-case-open.png)
et du [panneau](field-supply-v3-panel.png) sont conservées.
Le total final du lot, TypeScript/ESLint et leurs limites sont consignés dans la
[recette finale de reprise](hunt-support-continuation-v3.md).

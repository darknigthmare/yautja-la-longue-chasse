# V23 — Rapatriement d'une carcasse entière, droits du clan et remise en état

**Yautja — La Longue Chasse** · 8 décembre 2026 · PR #269 · chantier de gameplay fan-game original, non fusionné.

## Respect des Yautja : source, coutume et interdits

**Sources de référence :**
- [Predator: Hunting Grounds — présentation officielle](https://predator.illfonic.com/about/) : chasse de proies jugées dignes et trophées comme preuves du chasseur.
- [20th Century Studios / D23 — présentation de Predator: Badlands](https://d23.com/how-predator-badlands-expands-the-franchise-in-original-and-surprising-ways/) : importance de la chasse, de la reconnaissance du clan et du parcours de Dek. L'histoire illustre aussi que les personnes et les alliances ne se réduisent pas à une seule conduite sociale.
- [Étude des deux citations connues du Codex à l'écran](https://www.avpcentral.com/yautja-codex) : **aucun article connu du Codex n'énonce une procédure universelle de récupération et réimmatriculation d'épaves**.

**Distinction importante :** tout le rituel de vérification des épaves de V23 est une **coutume ORIGINALE du clan des Forges de ce jeu**, pas une citation officielle. Les règles ne deviennent jamais une fausse loi applicable à tous les clans, toutes les époques ou à Dek, Scar, Wolf, Jungle Hunter, City Hunter et leurs héritiers.

**Cas où le jeu ne donne jamais l'autorisation :** propriété d'un Yautja vivant, coffre/armes d'un clan allié, véhicule d'un héros connu, objet de film tombé au sol, pièce héritée par un successeur sans consentement, châssis marqué comme preuve d'un crime, matériel de Bad Blood dont l'affaire n'est pas tranchée. Un personnage simplement *accusé* ne devient pas automatiquement Bad Blood ; la perte d'accès relève du statut légal effectivement appliqué.

Le site de V23 présente une seule épave **fictive et banale** du monde natal : une moto antigrav de clan sans ayant droit retrouvé, dont le registre a été consulté par un **maître des Forges original**. Le joueur ne peut ni sélectionner une autre identité source ni obtenir un engin issu du catalogue par une simple visite de menu.

## Les cinq temps de la quête

### 1. Mérite et présentation au maître des Forges

Le joueur doit déjà avoir :
- son rite et le rang **Blooded** réellement reconnus, un permis de circulation, **100 points d'honneur** (seuil d'équilibrage original) ;
- une **moto de clan possédée**, et un **Trophy Carrier personnel** acquis par la remise réelle après extension de sa Salle des trophées ;
- un reçu historique `trophyHallRefit.trophyId` d'une prise dûment exposée, et un atelier de Forges physiquement accessible ;
- aucune dette de remorquage, mission de conduite ou session de monture active ;
- aucun statut *exilé* ou *Bad Blood* et pas de sanction d'exil effective au tribunal.

La commande `authorize-derelict-v23` **ne donne aucun bien**. Elle écrit un droit original `derelictV23` avec la source protégée, le maître des Forges, le trophée témoin, l'honneur à l'accord et la révision du registre. Le rite ne modifie ni les Marques, ni le rang, ni les trophées, ni la réputation.

### 2. Déploiement d'une vraie équipe de récupération

La vieille moto **ne transporte pas une carcasse complète**. Seul le `trophy_carrier` personnel passe sur la route **`derelict-haul`** (150 kg). Son catalogue donne 9 unités de cargo, soit **225 kg** de capacité dans la formule native ; la moto de clan ordinaire n'a que 50 kg.

Le porteur doit partir avec au moins **70 % de coque et 80 % d'énergie**. Une machine de clan en prêt, un cargo décoratif ou un véhicule qui ne vous appartient pas ne convient pas. Le départ conserve son véritable `MobilityRun` dans le même `mobilityV1`.

**Cohérence d'échelle** : dans le catalogue original du fan-game, le porteur fait **3,4 m de long** et la moto récupérée **4,2 m**. La carcasse ne peut donc pas simplement être posée sur le petit plateau. V23 l'a initialement représentée **sur un berceau de remorquage externe derrière le porteur**. La suite [V24](remorquage-articule-v24.md) calcule désormais un **angle de remorque indépendant, son emprise orientée 2D, les contacts rochers/convois et l'intégrité de l'attelage**, qui doivent rester cohérents pendant la conduite. Vitesse, accélération, braquage et freinage sont ralentis par la masse. **Ce n'est pas encore une remorque physique 3D ou un rig de sprites 1:1** : suspensions, roues, chaînes, collisions détaillées de terrain multi-niveaux et animations HD restent à produire.

### 3. Transport complet sous risques

La piste **Ravin des Anciens** est une zone originale du jeu : trois balises, obstacles, sol meuble, ancienne voie et carcasse de transport dessinée en SVG schématique. Le joueur immobilise le porteur à la deuxième balise, attache **150 kg**, rejoint la troisième, revient au sas et décharge à l'arrêt. Vitesse, maniabilité, collisions, énergie et chaleur utilisent le moteur de conduite déjà existant.

Une sortie validée exige toutes les conditions natives `mobilityCoursePassed` : trois balises, cargaison rendue, **600 ticks minimum**, coque ≥50 % et stationnement au dépôt. L'échec, la récupération d'urgence ou le remorquage ne créent pas un véhicule ; la dette et l'usure suivent le registre.

### 4. Expertise, puis deux choix incompatibles

**Option A — Réimmatriculer à titre personnel** : le joueur paie **210 Marques** et confirme `commission-derelict-v23`. La transaction inscrit un seul `chassis-v23-derelict-0001` avec **20 % de condition**, **5 % d'énergie**, zéro module et zéro kilomètre, et lie le reçu aux vraies révisions. Le châssis est inutilisable sans réparations et recharge **payées séparément**. Toutes les améliorations futures, livrées V20, kilomètres et dommages lui appartiennent ; les autres motos demeurent intactes.

**Option B — Restituer au clan** : `return-derelict-to-clan-v23` transmet la carcasse collective aux Forges, sans créditer automatiquement des Marques, de l'honneur, de l'XP ni une nouvelle propriété privée. Une archive de restitution remplace définitivement toute possibilité de restauration personnelle. Aucun abus de « don puis réimmatriculation » ou deuxième récupération n'est permis.

Ces deux issues rendent la relation avec le clan significative sans prétendre que **tous** les clans Yautja imposeraient un même rite.

### 5. Après la mission

- La liste du garage V21 affiche l'immatriculation originale de récupération, distincte des exemplaires achetés `chassis-v21-XXXX`.
- Les devis de réparations, énergie, armure, charge et propulsion appliquent leurs formules au **véritable châssis sélectionné**.
- Le `MobilityDriveController` confirme l'identité de la machine sortie. La peinture de V20 reste propre à cet exemplaire.
- Le **registre de propriété** indique son origine de récupération et le coût ; une fiche individuelle de progression précise ses statistiques réelles et le palier d'atelier (pas un XP fictif).
- Les plafonds de **3 exemplaires par modèle et 50 au garage** restent communs aux achats V21 et à cette récupération V23.

## Données de sauvegarde (optionnelles, dans le registre existant)

```ts
interface DerelictRecoveryV23 {
  version: 1;
  siteId: "ravin-des-anciens-v23";
  ownerFinding: "clan-record-unclaimed-ordinary-transport";
  quartermaster: "forge-quartermaster-v23";
  proofTrophyId: string;
  honorAtClearance: number;
  clearanceRevision: number;
  recovered?: {
    runId: number;
    ticks: number;
    distance: number;
    impacts: number;
    finalCondition: number;
    cargoKg: 150;
    recoveredRevision: number;
  };
  returnedToClan?: { runId: number; restitutionRevision: number };
  commissioned?: {
    runId: number;
    restorationMarks: 210;
    commissionRevision: number;
    vehicle: OwnedMobility & { chassisIdV21: "chassis-v23-derelict-0001" };
  };
}
```

Le champ `mobilityV1.derelictV23` est **absent des anciennes parties** : aucune migration destructrice. L'inspecteur vérifie le témoin de chasse, l'origine des droits, la version, les clés exactes, la monotonie des révisions, la source `runId`, l'état borné, la facture et l'exclusion mutuelle des deux issues. Une sauvegarde locale n'est toutefois pas cryptographiquement signée ; seule la transaction de campagne peut faire autorité sur les vrais gains.

## Statistiques et équilibrage originaux

| Paramètre | Valeur V23 | Justification |
| --- | --- | --- |
| Rang d'accès | Blooded | Véritable accès de clan, sans saut de rang |
| Honneur conseillé | 100 minimum | Valeur proposée pour le clan fictif, non canon |
| Transport | Trophy Carrier personnel | Éviter qu'une moto légère porte 150 kg |
| Carcasse entière | 150 kg | Cargaison de piste fictive, pas poids officiel d'un engin de film |
| Capacité du porteur | 225 kg au niveau de base | Formule `mobilityStats` |
| Préparation porteur | ≥70 % coque, ≥80 % énergie | Risque de mission à gérer |
| Retour | 3 balises, déchargé, 600 ticks, ≥50 % coque | Preuve de conduite réelle |
| Restaurer à son nom | 210 Marques | Service des Forges, hors prix du catalogue |
| Condition / énergie après remise | 20 % / 5 % | Réparations payantes obligatoires |
| Modules | 0/3 pour chacun des quatre modules | Aucun kit complet gratuit |
| Rang d'atelier | 1 + somme des modules | Non XP, non personnage |
| Possession | 1 châssis ordinaire original unique | Jamais un véhicule de film ni seconde récompense de Sevrak |

## Fichiers et vérifications

- [Droit, chargement, inspection et restitution](../../app/game/systems/mobility/derelictRecoveryV23.ts)
- [Route du ravin et physique de cargaison](../../app/game/systems/mobility/course.ts)
- [Réducteur de propriété V1–V23](../../app/game/systems/mobility/ledger.ts)
- [Identité d'instance V21/V23](../../app/game/systems/mobility/chassisV21.ts)
- [Comptoir, décision et réparation](../../app/game/MobilityGarage.tsx)
- [Piste et silhouette de carcasse 2D originale](../../app/game/MobilityDrivingYard.tsx)
- [Registre de provenance](../../app/game/systems/ownershipRegistryV1.ts)
- [Fiche de progression individuelle](../../app/game/systems/acquisitionProgressionV1.ts)
- [Tests Yautja, conduite, frais, propriété, justice et fraude](../../tests/mobility-derelict-clan-v23.test.mjs)
- [CI V20–V23 (Node, Next typegen, TS, lint)](../../.github/workflows/yautja-vehicle-livery-v20.yml)

La branche et les tests ne suffisent **pas** à certifier le build. Vérifier la CI sur un SHA stable et tester une ancienne sauvegarde V1, la conduite au clavier et à la manette, les collisions lourdes, l'écriture simultanée, les refus Bad Blood, les deux choix de propriété et le redémarrage après remorquage.

## Reste réellement à créer — visuels et monde

La carcasse représentée en SVG est **un gabarit d'objet original**, pas une sprite UHD 1:1. Manquent : modèle dessiné 2D entier, châssis/selle/carénages/réacteurs/capteurs en **pièces séparées** sous plusieurs vues et avec pivots cohérents ; animations de levage, chaînes de remorquage, état endommagé, batterie/recharge, sangles et plateaux de transport ; cinématique d'inspection du maître des Forges ; vraie présence du site dans les grandes cartes du monde natal ; chargement multi-niveaux et interaction avec les compagnons ; poussière, chocs et SFX sourcés. Rien de cela n'est déclaré livré par la seule présence de cette bible.

Pour la suite, prévoir des **sources différenciées** : épave de mission (propriétaire déchu légalement attesté), transport sans propriétaire confirmé, engin de clan prêté seulement, récompense de loyauté **uniquement si le donateur possède réellement les droits**, échange de matériaux sous artisanat, événement temporel local, et épave de Bad Blood seulement avec preuve judiciaire valide. Conserver la chronologie des œuvres et les droits des héritiers.

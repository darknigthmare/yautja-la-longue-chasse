# V22 — Ravin des épaves : récupération physique, retour et refonte aux Forges

**Yautja — La Longue Chasse** · projet original de fan-game · PR #269 · décembre 2026.

**Statut :** code de gameplay et tests enregistrés sur la branche de PR, sans annonce de fusion, de recette navigateur ou de sprite canonique 1:1. L'assemblage est une pièce **originale** de blindage récupérable, pas un véhicule filmique ni un trésor caché donnant automatiquement des droits de propriété.

## Objectif

Les voies d'acquisition ne doivent pas toutes être des achats. V22 réalise une première boucle de **récupération dans un site périphérique original du monde natal** à travers les règles de conduite déjà actives. Le joueur découvre et transporte une épave **partielle** : 25 kg d'assemblage de blindage, sans recevoir gratuitement une moto et sans remplacer la construction d'un châssis V21 complet. Ce composant peut être reforgé **une seule fois** aux Forges et installé sur **l'un des véhicules réellement possédés**.

La véritable récupération **d'un véhicule entier** depuis la nature, avec remorquage de plusieurs pièces, corps, dégâts et authentification de propriété, restera une évolution distincte. Ne pas appeler ce composant un nouveau châssis complet.

## Parcours jouable de bout en bout

1. **Permis et rang Blooded** : acquisition préalable de la vraie moto de clan, achetée ou reçue après un pacte de Sevrak. Une figurine NECA, un modèle exposé au catalogue, un prêt ou un PNJ ne donnent pas accès à sa possession.
2. **Préparation aux Forges** : présence physique au comptoir, aucune autre conduite active, aucune dette de remorquage, moto personnelle de départ avec **condition ≥65 % et énergie ≥70 %**. Ces seuils sont un équilibrage original, non des mesures canoniques.
3. **Sortie sur le ravin** : commande `start` sur la route **`wreck-recovery`**. Même `MobilityRun` persistant, même écrivain natif de campagne, inputs clavier/tactile/manette et collisions du moteur de conduite. La scène montre un **assemblage vectoriel original** à proximité du point de chargement, pas un art-source filmique.
4. **Récupération réelle** : passer deux balises ; s'immobiliser à la pièce ; appuyer sur la commande existante pour arrimer les **25 kg** si capacité suffisante ; suivre la troisième balise ; revenir au dépôt et décharger à l'arrêt. Un clic sur la vitrine ou sur la liste des modèles ne peut valider cette étape.
5. **Retour et archive** : `return` exige le stationnement réel au sas. `mobilityCoursePassed` vérifie les trois balises, le déchargement, **600 ticks ou plus** et une condition de coque **≥50 %**. La transaction archive un seul `wreckSalvageV22` : site, `runId`, moto porteuse, masse, ticks, kilomètres, chocs, état final et **révision réelle du checkpoint de retour**.
6. **Échec ou remorquage** : aucune pièce enregistrée ; le retour de sécurité applique la dette habituelle et conserve usure/énergie. Une sortie incomplète peut être recommencée, mais après un reçu complet le même site ne se transforme plus en source infinie.
7. **Installation au comptoir** : l'assemblage encore non reforgé ouvre `install-wreck-armor-v22`. Le joueur choisit un **véhicule personnel** (premier exemplaire V1 ou châssis acheté V21), non un prêt, un animal ou un modèle d'écran. Il règle **35 Marques**, et le niveau `armor` augmente exactement de **1**, au plafond 3/3, sans changer l'énergie, la condition ou les kilomètres. La même écriture native débite les Marques et conserve la provenance du composant.
8. **Effet de conduite** : la statistique native `mobilityStats` tient compte du niveau d'armure sur ce châssis (résistance aux chocs et masse). La simulation, les devis et les rapports continuent de cibler l'instance du joueur.

## Schéma sauvegardé additif V1

```ts
wreckSalvageV22?: {
  version: 1;
  siteId: "ravin-des-epaves-v22";
  runId: number;
  carrierModelId: "clan_hoverbike";
  cargoKg: 25;
  ticks: number;
  distance: number;
  impacts: number;
  finalCondition: number;
  recoveredRevision: number;
  installation?: {
    modelId: string;
    chassisIdV21: string | null;
    module: "armor";
    previousLevel: number;
    newLevel: number;
    paidMarks: 35;
    installedRevision: number;
  };
};
```

**L'auteur de cette archive reste `mobilityV1`.** Il n'existe pas de nouvelle table d'ownership, ni un deuxième registre d'argent. Les sauvegardes V1/V20/V21 sans cette clé restent compatibles. Une pièce récupérée n'est pas considérée installée tant que `installation` est absente.

## Défenses contre faux droits et duplications

- Version, propriétaire, site, modèle porteur, poids, champ exact, données bornées et source du trajet `runId < nextRunId` contrôlés.
- Retour confirmé : l'archive doit avoir été enregistrée après un véritable rapport de sortie du même registre ; si le dernier rapport correspond au `runId`, il doit confirmer l'achèvement `passed` avec mêmes ticks, distance et chocs. Un rapport antérieur à la récupération est interdit.
- Révision du retour `recoveredRevision` strictement positive ; celle de l'installation lui est **supérieure** et ne peut dépasser la révision actuelle.
- L'installation contrôle `modelId`, `chassisIdV21` lorsqu'il existe, rang, statut de l'appareil, absence de dette et de sortie, niveau d'armure inférieur à 3, devise et tarif exact.
- Réinstallation impossible, même sur une autre machine : un unique `wreckSalvageV22.installation` appartient à la campagne, et les upgrades de la machine cible doivent rester compatibles avec le reçu historique.
- Le règlement ne restaure aucune propriété, ne donne aucun second véhicule et ne transfère aucun masque, trophée ou armement de films.
- **Limite de confiance explicite** : une sauvegarde locale n'est pas cryptographiquement signée. Le moteur rejette les schémas manifestement forgés ; la vraie acquisition autorisée passe toujours par le réducteur transactionnel et l'écrivain de campagne, pas par l'interface ni par la lecture du fichier.

## Sources de gameplay

| Fichier | Responsabilité |
| --- | --- |
| [course.ts](../../app/game/systems/mobility/course.ts) | Route `wreck-recovery`, trois balises, obstacles, 25 kg, collision/adhérence et chargement/déchargement natifs |
| [wreckSalvageV22.ts](../../app/game/systems/mobility/wreckSalvageV22.ts) | Schéma, constantes, validation stricte et provenance de retour |
| [ledger.ts](../../app/game/systems/mobility/ledger.ts) | Permission de départ, preuve de sortie, archive, atelier et débit atomique |
| [MobilityDrivingYard.tsx](../../app/game/MobilityDrivingYard.tsx) | Visualisation du ravin, ancienne épave d'armure, HUD et instructions de portage |
| [MobilityGarage.tsx](../../app/game/MobilityGarage.tsx) | Départ depuis le comptoir physique, exigences, reçu, pose sur châssis choisi |
| [ownershipRegistryV1.ts](../../app/game/systems/ownershipRegistryV1.ts) | Provenance du blindage sur l'exemplaire réellement amélioré |
| [acquisitionProgressionV1.ts](../../app/game/systems/acquisitionProgressionV1.ts) | Fiches de stats et reçu d'origine du module |
| [tests/mobility-wreck-salvage-v22.test.mjs](../../tests/mobility-wreck-salvage-v22.test.mjs) | Scénarios de boucle de sortie, cargo, retour, faute, installation payante et fraude |
| [.github/workflows/yautja-vehicle-livery-v20.yml](../../.github/workflows/yautja-vehicle-livery-v20.yml) | Node, Next typegen, TypeScript et lint V20 à V22 |

## Art et extensions à produire

Le dessin du chargement utilise un repère vectoriel original. Il ne faut **pas** le cataloguer comme sprite UHD 1:1. Pour rendre le site complet : produire des roches et restes de carcasses originales 2D à échelle correcte, un corps d'épave dont plusieurs morceaux sont portables, sangles/pivots, animation de démontage, gabarits de véhicule selon source, VFX poussière, sons de métal, temps de chargement, météo, IA de récupération rivale et contrôle joueur/compagnon.

**Étape ultérieure :** plusieurs sites de découverte dans les régions du monde natal avec des pièces et véhicules complets, stockage et transfert dans un cargo/Clan Ship, réparation et immatriculation à l'atelier, variantes de provenance (achat, quête, don, échange de matériaux, clan, événement, récupération) et vrais niveaux/statistiques par exemplaire. Chacun doit être une mission et un reçu jouables ; une entrée de catalogue seule ne doit jamais pouvoir octroyer cet objet.

**Statut final de V22 :** commit de code et tests sur PR #269 ; exécution Node/CI, vérification navigateur, fusion, Vercel et sprites 1:1 ne sont pas déclarés réussis par ce document.

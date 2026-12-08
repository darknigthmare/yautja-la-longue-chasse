# V17 — Artisanat des demeures Yautja : applique mémorielle d'origine

**Projet : Yautja — La Longue Chasse** · **8 décembre 2026** · **PR #269**.
**Statut :** première recette de mobilier **fonctionnelle en code** et branchée à la demeure active ; QA Node, typecheck général et QA art à suivre. Ne pas la présenter comme un sprite 1:1 de la franchise.

## 1. Du trophée au foyer, sans clonage

Le joueur doit accomplir une chasse, recevoir un trophée et l'échanger contre des matériaux de clan via le système V147 déjà existant. Les seuls clans de cette recette originale sont **CL7 · Artisans de la Roche Chaude** et **CL15 · Ligue des Forges Fermées** ; le matériel est enregistré avec son ID de provenance dans `inventory.harvestV112.archive`. Une belle pièce peut donner assez de matériaux pour cette fabrication ; une prise de qualité « worthy » n'en fournit qu'une et ne suffit pas seule.

Pour créer **une applique mémorielle forgée**, il faut simultanément :

- avoir une **résidence active** reconnue par `residenceV149`, avec droits de résidence, rang, mission de seuil et **respect local suffisant pour aménager** ;
- être physiquement **dans l'intérieur de cette maison**, pas dans les menus spatiaux, un marché, une maison voisine ou le seuil extérieur ;
- **ne pas être en déménagement**, y compris lorsque la transaction de transfert est mal formée ou attend la récupération d'une ancienne sauvegarde ;
- posséder au moins **2 unités du même clan CL7 ou CL15**, issues d'un échange de trophée réel ;
- ne pas avoir déjà créé **l'unique applique de cette maison d'origine**, même si l'original a été emporté dans une autre habitation.

La recette et son devis sont définis par [`residenceForgeV1.ts`](../../app/game/systems/residenceForgeV1.ts). L'interface [`ResidencePanelV149.tsx`](../../app/game/ResidencePanelV149.tsx) permet de lire le stock par clan et de confirmer uniquement si les conditions réelles sont satisfaites. Le callback [`GameClient.tsx`](../../app/game/GameClient.tsx) revérifie le propriétaire de sauvegarde, l'état du jeu et la porte du bon intérieur, puis n'enregistre qu'une transaction combinée `inventory` + `residenceV149` via le commit durable natif.

## 2. Un seul objet physique et des règles de placement conservées

Identifiant stable : `house-forge:<houseId>:clan-forged-memory-sconce-v1`. Une forge réussie consomme **exactement deux unités** de la réserve du clan choisi et produit un `ResidenceObjectV149` original avec `id`, `label`, `origin` et `location: {kind:'carried'}`. Le lieu d'origine et la dépense sont archivés dans `origin` du nouvel original, sans deuxième registre d'objets.

**Le mobilier n'est pas auto-placé.** Il doit rejoindre un emplacement réel de la maison via le système V149 : coffre, établi, présentoir et règles de place/respect. Le système de transferts V149 contrôle ensuite son emballage, son transport et son emplacement final. Deux objets de même ID, une création supplémentaire au même foyer ou une forge sur un logement pas encore acquis sont refusés.

## 3. Statistiques et classes

| Champ | Valeur | Statut |
| --- | --- | --- |
| Matériaux nécessaires | 2 unités du même clan | Coût effectif confirmé |
| Marques supplémentaires | 0 | Coût effectif |
| Tier recommandé | T2 · inhabituel | Équilibrage original proposé |
| Niveau conseillé | 11/50 | Proposition, **aucun XP accordé** |
| Nombre maximal par maison d'origine | 1 | Unicité effective par ID |
| Protection / moral / bonus de repos | non défini | **Design-only** |
| Place physique | initialement « carried », puis placement V149 | Mécanique effective |
| Sprite 2D indépendant, ombrage, transparence, lumière et VFX | absent | **À produire** |
| Jouabilité des autres meubles | pas incluse dans cette recette | **À produire** |

Ces valeurs n'affirment pas que les Yautja des films auraient un objet précisément nommé « applique mémorielle ». Il s'agit d'une création de Darknigthmare Kingdoms Games intégrée à la culture du clan, non d'une réplique canonique.

## 4. Sécurité des sauvegardes et tests

Les deux objets propriétaires sont déjà dans la sauvegarde, donc **aucun nouveau save owner** n'est introduit. Le moteur s'arrête sans mutation si l'état de résidence est corrompu ou si la réserve ne peut recevoir la transaction. La provenance est conservée dans l'objet original ; les matériaux restants préservent leur qualité totale selon le registre source. La fabrication ne répare, ne déploie ni ne fait naître un compagnon, et ne crée jamais de nouvelle maison.

La suite [`tests/residence-forge-v1.test.mjs`](../../tests/residence-forge-v1.test.mjs) couvre sept scénarios : réalisation et consommation réelle, placement d'un original via le moteur V149, absence de droits, mauvais lieu, déménagement, qualité des trophées, une seule fabrication par maison, ancien dépôt invalide et UI durable. Un défaut a été trouvé puis corrigé : un déménagement mal formé que le normaliseur écartait pour l'affichage pouvait ouvrir la forge. Le refus explicite de ce cas est désormais prévu dans le métier. **N'affirmer test vert que lorsque GitHub le rapporte sur la révision correspondante.**

## 5. Production et intégration des autres domaines

Les futurs **présentoirs d'armures, lits, établis, fortifications, symboles de clan, salles de trophées et mobilier de Castle King** exigent une vraie ressource, un droit et un identifiant unique. Les pièces visuelles doivent être générées en haute définition en **vues 2D et éléments détachés** et validées pour les trois pièces existantes du système V149, avec parallax et collisions. Les architectes du Clan Ship et les propriétaires de résidence ne sont pas interchangeables : une pièce collective exige l'autorisation du conseil, et la maison n'est jamais un achat à distance par la simple lecture d'une fiche.

**Suivi V17 :** les tâches `HOMECRAFT-001..008` restent ouvertes jusqu'à QA complète ; les futures interactions d'objets (éclairage, confort, bonus réels, animation, familiers) ne sont pas préemptées par cette première recette.

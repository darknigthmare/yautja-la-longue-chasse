# V19 — Selle de clan forgée et fatigue de monture

**Yautja — La Longue Chasse** · **8 décembre 2026** · **PR #269**.
**Statut :** première selle artisanale implémentée dans le registre V153 et à l'atelier des Forges ; art 2D découpé, effets visuels et autres selleries à produire. Exécution CI par commit à vérifier avant publication.

## Parcours réel : monture de confiance → trophée → ressources → selle

Le joueur doit **recruter une monture par les trois épreuves de confiance** ou **gagner le Tournoi des Bêtes** lorsque le profil possède cette voie. Aucune monture n'est accordée par la seule lecture du catalogue. Après recrutement, il faut établir **BOND ≥ 50**, rapporter un trophée et le **céder** au clan CL7 ou CL15 contre des matériaux. Une selle personnelle se forge uniquement au **comptoir des Forges** où l'animal est accessible, en consommant **3 unités du même clan**.

Les séances de dressage, les soins, les chevauchées et le garage ne peuvent pas être actifs simultanément pendant la fabrication. Une monture blessée (seuil 50), épuisée (fatigue ≥80) ou non recrutée ne reçoit aucun équipement. Le jeu ne confond pas les apparences de selle colorée avec une pièce de sellerie réellement achetée.

## Effet de gameplay

La sellerie applique **−2 points de fatigue par exercice réussi** au système d'entraînement natif V153. Elle est attachée à **l'identité de la monture `mount.id`**, pas à sa famille ni à une liste d'images. Le BOND ne diminue pas automatiquement la fatigue, et la sellerie ne soigne pas un animal : une panique conserve **100 % des blessures et de la fatigue normales**. Ce bonus ne se cumule pas sur plusieurs selles, et ne modifie pas les physiques de chevauchée ou les performances d'une monture non équipée.

| Champ | Valeur | Statut |
| --- | --- | --- |
| Coût de fabrication | 3 matériaux CL7 ou CL15 réellement enregistrés | Actif |
| BOND requis | 50/100 | Actif |
| Exercice « approche et pansage » | fatigue +8 sans selle, **+6 avec selle** | Actif V153 |
| Exercice « déplacement en main » | fatigue +12 sans selle, **+10 avec selle** | Actif V153 |
| Exercice « circuit monté court » | fatigue +18 sans selle, **+16 avec selle** | Actif V153 |
| Panique, blessures et arrêt de la séance | Inchangés | Actif |
| Dégâts et statistiques de montée V156 | Inchangés | Cette recette ne revendique pas ce bonus |
| Tier, niveau recommandé | T3 rare, niveau conseillé 21/50 | Proposition d'équilibrage, **aucun XP automatique** |
| Sprite de selle, étriers, sacoches, sangles 2D | Manquant | **À créer 1:1** |

La source n'est pas une figurine/arme NECA ni une selle officiellement présentée dans les films. C'est une **création originale du jeu**, avec balance ouverte à la QA.

## Données, droits et sécurité

Le reçu **optionnel** `MountV153.saddleForgeV19` comprend `version:1`, `clanId:'CL7'|'CL15'`, `materialUnits:3` et `fatigueReduction:2`. Le validateur strict `inspectMountsV153` reconnaît les sauvegardes anciennes sans ce champ, mais refuse le reçu altéré, un mauvais clan ou une quantité irréelle. Une pose n'ajoute pas un animal : les conditions `trialId`, `eventIds`, `recruitedRevision`, `session`, `spentMarks` et les autres preuves restent contrôlées par les règles natives V153.

La fabrication incrémente la **révision native** du registre des montures, valide la future valeur avec `inspectMountsV153`, puis consomme la réserve V112 et produit une seule proposition de mise à jour `mountsV153 + inventory`. `GameClient` confirme la session, la proximité réelle de l'atelier, le propriétaire et l'absence de chasse/chevauchée avant de sauvegarder **les deux valeurs en un commit**. Aucun autre propriétaire ou registre de montures n'est créé.

## Modules de production

- [Réducteur de sellerie et devis](../../app/game/systems/mountSaddleForgeV19.ts)
- [Validation V153, fatigue en séance](../../app/game/systems/mobility/mountsV153.ts)
- [Interface d'écurie](../../app/game/MobilityMountsV153.tsx)
- [Transfert au comptoir](../../app/game/MobilityGarage.tsx)
- [Confirmation/écriture native](../../app/game/GameClient.tsx)
- [Statistiques et possession](../../app/game/systems/acquisitionProgressionV1.ts) et [registre](../../app/game/systems/ownershipRegistryV1.ts)
- [Tests de confiance, échange, BOND, fraude et fatigue](../../tests/mount-saddle-forge-v19.test.mjs) ; [workflow CI](../../.github/workflows/forge-crafting-v1.yml)

## Restant : sprites et monde

La selle doit devenir un ensemble **d'éléments 2D haute définition** : panneau dorsal, étriers, sangles, boucles, sacoches, attaches, pivots, dessins en vue de côté/dos, anatomie propre à chaque espèce montable, collisions et animations de chevauchée. Les taches de peinture n'en sont pas les substituts. La capture réellement sauvage, les prothèses de monture, l'armure anti-acide et les nouvelles courses multi-biomes nécessitent leurs propres quêtes, matériaux, stats et tests ; aucun élément manquant n'est déclaré livré par cette documentation.

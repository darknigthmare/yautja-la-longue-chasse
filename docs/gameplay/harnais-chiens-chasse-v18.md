# V18 — Harnais individuel forgé pour les chiens de chasse

**Yautja — La Longue Chasse** · 8 décembre 2026 · PR #269.
**Statut :** fonctionnalité de fabrication et effet de combat enregistrés en code ; validation CI par commit à vérifier. Sprite modulaire 1:1, fixation visuelle, pièces séparées et animations **non réalisés**.

## Acquisition effective : chasse → échange → matériau → chenil → harnais

Le joueur doit rapporter un trophée puis l'échanger contre des matériaux de clan via le système V147. Le trophée original quitte la collection au moment de l'échange. Il faut ensuite **2 unités du même clan CL7 (Artisans de la Roche Chaude) ou CL15 (Ligue des Forges Fermées)** dans `inventory.harvestV112.archive`, puis se présenter physiquement au **Chenil des Pisteurs CITY-28**.

La recette est liée à **un chien existant identifié par son `hound.id`**, avec **BOND ≥ 25**. Une variante visuelle de harnais coloré n'est jamais un vrai renfort. Pour Brèche, Silex ou Rhazor, le recrutement narratif et l'habitat sur la coque concernée restent nécessaires. Un chien blessé doit être soigné ; **un chien mort ne peut jamais être ressuscité**, même avec des matériaux.

## Valeurs de gameplay

| Champ | Avant | Avec le renfort V18 |
| --- | ---: | ---: |
| Garde (Guard) | 78 PV | **86 PV** |
| Rabatteur (Driver) | 64 PV | **72 PV** |
| Pisteur (Tracker) | 52 PV | **60 PV** |
| Chien sans rôle sourcé | 60 PV | **68 PV** |
| BOND requis | 25 | 25 |
| Gain de BOND par fabrication | 0 | 0 |
| Matériaux | — | 2 unités réelles consommées |
| Marques supplémentaires | — | 0 |
| Tier, niveau de design | — | T2 · 11/50 (**pas d'XP ou grade accordé**) |
| Morphologie, ADN, catégorie du chien | inchangés | inchangés |

La fonction réelle `createHoundFieldV147` ajoute **+8 PV lors d'une nouvelle chasse**, uniquement pour l'individu muni de son reçu. Un `maxHealth` explicite de reprise de checkpoint n'est jamais augmenté une seconde fois. L'état blessé, les ordres et la mortalité restent gérés par V147.

## Reçu, sauvegarde et anti-duplication

Un reçu optionnel `HoundV147.forgeHarnessV18` contient **version:1**, **clanId:'CL7'|'CL15'**, **materialUnits:2** et **healthBonus:8**. Il survit aux personnalisations, blessures et mémoriaux. Les anciens chiens sans le reçu conservent leurs données. Le normaliseur refuse les quantités, sources ou bonus falsifiés ; `save.ts` rejette une importation contenant un reçu illisible plutôt que de supprimer silencieusement le chien. La fabrication sauvegarde **le chien et les matériaux en une seule écriture**, ne crée aucun animal, et ne peut pas être réclamée à nouveau.

## Fichiers réellement modifiés

- [Métier, devis et consommation](../../app/game/systems/houndHarnessForgeV18.ts)
- [HoundV147, validation de reçu et +8 PV de chasse](../../app/game/systems/huntingHoundsV147.ts)
- [Interface du chenil](../../app/game/HoundKennelPanelV147.tsx)
- [Proximité physique du contact](../../app/game/HomeworldHub.tsx)
- [Confirmation et commit campagne](../../app/game/GameClient.tsx)
- [Sauvegardes et importation](../../app/game/save.ts)
- [Statistiques et possession individuelle](../../app/game/systems/acquisitionProgressionV1.ts) et [registre](../../app/game/systems/ownershipRegistryV1.ts)
- [Tests réels](../../tests/hound-harness-forge-v18.test.mjs) et [CI artisanat](../../.github/workflows/forge-crafting-v1.yml)

## Restant à produire

Le véritable **sprite UHD du harnais**, découpé en plaques, attaches, sangles et pivots, avec perspectives de face/dos, ombrage, VFX d'impact, animations pour chaque souche, compatibilité avec plusieurs morphologies de chiens et certification 1:1. Cet art n'est **pas livré** dans cette passe. Les futures selles de montures, packs pour Acolytes, coques et Clan Ships ont besoin de recettes et tests propres ; le présent renfort n'autorise aucun transfert de propriété ou changement de race biologique.

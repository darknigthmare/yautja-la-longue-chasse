# V15 — Livrées des coques individuelles, sauvegarde et continuité

**Statut : PR #269 non fusionnée.** Cette tranche **code** uniquement les trois canaux de peinture (coque, bannière et lumière de trophée) et leur association à un reçu de coque personnelle réellement détenue dans le chantier V89/V161. **Aucune nouvelle coque, réacteur démontable, cabine, armement ou sprite 1:1 n'est créé.**

## Problème résolu

La V1 représentait la peinture comme `{version:1, byShip:{[shipId]:paint}}` : chaque coque partageant le même identifiant de **modèle** aurait reçu la même livrée. C'est utile pour les vitrines et les anciens jeux mais insuffisant pour les vaisseaux personnels acquis un par un.

V15 conserve ce format et ajoute **facultativement** :
```ts
byHull?: Record<OwnedV161InstanceId, {
  shipId: ShipId;
  paint: { hull:string|null; banner:string|null; trophyLight:string|null };
}>;
```
Il n'existe toujours **pas de registre d'achats de vaisseaux dans l'éditeur de peinture**. L'autorité de possession demeure `shipReceiptV161(save).receipt` renvoyée par `shipAcquisitionOwnedHullV89`. Son `instanceId` est recopié comme **clé cosmétique**, jamais créé depuis la sélection de catalogue ou une maquette d'éditeur.

## Cycle réellement raccordé au jeu

1. **Avant acquisition** : la liste de vaisseaux peut afficher une prévisualisation de modèle héritée de V1 ; cela ne donne ni navette jouable, ni reçu, ni droit d'embarquement.
2. **Après acquisition physique V89/V161** : une seule coque du chantier comporte un `instanceId` attesté. En choisissant sa livrée, `GameClient` vérifie la sauvegarde, l'écran, la sélection active, le reçu réel, les travaux et l'aperçu attendu. La transaction cosmétique est alors enregistrée dans `shipAppearance.byHull[instanceId]` via le **réducteur de sauvegarde existant**.
3. **Vues du jeu** : `ShipHub`, le décor intérieur de la coque et la carte galactique utilisent `shipPaintForHullV15(appearance, shipId, receiptInstanceId)`. Une livrée par exemplaire prime sur la livrée par modèle.
4. **Retour aux couleurs originales** : un enregistrement **explicite** à trois `null` conserve le choix « origine » sur une coque possédée, même si sa maquette de modèle possède une teinte V1 différente.
5. **Autre vaisseau** : un modèle non possédé, un autre reçu ou un ancien profil ne réutilisent pas le `instanceId` ; deux exemplaires du même modèle sont donc prêts à recevoir des couleurs différentes dès qu'un système de multiples droits de coque sera réellement créé.

## Anticorruption et compatibilité

- Fichier ancien avec `byShip` seulement : sérialisation identique, anciennes teintes et rendu inchangés ; pas de migration destructrice.
- `byHull` optionnel : identification au format de reçu V161, modèle existant et sélectionnable, teintes hexadécimales strictes ; rejet des identifiants suspects et des couleurs injectées. Les `byHull` invalides sont ignorés à la lecture sans inventer de navire.
- Palette par instance : **cosmétique seulement**, pas de dégâts, de bouclier, de carburant, de camouflage, de mandat Enforcer ou de réduction Bad Blood.
- La sauvegarde refuse toujours une version de schéma `shipAppearance.version > 1` comme auparavant ; l'ajout est facultatif dans la version 1, non une « migration V2 » forcée.
- Un changement de peinture concurrent ou une modification de sélection de coque invalide le devis visuel : l'aperçu ne remplace jamais silencieusement le nouveau choix.
- **Règle future** : au moment d'introduire plusieurs coques possédées, ces coques devront recevoir leurs **propres reçus d'acquisition** et identifiants durables ; ce module ne crée pas lui-même le droit de posséder deux unités.

## Tests

`tests/ship-appearance.test.mjs` ajoute :
- coexistence anciennes teintes / nouvel exemplaire ;
- deux instances fictives **de test** du même modèle aux couleurs indépendantes (sans ajout de navire réel) ;
- réinitialisation d'une coque à la couleur originale ;
- round-trip export / import d'une vraie sauvegarde contenant un champ facultatif ;
- refus d'identifiants `__proto__`/HTML, de fausses classes et de couleurs non hexadécimales ;
- contrôle statique que l'écriture GameClient et l'affichage du hangar interrogent le vrai reçu V161.

Le workflow `.github/workflows/yautja-hull-paints-v15.yml` exécute Node, `next typegen`, `typecheck` et lint ciblé. **La présence des tests n'est pas une preuve de réussite ; consulter GitHub Actions au dernier SHA avant toute fusion.**

## Continuation des autres familles — non livrée

| Objet | Référence autoritaire à conserver | Livraison suivante nécessaire |
| --- | --- | --- |
| Véhicules / garage | `mobility/ledger.ts` : exemplaire acquis, modules et origine | Identifiant physique indépendant du `modelId`, puis peinture/carrosserie pièce par pièce et maintenance |
| Montures | `mountsV153` : individu, lien, blessures | Selleries compatibles avec morphologies, pivots double squelette, harnais par individu |
| Animaux | `huntingHoundsV147` : instance réelle et chenil | ADN spécifique à l'espèce, couleurs non statistiques, pièces séparées et animations |
| Acolytes | `companionResidence` + triade | Sauvegarde d'apparence et de chargement **par personne**, entraînement, six missions personnelles animées |
| Clan Ship | `clanHullProjectV171` et mandats collectifs | Couleurs de clan approuvées, budgets du Conseil, peintures de flotte sans propriété individuelle |
| Maisons | `residenceV149` : droits de domicile | Placement et rotation de meubles par propriété, stockage, cartes intérieures vraiment reliées |
| Reacteurs / armes de coque | futurs vrais modules et pivots | Art-source de chaque morceau, puissance, enveloppe collision, animation, SFX/VFX, budgets et contraintes d'atelier |

La portée visuelle est **limitée aux filtres cosmétiques existants** : les surfaces du modèle ne sont pas un nouvel asset découpé ni une preuve de fidélité filmique 1:1. L'art source de chacun des vrais vaisseaux de films reste un chantier distinct.

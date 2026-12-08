# V21 — Garage de plusieurs châssis physiques et équipement par exemplaire

**Yautja — La Longue Chasse** · projet original de fan-game · PR #269 · décembre 2026.

**Périmètre du code sur la branche :** achat réellement débité au comptoir, immatriculation, sélection d'un exemplaire, modules, entretien, pigments et conduite selon sa propre fiche. **Hors périmètre :** vrai art modulaire 1:1, modèles de films supplémentaires, troc en nature, remorque de groupe, revente, vente, prêt entre joueurs et garage sans plafond. La PR n'est pas fusionnée.

## Problème de V20

Dans `mobilityV1`, la liste `owned[]` contient **un élément par modèle**. Les clés `clan_hoverbike` ou `scout_grav_sled` décrivent le modèle, pas l'immatriculation de chaque moto. Étendre naïvement cette liste à deux lignes portant le même `id` aurait mélangé les kilomètres, le moteur, le paint, les devis et les récompenses uniques. Les sauvegardes V1 et les nombreux chantiers de clan utilisent ces clés et doivent rester valides.

La V21 ajoute donc **dans le même registre**, et non dans une nouvelle économie, la section optionnelle :
```ts
chassisV21?: {
  version: 1;
  nextSerial: number;
  entries: Array<OwnedMobility & {
    chassisIdV21: string;      // chassis-v21-0001 etc., unique par campagne
    purchaseCostV21: number;  // prix réellement débité
    purchaseRevisionV21: number; // révision du registre au débit
  }>;
};
```

L'entrée de base de `owned[]` **n'est ni supprimée ni convertie** : elle continue d'identifier le véhicule historique de la partie. Les nouvelles lignes représentent uniquement des **exemplaires additionnels**, acquis par une nouvelle transaction `buy-chassis-v21`. Tous les comptes restent liés à `mobilityV1.ownerCreatedAt` et à `mobilityV1.revision`.

## Transaction d'achat

1. **Lieu/autorité** : les mêmes Forges réelles et le même `GameClient.commitMobility` contrôlent la session, la proximité, la chasse suspendue, la chevauchée, la sauvegarde et la remise au garage. Aucun exemplaire ne s'achète dans le catalogue distant.
2. **Modèle** : un premier modèle doit être **réellement possédé** ; le second doit être une machine **vendue explicitement** par ce commerçant (`shopEnabled`, `acquisitionMode:'purchase'`, coût positif). Les modèles de quête seule, les montures, les armes historiques, les Clan Ships et les véhicules décoratifs restent inaccessibles à la duplication.
3. **Conditions** : rang du modèle, permis de circulation, dette de remorquage nulle, aucun trajet actif, prix exact, solde vérifié, révision/identité de campagne inchangées.
4. **Plafonds proposés** : **trois véhicules physiques maximum par modèle, premier compris**, et **50 véhicules au total**. Ces plafonds et prix sont de l'équilibrage original, pas des données canoniques.
5. **Reçu append-only** : `chassis-v21-0001`, `0002`, etc. Le numéro suivant provient du registre déjà sauvegardé. Une même révision ne peut acheter deux engins ; il faut une nouvelle opération acceptée et débitée pour chaque achat.
6. **Économie** : `profile.clanMarks`, `spentMarks` et les nouveaux châssis changent dans **le même checkpoint** de la campagne ; une écriture refusée n'annonce jamais une remise.
7. **Origine** : `acquiredBy:'purchase'`, montant et révision du reçu sont conservés dans le véhicule additionnel. Une moto offerte par le Serment de Sevrak ne devient jamais trois récompenses : ses droits restent sur l'entrée V1.

## Utilisation et atelier

Après un achat, le garage possède un sélecteur d'instance. Le **premier exemplaire** conserve ses niveaux, peinture, usure et droit de quête. Les autres sont affichés par numéro de châssis et prix payé. Lorsqu'une instance est sélectionnée :

- Les devis `upgrade`, `repair` et `recharge` sont calculés **sur elle seule**, avec coût/vérification de la révision actuelle et application au même objet.
- Les plans d'amélioration « éclaireur », « convoi », « rempart » et « volcanique » utilisent les modules de la machine sélectionnée, sans offrir le kit complet gratuitement.
- Le service de peinture V20 (carrosserie, carénage, feu) utilise le même `chassisIdV21` : un pigment d'une moto n'est pas un pigment du modèle entier.
- La commande `start` de la piste peut cibler un châssis additionnel. Le trajet enregistre son `chassisIdV21` dans le **même `MobilityRun`**. La simulation, le contrôleur d'inputs, les dégâts et l'odomètre écrivent sur l'instance effectivement sortie.
- Le rapport de retour peut identifier ce châssis. Le remorquage applique le coût de récupération habituel, sans réparer par défaut une autre moto. Pendant une conduite, le joueur ne peut ni changer le châssis physique de la session ni lui appliquer une transaction d'atelier.
- Le panneau de propriété affiche séparément l'entrée de base et chaque immatriculation V21, sa provenance et ses véritables statistiques.
- Le **catalogue de progression** crée une fiche individuelle `vehicle-instance:chassis-v21-XXXX` en plus de la carte modèle : vitesse, accélération, maniabilité, blindage, capacité, refroidissement, consommation, condition, énergie, kilométrage, quatre modules et vraie provenance du prix/révision. Le palier `1 + somme des modules` reste un **stade d'atelier, pas de l'XP fictive**.

**Exception explicite :** les contrats de **livraison historique des Forges**, la remise du Grav-Sled, le Skimmer de quête et le cadeau de Sevrak continuent d'utiliser le premier véhicule V1. La nouvelle ligne achetée sert à la conduite générale et aux services. Il n'existe pas de moyen d'obtenir un second module unique de quête par achat d'une seconde coque.

## Sécurité des sauvegardes et compatibilité V1/V20

- Une partie ancienne **sans `chassisV21`** est strictement lisible ; ses lignes `owned[]` ne changent pas, et leur identité n'est pas transformée en reçu fictif.
- Les reçus ne sont acceptés que si la liste est cohérente, numérotée, ordonnée par révision, que le coût est celui du modèle disponible, et que `spentMarks` permet au minimum de retracer le prix total des châssis achetés.
- Toute ligne V21 valide porte les statistiques ordinaires de `OwnedMobility`, plus `chassisIdV21`, `purchaseCostV21` et `purchaseRevisionV21` ; aucune nouvelle clé n'est acceptée.
- Rejets : ID dupliqué, ordre de révisions illégal, numéro de châssis sauté, couleur CSS forgée, montant faux, faux modèle de faction, châssis supplémentaire pour une monture, dépassement du plafond, session de prêt liée à un châssis privé et ticket de sortie ciblant un châssis inexistant.
- Un ancien rapport de route sans `chassisIdV21` reste compatible. Aucun enfant, animal, héritier ou objet de film n'est créé par ces reçus.
- Les reçus sont **structurellement validés** ; une sauvegarde locale n'est pas cryptographiquement signée. Le véritable paiement provient seulement du réducteur de jeu et de son écrivain de campagne, non d'une preuve conçue par l'interface.

## Art 2D et composants

La V21 affiche quelques **overlays vectoriels originaux** sur le véhicule de piste, uniquement pour les modules réellement installés (drive, armor, cargo, cooling). Elle ne remplace ni les sprites existants ni la physique. Une véritable production fidélité 1:1 exige encore, pour chaque modèle :

| Ensemble | Géométrie/animation attendue | Conditions de QA |
| --- | --- | --- |
| Châssis / coque | Corps latéral, dessus et arrière, supports et ombres séparées | Pivots, échelle réelle du rig et collisions conservées |
| Propulseurs / roues | Variante complète selon classe, flamme, choc, poussière et refroidissement | Accélération, énergie et chaleur dans le moteur, animation liée au niveau réel |
| Blindage | Plaques intérieures/extérieures, dégâts progressifs et fragments | Niveaux 1–3, condition physique et VFX sans armure gratuite |
| Cargaison | Supports, filets, caisses, charge réelle et balancement | Gabarit, poids, collisions, cibles et chargement physique |
| Peinture | UV/masks localisées, superpositions, décalcomanies rituelles | Teinte propre à l'instance, pas recoloration de toute la race |
| Équipages / acolytes | Postures conducteur/passager, harnais par corps et armes de portage | Rigs Yautja anatomiquement adaptés, pas visage humain |

La référence de chaque modèle existant doit être comparée aux illustrations d'origine et aux sources disponibles. Aucun overlay SVG n'est une **certification de fidélité 1:1**.

## Couverture de validation

- `tests/mobility-multi-chassis-v21.test.mjs` : 7 scénarios de châssis payé, plafonds, identité, refus de duplication des quêtes, plans/modules, réparations, pigments, conduite, sauvegardes anciennes, altérations de reçus et contexte réel d'interface.
- `tests/mobility-vehicle-livery-v20.test.mjs` et `tests/mobility-forge-cooling-v1.test.mjs` : compatibilité des peintures/contrats précédents.
- `.github/workflows/yautja-vehicle-livery-v20.yml` : tests Node, génération Next, compilation TS et lint des nouveaux modules.
- À vérifier en navigateur : deux motos identiques réellement acquises, une abîmée/une neuve, peinture distincte, choix de châssis, trajet, remorquage, conflit deux onglets et import/export V1.

**Restent en conception V22+ :** vraie revente d'un châssis, extension à des récompenses de clans spécifiques sans doublon, récupération d'épaves en nature, pigments artisanaux issus des chasses, convoyage de plusieurs véhicules dans un vaisseau, garages de Clan Ship et animation de toutes les parties modulaires source-par-source.

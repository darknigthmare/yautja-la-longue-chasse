# PR #269 — Livraison de code intermédiaire V3 : six domaines + index commun

**7 décembre 2026 · Branche `docs/ownership-customization-alignment-20261207` vers `main`.**
**Statut : nouveau code versionné dans une PR ouverte, pas fusionné, pas déployé.** Certains changements sont testables avec des assertions ciblées mais **la recette full-game / browser / performance / artistique est à confirmer**. Les arts originaux et bibles ne sont pas modifiés dans ce lot.

## 1. Code ajouté et comportement observable

| Domaine | Fichiers réellement modifiés | Ce qui est désormais présent dans la branche PR | Limite et prochain jalon |
| --- | --- | --- | --- |
| **Vaisseaux personnels** | `systems/shipAppearance.ts`, `ShipAppearancePanel.tsx` | 7 livrées prêtes à prévisualiser ; application via les 3 canaux `hull/banner/trophyLight` de la sauvegarde existante, maintien du sprite et de son relief | Pas de nouvelles tuyères, coques, réacteurs/pivots ; la peinture demeure **par type de vaisseau**, pas par coque-objet unique |
| **Compagnons canins** | `systems/animalAppearance.ts`, `AnimalAppearanceEditor.tsx` | 7 palettes de pigments/motifs/harnais (dont origine), dans le vrai formulaire d'apparence partagé avec le chenil | Cosmétique uniquement : pas d'édition ADN morphologique, élevage, couleurs d'yeux ou nouvelles races certifiées |
| **Montures** | Mêmes modules `animalAppearance` et leur appel depuis `MobilityMountsV153` | Palettes de peinture V1 accessibles pour montures déjà adoptées via l'éditeur existant ; pas de modification des aptitudes/conditions du registre V153 | Aucun changement de rig animal, sellerie modulaire, nombre de poses montées ou trajectoires de terrain |
| **Véhicules** | `systems/mobility/workshop.ts`, `MobilityGarage.tsx` | 4 plans **Éclaireur / Convoi / Rempart / Chaleur extrême** qui calculent le prochain module réel et son coût ; l'installation passe par le réducteur `upgrade` du garage et n'achète qu'un module à la fois | Pas encore de carrosserie par pièces, teintes enregistrées, nouveaux moteurs physiques ou modèle faction supplémentaire |
| **Clan Ships** | `ClanHullProjectPanel.tsx`, `ClanShipHub.tsx` | Audit visible des six spécialistes nommés, contrats et quartiers réellement affectés ; accès au registre transversal depuis la visite du Clan Ship | Pas de création gratuite d'un autre vaisseau de clan, achat de personnel sans accord, nouvelle classe/coque ou modification non autorisée du collectif |
| **Habitations** | `ResidencePanelV149.tsx` | Plan d'occupation de P1/P2/P3 fondé sur les vrais `residenceV149.objects`, droits et transferts, liens directs vers les pièces | Pas de placement libre pixel par pixel, nouveaux types de meubles/maisons achetables ni source Excel modifiée |
| **Acolytes** | `systems/companionResidence.ts`, `systems/acolyteProfilesV1.ts`, `CompanionResidencePanel.tsx`, `CompanionQuartersScene.tsx` | **Deux nouveaux cadets originaux** : Saar-Kesh (`cadet-sable`) et Vrakh-Sen (`cadet-cendre`). Ils nécessitent la fin d'une chasse source, l'acceptation d'un appel, une **nouvelle chasse liée** à l'accord (preuves/score/scan) et **3 épreuves de préparation** avec choix correct/refusé ; recrutés en réserve, installation de l'alcôve payée et confirmée par le système original. Prévisualisation et présence dans le vrai rig Yautja `young` des quartiers. **Déploiement réel en trio après accord + alcôve + affectation**, statistiques de novices, blessures/extractions gérées par le moteur existant | Pas de quêtes de loyauté S1–S6 en runtime, pas de compétences spéciales personnelles, pas de nouvelle morphologie 1:1 ni système d'XP/rang gratuit |
| **Tous les domaines : index** | `systems/ownershipRegistryV1.ts`, `OwnershipRegistryPanelV1.tsx`, `ClanShipHub.tsx` | Registre consolidé **lecture seule** qui lit les registres propriétaires existants (acolytes/compagnons, hounds, montures, machines, droits chantier, accès collectif du Clan Ship, maisons). Les éléments de catalogue non acquis ne sont pas montrés comme possédés. | Pas une nouvelle source d'autorité ni un inventaire mutable ; pas de création/vente/échange inter-registres par cet écran |

### Détails du parcours Acolyte

1. **Conserver les six pilotes et membres originels** : tous leurs IDs et étapes sont maintenus. Les nouveaux cadets sont des individus originaux, pas des versions « ressuscitées » de figures du cinéma.
2. **Découverte** : le dossier apparaît dans les archives quand la chasse `desert-sandmaw` ou `volcano-bad-blood` a été accomplie. Rien n'est recruté à la découverte.
3. **Accord de reconnaissance** : le joueur accepte puis effectue une nouvelle chasse, attestée par `encounterRun`, scans et score 55 minimum, et non par un ancien rapport.
4. **Préparation** : le joueur présente 3 réponses sur piste/repli/serment aux archives et dans l'aire d'entraînement ; les mauvaises réponses sont refusées sans progression.
5. **Recrutement** : accord personnel et entrée en réserve via `companionResidence` ; installation des quartiers achetée ensuite au vrai sas/hangar (20 marques) dans une transaction séparée.
6. **Présentation et chasse** : rig original `young`, palette/armes existantes, identité propre et quartier assigné. Le cadet peut occuper un des deux slots de partenaire du moteur de triade, uniquement avec sa propre inscription `expeditionRoster` et une coque équipée. Statistiques initiales : Saar-Kesh 78 PV / dégâts 5 / cadence 2,15 s ; Vrakh-Sen 92 PV / dégâts 6 / cadence 2,4 s, nettement sous les vétérans. Les blessures, disparitions et soins suivent les reçus de mission et de campagne existants. L'éditeur individuel avancé, l'XP, les talents et les six missions de loyauté restent à développer.

## 2. Sécurité fonctionnelle et frontières préservées

- Les nouvelles commandes d'animaux et vaisseaux utilisent les réducteurs de sauvegarde existants, pas de second état en `localStorage`.
- Les plans de véhicule calculent un devis en **lecture seule** puis envoient le vrai ordre de mise à niveau avec `expectedCost`, coût/rang/permis contrôlés par le métier.
- Les Acolytes entrent par les **contacts narratifs** du registre puis deviennent combattants `fieldReady:true` uniquement après accord et installation d'une alcôve personnelle, avec `expeditionRoster` et les preuves de mission natives. La réserve ne confère pas d'accès de combat ; le rang et les talents ne changent pas.
- Le Clan Ship est un droit d'accès **collectif**, pas un vaisseau personnel donné au joueur.
- La maison liste les objets uniques réellement reconnus par `residenceV149` ; le plan ne forge aucun mobilier.
- Aucun nouveau marchand Bad Blood/Enforcer n'est ouvert sur une simple couleur ou un costume. Les droits de faction avancés restent dans la matrice narrative, pas implémentés ici.
- Les 20 arcs et 120 chapitres du lot narratif V2 sont **design-only** et ne sont pas comptés comme gameplay.

## 3. Tests ajoutés et état honnête des preuves

Deux fichiers de tests existent dans la PR :
- `tests/acolyte-story-design-v2.test.mjs` — contrôle des catalogues narratifs 20 arcs / 120 étapes / 220 tâches, sans réaliser les chasses.
- `tests/ownership-workshops-v1.test.mjs` — presets de vaisseaux et animaux, devis véhicules, deux dossiers Acolytes et index de propriété non-grant.

Le projet possède déjà des tests réels de compagnons, mobilité, maisons, vaisseaux et clan (`tests/companion-residence.test.mjs`, `tests/ship-appearance.test.mjs`, `tests/mobility-core.test.mjs`, `tests/clan-hull-project-v171.test.mjs`, etc.). **À exécuter et inspecter après les changements** : `npm run typecheck`, `node --experimental-strip-types --test tests/ownership-workshops-v1.test.mjs tests/companion-residence.test.mjs tests/ship-appearance.test.mjs tests/mobility-core.test.mjs tests/clan-hull-project-v171.test.mjs`, puis test navigateur du parcours réellement dessiné. Les tests ajoutés ont été vérifiés **structurellement sur GitHub**, mais cela ne prétend pas une exécution Node ni une CI verte.

**Infrastructure** : un statut Vercel `failure` peut correspondre à un **quota de build rate**, distinct d'une erreur de code ; ne pas assimiler les deux. Vérifier les logs des checks GitHub dès qu'ils sont disponibles et corriger toute erreur d'intégration.

## 4. Éléments majeurs encore non intégrés (priorités)

- **Acolytes** : combat de base en triade branché ; restent l'IA et les ordres **propres à chaque Acolyte**, XP, équipements modulaires éditables, loyauté S1–S6 jouable, unités rares sourcées, Enforcer/Bad Blood et autres modes (Assaut/Outer Ops/RTS), tests cross-mode et progression de rang.
- **Compagnons / montures** : génétique V2 (pigmentation multi-zone, morphologie par espèce, lineage), accessoires séparés, rig et animations de chevauchée, comportement de chasse avancé.
- **Véhicules** : personnalisation de châssis/peinture enregistrée par exemplaire, accessoires/roues/réacteur, fonctionnalité en exploration et au sein de Clan Wars.
- **Ships** : ownership de plusieurs coques individuelles, forme et couleur réacteur/tuyère, compartiments, pièces animées, systèmes d'armement, stats et coûts.
- **Clan Ships** : offres de coque par droits/clan, salles modulaires, vrai recrutement de spécialistes par factions et salaires de service, flotte et défense.
- **House** : meubles supplémentaires et éditeur de placement libre avec collisions, droit local/achat compatible lore, plus de propriétés avec déménagement réel.
- **Transversal** : marchandises sous mandat Enforcer ou accès réseau Bad Blood réellement implémentés, migrations quand de nouvelles données persistantes apparaissent, QA visuelle 1:1, compatibilité DLC et tests multi-onglets.

La feuille de route demeure [plan-production-ecosysteme-v1.csv](plan-production-ecosysteme-v1.csv) ; ne clôturer que les ID dont la totalité du comportement et des preuves sont présents. Les avancées V3 sont des **tranches fonctionnelles** qui prolongent les fichiers existants, pas la réalisation complète des 220 tâches.

## V4 — Acquisition multimodale et statistiques

La PR contient désormais un **catalogue technique en lecture seule** de 15 voies (boutique, récompense, quête, nature, événement, capture, artisanat, contrat, faction, tournoi, héritage, prêt, épave, accord, chantier collectif) et des fiches de puissance/rareté pour les compagnons/Acolytes, chiens, montures, véhicules, vaisseaux, Clan Ships et maisons. Les statistiques existantes sont étiquetées « runtime » ou « source-catalogue », celles de proposition 0–10 et niveaux cibles 1–50 **n'apportent encore aucun avantage dans le jeu**. L'interface filtrable du Clan Ship ne crée aucun bien ni nouveau marchand. **[Bible complète V4](economie-acquisitions-niveaux-statistiques-v4.md)** ; suivi CSV porté à **220 tâches**, dont 50 nouvelles actions.

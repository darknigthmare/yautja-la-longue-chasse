# Artisanat V16 — trophées, matériaux de clan et outillage amélioré

**Yautja — La Longue Chasse** · **8 décembre 2026** · **PR #269**.
**Statut :** première recette jouable branchée au système natif V112/V147 ; art de l'outillage en pièces 1:1, recettes d'autres familles et fabrication en exploration encore **à produire**.

## Une chaîne de gameplay réelle et réversible jusqu'à la confirmation

1. **Chasser et rapporter une prise.** Le joueur possède un vrai trophée dans `save.trophies`, avec provenance/mission. Ce système n'octroie aucune récolte sur simple consultation du codex.
2. **L'échanger auprès d'un clan de la Forge.** `trophyUsagesV147` conserve le reçu d'échange et retire le trophée original de la collection, contre des matériaux de clan inscrits à l'archive `harvestV112.archive`. Les clans reconnus ici sont **CL7 · Artisans de la Roche Chaude** et **CL15 · Ligue des Forges Fermées** (noms issus de la liste de clans V147). Les rendements restent ceux existants : trophée digne = 1 unité, Blooded = 2, Elite = 3, impeccable = 5. Aucun tarif de l'univers filmique n'est inventé.
3. **Posséder le Flaying Tool.** L'outil doit préalablement être acquis à l'armurerie par son système habituel. Le catalogue d'outils ne vaut pas possession.
4. **Rejoindre réellement l'armurerie.** Le panneau de conservation est aussi affiché à la Salle des trophées, mais la fabrication y est **bloquée** ; la fonction exige `atForge:true`, vérifié par `GameClient` depuis `screen === "armory"`.
5. **Choisir la provenance et confirmer.** Le bouton consomme **2 unités d'un même clan**. Il ne prélève aucune Marque, n'octroie ni nouveau trophée, ni outil, ni grade, ni faction. Les matériaux restants et leur qualité cumulée restent exacts. L'action passe par le commit déjà existant `persistSocialProgress` de la campagne.
6. **Effet réellement utilisé sur le terrain.** `reinforcedTool:true` fait passer l'usure de l'outil de **5 à 4 points par utilisation validée** via `fieldToolWearPerUseV112`, et cette valeur est utilisée par `deliverHarvestV112`. Les gestes échoués n'accordent aucun renfort.
7. **Anti-duplication et mémoire.** Un outil déjà renforcé ne peut pas être forgé à nouveau. Le nouveau `forgedToolReceiptV1` est enregistré avec `version:1`, `clanId:CL7|CL15`, `materialUnits:2` et doit coexister avec l'état `reinforcedTool:true`. Son normaliseur refuse valeurs inconnues, champs supplémentaires, source hors des deux clans et coûts falsifiés. Une ancienne partie contenant le renfort sans nouveau reçu reste compatible, affichée comme **provenance historique inconnue**, et ne peut pas refabriquer une seconde pièce.

### Statistiques et acquisition

| Statistique | Avant | Après recette confirmée | Preuve |
| --- | ---: | ---: | --- |
| Usure par utilisation réussie | 5 | 4 | `harvestInventoryV112.fieldToolWearPerUseV112` |
| Condition actuelle de l'outil | inchangée | inchangée | aucun affûtage gratuit inclus |
| Marques débitées pour cette recette | 0 | 0 | 2 unités réelles consommées à la place |
| Quantité de Flaying Tools créés | 0 | 0 | amélioration de l'exemplaire permanent, pas ajout |
| Source du renfort | inconnue si ancienne partie | CL7 ou CL15, 2 unités | `forgedToolReceiptV1` |
| Tier recommandé (équilibrage original) | T1 / niveau 1 | T2 / niveau 11 | **proposition**, ne donne ni XP ni rang |
| Statut d'art | référence d'outil existante | pièce de renfort 2D indépendante **manquante** | QA artistique à produire |

Cette recette **relie des mécaniques d'acquisition déjà présentes** (chasse/récompense → échange de trophée → réserve → artisanat physique → bonus réel). Il ne s'agit pas encore d'un système de loot libre en nature, d'un atelier de modules plasma ni d'un moteur de craft universel.

## Structure et frontières

| Partie | Fichier natif / nouvelle fonction | État |
| --- | --- | --- |
| Archive de matériaux | `systems/trophyUsagesV147.ts` + `systems/harvestInventoryV112.ts` | Déjà fonctionnel |
| Normalisation et reçu additif | `systems/harvestInventoryV112.ts` `forgedToolReceiptV1` | Code V16 |
| Calcul des coûts, forge pure et remboursement sans effet en cas de refus | `systems/fieldToolForgeV1.ts` | Code V16 |
| Panneau de l'armurerie et informations de métier | `ConservationPanelV112.tsx` | Code V16 |
| Contrôle du lieu, de la sauvegarde et du commit | `GameClient.tsx` `performConservationActionV112` | Code V16 |
| Tests d'échange réel, matériaux, doublons, compatibilité et falsification | `tests/field-tool-forge-v1.test.mjs` | Code de test, CI à confirmer |
| Contrôle CI séparé gameplay / compilation générale | `.github/workflows/forge-crafting-v1.yml` | Workflow déclenché sur la branche |
| Sprite du renfort, pivots, sons, VFX, vues dos/face | dossiers ArtSource à produire | Non livré |
| Recettes d'armure de chien, selle de monture, coque de vaisseau, mobilier de maison, modules du Clan Ship | contrat V17–V20 | Non livrées |

## Étendre à tous les domaines sans dupliquer les biens

**Acolytes/compagnons :** chaque future armure ou arme attribuée reste liée à un individu réellement recruté et placé dans un quartier. Acheter une pièce ne crée pas une recrue ou un rang.

**Chiens et montures :** matériel de harnais, plastrons, selles, gabarits et effets ne sont pas des mutations ADN. Une vraie recette demandera un animal inscrit, un équipement physique, la vérification des pivots et le suivi des blessures/BOND.

**Véhicules :** les modules `drive/armor/cargo/cooling` existent (0–3) ; de futurs crafts devront consommer de vrais matériaux plutôt que bypasser le garage. Les deux coques Blade Fighter du catalogue n'obtiennent pas gratuitement de modules.

**Ships personnels :** distinguer modèle du catalogue et `hullInstanceId` possédé (V15), propre peinture et pièces de coque ; le renfort est attaché à l'exemplaire, pas à une image ou à un alias.

**Clan Ships :** comité/mandat, budget collectif, équipage en poste, forge et preuve du Conseil avant tout craft de salle/tourelle. Le navire collectif n'est pas le bien personnel du joueur.

**House :** accessoires fabriqués devraient être des objets uniques `residenceV149.objects`, placés physiquement sur un emplacement et transférés sans duplication lors des déménagements. Aucun meuble n'est créé par la seule ouverture du catalogue.

**Sécurité et QA :** source et quantité dépensées, action à l'atelier réel, état préexistant, retour de sauvegarde, refus de double clic et conservation des anciennes parties. Toute recette future devra être accompagnée d'un reçu contrôlé et d'une matrice de tests.

**À ne pas surdéclarer :** ni 1:1 nouvellement généré, ni récompense spéciale certifiée de la franchise, ni route complète de capture sauvage ni événement saisonnier. Les références NECA/PHG restent séparées de la création originale du jeu.

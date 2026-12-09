# SYS-02 R1D — Pièces d'urgence, atelier du Clan Ship et réparation à reçu unique

**8 décembre 2026 — code en branche PR #278, brouillon. Statut PARTIEL ; tests/CI/navigateur et art 1:1 à vérifier.**

Ce dossier prolonge [SYS-02 R1B, demi-tour piloté](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md) et [SYS-02 R1C, dégâts persistants](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md). Ne remplace pas l'acquisition V89/V161, le hangar physique du Clan Ship, les marques de clan ni les sauvegardes V159.

## 1. Constat de source

- Le jeu possède **déjà** un reçu de coque réellement acquise (shipReceiptV161), un hangar du Clan Ship (clanShipDocking, ClanShipHub et ClanShipInterior) et une monnaie existante (SaveGame.profile.clanMarks). Les modules de mobilité ont déjà des coûts de service en marques.
- Il **n'existait pas** d'inventaire de pièces de coque spatial comparable et raccordé au combat V159. Le moteur de bataille apporte un pourcentage d'intégrité (R1C) mais ne distingue pas encore propulseur, radiateur, sas ou refroidissement physiquement séparés.
- Le **kit de colmatage d'urgence R1D** est une création originale **d'équilibrage gameplay** et non un équipement canoniquement attesté. Il peut être acheté et consigné à la caisse du Clan Ship **sans prétendre qu'un nouveau sprite ou un mécanicien PNJ a été intégré**.

## 2. Parcours jouable de la première verticale

1. **Possession :** conclure la mission R2-M021 et recevoir effectivement les droits V89/V161. Le simple choix de silhouette de vaisseau ne suffit pas.
2. **Accès au comptoir :** accoster le Clan Ship et entrer dans son intérieur via les vraies transitions existantes ; atteindre la salle *Hangar*. L'atelier est visible exclusivement dans cette pièce et n'agit pas quand l'écran est suspendu.
3. **Achat :** payer **90 marques de clan** depuis le solde de la sauvegarde, au prix annoncé, pour une unité originale de « kit de colmatage d'urgence » ; chaque kit possède un reçu permanent **lié à l'instance de coque V161**, pas à son modèle graphique. Les deux places du casier constituent la limite de stockage.
4. **Diagnostic :** constater les dégâts enregistrés au dernier combat (1–99 %) et confirmer le diagnostic ; aucune commande de réparation sans dégâts, pièce ou propriétaire identifié.
5. **Installation au hangar :** consommer **un seul** kit du casier et gagner **jusqu'à 25 points de coque** (plafond 100 %). La pièce consommée ne réapparaît ni après rechargement ni après changement de scène ; le prochain kit exige une nouvelle inspection.
6. **Installation sur route :** si la pièce a réellement été achetée auparavant et appartient à la coque du manifeste, un panneau de la carte V159 propose son installation après diagnostic, en conservant le tripId, l'incident rencontré, la coque et la destination. Le jeu enregistre le reçu du kit utilisé avec le tripId (distinct d'une installation au hangar).
7. **Reprise :** la valeur de coque payée/réparée reste dans spaceRoutesV159.hullConditionsR1C ; la prochaine bataille commence avec cette valeur. Le rapport du prochain combat la dégrade seulement s'il y a de nouveaux impacts.

**Règles :** une coque constatée à **0 % ne peut pas être ressuscitée par un kit de bord** ; son retour exige une future opération de récupération/remorquage. Un changement de menu, la livraison d'un colis ou une séance de diagnostic n'ajoutent pas de points de coque.

## 3. Données et économie : un propriétaire d'écriture

| Élément | Source de vérité | Contrat |
| --- | --- | --- |
| Coque et modèle | shipReceiptV161 / V89 | Instance unique, pas de nouveau droit inventé |
| Localisation atelier | clanShipDocking / salle hangar | À bord, pièce réelle visitée, pas de boutique galactique |
| Marques | SaveGame.profile.clanMarks | Débit de 90 dans **la même écriture** que la livraison du kit |
| Pièces d'urgence | spaceRoutesV159.shipHullSuppliesR1D | Journal dans le carnet V159, pas de sauvegarde secondaire |
| Intégrité et diagnostic | spaceRoutesV159.hullConditionsR1C | Reçu du combat conservé, installation ne modifie que la même instance |
| Voyage en cours | spaceRoutesV159.trip | Seulement un tripId, pas de fausse arrivée/évacuation |

### Contrat additif du casier

SpaceHullSupplyR1D possède version, ownerCreatedAt, hullInstanceId, shipId, purchaseSerial, purchases et uses.

- Achat : reçu hull-kit-r1d:<hullInstanceId>:<purchaseSerial> avec source clan-ship-hangar et prix fixe. Devis optimiste expectedPurchaseSerial : un double clic sur un état périmé est refusé.
- Utilisation : purchaseId, before, after=min(100,before+25), tripId ou null. Une pièce ne peut servir deux fois.
- Identité séquentielle **monotone** même après plusieurs dizaines de réparations. Le registre conserve au maximum 64 reçus d'achat **récents**, en éliminant **uniquement un ancien reçu déjà consommé** ; un kit non utilisé n'est jamais purgé.
- Stock réel = achats conservés moins utilisations conservées, toujours entre 0 et 2.
- Les invalides, réserves insuffisantes, identifiants étrangers, sessions non accessibles et recettes incohérentes sont refusés ; **pas de création silencieuse de kit**.

**Important :** le carnet de fournitures et le débit réel utilisent GameClient.persistSocialProgress avec les champs spaceRoutesV159 et profile dans une seule écriture. En cas de quota, conflit ou refus de sauvegarde, la commande est rejetée et le jeu relit les derniers états confirmés. Un reçu enregistré est la preuve d'une transaction **de cette instance**, pas la preuve que des composants officiellement connus existent dans la franchise.

## 4. Fichiers et vérifications à exécuter

| Fichier | Responsabilité |
| --- | --- |
| systems/spaceHullSupplyR1D.ts | Modèle de pièce originale, stockage limité, achat, installation, identifiant monotone et validation |
| systems/spaceHullDockServiceR1D.ts | Commande pure au hangar, droits, salle, prix et installation |
| ShipHullMaintenancePanelR1D.tsx et son CSS | Terminal lisible et utilisable au hangar du Clan Ship |
| ClanShipHub.tsx | Montage du terminal seulement dans la salle réelle, hors essai temporaire |
| GameClient.tsx | Vérifie campagne, foyer, focus et écrit **solde + kit** ensemble |
| systems/spaceRoutesV159.ts | Ajoute le casier facultatif et la commande d'installation sur route |
| SpaceRoutesPanelV159.tsx | Commande d'installation en route, sans nouveau commerce spatial fictif |
| tests/space-hull-supply-r1d.test.mjs | Achat/ressources, refus d'accès, diagnostic, installation, embarquement, import/export, falsification et campagne longue |

**À qualifier avant fusion :** typecheck complet, régressions V159/V87, test SSR, tests modèle sur le vrai commit de la PR, navigateur au Clan Ship et sur la carte, manette/tactile, preuve d'absence de débit double après panne de stockage, confort visuel/art et traçabilité du kit en inventaire Dev. La CI Github reste en attente de preuve de réussite ; création de fichiers de tests ≠ tests exécutés.

## 5. Manquants au-delà de cette verticale

- **Atelier physique profond** : PNJ armurier/mécanicien réellement disponible, emplacement de service, pièces visibles/posées sur sockets, progression de réparation, animation d'outils, sons, coûts et temps, résidus de modules usés.
- **Équipements par type de coque** : pièces pour propulseurs latéraux et principaux, capteurs, blindages, refroidissement, pressurisation, sas et soutes. Elles doivent dépendre de l'origine et du modèle/instance, des dimensions et du rang, et non de kits génériques toujours interchangeables.
- **Modes d'obtention pluriels** : achat en comptoir, fabrication avec ressources vérifiées, récompense de clan, fouille d'épave visitable, butin légal et événement. La présente verticale est **achat uniquement** ; aucun événement de récupération automatique.
- **Économie spatiale** : prix différents selon routes, réparations de port neutre, stocks limités et changement d'époque, sans attribuer fictivement d'argent.
- **Sauvetage R1E** : expédier véritablement un transport, naviguer jusqu'à une balise, accoster et transférer chaque voyageur/objet selon manifeste et capacité ; l'appel SOS seul ne les sauve pas.
- **Droit de prise** : une coque ennemie reste une cible ou une épave tant qu'une attribution de propriété et un transfert/remorquage réels n'ont pas eu lieu.
- **HUD cinématique 1:1** : console et sprites par coque, scellés/soudure/VFX/SFX, proportions, animations réellement comparées aux références.

**Statut déclaré : R1D PARTIEL EN BRANCHE. R1E, modules de réparation individualisés, tests navigateur et assets 1:1 NON LIVRÉS.**

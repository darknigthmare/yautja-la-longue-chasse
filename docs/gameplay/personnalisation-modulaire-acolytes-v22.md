# V22 — Personnalisation modulaire des Acolytes et continuité des possessions

**Projet : Yautja — La Longue Chasse** · **8 décembre 2026** · **PR empilée #279 → #269**
**Statut :** huit teintures supplémentaires de pièces **réellement rendues par le rig V146**, sauvegardées dans la garde-robe V21 et propagées à la triade. **Aucune nouvelle pièce graphique 1:1, arme ou droit de faction n'est déclarée produite.**

## 1. État de départ : ne pas réimplémenter des domaines existants

| Domaine | Code déjà intégré dans le dépôt | Différence à construire |
|---|---|---|
| Acolyte et autres Yautja originaux | `companionResidence`, `planetInsertion`, six missions de loyauté/contrat, V21 garde-robe | armures/masques **physiques** individuels, faces et mandibules source 1:1, 4 bras/prothèses, progression et salons dédiés |
| Compagnons chiens | `huntingHoundsV147`, chenil, palettes V1, **harnais V18 +8 PV de base** après fabrication | sangles/sellerie découpées sur le rig canin, traits ADN/hérédité selon espèce, individualiser la variation, harnais endommagés |
| Montures | `mountsV153`, `mountRidingV156`, **selle V19 : -2 fatigue par exercice réussi**, BOND 50 et matériaux | pièces visuelles du cavalier/monture réellement articulées, armures/sacoches, nouvelles espèces et contraintes de terrain |
| Véhicules | `mobility/ledger`, garage, modules 0–3, **livrées V20 body/trim/signal** au comptoir | vraies pièces de carrosserie, moteurs, phares, profils de propulsion et diverses unités distinctes |
| Vaisseau personnel | `shipAcquisitionV89`, reçu coque V161, `shipAppearance.byHull` V15 | indépendance de plusieurs exemplaires, formes de coque, tuyères, lumières de propulsion, bras et salles 2,5D 1:1 |
| Clan Ship | `clanShipOperations`, conseil, `clanHullProjectV171` et extérieurs étudiés V172 | acquisition de **classes collectives** soumises au conseil, équipage, autorisations, salles fonctionnelles et guerre de clans |
| House | `residenceV149` droits/objets/emplacements/déménagement, `residenceForgeV1` applique unique | autres meubles en pièces, éclairage, collisions, changements de salle, propriété, prix et dimensions exactes |

Les **15 voies d'acquisition** déjà documentées dans la bible économique V4 sont les modèles de design à rapprocher ; une fiche qui indique `design-only` n'effectue ni achat ni capture. L'identité de chaque bien est liée au **propriétaire réel** : personnage, animal individuel, coque, véhicule, droit local ou actif collectif du clan.

## 2. Livraison technique V22 : huit modules de couleur individuels

**Périmètre des pièces modifiables** (ID réel des `HUNTER_PIECES_V146`) :

| Pièce rendue | ID | Réglage effectif | Effet sur statistiques |
|---|---|---|---|
| Plastron | `chest` | couleur primaire #RRGGBB | aucun |
| Épaulette | `shoulder` | couleur primaire | aucun |
| Ceinture/pagne | `belt` | couleur primaire | aucun |
| Cuissard | `thigh` | couleur primaire | aucun |
| Genouillère | `knee` | couleur primaire | aucun |
| Jambière proche | `shin` | couleur primaire | aucun |
| Jambière opposée | `shin-far` | couleur primaire | aucun |
| Brassard | `bracer` | couleur primaire | aucun |

**Implémentation :** `companionArmorDyesV22.ts` définit le contrôle strict des huit ID, la comparaison des couleurs et l'assemblage avec `HunterAppearance.piecesV146` déjà supporté par `HunterRigPreview` et le rendu de combat. La garde-robe facultative `companionResidence.wardrobesV21[].style.plateColorsV22` ne modifie que les **zones primaires**. Elle conserve toute zone secondaire/accent d'origine, ses finitions déjà possédées et les autres pièces natives.

**Interdits :** changer la `skin`, le `biomask`, les `mandibles`, des armes ou le `gauntlet` via ce dictionnaire ; générer des pièces non possédées ; débloquer `bone/gold` sans les reçus correspondants ; modifier armure de combat, santé, dégâts ou niveau ; attribuer le masque d'un mort à son héritier.

Le menu `CompanionWardrobePanelV21` autorise activation/retrait de la teinture et aperçu des **deux directions**. Un contrôleur permet d'inspecter **six postures natives** (`idle/run/jump/fall/climb/extract`) et leur **phase de mouvement** pour détecter les décalages de pivot sans prétendre certifier un nouvel art 1:1. Les quatre ensembles précomposés conservent les colorations individuelles déjà sélectionnées ; seule la commande explicite de retour à l'origine les réinitialise. Une teinture désactivée révèle la couleur **native du personnage**, sans couleur artificielle supplémentaire. La fiche de la V21 possède déjà huit styles de dreads, trois couleurs de dreads, trois métaux généraux, cinq lasers, quatre préréglages et l'aperçu du visage sans biomask : **V22 complète cette base sans créer une autre interface concurrente**.

## 2.1. Complément V23 — 24 zones de couleur et huit finitions d'origine

Le moteur V146 définit **trois zones graphiques pour chacune des huit pièces** : `primary` (plaques), `secondary` (sangles/pagne), `accent` (rivets et gravures). Les huit zones primaires déjà livrées en V22 restent intactes. Le module [`companionArmorDetailsV23.ts`](../../app/game/systems/companionArmorDetailsV23.ts) ajoute les **seize réglages secondaires/accent**, ainsi qu'une sélection de finition `matte` / `polished` **pour la plaque physiquement déjà rendue**. Les deux couleurs et la finition sont **indépendantes** par pièce.

**Affichage physique :** [l'éditeur](../../app/game/CompanionWardrobePanelV21.tsx) possède un panneau avancé repliable avec huit blocs, chacun avec ses deux interrupteurs de couleur et son sélecteur de finition. Chaque changement est visible dans les vues gauche et droite du personnage et dans l'aperçu des six poses animées. Les ensembles de clan prédéfinis conservent les colorations de chaque pièce ; seules les commandes explicites de retour à l'origine les retirent.

**Persistance :** le champ optionnel `plateDetailsV23` est enregistré **dans le même `companionResidence.wardrobesV21[].style`**, sans nouveau propriétaire de sauvegarde. Les vieux records à quatre champs ou en V22 (`plateColorsV22`) restent valides et conservent leurs couleurs d'origine. Le vrai rendu applique d'abord la couleur `primary` V22 puis `secondary`, `accent` et la finition V23 sur les mêmes ID de pièces, sans fabriquer de nouveaux sprites.

**Règles de source :** `bone` et `gold` existent bien parmi les finitions du joueur en V148, mais leur droit dépend de trophées ou de rang. V23 **n'en permet pas la sélection** avant de créer un système de preuves individuellement lié à l'Acolyte. Les armes, biomasks, peau, marques, visages, cicatrices et parties d'ADN restent protégés contre la triche par des noms de clés. La finition d'origine déjà portée par le modèle, même cérémonielle, n'est pas effacée lorsque le joueur laisse ce champ vide : la V23 n'en devient jamais propriétaire.

**QA :** [`tests/companion-armor-details-v23.test.mjs`](../../tests/companion-armor-details-v23.test.mjs) couvre les 8×3 canaux, le rejet des valeurs non autorisées, les finitions non gagnées, les contrôles du panneau et la persistance V21/V22/V23. Les tests de [`companion-residence.test.mjs`](../../tests/companion-residence.test.mjs) couvrent aussi deux alliés réellement recrutés ayant des peintures/finitions différentes, la sauvegarde et l'anti-écrasement concurrent.

## 2.2. Complément V24 — équipement de brassard fabriqué avec ressources réelles

La [bible V24](equipement-acolytes-forge-v24.md) présente la première **pièce matérielle individuelle réellement forgée** pour les Acolytes originaux. Une chasse produit un trophée, l'échange V147 verse les matériaux de clan CL7/CL15, puis la forge physique du bord consomme **trois unités** et délivre un brassard à une personne recrutée, présente et libre, avec un reçu `companionResidence.bracersV24[]`. La pièce peut être portée ou rangée depuis l'armurerie ; l'apparence du quartier et du terrain réutilise la **pièce V146 existante**, marquée selon son clan de source. **Ce n'est pas encore un nouveau sprite 1:1, un bonus de défense ou un vrai inventaire d'armes.**

La personnalisation de ce brassard est distincte des couleurs V21–V23 : **un pigment n'est jamais un objet**, une pièce forgée est liée à son identité et exige des matériaux, le bon lieu, un consentement et une écriture combinée des deux registres. Les tenues V21/V22/V23 restent compatibles avec les anciennes sauvegardes sans `bracersV24`.

## 3. Sauvegardes, sécurité et concurrence

- Ancien format de tenue avec **quatre champs seulement** : toujours accepté, ne fabrique aucune `piecesV146`.
- Nouveau champ `plateColorsV22` : optionnel, tableau de correspondances de huit clés reconnues au maximum ; chacune doit être exactement **six chiffres hexadécimaux** avec #. Le normaliseur rejette les clés inconnues, raccourcis #ABC, valeurs nulles, getters, proto malveillants, récompenses de rang fictives et couleurs de biomask passées en douce.
- Les teintes sont **liées à une seule identité recrutée** et au registre `companionResidence` de la campagne. Les doublons d'ID, données futures et abonnements aux héros de film ne fabriquent rien.
- **Compare-and-swap de style** : `set-wardrobe` reçoit le précédent style observé ou `null`, en plus du propriétaire, du numéro de révision et du nouveau style. Il refuse un écrasement si un autre onglet a entre-temps modifié l'individu, même si le registre global a une révision récente.
- Recrutement réel, consentement, absence de mission, de blessures et de réaménagement, quartier installé et proximité du bon poste `appearance-forge` / `armurerie` du Clan Ship restent les **conditions d'écriture**. Un menu de sélection n'est pas une station physique.
- La chasse fige la tenue dès son lancement : la représentation du compagnon dans les quartiers, baies de soins et terrains de chasse utilise la même palette. Aucun pixel 1:1 n'est garanti si la source de silhouette est encore un rig de secours.

## 4. Factions et culture Yautja

L'alignement **Chasseur / Enforcer / Bad Blood** n'est ni une couleur, ni une espèce biologique. La garde-robe ne change donc jamais `justice.declaration` :

- **Chasseur reconnu** : peut porter les pigments ordinaires de son clan selon les limites de l'armurerie ; missions, trophées et loyauté conditionnent les distinctions rares.
- **Enforcer** : les véritables insignes de mandat, masques judiciaires, armes d'interception et accès légal doivent être attribués par le **tribunal et son mandat actuel**, pas par une teinte cyan ou blanche. La suspension du mandat retire les services correspondants, pas l'historique.
- **Bad Blood** : équipements de dissident/sabotage exigent rupture avérée, réseau de commerce illégal et conséquences de chasse. Ne pas vendre automatiquement le costume d'un Enforcer exilé ; **un exilé n'est pas nécessairement un Bad Blood**.
- **Individus officiels encore vivants** : seuls des pactes en fenêtre temporelle attestée dans la timeline peuvent les rendre temporairement disponibles. Lors d'un saut de rang/année, le joueur doit recevoir **l'alerte avant de confirmer** les compagnons qui vont partir. Une mort canonique laisse le dossier en archives et peut ouvrir un **nouvel allié original de clan** demandant sa propre série de loyauté. Aucun clone n'est créé.

## 5. Production future : commandes de sprites vraiment modulaires

**Découpage exigé pour chaque Acolyte éligible :** corps face/dos, silhouette par gabarit (classic/young/elder/super/feral/huntress), tête nue, mandibules articulées, anneaux de dreads, ombres, bras avant/arrière, épaules, brassards, ceinture, genoux, deux jambières, mains, biomask (porté/retiré), deux poses de prise, armes légitimes et arcs d'animation idle/marche/course/saut/crouch/attaque/soin/soins/déploiement/monture/mort. Toutes les pièces doivent être enregistrées aux **mêmes pivots**, échelle et perspective du rig de production, pas simplement être présentes dans un dossier.

**Variations non encore certifiées :** anatomies Feral/Super/Assassin, profils à quatre bras, prothèses, visages non humains, scènes de chaque film, costumes de figurines, tresses/ornements source, shader de verres et laser avec deux orientations, scènes 2,5D à bord, montures avec deux corps animés. La validation 1:1 exige les captures de source et les poses réellement exportées ; une fiche de catalogue n'en constitue jamais une preuve.

## 6. Matrice de production à ne pas déclarer terminée

| ID | Production | Tier/level de conception | Accès envisagé | Vérification obligatoire |
|---|---|---|---|---|
| `ACOL-ARMOR-01` | Slots de vraies plaques séparées et pivot | T2 / 11 | forge/clan/récompense | chaque slot correspond à une pièce réellement possédée |
| `ACOL-MASK-02` | Biomask individuel, vues porté/retiré | T3 / 21 | rite/quête/trophée authentique | masque source verrouillé, aucune vente de héros |
| `ACOL-SCAR-03` | Marquages/griffures/graduation | T2 / 11 | duel/rite/chasse | preuve trophée et validation de rang, pas simple pigment |
| `ACOL-BODY-04` | Morphs dont quatre bras et prothèses | T4 / 31 | espèce/atelier/quête | anatomie source, rig séparé et aucune transformation gratuite |
| `ACOL-LOYAL-05` | Histoire individuelle et équipement de loyauté | T3–5 / 21–41 | six chasses + débriefs | aucun chapitre validé sur anciens scores |
| `ACOL-ERA-06` | Références historiques / héritiers | T4–5 / 31–41 | période, clan, pacte | départ canon et alerte pré-saut |
| `HOUND-GENE-07` | Traits biologiques/robe/aptitudes | T2 / 11 | chenil + lignée | ne pas confondre pigments V1 et ADN |
| `HOUND-RIG-08` | Harnais V18 visible et blessure | T2 / 11 | forge + matériau | bonus +8 PV seulement si réellement porté |
| `MOUNT-RIG-09` | Selle V19 montée et découpée | T3 / 21 | écurie + BOND 50 | -2 fatigue réelle sans soin des blessures |
| `VEH-PART-10` | Modules coque/propulsion articulés | T3–4 / 21–31 | garage/casse/contrat | un véhicule possédé, reçu de pièce et collisions |
| `SHIP-REACTOR-11` | Géométrie/tuyères/lumières par coque | T4 / 31 | chantier/hull receipt | V15 livrée ≠ transformation de coque |
| `CLAN-ROOM-12` | Salle collective, artisans/équipage | T4–5 / 31–41 | conseil, ressources, contrat | aucun vaisseau collectif acheté personnellement |
| `HOUSE-FURN-13` | Meuble 1:1, repos et éclairage réel | T2–4 / 11–31 | droit V149 + matériaux | objet unique déplacé, pas clone |
| `ART-QA-14` | Revue source, pivot et sprite manquant | Toutes | inventaire Dev | séparer `source-only`, `design-only`, `runtime`, `1:1-certified` |

**Les coûts, tiers et niveaux futurs du tableau sont des objectifs de balancing, pas des achats activés.** Le prototype V22 n'effectue pas de réservation de pigment rare, et les véritables finitions `bone` / `gold` restent conditionnées aux règles déjà existantes du joueur.

## 7. Tests et limites

- `tests/companion-armor-dyes-v22.test.mjs` : 8 pièces réelles, absence de masques/mandibules, normaliseur, migration V21, préservation de l'armure et couleurs par individu.
- `tests/companion-residence.test.mjs` : deux cadets recrutés/affectés, coloration indépendante et import/export, refus de révision et de style concurrent, sauvegarde falsifiée, réserve et personnages historiques.
- `.github/workflows/acolyte-wardrobe-v21.yml` : Node/React SSR, ESLint et TypeScript. **La réussite CI et la fusion de la branche empilée dans #269 doivent être vérifiées sur le SHA exact**.
- Les systèmes de peinture existants `mobility V20`, `ship V15`, `animal V1` et `residence V17` ne sont pas modifiés dans V22. Ils disposent de leurs propres propriétaires, contrats et essais.

**Référence antérieure :** [Bible V21](personnalisation-acolytes-individuelle-v21.md).

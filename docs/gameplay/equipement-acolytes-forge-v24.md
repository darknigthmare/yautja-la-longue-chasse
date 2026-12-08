# V24 — Brassard réellement forgé et attribué à un Acolyte Yautja

**Yautja — La Longue Chasse** · **8 décembre 2026** · **PR #279 empilée sur PR #269**.
**Statut :** première pièce d'équipement originale **fabriquée et sauvegardée par individu** à l'armurerie ; l'apparence utilise le brassard déjà présent sur le rig. **Aucun sprite géométrique 1:1 inédit et aucun bonus de défense n'ont été ajoutés.**

## 1. Audit et décision technique

Les inventaires de campagne contiennent `inventory.unlockedWeaponIds`, `unlockedGearIds` et `unlockedArmorIds` : ces listes décrivent l'accès aux **modèles de loadout du joueur** et ne sont **pas un inventaire de pièces physiques traçables à l'unité**. Les utiliser pour équiper tous les compagnons créerait des duplications et permettrait de fabriquer des biomasks/armes sans reçu individuel.

V24 conserve donc **les trois autorités existantes** : `companionResidence` pour l'identité, le serment, le quartier, la disponibilité et la pièce affectée ; `harvestV112.archive` pour les ressources réellement gagnées par échanges de trophées V147 ; `planetInsertion` pour le kit de combat et la représentation du chasseur. Aucun nouveau registre concurrent de recrutement, de masques ou de propriété n'est créé.

## 2. La première recette physique de pièce de clan

| Caractéristique | Donnée V24 | Statut |
| --- | --- | --- |
| Objet original | Brassard forgé de compagnon, `acolyte-clan-bracer` | Objet V24 enregistré par individu |
| Propriétaire | Un seul Acolyte Yautja original **déjà recruté et consenti** | Validation runtime |
| ID stable | `acolyte-bracer:<memberId>` | Unicité par individu ; transfert libre **non** implémenté |
| Matériaux | 3 unités du même clan CL7 ou CL15, issues de **trophées réellement échangés** | Dépense réelle V112/V147 |
| Source inscrite | `clanId:CL7|CL15`, `materialUnits:3`, `worn:boolean` | Reçu persistant, normalisation stricte |
| Tier, niveau recommandé | T3 / niveau 21 | Équilibrage original **proposé** ; aucune promotion ou XP |
| Coût en Marques | 0 supplémentaire | Les matériaux remplacent les Marques |
| Apparence portée | Accent du brassard existant, métal poli, teinte du clan | Visuel réellement passé aux rigs V146, **pas** nouveau sprite |
| Statistiques / armure | Aucun PV/dégât/résistance ajouté | Moteur existant inchangé |
| Possession d'un biomask | Aucune | Masques et personnages historiques protégés |

**Provenances :** CL7 — Artisans de la Roche Chaude ; CL15 — Ligue des Forges Fermées. Le rendement des échanges et la qualité des matériaux sont conservés par le système source `trophyUsagesV147`. Le nouveau réducteur refuse de forger avec une simple ligne de catalogue, un skin PHG/NECA ou un inventaire futur illisible.

## 3. Fabrication en six étapes de jeu

1. **Achever la chasse et préparer le trophée** ; le trophée appartient réellement au joueur et garde son ID/sa mission.
2. **L'échanger contre des matériaux de clan** via les comptoirs V147. Le reçu d'échange détruit/transfère l'original ; la réserve V112 reçoit les unités par `speciesId=echange-clan-v147,partId=CL7|CL15`.
3. **Recruter l'Acolyte original**, selon la chasse de contact, les trois préparations et l'accord enregistrés. Un personnage mort dans son film ou un invité temporaire ne reçoit rien par ce biais.
4. **Installer son vrai quartier sur la coque active**. L'Acolyte doit être disponible, non blessé, hors expédition et libre de travaux ; aucun droit de vaisseau ou de faction ne peut être simulé depuis un menu.
5. Se rendre à l'**armurerie physique** : `wall-armory` sur la coque personnelle ou `armurerie` du Clan Ship si son vrai quartier y est établi. Le panneau affiche le stock des deux clans et le refus lorsque l'emplacement est inaccessible.
6. **Confirmer « Forger et attribuer »** : `actCompanionResidence` vérifie le propriétaire de sauvegarde et `expectedRevision`, puis consomme **trois unités** et inscrit **un seul reçu `bracersV24[]`**. `GameClient.persistSocialProgress` écrit `inventory` et `companionResidence` ensemble. Un refus ne débite rien.

Le joueur peut ensuite **ranger/rééquiper** la pièce au même poste. Le système vérifie `expectedWorn`, évite les doubles commandes, garde la pièce après mise en réserve et rétablit l'apparence native lorsqu'elle est rangée. Il ne donne **aucune arme supplémentaire**.

## 4. Rendu, personnalisation et rig

- **Quartiers / soins :** `CompanionQuartersScene.tsx` combine l'apparence personnelle V21–V23 et le reçu V24.
- **Éditeur :** `CompanionWardrobePanelV21.tsx` affiche le brassard réel et sa provenance. Les pigments V22–V23 restent réglables **sur la pièce déjà rendue** ; la marque d'atelier du CL7 ou CL15 est appliquée lorsque le brassard est porté.
- **Combat / triade :** `GameClient` transmet `companionBracersV24` à `HuntCanvas`, qui les **fige au départ** de la chasse, comme les couleurs de la garde-robe. Un changement de station pendant la mission ne peut pas faire apparaître un second brassard.
- **Statistiques et registre :** `acquisitionProgressionV1` et `ownershipRegistryV1` indiquent le matériau consommé, le clan source et l'état équipé/rangé sans attribuer une deuxième recrue.

**Limite artistique explicite :** il manque un sprite de brassard original, dessiné à la bonne échelle en perspectives avant/arrière, découpé en boîtier, plaque, rivets, sangles, avec pivots de bras, états usé/fermé/ouvert, ombres et VFX. La V24 affiche un **accent sur le brassard du rig existant**, pas un asset source certifié 1:1.

## 5. Sécurité, anti-duplication, migration

- `companionResidence.bracersV24` est une **extension facultative** de l'ancien registre V1 : les vieilles sauvegardes demeurent valides. Une entrée possède exactement cinq champs : ID stable, membre, clan, coût 3 et booléen `worn`.
- Le normaliseur rejette les **données futures, getters, proto malveillants, doublons d'ID, chasseur historique non éligible, provenance CL99 et bonus fictifs**.
- Un retour au quartier ou en réserve n'efface pas un brassard gagné ; la mobilité/loyauté continue d'appartenir aux mécanismes existants.
- La dépense V112 conserve la qualité des unités restantes en proportion, n'octroie ni solde négatif, ni Marques, ni kit de guerre.
- L'écriture combinée a lieu seulement après un devis revalidé et un retour de `persistSocialProgress`. Une lecture d'un autre onglet et une révision obsolète doivent échouer plutôt que produire un équipement supplémentaire.

## 6. Tests et dossiers ouverts

**Code :**
- [`companionBracerV24.ts`](../../app/game/systems/companionBracerV24.ts)
- [`companionResidence.ts`](../../app/game/systems/companionResidence.ts)
- [`CompanionResidencePanel.tsx`](../../app/game/CompanionResidencePanel.tsx)
- [`CompanionWardrobePanelV21.tsx`](../../app/game/CompanionWardrobePanelV21.tsx)
- [`CompanionQuartersScene.tsx`](../../app/game/CompanionQuartersScene.tsx)
- [`HuntCanvas.tsx`](../../app/game/HuntCanvas.tsx)
- [`GameClient.tsx`](../../app/game/GameClient.tsx)
- [`ownershipRegistryV1.ts`](../../app/game/systems/ownershipRegistryV1.ts) et [`acquisitionProgressionV1.ts`](../../app/game/systems/acquisitionProgressionV1.ts)

**Tests :** [`companion-bracer-v24.test.mjs`](../../tests/companion-bracer-v24.test.mjs) (5 scénarios) et les tests d'intégration supplémentaires dans [`companion-residence.test.mjs`](../../tests/companion-residence.test.mjs) (forge véritable, source du clan, deux Acolytes, quart, fraude, remise au vestiaire et retour en réserve). [CI V21–V24](../../.github/workflows/acolyte-wardrobe-v21.yml) séparée entre tests Node/SSR/ESLint et compilation TypeScript. **Ne pas déclarer la CI verte tant que le SHA exact n'est pas confirmé.**

### Backlog suivant, priorisé

| ID | Travaux encore à réaliser | Type / rang visé | Conditions |
| --- | --- | --- | --- |
| `EQ-V24-01` | Sprite 1:1 du brassard en pièces, perspectives, pivots, SFX | T3 / 21 | QA visuelle et collisions |
| `EQ-V24-02` | Diversifier le brassard par 6 morphotypes et prothèses | T3–4 / 21–31 | Aucun bras humain ou dreads de film erronés |
| `EQ-V24-03` | Durabilité, réparation/énergie réelle et évolution de stats | T3 / 21 | Recettes explicites, vrais chiffres d'équilibrage |
| `EQ-V24-04` | Banque de vraies armes par unité physique, prêts et transferts | T3–5 / 21–41 | Une pièce ne peut être attribuée deux fois en parallèle |
| `EQ-V24-05` | Biomasks possédés/sourcés individuellement (pas simples IDs modèle) | T3–5 / 21–41 | Film, chrono et droit du clan |
| `EQ-V24-06` | Matériaux en exploration avec ramassage physique | T2 / 11 | Terrain/loot seed, reçus non duplicables |
| `EQ-V24-07` | Équipement et loyauté selon Hunter / Enforcer / Bad Blood | T3–5 / 21–41 | Mandats et rupture juridique effectifs |
| `EQ-V24-08` | Tests d'atomisation multi-onglets, sauvegardes anciennes/futures | Toutes | Reprise après crash, refus double claim |
| `EQ-V24-09` | Apparence et gameplay cohérents dans THE PIT / RTS/Outer Ops | T4 / 31 | Un seul exemplaire physique, aucun clone |
| `EQ-V24-10` | Atelier d'équipement pour hounds, montures, véhicules, ships, Clan Ships, house | Domaines concernés | Ne pas mélanger droits personnels et collectifs |

**Aucune de ces dix tâches futures n'est considérée terminée simplement parce qu'elle est documentée.**

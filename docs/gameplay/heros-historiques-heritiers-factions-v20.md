# V20 — Héros Yautja connus, héritiers originaux, factions et disponibilité temporelle

**Yautja — La Longue Chasse** · PR #269 · décembre 2026  
**État :** code de recrutement, contrats de terrain et inventaire de références ajouté sur branche de travail. Pas fusionné sur `main`, pas d'attestation de sprites 1:1, pas de tests TypeScript/CI validés tant que les résultats ne sont pas publiés.

## 1. Audit et méthode de réconciliation

Le jeu possède déjà **53 presets visuels** dans `app/game/hunterLore.ts` et un catalogue maître `app/game/catalogueRoster.ts`. Un preset n'est ni nécessairement une espèce, ni un héros vivant, ni un personnage recrutable, ni un héritier. Les alias comme **Classic/Captured/Crucified** et **Upgrade/Assassin** renvoient à un **seul individu** dans leur œuvre. Le mode **THE PIT**, les cartes du Warp et les DLC peuvent afficher des représentations sans convertir la source en compagnon contemporain sur la ligne principale.

La tranche V20 présente :
- `additionalCanonicalHeroesV20.ts` : **sept personnages historiques filmés ajoutés** à la progression, chacun avec sa propre ID et source, ainsi que **sept représentants originaux de clan**. Il ne s'agit pas de fils biologiques attestés : ils gardent le souvenir, la discipline ou le dossier d'un chasseur disparu.
- **14 arcs de six chasses = 84 étapes supplémentaires** sur les terrains existants, avec la vraie triade, présence, score/scans, extraction vivante et débrief aux archives. Tous les parcours du moteur totalisent **33 arcs × 6 = 198 chasses de terrain**. Ces contrats ne constituent **pas 198 nouvelles cartes cinématiques**.
- `additionalHeroArtV20.ts` : 14 fiches de gabarits et **168 pièces d'animation à produire**. Fusionnées à la liste précédente, les exigences comptent **21 ensembles / 227 pièces**. **Zéro nouvelle sprite générée/certifiée 1:1** dans ce lot.
- `additionalHeroSourceAuditV20.ts` : les **19 presets V5 jusque-là non rapprochés** ; tous les **53 presets** possèdent une fiche de couverture. Le registre consolidé contient **56 lignes de références**, dont **3 sources ne sont pas des presets visuels**. Les lignes `source-only` n'accordent aucun compagnon.

La liste est une **matrice d'éligibilité**, pas une déclaration selon laquelle les 56 références sont toutes physiquement jouables. Chaque ajout de campagne exige source primaire, date *dans l'histoire*, auteur de l'équipement, état du personnage, droit d'honneur/faction, consentement et habitat réel.

## 2. Sept personnages historiques supplémentaires et leurs sept successeurs

| Héros de la franchise | Fenêtre sur la ligne du jeu | Rôle/faction | Successeur original après son événement |
| --- | --- | --- | --- |
| **Wolf** (*AVP: Requiem*) | Avant son rappel de **2004** ; film commercialisé 2007 | Nettoyeur Elite ; accord temporaire avec clan honorable | **Vor'Kel**, gardien du dossier des dernières braises |
| **Classic / Crucified** (*Predators*) | Avant la capture et la mort en **2010** | Yautja traditionnel captif, **distinct** du Jungle Hunter de 1987 | **Rha'Kel**, guerrier original opposé aux cages de la réserve |
| **Berserker / Mr. Black** (*Predators*) | Avant l'affrontement de **2010** | Chef Super Predator hostile : **trêve alternative Bad Blood exclusivement** | **Draz'Kor**, combattant original du clan rouge, non-fils attesté |
| **Falconer** (*Predators*) | Avant 2010 | Éclaireur Super Predator hostile : **Bad Blood** | **Tael'Vesh**, technicien de drone original, aucun drone offert |
| **Tracker** (*Predators*) | Avant 2010 | Maître de meute hostile : **Bad Blood** | **Ghor'Nath**, maître des pistes original, aucun Hell-Hound offert |
| **Fugitive / Rogue Predator** (*The Predator*) | Avant sa mission de **2018** | Contrat indépendant non-Bad Blood ; exil ou accusation ne valent pas condamnation | **Sei'Ran**, éclaireur original défendant les preuves du fugitif |
| **Upgrade / Assassin / Ultimate Predator** (*The Predator*) | Avant l'événement de **2018** | Antagoniste génétiquement modifié : **trêve Bad Blood alternative uniquement** | **Brax'Kar**, gardien original d'un dossier d'augmentation, sans mutation gratuite |

Les **rangs, PV, dommages et cadences** sont des paramètres d'équilibrage propres au jeu, jamais des chiffres officiels des films. Tous possèdent les mêmes garanties minimales : rang/honneur nécessaires, missions préalables achevées, nouvelle chasse réelle avec seuil de scans/score, **trois choix de contact personnels**, réservation de quartier à coûts réels et une seule instance dans le roster. Les marques servent à construire l'alcôve, **jamais à acheter un être vivant**.

### Cas particulier de Wolf

La **chronologie de l'histoire d'AVPR** se déroule en **2004** après *AVP* (2004), contrairement à la date de sortie du film **2007**. La première intégration V20 utilise encore **une seule frontière annuelle 2004** pour Wolf et les trois Young Blood de Bouvetøya. **Chantier de priorité P0 restant : diviser la période 2004 en sous-phases ordonnées** : arrivée du jeune Scar à Bouvetøya, crash/naissance du Predalien, puis rappel de Wolf et destin d'AVPR. Le jeu ne doit pas dire que Wolf meurt exactement au même instant que Celtic/Scar/Chopper. Cette mise à niveau est tracée sous `S-V20-001` et non déclarée livrée.

### Antagonistes et droit Bad Blood

Les Super Predators et Upgrade **ne deviennent pas des membres de clan honorables** sur simple dépense ou port d'un biomask. Les modèles V20 n'ouvrent qu'une **fiction alternative clairement identifiée**, à un joueur portant réellement la déclaration `bad-blood`, après des épreuves de faction, nouvelles chasses et consentement. Les rencontres en mode campagne ordinaire peuvent rester ennemies. Les titulaires d'un mandat Enforcer ne deviennent pas légalement Bad Blood pour avoir revêtu une armure.

Le Fugitive mérite un traitement différent : un individu **accusé** ou **exilé** ne doit pas être enregistré comme condamné Bad Blood sans jugement. Son équipement diplomatique/technologique, en particulier la cargaison Predator Killer de 2018, reste un objet de son histoire et n'est **pas transféré** au joueur par l'accord.

## 3. Propositions manquantes : 53 presets reliés sans fausse succession

Les **19 références visuelles** désormais rapprochées sont :
- **Lost Tribe** (*Predator 2*) : Boar, Shaman, Borg/Lost, Snake, Warrior, Guardian, Scout, Stalker. Ils apparaissent dans le clan présent à la fin de *Predator 2* ; **pas de mort confirmée** attribuée à chacun et donc pas d'héritier posthume fabriqué. Greyback (Golden Angel) reste un Elder distinct de l'Elder de Bouvetøya.
- **Temple et Scout Ship AVP** : Ancient Warrior, Temple Guard (rôle/équipement), Bull, Bonegrill. Avant de créer héritiers pour les victimes potentielles du vaisseau de *Requiem*, vérifier leur identité filmique et la succession exacte d'événements en 2004.
- **Killer of Killers** : Arena Guard est un archétype de gardes, **pas** un Yautja unique. Les chasseurs des segments 841 / 1609 / 1942 et Feral en 1719 sont historiquement **avant la ligne spatiale 1986** : traiter via le Warp ou scènes d'époque, jamais comme compagnons vivants en 2004.
- **Jeux et romans** : Stone Heart, Valkyrie, Cleopatra, Bionic, Bad Blood (comic), Hashori. Leur appartenance à une œuvre/licence n'établit pas à elle seule une **année exacte de mort**, une filiation ou une disponibilité immédiate sur le Clan Ship. Ils disposent d'une fiche `source-review`, sans recrue offerte.

**Autres références importantes déjà recensées mais encore à approfondir** : Scarface (Concrete Jungle), Ahab (Fire and Stone/Life and Death), Big Mama (Deadliest of the Species), Dachande/Broken Tusk (comics/novel ; surnom et nom ne deviennent pas deux individus), Alpha, Samurai, Dek, Kwei, Njohrr, Greyback, Exalted, Dark. Les fates non confirmés restent `unconfirmed`, sauf source filmique vérifiée. **Dek vit avec Thia/Bud dans son clan indépendant** : il relève de la diplomatie et de l'époque future, pas de la même logique d'héritier posthume que Wolf.

Sources internes : `app/game/catalogueRoster.ts`, `app/game/hunterLore.ts`, `docs/campagne/CATALOGUE_COMPAGNONS.md`, `docs/campagne/COMPAGNONS_ET_ALLIES_PREMIUM.md`, Bible SYS-16 chrono et SYS-04 alliés.

## 4. Gameplay et sauvegarde intégrés — ce qui est réellement codé

| Fichier | Responsabilité en cours |
| --- | --- |
| `galacticChronologyV1.ts` | Étend les cinq destins filmés précédents à **douze** événements, avec noms/IDs de successeurs distincts |
| `historicalYoungBloodsV1.ts` | **Douze** personnages historiques V19+V20, statut honorable/Bad Blood/fugitif, rank/honor/chasses et équipement depuis **presets existants** |
| `knownYoungBloodCompanionsV1.ts` | **Quatorze** profils (douze porteurs originaux + Dark/Exalted invités) et causes de refus adaptées à la faction |
| `companionResidence.ts` | **Trente-six** contacts pilotables au total en incluant les anciens, validés par vraie séance de recrutement, quart, escouade et sauvegarde |
| `planetInsertion.ts` | PV, dégâts et cadence par acteur, vrais postes/états de triade, pas de bonus d'arme historique gratuit |
| `companionLoyaltyContractsV1.ts` | **Trente-trois** arcs de six chasses sur les terrains de campagne, nouveaux résultats et choix au débrief |
| `historicalFarewellsV1.ts` et `historicalLegacyConnectionsV1.ts` | **Douze** historiques pouvant laisser trois adieux, **douze** représentants originaux avec mémoire personnalisée si témoignage réellement enregistré |
| `additionalHeroArtV20.ts`, `knownYoungBloodModularArtV1.ts` | **21** ensembles et **227** pièces à créer (0 créées), pivots/échelles non certifiés |
| `additionalHeroSourceAuditV20.ts`, `app/dev/lore-inventory.tsx` | Réconciliation 53/53 presets, sources, alias, vies incertaines, héros de clans et interdictions de doublon |
| `.github/workflows/yautja-canonical-heroes-v20.yml` | Nouveau workflow dédié : tests de héros, héritiers, loyautés, chronologies, types et lint, sans écraser la QA des autres équipes |

## 5. Production 2D UHD / 1:1 encore manquante

Chaque nouveau héros et héritier demande **12 éléments de gabarit minimum**, soit **168 tâches de pièces** pour ce lot : tête, yeux, mandibules gauche/droite, biomask, dreads, torse, gauntlets gauche/droite, wristblade escamotable, backpack/caster et arme signature. Chaque pièce nécessite source, échelle, proportion, pivot, orientation G/D/dos/face, poses par direction, animations, impacts/collisions, VFX (yeux/camouflage/plasma) et SFX (cliquetis/growl/respiration).

Détails à ne pas tricher :
- **Wolf** : deux vrais plasmacasters indépendants, whip en segments, dissolvant, gauntlet articulé.
- **Falconer** : vrai drone autonome avec déplacement/retour/pannes. Une sonde n'est pas un compagnon canin ni un projectile décoratif.
- **Tracker** : Hell-Hounds dressables comme individus de chenil, pas trois animaux créés par une statistique de masque.
- **Classic captif** : équipement de prisonnier seulement dans ses étapes après capture, pas une armure de prisonnier portée gratuitement avant 2010.
- **Fugitive** : préserver Predator Killer comme cargaison/quête de 2018.
- **Upgrade** : gabarit biologique géant et mouvements propres, **pas** une armure ordinaire qu'un gabarit small peut porter.
- **Héritiers** : nouveaux masques et silhouettes gagnés par mérite, pas une photocopie des morts.

**Dans cette tranche V20, aucun PNG, atlas, GIF, son ou cinématique n'est produit ni vérifié en fidélité 1:1.** Les plans modulaires sont des prérequis de production, pas un remplacement de cette production.

## 6. QA, temps et dangers

Les époques 2010 et 2018 disposent déjà de paliers annuels dans `galacticChronologyV1.ts`. Les héroïsmes se distinguent par l'année **de l'histoire**, pas le millésime de publication. Les arrivées spatiales et consentements doivent continuer à annoncer la **liste nominative des historiques recrutés qui partiront** avant le saut, en conservant leurs loyautés et adieux. L'héritier ne devient pas automatiquement membre à l'instant de la mort de la source.

Tests nouveaux : `tests/canonical-heroes-v20.test.mjs`, `tests/additional-hero-source-audit-v20.test.mjs`. Tests mis à jour : `tests/companion-residence.test.mjs`, `tests/galactic-chronology-v1.test.mjs`, `tests/temporal-departure-warning-v1.test.mjs`, `tests/historical-legacy-connections-v19.test.mjs`, `tests/acolyte-story-design-v2.test.mjs`, `tests/known-hunter-modular-art-v1.test.mjs`, `tests/acquisition-progression-v1.test.mjs`, `tests/ownership-workshops-v1.test.mjs`.

**Ne pas fusionner tant que le nouveau workflow n'est pas vert**, que les conflits avec `main` ne sont pas résolus et que les nouvelles révisions n'ont pas été vérifiées en navigateur avec une sauvegarde ancienne. Ne pas transformer une fiche `source-only` en héros jouable tant que ses preuves de recrutement n'existent pas.

## 7. Correspondance Excel et bible

Le CSV `docs/gameplay/plan-production-ecosysteme-v1.csv` contient à présent **295 tâches V20 supplémentaires**, divisées entre **14 dossiers d'acteurs**, **84 étapes de loyauté**, **168 pièces 1:1 à produire**, **19 références sources à réconcilier** et **10 chantiers transversaux**. Les cellules des classeurs XLSX natifs n'ont **pas été modifiées** pendant ce travail ; la reconciliation feuille par feuille des bibles reste ouverte.

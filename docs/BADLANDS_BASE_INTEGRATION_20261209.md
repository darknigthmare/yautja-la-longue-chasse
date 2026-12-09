# Badlands dans le jeu de base — intégration du 9 décembre 2026

## Ce qui est effectivement raccordé

La côte jouable appartient à **Yautja Prime**, sous le nom original **Littoral des Strates**, comme branche du **Désert de Verre** existant. Le registre conserve ses dix régions : aucun second désert ni onzième région n’a été créé. La Côte des Léviathans reste son territoire distinct. Genna demeure un autre monde.

Cette livraison réemploie le moteur de chasse du jeu, le véritable inventaire, le registre de mobilité, les sauvegardes et le bestiaire. Elle ne transforme pas les images produites en certification de fidélité 1:1. Géométrie, noms de sentiers, objectifs, réglages physiques et serpent vivant sont des créations du jeu.

## Itinéraires utilisateur

| Contenu | Accès concret | Résultat conservé |
|---|---|---|
| Chasse côtière à pied | Monde natal → seuil « Désert de Verre » → interaction → « Prendre la piste du littoral » | Départ depuis la position confirmée ; briefing de Vek’shan ; chasse ; rapport ; retour au seuil |
| Préparation de la côte | Armurerie de la cité → carte Badlands → ouverture du même briefing | Équipement existant et sélection de modèles ; le raccourci est fermé depuis une armurerie hors du monde natal |
| Sept modèles d’armes | Briefing côtier → « Modèles de l’âge lointain » ; ou galerie préexistante des armes produites | Familles déjà débloquées et capacité d’emport respectées ; modèle choisi sauvegardé |
| Patrouille en skiff | Monde natal → Forges → Comptoir des convois → Registre de mobilité → Moto de clan → « Rejoindre la patrouille du littoral » | Véhicule possédé, énergie, usure, distance, impacts, chargement, retour et reçu |
| Faune côtière | Scanner pendant la chasse, puis enregistrer le rapport → Codex → Écosystèmes planétaires → Observations du Littoral des Strates | Quatre identités possibles ; inconnues masquées jusqu’à identification |
| Campagne filmique Badlands | Mausolée → Grande galerie → masque de Dek / Badlands → « Jouer à Badlands » | Lecteur DLC existant ; ticket de retour du Mausolée et progression DLC distincts |
| Alliance avec le clan de Dek | Clan Ship → Conseil / opérations → onglet « Diplomatie de Genna » (`dek-alliance`) → « Ambassade des Badlands » | Contact, nouvelle preuve de ruche, nouvelle preuve du Leviathan, accord libre ou indépendance |
| Duels inspirés du film | The PIT → combattants Dek, Kwei ou Njohrr ; Dek/Kwei → Caverne ambrée | Système de duel et entraînement du PIT ; aucun recrutement du personnage dans la campagne |

Le départ à pied refuse un chasseur encore en formation, un passage ou retour de village inachevé, un trajet spatial actif, un amarrage au Clan Ship, une chasse suspendue, une opération de sauvegarde non confirmée ou un véhicule/monture encore sorti. Le départ physique au seuil vérifie le lieu réel du chasseur, puis la position sauvegardée appartenant à la campagne.

## Chasse côtière native

`BadlandsNativeHuntV1.tsx` accueille le véritable `HuntCanvas`, avec l’apparence, l’inventaire et l’équipement du joueur. Le parcours comporte des corniches, trois faces escaladables, des abris destructibles, des emplacements de pièges et un bras de mer peu profond. Ses quatre objectifs sont trois scans, six créatures hostiles, la grande proie, puis l’extraction.

Le briefing réemploie **Vek’shan**, pisteur déjà établi au Village des Citernes. Il s’agit d’un message de mission ; aucun doublon de Vek’shan n’est placé sur la côte. Son besoin est concret : les porteurs ont abandonné une portion du rivage après des charges, et il demande d’y relever les traces et de dégager leur passage.

Le rapport écrit ensemble `badlandsNativeV1` et les découvertes du codex. Les nouvelles identités ont été ajoutées à la liste acceptée par le sérialiseur : elles ne disparaissent plus à l’import ou au rechargement. Une même soumission confirmée ne compte pas deux sorties. Le parcours utilise un hôte technique `desert-sandmaw`, mais ne termine pas cette mission de campagne et n’en distribue ni marques, ni honneur, ni trophée.

La sortie à pied n’a pas encore de reprise au milieu du parcours. Elle se termine par extraction, défaite ou abandon depuis la pause, puis enregistrement du rapport. Les écritures refusées restent à confirmer sur le débriefing.

## Armes, équipements et masques

Les sept choix du briefing réemploient les modèles déjà reliés aux familles natives :

| Modèle | Identité persistante | Famille utilisable |
|---|---|---|
| Gantelet d’entraînement à lames dentelées de Dek | `dek-training-wrist-blades` | `wristblades` |
| Combistick asymétrique de Dek | `dek-combistick-badlands` | `combistick` |
| Épée déployée de Dek | `dek-sword-badlands` | `sword` |
| Arc à énergie de Dek | `dek-bow-badlands` | `yautja-bow` |
| Fouet de Dek, référence NECA | `dek-whip-neca` | `whip` |
| Épée-combi de Kwei, référence NECA | `kwei-combi-sword-neca` | `sword` |
| Bouclier à deux ailes de Kwei | `kwei-shield-badlands` | `wrist-shield` |

La préparation du briefing est réservée à l’âge lointain **confirmé par les arrivées spatiales**. Le seuil **2400 est un réglage proposé par La Longue Chasse**, jamais une année canonique de *Badlands*. Les voyages Warp et l’horloge réelle ne l’avancent pas. Une famille non possédée reste verrouillée ; une sélection trop lourde est refusée ; le choix ne crée aucun objet d’inventaire.

Le contrôle des sept modèles est partagé avec le **writer de l’armurerie générale**, afin que cette galerie ne contourne pas l’âge requis. Les sélections anciennes sont conservées lors d’un import : leur historique n’est pas effacé et aucune famille n’est retirée. Le choix ou la nouvelle préparation d’un modèle Badlands requiert néanmoins l’époque correspondante. Les autres modèles et presets d’apparence ne sont pas changés.

Le biomask `dek` et les presets `dek`, `kwei`, `dek-father` existaient déjà dans la personnalisation. Ce sont des représentations du joueur, avec approximations documentées dans `hunterLore.ts`, et non trois PNJ recrutés. Kwei et Njohrr conservent leurs détails et limites propres ; un masque de catalogue ne prouve pas une coque ou un rig certifié.

Le **DLC** possède son propre kit : pliage de l’épée, sélection du style lumineux, grappin avec traction/balancier, lames de poignet détachables, piège énergétique, skiff, scanner et arme organique selon les scènes. Ces commandes ne sont pas toutes devenues des commandes de `HuntCanvas`. Dans le jeu de base, les fonctions restent celles des familles natives et des équipements possédés. Tunique, manteau, équipements organiques exacts, gantelet/grappin Badlands autonome, états cassés et mécanismes propres au film demandent encore des raccords spécifiques lorsque seuls leurs visuels sont catalogués.

## Skiff : conduite réelle et limite du raccord

La nouvelle route `badlands-coast` réemploie la **moto de clan `clan_hoverbike` déjà possédée**. Permis, rang, réserve, réparations, devis et éventuel dû de remorquage restent contrôlés par le système existant. La route ne remet pas le véhicule personnel de Njohrr et ne crée pas une propriété par consultation d’image.

Dans l’âge lointain, sa présentation côtière utilise `prime-skiff.png`, sur le panorama du littoral. La simulation native à pas fixe fait réellement accélérer, tourner et freiner l’engin ; obstacles et convois produisent des collisions. Il faut prendre les balises dans l’ordre, s’arrêter à la deuxième pour charger 25 kg de relevés, passer la troisième, retourner au relais, décharger et remiser. Le trajet complet et son rechargement avec cargaison ont été vérifiés par commandes réelles du contrôleur.

La conduite conserve sa propre reprise durable. La route possède un reçu distinct, sans gratification répétable. Un retour de sécurité conserve les conséquences prévues par le registre existant. Le parcours n’offre pas encore de combat monté, de transition continue entre conduite et chasse à pied, de rig directionnel complet, ni de géométrie filmique mesurée. Son image de véhicule est une variante visuelle côtière du véhicule enregistré.

## Créatures et personnages : couverture exacte

| Identité | DLC existant | Jeu de base : effectif | Ce qui n’est pas livré comme acteur de campagne |
|---|---|---|---|
| Scarabée de Prime | Chaîne de faune / interprétation animée | Petite faune hostile de la chasse, scan et fiche durable | Animation anatomique complète certifiée |
| Scorpion de Prime | Chaîne de faune | Ennemi natif à courte portée, scan et fiche | Rig fidèle avec toutes les articulations |
| Reptile à longues queues | Chaîne de faune | Prédateur natif de la côte, scan et fiche | Toutes les poses et interactions du film |
| Serpent côtier | Expédition originale | Grande proie native, charge annoncée, scan et fiche | Le vivant est explicitement inventé à partir du motif du squelette ; il ne devient pas une espèce canonique confirmée |
| Dek | Personnage joueur de la campagne Predator et de l’expédition | Preset d’apparence ; combattant `user-dek` du PIT ; contact diplomatique du pacte de clan | Compagnon physique possédé, nouveau PNJ errant du Homeworld, jeune apprenti subordonné |
| Thia | Compagne suiveuse ; torse porté puis état réunifié selon chapitre | Membre nommé du clan indépendant dans l’accord diplomatique ; sources visuelles consultables | IA de compagne déployable dans `HuntCanvas`, corps articulé personnalisé du joueur |
| Bud | Compagnon suiveur ; course / poncho selon chapitre | Membre nommé du même pacte ; références fauniques | Monture ou animal adopté offert par la consultation du pacte |
| Tessa | Joueur de la campagne Weyland-Yutani ; adversaire Power Loader dans la campagne Predator | Sources visuelles, chronique du Mausolée | PNJ vivant installé sur le Homeworld, recrutement après sa fin filmique |
| Kwei | Adversaire d’entraînement et scènes du prologue ; équipement et vaisseau | Preset, combattant `user-kwei`, duel de la caverne ambrée, modèles d’armes | Double vivant recruté après sa mort ; l’idée de mémoire future reste un projet |
| Njohrr | Adversaire scripté puis boss de fin | Preset `dek-father`, combattant `user-njohrr`, références du skiff et du piège | PNJ historique ressuscité ou propriétaire automatiquement dépouillé de son véhicule |

Le pacte **déjà implémenté** de Dek exige un contact au Conseil, puis une nouvelle chasse `fungal-hivemind` après ce contact, puis une nouvelle chasse `ocean-leviathan` après la première preuve. Ses étapes et preuves sont sauvegardées dans `clanShipOperations.dekAllianceV1`. Une alliance ou un accord d’indépendance ne transforme ni Dek, ni Thia, ni Bud en possession du joueur.

Les créatures de Genna — Kalisk, Bone Bison, Luna Bug et autres — restent dans leur contexte DLC, leurs catalogues ou leurs systèmes déjà spécifiques. Elles ne sont pas distribuées aléatoirement sur la côte de Prime. Les vingt Amengi destinés aux deux nouvelles séries de missions sont suivis dans leur bible et catalogue propres ; cette intégration côtière ne les ajoute pas aux tables génériques de combat.

## Vérification et statut de production

- **159 tests ciblés passent** : 10 nouveaux tests d’intégration Badlands, 97 de mobilité, 9 de journal régional, 26 de sélection d’arsenal/réconciliation sociale, 14 d’écologie et 3 contrôles exhaustifs supplémentaires d’arsenal/rendu. Ces derniers vérifient les 230 modèles, dont 62 visuels modulaires et leurs 228 images de composants. Le chargeur isolé du test écologique a été adapté pour charger la vraie faune Badlands ; les huit anciens mondes gardent leurs tables historiques.
- La fixture navigateur compile les véritables HomeworldHub, HuntCanvas, BadlandsNativeHuntV1 et MobilityGarage. Elle emploie une campagne de test et n’est pas une preuve du parcours complet dans GameClient.
- **Les quatre recettes navigateur passent** : interaction physique au seuil du Désert de Verre, briefing et retour à la même position ; départ dans HuntCanvas, mouvement au clavier, abandon, débriefing et enregistrement durable d’une tentative ; départ du skiff possédé, conduite, usure/réserve et écritures ; briefing mobile à 390 × 844 sans débordement horizontal et avec départ accessible. Le rapport final contient zéro erreur de page et zéro ressource manquante. Rapport et captures : `production/qa/evidence/badlands-base-integration-v1-20261209/`. Cette recette ne valide pas une victoire complète dans la chasse au navigateur ; la structure des objectifs, les reçus de réussite et le trajet complet de mobilité sont couverts par les tests de systèmes.
- Le contrôle TypeScript général n’est pas déclaré réussi : l’environnement initial manque des déclarations React/Node. Les manifests historiques requis par le bundle ont été restaurés à l’identique depuis Git dans le checkout clairsemé.
- Les illustrations générées restent **en attente de validation artistique**. Une image chargée, une sélection persistante et une attaque fonctionnelle ne prouvent pas séparément une fidélité visuelle 1:1.

Composition exacte des tests :

| Groupe | Fichiers | Nombre passant |
|---|---|---:|
| Intégration Badlands | `tests/badlands-base-integration-v1.test.mjs` | 10 |
| Mobilité | `tests/mobility-core.test.mjs`, `tests/mobility-hardening.test.mjs`, `tests/mobility-forge-delivery.test.mjs` | 97 |
| Journal régional | `tests/homeworld-region-hunt-save-v1.test.mjs` | 9 |
| Arsenal et sauvegardes sociales | `tests/produced-arsenal-save.test.mjs`, `tests/save-social-reconciliation.test.mjs` | 26 |
| Écologie | `tests/ecology-encounter-v8.test.mjs`, `tests/ecology-v8.test.mjs` | 14 |
| Exhaustivité arsenal / rendu | `tests/produced-arsenal.test.mjs`, `tests/produced-arsenal-render.test.mjs`, filtrés par `all models equip\u007clocked families\u007ceach equipped model` | 3 |

La recette de navigateur reproductible est `QA_CHROMIUM=/tmp/chromium node scripts/qa-badlands-base-integration-v1.mjs`. Elle sert les ressources réelles du dépôt ; les fichiers omis par le checkout clairsemé sont lus à l’identique depuis leurs objets Git.

## Sources et modules de référence

La séparation Prime/Genna et la direction du désert côtier s’appuient sur [The Yard — Designing Yautja Prime](https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/). Le caractère futuriste des armes s’appuie sur [Wētā Workshop Design Studio — Yautja Weapons](https://wetaworkshopdesignstudio.artstation.com/projects/rlxRPa). Le nom des statues **Amengi** vient de la parole du réalisateur ; il ne faut pas déduire « statues yautja » du seul terme « colonie » employé pour le décor.

Modules principaux : `badlandsBaseIntegrationV1.ts`, `badlandsEquipmentEraV1.ts`, `badlandsNativeHuntV1.ts`, `badlandsNativeProgressV1.ts`, `mobility/badlandsCoastalSkiffV1.ts`, `mobility/course.ts`, `mobility/ledger.ts`, `GameClient.tsx`, `HomeworldHub.tsx`, `BadlandsNativeHuntV1.tsx`, `producedArsenal.ts`, `ProducedArsenalSection.tsx`, `MobilityGarage.tsx`, `MobilityDrivingYard.tsx`, `EnemyBestiaryV8.tsx` et `save.ts`. Couverture historique : `dekClanAllianceV1.ts`, `ClanShipOperationsPanel.tsx`, `mausoleum.ts`, `Mausoleum.tsx`, `hunterLore.ts`, `pitCharacterStages.ts` et `pitBadlandsArenaV1.ts`. Rôles DLC : `runtime/roles.js`, `v0.2.0/src/core.js` et les scènes de la campagne.

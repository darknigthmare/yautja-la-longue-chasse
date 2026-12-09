# Réserve — validation des captures et du largage V2

**État du 9 décembre 2026 : 91 tests distincts, recette navigateur intégrée et comparaison historique contre la nouvelle base réussis. Les résultats CI sont attribués au head publié dans la description de la PR.**

Le livrable raccorde des prises individuelles réellement jouées à la stase Réserve, puis à leur déploiement et à leur recapture. Il ajoute une séquence de largage qui représente les prises, soutiens, paquetage et joueur du manifeste sauvegardé. Le catalogue partagé contient **755 profils** ; **528** peuvent ouvrir une nouvelle approche sous leurs conditions, **227** restent fermés. Neuf sources Endgame admissibles sont gérées séparément.

Les trois passages locaux de la version intégrée réussissent **91 tests distincts** : **24** catalogue/panneau, **31** Endgame/configuration/déploiement et **36** source physique/équipement/admission/GameClient. La boucle native monte et restaure les **528 profils ouvrables** ; des captures représentatives, dont l’Amengi `AME-P01`, sont effectivement jouées. Les anciens passages et les rejeux des mêmes cas ne sont pas additionnés à ces 91 cas.

La sixième recette navigateur est réussie sur **deux scénarios desktop/mobile**, avec **39 contrôles**, **12 captures d’écran**, **aucune erreur de page** et **aucune ressource demandée manquante**. Elle s’est exécutée sur `fcd8b98ac0a83e584131f70265d0875e2ffb2bd9`, de **19:15:32 à 19:17:17, heure de Paris**, avec Chromium 158.0.8127.0. Les détails et limites figurent en section 8 ; il ne s’agit pas d’une capture complète de chaque profil du catalogue.

Ce nouveau rapport accompagne l’[audit de couverture V2](reserve-capture-coverage-v2-20261209.md). Il ne réécrit pas les preuves V1 ni leurs dates. PR 300 a été fusionnée extérieurement à ces travaux le **9 décembre 2026 à 18:15:22, heure de Paris** — 17:15:22 UTC. Le raccord V2 a été reporté sur l’intégration `5ea6c7ac5ab75a9f8e260f8630662b085b685aa6`, d’abord par `3f5764e5f`, puis par `fcd8b98ac0a83e584131f70265d0875e2ffb2bd9`, version de référence de cette consolidation.

La nouvelle comparaison historique contre `5ea6c7ac` réussit elle aussi : **12 027 instantanés et 11 984 ticks identiques sur 33 parcours**, avec `current: fcd8b98ac…` et `comparesWorkingTree: true`. Le passage antérieur contre `d7ab09c04c22a2e1a3186a1b529260147e220ff1` reste conservé séparément. La CI du head publié reste à compléter par le responsable des vérifications ; aucun succès global de TypeScript, de lint ou des suites partagées n’est anticipé.

## 1. Couverture et admissibilité

### Décomptes de définitions

| Politique du catalogue partagé | Profils | Portée |
| --- | ---: | --- |
| `eligible` | 522 | Une occurrence répétable, non protégée et réellement jouée reste requise |
| `requires-combat-proof` | 6 | Le même acteur doit aussi fournir un témoin réel d’hostilité |
| `excluded` | 227 | Aucune nouvelle expédition de capture n’est ouverte |
| **Total partagé** | **755** | **528 profils sélectionnables selon leurs conditions** |

| Nature des 528 profils sélectionnables | Profils |
| --- | ---: |
| Animaux — `animal` | 330 |
| Flores — `flora` | 58 |
| Humains — `human` | 66 |
| Synthétiques — `synthetic` | 19 |
| Yautjas — `yautja` | 49 |
| Aliens conscients — `alien` | 6 |
| **Total** | **528** |

Les **neuf profils Endgame** s’ajoutent à ce périmètre dans leur propre table. Les nombres décrivent des définitions par source : deux variantes d’une espèce provenant de moteurs différents gardent deux références de provenance. Ils ne représentent ni autant d’espèces distinctes, ni une capture complète jouée pour chaque profil.

Les **quatorze familles** du catalogue partagé sont les rosters HuntCanvas V8, V7 et historiques, Homeworld Life V229 et chasse V242, quatre familles The Isles, unités et faune RTS, anciennes Réserves, quatre nouveaux rôles génériques issus de leurs moteurs, et les Amengi natifs. Les 160 personnes nommées des anciennes Réserves restent fermées avec la raison « Identité de scénario, répétabilité non établie. » Elles ne sont pas déclarées arbitrairement uniques canoniques et ne sont pas clonées sous leurs noms pour ouvrir une capture.

La définition et la politique sont portées par [reserveCaptureCatalogueV2.ts](../../app/game/systems/reserveCaptureCatalogueV2.ts), [reserveCaptureExtendedSourcesV2.ts](../../app/game/systems/reserveCaptureExtendedSourcesV2.ts) et le nouveau helper [reserveCaptureAmengiSourcesV2.ts](../../app/game/systems/reserveCaptureAmengiSourcesV2.ts). Les inventaires exacts, origines et exceptions figurent dans l’audit de couverture.

L’ajout Amengi comprend vingt définitions : `AME-P01` à `AME-P06` sont six rôles hostiles effectivement répétés, ouvrables seulement dans une **nouvelle rencontre du présent hors quête**. `AME-P07` et `AME-P09` sont des interlocuteurs neutres ; `AME-P08` et `AME-P10` des boss nommés dont la défaite appartient au parcours ; `AME-I01` à `AME-I10` des acteurs de mémoire sans extraction physique dans le présent. Ces quatorze profils restent fermés. Les proxies techniques humains/yautja du moteur ne changent pas leur biologie : tous conservent `bodyKind: 'alien'`, et les six admissibles exigent un statut combattant vérifié.

### Protection de l’occurrence

Un profil admissible ne suffit pas. La preuve désigne une occurrence avec source, définition, acteur, run, génération, lieu canonique et rôle. `repeatable` doit être vrai ; `unique`, `questBlocking`, `mandatoryDeath`, `rescueSubject`, `noncombatant`, `allied` et `simulated` doivent être explicitement faux. Un champ absent, une source inconnue ou un nom ressemblant à une espèce connue n’ouvrent aucun droit.

Les six professions humaines ambiguës exigent une attaque constatée provenant de cet acteur. Le catalogue n’autorise pas à provoquer un civil pour le rendre capturable. Les personnages à secourir, alliés, patients, témoins, boss nommés et occurrences de mort obligatoire conservent leurs contrats d’origine. Une capture ne compte pas comme un meurtre pour satisfaire un objectif de quête.

Les petites faunes inoffensives sont incluses. Leurs dégâts nuls et leur fuite restent natifs : filet, sécurisation et embarquement suffisent, sans blessure imposée. Les synthétiques et flores sont neutralisés et embarqués **intacts en confinement** ; leurs libellés ne prétendent pas qu’il s’agit de corps biologiques.

## 2. Source jouée et portée des adaptateurs

### Nouvelles approches physiques

[huntCaptureV2.ts](../../app/game/systems/huntCaptureV2.ts) et [reserveCaptureExpeditionV2.ts](../../app/game/systems/reserveCaptureExpeditionV2.ts) construisent une nouvelle occurrence dans HuntCanvas. La configuration choisit un profil audité et une origine canonique ; elle produit un acteur avec les statistiques et la représentation natives déclarées. Le terrain utilise une approche explicitement dérivée d’un modèle existant. Ce transfert ne prétend pas transporter la carte 3D de The Isles, la bataille RTS ou l’acteur d’une quête dans le moteur 2D.

Les vagues historiques, boss, récompenses et progression de la mission modèle sont retirés de cette approche. Son objectif est le retour. Le règlement ne crédite aucune complétion de cette mission, aucun trophée ou honneur de meurtre emprunté au modèle.

Le chemin joué est le suivant : utilisation du lance-filet réellement possédé, vol de son projectile natif, collision effective avec l’acteur identifié, sécurisation à portée avant expiration, retour du chasseur avec cette même prise, puis embarquement et départ complet du vaisseau. **Le tir seul ne crée aucun témoin de contention.** Le projectile conserve son `captureEffectIdV2` payé pendant son vol et sa reprise ; le témoin n’est enregistré qu’à la collision native introduite par l’intégration `5ea6c7ac`. Il conserve les ticks, la santé, la portée, la contention et la phase d’extraction. Le checkpoint lie `netgun:N` à la séquence de l’arsenal, à une charge dépensée et à `restrainedUntil` sur ce corps. Une étiquette terminale sans cette scène et son départ ne vaut pas capture.

Le requin possède un vrai volume d’eau dans l’approche et un traitement aquatique ; les oiseaux conservent leur vol. Les vitesses The Isles restent documentées en mètres par seconde, avec une projection explicite de 60 unités de monde par mètre. Les tests représentatifs observent ces déplacements pendant la simulation ; les seuls attributs du catalogue ne sont pas présentés comme une démonstration de locomotion.

### Sources Endgame

Les neuf sources Endgame passent par les gestes et indices du duel existant. Leur preuve rejoue la capture, la décision d’épargne et l’embarquement. Ce circuit reste distinct de la rencontre physique continue de HuntCanvas.

Les huit captures endémiques disponibles après mission ouvrent une nouvelle rencontre avec leur faune propre. Elles ne convertissent pas le boss ou personnage vaincu en captif : une mission de Bad Blood peut ouvrir une salamandre, sans déplacer l’identité du boss. Le civil Endgame est explicitement exclu ; le mercenaire armé générique est admissible.

Les preuves V1 Cryostalker restent lisibles et leur compteur permanent n’est ni remis à zéro ni réinterprété. Le nouveau contrat Endgame ajoute les métadonnées canoniques de source, espèce et origine sans faire des anciennes soutes ou compteurs un registre de prises individuelles. Voir [endgameCaptureSourcesV2.ts](../../app/game/systems/endgameCaptureSourcesV2.ts) et les tests [Endgame V2](../../tests/endgame-capture-intake-v2.test.mjs).

### Ce que vérifie la boucle de toutes les définitions

Le test de couverture parcourt les **755 profils**. Chaque profil fermé doit refuser la configuration ; chaque profil sélectionnable doit fournir une configuration canonique relisible, une origine valide et une scène de nouvelle approche acceptée par le validateur de terrain. Il vérifie aussi l’absence de vagues et de récompenses historiques, l’objectif d’extraction et les ancrages de départ/retour.

Cette première boucle couvre les factories de configuration et de scène. Un cas supplémentaire instancie les **528 profils ouvrables dans le véritable `makeGameState`**, sérialise chacun, le fait passer par le validateur de campagne et le décodeur natif partagé, puis le restaure avec `restoreCheckpoint(..., "resume")`. Identité, corps, statistiques, position terrestre/aérienne/aquatique, cerveau et charges sont conservés au retour exact. Le test ne lance pas 528 cycles de capture et ne crée aucun reçu ; la campagne reste inchangée. Les parcours physiques ci-dessous pilotent les représentants retenus dans le véritable moteur. La couverture de configuration se trouve dans [hunt-capture-v2.test.mjs](../../tests/hunt-capture-v2.test.mjs), la boucle native dans [reserve-capture-expedition-v2.test.mjs](../../tests/reserve-capture-expedition-v2.test.mjs) et le harnais dans [reserve-capture-runtime-v2.mjs](../../tests/helpers/reserve-capture-runtime-v2.mjs).

## 3. Identité, lots et admission atomique

### Deux compteurs aux fonctions distinctes

Le registre de capture physique distingue le **lot de départ** `sourceBatch` et la **séquence de prises réussies** `sequence`.

| Exemple | `sourceBatch` | `sequence` du reçu | Identité |
| --- | ---: | ---: | --- |
| Première sortie terminée sans prise | 1 | Aucun reçu | Le lot 1 est fermé définitivement |
| Sortie suivante réussie | 2 | 1 | `capture:field:<owner>:2` |

Une sortie contient un acteur capturable. Son identité découle du propriétaire et du lot : `capture:field:${ownerCreatedAt}:${sourceBatch}`. Le compteur `sequence` dénombre seulement les prises effectivement émises ; il ne renomme pas l’acteur lorsqu’une précédente sortie a échoué. Les trous d’identifiant sont donc attendus et utiles.

Les fermetures de lots sont permanentes. L’élagage d’un rapport, le retrait d’un captif du stock ou l’archivage d’une ancienne sortie ne rouvrent pas le départ correspondant. Le registre contrôle les identifiants, les séquences et la combinaison run/acteur/génération sur l’union des prises en attente et des captifs déjà acquis. Le dernier retour conservé lie encore le profil de sa prise après admission.

### Du retour à la stase

La session source passe par `active`, `terminal`, puis `settled`. Un retour terminal conserve encore son checkpoint et son rapport : le règlement ferme le lot et met l’éventuel reçu en attente. L’admission en stase est une commande distincte qui consomme exactement ce reçu et crée exactement ce captif dans la même proposition de sauvegarde.

Le writer refuse les demi-admissions, commandes périmées, propriétaires étrangers, changements de profil et restaurations d’un reçu déjà consommé. Si la stase est pleine, la prise reste dans son état de retour ou de transit confirmé ; aucune place fictive n’est créée. Le déploiement utilise son identité acquise. Une recapture dans la Réserve augmente l’historique de ce même captif et ne crée pas une nouvelle prise source.

Les transactions sont dans [reserveCaptureIntakeV2.ts](../../app/game/systems/reserveCaptureIntakeV2.ts), le domaine [reserveHuntIntakeV1.ts](../../app/game/systems/reserveHuntIntakeV1.ts) et les frontières de [save.ts](../../app/game/save.ts). Les règles de marché ne remplacent pas une provenance jouée : les profils de source ne deviennent pas des achats par simple identifiant importé.

## 4. Sauvegarde, reprise et propriétaire physique

La proposition complète et la commande complète sont retenues en cas de quota ou d’échec de confirmation. `reconcileSaveWrite` peut confirmer l’écriture déjà effectuée sans nouveau départ, nouvelle facture ou second captif. Le bouton de reprise soumet cette même proposition ; une autre action ne peut pas la remplacer pendant qu’elle attend sa confirmation.

Le wrapper de scène fixe son bootstrap au montage : nouveau checkpoint ne signifie pas nouveau corps, nouvelle mission ou réinitialisation de la rencontre. Une vraie reprise remonte le checkpoint confirmé. L’export du checkpoint, le writer et la reprise de HuntCanvas partagent [huntCaptureCheckpointCodecV2.ts](../../app/game/systems/huntCaptureCheckpointCodecV2.ts), qui conserve les validations natives complètes, dont `nextCheckpointIndex` et les structures du joueur, de l’arsenal et des acteurs.

Tant que la session possède la scène, le writer conserve le corps médical, le paquetage, l’inventaire, la personnalisation, le départ et les états physiques concurrents. Les préférences sonores, d’accessibilité et d’affichage restent séparées de cette propriété. Les changements de préférences que le wrapper fixe au montage ne sont pas revendiqués comme une reconfiguration immédiate d’une scène déjà montée.

La dernière relecture a ajouté au garde commun les propriétaires déjà protégés par GameClient : Berceau en `active`/`suspended`, véhicule `mobilityV1.active` et premier voyage interstellaire V173 en `travel`/`approach`/`quay`. Elle n’interdit pas ses phases `plan`, `hangar` ou `returned`. Les secours sont déjà couverts par leurs invariants de trajet V159 et d’amarrage ; un historique clôturé ne reçoit aucune interdiction supplémentaire. Le reçu réel V161 est requis à l’import actif ou terminal, afin qu’une archive acceptée puisse encore monter sa scène de retour.

Le report sur `5ea6c7ac` ajoute les nouveaux propriétaires déjà présents dans `GameClient.go` : `amengiCampaignV1.activeRun`, `lifePathsV1.active`, `apprenticeMentorshipV2.active` et `badBloodPredationV2.active`. Ils sont vérifiés directement au départ et à l’import, puis leurs journaux sont conservés pendant la sortie. Ils peuvent posséder une scène sans trajet spatial actif. Les historiques inactifs ne créent pas de blocage. Une prise sécurisée exige également la phase `extraction` et la retraite native effectivement ordonnée ; un checkpoint ne peut pas conserver la prise tout en réouvrant une autre phase de chasse.

Les nouveaux équipements natifs passent par le même décodeur : munitions, projectile-filet, brûlure, dispositifs sonores et détecteurs. Un test joue le lancer puis la récupération d’un détecteur payé : son registre natif rembourse une charge une seule fois, sans réinitialiser son délai ni permettre de restaurer simultanément l’objet récupéré et sa charge. Ces deux cas d’équipement sont conservés dans [reserve-capture-native-equipment-v2.test.mjs](../../tests/reserve-capture-native-equipment-v2.test.mjs).

Le wrapper fixe également au montage les clips sonores disponibles et le profil de mimétisme. Le changement de programme conserve le writer et le reçu natifs ; une commande de capture réconcilie d’abord une programmation déjà acceptée, puis effectue sa propre écriture. Un candidat de capture non confirmé bloque une programmation concurrente. Cinq nouveaux cas GameClient vérifient ce raccord, les refus et les reprises exactes. Seul un véritable remontage reçoit le nouveau bootstrap confirmé ; aucune mise à jour de sauvegarde ne redémarre la scène courante.

## 5. Cinématique issue du manifeste de déploiement

### Les corps et le paquetage du départ

[reserveHuntDeploymentV1.ts](../../app/game/systems/reserveHuntDeploymentV1.ts) fige le manifeste au lancement avec l’option `airdrop-v1`. Il comprend les prises venant effectivement de la stase, les soutiens présents, une caisse représentant le paquetage existant et le joueur. La faune déjà sauvage n’est pas ajoutée artificiellement à la cargaison. La caisse ne crédite aucun second inventaire.

Chaque entrée conserve son identifiant, sa scène, ses coordonnées de réception, son transport et les ticks de lâcher, ouverture/freinage, réception et disponibilité. La simulation et [ReserveHuntDeploymentSceneV1.tsx](../../app/game/ReserveHuntDeploymentSceneV1.tsx) lisent ces mêmes données. L’animation montre les prises, leur avance éventuelle, la caisse, les soutiens puis la réception du joueur avec son corps et ses restrictions de paquetage.

Les transports utilisent leurs étapes distinctes : chute libre, voile ouverte ou capsule freinée, contact au sol et mise en place. Après réception, le suivi des prises utilise leurs positions vivantes. La caméra rejoint ensuite celle du terrain ; aucun nouveau run n’est créé à la fin de la séquence.

### Horloge, saut et accessibilité

La chronologie Réserve découle de `snapshot.tick` à 30 ticks par seconde. Elle ne dépend pas d’un délai mural indépendant du monde. Les options d’avance de 0, 15 et 60 secondes sont vérifiées : l’avance commence après la disponibilité des prises et avant la dépose du paquetage.

`deployment-skip` fait avancer la simulation par les mêmes ticks sans commande de combat jusqu’à la fin du largage. Il ne téléporte pas les acteurs vers une image finale inventée. Le test compare le résultat au rejeu normal et vérifie que son retry après quota ou confirmation perdue ne facture pas deux fois le départ.

Les commandes de combat, déplacement et secours maintenues pendant la descente ne peuvent modifier cette phase ou son tick de transfert au jeu. Pause et reprise conservent le même manifeste. Le mode de mouvements réduits conserve les identités et la chronologie ; il adapte la présentation. Le SSR vérifie cette représentation déterministe, mais ne remplace pas l’examen de la séquence dans un navigateur.

Les sorties historiques sans cette option gardent leurs propres règles d’insertion. Le payload versionné est recalculé depuis le roster, le paquetage et les ancrages canoniques lors de sa validation : modifier une caisse, une identité, une position ou l’horloge ne produit pas un nouveau manifeste accepté.

## 6. Arts natifs et projections déclarées

Les profils conservent les chemins d’images et cadrages natifs disponibles. Les atlas V8/V7 restent leurs propres sources ; les sprites partagés historiquement restent signalés comme partagés. Le Bad Blood Homeworld utilise la vraie frame idle V74 dans une source de 1536 × 1024, cadrée sur `[173,10,200,502]`. Les unités RTS utilisent le vrai rectangle de leur frame native. La planche entière n’est pas étirée pour représenter un individu.

Lorsque le moteur source rend une forme procédurale, le transfert reprend explicitement cette forme, avec `nativeVisual` et `artGap`. Les références de modèles The Isles conservent leur provenance `nativeModel`, mais leur présence ne signifie pas que le modèle GLB est rendu dans HuntCanvas ou dans la Réserve. Les projections 2D reprennent les volumes de secours déclarés ; elles ne sont pas une restitution artistique certifiée de chaque maillage.

Les Amengi conservent leurs vingt WebP natifs et les bounds sélectionnés par `spriteForRole` : calibrage de production prioritaire lorsqu’il existe, sinon bounds runtime remis à l’échelle. Le cadrage préserve leur corps propre, sans lui substituer l’image du proxy de combat. Les poses d’attaque limitées de la campagne ne sont pas présentées comme un rig universel ni comme des capacités entièrement transférées.

Les portraits procéduraux sont des SVG contrôlés de formes natives, sans nouveau portrait d’espèce inventé. Le joueur et les soutiens du largage réutilisent leurs vrais rigs et arts. Les tests de cadrage, d’identité, de pose et de pied au sol sont des vérifications techniques. **Ils ne constituent pas une validation graphique humaine, une revue artistique des 755 profils ou une preuve de fidélité de tous les modèles GLB.**

## 7. Preuves locales disponibles

### Tests distincts et portée

Les journaux intégrés se terminent tous sans échec, annulation ni saut : [catalogue/panneau — 24/24](../qa/reserve-capture-v2-20261209/validation/integrated-catalogue-panel-tests.log), [sources/déploiement — 31/31](../qa/reserve-capture-v2-20261209/validation/integrated-source-deployment-tests.log) et [source physique/équipement/writer — 36/36](../qa/reserve-capture-v2-20261209/validation/integrated-physical-writer-tests.log). Ils totalisent **91 tests distincts**. Le lint ciblé des sources a terminé en succès, avec un [journal sans diagnostic](../qa/reserve-capture-v2-20261209/validation/integrated-source-lint.log) ; ce passage exclut les gros fichiers GameClient et HuntCanvas, réservés à la CI.

| Suite | Tests distincts intégrés | Preuve principale |
| --- | ---: | --- |
| [Endgame capture V2](../../tests/endgame-capture-intake-v2.test.mjs) | 8 | Neuf sources jouées, droits de mission, exclusions, compatibilité V1 et rejets de preuves altérées |
| [Admission Endgame V2](../../tests/reserve-hunt-intake-v2.test.mjs) | 2 | Neuf prises vers leur propre espèce/origine et rendu de leurs vraies sources |
| [Configuration et témoin HuntCanvas](../../tests/hunt-capture-v2.test.mjs) | 6 | Toutes les configurations/scènes, unités natives, identité, filet et hostilité |
| [Session d’expédition](../../tests/reserve-capture-expedition-v2.test.mjs) | 11 | Montage/reprise exacte des 528 profils, captures physiques, retour, checkpoint natif, import, propriétaires de scène, lots vides et conséquences médicales |
| [Catalogue et politique](../../tests/reserve-capture-catalogue-v2.test.mjs) | 19 | 755 définitions, valeurs natives, arts, exclusions et vingt profils Amengi confrontés à leur vrai factory |
| [Panneau d’expédition](../../tests/reserve-capture-panel-renderer-v2.test.mjs) | 5 | Quatorze familles, départ fermé sans prérequis, profils protégés, art natif, confinement et Amengi biologiques |
| [Déploiement](../../tests/reserve-hunt-deployment-v1.test.mjs) | 7 | Manifeste, phases, saut déterministe, commandes, imports, quatre mondes et retry |
| [Rendu du déploiement](../../tests/reserve-hunt-deployment-renderer-v1.test.mjs) | 8 | Individus, transports, réception, rig, mouvements réduits et crop V74 |
| [Équipements natifs intégrés](../../tests/reserve-capture-native-equipment-v2.test.mjs) | 2 | Détecteur réellement lancé/récupéré, remboursement unique, projectile-filet payé et contention seulement à la collision |
| [Admission physique V2](../../tests/reserve-capture-intake-v2.test.mjs) | 8 | Retour → reçu → stase → recapture, Amengi P01 joué, capacité, atomicité et imports protégés |
| [Callbacks GameClient V2](../../tests/game-client-reserve-capture-v2.test.mjs) | 15 | Commandes retenues, quota/readback, navigation, suspension et cinq nouveaux cas de programme de mimétisme |
| **Total intégré** | **91** | **24 + 31 + 36 ; aucun rejeu ni ancien passage additionné** |

Les anciens passages 61/61 et 18/18, puis le cas de montage/reprise qui portait le lot précédent à 80 tests, restent conservés dans l’historique. Ils ne s’ajoutent pas aux 91 cas de la version intégrée. Les rejeux des gardes et du harnais de menu ne créent pas non plus de tests nouveaux dans ce total.

### Captures physiques représentatives

| Profil réellement joué | Ce que le parcours examine |
| --- | --- |
| `oseris-iv--amber-jaw-stalker` | Filet natif, sécurisation, cinq phases du vaisseau, admission, déploiement puis recapture du même identifiant |
| `oseris-iv--vey-jungle-marine` | Corps humain générique et provenance conservée jusqu’à la stase |
| `cinder-12--bad-blood-netmaster` | Yautja hostile admissible et identité de source conservée |
| Amengi `AME-P01` | Nouvelle occurrence hostile du présent, corps Amengi `alien`, filet réel et même provenance jusqu’à l’admission |
| `common--weyland-security-synth` | Confinement intact d’un synthétique, avec sa propre définition |
| `oseris-iv--carnivore-vine` | Flore offensive, propre corps et libellé de confinement intact |
| The Isles `mouton` | Faune inoffensive, dégâts nuls et capture sans attaque inventée |
| The Isles `requin` | Déplacement dans un vrai volume d’eau et même acteur jusqu’au transport |
| The Isles `aigle` | Vol observé, dégâts nuls et vitesse projetée native |
| The Isles `rhinoceros`, parcours d’échec | Résolveur natif de dégâts, second souffle et conséquences médicales/usure ; aucune capture réussie revendiquée pour cet échec |

Les neuf sources Endgame ont, séparément, leurs actions de capture effectivement rejouées et leur admission vérifiée. Ces parcours ne constituent pas une campagne intégrale jouée depuis la naissance du personnage. Le rang, certaines chasses antérieures et la possession du lance-filet sont des **prérequis de fixture déclarés**. La fondation de clan et l’acquisition du vaisseau personnel utilisent leurs vrais reducers ; la capture physique, la contention, la sécurisation et le retour utilisent les entrées du moteur natif. Aucun déplacement de corps, santé, filet, reçu ou compteur de prise n’est injecté par le pilote de ces parcours réussis.

Le harnais GameClient extrait les vrais callbacks et la logique de suivi des écritures. Il conserve les refs entre les rendus simulés et les primitives du rendu courant. Son port asynchrone de slot IndexedDB est contrôlé et déclaré. Il ne prétend pas monter le composant complet dans React ni valider tout le stockage d’archives navigateur.

### Comparaisons historiques, avec attribution séparée

La [comparaison intégrée](../qa/reserve-capture-v2-20261209/validation/integrated-legacy-comparison.json), accompagnée de son [journal](../qa/reserve-capture-v2-20261209/validation/integrated-legacy-comparison.log), porte sur la base `5ea6c7ac5ab75a9f8e260f8630662b085b685aa6` et le courant `fcd8b98ac0a83e584131f70265d0875e2ffb2bd9`. Elle indique `pass: true`, `comparesWorkingTree: true`, **33 parcours**, **12 027 instantanés** et **11 984 ticks effectifs**, tous identiques. Elle s’est exécutée le **9 décembre 2026 de 19:18:20 à 19:19:03, heure de Paris** — 18:18:20.673–18:19:03.884 UTC dans le JSON.

Le [passage antérieur](../qa/reserve-capture-v2-20261209/validation/legacy-comparison.json) contre `d7ab09c04c22a2e1a3186a1b529260147e220ff1` est conservé avec son [journal](../qa/reserve-capture-v2-20261209/validation/legacy-comparison.log). Il avait les mêmes décomptes, de **17:46:03 à 17:46:45, heure de Paris** — 16:46:03.060–16:46:45.803 UTC. Son champ `current` porte également l’ancien HEAD, mais `comparesWorkingTree: true` indique que les modifications de travail étaient exécutées ; cette égalité de noms de commit ne signifie pas deux arbres identiques.

Les deux passages utilisent le même harnais, SHA-256 `dac6c28a4d26c6c3e1a50bee8bd7aa395b264d8c32767fbb86cb6d9c14e20f5d`. Chaque JSON conserve ses propres empreintes de sources. Le nouveau passage n’écrase pas l’ancien et ne lui attribue pas rétroactivement les changements Amengi ou d’équipement.

La conclusion reste bornée aux 33 trajectoires historiques, y compris les parcours canopée et continuation demandés. Elle ne démontre ni l’équivalence de tous les états possibles, ni la qualité visuelle de la nouvelle arrivée.

### Journaux et premiers diagnostics

Les journaux de travail de `outputs/reserve-capture-v2-validation-20261209/` sont conservés dans `docs/qa/reserve-capture-v2-20261209/validation/`. Les rapports, reçus, checkpoints et images de chaque tentative navigateur sont conservés dans leurs propres dossiers `browser-attempt1` à `browser-attempt6`. Les 52 fichiers historiques copiés avant la sixième recette restent distincts des nouvelles preuves intégrées.

| Preuve conservée | Résultat et attribution |
| --- | --- |
| [Premier lot source/catalogue/déploiement](../qa/reserve-capture-v2-20261209/validation/source-catalogue-deployment-tests.log) | 61/61 réussi avant le report sur la nouvelle intégration |
| [Premier lot admission/GameClient](../qa/reserve-capture-v2-20261209/validation/intake-gameclient-tests.log) | 18/18 réussi sur ce même lot antérieur |
| [Premier diagnostic source](../qa/reserve-capture-v2-20261209/validation/source-tests.log) | 15/16 ; défaut réel de références de waypoints canopée, corrigé avant le passage 61/61 |
| [Suites partagées antérieures](../qa/reserve-capture-v2-20261209/validation/shared-callback-tests.log) et [rejeu du menu](../qa/reserve-capture-v2-20261209/validation/campaign-menu-replay.log) | 280/282, puis 5/5 dans le fichier corrigé ; deux contextes legacy sans `saveRef`, corrigés seulement dans le harnais sans retirer d’assertion |
| [Lint des nouveaux modules](../qa/reserve-capture-v2-20261209/validation/new-modules-lint.log), [lint des tests](../qa/reserve-capture-v2-20261209/validation/final-new-tests-lint.log) | Journaux antérieurs conservés ; ils ne valent pas lint global du head intégré |
| [Rejeu des gardes source](../qa/reserve-capture-v2-20261209/validation/source-guards-replay.log) | 10/10 après les gardes initiales de scène et de reçu V161 |
| [Premier montage de tous les profils](../qa/reserve-capture-v2-20261209/validation/native-bootstrap-all-profiles.log) et [rejeu](../qa/reserve-capture-v2-20261209/validation/native-bootstrap-all-profiles-replay.log) | Assertion de harnais confondant insertion native et run de capture corrigée, puis 1/1 pour les 522 profils alors ouvrables ; la version intégrée étend ce cas aux 528 profils |
| [Catalogue/panneau intégrés](../qa/reserve-capture-v2-20261209/validation/integrated-catalogue-panel-tests.log) | 24/24, dont les vingt profils Amengi et leur catégorie biologique |
| [Sources/déploiement intégrés](../qa/reserve-capture-v2-20261209/validation/integrated-source-deployment-tests.log) | 31/31 |
| [Physique/équipement/writer intégrés](../qa/reserve-capture-v2-20261209/validation/integrated-physical-writer-tests.log) | 36/36, dont les 528 montages/reprises, la vraie capture Amengi et les cinq cas de mimétisme |
| [Lint ciblé intégré](../qa/reserve-capture-v2-20261209/validation/integrated-source-lint.log) | Succès ; GameClient et HuntCanvas restent à vérifier par la CI |
| [Recette navigateur intégrée, tentative 6](../qa/reserve-capture-v2-20261209/browser-attempt6/report.json) | Succès complet des deux scénarios, 39 contrôles ; détails en section 8 |
| CI du head publié | Head, verdicts et URL des runs consignés dans la description de la PR de publication ; aucun succès CI déduit de ces seuls passages locaux |

Le premier échec de terrain n’est pas effacé par le passage ultérieur réussi. De même, les erreurs de fixture des anciennes suites restent des résultats d’exécution à corriger et rejouer ; elles ne sont pas comptées comme des succès sur la seule base de leur diagnostic.

## 8. Recettes navigateur et consolidation CI

### Tentative 6 : version intégrée réussie

La recette [qa-reserve-capture-browser-v2.mjs](../../scripts/qa-reserve-capture-browser-v2.mjs), sa [fixture](../../tests/browser/reserve-capture-v2.fixture.tsx) et son [worker de préparation/rejeu](../../scripts/qa-reserve-capture-worker-v2.mjs) ont terminé sur `fcd8b98ac0a83e584131f70265d0875e2ffb2bd9`. Les preuves sont le [rapport](../qa/reserve-capture-v2-20261209/browser-attempt6/report.json), les [reçus navigateur](../qa/reserve-capture-v2-20261209/browser-attempt6/browser-receipts.json), les [checkpoints joués](../qa/reserve-capture-v2-20261209/browser-attempt6/played-checkpoints.json) et le [journal](../qa/reserve-capture-v2-20261209/validation/browser-attempt6.log).

| Mesure enregistrée | Résultat |
| --- | --- |
| Début / fin | 9 décembre 2026, 18:15:32.128–18:17:17.921 UTC, soit 19:15:32–19:17:17 à Paris |
| Statut | `passed`, **39 contrôles réussis** |
| Scénarios | Desktop **1440 × 900**, mobile **390 × 844** |
| Navigateur | **Chromium 158.0.8127.0**, mode `dev-shm` |
| Isolation | Un nouveau processus par scénario ; les deux processus sont terminés, `pageCrashedAt: null` pour chacun |
| Erreurs / ressources manquantes | **0 / 0** |
| Captures d’écran | **12** |
| Sources et assets suivis | **906 empreintes de sources**, **154 empreintes d’assets et provenances**, **2 empreintes de bundles** |
| Changements pendant le passage | **0 source modifiée**, **0 asset modifié**, **0 échec d’asset** |

Le scénario desktop joue les déplacements, la visée, le filet, la sécurisation à portée, le rechargement de la même prise transportée et le retour physique complet. Le règlement émet une seule prise en attente ; l’admission crée un seul occupant correspondant en stase. Le départ Réserve conserve cet individu, le paquetage existant et le joueur, sans ajout de soutiens absents.

Le largage est vérifié depuis la chute libre jusqu’au retour des commandes : corps dans le cadre, pause et perte de focus qui gèlent l’horloge, reprise après rechargement en plein vol, caisse, joueur, contact au sol puis intervalle de préparation. Pour les deux clichés de parachute, la recette attend **`opening === 1` pendant le freinage** et mesure le **véritable tracé de voile** dans le cadre de la séquence et du navigateur. Les deux intersections enregistrées sont intégrales. Les preuves correspondantes sont la [caisse sous voile](../qa/reserve-capture-v2-20261209/browser-attempt6/desktop-cargo-parachute.jpg), le [joueur sous voile](../qa/reserve-capture-v2-20261209/browser-attempt6/desktop-hunter-parachute.jpg), la [réception du joueur](../qa/reserve-capture-v2-20261209/browser-attempt6/desktop-hunter-landing-ready.jpg) et la [reprise du terrain](../qa/reserve-capture-v2-20261209/browser-attempt6/desktop-handoff-field.jpg). Ces mesures techniques de cadre ne valent pas approbation artistique humaine.

Le scénario mobile vérifie la prise en attente dans le viewport, une admission écrite mais non confirmée par la première relecture, puis sa réconciliation **sans seconde écriture primaire**. Il poursuit avec les mouvements réduits, un lot de ticks refusé et conservé en pause, sa reprise exacte, un saut refusé, les touches maintenues qui ne doivent pas se transmettre à la chasse et une nouvelle pression physique après transfert. Le résultat du saut confirmé est identique au rejeu canonique sans entrées jusqu’à la fin du largage. Voir les [preuves de reprise après quota](../qa/reserve-capture-v2-20261209/browser-attempt6/mobile-airdrop-quota-retry.jpg) et de [transfert en mouvements réduits](../qa/reserve-capture-v2-20261209/browser-attempt6/mobile-reduced-motion-handoff.jpg).

### Tentatives précédentes conservées

| Tentative | Observation et correction | Preuve |
| --- | --- | --- |
| 1 | Préparation arrêtée par SIGKILL/137 après READY, en contexte de saturation mémoire ; aucun contrôle navigateur exécuté. Préparation et bundling ont ensuite été séparés dans des processus courts | [Journal 1](../qa/reserve-capture-v2-20261209/validation/browser-attempt1.log) |
| 2 | Neuf contrôles passés, puis le pilote cherchait l’admission dans le mauvais onglet. Navigation du harnais corrigée | [Rapport 2](../qa/reserve-capture-v2-20261209/browser-attempt2/report.json), [journal](../qa/reserve-capture-v2-20261209/validation/browser-attempt2.log) |
| 3 | Douze contrôles passés, puis attente de visibilité sur une ancre DOM de taille nulle. Le contrôle a été corrigé pour mesurer le corps effectivement rendu | [Rapport 3](../qa/reserve-capture-v2-20261209/browser-attempt3/report.json), [journal](../qa/reserve-capture-v2-20261209/validation/browser-attempt3.log) |
| 4 | Six contrôles passés, puis un défaut réel de reprise autour de `boardingCaptivesV10: []` était ajouté lors de la reprise et changeait le checkpoint ainsi que sa révision. La voie capture initialise désormais ce champ au départ ; le décodeur et les chasses historiques restent inchangés, avec l’assertion stricte conservée | [Rapport 4](../qa/reserve-capture-v2-20261209/browser-attempt4/report.json), [journal](../qa/reserve-capture-v2-20261209/validation/browser-attempt4.log) |
| 5 | Desktop complet ; **28 contrôles au total, dont 23 desktop et 5 mobile**, avant `Target crashed` lors du test de quota mobile. Aucune erreur JavaScript ni ressource manquante enregistrée. La pression mémoire reste une hypothèse causale, pas un diagnostic établi par cette trace | [Rapport 5](../qa/reserve-capture-v2-20261209/browser-attempt5/report.json), [journal](../qa/reserve-capture-v2-20261209/validation/browser-attempt5.log) |

Les rapports 2 à 5 portent le HEAD `a9694875d1198bee0ef7ddae9c1fd60ddf5596d7` et leurs propres empreintes de sources ; ils ne sont pas attribués rétroactivement à `fcd8b98ac`. La sixième recette ajoute un processus Chromium neuf par scénario, attend les voiles réellement ouvertes et conserve le décalage d’étiquette de caisse. Son succès termine le parcours technique observé ; il ne prouve pas à lui seul la cause du crash précédent.

### Limites de preuve et CI ultérieure

La fixture emploie les vrais composants, reducers et writer, mais ne monte pas GameClient complet. Le pilote lit des coordonnées de simulation hors de la perception humaine ; ses entrées réelles démontrent la jouabilité technique du parcours automatisé, pas la lisibilité de tous les indices pour un joueur. Les observations exposées au pilote sont des copies : aucune mutation de simulation par ce canal n’est revendiquée ou autorisée.

Les ressources absentes du checkout sparse peuvent être servies depuis leur blob Git original épinglé ; leur provenance et leur hash restent consignés. Le nombre de 154 assets décrit ceux effectivement demandés dans ce parcours, pas une inspection visuelle des 755 profils. Les screenshots montrent les scènes avant la modale de pause quand leur objet est le largage ; une carte de stase partiellement hors cadre ne démontre pas à elle seule une sélection visuelle complète.

Le [workflow Réserve](../../.github/workflows/reserve-hunt-tactics.yml) inclut les nouvelles suites, le graphe TypeScript et la recette. Ses filtres couvrent les sources natives, les tables d’art, les manifestes Amengi et leurs vingt WebP. **La CI est ultérieure à cette consolidation locale.** Le responsable des vérifications renseignera la PR de l’extension, son head, les runs et conclusions observées après publication. PR 300 étant déjà fusionnée, ses contrôles ne sont pas présentés comme ceux de ce nouveau lot.

Les vérifications locales ici attribuées sont **91 tests distincts réussis, 39 contrôles navigateur réussis et 33 parcours historiques inchangés contre `5ea6c7ac`**. La validation globale TypeScript, le lint incluant GameClient/HuntCanvas et la consolidation des suites partagées du dernier head restent à établir par la CI. La couverture du catalogue, les parcours physiques représentatifs, la comparaison historique et la validation artistique demeurent quatre niveaux de preuve distincts.

## 10. Rapprochement final de l’intégration

Après les passages locaux, deux commits supplémentaires de la branche d’intégration ont été conservés jusqu’à `f394b320820891b47d95173e8d775486f92fd851`. Ils concernent les déclarations de scan Tailwind des manifestes Amengi, des harnais existants et des preuves d’intégration. Ils ne modifient aucun module Réserve exécuté. Le [lien aux sources](../qa/reserve-capture-v2-20261209/source-binding.json) conserve les chemins concernés et vérifie que les **906 empreintes de la recette sont toujours identiques**. Les résultats locaux restent attribués à `fcd8b98ac`, et la CI de publication contrôle le head distant complet.

## 11. Première CI de la PR 303 et correctifs

La première CI de la [PR 303](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/303), au head `a3f9c1a2054df576b8a467bb629535aec6d6b1aa`, relève [trois diagnostics TypeScript](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48376997947) : `shipId` superflu dans `ChronicleAccessContext` (`TS2353`), puis deux retours de sauvegarde incompatibles avec le contrat booléen de `onPersistHunt`, dans GameClient et la fixture gauntlet (`TS2322`).

Le correctif retire seulement ce champ du contexte ; le **vrai reçu V161**, le rang et les droits Réserve restent exigés. Les adaptateurs des deux callbacks confirment désormais l’écriture par un booléen : retrouver un ancien autosave ne prouve pas la nouvelle écriture. Un refus de quota renvoie `false`, même si une sauvegarde antérieure reste récupérable.

Le [job Clan](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48376997845) nécessite également les deux manifestes Amengi `runtime/manifest.json` et `production-v2/manifest.json` dans son checkout sparse. Ces deux chemins sont ajoutés sans modifier le catalogue.

Les résultats locaux **91 tests / 39 contrôles navigateur / 33 parcours historiques** restent attribués au code précédemment vérifié. Les verdicts et liens CI du nouveau head seront consignés dans la PR ; aucun succès de ce nouveau passage n’est anticipé ici.

Ce premier passage distant confirme **481 tests Réserve et 287 tests partagés**, le lint incluant GameClient/HuntCanvas, la recette habitat et les **39 contrôles de capture/déploiement V2**. Trois recettes plus anciennes s’arrêtent en attendant « Reprendre la chasse » après un nouveau départ : le largage démarre désormais lorsque ses ressources sont prêtes, et sa reprise en pause utilise « Continuer le déploiement ». Leurs pilotes sont raccordés aux vraies commandes de pause, reprise et saut déterministe, avec contrôle du même run et du manifeste confirmé. Les assertions de terrain, de rechargement, de réessai et de recapture restent présentes ; les observations du démarrage sont des copies sans mutation du jeu.

Le correctif des callbacks passe ensuite **73 tests locaux** (raccord de chasse et flux vaisseau), dont un nouveau cas quota puis reprise, et son lint ciblé. Une tentative locale de la recette continuation s’interrompt après son premier contrôle par `Page crashed`, avec une caisse absente de ce checkout local ; cette image figure déjà dans le checkout CI. Ce passage ne fournit aucun verdict fonctionnel sur le raccord, et la cause du crash n’est pas établie. Le rejeu complet est confié à la CI du prochain head.

## 12. CI Réserve complète sur le second head

Le [run Réserve 48382160783](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48382160783) est entièrement réussi sur `ce52ceb70b89c2f97ca4cde29efc7a7146452a22` : graphe TypeScript global, lint complet du périmètre, **481/481 tests Réserve** et **288/288 tests partagés**. Le [job navigateur et régressions](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48382160783/job/148582803048) confirme les cinq recettes suivantes :

| Recette navigateur | Contrôles réussis |
| --- | ---: |
| Préparation, terrain, rencontres tactiques et canopée | 93 |
| Commandes remappées, interruptions et secours | 32 |
| Habitats et atterrissages des secteurs | 97 |
| Capture Endgame, stase, réessai et recapture | 25 |
| Capture multi-sources et déploiement cinématique | 39 |
| **Total** | **286** |

Toutes les recettes passent leurs contrôles d’absence d’erreur de page et de ressource manquante. Ces résultats distants remplacent l’absence de verdict du rejeu local de continuation, sans effacer son échec historique.

Un [job d’équipement distinct](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48382160821/job/148582803332) atteint alors une autre fermeture manquante dans son harnais `nativeResumeGateV4` : le vrai bloc natif extrait lit `frozenReserveCaptureV2`, que le harnais ne fournit pas encore. Le raccord dérive cette valeur de `game.reserveCaptureV2?.config`, sans modifier le bloc moteur ni ses assertions. Le cas précédemment en échec est rejoué localement avec succès (**1/1**). Cette dernière correction concerne le test ; les verdicts du head final publié restent à consulter dans la PR 303.

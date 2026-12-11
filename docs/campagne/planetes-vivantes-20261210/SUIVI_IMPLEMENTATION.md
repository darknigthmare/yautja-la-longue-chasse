# Suivi — planètes vivantes

État actualisé le **11 décembre 2026** : la réserve régionale de Medicomp est
préparée sur `52666602`, dont la qualification V4 et l’admission sont acquises.
Les bases du premier lot, de V2/V3 et de la recharge restent des historiques,
sans transfert automatique de qualification au nouveau service.

Les résultats courants identifient le SHA réellement exécuté par chaque job. Les sections historiques gardent leurs propres sources et dates ; elles ne s’additionnent pas au bilan courant. La fusion et le déploiement ne sont déduits ni des tests ni de la publication du source.

## Réserve de Medicomp — qualification locale avant publication

Le [nouveau contrat](RESERVE_MEDICALE_V1.md) relie les charges du personnage au
dépôt régional : dépôt et reprise d’une charge, six places communes avec Wolf,
capacité native, réserve partagée entre les voies et soin par la commande
existante. Les deux transferts mettent à jour le snapshot confirmé du personnage.

Le registre de dépôt passe à V2 uniquement au premier transfert médical.
Le lecteur de sauvegarde accepte cette V2 et protège la V3 future. Une hausse
de charges sans retrait correspondant est refusée ; le premier checkpoint ne
peut pas dépasser la dotation de l’armure et de la difficulté précédentes.
Les anciennes sorties sans manifeste ne reçoivent pas cette nouvelle borne.

| Contrôle local final | Résultat |
| --- | --- |
| Domaine médical et vrai moteur/writer | **16/16 PASS** |
| Cargo historique, recharge Wolf et intégration V4 | **35/35 PASS** |
| Total ciblé | **51/51 PASS**, sans échec, annulation ni saut |
| Syntaxe des composants et de la nouvelle recette | PASS sur les transformations isolées exécutées |
| Lint local ciblé | Arrêt `137`, sans diagnostic ; aucun succès déclaré |
| Navigateur médical local | Arrêt `SIGKILL` après 6,34 s, **avant tout contrôle navigateur** |
| Typage global, production Next et navigateur distant | À exécuter sur le source publié exact |

Les [preuves locales](camp-medical-v1/prepublication-20261211/README.md) conservent
les tentatives antérieures. Le premier bundler a été arrêté ; le passage suivant
a révélé le plafond cargo V1 encore présent dans `save.ts`. Après sa correction,
15 tests passaient. La revue indépendante a ensuite reproduit une permissivité
du premier checkpoint ; la borne ajoutée et son test portent la suite finale à
16 cas. Ces corrections ne suppriment aucun journal d’échec.

Les traitements sont exécutés par le moteur : préparation, consommation au
passage à l’application, reprise interrompue sans second débit, guérison finale
et réemploi d’une charge reprise au dépôt. Les camps et blessures historiques
des fixtures sont déclarés. Les nouveaux retours testés sont des abandons ;
aucune nouvelle extraction physique médicale n’est revendiquée.

La dotation médicale native est renouvelée à chaque nouveau départ ; le lot
ne crée pas un stock médical fini au vaisseau. Il utilise les ressources du
Medicomp déjà présentes, sans nouvelle planche ni validation artistique 1:1.

## Qualification V4 acquise — base du service médical

Le source correctif **[`d1224cc4a2b20de44df9972c663fe23a199b0552`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d1224cc4a2b20de44df9972c663fe23a199b0552)** est publié et qualifié sur son propre checkout. Son parent `d0029e98` conserve ses échecs historiques ; la base recharge `26786298` n'est pas le source de cette validation V4.

| Contrôle sur d122 | Résultat acquis le 11 décembre 2026 |
| --- | --- |
| Régressions planétaires | **513 tests dans 28 suites**, tous réussis ; 513 cas JUnit concordants |
| Navigateur faune V3 | **56 contrôles**, 10 captures |
| Navigateur cargo régional | **106 contrôles**, 9 captures |
| Navigateur recharge Wolf | **111 contrôles**, 7 captures |
| Navigateur rencontres V4 | **110 contrôles**, **4 cas et 19 PNG** |
| TypeScript global et vraie production Next | **PASS**, avec smoke HTTP, dans le job raccords indiqué ci-dessous |

Le [run planétaire 48798758118, job 150030802477](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798758118/job/150030802477) a entièrement réussi. Le [job raccords 150030799432 du run 48798757627](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798757627/job/150030799432) a réussi le typage de toute l'application, la construction Next de production, le smoke HTTP et ses parcours GameClient propres. Ces parcours ne transforment pas le banc V4 isolé en exploration exhaustive des menus ou de la campagne.

La V4 ne signale aucune erreur JavaScript, console, ressource manquante ou crash ; ses quatre cas partagent 889 empreintes sources stables. Les **cinq vues d'observation montrent les acteurs**. Les **cinq vues de blessure sont masquées par la pause** : la santé réelle et la frame de blessure sont établies par les contrôles natifs et `drawImage`, pas par ces cinq PNG. Les quatre carnets mobiles et la vue du dépôt sont lisibles. Le cargo historique conserve **un 404 console générique sans URL**, non attribué ; aucun « zéro console » global n'est revendiqué.

Les **240 compositions de voie** contrôlées par le domaine ne constituent pas 240 parcours V4 joués. Les préparations de campagne et les placements géométriques du banc restent déclarés ; ses retours sont des abandons, tandis que les extractions physiques sont testées séparément par le moteur natif. Aucune approbation artistique humaine ni fidélité **1:1** n'est attribuée.

L'[admission documentaire séparée](../../qa/current-integration-20261208/README.md), parent de ces notes, conserve le candidat exact `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` et les preuves CI. Le contrôle officiel `--check` a ensuite réussi sur la tête documentaire `52666602`, dans le [run raccords 48811746162](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811746162), avec les runs [capsules 48811745771](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811745771) et [intérieur 48811747458](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811747458) également réussis. Ces succès qualifient cette base antérieure, pas automatiquement le nouveau service médical. La [PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) reste **en brouillon, sans fusion ni déploiement**.

## Admission documentaire V4 — contrôle final acquis sur 52666602

Le job de vérification raccords `150030799432` est **SUCCESS**. Dans le même run `48798757627`, le job producteur `150030798613` a produit et conservé le candidat officiel, puis son contrôle de concordance avec l'ancien inventaire commité a échoué. Le run complet n'est donc pas présenté comme réussi. Les revues des octets et l'admission sont conservées dans le parent documentaire de ces notes, décrit dans le [dossier d'intégration](../../qa/current-integration-20261208/README.md), sans modification des gardes ni recalcul depuis le checkout partiel. Le contrôle de l’inventaire engagé a depuis réussi sur `52666602` ; les trois runs de cette tête documentaire sont entièrement réussis. Le statut brut du reçu producteur demeure inchangé.

## Historique du 11 décembre 2026 — première CI V4 d002 et correctif


Le [bilan de correction](CORRECTION_CI_V4_20261211.md) conserve les résultats du
source d002 : 513 tests/28 suites et parcours 56/106/111 réussis, V4 interrompue par
la garde du favicon 404, typage complet refusé et construction Next sautée.
Le correctif limité à cinq fichiers affine les types sans cast permissif et répond
204 à la seule route favicon du harnais. Ses 11 tests de domaine, lint et sonde HTTP
avaient réussi au gel du correctif. Sa qualification complète et son candidat
restaient alors attendus ; les résultats acquis ensuite sur d122 figurent dans
l'état courant ci-dessus. Le candidat d002 n'est pas admis pour l'app corrigée.

## Historique du 11 décembre 2026 — gel local V4 avant publication

Base historique de ce complément : [`2678629878aa8983c9c9f3e447a47a278a08c7bf`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/2678629878aa8983c9c9f3e447a47a278a08c7bf),
admission de la source recharge `359cec26`. Le nouveau lot conserve les 120 individus
animaux V3 et ajoute dix contacts de quatre profils communs existants sur huit sites
de quatre mondes, avec un maximum de trois contacts par scène et 130 identités au
total. Les habitants neutres et les régions de Vardos III/VII ne reçoivent aucune
incursion additionnelle.

La [fiche V4](RENCONTRES_REGIONALES_V4.md) relie le domaine, les corps natifs, le codec,
le writer et l'interface à leurs preuves. **92 tests unitaires locaux distincts sont
réussis** : domaine V4 11, natif V4 7, sprites 5, raccords et compatibilité 69. Ce
passage de 69 remplace les passages de 23 et de 46 ; ils ne sont pas cumulés. Le
lint ciblé est également réussi. Les trois tentatives navigateur V4 locales sont
non qualifiantes : première incomplète après trois scénarios, seconde interrompue
après 31 contrôles au second patrouilleur, troisième en échec global après Nivalis
réussi (29 contrôles) puis un crash Chromium de Ferrum/synth (deux contrôles). Le diagnostic natif distinct de ce
double contact réussit 12 étapes sans identifier la cause du gel navigateur.
La recette supervisée et bornée est figée, sa syntaxe et son lint sont réussis.
La qualification sur le runner CI restait en attente à ce gel local. Les résultats
ultérieurs sont désormais liés au source d122 dans le bilan courant. Aucun succès
global navigateur V4 n'est déduit des contrôles partiels locaux. Les trois parcours
historiques ont ensuite été rejoués sur d122 : 56/106/111 contrôles réussis.

Les tests `planetary-*.test.mjs` étaient prévus dans la découverte du workflow existant ; la
recette V4 possède son étape et son artefact propres. Le sparse sélectionne les
quatre planches communes réutilisées et les 71 ressources historiques manquantes
localement, toutes vérifiées dans la base Git. Aucun asset n'est créé ou modifié.
Les générateurs, gardes et producteurs officiels d'inventaire sont restés hors du changement. La qualification CI et le candidat officiel étaient encore à produire au gel local ; ils ne sont plus décrits comme une attente du source d122.

Les résultats historiques ci-dessous conservent leurs sources et leur portée.
La base recharge possède 482 tests planétaires et ses parcours 56/106/111 réussis ;
son typage complet et son build Next directs sont acquis sur `359cec26`.
L'admission `26786298` a ensuite réussi l'inventaire officiel ainsi que les jobs
intérieur, raccords et capsules. Ces preuves sont reliées dans la fiche V4 et ne
qualifiaient pas automatiquement les nouvelles rencontres. Pendant ces essais,
les champs HEAD locaux restaient ceux de la base ; les empreintes des fichiers
identifiaient la V4 qui n'était pas encore publiée. La base du premier lot était
`47e43fe35612d761af98f25980b3b424db43290c`, puis V3 avait repris S2
`70d8f6f58d964b885b858bd61bc6a830b9ae7904` et D
`d390d16e99d6abdd9d750ed6e2830df5ee2c6b22` ; ces jalons des 10–11 décembre restent historiques.

## Historique du 11 décembre 2026 — recharge des outils Wolf au camp

La [recharge au camp](RECHARGE_AU_CAMP_V1.md) donne un usage de terrain aux doses déposées : **une dose régionale pour une charge de l'outil Wolf correspondant réellement équipé**. Le service vérifie la présence physique, la capacité et la fin des manipulations en cours. Les deux outils partagent toujours les six places du dépôt. Le cargo scellé, les réserves du camp, la mallette centrale et les charges natives restent comptabilisés séparément.

La sauvegarde confirme ensemble le débit du dépôt et le nouveau checkpoint. La scène reçoit ce checkpoint en pause uniquement après un nouveau reçu de recharge. Les transferts ordinaires et les autosauvegardes ne la reconstruisent pas. Une panne conserve le candidat exact ; le réessai ne consomme pas une deuxième dose. Le writer refuse toute augmentation ordinaire des charges Wolf sans ce reçu.

| Qualification locale historique de la recharge | Résultat et portée |
| --- | --- |
| Domaine final | **10 tests réussis**, avec vraie consommation native avant et après recharge, persistance, import, limites et refus de candidats incohérents |
| Compatibilité finale | **59 tests réussis dans six fichiers**, incluant les dix tests recharge et les 18 tests cargo ; anciens contrats V1/V2 et dispatch V3 conservés |
| Navigateur `-02` | **111 contrôles réussis**, 895 empreintes stables, 265 réponses HTTP, sept captures ; aucune erreur JavaScript ou console, aucune requête échouée ni ressource demandée manquante |
| Faune historique | **56 contrôles navigateur réussis** après mesure de la durée native de halte ; mêmes conditions de succès, aucune modification du moteur ou de la faune |
| Confirmation | Panne avant écriture et panne après écriture avant relecture ; reprise identique, aucun second débit, aucun gain natif anticipé |
| Interface | Bureau et mobile 320 px ; plein à 3/3 et 2/2, surplus conservé, clavier, focus, Échap bloqué pendant l'attente |
| Reprise native | Même instance après checkpoints ordinaires ; charges, dépôt, santé, position et munitions conservés après rechargement complet |
| Art | Ressources existantes réutilisées ; aucun nouveau PNG, geste de recharge ou rendu filmique 1:1 déclaré |
| Lint final | **Huit fichiers de code réussis**, zéro avertissement ; typage complet et build réservés à leur CI propre |

Les [preuves locales du complément](camp-reload-v1/validation-20261211/README.md) conservent les rapports bruts et leurs limites. Le navigateur commence par un checkpoint préparé, avec charges partiellement utilisées et camp historique déclarés ; il ne prétend pas avoir joué leur acquisition ou leur consommation antérieure. Le test natif distinct vérifie l'utilisation réelle d'une charge rendue. Le manifeste a reçu un addendum après le passage pour inclure les quatre images Wolf, sans réécriture du rapport ni nouveau passage annoncé.

La source précédente `323774a6` possède désormais son admission officielle `b281d31f`, parentée directement et limitée aux documents de preuve. Le contrôle d'inventaire de cette admission a réussi sur GitHub. Au gel local de la recharge, les résultats du complément, son typage, son build et son inventaire restaient à rattacher à leur propre source publiée ; la qualification de `359cec26`, puis de son admission `26786298`, est conservée dans la fiche V4. Aucun inventaire n'est régénéré depuis le checkout sparse ; les treize gardes sont conservées.

Le job planétaire du parent b281 a réussi 472 tests puis expiré pendant l'ancienne attente de halte de faune, fondée sur 12 secondes murales. La recette lit désormais le temps natif restant de l'objectif avec un plafond mural de 60 secondes, sans injecter de progression et en conservant l'exigence camp terminé plus animal actif. Le [recontrôle local](camp-reload-v1/validation-20261211/fauna-recheck/summary.json) réussit ses 56 contrôles et conserve les compteurs d'arrivée et de fin. Le compteur exact de la halte du CI échoué n'était pas enregistré ; il n'est pas reconstitué comme un fait observé.

## Historique du 11 décembre 2026 — dépôts régionaux de doses scellées

Le [nouveau raccord](DEPOTS_REGIONAUX_V1.md) donne une utilité logistique au camp : le départ réserve des doses Wolf réellement possédées, le chasseur rejoint l’abri pour déposer ou retirer une unité, puis la navette restitue son chargement porté une seule fois. Un abandon ou une défaite conserve les réserves laissées dans les camps. Le dépôt possède six places partagées entre les deux voies ; la mallette centrale, le cargo et le stock régional restent trois propriétaires distincts des doses. Le journal V3 et le codec natif gardent leurs versions.

| Qualification locale historique du cargo | Résultat et portée |
| --- | --- |
| Domaine et véritable callback racine | **18 tests réussis**, dont une extraction physique native complète et trois tests du callback GameClient extrait par AST |
| Compatibilité et sauvegardes | **35 tests réussis dans six fichiers**, dont huit tests du départ/raccord racine et les anciennes sorties V1/V2 ; total local distinct : **53 tests** |
| Navigateur final | **106 contrôles réussis**, 885 empreintes stables, neuf captures, 125 chemins de ressources observés, zéro erreur ou ressource manquante |
| Clavier et cycle de vie | Entrée, Tab, Maj+Tab, Échap, focus rendu au nouveau bouton camp ; blur/focus natifs et `pagehide` synthétique déclaré pendant une confirmation refusée |
| Lint borné | **10 fichiers réussis**, zéro avertissement ; GameClient et HuntCanvas exclus de ce passage borné |
| Typage complet local | Arrêt V8 à 2 048 Mio, sortie 134 ; aucune qualification de typage déduite |
| Lint avec les deux grands composants | Arrêt V8 à 1 536 Mio, sortie 134 ; journal conservé séparément |

Les [preuves et limites](camp-cargo-v1/validation-20261211/README.md) conservent les logs bruts, JUnit, rapports d’essais et empreintes. Le passage navigateur final est le `-06` ; les essais précédents restent non qualifiants. Le banc n’injecte aucune position, santé, quantité, progression ou checkpoint après le départ. Son camp historique, ses déblocages Wolf et son rang sont des préconditions déclarées. Il monte les vrais composants dans un hôte isolé ; la navigation complète de GameClient et le build de production demandent leurs contrôles distincts.

La relecture a fait corriger deux risques : options étrangères du départ désormais refusées avant projection, et checkpoints natifs concurrents supprimés pendant le panneau qui possède déjà une position confirmée. Le retour de focus cible explicitement le bouton camp recréé ; la fragilité dépendait des autres contrôles disponibles dans le sac. Les tests racine supplémentaires confirment que le premier candidat retenu survit à la panne et qu’une autre commande ne peut pas le remplacer.

Au gel local du cargo, le code, la bible, la fiche du camp et l’entrée `/dev` étaient raccordés ; son inventaire officiel et ses jobs de typage/build restaient à produire. Le candidat V3 était conservé pendant cette préparation : les treize gardes et les 1 796 ressources publiques gardaient leurs objets. Le delta alors prévu — trois fichiers applicatifs ajoutés et sept modifiés — décrivait ce lot historique, pas la V4 ; aucun inventaire n’était régénéré depuis le checkout sparse.

L’[audit de la tête précédente `71c55f15`](camp-cargo-v1/validation-20261211/previous-head-ci-audit.json) a relu 58 workflows : 55 réussis, un échec d’escorte du Clan Ship et deux annulations (abordage et Réserve). Les contrôles planétaires et d’inventaire de cette ancienne tête ont réussi. Ces résultats ne qualifient pas le nouveau cargo ; les causes des trois autres résultats ne sont pas attribuées à ce lot.

## Historique V3 des 10–11 décembre 2026 — faune physique et mémoire régionale

La V3 conserve les 92 corps, les 40 mondes de reconnaissance, leurs 120 régions et leurs 240 voies. Elle y raccorde **deux espèces déjà présentes au catalogue V8**, le Charognard interplanétaire et la Tique à spores voyageuse. Chaque région possède un individu stable ; les deux voies partagent donc **120 individus**, sans annoncer 120 modèles ni transporter une espèce endémique sur tous les mondes. La [fiche de faune V3](FAUNE_REGIONALE_V3.md) décrit les identités, la provenance des deux PNG, les poses, les actions et les limites.

| Raccord V3 | Résultat concret | Preuve locale |
| --- | --- | --- |
| Domaine | Un individu régional, même identité sur les deux voies ; 240 niveaux valides ; santé, observation et première date conservées | 9 tests de domaine |
| Moteur natif | Activation après halte ou seuil, patrouille bornée, scan d’un vivant à portée et à vue, combat, blessure, mort persistante, camp et revisite | 9 scénarios natifs ; 7 extractions physiques, trois régions et deux voies représentées |
| Rendu | Deux feuilles originales de six poses, orientation native, échelle et pivot constants, corps au sol | 7 tests du pont graphique et mesures du vrai Canvas |
| Raccord GameClient | Départ V3 confirmé avant ouverture, horloge exacte, refus d’écriture et de rapport incomplet, clôture des anciennes sorties par leur propre réducteur | 5 tests des vrais callbacks ; pas de parcours global de menus revendiqué |
| Interface et sauvegarde | Scan refusé derrière un obstacle, scan accepté à vue, coup réel, suspension, reload, reprise, rapport de retrait et revisite par l’autre voie | 56 contrôles navigateur sur les vrais composants et le vrai writer |
| Compatibilité | Anciennes sorties, codec, journal, accès et confirmation de persistance | 83 natifs V1, 245 natifs V2 et 28 contrôles de contrats rejoués sur l’hôte V3 |

La [reprise du 11 décembre](v3/reprise-20261211/README.md) conserve **52 tests ciblés réussis dans huit suites**, avec leurs journaux bruts, dont les neuf scénarios natifs V3 et les quatre suites de persistance et de compatibilité. Son [rapport navigateur distinct](art-verification/v3/fauna-ui-reprise-20261211/report.json) établit 56 contrôles réussis. Le [bilan consolidé du 10 décembre](v3/regressions/validation-summary-v3.json), les [83 tests natifs V1](v3/regressions/native-v1-summary.json) et les [245 tests natifs V2](v3/regressions/native-v2-report.json) restent conservés sous leurs empreintes historiques. La validation des 240 définitions V3 ne se confond pas avec les sept extractions représentatives jouées avec la faune.

Le bilan du 10 décembre attestait les neuf tests de domaine et les sept tests de sprites sans journal brut autonome ; leurs nouveaux passages possèdent désormais leurs propres logs dans le dossier de reprise. La correction d’annotation de la fixture après le premier passage reste expliquée par le [contrôle d’équivalence historique](v3/regressions/type-only-fixture-equivalence.json). Le navigateur de reprise V3 a été exécuté avec les sources de ce passage : ses 17 empreintes et l’absence de changements pendant l’exécution sont enregistrées. Aucun rapport historique n’a été réécrit.

Le navigateur vérifie les vrais scans `V` et dégâts `J`, puis les écritures et relectures : le charognard conserve **49,28 / 71,28** points de santé et la tique **16,28 / 38,28** après reprise. Les départs suivants retrouvent le même individu observé et blessé. Les deux rapports du navigateur sont des retraits : ils ne créditent ni extraction réussie ni cache. Le rang initial est une fixture ; l’acquisition du vaisseau et le scan orbital utilisent leurs vrais réducteurs. Les placements explicites du joueur et un mur temporaire isolent les cas de géométrie, sans injecter santé, scan, objectif ou résultat.

Les **dix nouvelles captures ont été inspectées** sans problème visuel bloquant. Les vues `01-obstacle` montrent maintenant le chasseur, le mur et l’animal ; les vues `04-reprise` montrent toujours la pause, et les valeurs de santé restaurées sont démontrées par le rapport. Le banc du 11 décembre signale **zéro erreur JavaScript et zéro ressource manquante**. La restauration de 136 images exactes de la base D a rétabli notamment l’apparence du chasseur. Les 138 chemins manquants et les vues de mur décalées du [passage du 10 décembre](art-verification/v3/fauna-ui/report.json) restent ses limitations historiques. Tous les équipements, les menus GameClient, les périphériques physiques, la totalité des météos et une revue artistique humaine restent hors qualification.

### Qualification distante V3 et contrôles suivants

La source V3 `8b231da0f4eb6768df0185f0a6de7b266b076617` est publiée dans la PR #322. Le [bilan distant](v3/VALIDATION_DISTANTE_20261211.md) conserve les liens vers **451 tests planétaires réussis dans 22 suites**, **56 contrôles navigateur faune réussis**, **164 tests historiques**, **197 contrôles des interfaces du générateur** et les parcours médicaux. Les 52 tests locaux ci-dessus sont inclus dans les 451 tests distants ; ils ne s’y ajoutent pas.

**Le typage complet V3 est réussi sur GitHub**, avec génération des types de routes puis `tsc --noEmit`. L’admission documentaire `e50e74396db848d02850e6fceccf8decec92fc01`, parentée directement à la source V3, conserve l’arbre applicatif et les treize gardes. Elle reprend exactement le candidat officiel de 6 714 entrées, après deux revues et conservation des 43 fichiers directs de l’admission V2.

Le [job capsules 149646022690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/job/149646022690) a ensuite **entièrement réussi sur e50** : inventaire officiel, typage/lint, régressions, **build Next de production**, installation Chromium et recette navigateur. Le build `vinext` de diagnostic reste une qualification distincte. À cette date, ce succès ne qualifiait pas automatiquement les autres jobs encore en attente ni le correctif de fixture suivant.

Les échecs locaux restent historiques. La tentative du 10 décembre, heap de 2 560 Mio, s’était arrêtée par manque de mémoire après 38 secondes (sortie 134) ; son [journal exact](v3/regressions/planet-v3-typecheck.log.gz) est inchangé. La tentative du 11 décembre, heap de 3 584 Mio, a reçu `SIGKILL` (sortie `-9`) après 56,53 secondes, avec un log vide et sans diagnostic TypeScript ; la cause de ce signal reste indéterminée. Son [résultat séparé](v3/reprise-20261211/typecheck-summary.json) n’est pas transformé en succès. Le lint ciblé local de 13 fichiers a réussi ; l’ancien arrêt du lint global à 2 Go reste également conservé.

Le contrôle Wolf/arrivée échouait déjà sur D et sur V3 après 522 tests et 31 vérifications navigateur réussis : l’atlas existant `public/game/planetary-v1/planetary-new-worlds-a-v1.png` manquait dans le checkout de test. La fixture est alors passée de 390 à 391 chemins, avec une seule ligne ajoutée et aucune assertion modifiée. Cette fixture est hors du périmètre de l’inventaire ; ses octets admis restent identiques.

La requalification distante du correctif public `71c55f15722b0b7cad3264535c14950b07da59b7` a ensuite **réussi** : [job Wolf 149658046979](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688656435/job/149658046979), typage, lint, audit des images, **522 tests et 32 contrôles navigateur**. Le rapport atteste le même commit source et checkout, un arbre de travail propre, le contrôle obligatoire des ressources actif, 238 ressources effectivement demandées, zéro ressource absente et zéro exception. L’atlas ajouté à la fixture a bien été demandé. La recette emploie le GameClient via Vite et couvre les sauvegardes de l’arrivée, sa reprise et le transfert unique vers la chasse ; elle reste distincte du build et du parcours Next sur e50. Les [preuves après admission](v3/PROUVES_APRES_ADMISSION_20261211.md) conservent les rapports exacts ainsi que la tentative locale échouée avant tout contrôle réussi.

La qualification S2/V2 demeure distincte : `70d8f6f5` avait passé typage et build, puis D `d390d16e` avait passé ses contrôles officiels. Aucun rapport antérieur n’est réécrit. La PR reste en brouillon pendant la clôture des vérifications restantes ; aucune fusion, mise en production ou validation artistique humaine n’est déclarée.

## Historique V2 des 10–11 décembre 2026 — régions, intérieurs et camps

Le registre orbital reste à 92 corps ; l’approfondissement porte sur leurs terrains. Les quarante mondes de reconnaissance possèdent maintenant **120 régions paramétrées, 240 voies et 40 intérieurs**, dans les douze familles existantes. Le [catalogue régional](REGIONS_ET_CAMPS_V2.md) et [son export JSON](catalogue-regions-v2.json) décrivent les identités et géométries, sans présenter ces recettes comme 120 décors dessinés indépendamment.

| Raccord V2 | Résultat concret | Preuve |
| --- | --- | --- |
| Régions | Deux surfaces puis un intérieur par monde ; progression ouverte par extraction de la région précédente | 12 tests de domaine ; 240 définitions validées |
| Géométrie | Appuis de la seconde surface différents en hauteur et largeur ; voies basses et hautes distinctes | 240 parcours natifs, dont grimpe et extraction |
| Intérieurs | Plafond solide jusqu’au fond, porche d’entrée/retour commun, pose et navette dehors | Volumes validés et 80 voies intérieures parcourues |
| Camps | Kit réservé au départ, installation de 8 s, conservation après abandon, arrivée proche et contrôle d’abri de 2 s lors des revisites | Maintien partiel repris et revisite réelle par le moteur |
| Caches | Une par région, commune aux deux voies, créditée après extraction ; trois au maximum par monde | Les parcours natifs terminent chaque monde avec 3 caches, 3 camps et aucun kit libre |
| Migration | Ancienne sortie V1 active inchangée ; passage au journal V2 après clôture, sans matériel rétroactif | Tests domaine et vraie écriture/import/rechargement |
| Réessai | L’horloge et le départ retenus possèdent une reprise explicite ; checkpoint et rapport gardent leur bouton natif | Test dédié des vrais callbacks GameClient, après reproduction du blocage |
| Interface | Sélection des trois régions, accès annoncés, point d’arrivée, réservation et stock de kits | Composants réels dans le banc navigateur V2 |
| Fond | Douze silhouettes d’intérieur procédurales, avec terrain extérieur au seuil | Rapport Canvas V2 ; comparaison aussi avec palette commune en gris |

**245 tests natifs V2 réussis**, dont **240 extractions physiques sur 120 régions et 40 mondes**. Le rapport [native-scene-validation-v2.json](native-scene-validation-v2.json) conserve les parcours et cinq empreintes de source. **Les 83 tests natifs V1 repassent également** après l’extension du codec, sans réécriture de leur rapport historique. Les essais natifs emploient les vraies commandes et le contrôleur ; ils ne déplacent pas directement le personnage vers les objectifs.

Les tests du vrai stockage vérifient l’import V2, les trois retours successifs, le maintien exact d’un kit réservé après échec de confirmation, l’absence de double crédit et les refus de sauvegarde étrangère, future ou incohérente. Les versions V1 restent relues sous leur contrat. Les états de terrain sont figés au départ pour qu’un camp installé ne change pas la géométrie d’un checkpoint déjà enregistré.

La preuve historique des **33 contrôles navigateur V2 réussis** conserve les vrais composants, le moteur, l’encodeur de checkpoint et le writer : installation sur le terrain, rapport, camp retrouvé, insertion au camp, suspension/rechargement/reprise, puis intérieur avec seuil et plafond, refus d’écriture, Échap bloqué, réessai confirmé et nouvelle reprise. Ses empreintes restent celles de ce passage V2 ; ce n’est pas un nouveau passage sur la V3. Ce banc utilise un hôte de campagne isolé et prépare certains acquis par les reducers ; il ne certifie pas la totalité du parcours de menus de GameClient. Il ne signale aucune erreur JavaScript ni aucun asset planétaire propre en échec. Les **136 ressources historiques absentes** de l’overlay sont listées séparément dans son rapport ; elles restent hors de sa qualification visuelle.

Ce parcours a permis de corriger deux raccords supplémentaires : les retours planétaires conservent leur temps précis pour ne pas arrondir derrière un checkpoint fractionnaire, et les scènes déclarant un retour d’extraction peuvent rejoindre la navette à l’ouest de leur insertion au camp. Le contrôle de l’hôte valide désormais chacun des scénarios natifs et les **240 configurations de départ depuis un camp**. Le scan et le Wristcomp modernes sont conservés : la restriction des souvenirs ancestraux n’est pas réutilisée. Les gardes de sol, de plafond, d’objectifs et de sauvegarde restent actifs.

Les limites du rapport natif restent explicites : conditions de départ fixes, cycles météo non exhaustifs, pas d’interface complète GameClient ni de périphérique physique, pas de validation artistique humaine. Le pilote visuel natif des dreadlocks recommence à la reprise conformément au codec existant. Les contrôles navigateur V2 conservent leurs propres empreintes et le détail des ressources historiques éventuellement absentes.

### Corrections de la CI du premier commit

Le commit publié `b07e94055244da175d0cc0c535fdc4709c3bdb55` a passé **le typage complet et le build Vinext** dans le job V136 `149290546697` ; les journaux ont été relus. Les anciens échecs locaux de mémoire ne signifiaient donc pas un échec du typage de ce commit. La qualification de la suite V2 doit être relue sur son propre SHA.

Le premier source régional `ea096803` a ensuite échoué au typage complet : cinq diagnostics dans `planetaryExpeditionV2.ts` portaient sur un cycle nullable, un tableau de plateformes en lecture seule et deux rétrécissements de type perdus dans des fonctions imbriquées. Le correctif conserve un cycle absent à `null`, remplace l’ajout mutable du toit par une nouvelle liste et mémorise les valeurs déjà validées dans des constantes. Les **480 définitions avant/après** (240 insertions initiales et 240 insertions au camp) gardent des niveaux et empreintes strictement identiques ; les journaux de départ/retour sont identiques aussi. Le [diagnostic et le journal CI original](v2/ci/source-ea096803-diagnostics.json) sont conservés. L’échec de ce commit reste un échec ; le source corrigé S2 a ensuite passé ses propres contrôles complets, identifiés plus haut.

La suite corrige cinq accès React aux références pendant le rendu, les contextes des anciens tests qui extrayaient des callbacks sans leurs dépendances planétaires, et la priorité des diagnostics d’import pour les versions futures. **396 contrôles historiques sur 402 passent localement**. Les six autres s’arrêtent sur des ressources absentes du checkout : un atlas d’archive Homeworld et cinq contextes/capsules historiques Save11/12. Aucun de ces six tests n’est annoncé réussi ; les préimages et leur validation restent intactes.

Un workflow `planetary-regressions-v2.yml` rejoue toutes les suites `planetary-*.test.mjs` séquentiellement avec les dépendances verrouillées. Il conserve les versions, le SHA, les logs, les JUnit et des rapports natifs séparés. Le browser est requis pour la preuve React de session. Le manifeste runtime officiel reste un contrôle distinct : ses octets doivent venir du générateur CI et être admis séparément après revue, sans recalcul depuis cet overlay incomplet.

L’assemblage esbuild du client avait réussi avant les deux derniers raccords natifs. Les deux tentatives finales locales se sont arrêtées avec `The service was stopped`, dont une sans autre test actif. Aucune erreur de source n’a été fournie par ces arrêts, mais aucun succès local final n’en est déduit. Le typage et le build de S2 ont ensuite été confirmés par leurs jobs CI propres. Le lint global et la qualification des sources ultérieures restent des contrôles séparés.

## Historique du premier lot V1 — fonctionnalités et preuves conservées

| Domaine | Code et comportement | Preuve / limite |
| --- | --- | --- |
| Catalogue | 92 corps, 18 systèmes, 7 secteurs ; 44 identités historiques conservées | Validateur de catalogue, export calculé et 8 tests |
| Routes | 24 liaisons dont neuf nouvelles ; les six systèmes ajoutés possèdent des retours | Voyage réel via réducteurs vers les 18 systèmes et retour ; acquisition native du vaisseau dans la fixture |
| Horloge | Temps monotone de jeu actif, propriétaire de campagne, pauses et refus du rattrapage hors ligne | Tests de cadence, interruptions, checkpoint occupé et échec d’écriture |
| Orbites | Projection absolue, mouvements lents, parent des lunes, jour local et saison | Déterminisme après JSON, parents inversés, cycles rejetés, conditions polaires finies |
| Navigation | Carte, cible suivie par identité, anneaux, radar, scans, amarrage et chasses spatiales au même instant | Comparaison des 92 corps à plusieurs temps ; ancienne position refusée |
| Stations | Les relevés mémorisent leur temps ; migration des relevés historiques | Trois observations à des temps distincts, rechargement et approche réelle ; six ports historiques préservés |
| Reconnaissance | 40 profils, 12 terrains, 80 choix de voie ; insertion, abri, deux scans, balise et extraction | 80 définitions validées et 80 parcours natifs terminés avec extraction et checkpoint/reprise ; conditions de départ fixes, détails dans `native-scene-validation-v1.json` |
| Conditions au départ | Jour/crépuscule/nuit, palette locale, vent borné et phase du danger ; état figé pendant la sortie | Conditions conservées dans le départ et le checkpoint ; pas de météo scientifique revendiquée |
| Reprise native | Snapshot de HuntCanvas lié au corps, à la voie et au run ; runtime des observations conservé | Position, santé, énergie, munitions, charges, temps et objectifs testés ; `dreadDriveV1` visuel est réinitialisé conformément au codec existant |
| Journal | Sites observés, camp, voies, visites, extractions et temps local cumulés | Retours reçus une seule fois ; objectifs étrangers, retours incohérents et replay rejetés |
| Persistance | Candidature exacte retenue, confirmation de lecture, protection contre écrasement et retour en arrière | Tests sur le vrai `writeSaveWithStatus`, y compris échec après écriture et autre session |
| Interface | Dossier de planète, briefing, scène, pause, reprise et rapport dans GameClient | Assemblage des modules réussi ; 30 contrôles navigateur avec les composants et le stockage réels, sous une clé QA distincte ; parcours global non certifié |
| Art | 24 nouvelles planètes représentées, une lune et une géante dédiées ; anciens portraits conservés | 26 cadres inspectés à 160/44/32 px ; 78 instances ; fallback testé ; validation artistique humaine non attribuée |
| Accessoires | Balise, abri, caisse et scanner placés avec rectangles source et pivots | PNG réel 2172 × 724, 320 placements dans 80 scènes contrôlés |
| Découverte | Nouvelle entrée dans les ajouts récents de `/dev` | Accès annoncé en campagne, avec les conditions normales d’acquisition et de voyage |

## Validation exécutée sur le premier lot V1

**168 tests automatisés distincts ont réussi** : 85 tests de catalogue, temps, navigation, accès, données, art et persistance, puis 83 tests du moteur natif. Le groupe de 167 tests avait passé avant la dernière revue ; les 83 tests natifs ont été réexécutés après les corrections finales de checkpoint, avec un cas supplémentaire de verrouillage clavier/manette. Le rapport natif et l’export du catalogue correspondent aux empreintes finales du moteur et de son test.

Les **30 contrôles du banc navigateur** couvrent notamment les deux refus d’écriture (premier checkpoint et pause), le même candidat après réessai, la suspension, le rechargement complet et la reprise de la position et des relevés. Pendant le refus, 22 contrôles natifs sont désactivés ; Échap ne relance rien. Cinq images consécutives n’augmentent ni les tentatives d’écriture, ni le temps, ni les octets sauvegardés. Les images du banc ne certifient pas les 134 ressources historiques absentes de l’overlay local ; aucun asset `planetary-v1` n’y manque et aucune erreur JavaScript n’est apparue.

Le contrôle final d’assemblage de `GameClient` par esbuild a réussi. Il omet les CSS et résout explicitement deux modules historiques dont les noms ne diffèrent que par la casse ; il ne remplace ni le typage ni la construction de production. Les suites historiques `space-stations-recon-v3`, `space-traffic-patrol-v3` et `dev-travel-recent-additions-20261210` ont des attentes de catalogue actualisées mais ne sont pas incluses dans les 168 tests exécutés.

## Ce qui restait à qualifier au dépôt du premier lot V1

- **Typage complet et construction de production** : les essais locaux avaient été interrompus par la mémoire. Le succès ultérieur du typage et du build de `b07e940` est consigné plus haut ; il ne se transmet pas automatiquement aux modifications V2.
- **Parcours global dans GameClient** : les tests du moteur, de la persistance, de l’accès et des composants ne suffisent pas à certifier tous les chemins de menus, imports, changement de campagne et appareils physiques. Les recettes restent documentées.
- **Revue artistique humaine** : les cadrages ont été inspectés et les erreurs de chargement testées ; les marqueurs `humanArtValidated` restent faux.
- **Auxiliaires** : les nouveaux corps sans portrait dédié utilisent un symbole de leur type ; ce sont des corps cartographiques, sans contenu de surface inventé.

## Suite de production définie dans la bible

| Extension | Prochaine preuve attendue |
| --- | --- |
| Régions supplémentaires et insertions alternatives | Le premier raccord V2 est réalisé ; approfondir ensuite chaque région avec des rencontres propres et des accès liés aux capacités |
| Grottes et intérieurs | Les intérieurs V2 à porche commun sont parcourus ; restent les réseaux par étage et les transferts de charge/compagnon |
| Faune et population propres | V4 conserve les deux espèces voyageuses et leurs 120 individus, puis ajoute dix contacts de quatre profils sur huit sites ; restent les rosters locaux approfondis, horaires, groupes et populations situées |
| Camp durable et logistique | Installation, stock borné de kits, dépôt de doses scellées et recharge confirmée des outils Wolf raccordés ; restent réparation, objets libres, trophées et récupération de biens perdus |
| Montures, véhicules et compagnons | Trajets compatibles avec les volumes, stationnement réel et retour du même individu |
| Météo, saisons et marées approfondies | Effet local annoncé, refuge, durée bornée et solution de retrait jouée |
| Chasses longues et quêtes | Rencontres, branches, échecs et récompenses propres aux nouvelles missions |
| Économie et guerre | Transaction ou conséquence issue d’un résultat effectivement confirmé, sans récompense par simple déplacement d’icône |

Les palettes, les éclairages et les effets ne sont jamais comptés comme des mondes ou modèles supplémentaires. Les noms et les profils nouveaux sont des créations du projet ; aucune planète originale n’est présentée comme une reproduction canonique 1:1.

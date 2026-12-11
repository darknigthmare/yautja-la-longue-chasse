# Rencontres régionales V4 — suite additive de la faune

## État courant qualifié — 11 décembre 2026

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

L'[admission documentaire séparée](../../qa/current-integration-20261208/README.md), parent de ces notes, conserve le candidat exact `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` et les preuves CI. Son contrôle officiel `--check` sur la tête documentaire finale reste **à observer au gel de ces notes**. La [PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) reste **en brouillon, sans fusion ni déploiement**.

## But et périmètre retenu

La suite conserve l'animal régional V3 et ajoute des contacts sur des sites dont
l'occupation hostile est déclarée. Une scène possède **un à trois acteurs de rencontre** :
l'individu historique en premier, puis au plus deux contacts supplémentaires.
Le choix dépend du site ; une nouvelle visite ou l'autre voie retrouve les mêmes identités.

Les quatre profils supplémentaires existent déjà dans le catalogue V8. Leur raccord
ne crée aucune espèce, planche, recoloration ou variante graphique supplémentaire.
Les habitants neutres restent hors de ce peuplement hostile. Aucune incursion
supplémentaire n'est attribuée aux régions de Vardos III ou de Vardos VII.

| Identité de catalogue | Nom existant | Place dans le contrat V4 |
| --- | --- | --- |
| `common--interplanetary-scavenger` | Charognard interplanétaire | Animal historique V3 conservé |
| `common--spore-tick` | Tique à spores voyageuse | Animal historique V3 conservé |
| `common--colonial-patrol` | Patrouilleur colonial itinérant | Contact supplémentaire d'un site explicitement hostile |
| `common--weyland-security-synth` | Synthétique de sécurité corporatif | Contact supplémentaire d'un site explicitement hostile |
| `common--wandering-xeno-drone` | Drone xénomorphe errant | Contact supplémentaire d'un site explicitement hostile |
| `common--bad-blood-scout` | Éclaireur Bad Blood nomade | Contact supplémentaire d'un site explicitement hostile |

La provenance des noms et des profils reste le [catalogue existant](../../../app/game/ecologyV8.ts).
Le tableau des sites du domaine V4 détermine leur implantation. La description narrative d'un profil ne constitue pas à elle seule
une preuve de renforts, de grimpe, de pièges ou de vol de trophée dans cette scène.

## Implantations du domaine V4

Le raccord retenu porte sur **huit sites de quatre mondes**, avec dix contacts
supplémentaires. Les 120 individus animaux historiques restent présents : le total
est donc **130 identités régionales**, partagées entre les deux voies, et six
profils de catalogue. Les tests de domaine vérifient ces identités et les 240
compositions de voie ; ce décompte ne signifie pas que 240 parcours physiques
ont été joués.

| Monde et région | Site existant | Contacts ajoutés | Situation déclarée de campagne |
| --- | --- | --- | --- |
| Ferrum-6, région 1 | Carrière de la Limaille | 1 synthétique de sécurité | Unité de récupération hostile |
| Ferrum-6, région 3 | Tube de lave froid | 1 drone xénomorphe | Intrusion depuis une cargaison |
| Nivalis-C, région 1 | Station météo de la toundra | 2 patrouilleurs coloniaux | Patrouille extérieure armée et hostile |
| Nivalis-C, région 3 | Chambre de la banquette glacée | 1 drone xénomorphe | Intrusion depuis leur soute |
| Acheron-Tau, région 1 | Cour des Strates Muettes | 1 éclaireur Bad Blood | Incursion d'un rival nomade |
| Acheron-Tau, région 3 | Salle de drainage | 2 patrouilleurs coloniaux | Groupe extérieur de récupération hostile |
| Acheron-Êta, région 1 | Arches de l'Aqueduc Muet | 1 synthétique de sécurité | Unité de récupération hostile |
| Acheron-Êta, région 3 | Salle de drainage | 1 éclaireur Bad Blood | Incursion d'un rival nomade |

Ces incursions sont des situations originales de la campagne. Les acteurs ajoutés
ne désignent ni les civils du lieu ni ses anciens bâtisseurs. Le système Vardos
reste exclu de ces ajouts. Les régions sans entrée dans ce tableau conservent leur
unique contact animal historique.

La table `PLANETARY_FAUNA_SITES_V4` du [domaine V4](../../../app/game/systems/planetaryFaunaV4.ts)
porte ces emplacements. Les identifiants ajoutés suivent
`<regionId>-contact-v4-<clé-du-contact>` ; deux patrouilleurs d'un même site
possèdent donc deux clés distinctes.

## Identités, reprise et migrations à préserver

L'individu `<regionId>-fauna` conserve son identité, son espèce, sa blessure,
son observation et sa première date d'observation. Il occupe le premier rang du
tableau de contacts. Les acteurs ajoutés reçoivent des identifiants distincts et
stables, communs aux deux voies de la région.

La représentation V4 utilise `contacts[]` pour la progression régionale et un
rapport `planetaryEncounterReportV4` pour les rencontres. Le journal d'expédition,
les identifiants `exp4-` et `px4-` et le marqueur natif `planetarySceneV4` doivent
lier le départ, le checkpoint et le rapport à la même version et à la même scène.

| Situation | Comportement attendu |
| --- | --- |
| Sortie V1/V2/V3 encore active | Reprise et clôture sous son contrat original ; aucune conversion pendant la scène |
| Journal V3 clôturé | Migration au format V4 en conservant exactement l'individu historique |
| Dernier retour V3 | Conservation du reçu historique pour les contrats de cargaison ; un prochain retour V4 produit son propre reçu |
| Suspension et rechargement | Reprise des corps natifs, identités, blessures et observations confirmées |
| Revisite par l'autre voie | Même liste ordonnée de contacts ; aucune résurrection ni guérison implicite |
| Rapport incomplet, étranger ou réordonné | Refus avant écriture ; aucun crédit ou remplacement silencieux d'un contact |
| Panne de confirmation | Conservation du candidat exact et réessai sans appliquer deux fois ses conséquences |

Les anciennes sauvegardes V1/V2/V3, le dépôt à six places, le cargo scellé et la
recharge des outils Wolf doivent garder leurs contrats propres. Une rencontre ne
doit fournir ni dose, ni charge, ni cache, ni extraction par la seule présence ou
la mort d'un acteur. La compatibilité de ces raccords fait partie des vérifications V4.

## Corps natifs et ressources

Le moteur doit représenter chaque contact par son acteur réel, avec sa santé,
son activation, sa perception, son déplacement et son état de combat. Les rapports
de rencontre doivent lire ces acteurs. Les libellés du carnet et le dessin ne sont
pas propriétaires de la santé ou de l'observation.

Les quatre planches communes réutilisées sont :

- `public/game/sprites/v8/ecology/common/colonial-patrol-sheet.png` ;
- `public/game/sprites/v8/ecology/common/weyland-security-synth-sheet.png` ;
- `public/game/sprites/v8/ecology/common/wandering-xeno-drone-sheet.png` ;
- `public/game/sprites/v8/ecology/common/bad-blood-scout-sheet.png`.

Leurs dimensions, cadres, alpha, pivots et états réellement consommés doivent être
vérifiés sur les objets de la base. Les deux planches animales V3 restent conservées.
La réutilisation technique et l'inspection des poses ne constituent pas une nouvelle
approbation artistique humaine.

## Vérification du complément

Le [workflow planétaire](../../../.github/workflows/planetary-regressions-v2.yml)
découvre déjà toutes les suites `tests/planetary-*.test.mjs`. La V4 conserve cette
découverte, le checkout du SHA source exact, l'exécution séquentielle et les journaux
JUnit séparés. Les suites historiques continuent à être exécutées sous leurs noms.

| Vérification | Point d'entrée | Résultat sur le source d122 |
| --- | --- | --- |
| Liste de contacts, sites, migration et validation des rapports | `tests/planetary-fauna-v4.test.mjs` | 11 tests réussis, inclus dans les 513 |
| Départ, writer, migrations, cargaison et recharge | `tests/planetary-v4-integration.test.mjs` | 7 tests V4 réussis, inclus dans les 513 |
| Acteurs multiples, scans indépendants, santé/mort, reprises et mauvais hôtes | `tests/planetary-native-fauna-v4.test.mjs` et `tests/helpers/planetary-native-v4.mjs` | 7 tests réussis, dont trois extractions physiques représentatives |
| Six PNG exacts, cadres, pivots et distinction anticipation/tir réel | `tests/planetary-fauna-sprites-v4.test.mjs` | 5 tests réussis, inclus dans les 513 |
| Ensemble planétaire et contrats historiques | `tests/planetary-*.test.mjs` | **28 suites / 513 tests PASS**, 513 cas JUnit |
| Anciens parcours faune, cargo et recharge | Recettes historiques du même job planétaire | **56 / 106 / 111 contrôles PASS** ; le cargo conserve son 404 console générique sans URL |
| Observation, blessure, reprise et revisite V4 par l'interface | `scripts/qa-planetary-fauna-browser-v4.mjs` | **110 contrôles PASS, quatre cas, 19 PNG** |
| TypeScript global, vraie production Next et HTTP | [Job 150030799432, run 48798757627](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798757627/job/150030799432) | **PASS** ; ses parcours GameClient propres sont également réussis |
| Inventaire officiel et admission distincte | Producteurs CI existants et revues des octets | Candidat d122 exact conservé dans le parent documentaire ; contrôle final `--check` à observer au gel, gardes inchangées |

Le [job planétaire 150030802477](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798758118/job/150030802477) rattache ces résultats au checkout direct d122. Les quatre cas V4 sont :

| Cas navigateur V4 | Profils supplémentaires exercés | Contrôles | PNG |
| --- | --- | ---: | ---: |
| Nivalis-C, région 1 | Deux patrouilleurs distincts | 29 | 6 |
| Ferrum-6, région 1 | Synthétique ; dépôt et refus de recharge d'un outil plein | 28 | 5 |
| Acheron-Tau, région 1 | Éclaireur Bad Blood | 26 | 4 |
| Ferrum-6, région 3 | Drone xénomorphe ; entrée intérieure native | 26 | 4 |
| Cohérence globale des sources et planches | Quatre cas et 889 empreintes sources concordantes | 1 | — |
| **Total** | **Quatre cas réussis** | **110** | **19** |

Les scans dépensent l'énergie native et enregistrent les individus ; les attaques blessent les acteurs réels. Le refus de checkpoint, le réessai du candidat exact, le rechargement complet et la revisite conservent leurs identités et conséquences. Les retours de ce banc sont des abandons, pas des extractions physiques. Les préparations de rang, équipement, arrivée antérieure, camps et caches restent déclarées. Les placements après départ ne concernent que la géométrie du joueur, sans injection de santé, d'observation, d'objectifs, d'horloge, d'identité ou de checkpoint.

La relecture distingue **cinq observations visibles** et **cinq blessures masquées par Pause**. Les contrôles natifs et `drawImage` établissent la blessure et sa frame ; les PNG masqués ne valent pas une inspection visuelle de cette pose. Les quatre carnets mobiles et la vue dépôt sont lisibles ; l'absence de débordement horizontal est vérifiée à 320 px. Les fichiers de reprise ne sont pas présentés comme des vues sans surcouche. Aucun nouveau geste de recharge ni accord artistique humain 1:1 n'est déclaré.

La recette navigateur utilise `tests/browser/planetary-fauna-v4.fixture.tsx`.
Son répertoire est défini par `PLANETARY_FAUNA_V4_QA_OUT` et son navigateur par
`PLANETARY_UI_QA_CHROMIUM`. Dans la CI, cette dernière valeur provient de la
découverte Chromium existante du job. Le rapport racine est `summary.json`,
avec `supervisor.json` et des sous-dossiers par scénario contenant observations,
captures, `observed-assets.json` et limites du parcours réellement joué. Chaque
scénario dispose de son processus Node/Chromium et d'une garde de 240 secondes ;
un échec ou un dépassement reste un échec dans l'agrégation.
L'artefact dédié conserve aussi le journal, même en cas d'échec. La recette finale
avait réussi sa vérification de syntaxe et son lint avant publication. Le PASS
navigateur repose désormais sur les quatre cas complets du run d122, pas sur ces
seuls contrôles de source.

### Historique local du 11 décembre 2026 — avant publication

Les [preuves locales conservées](v4/validation-20261211/README.md) totalisent
**92 tests unitaires distincts** : 11 de domaine V4, 7 natifs V4, 5 de sprites et
69 de raccord et de compatibilité. Ces 69 remplacent les passages précédents de
23 et de 46 ; ils ne s'y ajoutent pas. Le total attendu de la découverte CI était
513 tests dans 28 suites si les suites historiques restaient inchangées. Ce nombre
était alors une attente ; il a ensuite été obtenu et relu dans la CI d122. Les
92 tests locaux ne s'ajoutent pas aux 513 tests distants.

Le premier parcours navigateur V4 s'est interrompu au quatrième scénario après
65 contrôles et trois scénarios achevés ; il ne qualifie pas la V4. Les 71 ressources
historiques absentes du checkout local ont toutes un objet dans la base Git ; elles
représentent 11 596 578 octets et sont maintenant explicitement sélectionnées par
le sparse CI. Seules sept appartiennent à l'inventaire admis, qui reste intact.
Ce constat ne démontre pas à lui seul la cause de l'arrêt de Chromium. La reprise
isole un processus par scénario et conserve des observations de ressources.
Le passage V4-02 a ensuite été interrompu après 31 contrôles partiels au second
patrouilleur de Nivalis, sans rapport final ni cause établie. Le diagnostic natif
ponctuel de ce double contact a réussi 12 étapes en 3,12 secondes ; il ne teste
ni le rendu ni le navigateur et ne s'ajoute pas aux 92 tests unitaires. À ce stade,
la publication en brouillon devait permettre la qualification du vrai SHA sur un
runner CI indépendant ; le navigateur local restait explicitement non qualifiant.
La troisième tentative supervisée reste globalement FAILED : Nivalis réussit
29 contrôles et six captures sans erreur JS/console/ressource manquante, puis
Ferrum/synth rencontre un crash Chromium après deux contrôles à l'entrée native.
Les deux derniers cas ne sont pas joués. Le nettoyage est terminé, la cause reste
inconnue et les 31 contrôles partiels ne constituent pas une qualification V4
complète. Les rapports et journaux diagnostiques sont conservés sans leurs captures.

Les rapports locaux peuvent indiquer `sourceCommit: 26786298…`, car HEAD désignait
encore la base pendant que la V4 était dans l'arbre de travail. Leurs empreintes de
fichiers identifient le contenu réellement testé. Aucun résultat V4 n'est imputé
au commit de base. Les parcours historiques V3, cargaison et recharge ont ensuite
été rejoués sur d122 avec 56/106/111 contrôles réussis ; les preuves précédentes
restent attachées à leur propre source.

### Historique distant du 11 décembre 2026 — source d002

Le premier source V4 `d0029e98450a982659b99e319528736cbfd984e3` conserve son échec de qualification : 513 tests et les parcours historiques avaient réussi, puis la garde d'attribution console avait refusé le favicon 404 après les actions de Nivalis. Aucun crash n'est déduit de cet échec CI. Le typage global refusait aussi les affinements du lecteur JSON et de deux fixtures historiques ; Next avait été sauté. Le [correctif ciblé](CORRECTION_CI_V4_20261211.md) a conservé les gardes et ajouté la réponse HTTP 204 à la seule route favicon. Les succès de d122 ne réécrivent ni d002 ni les essais locaux.

## Historique du 11 décembre 2026 — qualification de la base recharge

La [source recharge `359cec26`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/359cec2608c572e363d158f4eb7e42177fb87166)
a réussi **482 tests dans 24 suites**, puis les parcours faune **56**, cargaison **106**
et recharge **111**, dans son [job planétaire](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48769283562/job/149928948911).
La cargaison conserve une erreur console HTTP 404 générique non attribuée.
Le [job raccords direct](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48769284473/job/149929045845)
a réussi le typage de toute l'application et la véritable construction Next sur cette source.

L'admission `26786298` a ensuite réussi le [job intérieur complet](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48779966802/job/149965520060),
dont inventaire, construction Next/TypeScript et parcours natif annoncé à 17 contrôles
dans son journal final. Le [job d'inventaire raccords](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48779966833/job/149965520773)
a également réussi et reproduit le SHA256
`779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c`.
Le [job raccords complet](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48779966833/job/149965521175)
et les [capsules](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48779966907/job/149965521064)
sont également terminés avec succès selon leurs métadonnées API.
Les [preuves admises de la recharge](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/2678629878aa8983c9c9f3e447a47a278a08c7bf/docs/qa/current-integration-20261208)
restent inchangées. Ces résultats qualifient cette base historique ; les preuves
V4 acquises ensuite sur d122 sont identifiées séparément dans l'état courant.

## Publication et limites de portée

Le source correctif d122 est publié et possède ses résultats propres. Le candidat officiel a été produit par CI et fait l'objet de revues séparées. Dans le run raccords `48798757627`, le job de vérification `150030799432` est réussi ; le job producteur `150030798613` a conservé le candidat, puis le contrôle de concordance avec l'ancien inventaire commité a échoué. Le run complet n'est donc pas annoncé réussi.

L'[admission documentaire](../../qa/current-integration-20261208/README.md) constitue le parent distinct de ces notes et conserve le candidat exact `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` avec ses preuves. Son contrôle officiel `--check` sur la tête documentaire finale reste à observer au gel de ces notes. L'inventaire n'est pas recalculé depuis le checkout local partiel : ses octets CI exacts, leur delta et les revues sont conservés sans modifier les gardes ni leurs assertions.

La suite porte sur des rencontres de reconnaissance, leur identité et leur
persistance. Les communautés civiles, le commerce, les services, les migrations de
populations et les quêtes de faction gardent leurs propres travaux de production.
La PR #322 reste en brouillon ; aucune fusion ni aucun déploiement n’est déclaré.

Ce bilan courant qualifie le source d122 dans les limites exposées. Les sections
historiques conservent les gels locaux, d002 et l'ancienne base avec leurs dates et
résultats propres ; elles ne décrivent plus une qualification V4 encore à produire.

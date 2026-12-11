# Rencontres régionales V4 — suite additive de la faune

**État au gel source local du 11 décembre 2026 : 92 tests unitaires réussis, navigateur et CI en attente.** La base est
[`2678629878aa8983c9c9f3e447a47a278a08c7bf`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/2678629878aa8983c9c9f3e447a47a278a08c7bf),
l'admission documentaire de la recharge au camp. Son arbre applicatif est
`17a5e08f0600498f49af30dc5dcc16878ad19d5b`. Les résultats de cette base restent
distincts des vérifications à produire pour la V4.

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
Le tableau des sites du domaine V4 détermine leur implantation avant la
qualification. La description narrative d'un profil ne constitue pas à elle seule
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

| Vérification | Point d'entrée | État V4 local |
| --- | --- | --- |
| Liste de contacts, sites, migration et validation des rapports | `tests/planetary-fauna-v4.test.mjs` | 11 tests réussis |
| Départ, writer, migrations, cargaison et recharge | `tests/planetary-v4-integration.test.mjs` | 7 tests V4 réussis, inclus dans le passage commun de 69 tests |
| Acteurs multiples, scans indépendants, santé/mort, reprises et mauvais hôtes | `tests/planetary-native-fauna-v4.test.mjs` et `tests/helpers/planetary-native-v4.mjs` | 7 tests réussis, dont trois extractions physiques représentatives |
| Six PNG exacts, cadres, pivots et distinction anticipation/tir réel | `tests/planetary-fauna-sprites-v4.test.mjs` | 5 tests réussis |
| Observation, blessure, reprise et revisite par l'interface | `scripts/qa-planetary-fauna-browser-v4.mjs` | Qualification CI attendue : trois tentatives locales non qualifiantes |
| Lint des sources, tests natifs, fixture, recette et entrée `/dev` | Journaux séparés dans les preuves locales | Réussi sur les fichiers ciblés et la recette supervisée finale ; note Babel pour le moteur volumineux |
| TypeScript de toute l'application et construction Next de production | Contrôles de la future source exacte | À exécuter en CI après publication |
| Inventaire officiel et admission distincte | Producteurs CI existants et revues des octets | À produire après publication source |

La recette navigateur utilise `tests/browser/planetary-fauna-v4.fixture.tsx`.
Son répertoire est défini par `PLANETARY_FAUNA_V4_QA_OUT` et son navigateur par
`PLANETARY_UI_QA_CHROMIUM`. Dans la CI, cette dernière valeur provient de la
découverte Chromium existante du job. Le rapport racine est `summary.json`,
avec `supervisor.json` et des sous-dossiers par scénario contenant observations,
captures, `observed-assets.json` et limites du parcours réellement joué. Chaque
scénario dispose de son processus Node/Chromium et d'une garde de 240 secondes ;
un échec ou un dépassement reste un échec dans l'agrégation.
L'artefact dédié conserve aussi le journal, même en cas d'échec. La recette finale
a réussi sa vérification de syntaxe et son lint ; ce contrôle n'est pas un PASS
du navigateur.

Les [preuves locales conservées](v4/validation-20261211/README.md) totalisent
**92 tests unitaires distincts** : 11 de domaine V4, 7 natifs V4, 5 de sprites et
69 de raccord et de compatibilité. Ces 69 remplacent les passages précédents de
23 et de 46 ; ils ne s'y ajoutent pas. Le total attendu de la découverte CI est
513 tests dans 28 suites si les suites historiques restent inchangées. Ce dernier
nombre est une attente, pas un résultat CI déjà obtenu.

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
ni le rendu ni le navigateur et ne s'ajoute pas aux 92 tests unitaires. La source
pourra être publiée en brouillon avec son navigateur explicitement en attente,
afin d'obtenir la qualification du vrai SHA sur un runner CI indépendant.
La troisième tentative supervisée reste globalement FAILED : Nivalis réussit
29 contrôles et six captures sans erreur JS/console/ressource manquante, puis
Ferrum/synth rencontre un crash Chromium après deux contrôles à l'entrée native.
Les deux derniers cas ne sont pas joués. Le nettoyage est terminé, la cause reste
inconnue et les 31 contrôles partiels ne constituent pas une qualification V4
complète. Les rapports et journaux diagnostiques sont conservés sans leurs captures.

Les rapports locaux peuvent indiquer `sourceCommit: 26786298…`, car HEAD désigne
encore la base pendant que la V4 est dans l'arbre de travail. Leurs empreintes de
fichiers identifient le contenu réellement testé et devront correspondre au futur
commit source. Aucun résultat V4 n'est imputé au commit de base. Les parcours
historiques V3, cargaison et recharge rejoués sur la V4 seront rapportés séparément
lorsqu'ils seront terminés ; les preuves précédentes restent celles de leur source.

## Qualification de la base conservée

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
restent inchangées. Ces résultats qualifient la base ; le complément V4 devra être
rattaché à ses propres sources et preuves.

## Publication et limites de portée

La source V4 devra être publiée avant la production de son candidat officiel.
L'inventaire courant ne sera pas recalculé depuis le checkout local partiel.
Son éventuel remplacement demandera les octets CI exacts, la comparaison avec la
base, les revues indépendantes et une admission documentaire séparée. Les gardes
d'inventaire et leurs assertions restent intactes.

La suite porte sur des rencontres de reconnaissance, leur identité et leur
persistance. Les communautés civiles, le commerce, les services, les migrations de
populations et les quêtes de faction gardent leurs propres travaux de production.
La PR reste en brouillon pendant ce complément ; aucun déploiement n'est décrit ici.

Ce bilan décrit le gel local. Les [preuves distantes ultérieures](../../qa/current-integration-20261208/README.md)
identifient leur SHA source et l'admission correspondante.

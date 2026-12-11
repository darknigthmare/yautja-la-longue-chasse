# V285 — protocole existant d'admission de l'inventaire courant

**Lecture seule, 11 décembre 2026. Aucune admission ni génération V285 exécutée.**

## Conclusion opérationnelle

Les cinq comparaisons rouges peuvent être remises à jour par le protocole déjà
utilisé pour l'admission V278 : figer une source V285 `S`, produire le candidat
avec le workflow officiel, faire deux revues effectives et indépendantes de cet
artefact, puis créer un commit `A` limité au dossier d'admission. Il n'est pas
nécessaire de modifier le générateur, la déclaration de périmètre ou les gates.
La comparaison doit ensuite réussir sur `A` parce que tous les inputs runtime
de `S` restent identiques. Les tests situés après cette comparaison doivent
encore s'exécuter ; leur réussite future n'est pas acquise.

Le candidat V284 `e181d65f8fd5efa44cdf32b3717c72c3d12a31da` déjà conservé en CI
ne qualifie pas les nouvelles sources V285. Le working tree actuel n'est pas une
source admissible : les matérialisateurs et le contrôle courant comparent leurs
octets aux blobs exacts du HEAD. `S` doit contenir les modifications finales, les
nouveaux fichiers, les fixtures et les workflows avant la production officielle.

## Textes et mécanismes applicables

Sources lues au commit V284, sans les modifier :

- [Protocole V113](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/v113-production-proof-protocol.md)
  et [protocole V112](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/v112-production-proof-protocol.md) :
  sources stabilisées, preuves historiques inchangées, résultats bruts et
  périmètres explicités ; aucune assimilation entre candidat, intégration,
  qualification de gameplay et validation artistique.
- [README de l'admission courante](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/qa/current-integration-20261208/README.md)
  et [décision d'admission V278](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/qa/current-integration-20261208/admission.json) :
  précédent précis avec revue racine et revue secondaire indépendantes, artefact
  officiel brut, archive des anciens fichiers et commit limité au dossier d'admission.
- [Producteur officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/.github/workflows/assets-raccords-20261120.yml),
  [wrapper candidat](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/materialize-asset-raccords-20261120.mjs),
  [reçu candidat](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/lib/runtime-candidate-receipt-20261208.mjs),
  [matérialisation exacte](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/lib/exact-runtime-materialization-20261209.mjs).
- [Générateur V113](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/snapshot-runtime-v113.mjs),
  [générateur V112 hérité](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/snapshot-runtime-v112.mjs)
  et [empreinte des sources courantes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/scripts/check-hunt-integration-source-v112.mjs).

Le code du producteur vérifie la provenance et laisse obligatoirement le statut
`CANDIDATE_GENERATED_NOT_ADMITTED`, `admission: pending-independent-review`.
Il n'écrit pas de décision d'admission. Les deux revues sont le protocole
documentaire de l'admission courante ; aucun outil d'admission automatique ni
exigence de signature cryptographique supplémentaire n'apparaît dans ce workflow.
La preuve vérifiable est l'association commit/arbre, run/attempt/job/artefact,
octets exacts et contrôles indépendants ; un reçu rédigé à la place du producteur
ne satisfait pas ce protocole.

## Séquence proposée après gel technique

### 1. Figer la source `S`

Terminer et committer le lot V285, y compris les derniers rapports nécessaires au
lot, avant de générer. Conserver le commit source et son arbre Git. Vérifier
l'ascendance de la source admise actuelle
`648a12082152edb9309630912ac0dfdde391e50b`, ainsi que les 37 sources de PR déjà
retenues par l'admission précédente, directement ou par cette ascendance
transitive documentée. Ne pas modifier les inventaires protégés, les reçus de
pins publics, les déclarations ou les exclusions V17 pour obtenir un succès.

Le périmètre V113 énumère tous les fichiers actuels de `app/`, les entrées
héritées, la déclaration `scripts/runtime-v113-inputs.json` et ses vrais imports
relatifs, ainsi que les ressources publiques explicitement épinglées. La
déclaration V284 contient 3 081 `sourceInputs` ; ce n'est pas le nombre final de
fichiers du candidat. Les nouveaux tests et recettes V285 ne deviennent pas
automatiquement des lignes V113 parce que le runner les nomme comme chaînes :
la fermeture suit les vrais imports. Vérifier leur présence réelle dans le
candidat et, s'ils sont hors de ce périmètre, la décrire explicitement comme
dans l'admission V278. Le contrôle courant couvre tous les scripts/tests suivis.

### 2. Produire sur le runner existant

Le workflow PR `assets-raccords-20261120.yml` utilise le HEAD de la PR, Node 22,
un checkout non-cone partiel, le lock existant et un délai de 25 minutes pour le
job candidat. Son chemin normal fournit déjà l'artefact avant la dernière
comparaison avec l'ancien inventaire. Il peut donc être utilisé tel quel.

La variante existante `workflow_dispatch` avec `candidate_only: true` peut
produire seulement le candidat et désactiver le navigateur de ce workflow.
Elle doit viser exactement `S` et son identité doit être vérifiée dans le run.
Les deux branches de qualification existantes sont les seules exceptions push
codées : aucune extension de la liste ni nouvelle exception n'est nécessaire.
Ne pas revendiquer une qualification complète de PR pour un run candidate-only.

La séquence effective du job est :

```sh
node scripts/materialize-bible-runtime-20261203.mjs
npm ci --ignore-scripts --no-audit --no-fund
node --test tests/runtime-candidate-receipt-20261208.test.mjs tests/runtime-fingerprint-bounds-v113.test.mjs
# Le workflow exécute ensuite ses régressions existantes d'optique, voix,
# transport de carcasse et signatures physiques, sans en retirer de cas.
node scripts/materialize-current-prop-catalogue-20261203.mjs
node scripts/materialize-asset-raccords-20261120.mjs candidate
node scripts/snapshot-runtime-v113.mjs --check outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json
node scripts/check-hunt-integration-source-v112.mjs --current
git diff --exit-code -- docs/qa/current-integration-20261103/runtime-inputs.json docs/qa/current-integration-20261208/
```

`ASSET_RACCORDS_SOURCE_COMMIT` doit être le SHA `S` exact, identique au HEAD.
Les matérialisateurs refusent les chemins non sûrs, les doublons, les fichiers
irréguliers, les symlinks et les octets qui diffèrent des objets Git. Le wrapper
refuse toute ligne du dossier d'admission dans le candidat et vérifie que les
inventaires protégés restent inchangés. La matérialisation V19 vérifie les 800
paires master/runtime, les 258 PNG originaux et leurs pins ; leur présence
physique dans un checkout sparse ne définit pas leur admission.

Le workflow publie `asset-raccords-runtime-S`, comprenant le candidat complet,
le reçu de production, les journaux et les rapports de matérialisation. Toutes
les étapes de génération, reproduction, empreinte source et publication doivent
réussir. Sur le run PR normal, un échec limité à la comparaison avec l'ancien
inventaire est attendu avant admission et doit rester enregistré comme échec.
Un autre échec du producteur doit être résolu avant toute décision d'admission.

### 3. Deux revues réellement distinctes

Le [rapport racine précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/qa/current-integration-20261208/root-review.json)
et le [rapport secondaire précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/qa/current-integration-20261208/candidate-review.json)
fournissent les contrôles à reproduire. Deux agents peuvent réaliser ces revues
comme dans ce précédent, mais chacun doit lire et vérifier les preuves ; recopier
le résultat de l'autre ne constitue pas une seconde revue. Le protocole lu ne
réserve pas cette revue technique à un arbitre humain externe et ne lui confère
pas une approbation artistique.

Chaque réviseur doit, en lecture seule :

1. Récupérer lui-même les métadonnées GitHub du run, de l'artefact et du job ;
   confirmer `S`, l'arbre Git, run ID, attempt, job ID, artifact ID, taille,
   digest et résultats réels des étapes.
2. Vérifier le ZIP brut : SHA-256 et taille identiques aux métadonnées,
   intégrité CRC, noms uniques et sûrs ; conserver les octets téléchargés.
3. Vérifier le candidat et son reçu : tailles, SHA-256, Git blob, comptes et
   somme des octets, entrées uniques ordonnées, statut brut non admis, commande
   officielle avec exit code 0, inventaires protégés inchangés et absence
   d'autoréférence au dossier d'admission.
4. Comparer chaque ligne à l'inventaire V278 réellement admis. Toute ligne
   nouvelle/modifiée doit être directement hashée à partir du blob exact de `S`.
   Pour une ligne inchangée, établir à la fois l'identité de la ligne et du blob
   Git entre la source précédemment revue et `S`. Cette méthode, déjà utilisée
   V278, évite de relire des gigaoctets d'assets immuables. Toute suppression ou
   altération de pin public/historique exige une justification conforme aux
   règles existantes ; elle ne peut être avalisée par un nouveau hash seul.
5. Recalculer indépendamment l'empreinte complète des sources courantes et la
   comparer au journal officiel `PASS_CURRENT_SOURCE_INPUTS`. Son périmètre
   comprend app/scripts/tests/build/worker, les configurations racine et les
   deux workflows expressément nommés par le script. Il ne couvre pas tous les
   workflows ; vérifier directement les fichiers de CI modifiés et leur
   présence dans le candidat. Répertorier séparément les nouveaux tests/recettes
   hors inventaire V113, avec tailles, SHA-256 et Git blobs.
6. Vérifier l'ascendance, la préservation des sources retenues, les 11 exclusions
   V17 existantes et les preuves historiques. Écrire son propre rapport de revue
   et ses contrôles de delta, sans fabriquer de candidat, modifier de refs,
   modifier des sources ou écrire la décision d'admission.

La source et l'artefact sont communs ; les vérifications et conclusions doivent
être séparées. Toute divergence empêche la composition de l'admission jusqu'à
explication. Le statut global du job producteur et ses échecs historiques ne
doivent pas être réétiquetés. Les tests de gameplay V285 et les captures conservent
leurs propres reçus et limites.

### 4. Composer l'admission puis vérifier le commit `A`

Après accord des deux revues, archiver octet pour octet les fichiers de
l'admission V278 qui vont être remplacés, avec un manifeste de leurs tailles,
SHA-256 et chemins. Le précédent a archivé 40 fichiers sous un sous-dossier
`history/` propre à sa source ; conserver toutes les histoires antérieures, les
preuves cliniques et `post-admission-v274/`. Le nouvel archivage doit être calculé
sur l'état réel du dossier et n'est pas limité par ce nombre historique.

Copier **les octets exacts du candidat officiel** comme nouvel inventaire courant.
Conserver le reçu brut `CANDIDATE_GENERATED_NOT_ADMITTED` et les logs inchangés.
Écrire une nouvelle `admission.json` qui porte seule la décision, les deux revues,
le commit/arbre `S`, la provenance distante, les hashes d'artefacts et les limites.
Documenter explicitement l'absence de certification artistique et les preuves
de gameplay séparées. Le [contrôle de composition précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/qa/current-integration-20261208/v278-review/composition-review.json)
montre comment vérifier les archives exactes, le ZIP, les reçus, les liens locaux
et le périmètre des modifications avant publication.

Créer `A` avec uniquement des changements sous
`docs/qa/current-integration-20261208/`. Toute correction d'application, script,
test, workflow ou autre input entre `S` et `A` impose un nouveau `S` et un nouveau
candidat. Ce dossier est exclu du périmètre du candidat ; ne pas l'ajouter à la
déclaration. Exiger les résultats distants sur `A`, sans modifier les commandes
de comparaison.

| Workflow / job | Contrôle d'inventaire existant |
| --- | --- |
| `clan-quest-dialogue.yml` | Matérialisation V281/V19 puis `snapshot-runtime-v113.mjs --check` sur l'inventaire courant ; typecheck, lint et gameplay ensuite. |
| `pod-systems.yml` | Même contrôle exact avant génération de sa preuve propre. |
| `assets-raccords-20261120.yml` | Génération et reproduction officielles, puis comparaison obligatoire au nouvel inventaire courant. |
| `ship-interior-25d.yml` | Snapshot local de recette et comparaison exacte à l'inventaire courant. |
| `audit-v94.yml`, groupe `models` | Matérialisation complète, comparaison exacte, puis tests V113 courants ; l'agrégateur dépend aussi des autres groupes. |

Les cinq workflows déclarent déjà `docs/qa/current-integration-20261208/**` dans
leurs paths. L'admission seule peut donc déclencher les contrôles existants.
Un vert d'inventaire ouvre leur suite ; il ne garantit pas a priori tous leurs
tests qui étaient précédemment bloqués.

## Coûts matériels et observations

Ces chiffres proviennent du [job producteur V284](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48581837034/job/149277405443),
de son artefact et d'une lecture du checkout actuel. Ils constituent un ordre de
grandeur pour V285, pas une mesure d'un candidat V285 qui n'existe pas encore.

| Ressource | Observation |
| --- | ---: |
| Inventaire officiel V284 | 6 742 fichiers, 2 764 309 338 octets d'entrées ; JSON 1 306 469 octets |
| Matérialisation V19 + sources natives | 2 502 fichiers, 2 097 536 071 octets ; 800 paires, 258 PNG originaux |
| Matérialisation déclarée du wrapper candidat | 3 082 fichiers, 1 635 182 297 octets |
| Empreinte complète des sources V284 | 6 375 fichiers, 203 022 912 octets |
| Artefact officiel V284 `16427078208` | 1 321 395 octets ; SHA-256 `9a355ec9e95a1ef10f291d27e091eee8fabd7793c3b2d348cc52ac1c72b8babb` |
| Générateur seul, V284 | 6,916 s, de 16:27:18.218 à 16:27:25.134 UTC le 10 décembre |
| Reproduction V284 | Environ 6,55 s selon les timestamps du journal |
| Job producteur V284, mise en place jusqu'à comparaison | Environ 3 min 31 s dans ce run ; borne configurée 25 min |
| Disque `/workspace`, observation locale | 20 Gio, environ 1,4 Gio disponibles, 93 % utilisés |
| Fichiers de l'inventaire V278 absents localement | 3 043 fichiers, 2 651 448 144 octets, dont 1 733 fichiers publics |

Les ensembles de matérialisation se recouvrent : **ne pas additionner** leurs
volumes. Le checkout ne dispose pas de l'espace pour matérialiser tous les inputs
déjà admis ; la voie GitHub existante convient mieux. Le téléchargement de
l'artefact et la revue des deltas coûtent quelques mégaoctets, plus les blobs
nouveaux/modifiés à vérifier et l'empreinte source d'environ 203 Mo, au lieu de
rehydrater l'intégralité du runtime.

Le lecteur de hash V112 partagé est borné à quatre fichiers simultanés et à des
buffers de 256 Kio, soit 1 Mio de buffers de hash. Ce chiffre ne décrit pas la
mémoire totale de Node, TypeScript ou npm. La revue de sources peut traiter les
blobs séquentiellement ; aucun build Next ni navigateur n'est requis pour
admettre l'inventaire technique. Les recettes et contrôles de gameplay restent
des qualifications distinctes.

## État de cette étude

Aucune commande de matérialisation globale, de génération de candidat, de
réécriture d'inventaire, de dispatch, de relance ou de modification de ref n'a été
exécutée pour cette étude. Aucun fichier de politique ou du dossier d'admission
n'est modifié. La décision suivante est une coordination technique : figer `S`
quand tous les lots V285 sont terminés, puis utiliser le producteur existant et
les deux revues indépendantes.

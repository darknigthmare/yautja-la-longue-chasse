# Preuves locales — rencontres régionales V4

**État au gel source local du 11 décembre 2026.** Ce dossier retient les
passages unitaires et lint obtenus ainsi que les diagnostics clairement séparés.
Les trois tentatives navigateur locales restent non qualifiantes ; la publication
source et sa qualification CI sont en attente à ce gel. Aucun PASS navigateur V4
complet local n'est revendiqué. La note de portée est
[Rencontres régionales V4](../../RENCONTRES_REGIONALES_V4.md).

## Source réellement testée

La base de travail est `2678629878aa8983c9c9f3e447a47a278a08c7bf`. La V4 a été
exécutée dans son arbre de travail modifié avant la création du commit source.
Un champ `sourceCommit` égal à cette base dans un rapport local décrit donc HEAD,
pas le contenu V4 publié. Les empreintes des rapports (`sourceFilesSha256`, `sourceSha256` ou
`sourceHashes`) servent à relier les octets testés au futur commit source ; les rapports
originaux sont conservés sans réécriture. La preuve CI utilisera ensuite le SHA
source effectivement extrait par GitHub Actions.

Le [reçu de conservation](retained-final-inputs.json) associe chaque fichier retenu
à son original, sa taille et son SHA256. Un suffixe `.gz` conserve le journal UTF-8
complet : sa décompression doit reproduire les octets et l'empreinte indiqués.
Le [gel indépendant des 25 chemins de code, tests et workflow](source-code-freeze.json)
reproduit leurs tailles, SHA256 et blobs Git ; ils ont été comparés aux fichiers
retenus avant la publication. Le fichier `SHA256SUMS` permet de vérifier tous les
écrits de ce dossier. Ces reçus ne constituent ni un inventaire runtime ni une admission.

## Résultats unitaires retenus

| Passage final | Résultat | Preuve et portée |
| --- | --- | --- |
| Domaine V4 | 11 réussis, 0 échec/ignoré | [Résumé](domain/summary.json) et [journal](domain/domain-02.log.gz) : 240 compositions, 130 identités, 120 corps V3 conservés, dix contacts supplémentaires sur huit sites, migrations et gardes |
| Corps natifs V4 | 7 réussis, 0 échec/ignoré | [Rapport](native/report.json) et [journal](native/tests.log.gz) : scans indépendants, blessures, mort, reprise, refus de corps étrangers, trois extractions représentatives |
| Sprites V4 | 5 réussis, 0 échec/ignoré | [Journal final](sprites/tests.log.gz) : six PNG existants, alpha et cadres, pivots, poses, interruption blessure/mort et flamme limitée au tir exécuté |
| Raccords et compatibilité communs | 69 réussis, 0 échec/ignoré | [Journal final](compatibility/tests.log.gz) : domaines/natif V3, cargaison, recharge, dispatch, persistance et intégration V4 |

Le total est **92 tests unitaires distincts**. Le passage commun de 69 remplace
les exécutions antérieures de 23 et de 46 ; elles restent des diagnostics scratch
et ne sont pas ajoutées au total. Ces tests seront à leur tour inclus dans le
compte CI, sans être additionnés aux mêmes tests réexécutés. Les 240 compositions
vérifiées par le domaine ne représentent pas 240 explorations physiques filmées.

## Lint conservé

Les journaux et la liste des fichiers contrôlés figurent dans le reçu : domaine,
sept fichiers natifs et de test, moteur, six fichiers UI/recette, puis l'entrée
`app/dev/recent-additions.ts`. Les commandes ont terminé avec le code zéro.
Les journaux vides signifient une exécution sans diagnostic, avec le code de sortie
confirmé dans le reçu. Le moteur produit une note du générateur Babel au-delà de
500 Ko ; le passage final utilise un plafond Node de 1 536 Mio. Un essai antérieur
avec un plafond de 768 Mio a épuisé sa mémoire et reste non qualifiant, hors de ce
dossier. Le lint ne remplace ni le typage de toute l'application ni sa construction.
La recette supervisée finale `5e18755238e41502d73a44483af50b121f166006d67fb0ed2a479f53ba1c63da`
a ensuite réussi `node --check` et son lint séparé, dont les journaux sont conservés.
Le journal UI02 reste applicable aux cinq autres fichiers inchangés ; le nouveau
passage remplace sa portée pour la recette. GameClient et save.ts sont couverts
par les tests de raccord, mais aucun lint de ces deux fichiers n'est revendiqué ici.

## Conservation des entrées historiques

Le [contrôle des entrées inchangées](unchanged-inputs.json) compare 37 fichiers
matérialisés à leurs objets Git de base : six modules historiques, deux helpers,
six planches de contacts, 21 fichiers de génération/gardes/workflows officiels,
et les deux fichiers d'inventaire/admission courants. Tous reproduisent exactement
leur blob de base. La déclaration publique V113 supplémentaire reste sparse :
son contrôle porte sur l'identité de son blob dans l'arbre de base et l'index,
avec un diff vide ; ses octets locaux n'ont pas été lus ni matérialisés.

## Navigateur et ressources : état avant le passage final

Le [rapport V4-01](diagnostics/browser-local/attempt-01-summary.json.gz) a conservé
trois scénarios achevés et 65 contrôles, puis Chromium s'est
interrompu dans le scénario intérieur de Ferrum. Il reste incomplet et n'est pas
retenu comme preuve de réussite. Les 71 ressources historiques absentes du
checkout ont toutes été retrouvées dans Git à la base exacte. Leur [matérialisation ciblée](historical-assets/summary.json) est terminée :
71 fichiers, 11 596 578 octets, tous identiques à leur objet de la base. Le
[manifeste](historical-assets/manifest.json) et le [reçu par fichier](historical-assets/materialized.jsonl)
conservent leurs empreintes ; la [liste sparse](historical-assets/sparse-paths.txt)
correspond aux chemins ajoutés au workflow. La reprise utilise un Chromium séparé
par scénario. Aucun PNG ni inventaire admis n'est modifié. La présence de ces ressources manquantes ne prouve pas à
elle seule l'origine de l'interruption du navigateur.

Le passage final devra conserver `summary.json`, `observed-assets.json`, les
captures, les préconditions de la fixture, les placements contrôlés du joueur,
les actions réelles et les limites observées. Le passage V4-02 a ensuite été interrompu avec 31 contrôles partiels, après
l'observation du second patrouilleur de Nivalis. Le processus d'origine n'a produit
ni rapport final ni exception terminale. Le [reçu d'interruption](diagnostics/browser-local/attempt-02-interruption.json) et
son [journal](diagnostics/browser-local/attempt-02.log.gz) ne concluent ni à
une erreur de gameplay, ni à un crash Chromium, ni à une panne de mémoire.
Les captures intermédiaires restent hors de ce paquet ; leurs empreintes sont
consignées dans les rapports diagnostiques. La recette finale exécute quatre processus Node et Chromium distincts, commence
par Nivalis et impose une garde de 240 secondes par scénario. Le `summary.json`
racine agrège les quatre résultats ; `supervisor.json` et les sous-dossiers
conservent progression, sources, ressources et captures. Tout échec ou dépassement
reste un échec. Cette recette doit fournir sa propre
qualification sur le futur SHA source. Aucun PASS navigateur V4 local n'est acquis.

Le [passage supervisé V4-03](diagnostics/browser-local/attempt-03-summary.json.gz)
est globalement **FAILED**. Son [reçu final](diagnostics/browser-local/attempt-03-receipt.json)
fixe les empreintes des fichiers du run et du journal. Nivalis, joué en premier, a réussi 29 contrôles et
produit six captures, sans erreur JavaScript, console ou ressource HTTP manquante.
Ferrum/synth a ensuite rencontré un événement réel de crash Chromium à l'entrée
native après deux contrôles ; les deux derniers cas n'ont pas été joués. Les
31 contrôles partiels ne qualifient pas les quatre profils. Le
[superviseur](diagnostics/browser-local/attempt-03-supervisor.json.gz) et le
[journal](diagnostics/browser-local/attempt-03.log.gz) conservent cet échec et le
nettoyage. Les mesures locales ne voient pas la mémoire de Chromium et ne donnent
pas de données cgroup exploitables ; aucune cause de mémoire n'est établie.
La recette et l'application sont inchangées après cet essai. La qualification
suivante est celle du runner CI indépendant, sans répétition locale identique.

Le [diagnostic natif des deux patrouilleurs](diagnostics/double-patrol-native/summary.json)
a réussi 12 étapes en 3,12 secondes : approche et camp réels, scans et blessures
des deux individus, capture, writer et reprise. Les deux patrouilleurs restent
vivants à 37,4/59,4 PV, avec leurs états persistants distincts. Le [rapport brut](diagnostics/double-patrol-native/diagnostic.json)
et le [script exact](diagnostics/double-patrol-native/diagnostic.mjs) conservent les
empreintes compilées. Ce diagnostic ne touche ni le rendu, ni le DOM, ni le
décodage d'images ; ses 12 étapes ne s'ajoutent pas aux 92 tests unitaires et ne
démontrent pas la cause du gel navigateur.

Les trois recettes historiques V3, cargaison et recharge sont encore à rejouer sur
les empreintes V4 ; leurs anciens succès restent liés aux commits pour lesquels
ils ont été enregistrés.

## Publication et CI encore attendues

La source sera publiée en PR brouillon comme enfant direct de la base, après gel
de ses octets et de la recette bornée. Le navigateur V4 y restera explicitement
en attente de qualification sur un runner CI indépendant.
Les tests et le navigateur seront ensuite liés au vrai SHA source en CI. Le
workflow planétaire conserve ses anciennes étapes et découvre automatiquement
les quatre suites V4 supplémentaires ; il retient les journaux, JUnit et rapports
natifs séparés. Le candidat d'inventaire sera produit par les workflows officiels
inchangés, puis comparé à la base et revu indépendamment avant une admission
séparée. Aucun inventaire n'est fabriqué depuis le checkout local partiel.

Les [preuves distantes et l'admission ultérieures](../../../../qa/current-integration-20261208/README.md)
conservent leur propre SHA source et ne réécrivent pas les résultats locaux de ce gel.

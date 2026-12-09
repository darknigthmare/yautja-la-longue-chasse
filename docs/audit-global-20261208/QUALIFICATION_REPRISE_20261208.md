# Qualification de la reprise du 8 décembre 2026

Ce document décrit les octets qualifiés localement avant la publication de la consolidation. La fusion distante doit être vérifiée dans la PR de consolidation et dans l'état des PR sources ; ce document n'anticipe pas leur résultat. Les anciens procès-verbaux restent historiques.

## Périmètre réuni

Les **21 têtes sources** du [snapshot de publication](SOURCES_REPRISE_20261208.json) sont ancêtres de la consolidation locale. Il comprend les derniers deltas des PR #267 (`1d5e4a0c`), #268 (`582cfbda`), #270 (`1b221962`), #287 (`cf14bcce`), #288 (`05fb8d1d`), #289 (`5377368b`) et #290 (`30bd3639`), ainsi que les 14 autres sources du snapshot. Les PR #263 et #286 avaient déjà rejoint `main` avant cette reprise.

La reprise conserve les campagnes, les retours spatiaux, l'équipement et la maîtrise des compagnons, les apparences et palettes, l'arsenal modulaire, les soutiens, les Réserves hybrides et les rites. Les fusions de code ne remplacent pas la qualification artistique ni les parcours de campagne qui restent à fermer.

## Correctifs et avancées supplémentaires

- **Anatomie et reconstruction :** un vrai coup du Gardien des ruines peut enregistrer le bras droit atteint lorsqu'il déclenche Second Wind. La mission, la tentative, le mode de blessure et l'impact sont conservés jusqu'au bilan et à la sauvegarde. Les protections et parades empêchent ce traumatisme ; les modes usuels ne produisent pas d'amputation. Un membre déjà perdu ne redevient plus artificiellement un membre simplement blessé lors d'un nouvel impact.
- **Atelier physique :** soins essentiels gratuits, reconstruction nécessaire, consentement et devis pour le choix volontaire, accès au poste réel du clan ou à l'infirmerie du navire selon l'acte. Le choix volontaire reste limité au clan. Les transactions sont uniques et liées au propriétaire, à la révision et à la position.
- **Captures :** la progression de capture en Réserve exige une ligne dégagée ; le contournement d'un obstacle ne permet plus une capture à travers son angle.
- **Pigments :** chaque pièce du kit d'arme modulaire dans l'aperçu DOM utilise à nouveau le compositeur de couleur, avec ses dimensions, sa matrice, son pivot, sa profondeur et son opacité existants.
- **Optiques et rendu des Isles :** le propriétaire de chaque visage conserve ses propres effets de biomask. Les nouveaux scopes de ressources coexistent avec les niveaux de détail, les lumières nocturnes, les hélicoptères teintés, leurs kits et leurs phares. Les ressources partagées survivent au départ d'une entité et sont libérées une fois à la fermeture.
- **Contrats de contrôle :** validation numérique explicite de l'état attendu dans l'atelier des compagnons ; harnais raccordés aux véritables modules de vision, de chronologie, de rendu et de mouvement ; déclaration de types du pilote de Réserve fondée sur les interfaces de production.
- **Bible et suivi :** R6 porte les 19 systèmes au stade de conception approfondie. Ses 228 travaux cumulés restent `not-implemented`. Les ordres signature déjà présents ne sont plus décrits comme absents ; leur qualification visuelle et sonore reste à réaliser.
- **Derniers lots intégrés :** 63 kits d'armes avec phases de frappe réellement synchronisées, conservation des crânes humains et contacts anatomiques, puis traque tactique des Réserves avec règles versionnées. Les contours aperçus passivement sont mémorisés comme observations visuelles ; la provenance scanner exige son activation effective.

## Résultats de contrôle

Ces lignes sont des périmètres qui peuvent se recouper. Elles ne doivent pas être additionnées pour annoncer un total de tests distincts.

| Périmètre | Résultat et portée |
| --- | --- |
| TypeScript strict de la première reprise | **55/55 racines sans diagnostic**, avant les trois derniers deltas, en deux exécutions : `GameClient` seul puis les 54 autres fichiers. Les dépendances réelles sont résolues ; les empreintes étaient inchangées pendant le contrôle. Ce n'est pas un `tsc` global. [Preuve](TYPECHECK_REPRISE_20261208.json) |
| Pigments, vision, optiques, voix et protocole distant | **94/94 scénarios distincts**. Les 36 scénarios Isles ont été rejoués après stabilisation de la scène, sans double comptage. [Preuve et empreintes](EFFETS_ET_PIGMENTS_REPRISE_20261208.json) |
| Médecine, médicomp et audio après le dernier #267 | **59/59**, dont **28/28 tests médicaux**. La chaîne attaque réelle → Second Wind → checkpoint → bilan → writer/rechargement → reconstruction est exercée à partir de situations de rencontre déclarées. [Journal](TESTS_MEDECINE_AUDIO_REPRISE_20261208.txt) |
| Ressources, niveaux de détail et éclairage des Isles | **24/24**. Deux nouveaux scénarios vérifient les reconstructions de zone et deux hélicoptères partageant un modèle. Graphes et ressources Three réels ; renderer GPU et chargement réseau doublés. [Journal](TESTS_RESSOURCES_ISLES_REPRISE_20261208.txt) |
| Panneau de reconstruction et sauvegarde dans un navigateur | **10/10** : panneau React natif, géométries d'accès réelles, transactions et writer de campagne, puis rechargement. Positions et anciennes blessures déclarées par la fixture ; aucun trajet complet dans le GameClient n'est revendiqué. [Preuve](ATELIER_COMPOSANTS_REPRISE_20261208.json) |
| Rites V270, Réserves V2 et anatomie après #290 | 237 tests réussis dans l'exécution groupée initiale ; le seul fichier non démarré manquait du document de catalogue dans le checkout partiel. Après restauration du document suivi, ses **41/41 tests** passent. Les changements ultérieurs de #267 font l'objet des régressions ciblées ci-dessus. |
| Revue des P2 de coopération, Warp et premier retour | **23/23** sur les chemins concernés ; les observations des anciennes têtes sont distinguées du code corrigé. [Revue des sources](REVUE_PR_SOURCES_20261208.md) |
| Classeur d'audit | Dix priorités, 47 sources, quatre formules, 68 lignes de campagne conservées. Recalcul, liens, styles et structure OOXML vérifiés. [Audit](REPRISE_20261208.md) |

### Reprises après les deltas #268 `2052b1fc`, #289 `c7c4b86a` et #290 `30bd3639`

- **TypeScript : 65 racines sans diagnostic**, contrôlées strictement en cinq groupes avec leurs dépendances réelles, à cette étape, avant les compléments V4/V15/R7. Cette preuve inclut `HuntCanvas`, les Isles, la traque tactique et les nouveaux modules d'arsenal. À cette étape, `GameClient` conservait ses octets précédemment qualifiés, mais ses deux revalidations de ce graphe ont été arrêtées (`137`) ; elles ne sont pas déclarées réussies. V15 a ensuite modifié son raccord d’abordage, qualifié séparément ci-dessous. [Preuve et périmètre](TYPECHECK_DERNIERS_LOTS_20261208.json)
- **Rites, anatomie et médecine : 287 tests distincts réussis sur 23 fichiers**, dont 258 du lot et 29 voisins de gadgets/forge. Le catalogue absent du checkout partiel a été restauré à l'identique, puis ses 41 tests ont été exécutés séparément. [Preuve](RITES_MEDECINE_SUITE_REPRISE_20261208.json)
- **Réserves : 143 tests distincts réussis.** Le premier passage a validé 135 cas ; les sept tests de campagne empêchés au premier passage ont ensuite réussi en isolation. V66 est passé à 11/11 après restauration de ses dix assets suivis ; cela ajoute un seul succès distinct aux dix déjà verts. L'arrêt initial des fichiers de campagne n'est pas attribué à une cause non mesurée. [Preuve](RESERVES_TACTIQUES_REPRISE_20261208.json)
- **Trois harnais de l'arsenal : 57/57.** Les fonctions extraites utilisent leurs nouvelles dépendances réelles. Un scénario supplémentaire relie le dessin du drone au simulateur mondial, à la charge consommée et au checkpoint, avec contrôle du master de repli pour chaque pièce absente. [Preuve](ARSENAL_HARNAIS_REPRISE_20261208.json)

- **Arsenal : 134 scénarios distincts réussis sur 14 fichiers**, dédupliqués entre le premier passage et les reprises, dont les 57 tests des trois harnais ci-dessus. Les 12 scénarios du pipeline sont également couverts, avec reprise ciblée des deux premiers échecs et du rejet d’une rotation booléenne. [Rapport, empreintes et journaux](ARSENAL_GENERATION_REPRISE_20261208.json)
- **Catalogue natif : 244/244 PNG vérifiés**, 223 entrées et 156 815 050 octets. La régénération exacte conserve l’éclaireur ailé, la seringue de Wolf et son dissolvant depuis leurs sources communes. Les pivots, placements, bindings et octets PNG sont inchangés ; seuls trois minima alpha explicites sont ajoutés aux métadonnées. Les seuils historiques et statistiques de pixels conservent leur sens.

Les tableaux précédents fixent leurs étapes d'exécution. Ils ne constituent pas une affirmation de relance de toutes les suites du dépôt après chaque delta.

## Qualification des derniers compléments V4, V15 et R7

Les résultats ci-dessous concernent les sources finales du snapshot, après les preuves précédentes. Les passages plus anciens restent datés ; leurs décomptes ne sont pas cumulés avec ceux-ci.

| Périmètre final | Résultat et preuve |
| --- | --- |
| Soutiens V4 et ancien raccord d’arsenal | **98 cas distincts réussis** : 56 modules, 15 cas natifs V4 et 27 cas d’arsenal. Deux cas natifs ont été repris après correction de leur harnais. Le corps du molosse respecte les vrais obstacles dans Pister et Rappel. [Preuve](SOUTIENS_MEDECINE_V4_FINAL_20261208.json) |
| Médecine après le dernier changement de HuntCanvas | **28/28**, y compris le vrai coup du Gardien, Second Wind, le membre exact, les protections, le checkpoint, les bilans et la réparation persistante. [Preuve](SOUTIENS_MEDECINE_V4_FINAL_20261208.json) |
| Catalogue et dépendances CI | **17/17**, dont 14 pipeline et trois contrats d’entrées CI. Régénération exacte, 244 PNG vérifiés, 223 entrées et 244 prévisualisations ; sources et reçu de soutien cohérents. [Preuve](ARSENAL_V4_FINAL_20261208.json) |
| Réserves après le dernier pilote physique | **46/46** sur simulation V2 et tactique : marge de navigation, reprise après esquive, approche d’une proie près du couvert, capture et distinction vision/scanner. [Preuve](RESERVES_DERNIERE_REPRISE_20261208.json) |
| Abordage V15, conservation et insertion | **80 cas distincts réussis** : 7 propriétaire, 15 règlement natif, 12 conservation et 46 insertion. Le fichier `game-client-ship-flow` reste **non validé** après des arrêts SIGKILL avant restitution des cas ; aucun succès n’est inféré de ces tentatives. [Preuve](ABORDAGE_V15_FINAL_20261208.json) |
| TypeScript final ciblé | **HuntCanvas strict réussi**, sans diagnostic et sans changement d’empreinte pendant le contrôle. Deux contrôles du groupe de onze nouveaux modules ont été arrêtés (`137`) avant restitution des diagnostics. Ils ne constituent pas une réussite ; le GameClient modifié par V15 n’est pas couvert par une nouvelle réussite de typage globale. [Preuve](TYPECHECK_ULTIME_REPRISE_20261208.json) |
| Bible R7 | Trois opérations relient les 19 systèmes ; le cumul documentaire atteint **246 travaux `not-implemented`** et **290 scénarios `not-executed`**. Aucun runtime n’est ajouté par ce lot. [Complément d’audit](REPRISE_20261208.md#complément-documentaire-r7-reçu-avant-la-fusion) |

Le nouveau règlement d’abordage reconnaît les intérieurs profonds V14 et conserve les stocks des soutiens dans la même écriture de campagne. Les soins au médicomp restent un objectif de valeur d’honneur nulle ; les essais d’irréversibilité utilisent une infraction distincte explicitement déclarée.

## Limites conservées

Les premiers contrôles groupés TypeScript ont été arrêtés par manque de mémoire. La séparation en deux exécutions strictes a ensuite réussi ; elle ne désactive aucune règle de typage sur les fichiers contrôlés. Les tentatives de compilation du GameClient complet pour le parcours navigateur ont également été arrêtées (`137`) et ne sont pas remplacées par une réussite du panneau isolé.

La navigation complète jusqu'à la Maison des soins, la parité médicale des Réserves V1/V2, l'extension des coups anatomiques aux autres rencontres, les prothèses visibles et leurs animations restent ouverts. La fidélité artistique 1:1 doit être examinée référence par référence ; aucun inventaire, test de données ou nombre de sprites ne la certifie.

La reconstruction après blessure s'appuie sur le précédent officiel Bionic de *Predator: Hunting Grounds*. La défiance de −4 envers une transformation volontaire est une coutume traditionaliste locale conçue pour le jeu : elle ne constitue ni une règle universelle attestée, ni une perte automatique du rang ou de l'honneur, ni une déclaration automatique de Bad Blood. [Source officielle IllFonic](https://forum.predator.illfonic.com/t/patch-notes-2-42/28894)

Le [rapport complet](REPRISE_20261208.md) et le [classeur des dix priorités](../../production/AUDIT_PRIORITES_YAUTJA_20261208.xlsx) précisent les prochaines tranches et leurs critères de sortie.

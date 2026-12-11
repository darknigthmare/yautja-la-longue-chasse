# Parcours de vie V7 — qualification et reprise du 10 décembre 2026

## État du chantier

Le chantier reprend la V5 publiée `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2` dans la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315). La V6 locale `d76c83bf23c57847e3454aca1f1bee1b583893ed` a été retrouvée, revue et complétée par ses preuves manquantes dans `ff5e9b55295f48c23679a00321b2c0b93fc4f9c2`.

La continuation V7 ajoute le suivi contextualisé des épreuves personnelles, sa présentation dans la chasse native et la qualification des vingt profils. Le [bilan fonctionnel](../../gameplay/life-paths-v7-20261210.md) décrit les accès et les comportements.

Au relevé de reprise, la PR distante est toujours ouverte en brouillon sur `c44faab3`. La publication des nouveaux commits a été refusée par le contrôle automatique d’autorisation, qui demande l’accord explicite sur le lot et sa destination publique. Aucune nouvelle publication, fusion ou mise en ligne n’est annoncée par ce rapport.

## Résultats finaux

| Ensemble | Résultat observé | Preuve et portée |
| --- | ---: | --- |
| V6 succession, héritage, clôtures et emplacements | **120/120** | [Nouvelle exécution de reprise](integration/v6-resume-regressions.log), mêmes suites et gardes que V6 |
| Vingt apprentis et deux diagnostics de conduite | **22/22** | [Rapport natif](apprentice-twenty/report.json), [journal TAP](apprentice-twenty/tests.log), vingt reconnaissances avec export/import |
| Perception, part personnelle, témoin et conseils | **11/11** | [Journal ciblé](integration/guidance-tests.log), frontières explicites de la projection et raccord au vrai snapshot |
| Régressions natives V3/V5, combat et transactions de campagne | **104/104** | [Journal](integration/native-regressions.log), six suites conservées sans exclusion |
| Présentation React/CSS dans Chromium | **75 contrôles**, dix captures | [Rapport](hud/report.json), cinq états réels du moteur en bureau/mobile, aucune erreur ni ressource manquante |
| TypeScript V7 | **5 fichiers ciblés**, graphe de **1 546 fichiers**, zéro diagnostic | [Journal terminé avec code 0](integration/types-v7.log), configuration du projet et vrai HuntCanvas |
| ESLint | **11 sources**, code 0 | [Journal](integration/lint.log) ; la note de taille de Babel sur HuntCanvas ne constitue pas un diagnostic ESLint |
| Workflow | YAML lu et nouvelles recettes raccordées | [Contrôle](integration/workflow-check.json), contrôle TypeScript complet conservé |

Les suites recouvrent parfois les mêmes comportements ; les nombres ne sont pas additionnés en une mesure de complétude du jeu. Tous les tests des passages finaux ci-dessus sont réussis, sans omission.

## Frontières directement exercées

La suite de guidance utilise les vrais acteurs, missions, perceptions et résolveurs du jeu dans des scènes admises pour tester des frontières. Elle vérifie :

1. Une lecture répétée du panneau ne change ni chronomètre, ordre, santé, IA ou journal.
2. Une proie derrière un mur ne fournit ni santé actuelle ni mouvement caché au panneau.
3. Le témoin doit avoir sa propre ligne de vue ; retirer le mur n’invente aucun témoignage passé.
4. Une observation acquise après la première frappe ne répare pas une épreuve d’observation manquée.
5. Une nouvelle proie visible et viable remplace l’ancien relevé d’une prise incomplète dans l’affichage.
6. Faire revenir un témoin après un coup létal invisible ne transforme pas ce coup en fait attesté.
7. Un coup du mentor ne s’ajoute pas aux dégâts personnels de l’apprenti ; une aide excessive laisse une explication de nouvelle tentative.
8. Une part personnelle de 49,9 % ne devient pas 50 % à l’affichage.
9. Le soin proposé suit les vraies charges, la distance, l’appui du joueur et la ligne de vue.
10. Une perte de participant, un départ étranger ou une autre mission ne promettent pas une reconnaissance disponible.
11. Un témoin blessé après le coup observé conserve sa preuve ; la commande de stabilisation consomme le vrai médicomp et permet le retour.

Ces tests de frontières peuvent placer les acteurs ou les blessures à l’entrée du cas. Ils ne sont pas présentés comme des combats pilotés. Les vingt combats et retours disposent de leur propre [recette native](apprentice-twenty/README.md).

## Vingt profils : ce que le résultat établit

Le recrutement, les enseignements et les reconnaissances emploient leurs réducteurs existants. La recette admet les prérequis, une arène dégagée et les positions initiales. Une proie native est choisie avec la même graine déclarée `0x20261210`. Les proies dépassant 75 PV gardent la blessure préalable de 45 % déjà admise par V5, attribuée au joueur par le résolveur de dégâts.

À partir de ce point, les conduites adaptées n’assignent directement aucune position, santé, IA ou mesure d’épreuve. Elles donnent les commandes réelles, marchent, sautent, attendent ou emploient les médicomps disponibles. Les objectifs et le trophée Apex sont admis à la frontière d’extraction, puis les trois corps accomplissent leur trajet et l’embarquement des compagnons.

Chaque apprenti conserve son propre mérite et son témoin. Il reste Unblooded au retour et reçoit Blooded par la reconnaissance explicite. L’export/import conserve le dossier personnel et sa résidence.

Korr et Rhaak réussissent avec une conduite de groupe adaptée, en gardant les mêmes adversaires et statistiques. Le rapport conserve aussi les deux échecs du plan uniforme antérieur. Vorr, Veyra et Tseya terminent avec peu de santé ; leur équilibre sur les cartes et difficultés complètes reste ouvert.

## Présentation et inspection visuelle

Les cinq états viennent d’un seul déroulé natif de Velka-Shaar : observation, témoin hors vue, trajectoire de frappe occupée, soin nécessaire et preuve acquise. Les [instantanés](hud/native-snapshots.json) enregistrent les valeurs réellement produites.

Chromium monte le composant de production, le vrai conteneur de détails de la chasse, le CSS HuntCanvas et les styles globaux. Les interactions de la recette sélectionnent les cinq instantanés ; elles ne pilotent pas leur combat. La navigation complète de GameClient et le déploiement public ne sont pas qualifiés par cette recette.

Les contrôles portent sur les états affichés, le témoin distinct, la barre de progression nommée, le focus clavier, les interactions tactiles, les débordements à 390 et 320 pixels et l’absence d’annonces vocales répétées à chaque trame. Les dix captures ont été produites ; les vues bureau/mobile ont été inspectées.

- [Témoin hors vue sur mobile](hud/mobile-witness.png)
- [Trajectoire occupée sur mobile](hud/mobile-contact.png)
- [Soins nécessaires sur mobile](hud/mobile-care.png)
- [Preuve acquise sur bureau](hud/desktop-ready.png)

Les premières passes restent dans `hud-first-pass/` et `hud-before-witness-wording/`. Leurs empreintes et leurs images sont historiques. Le dossier `hud/` contient le passage final après la précision du texte concernant le témoin blessé.

## Relecture et maîtrise des changements

Une relecture indépendante de V6 a vérifié les gardes de succession/import, les préimages de confirmation, les reçus durables, les 34 empreintes de l’intégration, les rapports des 240 cas géométriques et l’inventaire officiel. Les 59 pièces absentes de Git — 46 PNG et 13 journaux, 20 625 627 octets — ont été conservées dans le commit de preuves V6.

Une seconde relecture indépendante de la projection V7 n’a identifié ni mutation du moteur, ni assouplissement des conditions de mérite, ni révélation de la proie cachée. Elle a signalé le texte ambigu du témoin blessé après un coup attesté. Ce texte a été précisé et un test de stabilisation a été ajouté.

La source de perception réutilise directement les fonctions d’éligibilité et de visibilité du système V5. La preuve complète reste produite par `apprenticeTrialEvidenceV5`. Le nouveau panneau n’entre pas dans la sauvegarde et ne crée aucun registre parallèle.

## Typage, mémoire et passages interrompus

La passe locale élargie V4–V7 a rencontré les limites mémoire du poste partagé. Les journaux bruts `v7-types.log`, `v7-types-3072.log` et `v7-types-isolated.log` restent dans `integration/`. Une passe partielle interrompue avec le code 137 n’est pas déclarée réussie, même lorsque plusieurs fichiers avaient déjà zéro diagnostic.

L’option locale `--scope=v7` vérifie les cinq fichiers typés réellement modifiés : HuntCanvas, le module natif, la nouvelle projection, le composant et sa fixture. Ce passage a terminé avec code 0 et zéro diagnostic. Sans cette option, le script conserve la liste élargie. Le workflow conserve également son `tsc --noEmit --incremental false` complet, qui reste une porte distincte après publication.

La première assertion de dégâts de la nouvelle suite comparait deux représentations flottantes de 2,925. Le test vérifie maintenant que le coup du mentor conserve exactement le montant déjà enregistré pour l’apprenti. Le journal de cette première passe reste dans `integration/v7-guidance-boundaries.log`. Une exécution groupée ultérieure a été interrompue pendant le chargement de la suite des vingt profils ; son journal `final-v7-tests.log` est conservé. Les passages finaux isolés ont ensuite terminé : 22/22, 11/11 et 104/104.

Ces distinctions conservent les causes et limites des contrôles sans retirer de règle ou d’assertion du jeu.

## Inventaire officiel

La base V6 est conservée dans [runtime-inputs-before-v7.json](integration/runtime-inputs-before-v7.json). Les nouvelles recettes et leurs helpers sont déclarés dans `scripts/runtime-v113-inputs.json`. Le collecteur officiel V113 relit les fichiers présents et les blobs inchangés absents du checkout partiel, liés au checkpoint exact `ff5e9b55`.

Les [journaux d’écriture](integration/inventory-write.log), de [vérification](integration/inventory-check.log) et le [relevé de comparaison](integration/inventory-review.json) consignent le résultat et les empreintes. L’audit Git est conservé dans `integration/runtime-git-read.json`. Les fichiers applicatifs ajoutés sont inclus par le collecteur ; aucune image native n’a été créée ou remplacée par V7.

La mise à jour de cet inventaire ne prolonge pas l’admission globale historique d’un autre commit. Les documents d’admission conservent leur source antérieure et leurs limites ; les contrôles de la future tête GitHub et la revue d’intégration restent nécessaires avant une fusion.

## Reproduction

```bash
APPRENTICE_TWENTY_QA_REPORT=docs/qa/life-paths-v7-20261210/apprentice-twenty/report.json \
  node --max-old-space-size=768 --test --test-concurrency=1 --test-reporter=tap \
  tests/apprentice-twenty-v7.test.mjs
node --max-old-space-size=768 --test --test-concurrency=1 tests/apprentice-guidance-v7.test.mjs
node --max-old-space-size=900 scripts/qa-apprentice-guidance-v7.mjs
node --max-old-space-size=2600 --expose-gc scripts/check-life-paths-v5-types.mjs --scope=v7
```

Les manifests de source et les rapports identifient les fichiers de chaque passage. Toute modification d’une source couverte impose une nouvelle preuve pour cette source ; les anciens rapports gardent leur portée initiale.

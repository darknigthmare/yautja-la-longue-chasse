# Qualification enfance V5 · 10 décembre 2026

## Résultat et périmètre

**69 tests réussis, 12 sorties V5 terminées dans Chromium avec les deux voies parcourues dans chacune, 69 fermetures et réouvertures complètes du navigateur, puis 4 sorties historiques version 1 terminées avec le composant courant.** Les deux recettes navigateur ne relèvent aucune erreur de page ni ressource manquante.

Le [document de conception](../../../gameplay/childhood-routes-v5-20261210.md) décrit les règles. Cette qualification porte sur le vrai `NurseryPrologueScreen`, ses commandes, son Canvas, les sprites natifs du dépôt et ses journaux de progression. Le callback de persistance navigateur est une fixture de stockage local : ce rapport ne qualifie pas à lui seul un nouveau jeu complet dans `GameClient`. Les tests CPU utilisent aussi le véritable écrivain de campagne et le parseur d’import.

| Preuve | Résultat | Fichier |
| --- | --- | --- |
| Tests enfance V5 et régressions V1–V4 | 69/69, dont 9 nouveaux tests V5 ; aucune suite ignorée | [tests.log](tests.log) |
| Six foyers, douze sorties V5 | 12/12 ; `usedRoutes: 3` dans chaque compte rendu | [report-v5-all-12.json](report-v5-all-12.json) |
| Reprise V5 aux jalons réels | 69 réouvertures du même profil Chromium ; sauvegarde inchangée et ancien geste non rejoué | Liste `restored` du rapport V5 |
| Anciennes règles avec le composant courant | 4/4 : trace et partenaire de canopée, flotteur et partenaire du marais | [report-legacy-4.json](report-legacy-4.json) |
| Journaux d’exécution navigateur | Deux exécutions finales terminées avec `QA SUCCESS` | [browser-v5.log](browser-v5.log), [browser-legacy.log](browser-legacy.log) |
| Sources et preuves archivées | Empreintes SHA-256 ; base V4 identifiée séparément | [manifest-sha256.json](manifest-sha256.json) |

Le premier passage global V5 a relevé un trou dans le pilote de qualification : la sortie de traces du désert avait emprunté uniquement le couloir bas. Le pilote a été complété pour parcourir aussi la seconde voie ; la recette complète a ensuite été rejouée et les douze sorties ont passé l’assertion de double parcours. Ce défaut de couverture n’a pas été présenté comme un blocage du jeu.

## Parcours effectivement exercés

| Foyer | Sorties V5 | Réouvertures | Particularité vérifiée dans l’interface |
| --- | --- | ---: | --- |
| Canopée | `canopy-trail`, `canopy-partner` | 11 | Préparation et observation au clavier, changement par bouton RB simulé, refus d’écriture, pause au raccord, partenaire restant sur sa voie jusqu’au signal |
| Désert | `arid-trail`, `arid-water` | 11 | Détour ombragé, portage de la jarre, reprise avec charge sur la voie haute |
| Basalte | `basalt-frame`, `basalt-relay` | 12 | Rampe, cadre attaché, relais haut, mouvements réduits et morphotype Super |
| Crêtes | `crags-relay`, `crags-partner` | 12 | Repli préparé, relais haut, deuxième retour indépendant du partenaire |
| Cavernes | `cavern-trail`, `cavern-rubbing` | 11 | Lampe locale, trace sur le rebord, plaque portée entre les voies |
| Marais | `marsh-float`, `marsh-partner` | 12 | Écran 390 × 844 avec toucher, racines hautes, flotteur et partenaire, commandes d’au moins 44 px, absence de débordement horizontal |

Les réouvertures couvrent, selon la sortie, le premier objectif accompli, la préparation, le choix de voie, la prise de charge, un changement de voie chargé, la réponse du partenaire au raccord, le retour auprès du guide et le compte rendu. Le navigateur est fermé avant de rouvrir le profil enregistré ; aucun checkpoint ne remplace la sauvegarde entre ces étapes.

Chaque commande passe par un bouton visible, le clavier ou la boucle de manette du composant. Le résultat enregistré est comparé au résultat du réducteur de production. Les positions, voies, objectifs et comptes rendus ne sont pas injectés dans le journal par la recette. Le chapitre V5 commence après le premier parcours de naissance joué dans l’interface ; la recette historique crée seulement un départ version 1 légitime pour conserver les anciennes règles.

Les tests CPU couvrent les douze scènes pour les six origines familiales (72 sorties), un second choix de sens des voies dans les six foyers (12 sorties), les coûts et haltes, la préparation locale, la perception près des lampes, la péremption de la sonde, les signaux du partenaire et la compaction de 600 boucles d’exploration. Un cas indépendant rend le flotteur par les racines hautes alors que la rive reste noyée et n’a jamais été sondée. Les tests de sauvegarde refusent les nouvelles commandes dans l’ancienne édition, les changements d’édition, les journaux creux et l’effacement d’événements déjà confirmés.

## Captures retenues

Les sept captures sont des sorties brutes du navigateur final, sans retouche. La sélection couvre les six foyers et deux situations tactiles du marais ; le rapport conserve l’inventaire complet des reprises sans ajouter des dizaines d’images redondantes au dépôt.

| Capture | Ce qu’elle permet de relire |
| --- | --- |
| [Canopée · réponse au raccord](canopy-partner-partner-junction.png) | Deux corps natifs distincts sur leur support après la réponse du partenaire |
| [Désert · jarre et détour ombragé](arid-water-cargo-route.png) | Charge visible, ombrière, voie choisie et souffle restant |
| [Basalte · cadre sur la rampe](basalt-frame-cargo-route.png) | Pose de portage du Super, appui du pied et géométrie de rampe |
| [Crêtes · repli et relais](crags-relay-upper-route.png) | Raccord visible et objectif haut qui exige cette voie |
| [Cavernes · lampe préparée](cavern-trail-preparation.png) | Geste natif au repère et indication de visibilité limitée aux indices proches |
| [Marais mobile · flotteur sur les racines](marsh-float-cargo-route.png) | Charge et commandes de bifurcation lisibles sur 390 px |
| [Marais mobile · deux retours](marsh-partner-return.png) | Partenaire revenu avec le joueur et compte rendu encore distinct |

## Reproduction bornée

Depuis la racine du dépôt, après installation des dépendances verrouillées et disponibilité des assets suivis :

```bash
NODE_OPTIONS=--max-old-space-size=1536 node --experimental-strip-types --test --test-concurrency=1 \
  tests/childhood-routes-v5.test.mjs tests/childhood-presentation-v4.test.mjs \
  tests/childhood-chapters-v3.test.mjs tests/birth-clans-v2.test.mjs tests/birth-origins-v1.test.mjs \
  tests/nursery-presentation-v47.test.mjs tests/nursery-victory-composition-v71.test.mjs \
  tests/nursery-continuity-v72.test.mjs tests/training-prologue-v214.test.mjs

NODE_OPTIONS=--max-old-space-size=1536 CHILDHOOD_QA_BROWSER=/tmp/chromium \
  node scripts/qa-childhood-routes-v5.mjs

NODE_OPTIONS=--max-old-space-size=1536 CHILDHOOD_QA_BROWSER=/tmp/chromium \
  CHILDHOOD_QA_CLANS=canopy,marsh CHILDHOOD_QA_OUTPUT=work/life-paths-v5/childhood-legacy \
  node scripts/qa-childhood-chapters-v4.mjs
```

`CHILDHOOD_QA_BROWSER` peut désigner le Chromium installé dans l’environnement. `CHILDHOOD_QA_OUTPUT` change le dossier de résultats ; `CHILDHOOD_QA_CLANS` permet une reprise ciblée. Le script contrôle les empreintes des sprites et fonds effectivement servis par rapport aux fichiers suivis ; aucune ressource distante de remplacement n’est utilisée.

## Limites de la preuve

Le navigateur utilise le Canvas logiciel et trois banques morphologiques (Classic, Feral, Super), avec l’origine O1 dans le parcours UI. Les six origines sont couvertes par les tests CPU. Le jeu complet, les dix-sept anatomies dans chaque sortie V5, les navigateurs mobiles physiques et une manette matérielle n’ont pas tous été rejoués dans cette recette. La manette standard est simulée par l’API Gamepad ; le toucher et les mouvements réduits utilisent les capacités d’émulation Chromium.

Les 60 régressions antérieures comprennent les contrats de présentation et de continuité des dix-sept anatomies ; elles ne valent pas inspection visuelle des 17 × 12 scènes V5. Les poses et fonds restent ceux du dépôt. Les nouveaux supports et aménagements sont procéduraux ; aucun nouveau pack de dessins ni une reproduction image par image d’une référence externe n’est revendiqué.

Le chargement enfance conserve la banque de cinq images avant les étapes suivantes. Les budgets RGBA du rapport sont calculés depuis les dimensions sources, hors fond courant ; ils ne sont ni une mesure RSS du navigateur ni une attribution de la cause du crash V3. Les sources de production sont restées stables entre la recette V5 finale et le contrôle historique ; seul un test CPU indépendant supplémentaire a été ajouté avant la dernière passe des 69 tests.

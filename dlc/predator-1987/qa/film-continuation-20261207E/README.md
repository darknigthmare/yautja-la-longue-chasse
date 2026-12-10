# Recette E — Predator (1987), candidate.11

## Version vérifiée

La preuve finale porte sur `0.4.0-candidate.11`, HTML SHA-256 `6287e3f63b157c304155f993f04b4fe125c867bd7ecaea1bc9e10036a39a8556`. Le [reçu de validation](validation-receipt.json) relie les sources, les tests, le build et les captures de cette version.

**160 tests réussis, sept scénarios navigateur réussis et 13 captures finales.** Les 198 images se décodent ; le parcours final ne relève ni exception JavaScript ni requête HTTP en échec. Les douze empreintes source sont identiques avant et après le parcours, et correspondent encore aux fichiers livrés.

| Vérification | Preuve |
|---|---|
| Build et conversions sans perte des 198 images | [ASSET_BUILD.json](../../v0.4.0/ASSET_BUILD.json) |
| 160 tests, zéro échec, zéro ignoré | [Sortie complète](tests-candidate11.txt) |
| Sept scénarios et 13 captures sur le lecteur préparé | [Rapport final, run 03](browser-run-03/motion-report.json) |
| Revue des images dans les scènes | [Revue visuelle du run 03](browser-run-03/visual-review.json) |
| 192 PNG précédents inchangés et six nouveaux identiques aux sorties du générateur | [Contrôle des sources natives](native-preservation.json) |
| Références, provenance et limites des six nouveaux candidats | [Revue native E](references/NATIVE_REVIEW_E_20261207.md) |
| Conditions, entrées et assertions reproductibles | [Script navigateur](verify-motion.mjs) |

## Scénarios observés

1. Chargement du lecteur préparé : 198 images décodées, quatre atlas et vingt cellules conservés.
2. H09, veille nocturne : plan de lune isolé, insert de Mac en veille puis en alerte, retour au déroulement existant du piège.
3. H03, vautours : trois poses dessinées, orientations de départ, gel en pause, départ unique et réinitialisation lors du rechargement du chapitre.
4. H09, filet humain : couverture et cordage, filet occupé, rupture, brin pendant et dispersion de feuilles après l’évasion.
5. P06, filet Predator : capture réelle, action de libération, puis même effet de débris borné au-dessus du sol.
6. H07, Hawkins humain : réaction de la végétation pendant l’étape attendue ; le secteur observé reste identique en pause.
7. P03, Hawkins Predator : capture par une attaque réelle puis réaction du feuillage, absente à l’étape précédente.

Le script utilise les clics et touches du jeu ainsi que son instantané en lecture seule. Il ne modifie pas l’état de simulation ni l’horloge du moteur. Le lecteur est préparé en mémoire par le même générateur de fichiers que l’installation ; la vérification `file://` du dossier et du lecteur installé est également incluse dans les 160 tests.

## Captures finales

| Scène | Captures |
|---|---|
| Bivouac | [Lune](browser-run-03/01-night-moon-isolated.png), [Mac en veille](browser-run-03/02-mac-night-watch-frame.png), [Mac en alerte](browser-run-03/03-mac-night-alert-frame.png) |
| Vautours | [Ailes levées](browser-run-03/04-vultures-wings-raised.png), [intermédiaires](browser-run-03/05-vultures-wings-level.png), [abaissées](browser-run-03/06-vultures-wings-lowered.png) |
| Filet humain | [Déclencheur intact](browser-run-03/07-human-trap-intact-trigger.png), [filet occupé](browser-run-03/08-human-trap-occupied-trigger.png), [dispersion](browser-run-03/09-human-net-leaf-dispersal.png) |
| Filet Predator | [Capture](browser-run-03/10-predator-net-captured.png), [évasion et feuilles](browser-run-03/11-predator-net-escape-leaves.png) |
| Hawkins | [Campagne humaine](browser-run-03/12-hawkins-human-foliage.png), [campagne Predator](browser-run-03/13-hawkins-predator-foliage.png) |

## Itérations conservées

- **Run 01** : sept scénarios réussis sur le premier build E, HTML `f0664232d636f7bcc197161c4c3c8b850497d5b69f295c49fd2651ee06aa579b`. La revue visuelle a ensuite fait agrandir et relever la dispersion de feuilles. Ce [rapport](browser-run-01/motion-report.json) et sa [revue](browser-run-01/visual-review.json) sont historiques ; ils ne prouvent pas le build final.
- **Run 02** : arrêté sur une assertion de rendu après rechargement de H03. L’horloge était déjà réinitialisée, mais l’assertion lisait encore la liste du dessin précédent, avant la prochaine image naturelle du navigateur. Le [diagnostic](browser-run-02/diagnostic.json) conserve l’échec et l’état réellement rendu ensuite. Le contrôle a reçu une attente en lecture seule sur le nouvel état **et** son dessin ; les assertions sont conservées et le moteur n’a pas été modifié.
- **Run 03** : reprise complète des sept scénarios sur les sources finales. C’est la référence de livraison E.

Les preuves du [lot D](../film-integration-20261207D/README.md), dont 150 tests et 36 captures, restent associées à leur propre version. Elles ne s’ajoutent pas aux nombres de validation E.

## Portée et limites

La recette cible les scènes modifiées sur Chromium de bureau. Elle ne constitue pas un parcours complet des deux campagnes ni un essai sur téléphone physique. Le prélèvement de pixels du feuillage reste identique en pause ; après reprise, le cadrage change aussi de dix pixels pendant la fin du lissage de caméra. Cette différence ne suffit donc pas, seule, à mesurer chaque feuille ; la chronologie, les états et les assertions de rotation apportent les autres preuves.

La revue des six PNG et des captures en jeu est une revue d’assistant. Elle ne transforme pas les candidats en ressources approuvées par une personne et ne certifie pas une fidélité film 1:1. Le [registre de couverture E](../../v0.4.0/docs/FILM_CONTINUATION_COVERAGE_20261207E.md) conserve les quatre représentations partielles nouvelles, les dix-sept concepts historiques encore ouverts et l’occurrence distincte du fil. Les cinq refus de génération historiques restent inchangés, sans nouvelle tentative.

# Recette d’intégration D — candidate.10

> Reçu reconstitué lors de la reprise du 7 décembre 2026 à partir des rapports historiques D inchangés. Les deux parcours finaux sont horodatés à 11:10:15Z et 11:10:28Z et portent uniquement sur le HTML `4eacbee749fa75d7c456d0b871e2c0d5ceae77415c55bdbe76e68d89c6b504cc`. Cette restauration documentaire ne constitue pas une nouvelle exécution des tests ou du navigateur, et ne valide pas un lot ultérieur.

Ce dossier contrôle la reprise des sprites du DLC et les six PNG ajoutés le 7 décembre 2026. Le point de départ est candidate.9, commit `d9fb475eb9c7692170e0b2576cdb1cabb45a1491`. Les preuves B et C sont conservées dans leurs propres dossiers.

## Version finale contrôlée

HTML : `4eacbee749fa75d7c456d0b871e2c0d5ceae77415c55bdbe76e68d89c6b504cc`, **359 605 octets**. Images runtime : **192 WebP sans perte**, 176 303 606 octets. Manifeste : **184 images sélectionnées normalement, cinq secours actifs et trois études désactivées**. Quatre atlas, vingt cellules dessinées.

Le [reçu final](validation-receipt.json) rassemble les résultats et les empreintes des fichiers. Les vérifications n’accordent pas de validation artistique humaine : `humanValidated` et `canonical1to1Validated` restent faux.

| Preuve | Portée |
|---|---|
| [Tests finaux](tests-candidate10.tap) | 150 tests réussis, aucun échec ni test ignoré ; moteur, transitions, sauvegardes et packaging `file://` |
| [Parcours d’intégration](browser-final/film-integration-report.json) | Briefing, faune, camp avant/après, effets, sols, Médicomp et lecteur installé ; captures dans le même dossier |
| [Parcours des anciens sprites](existing-sprites-final/existing-sprites-report.json) | Héliport/JetRanger, Billy, Dillon, Poncho, filet, trophées, impact, cascade, soins et effets Mac/finale |
| [Audit source courant](source/current-source-audit.json) | Sélections, positions et supports exécutés dans le moteur, sans rasterisation Canvas |
| [Préservation native](native-preservation.json) | Empreintes des 186 PNG antérieurs, tous inchangés |
| [Contrôle des six nouveaux PNG](references/NATIVE_REVIEW_20261207D.md) | Octets exacts des sorties natives, dimensions, alpha et lecture visuelle |
| [Recherche de références](references/RESEARCH_D_20261207.md) | Captures inspectées, nouveaux sujets étayés et besoins encore insuffisamment documentés |
| [Installation effective](installed-runtime-verification.json) | 200 fichiers préparés dans le lecteur local, identiques au paquet installé utilisé par le contrôle navigateur |

## Ce que les parcours vérifient

Les scripts utilisent des clics et des touches réels. Ils lisent le snapshot public en lecture seule et figent la simulation par le pont de pause du lecteur. Ils ne remplacent pas les images dessinées par une liste simulée et ne réécrivent pas l’état de combat pour produire les captures.

Le premier parcours compare sept modules/données au HTML livré, vérifie les empreintes avant/après, puis contrôle les objets posés sur le bureau, le ventilateur, le départ des vautours, le camp observé, les apparences des gardes, la projection par grenade et le chapeau après l’assaut. Il vérifie aussi la profondeur de l’épave, le scorpion, le sanglier, les sols, la végétation et le Médicomp fermé, ouvert, préparé puis appliqué.

Le second complète les preuves sur neuf anciens actifs peu documentés et leurs transitions. Il observe la disparition du viseur de Mac après sa mort, le filet occupé puis déchiré et les deux poses de soin. Il contrôle que le flash final se fige pendant la pause, puis disparaît tandis que le panorama et le cadre de cockpit restent présents. Les états instantanés ne valent pas une relecture intégrale des 28 chapitres.

La lecture des pixels a trouvé des défauts que les assertions de présence ne détectaient pas : chapeau trop bas sur son poste, Billy devant le flanc du tronc, Médicomp sur une zone transparente du support et patins d’hélicoptère devant la façade de l’héliport. Les captures finales sont postérieures aux quatre corrections. Une approximation du contour alpha de quelques pixels subsiste au contact de Billy ; aucune correspondance métrique 1:1 n’est revendiquée.

## Reproduire sans écraser les reçus

Depuis la racine du dépôt, avec les dépendances verrouillées et un Chromium fonctionnel :

```sh
node dlc/predator-1987/v0.4.0/scripts/build.mjs
PREDATOR_CHROMIUM_PATH=/tmp/chromium node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
PREDATOR_QA_OUTPUT="$(mktemp -d /tmp/predator-integration-D.XXXXXX)"
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/film-integration-20261207D/verify-integration.mjs "$PREDATOR_QA_OUTPUT/integration" final
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/film-integration-20261207D/verify-existing-sprites.mjs "$PREDATOR_QA_OUTPUT/existing" all
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

Adapter le chemin de Chromium à l’environnement. Les scripts refusent d’écraser un rapport existant. Les copies `verification-script.source.txt` décrivent le code exact qui a produit chaque reçu.

## Diagnostics intermédiaires

Les fichiers `tests-candidate10-first.tap`, `tests-candidate10-environment.tap` et `tests-candidate10-before-*.tap` restent des diagnostics historiques D, distincts de `tests-candidate10.tap`. Le premier révélait trois attentes de test devenues obsolètes après les changements de présentation. Le diagnostic d’environnement documente un import de données absent pendant la réduction du checkout local ; le dossier de données requis a été rétabli avant le run final.

Les sous-dossiers `existing-sprites-incomplete-enospc`, `existing-sprites-before-log-support` et `existing-sprites-before-final-attachments` conservent leurs captures et leur HTML de référence propres. Ils ne valident pas la version finale. L’essai interrompu par manque d’espace est explicitement incomplet. Les empreintes des rapports permettent de distinguer chaque état inspecté.

## Limites de conclusion

La présence d’une route source prouve une sélection par le moteur ; elle ne prouve pas à elle seule une bonne composition dans chaque état de caméra. Une capture jouée prouve le rendu de cet état précis. Les tests de copie native et la conversion sans perte protègent les fichiers, pas leur fidélité au photogramme. Les reconstructions, les cinq refus historiques et les besoins restants sont consignés dans le [registre D](../../v0.4.0/docs/FILM_INTEGRATION_COVERAGE_20261207D.md).

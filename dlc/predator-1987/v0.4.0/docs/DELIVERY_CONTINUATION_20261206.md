# Predator (1987) — livraison de la continuation du 6 décembre 2026

**Lot de travail : candidate.5, base candidate.4.** Cette continuation ajoute **16 PNG natifs indexés**, deux séries dessinées et des raccords de scène vérifiés dans le moteur. Une étude native de marche supplémentaire est conservée hors manifeste. La composition de l’insert de soin a reçu une correction de rendu puis un contrôle ciblé final de **cinq vérifications et deux captures** ; les résultats ci-dessous restent attachés aux builds effectivement testés.

Ce document ne déclare ni publication GitHub, ni succès de CI, ni déploiement. Les preuves locales, références et limites sont distinguées des opérations de livraison à confirmer.

## Inventaire et couverture

| Mesure | État du lot |
|---|---:|
| PNG indexés | **117** |
| PNG actifs dans le manifeste | **115** |
| PNG sélectionnés dans les états normaux inspectés | **114** |
| Repli actif supplémentaire | **1** : `dutch-river` |
| PNG réservés à la galerie | **2** : `dillon-wounded`, `hunter-wristbomb-open` |
| Nouveaux PNG indexés depuis les 101 de candidate.4 | **16** |
| Nouvelle étude native hors manifeste | **1**, soit **3** études archivées au total |
| Atlas de mouvement / cellules natives | **2 / 12** |
| Concepts historiques conservés | **246** |
| Concepts sans ressource spécifique | **53**, contre 54 dans la base |

Les comptes proviennent du [rapport de couverture du 6 décembre](SCENE_COVERAGE_CONTINUATION_20261206.md) et de ses [données détaillées](SCENE_COVERAGE_CONTINUATION_20261206.json). Les 246 concepts ne sont pas 246 images : une image peut représenter plusieurs composants et un seul concept peut nécessiter plusieurs états. **Ces nombres ne constituent pas un pourcentage de complétion ou de fidélité.**

Le contrôle de source porte sur 30 chapitres, 98 étapes, 162 variantes, six cinématiques avec sept déclencheurs et 21 échantillons, ainsi que 38 panoramas de revue. Les 114 sélections normales excluent les cas où une ressource est volontairement absente. `dutch-river` reste disponible comme repli des nouvelles poses aquatiques.

## Les 16 ajouts et leur raccord

| Sous-lot | Ressources | Raccord et comportement |
|---|---|---|
| Cabine d’insertion — **7 PNG** | `dutch-insertion-seated`, `dillon-insertion-seated`, `mac-insertion-seated`, `blain-insertion-seated`, `billy-insertion-seated`, `hawkins-insertion-seated`, `poncho-insertion-seated` | Quatre plans successifs dans H01 montrent les sept identités. Le bassin suit une ancre du banc déjà peint dans le décor ; aucun second banc d’extraction n’est superposé. |
| Objet de cabine — **1 PNG** | `insertion-cassette-player` | Placé dans le plan Mac/Blain, avec une ancre liée au décor. |
| Soutien de Poncho — **2 PNG** | `poncho-carried-trio`, `dutch-supporting-poncho-duo` | Trio Dutch/Poncho/Anna pendant la retraite initiale H10 ; duo Dutch/Poncho en H11, aux étapes 0–1 de H12 et au début de P09 tant que Poncho vit. Anna reste indépendante en avant pendant les scènes tardives. |
| Soin du Hunter — **2 PNG** | `hunter-healing-prep`, `hunter-healing-apply` | Interaction facultative avec le kit de P05 : préparation puis application, commandes protégées et reprise à la même position. Ce sont des inserts rapprochés, pas des acteurs entiers. Leur cadrage final couvre le viewport cinématique et a fait l’objet du contrôle ciblé ci-dessous. |
| Mouvement — **2 PNG** | `dutch-combat-walk-sheet`, `dutch-river-swim-sheet` | Huit cellules de marche pour Dutch en tenue de combat dans H02–H05 ; quatre cellules de nage pendant la première étape de H13. |
| Chute et berge — **2 PNG** | `dutch-waterfall-fall`, `dutch-bank-crawl` | Pose de chute dans le raccord après H12 ; pose basse de sortie de rive après la nage et avant l’interaction avec la boue dans H13. |

Les cellules de mouvement sont lues depuis les PNG natifs à l’aide des rectangles et ancres de [art-sequences.json](../src/art-sequences.json). La phase suit la distance effectivement parcourue. Au repos, Dutch reprend sa pose fixe de combat ; dans l’eau, il garde une pose de nage au niveau de la surface. Les touches opposées, les limites du monde, la pause et les séquences protégées ne font pas avancer artificiellement la marche.

Les composites de soutien remplacent uniquement leurs participants, lorsque le fichier correspondant est chargé. La cible de Poncho est conservée. Après sa disparition, les survivants restent visibles. Les cas de fichiers manquants conservent les acteurs individuels et les commandes.

### Correction de la chronologie du soutien

Le [plan 442](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-442.jpg) montre Dutch et Anna aidant ensemble Poncho. Les [plans 469](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-469.jpg), [470](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-470.jpg) et [471](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-471.jpg) montrent ensuite Anna séparée, devant Dutch et Poncho au passage de Billy. Le trio initialement envisagé dans toutes ces scènes a donc été réservé à H10 et complété par le duo tardif. Le plan 480, trop serré, ne justifie pas un nouveau contact de soutien d’Anna au moment du tir.

Les prompts historiques restent conservés. La correction de leur usage, les empreintes des références et les limites de reconstruction sont détaillées dans le [complément soutien/soin](VISUAL_REFERENCE_CONTINUATION_20261206-carry-heal.md).

## Provenance et conservation

Chaque nouveau PNG possède une provenance dans `art-source/` avec son prompt, les images effectivement fournies au générateur, les empreintes, dimensions, alpha, fichier natif d’origine et limites. Les PNG natifs sont conservés octet pour octet ; aucun détourage, remplissage ou dessin de pixels par script n’a été appliqué. Les formats de lecture du build restent séparés des sources natives.

La première proposition de marche avait des marges trop faibles. Elle reste dans [l’étude de cadrage archivée](../art-source/archived-studies/dutch-combat-walk-sheet-framing-study.png), hors manifeste, avec sa provenance. Elle ne gonfle ni les 117 PNG indexés ni les 12 cellules du lecteur retenu. Les deux études plus anciennes et les registres des anciennes générations bloquées sont conservés.

Les rapports du 5 décembre restent inchangés. Les références et choix de production du lot courant sont répartis dans :

- [Cabine et cassette](VISUAL_REFERENCE_CONTINUATION_20261206-insertion.md).
- [Trio, duo et soin](VISUAL_REFERENCE_CONTINUATION_20261206-carry-heal.md).
- [Eau, chute et séries dessinées](VISUAL_REFERENCE_CONTINUATION_20261206-water-motion.md).

## Vérifications locales et identité des builds

Les vérifications navigateur utilisent de vrais clics et touches, des images décodées et l’instantané de lecture du moteur. Elles ont été exécutées dans un navigateur local et un lecteur installé reproduit dans une iframe de test. Le terme « published folder » présent dans un libellé de test désigne son service HTTP local ; il ne prouve pas une publication externe.

| Reçu | Build examiné | Résultat observé |
|---|---|---|
| [Tests Node](../../qa/continuation-20261206/node-tests.tap) | Sources couvertes par ce reçu, avant la dernière retouche de composition du soin | **83 réussites / 83**, aucun échec |
| [Régression générale](../../qa/continuation-20261206/browser-regression-01/browser-report.json) | Lot antérieur à 116 PNG ; HTML `dc62bb418638bfef15de934930623122b6397b6150c3e5a157cea6a065718923` | **21 contrôles**, **27 captures**, statut `passed` |
| [Premier contrôle de mouvement](../../qa/continuation-20261206/browser-motion-scenes-01/motion-scenes-report.json) | HTML `6cbe290c38a6cc6f18adb120d331f1d0fea28bdae2939b1c61e4d4508efb7bde` | Échec d’observation : 6 cellules de marche sur 8 vues dans les 40 échantillons ; reçu et capture d’échec conservés |
| [Contrôle de mouvement et scènes](../../qa/continuation-20261206/browser-motion-scenes-02/motion-scenes-report.json) | Lot à 117 PNG, avant la correction finale du cadrage du soin ; HTML `3e50880296062e00bf011ca9411a0c11ee2a94a2f4ed7aaefd5ee7837869d44f` | **13 contrôles**, **25 captures**, statut `passed` ; observation portée à 80 échantillons |
| [Composition finale du soin](../../qa/continuation-20261206/browser-treatment-composition-01/treatment-composition-report.json) | Build final à 117 PNG ; HTML `667215db7f979205ba160d0c0eee45a5399a165dfc1d8f3f5032b330154e3ee1` | **5 contrôles**, **2 captures**, `passed: true`, sources stables, aucune erreur navigateur ni requête échouée |

Le premier échantillonnage sautait certaines phases pendant les captures d’écran. Le second a observé toutes les cellules avec 80 échantillons. Les empreintes du moteur, du lecteur artistique et des définitions de séries sont identiques entre ces deux essais : aucune correction du moteur n’a été nécessaire pour ce résultat. Les empreintes du manifeste et des sorties construites diffèrent, à la suite de la mise à jour des métadonnées. Les deux essais restent donc identifiés séparément.

Les preuves complètes et leur portée sont décrites dans le [README de QA](../../qa/continuation-20261206/README.md). La régression générale à 116 PNG ne doit pas être présentée comme une exécution générale sur le dernier build à 117 PNG.

**Environnement effectivement utilisé :** Node **24.22.3**, sharp **0.35.5**, Playwright Core **1.62.1**, Chromium **158.0.8127.0**. Ces versions locales diffèrent des versions déclarées de certaines dépendances du dépôt ; aucun changement des fichiers de dépendances ou de verrouillage n’est revendiqué pour les aligner. Les reçus décrivent cet environnement réel.

## Composition finale de l’insert de soin — contrôle ciblé réussi

La revue des captures avait trouvé un gros plan présenté comme un rectangle flottant sur le décor. La correction porte uniquement sur le rendu : le pied de l’insert passe de `y = 605` à `720` et sa hauteur de `470` à `720`, avec son centre horizontal maintenu à `640`. Les deux PNG natifs restent inchangés.

Les deux états couvrent désormais le viewport cinématique de **1280 × 720**. Leur rapport d’aspect est conservé ; les bornes horizontales sont `−31,7647…` à `1311,7647…` et les bornes verticales `0` à `720`. Les côtés excédentaires sont masqués par le cadre d’affichage, sans recadrage du fichier source. La [revue visuelle des deux captures finales](../../qa/continuation-20261206/browser-treatment-composition-01/visual-review.json) constate que le rectangle flottant a disparu et que l’instrument, la main d’appui et le titre restent lisibles.

| Élément vérifié après correction | Résultat |
|---|---|
| HTML final | **232 495 octets**, SHA-256 `667215db7f979205ba160d0c0eee45a5399a165dfc1d8f3f5032b330154e3ee1` |
| Images du lecteur | **114 699 586 octets**, inchangés par la correction ; HTML et images totalisent **114 932 081 octets** |
| Images déclarées décodées | **117** |
| Préparation et application dans le nouveau cadrage | **Deux captures**, limites du cadre vérifiées |
| Commandes protégées, usage unique et retour à la même position | **Réussis**, séquence de trois secondes conservée |
| Erreurs navigateur / requêtes échouées | **0 / 0** |
| Stabilité des sources pendant le contrôle | **Vérifiée**, `sourceStable: true` |
| Empreintes du rapport de couverture | **Recalculées sur les cinq sources finales** |

Cette vérification est ciblée sur le cadrage et la continuité du soin. Les 21 contrôles généraux et les 13 contrôles de mouvement restent rattachés à leurs anciens builds ; ils ne sont pas présentés comme rejoués intégralement après la modification.

## Limites artistiques et travail restant

**Aucun des nouveaux assets n’a de validation artistique humaine ou de certification canonique 1:1.** Les champs correspondants restent faux dans les provenances, le manifeste et les rapports.

- La marche comporte huit cellules sélectionnables, mais les paires **1/5, 2/6 et 3/7** ont des silhouettes proches. Une alternance complète et convaincante des deux jambes reste à affiner ; la sélection des huit cellules ne la prouve pas.
- La cabine est une reconstruction plus large que les plans du film. Les sièges et personnages sont raccordés, mais la caméra, la géométrie, les gestes de dialogue, l’équipage et le mitrailleur ne sont pas reproduits intégralement.
- Le trio, le duo, la berge, la chute et les deux inserts de soin sont des poses fixes. Leur déplacement ou leur alternance ne fournit pas un cycle complet de portage, de chute ou de manipulation.
- Les jambes cachées, certaines vues de côté, le bas des corps aquatiques et une partie des contacts sont reconstruits. Les cadences et trajectoires sont adaptées au jeu.
- **53 concepts restent sans ressource spécifique.** D’autres disposent de substituts, de composants peints ou d’effets procéduraux partiels. Les cycles des autres personnages et tenues, plusieurs gestes et états de mort, ainsi que des raccords de scène restent incomplets.
- Les contrôles mobiles utilisent le clavier et des tailles de viewport de 320 et 390 px ; ils ne valident pas des commandes tactiles sur un appareil physique. Le lecteur Mausolée est testé dans une iframe locale, pas dans toute l’application de production.

Ce lot fournit des images supplémentaires, des états raccordés et des preuves de fonctionnement précisément délimitées. Les rapports conservent les manques, les essais échoués et les reconstructions nécessaires.

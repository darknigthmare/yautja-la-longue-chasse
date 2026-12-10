# QA — seconde continuation Predator (1987), 6 décembre 2026

Ce dossier conserve les preuves de candidate.6. Chaque exécution reste attachée au hash du build réellement examiné. Les anciens dossiers du 5 décembre et du premier lot du 6 décembre ne sont pas modifiés.

## Registre

| Exécution | Résultat | Build |
|---|---|---|
| [Tests initiaux](node-tests.tap) | **99 / 99**, avant le décalage du mécanicien et l’ajout de son test géométrique | Avant correction A01 |
| [Parcours des scènes](browser-scene-expansion-01/scene-expansion-report.json) | **13 contrôles, 21 captures**, réussite, sources stables, aucune erreur JavaScript ni requête échouée | `d2606251b5037bb94f880af3b6b8374f5a52e6878df24e84f856f11a82633fbe` |
| [Tests finaux et empreintes](node-tests-final.json), [sortie brute](node-tests-final.tap) | **100 / 100**, aucun échec ou test ignoré | `e4bd7c3f54228977a957ce0c2fe7c8817f4325661300ab2fc01b0514ad086908` |
| [Contrôle ciblé final](browser-visible-effects-01/visible-effects-report.json) | **3 scénarios, 9 captures**, réussite, sources stables, aucune erreur JavaScript ni requête échouée | Même build final |
| [Lecteur préparé](prepared-runtime.json) | **147 fichiers**, dont 139 WebP ; empreinte du reçu source identique | Même build final |

## Parcours des scènes

Le [script exécuté](verify-scene-expansion.mjs) emploie de vrais clics et touches, les images réellement décodées et l’API de lecture `Predator1987ReadOnly`. Il conserve sa copie exacte et celle du reçu de build dans le dossier d’exécution.

Les contrôles couvrent :

- Le chargement des **139 images**, les deux définitions d’atlas / 12 cellules existantes, et l’absence du M134 bloqué.
- L’arrivée paisible A01 avec personnel au sol et poussière ; les accessoires et non-combattants côtiers A02.
- Le vol H01 de **9 secondes** : cockpit, quatre compositions de cabine, portrait partiel de porte, puis rappel de 6 secondes ; commandes et sauvegardes protégées.
- Le poste bas et la passerelle de H04, en arrière-plan sans nouvelle surface praticable.
- Les **12 neutralisations** de H05, les sacs et le panier, l’insert de salle commune de **3,5 secondes**, la jarre sur la table et la reprise au même emplacement sur H05:1 ; H05 ne passe pas prématurément à terminé.
- Les deux cadrages distincts après l’assaut, pour montrer le feu et les débris entiers.
- L’écume uniquement à la fin de la chute, les trois instances d’arcs en P10:2, leur disparition à l’étape suivante.
- Le feu et les étincelles déclenchés par une attaque réelle ; leur expiration ; le tir de P12 et Dutch toujours vivant.
- Le pare-brise devant le panorama d’explosion, la fin canonique et l’absence de trophée Dutch.
- Le même contenu préparé dans une iframe de lecteur et le protocole public de pause.

Les 38 panoramas, les 177 variantes de source et les parcours du [rapport de couverture](../../v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261206B.json) sont une inspection de source distincte. Ils ne représentent pas 177 parcours navigateur ni une nouvelle certification des animations.

## Défaut corrigé et limites des premières captures

La capture [01-coastal-ground-crew-dust.png](browser-scene-expansion-01/01-coastal-ground-crew-dust.png) révèle le sac x655 devant les jambes du mécanicien x645. Le personnage a été déplacé à **x745**, sans changer son PNG, sa hauteur ou son ancre. Les bornes rendues laissent environ **54,6 px** entre le bord droit du sac et le bord gauche du personnage. Le test ajouté vérifie aussi la séparation du mécanicien et de Dutch à l’objectif.

La capture [14-plasma-impact-canonical-survival.png](browser-scene-expansion-01/14-plasma-impact-canonical-survival.png) a été prise trop tard pour montrer les étincelles de 0,4 s, même si le vérificateur les avait bien observées avant la capture. Dutch est également occulté par le Hunter dans ce cadrage. Le reçu reste conservé ; cette image n’est pas présentée comme une validation visuelle de l’effet plasma.

Les arcs de P10 sont discrets dans la vue générale. La revue finale les examine aussi de près à partir du rendu réel du lecteur. Toute pause utilisée pour les courts effets passe par l’API publique du lecteur, sans modification de l’état du jeu ni ajout artificiel d’effets.

## Contrôle ciblé sur le build final

Le [script ciblé](verify-visible-effects.mjs) sert le contenu préparé dans une iframe et utilise `YautjaArchiveHost.setPaused(true)` pour figer un événement réellement déclenché. Il vérifie l’horloge et les placements arrêtés, puis reprend le jeu pour observer la disparition des effets. Aucune variable interne de progression, aucune cible et aucun effet ne sont injectés.

| Scénario | Preuve et constat |
|---|---|
| A01 après correction | [Vue complète](browser-visible-effects-01/01-a01-mechanic-duffel.png) et [détail](browser-visible-effects-01/01b-a01-mechanic-duffel-detail-2x.png) : jambes et bottes du mécanicien dégagées ; sac distinct. |
| P10, panne au bord de l’eau | [Vue complète](browser-visible-effects-01/02-p10-cloak-arcs.png), [crop natif](browser-visible-effects-01/02b-p10-cloak-arcs-canvas-detail.png) et [détail DPR2](browser-visible-effects-01/02b-p10-cloak-arcs-detail-2x.png) : trois placements bleus près du masque, du torse et de l’avant-bras ; disparition après l’étape 2. |
| P12, impact plasma | [Vue complète](browser-visible-effects-01/03-p12-plasma-impact.png), [crop natif](browser-visible-effects-01/03b-p12-plasma-impact-canvas-detail.png) et [détail DPR2](browser-visible-effects-01/03b-p12-plasma-impact-detail-2x.png) : petites étincelles sur Dutch, séparé du Hunter. [Après reprise](browser-visible-effects-01/04-p12-after-resume.png), effet éteint et Dutch toujours vivant. |

Les détails DPR2 proviennent directement de captures navigateur avec facteur d’affichage de deux ; aucune image native n’a été agrandie ou retouchée dans les assets. Les arcs et les petites étincelles restent peu contrastés en vue générale. Le globe cyan procédural du projectile est distinct de la nouvelle image d’impact et attire davantage l’œil. La revue confirme des placements et une apparition cohérents, sans prétendre à un effet cinématographique reproduit 1:1.

Le champ `visualReview` du reçu automatique décrit son statut au moment où le script a fini de capturer. La revue d’images effectuée ensuite est consignée séparément dans [visual-review.json](visual-review.json) ; le reçu initial n’est pas réécrit pour lui attribuer cette inspection ultérieure.

## Revue visuelle

Le [registre de revue](visual-review.json) distingue les captures inspectées, les défauts constatés, les corrections et les limites. Les éléments du camp, le cockpit d’insertion et le portrait de porte ont été revus par un autre agent que celui qui a construit les captures. Il s’agit de contrôles visuels par agents, sans approbation artistique humaine.

Le poste bas repose dans les feuilles ; la passerelle reste derrière les commandos ; sacs, panier et jarre ont des appuis lisibles. Le feu après l’assaut charge un peu la zone des jambes de Dutch dans la capture, mais son alpha se mélange au fond et son contact avec la hutte est lisible. Le bois brisé reste au pied de la hutte. Le pare-brise final laisse le champignon visible.

## Environnement et reproduction

Versions réellement utilisées : Node **24.22.3**, sharp **0.35.5**, Playwright Core **1.62.1**, Chromium **158.0.8127.0** (`/tmp/chromium`). Elles sont consignées sans modifier les versions déclarées dans les dépendances du dépôt.

Depuis la racine du dépôt, après le build :

```sh
PREDATOR_CHROMIUM_PATH=/tmp/chromium node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261206B/verify-scene-expansion.mjs /tmp/predator-scene-review-new
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261206B/verify-visible-effects.mjs /tmp/predator-effects-review-new
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

Les scripts de navigateur refusent de remplacer un reçu existant : employer un nouveau dossier. Les commandes de reproduction ne sont pas des reçus d’exécution supplémentaires. Les fichiers `.tap` conservent la sortie réelle du test runner, ici au format de rapport lisible de Node.

## Portée

Le dossier atteste les contrôles locaux listés. Il ne prouve pas une fidélité 1:1, un cycle articulé nouveau, un essai tactile physique, un parcours exhaustif des campagnes, une exécution de toute l’application principale, une fusion ou un déploiement. Les **33 concepts sans ressource spécifique**, les générations bloquées et les substitutions partielles restent documentés dans la [livraison](../../v0.4.0/docs/DELIVERY_CONTINUATION_20261206B.md) et la couverture.

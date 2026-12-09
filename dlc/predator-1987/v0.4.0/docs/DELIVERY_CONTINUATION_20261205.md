# Predator (1987) — livraison de la continuation du 5 décembre 2026

## Résultat de cette reprise

La version **0.4.0-candidate.4** réunit le contenu récupéré des travaux précédents, les nouvelles images guidées par photogrammes, les raccords de scène et le lecteur hors ligne. Elle conserve les identifiants des 16 chapitres humains, des 12 chapitres Jungle Hunter et des deux scènes d’arrivée. Quatre séquences cinématiques temporaires complètent les passages qui demandaient un autre cadrage, sans insérer de nouveaux indices dans les sauvegardes.

| Élément | Livraison |
|---|---:|
| PNG indexés dans `assets/` | 101 |
| Ressources actives, sélectionnées par une scène ou une cinématique | 99 |
| Ressources actives issues de génération | 97 |
| Ressources actives réemployées du projet | 2 |
| Anciennes variantes indexées mais désactivées en scène | 2 |
| Études historiques supplémentaires hors manifeste | 2 |
| PNG récupérés dans le lot indexé | 78 |
| Nouvelles sorties de génération de cette continuation | 23 |
| WebP de livraison, sans perte et sans remise à l’échelle | 101 |
| Séquences du film suivies par la couverture | 26 |

Les deux variantes désactivées sont `dillon-wounded` et `hunter-wristbomb-open`, remplacées par leurs versions `-r2`. Les études de pompe opaque et de première prise en main du minigun de Blain sont conservées sous `art-source/archived-studies/`. Elles ne gonflent pas le compte des ressources actives.

## Récupération vérifiée

La comparaison initiale porte sur le commit distant `e488b7180516f8c43673b51ef116a5f8dcdbc998` de la branche d’intégration de la PR 256. Les trois archives V0.1–V0.3 et les sources V0.3 déjà présentes ont été conservées. Les 55 PNG du premier lot V0.4 n’existaient pas à leur chemin DLC dans cet arbre distant : leur présence dans un ancien objet Git transféré ne signifiait pas qu’une branche les publiait.

Le matériel d’une continuation plus récente a ensuite fourni 77 PNG indexables. Un fond d’après-explosion oublié a été retrouvé et ajouté sans modification, portant le lot récupéré à 78. Les 23 nouvelles générations de ce travail donnent les 101 PNG actuels. Les deux autres études retrouvées sont archivées séparément.

Les sources du moteur, outils de construction, métadonnées artistiques, rapports et captures de QA sont inclus dans la livraison. Les PNG originaux gardent leurs octets natifs. Les quatre audits historiques à 55 images sont inchangés; les nouveaux rapports sont séparés. Le détail de la comparaison avant publication est conservé dans [le relevé de récupération](../../qa/continuation-20261205/recovery-before-publication.md).

## Les 23 nouvelles images

| Passage | Nouveaux fichiers |
|---|---|
| Ouverture orbitale | `orbital-earth-background`, `orbital-hunter-ship` |
| Vol et insertion | `helicopter-insertion-background`, `insertion-canopy-background`, `commando-rappel` |
| Arrivée et briefing | `coastal-rowboat`, `duffel-bag`, `command-chair` |
| Camp de guérilla | `camp-palm-screen`, `camp-wood-crate`, `camp-metal-drum`, `camp-satchel`, `camp-office-background` |
| Jungle et pièges | `green-blood-leaf`, `fern-cluster`, `hanging-vines`, `mac-razor`, `trap-net-occupied`, `final-rock-shelter` |
| Explosion et extraction | `blast-mushroom-background`, `dutch-extraction-seated`, `anna-extraction-seated`, `helicopter-bench-seat` |

Chaque image possède une fiche `art-source/<id>.json` avec le prompt, les références, les empreintes, les dimensions et les limites de reconstruction. Un appel de génération produit un asset indépendant. Les originaux ne sont ni détourés ni redessinés après génération par un script.

## Raccords dans le parcours

L’arrivée commence par un plan orbital de cinq secondes, puis revient à A01. Le vaisseau est séparé du fond terrestre. Les captures ne permettent pas d’établir la coque d’une capsule : le largage reste un point et une traînée, conformément à [la note de référence orbitale](ORBITAL_PROLOGUE_REFERENCE_NOTE_20261205.md).

H01 conserve le briefing et le départ, avec six secondes de cabine rouge puis six secondes de rappel. La corde est attachée à la main du commando et au Bell 212. L’identité de cette silhouette n’est pas attribuée à un membre précis de l’équipe, car le photogramme ne l’établit pas. La confrontation avec Dillon en H06 ouvre un insert de quatre secondes du bureau du camp, puis rend le contrôle à la même position et à l’étape suivante.

Au camp, deux brins relient la pompe et les poulies du pick-up. La sacoche suit le plateau du véhicule et disparaît après l’assaut. Les caisses, le récipient métallique, la paroi de palmes, les sacs de sable et la hutte endommagée suivent leurs états de scène. Le contenu du récipient métallique n’est pas identifié comme du carburant faute de preuve.

Les filets ont désormais trois états : intact, occupé et déchiré. En P06, l’occupation exige une capture effective au sol à proximité du piège. Le corps indépendant du Hunter est alors masqué; `E` libère le personnage et rétablit ses commandes. Un garde empêche de valider la libération depuis la canopée avant la capture. L’absence de l’image conserve un fonctionnement de secours sans capture invisible. Les deux cordes remontent hors cadre; la traverse de canopée n’est visible que lorsqu’un acteur emprunte réellement ce plan.

Le final raccorde l’abri rocheux, les pieux, le contrepoids suspendu, le masque posé et le bracelet ouvert à leurs étapes. Les réussites H15 et P12 sont enregistrées avant le panorama de quatre secondes du champignon lointain. H16 garde son extérieur d’après-explosion, puis montre Dutch et Anna assis sur une banquette, avec le pilote dans la cabine de jour. Les poses assises suivent leur support; aucun acteur de sol n’est superposé à ces plans.

## Construction et vérification

Le lecteur final contient **203 807 octets de HTML** et **97 822 044 octets d’images WebP**, soit **98 025 851 octets** pour ces éléments de jeu. Le dossier complet reste nécessaire : ouvrir le HTML isolé ne fournit pas ses images. Le préparateur du Mausolée produit 109 fichiers, dont le pont, le descripteur et les dépendances relatives.

Le build vérifie les empreintes des PNG, les dimensions, les pixels visibles et tout le canal alpha de chaque conversion WebP. La couverture exécute les sélecteurs du jeu sur 98 étapes, leurs variantes, 38 panoramas et les déclencheurs des quatre cinématiques. Aucun ID demandé n’est introuvable. Ces vérifications prouvent la cohérence des fichiers et des raccords inspectés, pas une fidélité artistique métrique.

La suite Node finale passe **70 tests sur 70, sans test ignoré**. La passe navigateur complète 03 réussit 21 contrôles et produit 27 captures, avec les deux erreurs 404 intentionnelles des scénarios de secours. Le dernier ajustement de traverse est vérifié séparément sur le HTML final par le contrôle ciblé de canopée. Les rapports conservent leurs empreintes respectives : la passe complète avant ce dernier changement n’est pas réattribuée à un autre binaire.

La passe 02 interrompue par une fermeture de cible Chromium est conservée. Le contrôle a ensuite été rejoué en isolant les contextes et en réduisant les copies de buffers dans le harnais. Aucune cause certaine de cet incident isolé n’est affirmée. Les versions d’exécution, résultats, captures et limites figurent dans [le bilan QA](../../qa/continuation-20261205/README.md).

## Limites artistiques encore ouvertes

Cette livraison ne déclare pas terminés tous les sprites et animations du film. Le référentiel de 246 concepts mélange objets, composants, poses, effets et répétitions entre scènes; il ne correspond pas à 246 PNG. Le rapport courant conserve notamment 54 concepts sans ressource spécifique et distingue les substituts fixes des éléments dédiés.

Les poses assises de toute l’escouade pendant le vol initial, les cycles de marche/course/nage/chute, le portage de Poncho, les soins animés, les tirs successifs et le corps-à-corps restent à compléter. Le déplacement d’un PNG par le moteur ne devient pas un cycle dessiné. Les proportions hors champ, une partie des intérieurs et les poses entières reconstituées restent explicitement signalées.

Les générations bloquées, dont l’arc documenté lors de la reprise précédente et la Claymore de cette continuation, ne sont pas comptées comme produites. Le masque existant est un réemploi identifié, pas une nouvelle génération validée. Les indicateurs de validation artistique humaine et de fidélité canonique 1:1 restent faux.

Le fichier [SCENE_COVERAGE_CONTINUATION_20261205.md](SCENE_COVERAGE_CONTINUATION_20261205.md) fournit le relevé scène par scène complet, les aliases, les ressources réellement choisies et les manques. Le build complet de l’application hôte et les performances d’un téléphone physique ne sont pas attestés par les contrôles du lecteur autonome et de son iframe de test.

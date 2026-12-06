# Predator (1987) — seconde continuation du 6 décembre 2026

**Version : `0.4.0-candidate.6`, à partir de candidate.5.** Ce lot ajoute **22 PNG natifs indexés**, leurs 22 versions WebP sans perte et leurs raccords dans le lecteur : cockpit et personnel, côte, camp, eau et effets du final. Trois variantes supplémentaires restent archivées avec leur provenance, hors manifeste. Le code du lecteur et la ligne de catalogue sélectionnent candidate.6.

Cette note décrit le contenu et les preuves locales. La publication sur la branche et les contrôles GitHub sont suivis dans la [PR #259](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/259) ; le présent fichier ne constitue pas un reçu de fusion ou de déploiement.

## Inventaire mesuré

| Mesure | Candidate.5 | Candidate.6 |
|---|---:|---:|
| PNG indexés | 117 | **139** |
| PNG actifs | 115 | **137** |
| PNG sélectionnés dans les états normaux inspectés | 114 | **136** |
| Études PNG archivées hors manifeste | 3 | **6** |
| Concepts historiques sans ressource spécifique | 53 | **33** |
| Concepts historiques suivis | 246 | **246** |
| Atlas de mouvement / cellules natives | 2 / 12 | **2 / 12** |
| Cinématiques définies / déclencheurs | 6 / 7 | **7 / 8** |

Les [données de couverture](SCENE_COVERAGE_CONTINUATION_20261206B.json) et leur [lecture détaillée](SCENE_COVERAGE_CONTINUATION_20261206B.md) inspectent **30 chapitres, 98 étapes, 177 variantes d’état, 24 échantillons cinématiques et 38 panoramas**. Elles vérifient les empreintes, dimensions, provenances et sélections. Aucun identifiant demandé par ces parcours n’est indisponible. Le repli aquatique `dutch-river` reste actif sans être sélectionné dans les parcours normaux ; `dillon-wounded` et `hunter-wristbomb-open` restent réservés à la galerie.

Les concepts ne correspondent pas un pour un aux PNG : une image peut représenter plusieurs composants et une action peut demander plusieurs images. **La baisse de 53 à 33 n’est donc ni un pourcentage de complétion ni un score de fidélité.** Les 33 concepts n’ont aucun alias suffisant ; parmi les autres concepts toujours partiels, certains ne possèdent que des substituts ou des composants peints. Aucun n’est certifié 1:1 par ce comptage.

## Les 22 ajouts et leur emploi

| Ensemble | Nouveaux identifiants | Raccord effectif |
|---|---|---|
| Cockpit d’insertion — 2 | `insertion-cockpit-background`, `insertion-pilot-back` | Premier plan du vol H01 ; pilote de dos attaché au siège. Le Huey extérieur est masqué par les limites mesurées du pare-brise. |
| Porte d’insertion — 2 | `insertion-door-background`, `insertion-door-gunner` | Dernier plan du vol : tête et épaules de l’équipier, autre Huey à droite dans l’ouverture. Il s’agit d’un portrait partiel, sans arme ni mains. |
| Personnel au sol — 1 | `military-ground-crew` | A01, près de la queue du Huey ; position corrigée pour dégager les deux jambes du sac. |
| Vie sur la côte — 3 | `coastal-firewood`, `coastal-masonry-blocks`, `coastal-campfire` | A02, autour du palapa et des civils ; contact au sol et profondeur conservés. |
| Structures du camp — 2 | `camp-watchpost`, `camp-footbridge` | Visibles dès H04, puis H05/P02. Le poste remplace une hutte générique et une barricade redondante ; la passerelle reste un décor arrière. |
| Accessoires du camp — 3 | `camp-supply-sacks`, `camp-woven-basket`, `camp-earthenware-jug` | Sacs et panier à l’extérieur ; jarre sur la table de l’insert intérieur. |
| Pièce commune — 1 | `camp-rest-hut-background` | Nouvel insert de 3,5 s après les 12 neutralisations de H05:0, puis retour au même emplacement sur H05:1. |
| Camp après l’assaut — 2 | `camp-fire-smoke`, `camp-wood-debris` | Fumée raccordée à la hutte brûlée ; débris au sol, uniquement dans les états après l’assaut. |
| Poussière et eau — 2 | `rotor-dust`, `waterfall-spray` | Voile bas discret à l’arrivée ; écume uniquement lorsque la pose de chute atteint le bassin. |
| Panne du camouflage — 1 | `cloak-malfunction-arcs` | Trois petites instances suivent le masque, le torse et l’avant-bras du Hunter existant, seulement en P10:2. |
| Impacts nocturnes — 2 | `impact-sparks`, `night-impact-fire` | Dessinés lors des événements d’impact de H15/P12, puis retirés avec leur minuterie. Le tir plasma canonique laisse Dutch vivant. |
| Pare-brise final — 1 | `extraction-cockpit-overlay` | Cadre transparent devant le panorama d’explosion lointaine ; le champignon reste visible au centre. |

Le vol H01 dure désormais **neuf secondes** : cockpit, quatre plans de cabine déjà présents, puis portrait de porte. Le rappel conserve ses six secondes. Les contrôles et les déplacements restent verrouillés pendant les passages protégés ; les images de repli prennent le relais si les nouveaux fonds ou personnages ne sont pas chargés.

Le nouvel insert du camp ne termine pas H05 et ne décale aucun chapitre. La jarre utilise une ancre de la table du fond, non une position d’écran indépendante. Le passage est sauté si son fond manque. La passerelle ne crée ni collision, ni chemin praticable supplémentaire : les acteurs circulent devant elle.

Les effets ajoutés sont des **images fixes**. Leur apparition, leur disparition, leur transparence et leur déplacement procédural ne constituent pas des cycles articulés supplémentaires. Le corps du Hunter n’a pas été régénéré.

## Références, provenance et sorties écartées

Les observations et les captures effectivement utilisées sont consignées dans trois dossiers complémentaires :

- [Équipage et côte](VISUAL_REFERENCE_CREW_20261206B.md), avec les [données et le refus de génération](VISUAL_REFERENCE_CREW_20261206B.json).
- [Camp](VISUAL_REFERENCE_CAMP_20261206B.md), avec ses [données de référence](VISUAL_REFERENCE_CAMP_20261206B.json).
- [Eau, poussière, panne, impacts et pare-brise](VISUAL_REFERENCE_FX_20261206B.md), avec ses [données de référence](VISUAL_REFERENCE_FX_20261206B.json).

Chacun des 22 nouveaux PNG possède une provenance dans `art-source/` : prompt exact, entrées fournies au générateur, URLs des photogrammes, empreintes, dimensions, alpha et limites. Les anciennes provenances conservent leurs lacunes déclarées, notamment les prompts non retrouvés et les réemplois. Les fichiers natifs sont conservés sans retouche de pixels. Les WebP du lecteur sont séparés des originaux et vérifiés sans perte par le build. Les photogrammes téléchargés pour l’inspection ne sont pas ajoutés comme images du jeu.

Les secondes variantes plus lumineuses du personnel au sol et des blocs maçonnés, ainsi que la première version trop fumante du feu côtier, restent dans `art-source/archived-studies/`, avec leurs métadonnées. Les premières versions du personnel et des blocs sont celles retenues dans le jeu. Les études ne gonflent pas les comptes de ressources actives ou de concepts représentés.

### Génération du M134 de porte bloquée

La demande `insertion-door-minigun` a été refusée à la sortie par le générateur (`moderation_blocked`, catégorie `illicit`, requête `e2794e20-ff15-49ff-8cad-b10d9388b418`). **Aucun PNG n’a été reçu, aucun nouvel essai reformulé n’a été lancé et aucune arme de remplacement n’a été générée.** Le refus et le prompt restent dans le dossier de référence équipage. Le concept `door_m134` demeure sans ressource spécifique.

Le portrait humain de porte est un asset distinct, limité au casque, à la tête et aux épaules. Son cadrage ne prétend pas restituer le geste des mains ni la mitrailleuse. Les anciens registres de blocage de l’arc, de la Claymore et du masque détaché sont conservés.

## Validation et identité du build

| Preuve | Résultat et portée |
|---|---|
| [Tests Node finaux](../../qa/continuation-20261206B/node-tests-final.json) | **100 / 100**, aucun échec ni test ignoré, après la correction du mécanicien ; sources, règles, séries et packaging du dossier. |
| [Parcours navigateur initial](../../qa/continuation-20261206B/browser-scene-expansion-01/scene-expansion-report.json) | **13 contrôles réussis, 21 captures**, sur le build précédant le décalage du mécanicien. Décodage, arrivée, insertion, camp, chute, panne, impacts, final et lecteur installé. |
| [Contrôle ciblé final](../../qa/continuation-20261206B/browser-visible-effects-01/visible-effects-report.json) | **3 scénarios réussis, 9 captures**, sur le build final : mécanicien séparé du sac, arcs attachés au Hunter, étincelles du vrai tir plasma sur Dutch distinct et vivant ; disparition après reprise. |
| [Préparation du lecteur](../../qa/continuation-20261206B/prepared-runtime.json) | **147 fichiers**, dont 139 images, préparés pour le lecteur ; reçu source identique et pont `yautja-archive-v1`. |
| [Registre de QA](../../qa/continuation-20261206B/README.md) | Distingue les exécutions, leurs empreintes, les captures manquées et les contrôles ciblés après correction. |

Le build final après déplacement du mécanicien contient **268 654 octets de HTML** et **133 838 346 octets d’images**. Son SHA-256 HTML est `e4bd7c3f54228977a957ce0c2fe7c8817f4325661300ab2fc01b0514ad086908`.

Le premier parcours porte sur `d2606251b5037bb94f880af3b6b8374f5a52e6878df24e84f856f11a82633fbe`. Il avait correctement observé les événements de jeu, mais sa capture A01 montrait le sac devant les jambes du mécanicien ; le rendu a été décalé de x645 à x745. Sa capture P12 a été prise après expiration des étincelles : cette image seule ne prouve pas l’aspect du bref effet. Le registre de QA conserve ces résultats et leur portée sans les attribuer au build corrigé.

Le contrôle ciblé utilise le lecteur préparé et sa pause publique pour conserver à l’écran les effets réellement déclenchés au clavier. Ses sources sont stables et ses listes d’erreurs JavaScript et HTTP sont vides. Les détails agrandis sont des captures du canvas avec un facteur d’affichage de deux, sans retouche raster ni nouveau détail artistique. Les arcs bleus et les étincelles sont discernables de près mais restent discrets en vue générale ; le globe cyan procédural de plasma est visuellement dominant. La [revue visuelle](../../qa/continuation-20261206B/visual-review.json) conserve cette limite.

L’environnement local mesuré utilise Node **24.22.3**, sharp **0.35.5**, Playwright Core **1.62.1** et Chromium **158.0.8127.0**. Les versions locales de sharp et Playwright diffèrent des dépendances déclarées par le dépôt ; les fichiers de verrouillage ne sont pas modifiés pour masquer cet écart.

## Ce qui reste à produire et à valider

**La fidélité artistique 1:1 n’est pas acquise.** Les validations humaines et canoniques restent à `false`. Les plans du film guident costumes, silhouettes, couleurs et accessoires, mais les parties cachées, les intérieurs complets, la perspective jouable et plusieurs contacts sont reconstruits.

Le registre conserve **33 concepts sans ressource spécifique**, notamment le M134, des détails du briefing et des équipements abandonnés, certains accessoires et effets de la défense nocturne, la végétation endommagée, plusieurs éléments des pièges, les tubes du masque détaché, le flash final et l’onde de choc. La liste exhaustive et l’association à chaque séquence sont dans la couverture. Le « grand feu de préparation » reste à confirmer dans les références : le nouvel effet de flammes d’impact ne ferme pas ce besoin historique.

La marche et la nage existantes gardent leurs limites ; les autres gestes et états animés ne sont pas achevés. Les contrôles de ce lot sont exécutés sur ordinateur dans un navigateur local et un lecteur préparé de test. Ils ne certifient ni un appareil tactile physique, ni un parcours de toutes les possibilités du jeu principal, ni une mise en production.

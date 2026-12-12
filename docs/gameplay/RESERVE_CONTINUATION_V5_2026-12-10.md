# Réserve V5 — identité des corps, capture vivante et mobilité native

Ce lot prolonge la [lecture du groupe et les conséquences du retour en V4](RESERVE_CONTINUATION_V4_2026-12-10.md). Il corrige les liaisons graphiques entre l’expédition source, la dépose, la chasse et la stase ; remplace six silhouettes Endgame génériques ; protège les figures régionales uniques ; et distingue le vol réel des comportements de nage qui utilisaient un contrôleur aérien.

La clôture locale est achevée : les douze échecs identifiés de la campagne initiale sont résolus, les recettes navigateur sont rattachées aux sources finales, et le typage ciblé ainsi que le lint ont réussi. Le [dossier de preuves](../qa/reserve-continuation-v5-20261210/README.md) distingue les vérifications reprises, les preuves historiques conservées et les validations distantes restant à établir. Ce document ne déclare pas une fidélité canonique 1:1 de l’ensemble du bestiaire.

## Une même identité graphique de la source à la stase

Le [résolveur de présentation V5](../../app/game/systems/reserveHuntArtPresentationV5.ts) et le [composant commun](../../app/game/ReserveHuntActorArtV5.tsx) sont utilisés par le terrain, la cinématique de dépose, le portrait du catalogue et l’intake. Ils sélectionnent les images à partir de la source exacte et des états existants, sans renommer une créature ni lui emprunter les poses d’une espèce voisine.

Les atlas de chasse V7/V8 utilisent leurs vraies cellules **256×192**, dans des bandes **1536×192**. Le portrait est réellement clipsé et conserve ses proportions ; `preserveAspectRatio="none"` et le débordement de la bande ne servent plus de cadrage. Les sprites animés séparent la fenêtre de pixels du cadre ancré au pied : un bras ou une foulée plus large ne déplace pas le corps physique.

Les états vivants sont distincts de la mort. `stunned` demande une pose `restrained`, `captured` une pose `stasis`, et seul `dead` demande la mort. Sans pose dédiée, le repli garde la cellule d’impact 4 ou une pose native tenue. Il n’utilise plus la cellule de mort 5 pour un captif vivant.

| Famille | Raccord effectué |
| --- | --- |
| 30 unités RTS | Vraies marches gauche/droite, 11 clips de repos et 10 clips d’attaque existants. Un geste spécialisé exige la sémantique de l’action réellement engagée. |
| Proie de sous-bois V239 | Quatre dessins de marche pour chaque côté. |
| Deux profils Homeworld V74 | Huit orientations natives, repos et quatre dessins de marche par direction, avec leurs fenêtres et appuis. |
| Quatre faunes Badlands | Conservation du sens natif gauche, puis application du sens logique sans double retournement. |
| Atlas V7/V8 | Cadence déclarée par la source, cellules de marche/attaque/impact/mort correctement séparées. |

Les images sont échantillonnées depuis le tick de simulation existant. Aucun minuteur d’animation indépendant n’a été ajouté. Le mouvement réduit tient une image native ; la pause et le rejeu conservent le même échantillon à tick égal. Les chargements d’images n’écrivent aucun état de combat ou de capture.

### Expédition source dans HuntCanvas

[HuntCanvas](../../app/game/HuntCanvas.tsx) utilise le même résolveur via [le rendu Canvas V5](../../app/game/systems/reserveHuntArtCanvasV5.ts). Le corps reste attaché à ses pieds physiques et les proportions de sa fenêtre sont conservées. La provenance et le statut artistique suivent le résultat de sélection comme dans le DOM.

Le préchargement est borné au profil engagé. **L’image de base est requise ; les poses et clips supplémentaires sont optionnels et continuent de charger sans retenir le départ ou la reprise.** Tant qu’une nouvelle image n’est pas disponible, le rendu garde la source exacte et son repli vivant. Un échec de chargement ne fait pas réapparaître le sprite d’une autre espèce utilisé par le contrôleur physique : l’indisponibilité reste attachée à cette identité, avec son signal nominatif. Ce contrôle graphique ne modifie ni les témoins de filet, ni la sécurisation, ni le rapport de retour.

## Onze PNG identifiés, deux fonctions distinctes

Le lot ajoute **11 fichiers PNG, soit 18 055 125 octets** : cinq planches de deux poses vivantes et six silhouettes originales Endgame. Les onze empreintes SHA-256 recalculées correspondent à leurs manifestes. Le recadrage se fait à l’affichage ; les pixels des fichiers retenus n’ont pas été retouchés localement.

### Dix poses vivantes sur cinq références exactes

Le [manifeste des poses vivantes](../../app/game/data/reserveLiveCapturePosesV5.json) lie exactement les sources V7 du marine colonial, du Bad Blood Netmaster, du Hell-Hound Stalker, du River Ghost Brute et du Xeno Drone à leurs poses d’immobilisation et de stase. Les nouvelles fenêtres conservent un cadre de référence **768×576** et un pivot mesuré par pose.

Ces images portent l’origine `generated-native-reference` et le statut `human-review-pending`. Les [références, prompts, hashes et observations d’alpha](../art/reserve-live-capture-v5-provenance.json) restent disponibles. Une variante V8 au nom proche n’est pas assimilée à la référence V7. Les anciennes définitions qui partageaient déjà ces images conservent leur liaison sans que cela rouvre leur admissibilité.

### Six corps Endgame propres à leur identité

Le [manifeste Endgame](../../app/game/data/reserveEndgameArtV5.json) remplace le polygone partagé par une image distincte pour chaque source suivante :

| Source Réserve | Créature |
| --- | --- |
| `serekh-dune-burrower` | Fouisseur des dunes |
| `oseris-canopy-prowler` | Rôdeur de canopée |
| `cinder-ash-salamander` | Salamandre des cendres |
| `naraka-mire-hydra-young` | Jeune hydre de vase à trois têtes |
| `mycora-spore-bearer` | Porteur de spores |
| `acheron-obsidian-sentry` | Sentinelle d’obsidienne |

Le [mapping Endgame](../../app/game/systems/endgameCaptureArtV2.ts) transmet cette même image à la rencontre et à la Réserve. Les six corps sont des créations originales du projet : `generated-original`, `human-review-pending`, sans certification de reproduction d’une créature de film. Leur [dossier de provenance](../art/reserve-endgame-v5-provenance.json) distingue leur production de leur validation artistique. Un dessin vivant unique n’est pas présenté comme un atlas animé.

[EarthDuelSceneV208](../../app/game/EarthDuelSceneV208.tsx) recadre les fenêtres natives sans les étirer. La règle CSS `.stage > svg` dimensionne uniquement le SVG principal. La réflexion du dessin vers le chasseur est placée dans un groupe interne, autour du centre du rectangle source ; les transformations de charge et de fuite restent sur leur conteneur. Le filet est dimensionné d’après la taille réellement dessinée, ce qui contient aussi l’hydre, le porteur de spores et Reef Stalker. Les nouveaux cadres bornés à 232×128 rejoignent le sol par leur bas. Les sources historiques sans sens natif déclaré et les redditions nommées gardent leur traitement existant.

## Trente figures V242 protégées, anciens dossiers conservés

Les dix régions V242 possèdent chacune un boss, un géant et un world-boss nommés. Leurs défaites participent à des contrats régionaux et leurs trophées sont uniques. Le [catalogue de capture](../../app/game/systems/reserveCaptureCatalogueV2.ts) ferme désormais les nouveaux départs de capture pour ces **30 identités**. Les dix gardes régionaux génériques restent ouverts selon leurs règles existantes.

Le catalogue conserve **755 profils**, dont **498 approches de capture admissibles sous conditions**, contre 528 avant cette protection. Ce nombre n’atteste ni une rencontre hostile effectivement jouée, ni une acquisition, ni la disponibilité immédiate d’un départ dans une campagne donnée. Le lecteur de disponibilité, le constructeur de sortie, le réducteur de départ et l’écriture canonique appliquent la protection. Des drapeaux d’occurrence tels que `unique: false` ou `mandatoryDeath: false` ne peuvent pas rouvrir ces noms.

La lecture historique est séparée de la création d’un départ dans [huntCaptureV2](../../app/game/systems/huntCaptureV2.ts). Les configurations antérieures valides restent lisibles ; les sorties actives peuvent reprendre, terminer leur embarquement et remettre leur prise. Les dossiers terminaux, prises en attente et individus déjà admis conservent leurs preuves. Cette compatibilité maintient les témoins de capture vivante, l’admission unique et l’idempotence après rechargement ; elle n’autorise pas une nouvelle copie du même nommé.

La [fixture provenant de c1895947](../../tests/fixtures/reserve-v242-capture-before-protection-v5.json) et les [tests de protection V242](../../tests/reserve-capture-v242-protection-v5.test.mjs) couvrent les étapes avant/après changement et le refus d’un nouveau départ forgé.

## Mobilité native des nouvelles déposes

Les départs actuels du [poste de commande](../../app/game/ReserveHuntCommandV1.tsx) enregistrent `mobilityRules: 'native-v1'`. Le [contrat de mobilité](../../app/game/systems/reserveHuntNativeMobilityV1.ts) fige les identités réellement volantes au départ ; les sorties existantes sans ce contrat gardent leur contrôleur et leur rejeu historiques.

Le vol agit sur l’altitude physique de l’acteur. Après la dépose, une proie volante conserve une altitude positive, traverse les portails prévus et n’imprime pas de traces au sol. Lorsqu’elle est réellement immobilisée par les commandes de filet, elle cesse de voler, passe par la gravité puis rejoint le sol avant la capture. Le retour en stase conserve le reçu de l’individu, y compris après sa recapture et son rechargement.

Cette physique ne fabrique pas un cycle d’ailes pour une silhouette encore statique. Le mouvement et la production d’animation restent deux contrats distincts.

### Milieu incompatible : refus avant toute dépense

Une surface d’eau dans un décor ne prouve pas l’existence d’un trajet aquatique continu entre dépose, poursuite et extraction. Les territoires actuels ne disposent pas d’un tel parcours validé, ni d’un parcours de chasse sur lave. Les motifs de refus sont donc exposés avant le départ, puis vérifiés par le [réducteur Réserve](../../app/game/systems/reserveHuntV1.ts) **avant toute consommation de marques ou sortie du caisson de stase**, même si une commande omet `mobilityRules`.

Les dix cas explicitement couverts sont :

| Source | Identifiant | Motif de milieu |
| --- | --- | --- |
| `isles-fauna-v1` | `requin` | Proie exclusivement aquatique (`waterOnly`). |
| `hunt-ecology-v8` | `naraka-delta--sludge-eel` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--leviathan-spawn` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--wavefin` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--storm-eel` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--razor-shark` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--tide-octopus` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--deep-lantern` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `pelagos-m--swimmer-xeno` | Mobilité aquatique native. |
| `hunt-ecology-v8` | `cinder-12--lava-skimmer` | Glisse native sur les coulées de lave. |

Les neuf profils V8 utilisaient déjà `mobility: 'flying'` comme contrôleur de déplacement. Leurs descriptions natives établissent la nage ou la glisse ; elles ne démontrent pas la présence d’ailes. Le lot conserve ces métadonnées historiques et ajoute une liste explicite de milieux incompatibles pour les nouvelles déposes. Il n’interdit pas indistinctement tous les profils volants et ne transforme pas ces neuf corps en oiseaux.

Reef Stalker, les mantas aériennes explicitement prévues et la jeune hydre Endgame ne reçoivent pas de restriction aquatique déduite arbitrairement de leur nom. Ce refus concerne le redéploiement sur les territoires actuels de la Réserve : il n’invente aucun parcours aquatique et ne retire pas les preuves d’une capture déjà réalisée dans son milieu source.

Les [tests de mobilité native](../../tests/reserve-hunt-native-mobility-v1.test.mjs) couvrent notamment les quatre mondes, le refus sans mutation de campagne, les descriptions des neuf profils V8, le vol physique, la chute après filet, la recapture et le retour. Les [fixtures historiques requin/aigle](../../tests/fixtures/reserve-native-mobility-before-v5.json) conservent leur rejeu exact de 600 ticks sans migration silencieuse.

## Audit et limites artistiques conservées

L’[audit détaillé](../art/reserve-native-art-audit-v5-20261210.md) et son [inventaire JSON](../art/reserve-native-art-audit-v5-20261210.json) couvrent **774 définitions** : 755 profils de capture, 10 offres et 9 sources Endgame. Ils recensent 303 fichiers d’art de base, 704 ressources distinctes de présentation d’acteurs et **821 ressources de présentation/catalogue**. Aucun chemin recensé n’est absent à la fois de Git et de l’arbre de travail. Cette vérification de sources ne vaut pas contrôle HTTP de chaque ressource publiée.

Les limites suivantes restent ouvertes :

- **156 profils admissibles gardent un `artGap`** : 75 contours Homeworld et 81 projections procédurales des Isles. Les six Endgame nouvellement illustrés ne sont plus les six polygones manquants de l’audit initial.
- Les références de modèles existantes ne prouvent pas toujours l’anatomie déclarée : certains modèles sont eux-mêmes des substituts. Leur projection 2D et leurs variantes doivent être vérifiées individuellement.
- De nombreux cycles d’attaque, impact, chute, mort et captivité n’existent pas encore. Le repli vivant reste visible et déclaré. Les compagnons et mobilités statiques ne deviennent pas animés par un simple changement de position.
- Dans `EarthDuelSceneV208`, le chasseur garde une silhouette simplifiée. Le raccord des six créatures et les contrôles de filet ne prouvent donc pas le rendu d’un corps Yautja modulaire complet dans cette scène.
- Un captif sombre reste difficile à distinguer sur certaines végétations. La lisibilité de son contour dans ces fonds demande encore une reprise visuelle ; les contrôles de cadrage et de chargement ne ferment pas ce point.
- Les dix poses adaptées et les six silhouettes originales restent `human-review-pending`. Une génération, un hash conforme, un crop correct ou une recette technique ne constitue pas une revue artistique humaine ni une certification canonique 1:1.
- Les ressources médicales, de portage, de travail et de stabilisation RTS déjà présentes sont recensées séparément. Elles ne sont pas assimilées à des gestes de captivité ou à de nouvelles actions jouables sans contrat correspondant.

## Validation locale et état de publication

### Campagne initiale et reprise des échecs

La campagne initiale de **492 tests**, répartis dans 48 fichiers, avait obtenu **480 succès et 12 échecs**. Onze échecs provenaient de trois ressources de désert/glace présentes dans Git au commit de départ, mais absentes du checkout sparse. Ces fichiers ont été matérialisés avec leurs octets exacts. Le douzième échec venait d’une assertion SSR qui attendait encore l’ancien cadrage CSS des atlas : le test vérifie maintenant la source sélectionnée, la fenêtre **256×192** et son échelle dans le rendu V5.

| Reprise ciblée | Résultat | Journal conservé |
| --- | --- | --- |
| Habitats, appuis et ressources des secteurs désert/glace | **31/31 réussis** | `outputs/reserve-continuation-v5-reprise/habitat-tests.log` |
| Rendu Réserve V2, contrôles et atlas natifs | **34/34 réussis** | `outputs/reserve-continuation-v5/renderer-v2-reprise.log` |

Les **12 échecs identifiés sont résolus dans ces reprises**, soit **65 tests rejoués**. La passe intégrale de 492 tests n’a pas été relancée ; les 480 succès initiaux restent attachés à leur exécution d’origine. Le dossier de clôture est [Réserve V5 — preuves du 10 décembre](../qa/reserve-continuation-v5-20261210/README.md).

Les campagnes de travail couvrent les raccords de présentation, les sources Canvas, les nouveaux arts Endgame, les protections V242 et la mobilité. Les liens ci-dessous donnent les contrats vérifiés, sans additionner les passes successives portant sur les mêmes tests.

| Campagne | Contrôles couverts | Références |
| --- | --- | --- |
| Présentation V5, dépose et intake | Vivant distinct de mort, crops, échelles et pivots, orientations, sources exactes, pause/mouvement réduit. | [Présentation](../../tests/reserve-hunt-art-presentation-v5.test.mjs), [dépose](../../tests/reserve-hunt-deployment-renderer-v1.test.mjs), [intake](../../tests/reserve-hunt-intake-v2.test.mjs). |
| Canvas source | Sélection commune, proportions, repli vivant, refus d’un autre corps, chargement optionnel non bloquant et échec de la source exacte. | [Canvas V5](../../tests/reserve-hunt-art-canvas-v5.test.mjs). |
| Endgame | Six liaisons distinctes, octets/hashes, alpha visible, crops contenant les silhouettes, orientation vers le chasseur, atlas Reef et reddition nommée conservée. | [Art Endgame V5](../../tests/reserve-hunt-endgame-art-v5.test.mjs). |
| Figures V242 | Trente noms protégés, gardes génériques, disponibilité, refus du nouveau départ, lecture/reprise/retour/admission historiques, idempotence. | [Protection V242](../../tests/reserve-capture-v242-protection-v5.test.mjs), [catalogue](../../tests/reserve-capture-catalogue-v2.test.mjs), [disponibilité](../../tests/reserve-capture-availability-v3.test.mjs). |
| Mobilité | Historique exact, refus avant dépense, distinction nage/vol, altitude réelle, portails, absence de traces au sol, gravité après filet et reçu conservé au retour. | [Mobilité native](../../tests/reserve-hunt-native-mobility-v1.test.mjs). |

**Typage ciblé final : 21/21 cibles, aucun diagnostic**, avec les options strictes du projet et 1 632 fichiers réellement résolus. Le [script reproductible](../../scripts/check-reserve-continuation-v5-types.mjs) et le [rapport final](../qa/reserve-continuation-v5-20261210/reprise/types-final.json) distinguent cette portée d’un typage complet ou d’un build de production.

**ESLint final : 36 fichiers, zéro erreur et zéro avertissement.** La clôture a corrigé les mutations de props et accès aux refs pendant le rendu dans la fixture artistique, sans désactivation de règle. Le [rapport](../qa/reserve-continuation-v5-20261210/reprise/eslint-final-summary.json) conserve les fichiers et leurs empreintes. Aucun fichier de jeu n’a changé pour résoudre ces erreurs de fixture.

### Recette artistique finale et parcours de capture conservé

| Recette | Contrôles réussis | Sources et ressources vérifiées |
| --- | --- | --- |
| Art V5 — nouvelle exécution après correction de la fixture | **349** | **979 sources et 49 ressources**, aucune modifiée ou manquante ; 18 captures. |
| Capture V2 — exécution conservée puis revérifiée | **39** | **960 sources et 154 ressources**, aucune modifiée ou manquante ; 12 captures. |

Le [rapport artistique final](../qa/reserve-continuation-v5-20261210/art/report.json) couvre les rendus DOM/Canvas, les poses vivantes, les directions natives, les six scènes Endgame préparées et l’admission. Le [rapport de capture](../qa/reserve-continuation-v5-20261210/capture/report.json) couvre filet, sécurisation, embarquement, retour, admission unique, rechargement et dépose. Les deux recettes rapportent zéro erreur de page et zéro ressource manquante.

La [vérification finale des octets](../qa/reserve-continuation-v5-20261210/byte-verification-final.json) rattache les deux rapports au lot publié. L’ancienne recette artistique reste dans le dossier historique ; elle n’est pas additionnée à la nouvelle comme une seconde couverture. Les ensembles de sources et ressources des deux recettes se recouvrent. Les rapports portent le HEAD de départ `c1895947` et les empreintes du lot V5 alors présent dans l’arbre de travail : ce ne sont pas des résultats CI de V5.

Le script de capture corrigé mesure le vrai tissu du parachute dans les deux groupes SVG introduits par V4. Cette version est celle des **39 contrôles locaux réussis** ; la correction ne transforme pas rétroactivement l’échec du job distant V4 en succès. Les captures restent des preuves techniques et des supports de relecture, sans validation artistique humaine ni certification canonique 1:1.


### État distant V4 et conditions de validation du lot V5

Lors du contrôle distant de reprise, la [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314) reste ouverte au head V4 **`c1895947`**, non fusionnée. Sur ses 22 workflows, **18 ont réussi, 3 ont échoué et 1 est encore en cours**. Le typage complet et le build de production ont réussi pour ce head V4 ; le [job Réserve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48518921054/job/149056211491) a réussi ses campagnes Node de **525 et 288 tests**, puis échoué sur l’ancien sélecteur du tissu de parachute. Les deux autres échecs signalent la divergence avec l’inventaire engagé, après production et reproduction réussies du [candidat officiel V4](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48518920797/job/149056210793). Ces résultats appartiennent à V4.

Le [déploiement Vercel de V4](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/8NDevfrDD4TuAP3JF3PGBj4mh8Bk) reste **`QUEUED`** lors de cette lecture. Aucun succès de déploiement n’est établi.

**Cette clôture accompagne la publication des sources V5 ; sa CI globale et l’admission de son inventaire restent à établir.** Le candidat V4 ne couvre pas les modifications V5. Après publication des sources V5, il faut conserver leur candidat officiel exact et ses journaux, effectuer les deux revues indépendantes, archiver l’admission précédente avant son remplacement documentaire, puis laisser les contrôles inchangés réussir sur le commit correspondant. Les fichiers présents, les onze empreintes conformes et les campagnes locales ne remplacent pas ces étapes. Les preuves historiques V3/V4 restent séparées de celles de ce lot.

# Six gabarits équipés et animations montées — vérification du 6 décembre 2026

## Résultat

La reprise conserve les six corps natifs et compose leurs tenues avant d’extraire leurs équipements. Elle ajoute aussi les cycles des deux montures et les poses du véritable personnage modulaire, raccordés à la chevauchée terrestre V156.

| Ensemble | Livrable |
| --- | --- |
| Corps natifs | 6 corps complets et 90 segments anatomiques inchangés |
| Tenues | 30 masters équipés, soit 5 styles pour chaque corps |
| Armures en jeu | 96 PNG propres à la morphologie, avec placement enregistré |
| Accessoires de contrôle | 78 découpes, 6 masters équipés et 6 masters de repli |
| Montures | 36 poses dessinées : 2 montures × repos/pas/course × 6 poses |
| Plans de monture | 36 images de base et 36 premiers plans de selle ; recomposition exacte |
| Cavalier | Squelette existant, contacts de selle/mains/pieds, montée/descente/réaction au choc |
| Mesure des semelles | 12 pieds natifs et 135 pièces modulaires, remplacements individuels compris |

Les 96 armures sont réellement consommées par `HunterRigPreview`, `HomeworldModularHunter` et `HuntCanvas`, ainsi que par les poses montées qui réutilisent le rendu articulé. Les anciennes matrices de calage restent dans la recette de production ; elles ne sont plus appliquées sur une découpe déjà ajustée.

Les 78 découpes accessoires servent de contrôle des assemblages. Les mécanismes de gantelets, identités de catalogue, couleurs, masques, dreadlocks et armes conservent leurs contrats dynamiques existants. Les 17 comparaisons de corpulence V186 restent des mises à l’échelle d’aperçu, pas 17 nouveaux corps.

## Voir les livrables

- [Les 30 tenues sur les six corps](../../../production/native-outfits-20261206/all-native-outfits.png).
- [Corps → tenue équipée → découpes → réassemblage](../../../production/native-outfits-20261206/composition-extraction-proof.png).
- [Assemblages avec accessoires](../../../production/native-outfits-20261206/all-native-accessories.png).
- [Rhinocéros et personnage modulaire en mouvement](../../../production/mount-animations-20261206/browser/series02-rhino-rider-mounted-walk.gif).
- [Biomécanique et personnage modulaire en mouvement](../../../production/mount-animations-20261206/browser/series02-biomech-rider-mounted-walk.gif).
- [Chevauchée V156 avec le véritable assemblage](../../../production/mount-animations-20261206/browser/live-v156-ride.png).

Les GIFs capturent le composant de production. Le jeu emploie les PNG RGBA et les durées du catalogue ; les GIFs de revue sont limités par leur palette et leur cadence.

## Contrôles obtenus sur la version finale

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Suite ciblée combinée | **96/96 tests**, aucun échec | `tests.log` |
| Types | **20 racines modifiées**, sémantique sans diagnostic ; syntaxe du graphe de **2 324 sources** | `typescript.json` |
| ESLint | **29 fichiers**, sortie 0 | `eslint.log` |
| Gabarits dans le navigateur | **232 observations**, 96 mélanges, 27 captures, 288 ressources ; aucune erreur ni ressource manquante | `production/native-outfits-20261206/browser/verification.json` |
| Contacts montés | **11 232 cas** sur 36 poses, 52 anatomies, deux directions et trois instants ; erreur maximale **0,00000658 pixel source** | `production/mount-animations-20261206/browser/contact-report.json` |
| Dernier navigateur monté | **23 contrôles ciblés**, aucune erreur ni ressource manquante | `production/mount-animations-20261206/browser/report.json` |
| Export des montures | **92 sorties reproductibles**, 36 poses distinctes et 36 recompositions exactes | `production/mount-animations-20261206/technical-check.json` |
| Revue visuelle indépendante | Six captures finales relues, empreintes enregistrées | `production/mount-animations-20261206/calibration/visual-review.json` |

La suite combinée comprend notamment les tests des nouvelles découpes, les dix tests du cavalier monté, les variantes modulaires et les règles de montures V153/V156. Les comptes de suites individuelles ne s’ajoutent pas au total de 96.

Un premier passage du navigateur monté a couvert les six corps natifs et les variantes associées dans les deux sens, avec **42 contrôles réussis**. Il précède le dernier ajustement de profondeur. Il est conservé dans `full-browser-report-before-final-depth-check.json` et n’est pas présenté comme une réexécution finale de ces 42 contrôles. Les 23 contrôles finaux vérifient les cas affectés, la personnalisation, les vraies commandes de chevauchée, la sauvegarde, le mouvement réduit et le mobile.

Le rapport structuré global est [`verification.json`](verification.json). Les empreintes des sources du rapport natif et du contrôle TypeScript ont été comparées aux fichiers finaux après les derniers changements.

## Défauts trouvés et corrigés

### Échelle du cavalier et position des jambes

Le premier montage du rhinocéros utilisait une échelle de cavalier de 1,5, trop grande par rapport à l’étude équipée. L’échelle retenue est **1,12** ; la biomécanique reste à **1,05**, proche de sa référence. Les appuis du rhinocéros ont été rapprochés de l’assise. Les PNG des montures restent intacts : la calibration ne redimensionne ni ne repeint leurs poses.

La branche de flexion du genou proche a été corrigée pour faire descendre la jambe vers le flanc. Les pieds utilisent maintenant un point mesuré dans les pixels opaques de leur véritable source et dans le repère de leur propriétaire. Un test emprunte un pied à une autre variante et vérifie ce pixel après sa matrice de dessin. Les articulations tournent sans allonger les segments.

### Plans et recouvrements

Dans la composition montée, le canon passe derrière le cavalier pour préserver la lisibilité du visage. La botte éloignée de la biomécanique peut passer devant la monture parce que son étrier est visible. Le pied éloigné du rhinocéros reste occulté par le corps : il ne flotte plus isolé sur le bardage. Ces choix ne modifient pas les plans du personnage à pied.

### Cadrage, équipement et personnalisation

La caméra utilise les limites réelles des silhouettes, avec un cadrage commun aux allures et aux transitions. Le chargement conserve le canon, les équipements de poignet et les gadgets effectivement équipés. Les mains sont réservées aux prises de selle ; les armes tenues en main nécessitent encore un portage monté dédié.

L’avance manuelle passe à une vraie frame, même quand la durée d’une pose dépasse 100 ms. L’atelier affiche le véritable personnage natif courant lorsque la sauvegarde ne sélectionne aucune variante de référence.

## Utilisation

Dans la personnalisation du chasseur, ouvrir **Variantes de votre collection → Animations montées**. Choisir la monture, l’allure et le gabarit de comparaison. La pause, l’avance d’image, le changement de sens, la montée et la descente permettent d’inspecter les appuis. Le panneau de repères est facultatif.

Pour la chevauchée réelle, ouvrir la fiche d’une monture terrestre déjà disponible, puis **Personnaliser → Habillage de la chevauchée**, enregistrer le choix et partir. La vitesse, le sprint, les chocs et la pause de V156 pilotent l’animation. L’option est sauvegardée par la personnalisation existante de l’animal. Les transactions de fatigue, blessures et retour restent celles de V156.

La montée et la descente animées sont inspectables dans l’atelier. La transaction de descente de V156 garde son fonctionnement instantané. Aucun nouvel animal, déblocage, combat de monture ou comportement d’IA n’est créé.

## Portée et limites de la vérification

Les corps et segments natifs sont préservés à l’octet près, et leurs équipements découpés se recomposent exactement. Les gestes des montures, surfaces cachées et prises non documentées par les références fixes restent des reconstructions. Le rhinocéros n’a pas d’étriers distincts sur ses nouvelles planches : ses pieds ont des appuis de flanc interprétés. La biomécanique utilise les étriers visibles.

**Statut artistique : `generated-unvalidated`.** La précision des contacts, les tests fonctionnels et la revue des captures n’équivalent pas à une certification artistique humaine de fidélité 1:1.

La vérification joue les composants réels et une séquence de chevauchée V156 ; elle ne parcourt pas une mission ou une campagne complète. Le contrôle TypeScript global n’a pas abouti après dépassement de mémoire. Le contrôle ciblé, avec les mêmes options strictes, est documenté séparément et ne doit pas être présenté comme un build global validé.

La première tentative de suite inclut un échec de chargement du module d’audit complet de la série 02, faute de ses sources historiques dans le checkout partiel. `initial-tests.log` conserve ce résultat. Cet audit de génération historique n’a pas été compté parmi les 96 tests réussis. Les catalogues de personnages et d’arsenal n’ont pas été modifiés par cette reprise.

Les guides locaux du projet et la documentation Next installée ont été consultés. Les guides externes épinglés étaient indisponibles ; aucun changement de moteur ou de dépendance n’a été entrepris.

## Commandes utiles

```sh
python production/mount-animations-20261206/export.py --check
node scripts/build-mounted-hunter-contacts.mjs --check
node scripts/qa-mounted-hunter-contacts.mjs
node scripts/qa-mounted-hunter-animations.mjs
node scripts/qa-native-outfit-masters.mjs
NODE_OPTIONS=--max-old-space-size=4096 node docs/qa/native-mounts-20261206/typecheck.cjs
```

Les scripts navigateur acceptent `USER_VARIANTS_BROWSER_PROVIDER` ou `USER_VARIANTS_CHROMIUM_PATH`. Le contrôle de types reprend les vingt racines enregistrées dans `typescript.json` et les déclarations ambiantes du dépôt.

Voir aussi [le pipeline des tenues](../../../production/native-outfits-20261206/README.md), [le pipeline des montures](../../../production/mount-animations-20261206/README.md) et [le runtime monté](../../MOUNTED_HUNTER_RUNTIME.md).

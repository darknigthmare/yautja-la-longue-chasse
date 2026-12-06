# Montures et cavaliers modulaires — 6 décembre 2026

## Utilisation

L’atelier de personnalisation du chasseur propose **Animations montées** dans les variantes de la collection. Les deux montures de référence disposent de six images de repos, six images de marche et six images de course chacune. L’aperçu utilise les pièces du personnage réellement sélectionné et permet de comparer les six corps d’origine, les deux directions, la montée, la descente et une réaction du cavalier au choc.

Dans les Forges, la fiche d’une monture terrestre recrutée propose un **Habillage de la chevauchée** dans sa personnalisation. Ce choix est enregistré par la commande `customize` existante. La chevauchée V156 affiche ensuite la monture animée et le personnage de la sauvegarde. Ses vrais mouvements, son sprint, ses chocs et sa pause commandent le rendu. Le nom de l’espèce, les conditions de recrutement, le BOND, les statistiques, la fatigue, les blessures et les transactions de retour restent ceux du registre existant. Les parcours de vol et de fouissage gardent leur représentation propre.

## Ce qui est produit et ce qui est calculé

Le catalogue `app/game/data/userHunterMountAnimations.json` référence les 36 images réellement produites. Le catalogue des anciennes études fixes `userHunterMountParts.json` conserve son contrat `playableMountedRig: false` ; il ne représente pas ces nouveaux cycles.

Les montées, descentes et réactions au choc du cavalier sont des poses procédurales sur le squelette existant. Elles utilisent l’image de repos de la monture, sans présenter une image de repos comme une nouvelle animation raster de celle-ci. La montée et la descente peuvent être inspectées dans l’atelier. La transaction de descente en V156 conserve son comportement existant et ne dépend pas de la fin d’une animation décorative. Aucun saut, atterrissage terrestre ou attaque inédite n’est annoncé.

## Placement et proportions

Chaque montage partage les points de selle, mains et pieds du même instant que la monture. Le bassin reste sur le contact de selle. Les deux chaînes de bras et les deux chaînes de jambes sont résolues par rotations ; leurs longueurs et les proportions internes du corps ne sont jamais étirées. Une rotation limitée du poignet ou du pied et une petite inclinaison du torse permettent aux anatomies plus courtes d’atteindre le contact. Un point hors de portée reste mesurable comme une erreur, au lieu d’être dissimulé par un redimensionnement d’un membre.

L’échelle du cavalier est uniforme et constante pour chaque monture : **1,12 pour le rhinocéros**, recalée sur les proportions de l’étude équipée, et **1,05 pour la monture biomécanique**. Les appuis sur les flancs du rhinocéros sont interprétés : les images ne montrent pas d’étriers distincts. Les pieds de la monture biomécanique utilisent ses étriers visibles.

Les points de semelle proviennent des pixels opaques des douze pieds natifs et des 135 découpes de pieds et de bottes modulaires. Le générateur les exprime dans le repère de l’os du propriétaire de chaque pièce. Le solveur choisit les pièces réellement présentes, y compris un pied ou une botte empruntés à une autre variante. Les matrices de dessin suivent ce même repère d’origine. Cela vérifie un contact sur un pixel de silhouette ; l’aspect anatomique, les ombres et le détail de l’appui restent à relire visuellement.

## Composition et équipement

Le même `HunterRigPreview` reçoit le squelette monté. Les masques, les pièces d’armure natives calibrées, les composants modulaires, les retraits et les remplacements gardent leur rendu existant. Le canon d’épaule, les appareils de poignet et les gadgets réellement équipés sont transmis depuis le chargement de la partie. Les armes portées à la main nécessitent encore des positions de portage monté spécifiques ; les mains sont ici placées sur les prises de selle.

L’ordre de composition est : parties arrière du cavalier, monture, parties visibles du cavalier, pixels de selle au premier plan. Dans ce rendu monté, les éléments du canon d’épaule passent derrière le chasseur pour dégager son visage. Le pied éloigné reste visible dans le second étrier de la monture biomécanique ; le corps du rhinocéros occulte sa botte éloignée. Les autres rendus à pied conservent leurs plans existants. Les deux directions utilisent une réflexion commune aux images, aux contacts et au squelette ; les coordonnées ne sont pas recalées séparément à l’œil.

La caméra utilise une union fixe des silhouettes de la monture et de l’espace nécessaire au cavalier en selle et à pied. Un changement d’allure ne change pas le zoom. La pause arrête l’horloge de l’atelier ; la préférence de mouvement réduit affiche une pose fixe et autorise une avance manuelle d’une vraie image. Dans le parcours V156, le temps de la simulation reste l’unique source de phase et la pause fige les deux rendus ensemble.

## Vérification reproductible

```sh
node scripts/build-mounted-hunter-contacts.mjs --check
node scripts/qa-mounted-hunter-contacts.mjs
node --experimental-strip-types --test tests/mounted-hunter-animations.test.mjs tests/mount-riding-v156.test.mjs tests/mounts-v153.test.mjs
USER_VARIANTS_CHROMIUM_PATH=/path/to/chromium MOUNT_QA_RECORD_GIF=1 node scripts/qa-mounted-hunter-animations.mjs
```

Le contrôle de contacts parcourt les 36 vraies images, les 52 anatomies disponibles, les deux directions et trois instants par image. Il écrit les mesures réelles et les éventuels écarts dans `production/mount-animations-20261206/browser/contact-report.json`. Les tests de remplacement vérifient notamment qu’un pixel opaque de pied emprunté se retrouve réellement au point prévu après sa matrice de dessin.

Le contrôle navigateur utilise les composants et transactions de production, dans une sauvegarde de contrôle isolée. Il vérifie le chargement des images, les corps, les directions, les cycles, les transitions du cavalier, la pause, le mouvement réduit, la persistance d’une pièce retirée, la persistance de l’habillage et une vraie marche/course V156. Avec l’option d’enregistrement, les GIF sont obtenus à partir de captures du composant monté réellement rendu.

### Preuves finales et historique

`production/mount-animations-20261206/browser/report.json` contient le **dernier passage : 23 contrôles réussis, aucune ressource manquante et aucune erreur de console**. Cette vérification ciblée porte sur le corps classique et le cavalier associé à chaque monture, dans les deux directions, puis sur les interactions, les transactions V156, le retour au corps natif dans l’éditeur, le mouvement réduit et les deux GIF du composant réel. Elle confirme la correction finale de profondeur : botte éloignée occultée sur le rhinocéros, botte visible dans l’étrier éloigné sur la biomécanique.

`full-browser-report-before-final-depth-check.json` conserve le passage **historique de 42 contrôles**, qui comprend les six gabarits natifs. Il précède ce dernier réglage de profondeur et ne doit pas être présenté comme le rapport du rendu final. Les captures de rhinocéros devenues ambiguës ont été retirées ; les comparaisons utiles de calibration conservent l’échelle 1,5 rejetée et le résultat à 1,12.

Le dernier contrôle géométrique comporte **11 232 cas sans échec**, avec une erreur maximale de **0,00000658 pixel source**. Les dix tests unitaires montés et les vingt-huit tests de régression des registres de monture et de chevauchée ont également réussi. Ces résultats attestent les contraintes et les comportements testés ; ils ne remplacent pas la revue visuelle des silhouettes, des pièces et des occultations.

**Statut artistique : `generated-unvalidated`.** Les contrôles de géométrie et de comportement ne certifient pas la fidélité artistique 1:1. Les phases absentes des références, les parties masquées et les prises interprétées restent identifiées comme telles dans les manifestes de production.

# Montures et cavaliers modulaires — 6 décembre 2026

## Utilisation

L’atelier de personnalisation du chasseur propose **Animations montées** dans les variantes de la collection. Les deux montures de référence disposent de six images de repos, six de marche, six de course, six d’attaque et six de réaction au choc chacune. L’aperçu utilise les pièces du personnage réellement sélectionné et permet de comparer les six corps d’origine, les deux directions, la montée, la descente, l’attaque de la monture et la réaction de l’ensemble au choc.

Dans les Forges, la fiche d’une monture terrestre recrutée propose un **Habillage de la chevauchée** dans sa personnalisation. Ce choix est enregistré par la commande `customize` existante. La chevauchée V156 affiche ensuite la monture animée et le personnage de la sauvegarde. Ses vrais mouvements, son sprint, ses chocs et sa pause commandent le rendu. Le nom de l’espèce, les conditions de recrutement, le BOND, les statistiques, la fatigue, les blessures et les transactions de retour restent ceux du registre existant. Les parcours de vol et de fouissage gardent leur représentation propre.

## Ce qui est produit et ce qui est calculé

Le catalogue `app/game/data/userHunterMountAnimations.json` référence les 60 images réellement produites : les 36 poses de locomotion conservées et 24 nouvelles poses d’action. Le catalogue des anciennes études fixes `userHunterMountParts.json` conserve son contrat `playableMountedRig: false` ; il ne représente pas ces nouveaux cycles.

Le lot suivant, `production/mounted-perspective-20261206/`, raccorde les 78 découpes accessoires natives déjà produites et un nouveau profil trois quarts à huit couches pour le cavalier biomécanique. **Il n’ajoute aucun personnage, aucune monture et aucun cycle** : le nombre de frames de monture reste 60. Les images du profil sont des couches du cavalier, enregistrées dans `mountedHunterBodyProfiles.json`, pas des frames supplémentaires de monture.

Les mouvements du cavalier sont des poses procédurales sur le squelette existant. La montée et la descente utilisent le repos de la monture et sont raccordées à la vraie chevauchée V156. Les attaques et les réactions au choc utilisent maintenant leurs propres images raster : six images de 100 ms, non bouclées, par action et monture. L’attaque est inspectable dans l’atelier ; elle ne crée pas une commande de combat ni de nouveaux dégâts dans V156. Aucun saut, atterrissage ou cycle de défaite n’est ajouté.

Une action dessinée démarre avec son propre temps écoulé à zéro, même après une longue marche. Dans l’atelier, elle revient à l’allure choisie après 600 ms. La pause et le mouvement réduit arrêtent le lecteur ; l’avance manuelle parcourt les six images et maintient la dernière sans boucler. Le choix d’une autre monture réinitialise également l’allure de retour. Dans V156, l’instant du choc existant déclenche la première image de réaction ; une montée ou descente en cours garde priorité.

Une nouvelle sortie commence au sol et le bouton **Reprendre la chevauchée** lance la montée, d’une durée de 1 100 ms. Une sortie sauvegardée ayant déjà avancé reprend en selle. Durant un geste de montée ou descente, le parcours, les entrées de déplacement et la fatigue restent figés. Pause, perte de focus et suspension arrêtent le geste ; Reprendre le continue. La sortie n’est clôturée qu’une fois au sol, avec une unique commande existante `return` ou `dismount`. **Rester en selle** annule une descente avant cette commande.

Une écriture de fin refusée conserve la sortie et replace le cavalier en selle, en pause, avec la possibilité de réessayer. Une révision concurrente ou un accusé incohérent bloque les nouvelles commandes ; l’animation ne réécrit pas une ancienne sauvegarde. Ce cycle visuel n’ajoute aucun champ persistant ni aucune règle de BOND, de fatigue ou de blessures. Les montures sans cet habillage animé conservent leur sortie immédiate.

## Placement et proportions

Chaque montage partage les points de selle, mains et pieds du même instant que la monture. Le bassin reste sur le contact de selle. Les deux chaînes de bras et les deux chaînes de jambes sont résolues par rotations ; les longueurs de leurs segments ne sont jamais étirées. Une rotation limitée du poignet ou du pied et une inclinaison bornée du torse permettent aux anatomies plus courtes d’atteindre le contact. Un point hors de portée reste mesurable comme une erreur, au lieu d’être dissimulé par un redimensionnement d’un membre.

L’échelle du cavalier est uniforme et constante pour chaque monture : **1,12 pour le rhinocéros**, recalée sur les proportions de l’étude équipée, et **1,05 pour la monture biomécanique**. Les appuis sur les flancs du rhinocéros sont interprétés : les images ne montrent pas d’étriers distincts. Les pieds de la monture biomécanique utilisent ses étriers visibles.

Le côté proche de la projection est relié aux os anatomiques `Back`, qui correspondent au côté gauche des découpes sources ; les noms `Front`/`Back` ne sont pas assimilés automatiquement au plan visible. Cette correspondance corrige les bras croisés et les jambes rattachées au mauvais côté. Toute la jambe éloignée reste dans le même plan arrière : aucun pied isolé n’est déplacé devant la monture pour simuler un contact. Les deux appuis du rhinocéros ont été descendus sur ses flancs ; la genouillère éloignée est occultée par ses vrais pixels.

Les points de semelle proviennent des pixels opaques des douze pieds natifs et des 135 découpes de pieds et de bottes modulaires. Le générateur les exprime dans le repère de l’os du propriétaire de chaque pièce. Le solveur choisit les pièces réellement présentes, y compris un pied ou une botte empruntés à une autre variante. Les matrices de dessin suivent ce même repère d’origine. Cela vérifie un contact sur un pixel de silhouette ; l’aspect anatomique, les ombres et le détail de l’appui restent à relire visuellement.

## Profil monté en trois quarts

Le seul profil livré est `biomech-mounted-three-quarter`, propriétaire `series02-biomech-rider`, avec une source orientée vers la droite. Il est sélectionné selon l’identité du cavalier. Les huit couches requises sont :

| Couches | Source |
| --- | --- |
| Tête, torse, bassin | Découpes du nouveau master anatomique debout en low-A. |
| Épaulière arrière, épaulière avant | Découpes du master équipé correspondant. |
| Dreads, harnais pectoral, ceinture | Pièces isolées à partir de cette version équipée ; surfaces cachées reconstruites par génération. |

Les bras, jambes, mains et bottes restent les sources existantes. `applyMountedBodyProfileAttachments` déplace uniquement les attaches proximales du cou, des épaules et des hanches dans la projection mesurée. L’embase du canon suit le déplacement de son épaule. Les translations de coude, poignet, genou et cheville restent inchangées ; le solveur de contacts garde donc les mêmes longueurs de membres et les mêmes cibles finales de selle, mains et pieds. Le profil remplace les pixels du tronc concerné sans étirer indépendamment les axes des images.

Le bras éloigné replie son coude vers le torse. Les deux solutions géométriques du bras se rejoignent par une vraie extension à 3 % du geste, dans un raccord terminé à 6 %, avant la prise de selle. Seule la trajectoire d’approche de cette main est ajustée ; les segments gardent leur longueur et les cibles finales ne bougent pas. La descente inverse la même fonction d’assise. La pose au sol reste exacte à zéro ; aucune bascule de coude n’est introduite au seuil de perspective de 0,62.

`mountedBodyProfileAmount` laisse le mélange d’images et d’attaches trois quarts à zéro jusqu’à un poids d’assise `seatAmount` de **0,62**, puis utilise un lissage `smoothstep` jusqu’à **1**. Le même poids commande le fondu des couches et le déplacement des attaches. Ce seuil ne fige pas la pose jusqu’à 0,62 : le geste de montée et les rotations des membres commencent avant lui. Le rendu au sol (`seatAmount = 0`) reste exact ; les pièces projetées prennent ensuite leur place en selle, avec les mêmes identifiants sélectionnés et la même sauvegarde.

Les deux vues d’une même pièce sont composées dans leur propre groupe isolé, au z-index de cette pièce, avec addition prémultipliée `plus-lighter`. Cela évite de perdre un quart de l’opacité commune au milieu d’un double fondu `source-over`. Les pièces voisines et la monture restent hors de cette addition. Le mélange des détails entre deux perspectives reste une interpolation, sans nouveaux dessins intermédiaires.

Le catalogue doit contenir l’ensemble complet des huit couches, avec les bons propriétaires, dimensions, proportions de placement et repères. Une pièce critique empruntée sur la tête, le tronc, le bassin ou les épaules sans équivalent compatible — notamment un masque Falmer — désactive ce profil pour l’ensemble du personnage et conserve le rendu historique. Les retraits sont respectés : un plastron, une ceinture ou une épaulière retirés ne sont pas réintroduits par le profil. La précharge ne demande que les couches réellement sélectionnées ; un PNG absent provoque l’état d’erreur et la reprise de chargement existants, sans affichage partiel du profil.

Le [rapport artistique biomécanique](../production/mounted-perspective-20261206/biomech/README.md) décrit les trois sources générées, les huit découpes, les repères et les surfaces reconstruites. La fidélité de la projection et des détails reste `generated-unvalidated`.

**Le profil anatomique du cavalier rhino n’a pas été produit** : l’appel au générateur a été refusé, comme le conserve [generation-event.json](../production/mounted-perspective-20261206/rhino/generation-event.json). Aucun profil rhino n’est activé et ses sources existantes restent utilisées. Les six corps natifs n’ont pas de nouvelles anatomies trois quarts dans ce lot ; leurs accessoires ajustés ne doivent pas être comptés comme de nouvelles bases anatomiques. Radiant, les anatomies découvertes noir-rouge et bleu acier ainsi que l’arme tronquée bleu acier restent incomplets, conformément à [missing-assets.json](../production/user-variants-series02/missing-assets.json).

## Mains en prise

Seize nouveaux sprites couvrent les deux mains de chacun des six corps natifs et les deux cavaliers associés aux montures. Leurs poignets sont enregistrés sur les articulations d’origine ; le contact est mesuré dans un pixel réellement peint des doigts repliés. L’échelle de chaque découpe est uniforme. Les originaux ne sont ni remplacés sur disque ni modifiés dans les scènes à pied.

La variante est choisie par propriétaire et par identifiant de pièce. Le retrait d’un gant, une main empruntée ou une pièce sans dessin de prise conservent leurs contrats : aucune main d’un autre propriétaire n’est substituée pour combler une absence. Les alternatives deviennent actives en approche de selle ; une fois au sol, les mains historiques sont retrouvées.

## Composition et équipement

Le même `HunterRigPreview` reçoit le squelette monté. Les masques, les pièces d’armure natives calibrées, les composants modulaires, les retraits et les remplacements gardent leur rendu existant. Le canon d’épaule, les appareils de poignet et les gadgets réellement équipés sont transmis depuis le chargement de la partie. Les armes de main équipées sont désormais rangées au dos ou à la hanche, tandis que les mains restent sur les prises de selle.

Les **78 accessoires des six gabarits natifs** sont désormais consommés par le DOM, le Canvas de chasse et Homeworld, en complément des 96 pièces d’armure déjà raccordées. Ce sont 33 rasters distincts copiés sans modification depuis les masters équipés, soit zéro nouveau dessin. La transformation incluse dans chaque découpe est retirée de la matrice source avant sa pose : couvercle, lames coulissantes et chaîne du canon gardent leur articulation. Les modèles non couverts, les SVG personnalisés et les armes produites gardent leur identité. Si un PNG optionnel échoue, le rendu retrouve sa source et ses coordonnées d’origine.

Dans Homeworld, un équipement explicite active le rig complet du joueur natif pour afficher les armes et gadgets transmis par la sauvegarde. Le cadre 2:3 et la projection de la scène sont conservés, sans caméra automatique de cadrage ; les angles physiques `dreadAngles` sont transmis au solveur partagé. Les aperçus anatomiques et les PNJ sans équipement explicite gardent leur composition légère. Ce raccord ne modifie ni les droits de possession ni les sauvegardes.

`hunterMountedCarry.ts` utilise les sprites et modèles d’arsenal réellement choisis : 65 modèles d’armes à main sont couverts. Un état replié ou enroulé est utilisé seulement si le modèle le possède. Chaque arme n’apparaît qu’une fois ; les deux emplacements suivent le torse ou le bassin. Leurs pixels, leur échelle d’arsenal, leurs identités et les sélections sauvegardées sont conservés. Ces positions de rangement sont des placements interprétés des ressources existantes ; aucun nouveau dessin d’étui ou de fixation n’est annoncé. Les rendus à pied restent indépendants de cette option.

L’ordre de composition est : parties arrière du cavalier, monture, corps proche et armes rangées, pixels de selle au premier plan, puis avant-bras et mains sur les prises. Chaque os appartient à un seul plan. Le portage est émis uniquement dans le plan du corps, même avec cette troisième passe de mains. Dans le rendu monté, le canon d’épaule passe derrière le chasseur et son articulation de repos dégage le visage et le cou de la monture. Le corps de la monture occulte réellement les éléments éloignés ; aucune genouillère ou botte n’est rendue flottante au premier plan. Les autres rendus à pied conservent leurs plans existants. Les deux directions utilisent une réflexion commune aux images, aux contacts et au squelette ; les coordonnées ne sont pas recalées séparément à l’œil.

La caméra utilise une union fixe des silhouettes de la monture et de l’espace nécessaire au cavalier en selle et à pied. Son enveloppe côté cavalier inclut les deux armes rangées, y compris les lances longues une fois au sol. Un changement d’allure ne change pas le zoom. La pause arrête l’horloge de l’atelier ; la préférence de mouvement réduit affiche une pose fixe et autorise une avance manuelle d’une vraie image. Dans le parcours V156, le temps de la simulation reste l’unique source de phase des allures ; le geste de montée/descente dispose d’un temps visuel local qui n’avance aucun tick de jeu.

L’atelier termine instantanément une montée ou descente lorsque le mouvement réduit est activé, même en pause, et libère immédiatement le bouton du geste suivant. Réactiver les animations ne rétablit pas une pose intermédiaire. Dans V156, une transition déjà en pause reste en pause : activer le mouvement réduit n’envoie aucune transaction de retour. **Reprendre** termine alors le geste instantanément.

## Vérification reproductible

```sh
node scripts/build-mounted-hunter-contacts.mjs --check
node scripts/export-native-accessories.mjs --check
python scripts/export-biomech-mounted-profile.py --check
MOUNT_QA_OUTPUT=production/mounted-refinement-20261206/pose/browser node scripts/qa-mounted-hunter-contacts.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/mounted-hunter-carry.test.mjs tests/mounted-hunter-animations.test.mjs tests/mounted-action-playback.test.mjs tests/mount-ride-transition-v156.test.mjs tests/mount-riding-v156.test.mjs tests/mounts-v153.test.mjs tests/produced-arsenal-render.test.mjs
USER_VARIANTS_CHROMIUM_PATH=/path/to/chromium MOUNT_QA_RECORD_GIF=1 node scripts/qa-mounted-hunter-animations.mjs
node --experimental-strip-types --test tests/hunter-native-accessories.test.mjs tests/mounted-body-profiles.test.mjs
USER_VARIANTS_CHROMIUM_PATH=/path/to/chromium node scripts/qa-native-accessories.mjs
```

Le contrôle de contacts parcourt les 60 vraies images, les 52 anatomies disponibles, les deux directions et trois instants par image. Il écrit les mesures réelles et les éventuels écarts dans le dossier passé par `MOUNT_QA_OUTPUT`. Les tests de remplacement vérifient notamment qu’un pixel opaque de pied emprunté se retrouve réellement au point prévu après sa matrice de dessin.

Le contrôle navigateur utilise les composants et transactions de production, dans une sauvegarde de contrôle isolée. Il vérifie le chargement des images, les corps, les directions, les cycles, les transitions du cavalier, la pause, le mouvement réduit, la persistance d’une pièce retirée, la persistance de l’habillage et une vraie marche/course V156. Avec l’option d’enregistrement, les GIF sont obtenus à partir de captures du composant monté réellement rendu.

### Preuves actuelles et historique

Le nouveau [lot des accessoires et de la perspective](../production/mounted-perspective-20261206/README.md) possède ses propres preuves, sur la base `6233a9b`. Sa suite finale dédupliquée passe **172 tests** dans 22 fichiers, incluant les 51 tests du raccord des accessoires. Le [rapport navigateur natif](../production/mounted-perspective-20261206/native-accessories/browser/report.json) contient 14 observations, 11 captures, les six gabarits, zéro écart de cadre des pieds Homeworld et les empreintes de 11 sources identiques entre début et fin de passe. Le repli forcé du couvercle rétablit la source originale, le plein cadre et la matrice de charnière. Les [contrôles des masters biomécaniques](../production/mounted-perspective-20261206/biomech/review/master-review-report.json) portent séparément sur leurs huit images.

Le profil final passe **neuf contrôles et 120 cas** de frames/directions. Le contrôle du fondu compare 2 786 pixels intérieurs sur trois fonds et détecte volontairement l'ancien défaut `source-over` sur ces mêmes pixels. Le parcours animé passe **47 contrôles**, avec **110 PNG et cinq GIF**. La nouvelle passe de contacts couvre **18 720 cas**, sans échec. TypeScript ciblé vérifie neuf racines et la syntaxe de 1 239 sources importées ; ESLint vérifie 23 fichiers sans diagnostic. Les empreintes finales sont contrôlées dans [le bilan agrégé](../production/mounted-perspective-20261206/qa/verification.json). La [revue visuelle](../production/mounted-perspective-20261206/qa/visual-review.json) garde explicitement la limite du fondu entre deux perspectives et le statut `generated-unvalidated`.

La correction précédente des poses, les actions dessinées et le Falmer possèdent leur [rapport séparé](../production/mounted-refinement-20261206/README.md). Le script historique de contrôle des animations écrit par défaut dans `production/mounted-refinement-20261206/pose/browser/` ; `MOUNT_QA_OUTPUT`, ou l’ancien `MOUNT_QA_REPORT_DIR`, permet de choisir un autre dossier. Le [rapport du portage et des transitions](qa/mounted-carry-transitions-20261206/README.md) décrit le commit précédent `ebe74c8`. Ces rapports restent historiques et ne sont pas réattribués au nouveau profil ou au raccord des accessoires.

`production/mount-animations-20261206/browser/report.json` conserve le passage de la base `546674e` : **23 contrôles réussis, aucune ressource manquante et aucune erreur de console**. Cette vérification ciblée porte sur le corps classique et le cavalier associé à chaque monture, dans les deux directions, puis sur les interactions, les transactions V156, le retour au corps natif dans l’éditeur, le mouvement réduit et les deux GIF du composant réel. Elle confirme la correction de profondeur de cette base : botte éloignée occultée sur le rhinocéros, botte visible dans l’étrier éloigné sur la biomécanique.

`full-browser-report-before-final-depth-check.json` conserve le passage **historique de 42 contrôles**, qui comprend les six gabarits natifs. Il précède ce dernier réglage de profondeur et ne doit pas être présenté comme le rapport du rendu final. Les captures de rhinocéros devenues ambiguës ont été retirées ; les comparaisons utiles de calibration conservent l’échelle 1,5 rejetée et le résultat à 1,12.

Le contrôle géométrique historique de `546674e` comportait **11 232 cas sans échec**, avec une erreur maximale de **0,00000658 pixel source**. Les dix tests unitaires montés et les vingt-huit tests de régression des registres de monture et de chevauchée ont également réussi. Ces résultats attestent les contraintes et les comportements testés ; ils ne remplacent pas la revue visuelle des silhouettes, des pièces et des occultations.

**Statut artistique : `generated-unvalidated`.** Les contrôles de géométrie et de comportement ne certifient pas la fidélité artistique 1:1. Les phases absentes des références, les parties masquées et les prises interprétées restent identifiées comme telles dans les manifestes de production.

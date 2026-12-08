# Reprise des poses montées — 6 décembre 2026

## Résultat contrôlé

Les cavaliers utilisent maintenant les bons membres du côté visible de la monture, avec des mains en prise propres aux six gabarits natifs et aux deux cavaliers associés. Les poignets rejoignent les prises de selle, le tibia proche descend le long du flanc du rhinocéros et la jambe éloignée reste derrière la monture. Le canon d’épaule se relève sur son articulation de visée pour dégager le cou de la monture biomécanique.

Le dossier **`final/`** contient les preuves courantes : **116 PNG**, **10 GIF**, un rapport navigateur **PASS — 76 contrôles**, et un rapport géométrique **PASS — 18 720 cas**. Les images sont des captures du composant de production, de l’atelier et du parcours V156.

Le statut artistique reste **`generated-unvalidated`**. Les contrôles établissent le placement et les comportements décrits ci-dessous. La fidélité artistique 1:1 aux références originales reste à valider visuellement avec l’utilisateur ; les découpes originales du torse gardent leur point de vue frontal et ne deviennent pas un nouveau dessin de profil.

## Corrections de pose

### Correspondance anatomique et profondeur

Dans le rig historique, les pièces nommées `Back` proviennent du côté gauche du corps dessiné. Ce côté correspond au flanc proche de la monture lorsqu’elle regarde vers la droite. La correspondance précédente croisait la jambe vers l’appui opposé et faisait apparaître une botte éloignée isolée devant la monture biomécanique.

La constante `MOUNTED_CONTACT_BONES` conserve les identités des pièces et explicite les contacts :

| Contact de selle | Os source du cavalier | Rendu |
| --- | --- | --- |
| `handFront`, prise proche | `handBack` | Au-dessus du rebord de selle |
| `handBack`, prise éloignée | `handFront` | Au-dessus du rebord de selle |
| `footFront`, appui proche | `footBack` | Avec la jambe proche |
| `footBack`, appui éloigné | `footFront` | Avec la jambe éloignée derrière la monture |

Le composant répartit les pièces en trois passages : membres éloignés, corps proche, puis bras et mains de prise. Le raster de monture et son avant-plan de selle s’intercalent entre ces passages. La promotion isolée de la botte éloignée a été supprimée. Les matrices utilisent les articulations et le propriétaire de chaque pièce sélectionnée, y compris les équipements empruntés.

### Appuis du rhinocéros

Le rhinocéros ne dispose pas d’étriers fixes dessinés. Ses deux appuis ont été recalés sur le flanc, en coordonnées relatives à la selle :

| Appui | Avant | Après |
| --- | --- | --- |
| Proche | `(−31, +138)` | **`(−50, +166)`** |
| Éloigné | `(+58, +122)` | **`(+42, +160)`** |

Le premier déplacement réduit le retour du tibia vers l’intérieur. Sur le cavalier rhino associé, son inclinaison par rapport à la verticale passe d’environ 42,22° à 20,28° dans la pose mesurée ; le maximum mesuré sur les 52 anatomies est de 32,15° pour cette calibration. La régression contrôle également que le genou se situe sous la hanche et la cheville sous le genou.

Le second déplacement abaisse la jambe éloignée et enlève la genouillère isolée au-dessus du cou pendant l’attaque. Un test transforme **tous les pixels opaques de cette genouillère** dans les 30 images du rhinocéros et vérifie leur couverture par les pixels réels de la monture. Aucun masque artificiel n’a été ajouté au cavalier pour cacher ce fragment.

Les anciens rasters de monture, les points de sol et les points de selle sont conservés. Les registrations et les repères de contrôle ont été réexportés par le chantier des animations.

### Torse, armes et transitions

L’assise reste attachée au point de selle de l’image courante. Une inclinaison modérée suit le repos, le pas et la course. Les actions d’attaque et de choc ajoutent une réaction du torse tout en maintenant les contacts. Une correction minimale bornée permet aux anatomies aux bras courts d’atteindre la prise : le cas extrême mesuré en attaque atteint environ **32,38°** d’inclinaison totale. Les longueurs des bras, des jambes et les translations locales du squelette sont conservées.

Le canon vise à **−0,6 radian** dans le repère de la monture lorsqu’il est rangé en position montée. Son yoke compense l’inclinaison du torse ; les supports de l’épaule gardent leurs raccords rigides. Les armes portées utilisent le module unifié `hunterMountedCarry.ts`, reçu avec la continuation distante, et les véritables modèles sélectionnés.

La pose au sol conserve l’ordre gauche/droite des pieds à la descente. La montée, la descente, la pause, la suspension et le mode de mouvement réduit conservent les transitions V156 reçues lors de la réconciliation. Le test navigateur couvre aussi **course → changement de monture → attaque → retour au repos**, afin qu’une ancienne allure ne reste pas en attente après le changement.

## Les 16 mains en prise

Les dessins et leurs registrations se trouvent dans le chantier voisin `../grip-hands/`, avec les PNG finaux sous `public/assets/mounted-grip-hands/`. Chaque paire appartient à son gabarit : `classic`, `elder`, `super`, `feral`, `huntress`, `young`, `series02-rhino-rider` et `series02-biomech-rider`.

`mountedGripHands.ts` vérifie les dimensions réelles, l’échelle uniforme, le propriétaire, le slot et la relation entre le point de poignet et le point de contact peint. Les natives continuent à recevoir leurs filtres de peau, pigments et motifs. Pour le rhino, les gants fermés remplacent uniquement ses gants sélectionnés et masquent temporairement la main ouverte située dessous. Retirer un gant conserve la main d’origine. Un gant emprunté sans dessin de prise correspondant conserve son propre rendu ; une main biomécanique empruntée utilise sa registration biomécanique.

Les nouvelles silhouettes s’activent lorsque la prise est engagée pendant la montée. Les choix sauvegardés, les identifiants de pièces et les propriétaires restent inchangés. Le préchargement vérifie chaque PNG avec ses dimensions propres ; une main ou une arme indisponible affiche l’action de réessai sans réécrire l’équipement.

## Vérifications et limites des preuves

| Vérification | Résultat et portée |
| --- | --- |
| Tests ciblés de pose et de mains | **18/18 PASS** : matrices, longueurs, réflexion, ordre des plans, pigments, overrides, pixels de doigts, genouillère et canon |
| Géométrie complète | **18 720 cas PASS** = 52 anatomies × 60 images × 3 instants dans chaque image × 2 directions |
| Écart maximal à un repère de contact | Rhino : **0,000008004 px** ; biomécanique : **2,344 × 10⁻¹³ px** ; seuil : 0,05 px dans le canevas de monture |
| Pixels des nouvelles mains | **1 920 contacts peints** contrôlés : 8 propriétaires × 60 images × 2 directions × 2 mains ; alpha réel et transformation par le bind propriétaire |
| Navigateur de production | **76 contrôles PASS**, aucune erreur JavaScript et aucune ressource manquante |
| Comparaisons portées | Les 6 gabarits natifs et le cavalier associé sont capturés sur chacune des 2 montures dans les 2 sens : **28 combinaisons** |
| Cycles enregistrés | Repos, pas, course, attaque et choc des 2 montures : **10 GIF**, avec leurs **60 PNG** de frames du composant |

Le navigateur vérifie la progression des images, les actions non bouclées, leur reprise, la pause, les overrides et rechargements de sauvegarde, le réessai d’une main indisponible, le portage des modèles d’armes, les transitions V156, l’annulation de descente, le refus simulé d’une écriture finale et le mouvement réduit sur mobile. Les détails et les empreintes des sources utilisées sont dans `final/report.json`.

La revue des captures a porté sur les six gabarits, les deux cavaliers associés et les poses d’action. Une seconde revue indépendante a confirmé les deux corrections d’occlusion et les phases 01, 03, 05 et 06 de marche/course du rhinocéros : poignets raccordés, mains sur les prises, appui proche continu, absence de fragment éloigné et raccord 06→01 cohérent. Les phases 01, 03 et 05 de course biomécanique montrent une assise et un appui proche stables. Cette revue est un échantillonnage artistique ; le balayage géométrique couvre toutes les images.

Les GIF d’attaque et de choc bouclent pour faciliter la revue du fichier. Dans le jeu, ces quatre clips sont non bouclés, durent 600 ms et reviennent à l’allure demandée. Ce comportement est contrôlé séparément dans le navigateur.

### Reproduire les contrôles

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/mounted-hunter-animations.test.mjs tests/mounted-grip-hands.test.mjs

MOUNT_QA_OUTPUT=production/mounted-refinement-20261206/pose/final node scripts/qa-mounted-hunter-contacts.mjs

USER_VARIANTS_BROWSER_PROVIDER=/workspace/scratch/yautja-native-mounts-20261206/browser-tools/node_modules/@sparticuz/chromium/build/index.js MOUNT_QA_OUTPUT=production/mounted-refinement-20261206/pose/final MOUNT_QA_RECORD_GIF=1 MOUNT_QA_GIF_CLIPS=idle,walk,run,attack,hurt node scripts/qa-mounted-hunter-animations.mjs
```

Le chemin du fournisseur Chromium ci-dessus correspond à l’environnement de cette vérification ; le script accepte aussi `USER_VARIANTS_CHROMIUM_PATH`. Pour une nouvelle reprise, choisir un nouveau dossier de sortie afin de conserver les preuves figées.

## Lecture des dossiers

- **`before/`** : captures intactes du point de départ `546674e9f411f32e9a6396a40d7faac8a036b705`, avec empreintes dans `source.json`.
- **`first-pass/`, `second-pass/`, `actions-precheck/`, `actions-calibrated/`** : étapes de diagnostic et de calibration, antérieures au jeu final de mains.
- **`calibration/`** : mesure de l’appui proche du rhinocéros.
- **`review/browser-preload-wait-report.json`** : première tentative de la QA complète, interrompue car le test lisait le portage pendant son préchargement. Le script attend désormais l’état prêt avant cette comparaison ; la relance complète est celle de `final/report.json`.
- **`final/`** : preuves finales figées. Les captures `*-clearance.png` montrent précisément le genou éloigné et le canon corrigés. Les sous-dossiers `rendered-frames/` contiennent les six images de chaque séquence, dans l’ordre réel 01→06.

La continuation distante `ebe74c8dac131ce38ca768c5048f93eb0f5536b3` a été réconciliée pendant ce travail. Elle apporte notamment la caméra élargie, le portage unifié et les transitions V156. Les captures avant/après peuvent donc avoir des dimensions d’affichage différentes ; les matrices et contacts sont mesurés dans le même canevas source.

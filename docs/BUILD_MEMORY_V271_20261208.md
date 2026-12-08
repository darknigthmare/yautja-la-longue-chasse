# Point de reprise technique — V271, 8 décembre 2026

Branche : `feat/yautja-face-stealth-audio-20261207`. PR : [267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267). Base du lot : V270 `1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f`, arbre `9b84c005f556a1750febe762ea4c312b78a0a706`.

Lire [CONTINUITY_V271_20261208.md](CONTINUITY_V271_20261208.md) et le rapport de concordance V271 avant de poursuivre. Les résultats V269/V270 et l'échec de concurrence V271 sont historiques ; ne pas les réattribuer à une nouvelle source.

## Contrats nouveaux à préserver

- Les couleurs Canvas se convertissent lors du dessin, avec la signature de l'objet alors actif. Les styles sources et leur alpha restent récupérables. Les dégradés suivis ne mutent aucun prototype global. Les caches sont bornés.
- En composition additive `lighter`/`screen`, le noir d'un atlas reste neutre. Le raster de cette composition ne doit jamais être repris comme raster opaque du même sprite.
- `sampleHuntFace(...,{alive:false})` consomme les anciens événements et reçus, y compris un prédécesseur asynchrone. Après 240 ms, la tête est exactement immobile. Pause et réapparition gardent leurs contrats distincts.
- `createModularHunterCanvasRenderer` possède aussi `maskOpticsCanvas` et expose `maskOpticsIntensity`. La couche est vide en vision spectrale, en pause, après décès, sans masque ou sans contour optique natif enregistré. Sa taille/son ancrage suivent le corps ; dispose réduit les deux canvases.
- `islesSceneV1` possède les textures optiques avec les mêmes portées que les textures corporelles. La locale survit au retrait temporaire du slot ; les distantes suivent l'attachement. Aucune texture du framebuffer actif n'est liée à ce framebuffer pendant sa capture.
- Le shader restitue l'émission seulement sur la fraction camouflée en vision normale. Il reprend les coordonnées Canvas pour sa couverture ; la force du bord vient du sampler et vaut zéro avec la réduction de mouvements.
- `sampleHunterCloak` conserve le profil engagé. Initialiser ce profil après une reprise sans événement est nécessaire pour la première rupture. `makeGameState` le connaît avant la première image. Une nouvelle préférence ne doit pas écraser la transition en cours.
- La quantité de camouflage des Isles et le point de départ d'une inversion tiennent compte de la cause précédente. Le protocole V269 reste strict et n'ajoute pas la cause de rupture à ses poses.
- Le store de présentation garde immédiatement le dernier snapshot valide et son horloge source, y compris dans un lot de paquets rapprochés. `receivePresentation()` sépare `accepted` et `publishable` ; le wrapper `presentation()` renvoie toujours le second. Un `false` de ce wrapper ne prouve donc pas que le snapshot est resté inchangé. Les cues restent cadencés à 25 ms et leurs séquences non déclenchées sont consommées. `arrivalAt` et `pacedAt` ont des rôles distincts ; ne pas réintroduire le rejet de la pose fraîche pour limiter les cues.
- Le serveur de salle conserve lui aussi la pose acceptée avant sa diffusion cadencée à 40 ms. Son tick renvoie `outbound` : dernières poses puis débuts vocaux qui en dépendent. Ne jamais renvoyer ces débuts à l'admission du store lors du flush : le quota a déjà été débité. Revérifier identité, séquence, pose diffusée et âge vocal réel. Arrêt, départ et révision invalident la file. Les destinataires sont capturés à la réception du début et filtrés aux places encore présentes : aucun nouveau joueur ne doit recevoir cette ancienne voix. Le replay d'accueil conserve l'âge source de la pose et n'inclut pas la voix. Lire [ISLES_PRESENTATION_V271_20261208.md](ISLES_PRESENTATION_V271_20261208.md).

## Vérifications reproductibles

Exécuter les contrôles lourds successivement. Préserver les échecs avant toute nouvelle tentative ; ne pas modifier une source pendant son navigateur.

```bash
YAUTJA_RESTORATION_CHECKS_OUTPUT=production/continuity-20261208-v271/checks YAUTJA_RESTORATION_TYPES_HEAP_MB=2048 node scripts/qa-restoration-checks-20261208.mjs
node scripts/qa-vision-paint-v271.mjs
node scripts/qa-yautja-native-continuity-v271.mjs
YAUTJA_RESTORATION_QA_OUTPUT=production/continuity-20261208-v271/hunt node scripts/qa-restoration-hunt-20261208.mjs
node scripts/qa-isles-vocal-v271.mjs
node scripts/qa-isles-multiclient-v271.mjs
node scripts/verify-continuity-evidence-v271.mjs
```

Le contrôle Node a terminé **798/798 PASS** sur les sources finales, dans une nouvelle exécution complète après les correctifs de regroupement des poses. Le strict final a terminé **86 cibles PASS**, avec TypeScript 5.9.3 et 2579 sources réelles résolues, sans diagnostic ni changement pendant l'exécution. Il garde la base historique `724eb64e0c5a7c599b137a4f3057201c80e282df`. `checks/` contient ce résultat final ; `checks-historical-final/` et `checks-before-pose-coalescing/` conservent les 780 tests et le strict réussis sur la révision précédant les correctifs réseau.

Les premiers essais historiques avaient été interrompus ; le delta V271 avait également rencontré une limite V8 explicite à 768 Mio puis un `SIGKILL` à 1024 Mio. Ils restent préservés dans `checks-attempt01`, `checks-attempt02`, `checks-attempt03-delta-768`, `checks-attempt04-delta-1024` et `compiler-diagnostics`. Le delta a ensuite réussi à 1536 Mio, neuf cibles et 1464 sources, après déplacement de la copie de travail sur disque (`checks-delta-pass/`). Un essai historique ultérieur a perdu son processus lors de la déconnexion de l'environnement : son résultat est inconnu, sans journal temporaire récupérable. Après reconnexion et contrôle de toutes les empreintes, le strict historique complet a réussi à 2048 Mio. La cause exacte des anciens arrêts n'est pas certifiée.

La reprise ciblée du seul delta, si elle est utile pour un diagnostic distinct, est :

```bash
YAUTJA_RESTORATION_CHECKS_OUTPUT=production/continuity-20261208-v271/checks YAUTJA_RESTORATION_TYPES_BASE=1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f YAUTJA_RESTORATION_TYPES_HEAP_MB=1536 node scripts/qa-restoration-checks-20261208.mjs --reuse-node-pass
```

`--reuse-node-pass` exige la même sélection de tests, les mêmes empreintes des fichiers applicatifs/tests Node et le même journal réussi. Il refuse de réutiliser cette preuve si ces conditions changent. La base du contrôle strict, le budget V8 et le signal de terminaison sont consignés. Préserver le rapport courant avant tout nouvel essai. Après publication de ce lot, une exécution sans `YAUTJA_RESTORATION_TYPES_BASE` reprend bien l'ensemble historique, et non le seul delta.

Les preuves finales Canvas, natives et Hunt passent respectivement **6/6, 7/7 et 6/6 contrôles**. Le récepteur Isles complet avec pair léger reste **FAIL à 1/13** : son premier début vocal est arrivé à 259,4 ms pour un plafond de 250 ms, avec pose fraîche et canal prêt. Les deux scènes complètes restent **FAIL à 3/21** : profils, mouvement et premier flash transmis, puis timeout sur le second flash pendant le camouflage. Les 703 et 701 empreintes respectives correspondent au code final, sans crash ou erreur JavaScript sur ces deux essais. Le bilan reste PARTIAL, et non PASS global.

Le premier essai à deux scènes, conservé dans `isles-multiclient/attempt01/`, n'avait pas passé son démarrage. Son renderer A avait été tué avec le statut CDP `killed/9`, avant que B démarre sa scène. La cause de cette terminaison n'est pas démontrée. Les compteurs cgroup usuels étaient absents ; la mémoire disponible et les RSS observés ne suffisent pas à certifier un OOM. L'essai final après rétablissement de l'environnement a effectivement monté les deux scènes, sans abaisser le rayon ou le viewport, mais garde son propre échec fonctionnel décrit ci-dessus.

Pour reprendre les contrôles restants, commencer par une observation horodatée de la commande de lentilles, du paquet émis, de sa réception et de l'intensité optique échantillonnée. Le dernier état après le timeout n'identifie pas le moment où le signal a été perdu ou a expiré. Ne pas élargir les limites d'admission ni réattribuer les anciens succès V270. Une nouvelle tentative identique sans diagnostic ou changement d'environnement n'apporte pas de preuve utile.

La petite scène native et le récepteur complet avec pair léger ont des portées différentes. Leur succès ne résout pas la concurrence de deux scènes complètes. Les compteurs de ressources applicatives à zéro ne représentent pas des octets GPU ou une garantie de FPS.

## Environnement et limites

La copie de travail a été déplacée de tmpfs vers `/workspace/scratch/da24e726fdf1/yautja-continuity-v271`, avec l'alias stable `/workspace/scratch/da24e726fdf1/yautja-restoration-20261208`. Les 8205 entrées, liens et contenus étaient identiques au déplacement. Cette copie et les preuves sur disque ont survécu à la déconnexion de l'environnement ; les fichiers temporaires sous `/tmp` ont été perdus. Les diagnostics de déplacement et de reconnexion sont conservés dans `environment-diagnostics/`. Le navigateur de contrôle a été rétabli dans la même version Chromium 158.0.8127.0. Ne pas déplacer à nouveau le dépôt dans tmpfs pour ces contrôles lourds. Les chemins locaux sont des informations de reprise de cette session, pas des chemins imposés au projet.

Après saturation du disque, seules les métadonnées Git ont été déplacées vers `/tmp/yautja-git-v271-20261208`, derrière le fichier `.git` standard ; 991 entrées et le statut du checkout étaient identiques. Les sources et les preuves restent sur disque. Le diagnostic `git-metadata-relocation.json` décrit ce déplacement réversible. Si une nouvelle coupure efface ce répertoire temporaire, récupérer les métadonnées du commit publié avant de reprendre Git, en conservant les fichiers du checkout ; le commit de référence est donné dans la PR. Le journal de publication a été déplacé hors du dépôt vers `/workspace/scratch/da24e726fdf1/v271-stage.json`.

Architecture et versions verrouillées conservées. Aucun asset, inventaire, migration de sauvegarde ou version de dépendance nouveau. Le guide de jeu local et la documentation installée Next `use client` ont été lus. Les références externes épinglées custom-engines/game-feel ont encore renvoyé une erreur d'accès ; aucun contenu manquant n'a été inventé pour leur attribuer une validation.

Les SFX restent des synthèses originales provisoires ou les prises réellement disponibles du projet. Les formes et timings des camouflages sont des adaptations du projet. Les lentilles de variantes utilisateur sans contours enregistrés ne sont pas remplacées par une forme approximative. La fidélité artistique franchise 1:1 reste à valider séparément.

Aucun build local de production n'est attesté par les contrôles ciblés. Lire le statut du commit final dans la PR avant d'annoncer un déploiement. La PR reste ouverte en brouillon tant qu'aucune fusion n'est explicitement effectuée.

<!-- yautja-v273-publication-20261209 -->
## Reprise du 9 décembre 2026 — V272/V273 préparées

Les correctifs V272 rétablissent la continuité des événements optiques et vocaux distants et les signatures de vision. V273 supprime les mises à jour de la texture optique séparée lorsque les lentilles sont éteintes, en conservant le dessin du corps/visage et chaque image d'émission positive.

**État de publication vérifié : la branche de cette PR est à `205d785d6b192aaaf52e0f29c3ebe6211e1ba8f9` et contient V271 plus le nouveau bilan. Le code V272/V273 complet n'a pas encore rejoint cette branche.** L'autorisation de publier est acquise. La mise à jour de référence échoue via le connecteur, malgré les objets vérifiés et une avance rapide valide ; l'essai sans l'option de lease, toujours sans force et après vérification d'ascendance, retourne également une erreur interne. La création du bilan par l'API Contents a réussi. Aucun écrasement forcé ni changement de protection n'a été effectué.

### Lot complet disponible pour revue et reprise

- [Commit V272 préparé](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/93b4ef8655cf4b04435aeda80faeb02be7f4049f).
- [Commit V273 et preuves](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d5ceab4b1dced2caa82f6542336282a551626e6c).
- [Candidat complet intégrant le bilan publié et l'historique V272/V273](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/140c0a8873b95b6241c02d0fb33c09c3d48b7599) : `140c0a8873b95b6241c02d0fb33c09c3d48b7599`.
- Arbre complet vérifié : `5f202ade7d23db16299e881d433e346b77783aa2`.
- [Bilan complet](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/140c0a8873b95b6241c02d0fb33c09c3d48b7599/docs/BILAN_OPTIQUES_ET_CONTINUITE_V273_20261209.md).
- [Agrégation des preuves](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/140c0a8873b95b6241c02d0fb33c09c3d48b7599/production/continuity-20261209-v273/evidence-consistency.json).

Le candidat complet a exactement l'arbre testé de V273. Ses parents conservent le commit de documentation publié et l'historique préparé ; il est descendant du HEAD actuel de cette PR. Il ne s'agit pas d'une fusion de la PR dans main.

### Validation actuelle

| Périmètre | Résultat |
| --- | --- |
| Node ciblé | 67/67 tests, neuf fichiers |
| TypeScript strict ciblé | 2 cibles, 1 403 sources résolues, zéro diagnostic |
| Optiques natives / WebGL | 8 contrôles, 136 états, 408 empreintes RGBA strictement identiques |
| Mises à jour optiques de la séquence | 136 → 45 ; corps 136 → 136 |
| Profil au repos en scène complète | Optiques 60 → 0 ; corps 60 → 60 sur 30 images détaillées |
| Récepteur Isles, 13 contrôles | 1 PASS, 1 FAIL, 11 non atteints |
| Deux scènes Isles, 21 contrôles | 3 PASS enregistrés ; quatrième contrôle interrompu ; 17 suivants non atteints |
| Intégrité / couverture | PASS / PARTIAL |

Les temps mesurés ne démontrent **aucun gain de fluidité** : médiane détaillée 291,55 → 313,70 ms et moyenne 273,06 → 345,59 ms, avec une forte dérive des contrôles. Les valeurs sont conservées sans correction ni sélection de score.

Le cri du receiver arrive avec un âge mappé de 428 ms, au-delà de 250 ms ; l'appel audio suit la réception en environ 0,7 ms. Dans la recette à deux scènes, le second flash camouflé est bien produit localement mais son callback distant arrive environ 1 700,5 ms après l'envoi. Le signal est déjà périmé ; aucune émission positive dont l'upload aurait été omis n'est observée. Les traces ne désignent pas une cause unique du délai. Les seuils restent inchangés.

Le premier essai optique avec six avertissements de contexte est conservé comme échec ; son correctif concerne uniquement l'isolation du banc QA. Les sorties de scène non atteintes dans les recettes complètes ne sont pas déclarées validées. La fidélité artistique 1:1 et les SFX définitifs restent à comparer ; les voix synthétiques originales sont provisoires.

### État externe et reprise de publication

Aucun déploiement Vercel du candidat `140c0a8873b95b6241c02d0fb33c09c3d48b7599` n'est répertorié lors de la vérification. La PR reste ouverte en brouillon, avec sa base inchangée.

Un bundle Git complet vérifié, **Yautja_V272_V273_20261209.bundle** (19 149 287 octets), accompagne la remise dans le chat. SHA-256 : `df10f94914bbbbf82b9bc6e67670e990d1dbfa4945979fbac446e9149f82b3eb`. Il contient le candidat complet et requiert le commit V271 `e3222da6b7f63512127d00689eb9d182ec2a5b4d`, déjà dans l'historique de cette branche.

Depuis un clone de ce dépôt disposant d'une authentification Git d'écriture, la publication complète préparée se fait sans force :

```bash
git fetch origin 140c0a8873b95b6241c02d0fb33c09c3d48b7599
git push origin 140c0a8873b95b6241c02d0fb33c09c3d48b7599:refs/heads/feat/yautja-face-stealth-audio-20261207
```

Le push normal refusera une divergence concurrente. Son résultat doit être relu avant d'annoncer le code disponible sur la branche ou un déploiement.

---

<details>
<summary>Description historique conservée — V271</summary>

## Problème et résultat

Le lot V271 corrige plusieurs interruptions de continuité dans les chemins réels de Hunt et The Isles : peintures Canvas qui échappaient aux visions, visage restant animé après décès, lumière des lentilles atténuée par le camouflage, profil de camouflage réécrit pendant une transition et poses fraîches rejetées lors de réceptions réseau groupées.

Les sources, tests, captures et tentatives en échec sont conservés ensemble. **La concordance est PASS ; la couverture finale reste PARTIAL**, avec deux recettes navigateur Isles encore ouvertes. Cette PR reste en brouillon.

## Changements V271

- **Visions par matériau :** RGB/RGBA, hexadécimales courtes et dégradés linéaires/radiaux/coniques suivis sont convertis au moment du dessin avec la signature active. Alpha, géométrie, styles sources et palettes personnalisées sont conservés. Les atlas additifs gardent un fond noir neutre ; leurs caches sont distincts du rendu opaque. Le faisceau d'extraction et le cœur énergétique d'un pod détruit ont des signatures explicites.
- **Cycle du visage :** état vivant réel, invalidation des anciens reçus vocaux au décès, retour de la dernière pose au repos en 240 ms puis immobilité exacte. Pause et réapparition gardent leurs propres règles ; une nouvelle voix peut reprendre, l'ancienne ne redémarre pas.
- **Optiques sous camouflage :** le compositeur natif fournit une couche de lentilles enregistrées et son intensité. La scène Three la restitue dans la fraction camouflée en vision normale ; elle reste vide en vision spectrale, après retrait du masque, en pause ou au décès. Propriétaires des textures locales/distantes et libération explicites. Aucun contour de lentille inventé pour Feral ou les variantes sans contour enregistré.
- **Camouflage :** profil engagé conservé, notification identique sans redémarrage, inversion depuis la quantité actuelle et initialisation correcte après reprise d'un joueur déjà camouflé. Couverture Canvas/shader cohérente, y compris les cellules Upgrade et la réduction des effets.
- **Récepteur réseau :** dernier snapshot valide et horloge source conservés immédiatement, même dans une rafale. `receivePresentation()` distingue admission et cadence ; les limites de cues restent à 25 ms. Aucun rajeunissement artificiel d'une pose ancienne.
- **Salle WebSocket :** cadence de diffusion de 40 ms distincte de l'admission. Le tick émet la pose requise avant la voix différée, avec une seule attente par place, revérification de l'âge et quota débité une seule fois. Stop/révision/départ annulent les attentes. L'audience est fixée à la réception : un nouvel arrivant ne reçoit pas un ancien cri. Deux tests utilisent le véritable serveur et de vraies connexions WS.

Le socle V268–V270 reste présent : pièces et couleurs natives, visages composés, automatismes/manuels de masque, quatre profils de camouflage, voix réellement jouées et spatialisées, bond chargé et contrôles partagés, visions par pièce, avatars distants et systèmes de terrain/support des Isles. Les anciens résultats restent historiques.

## Validation du code final

| Contrôle | Résultat et portée |
| --- | --- |
| Régression Node ciblée | **798/798 PASS**, zéro échec/annulation/test ignoré ; exécution complète après les correctifs réseau |
| TypeScript strict ciblé | **86 fichiers PASS**, TypeScript 5.9.3, 2579 sources réelles résolues, zéro diagnostic ; pas un `tsc` intégral |
| Peintures Canvas dans Chromium | **6/6 PASS**, couleurs, alpha, signatures, dégradés, ombres et atlas additifs ; captures bureau/mobile |
| Compositeur natif et petite scène Three | **7/7 PASS**, vraie lecture AudioContext, décès/réapparition, Jungle/City/Feral, optiques/camouflage et libération des ressources de cette petite scène |
| HuntCanvas réel | **6/6 PASS**, quatre visions, bond chargé avec déplacement/atterrissage, flash manuel, camouflage/décamouflage, voix possédée et pause |
| Isles complet + pair protocolaire | **FAIL, 1/13 réussi** ; première voix arrivée à 259,4 ms pour un seuil inchangé de 250 ms, pose fraîche et canal prêt ; 11 contrôles non atteints |
| Deux scènes Isles complètes | **FAIL, 3/21 réussis** ; profils natifs, mouvement/orientation et premier événement de lentilles transmis ; timeout du second flash sous camouflage, 17 contrôles suivants non atteints |
| Concordance | **Intégrité PASS, couverture PARTIAL** ; zéro source exécutée modifiée, journaux et artefacts vérifiés |

Les deux scènes finales ont effectivement chargé à 1100 × 800 avec le rayon de production. Aucun crash, erreur JavaScript ou avertissement n'a été consigné dans ces deux recettes finales. Le premier contrôle de lentilles constate la transmission de l'événement ; il ne certifie pas son émission lumineuse. Le relevé pris après les 45 secondes d'attente ne permet pas de localiser l'échec du second flash entre commande, réception et rendu. La prochaine observation doit horodater ces étapes avant tout nouveau correctif.

Les parcours de voix croisées, du second transport dans les deux scènes et de leur fermeture applicative n'ont pas été atteints ; aucun succès ou compteur à zéro n'est revendiqué pour eux. Le succès natif isolé ne les remplace pas. Les échecs initiaux de compilation et de renderer, ainsi que les révisions antérieures réussies, sont archivés avec leurs propres empreintes.

## Preuves et reprise

- Bilan : `docs/CONTINUITY_V271_20261208.md`
- Reprise : `docs/BUILD_MEMORY_V271_20261208.md`
- Détails : `docs/VISION_PAINT_V271_20261208.md`, `docs/FACIAL_LIFECYCLE_V271_20261208.md`, `docs/ISLES_PRESENTATION_V271_20261208.md`, `docs/ISLES_DUAL_SCENE_V271_20261208.md`
- Concordance : `production/continuity-20261208-v271/evidence-consistency.json`
- Résultats finaux : sous-dossiers `checks/`, `vision-paint/`, `native/`, `hunt/`, `isles/` et `isles-multiclient/`
- Recettes Isles conservées : `isles/attempt04/` et `isles-multiclient/attempt02/`

## Limites

Les gradients créés hors de l'adaptateur et les CanvasPattern externes restent hors analyse. Les poses V269 n'ajoutent pas la cause de rupture du camouflage ; sa couleur spécifique distante reste une limite. Le Realtime public conserve son modèle existant sans identité signée par un serveur de jeu ; cette extension n'ajoute pas un dispositif antitriche.

Les SFX restent des synthèses originales provisoires ou les prises disponibles du projet. Chaleur, durées et profils sont des réglages de jeu. Aucun test ne certifie la fidélité artistique franchise/PHG 1:1, un service multijoueur externe ou un budget matériel cible.

## Publication

Commit V271 : [`e3222da6b7f63512127d00689eb9d182ec2a5b4d`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/e3222da6b7f63512127d00689eb9d182ec2a5b4d). Arbre local et GitHub vérifié : `9053b92f918aae14c7b9525681defd4aac9b275c`. Parent V270 : `1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f`.

La PR reste ouverte en brouillon sur sa base existante `main`, sans fusion. Aucun build local de production attesté. Vercel a créé le déploiement `dpl_6gipb7WwmzUyszXqqX8tXcxbKHrx` pour ce commit : **QUEUED (en file d'attente) au dernier contrôle**. [Suivi du déploiement](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/6gipb7WwmzUyszXqqX8tXcxbKHrx). Aucun déploiement réussi ni mise à jour de la production n'est encore attesté.

</details>

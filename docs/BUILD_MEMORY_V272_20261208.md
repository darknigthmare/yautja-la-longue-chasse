# Mémoire de reprise — V272 — 8 décembre 2026

## Projet et objectif actif

Projet : **Yautja — La Longue Chasse / The Long Hunt**, utilisateur Darknigthmare. L'instruction active est de continuer les manquants du domaine : visages modulaires, optiques des masques, camouflage, voix, bond modulaire et visions appliquées aux sprites, avec parité du mode The Isles.

La continuité précédente est [V271](BUILD_MEMORY_V271_20261208.md). Le lot V272 part du commit publié `e3222da6b7f63512127d00689eb9d182ec2a5b4d`, arbre `9053b92f918aae14c7b9525681defd4aac9b275c`. Dépôt : `darknigthmare/yautja-la-longue-chasse`. Branche : `feat/yautja-face-stealth-audio-20261207`. PR brouillon : [#267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267), base réelle `main` au début du lot. Cette demande autorise la poursuite et la publication sur cette branche ; elle ne demande pas une fusion.

## État de travail

Le bilan lisible est [BILAN_VISAGES_VOIX_VISIONS_V272_20261208.md](BILAN_VISAGES_VOIX_VISIONS_V272_20261208.md). Le code du lot est figé avec six corrections de raccordement. Résultats actuels : Node **829/829 PASS**, strict **89 cibles / 2 582 sources / aucun diagnostic**, optiques **3/3**, matériaux **5/5**, compatibilité native **7/7**, Chasse **6/6**. Les parcours complets Isles demeurent **FAIL** : récepteur **1 PASS puis 1 FAIL sur 13**, deux scènes **0 contrôle atteint sur 21**. L'agrégation finale est **intégrité PASS / couverture PARTIAL**, avec exactement ces deux gates ouverts et aucune divergence. Consulter la [note des recettes](ISLES_RECETTES_V272_20261208.md) et le rapport d'intégrité pour distinguer couverture actuelle, diagnostics et essais historiques. La publication concerne la branche de la PR brouillon #267 ; cette mémoire ne doit pas être lue comme une autorisation de fusion ou une certification 1:1.

Chemin de travail stable de cette session : `/workspace/scratch/da24e726fdf1/yautja-restoration-20261208`, désormais lien vers **`/tmp/yautja-v272-work-20261208`**. L'ancien `/workspace/scratch/da24e726fdf1/yautja-continuity-v271` est une copie de secours figée, à ne plus modifier. Le volume partagé a saturé pendant une validation ; les 7 409 fichiers et liens du checkout sparse (278 949 795 octets de fichiers) ont été copiés et vérifiés intégralement avant reprise. Le gitdir actuel reste `/tmp/yautja-git-v271-20261208` ; s'il disparaît, reprendre la branche distante publiée sans supposer que le code local est absent. Le manifeste de sources affiché dans le chat peut être vide alors que ce checkout existe.

Les journaux de préchargement GitHub de cette session sont `/tmp/v272-stage.json` et `/tmp/v272-preload-audit.json`. Les anciennes copies sous `/workspace/scratch/da24e726fdf1/` ne doivent plus être mises à jour. Un préchargement initial de 72 blobs a précédé les dernières modifications ; seul le manifeste final recalculé et confronté aux blobs, à l'arbre et au HEAD distant fait foi pour la publication.

## Changements à préserver

- `islesHunterPresentationV269.ts` : budgets séparés pour publication de pose et admission des événements ; mêmes limites, identifiants refusés toujours consommés.
- `islesRemoteHunterV269.ts` : les optiques utilisent l'ancre distante déjà mappée sur l'horloge de l'observateur. Les visages et le corps gardent leurs propres ancrages de simulation. Une extinction ou une inactivité consomme l'événement.
- `huntFacePerformance.ts` et `HuntCanvas.tsx` : `maskFlashNow` traverse **la factory et le second binding dans `drawHunterLayered`**. Oublier le second passage annule le flash par retour d'horloge. Une frame locale rétablit explicitement l'absence d'override.
- `islesVocalOnsetV272.ts` et `IslesModeV1.tsx` : tentative normale de publication de pose avant un `start` vocal ; refus de cadence indépendant de l'envoi vocal ; aucun rejeu différé.
- `islesRealtimeV1.ts`, `islesNetClientV1.ts` et `IslesModeV1.tsx` : notifications après mise à jour des stores, puis rafraîchissement audio immédiat partagé avec le rendu. Tous les pairs passent ensemble dans le moteur, avec les mêmes filtres, une nouvelle lecture monotone et les mêmes gardes. Les refus vocaux consommés doivent notifier leur annulation ; les poses acceptées mais non publiables doivent notifier leur nouvelle fraîcheur. Le trampoline est vide pendant l'initialisation et le teardown.
- `islesVisionV268.ts` : marqueurs classés comme technologie pendant les mises à jour de matériau.
- `IslesModeV1.tsx` : projection de `moving: !v.stopped && v.speed > 0` pour les véhicules.

Le protocole réseau, les limites d'admission et les assets artistiques sont inchangés. La durée du flash reste 0,56 s ; la fenêtre d'admission vocale reste 250 ms ; la fraîcheur des poses reste 750 ms. Ne pas augmenter ces valeurs pour faire réussir une recette.

## Exécution et preuves

Les preuves du lot se trouvent dans `production/continuity-20261208-v272/`. Les scripts V271 et leurs preuves historiques restent intacts. Les contre-exemples avant correction et les tentatives échouées V272 restent des historiques ; ils ne sont pas des PASS actuels.

`checks-write-failure/` conserve les trois fichiers vides du contrôle interrompu pendant la saturation. `write-failure.json` indique explicitement qu'aucun résultat de test n'est récupérable : ne pas le présenter comme un échec de règle métier ou un passage réussi. Le contrôle a ensuite été refait dans le checkout actif.

`checks-attempt03/` conserve le vrai passage des 829 tests, suivi d'un `SIGKILL` du compilateur. `checks-attempt04/` et `checks-attempt05/` conservent les échecs de heap à 1 024 et 1 536 MiB. `checks/` contient le strict final PASS à 2 048 MiB et la réutilisation vérifiée du même passage Node. Le script historique écrase son champ `originallyStartedAt` lors de chaque réutilisation successive : pour dater l'exécution Node réelle, consulter `checks-attempt03/`, pas ce seul champ. Aucun test n'a été retiré, ignoré ou compté plusieurs fois. Le contexte de ressources du dernier contrôle est dans `checks/retry-resource-context.json`.

Le contrôleur central sélectionne les suites pertinentes du domaine et toutes les suites `isles-*`. Son typage strict porte sur les fichiers app et fixtures modifiés depuis la base historique `724eb64e0c5a7c599b137a4f3057201c80e282df`, avec les dépendances réelles. Ce n'est pas un `tsc` de tout le dépôt.

```bash
YAUTJA_RESTORATION_CHECKS_OUTPUT=production/continuity-20261208-v272/checks \
YAUTJA_RESTORATION_TYPES_HEAP_MB=2048 \
node scripts/qa-restoration-checks-20261208.mjs
```

Les recettes navigateur utilisent `/tmp/chromium` et les dépendances verrouillées du checkout. Elles doivent être exécutées successivement, avec le compilateur TypeScript lourd également séparé. L'espace disque et la mémoire sont partagés ; conserver les sources et preuves du projet, et ne pas supprimer les autres projets.

| Recette | Script | Dossier de sortie / variable |
| --- | --- | --- |
| Optiques natives | `scripts/qa-isles-optics-clock-v272.mjs` | `optics-clock`, `ISLES_OPTICS_CLOCK_OUTPUT` |
| Matériaux WebGL | `scripts/qa-isles-vision-render-v272.mjs` | `vision-render`, `YAUTJA_ISLES_VISION_OUTPUT` |
| Compatibilité native | `scripts/qa-yautja-native-continuity-v271.mjs` | `native`, `YAUTJA_NATIVE_CONTINUITY_OUTPUT` |
| Chasse complète | `scripts/qa-restoration-hunt-20261208.mjs` | `hunt`, `YAUTJA_RESTORATION_QA_OUTPUT` |
| Isles avec pair protocolaire | `scripts/qa-isles-vocal-v272.mjs` | `isles`, `ISLES_VOCAL_REPORT_DIR` |
| Deux scènes Isles complètes | `scripts/qa-isles-multiclient-v272.mjs` | `isles-multiclient`, `ISLES_MULTICLIENT_REPORT_DIR` |

Préfixer les dossiers relatifs par `production/continuity-20261208-v272/`. Les deux derniers scripts utilisent une observation légère après la mise à jour réelle, puis des captures séparées dont le coût est consigné. Les captures ne doivent pas bloquer l'observation d'un pulse ni séparer les deux commandes d'une vérification de voix simultanées. Les requêtes vocales positives n'émettent qu'une fois ; une émission rejetée reste un échec du scénario.

Les prélèvements du petit banc optique passent par un canvas de lecture QA aux mêmes dimensions, sans modifier le canvas natif. Le petit banc WebGL lit le framebuffer par PBO et fence asynchrones. Leurs premières tentatives, fonctionnellement réussies mais assorties d'avertissements de lecture GPU/Canvas, sont archivées avec les sources exactes du prélèvement concerné.

Depuis le rafraîchissement audio à réception, `remoteAudio.lastUpdateMs` n'identifie plus à lui seul une trame graphique. Les observateurs des recettes Isles suivent aussi l'avancement réel du cumul `timing.render`, puis la fin du callback de rendu. Une mise à jour audio seule ne doit pas satisfaire une barrière de capture graphique.

Le diagnostic `scripts/diagnose-isles-vocal-delivery-v272.mjs`, exécuté une seule fois, est conservé dans `vocal-delivery-diagnostic/`. Il a corrélé un unique cri : 171,2 ms entre source et callback observateur, dont 170,360 ms après l'écriture du relais ; l'entrée du traitement audio suit en 0,4 ms. Cette borne ne mesure pas la latence acoustique ; le callback complet dure environ 6,1 ms. Une longtask de 168 ms chevauche la fenêtre. L'âge réseau mappé est de 10,2 ms et une voix démarre. Les 705 sources sont stables, les traces n'ont pas débordé et la fermeture de cette seule scène libère les ressources suivies. **Ce diagnostic ne remplace pas les recettes complètes en échec.** Voir [ISLES_VOCAL_DELIVERY_V272_20261208.md](ISLES_VOCAL_DELIVERY_V272_20261208.md).

Pour la reprise, le pool natif observé était stable ; aucune recréation continue n'est démontrée. Le compteur `timing.render` comprend `entities()` et `scene.render()`. Séparer ces durées, les dessins natifs et la soumission Three avant toute optimisation. La couche optique est marquée `needsUpdate` même quand son intensité est nulle ; éviter ces demandes inutiles est une piste à mesurer séparément, pas un correctif de performance déjà livré dans ce lot. Préserver les animations du corps, les pixels, les quatre visions et les captures de référence.

Agrégation finale :

```bash
node scripts/verify-continuity-evidence-v272.mjs
```

L'agrégateur distingue intégrité et couverture. Il exige les comptes complets des recettes et des empreintes actuelles concordantes. Il ne traite pas un canal de télémétrie absent comme une absence d'erreur démontrée. La preuve Canvas V271 est conservable avec ses six contrôles seulement si ses quatre sources sont toujours identiques.

## Publication et reprise suivante

Avant la publication, vérifier le HEAD distant et utiliser une mise à jour de ref conditionnée à ce HEAD. Vérifier le manifeste local, les blobs, l'arbre et le parent du commit. Ne pas écraser une publication concurrente, fusionner la PR ou modifier sa base implicitement. Relire le statut du déploiement pour le commit réellement publié ; une entrée `QUEUED` n'est pas une mise en ligne constatée.

Relire `AGENTS.md` et `docs/GAMEDEV_AGENT_GUIDE.md` pour le travail ultérieur. Les deux références externes épinglées du guide ont encore été inaccessibles lors de ce lot ; aucune consigne prétendument issue de ces pages n'a été inventée.

La fidélité artistique 1:1 reste à valider par comparaison documentée. Les SFX originaux de synthèse sont provisoires. Ne pas transformer une validation de code, de pixels ou de transport local en certification de la franchise ou du service multijoueur externe.

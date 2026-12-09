# The Isles — cadence des cues et horloge optique V272

Date : 8 décembre 2026. Suite de V271 à partir de `e3222da6`. Ce lot corrige des pertes et des durées observées avec les modules de production, sans modifier le format réseau, les ressources natives ou les couleurs sauvegardées.

## Diagnostic conservé avant correction

[`scripts/diagnose-isles-cue-timing-v272.mjs`](../scripts/diagnose-isles-cue-timing-v272.mjs) a exécuté le vrai store de présentation, l'adaptateur distant et le contrôleur optique. Il fournit des temps source/réception et des pas de simulation déterministes ; l'ordre `bind → adopt → sample` du renderer est reproduit en Node. Il ne dessine aucun pixel.

Le [rapport avant correction](../production/continuity-20261208-v272/cue-timing-diagnostic/verification.json) conserve quatre reproductions et sept empreintes des fichiers directement concernés, vérifiées avant les modifications applicatives :

| Cas | Observation avant correction |
| --- | --- |
| Pose sans cue, puis nouveau flash dans le même lot | Paquets espacés de 90 ms à la source mais reçus à 1 ms d'écart : le flash âgé de 11 ms était consommé sans lumière. Le contrôle reçu hors fenêtre de 25 ms fonctionnait. |
| Nouveau flash après retrait/remise et simulation ralentie | Un flash source plus récent, âgé de 320 ms, devenait une ancre de simulation `4,95` après l'ancienne `5`. Le watermark optique le refusait. |
| Flash arrivé à expiration, pose actuelle fraîche | À 700 ms d'âge source, la simulation n'avait avancé que de 250 ms ; l'intensité restait à environ `0,76876`. |
| Pose périmée | À 751 ms sans nouvelle pose, l'adaptateur produisait la sentinelle `-100`, mais une adoption invalide n'effaçait pas le pulse précédent. |

Ce rapport décrit l'état **avant correction**. Les assertions du script diagnostic reproduisent volontairement cet état ; les tests de régression V272 ci-dessous expriment le comportement attendu après correction. Aucun de ces quatre cas n'est présenté comme la cause établie du timeout navigateur V271. La trace initiale V272 à deux scènes a, séparément, observé un flash distant sous camouflage.

## Cadence : une pose sans cue ne dépense plus le budget d'un cue

Dans [`islesHunterPresentationV269.ts`](../app/game/isles/islesHunterPresentationV269.ts), `pacedAt` conserve la cadence de publication de **25 ms**. Une nouvelle ancre `cuedAt` ne progresse que lorsqu'au moins un nouveau cue est effectivement admis.

Flash et expression faciale partagent toujours un budget de **25 ms sur le temps de réception**. Une rafale de nouveaux IDs n'augmente donc pas la fréquence d'admission. Les IDs refusés, les baselines, les doublons et les cues anciens restent consommés ; aucun événement en attente ni timer de rejeu n'est ajouté. Une pose sans cue ou répétant un ID ne repousse plus le prochain créneau d'un véritable événement.

`receivePresentation().accepted` continue de désigner l'actualisation du snapshot et de l'horloge. `publishable`, ainsi que le wrapper booléen `presentation()`, désignent la cadence de publication : un retour `false` peut désormais accompagner l'admission d'un nouveau cue par son budget distinct. Le relais conserve sa propre cadence de 40 ms.

## Optiques : horloge explicite pour les personnages distants

[`islesRemoteHunterV269.ts`](../app/game/isles/islesRemoteHunterV269.ts) conserve le flash dans l'horloge source déjà mappée sur le temps monotone de l'observateur. Il transmet cette ancre dans `maskFlashAt` et l'instant de lecture dans le nouveau champ local `maskFlashNow`, tous deux en **secondes**. Ces champs appartiennent au cadre du renderer et n'ajoutent rien aux paquets réseau.

Le corps et les expressions faciales de repli conservent leurs secondes de simulation. Le flash distant ne dépend plus de leur progression plafonnée. Le contrôleur de l'adaptateur consomme aussi les événements observés pendant pause, décès, retrait du masque, perte de fraîcheur ou expiration ; une récupération ultérieure ne les réactive pas.

Dans [`huntFacePerformance.ts`](../app/game/huntFacePerformance.ts), `bindHunterMask` accepte un `opticsNow` optionnel. Binding, adoption et échantillonnage utilisent cette même horloge. Le contrôleur optique existant rejette les temps non finis ou négatifs. Sans cette option, les flashes locaux continuent à utiliser le temps de scène. La sentinelle négative annule explicitement le pulse visible tout en conservant ses watermarks.

Dans [`HuntCanvas.tsx`](../app/game/HuntCanvas.tsx), la factory passe le champ optionnel du cadre à son premier binding. Le second binding de `drawHunterLayered` conserve ensuite l'override déjà établi ; sans ce raccord, le dessin du corps rétablissait le temps de simulation et invalidait le pulse distant. La factory locale continue à remettre explicitement l'override à `undefined`. La durée du pulse reste **0,56 s**, la fraîcheur de pose reste **750 ms**, et le seuil vocal de **250 ms** n'est pas modifié par ce lot.

## Vérification

**55/55 tests Node ciblés PASS**, dont les **11 tests nouveaux** de [`tests/isles-optics-clock-v272.test.mjs`](../tests/isles-optics-clock-v272.test.mjs). Le lot inclut aussi la présentation et l'adaptateur distant V269, les rafales V271 et les deux suites masque/effets V270. Il couvre les quatre reproductions, le budget partagé sous rafale, l'absence de rejeu, les annulations et les horloges invalides. Un test extrait et exécute le vrai wrapper `drawHunterLayered`, avec le runtime optique réel et uniquement le dessin du corps substitué, pour vérifier la conservation de l'horloge entre les deux bindings. Les attentes historiques de l'adaptateur distinguent maintenant l'ancre optique monotone de l'ancre faciale de simulation. Le scénario de flood V269 vérifie désormais qu'une première pose sans cue laisse passer le premier événement, puis qu'une rafale de nouveaux IDs dans la même fenêtre est consommée sans remplacer ce cue.

Le banc [`scripts/qa-isles-optics-clock-v272.mjs`](../scripts/qa-isles-optics-clock-v272.mjs), avec sa [fixture native](../tests/browser/isles-optics-clock-v272.fixture.tsx), a terminé **3/3 contrôles PASS**, sans erreur ni avertissement, sous Chromium `158.0.8127.0`. Il passe par le vrai `createModularHunterCanvasRenderer` et mesure les pixels de `maskOpticsCanvas`, l'intensité, la conservation du profil et la libération des deux canvases. Le [rapport final](../production/continuity-20261208-v272/optics-clock/verification.json) conserve **624 empreintes sources**, toutes concordantes après exécution, ainsi que les **56 ressources natives** servies depuis le commit épinglé `e3222da6`. Le [journal](../production/continuity-20261208-v272/optics-clock/command.log) conserve la sortie de commande.

| Observation native | Intensité | Pixels visibles / rouges | Somme des alphas |
| --- | ---: | ---: | ---: |
| Nouveau flash admis après la pose sans cue, âge source 61 ms | `0,2109332135` | `179 / 179` | `8 781` |
| Nouveau flash après retrait/remise et pas de simulation plafonné, âge source 320 ms | `0,7585317404` | `387 / 387` | `26 136` |
| Expiration à 700 ms source malgré seulement 250 ms de simulation | `0` | `0 / 0` | `0` |
| Pose périmée à 751 ms, retour frais avec le même ID, pause puis reprise sans nouvel événement | `0` dans chaque cas | `0 / 0` dans chaque cas | `0` dans chaque cas |

Un nouvel événement après reprise rallume les lentilles : à 10 ms source, intensité `0,02464265956` et `115` pixels visibles. Chaque scénario a conservé le profil de personnalisation, n'a signalé aucune ressource manquante et a libéré les canvases de corps et d'optiques en les ramenant à `1 × 1`.

Les trois PNG natifs de `384 × 512` ont été inspectés : [flash reçu en lot](../production/continuity-20261208-v272/optics-clock/01-native-coalesced-flash.png), [nouveau flash après ralentissement](../production/continuity-20261208-v272/optics-clock/02-native-new-flash-after-slow-step.png), puis [flash expiré](../production/continuity-20261208-v272/optics-clock/03-native-expired-source-flash.png). Les deux premières captures contiennent les contours rouges des lentilles ; la troisième est entièrement transparente. Les comptages, sommes d'alpha et maxima d'alpha recalculés depuis ces PNG correspondent aux mesures de lecture de la fixture.

Le [premier essai](../production/continuity-20261208-v272/optics-clock/attempt01/verification.json) reste **FAIL**, malgré ses trois contrôles fonctionnels réussis : trois avertissements Canvas signalaient les lectures répétées directement sur le canvas natif. Son rapport, son journal, ses PNG et les copies exactes du runner et de la fixture exécutés sont conservés dans `optics-clock/attempt01`. Seule la fonction QA `pixelStats` a été corrigée : elle copie le canvas à dimensions identiques, sans transformation ni redimensionnement, dans un canvas dont le premier contexte utilise `willReadFrequently: true`, puis lit cette copie. Aucun avertissement n'est filtré ; les sources applicatives et le contexte du canvas du produit n'ont pas été modifiés pour le retest.

Ce petit banc ne remplace ni deux scènes Isles complètes, ni un essai du transport, ni le shader de camouflage en contexte. Les mesures de durée sont des entrées déterministes de test ; elles ne constituent pas une mesure de performance sur un appareil cible ou une certification audiovisuelle 1:1.

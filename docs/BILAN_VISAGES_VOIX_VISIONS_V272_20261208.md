# V272 — Continuité des optiques, voix et visions dans The Isles

## Objet du lot

Ce lot poursuit le travail sur les visages modulaires, les yeux des biomaskes, le camouflage, les voix, le bond et la lecture des sprites dans chaque vision. Il part de V271, commit `e3222da6b7f63512127d00689eb9d182ec2a5b4d`, sur la branche de la PR brouillon [#267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267).

V272 corrige six défauts de raccordement observables. Les animations corporelles et faciales, les profils de camouflage, les palettes personnalisées et les reçus audio continuent d'utiliser les systèmes de production existants. Ce lot n'ajoute pas de nouvel asset artistique.

## Changements applicatifs

### Un paquet de pose sans effet ne consomme plus la place du flash suivant

Le récepteur conservait déjà la pose valide la plus récente lorsque plusieurs paquets arrivaient ensemble. Il utilisait cependant le même budget de 25 ms pour la publication des poses et pour leurs événements visuels. Une pose sans flash pouvait donc empêcher l'admission du flash frais qui la suivait immédiatement dans le même lot de réception.

Le store sépare maintenant `pacedAt` et `cuedAt`. La cadence de publication reste inchangée. Seule l'admission d'un nouvel événement frais consomme le budget commun des événements de masque et de visage. Les identifiants refusés, périmés ou issus d'une première pose restent consommés ; une copie ultérieure ne les rejoue pas. Les tests de flood vérifient un événement admis suivi de 97 identifiants refusés, puis l'absence de rejeu de ces identifiants.

Sources : [store de présentation](../app/game/isles/islesHunterPresentationV269.ts), [tests d'admission](../tests/isles-presentation-v269.test.mjs), [régressions V272](../tests/isles-optics-clock-v272.test.mjs).

### Les optiques distantes utilisent leur horloge de réception

Le corps et les animations de visage gardent leur temps de simulation. Le flash distant reçoit désormais une ancre et un instant courant dans la même horloge monotone de l'observateur. Il expire donc après sa durée de 0,56 s même lorsque la simulation avance par pas plafonnés. Un événement plus récent reste admissible après le retrait et la remise du masque, sans être comparé à une ancienne ancre déplacée dans le temps du corps.

Le raccord traverse les deux initialisations réelles du masque : celle de la factory native, puis celle du dessin des couches corporelles. La seconde conserve explicitement l'horloge optique déjà installée. Une frame locale sans cet argument rétablit le temps local. Les événements vus pendant une pause, un décès, un retrait de masque, une pose périmée ou une horloge invalide sont annulés et ne reprennent pas lors du retour à un état actif.

Sources : [adaptateur distant](../app/game/isles/islesRemoteHunterV269.ts), [runtime facial](../app/game/huntFacePerformance.ts), [compositeur natif](../app/game/HuntCanvas.tsx), [note optique](ISLES_OPTICS_CLOCK_V272_20261208.md).

### Une voix tente de publier sa pose courante avant son démarrage réseau

Auparavant, `speak()` pouvait publier la voix avant le prochain `syncRoom()`. Après une interruption des mises à jour, la nouvelle voix arrivait alors sur la pose ancienne du personnage et pouvait être consommée sans lecture. Le helper V272 tente la publication normale de la pose avant chaque événement vocal `start`.

Cette tentative respecte la cadence existante du client. Son refus de cadence n'interdit pas la voix lorsque la pose précédente reste fraîche. Un arrêt vocal demeure immédiat et ne dépend pas de cet échantillonnage. Aucun événement refusé n'est mis en file pour une lecture ultérieure.

Sources : [helper de publication](../app/game/isles/islesVocalOnsetV272.ts), [raccord au mode Isles](../app/game/IslesModeV1.tsx), [tests avec les vrais clients et stores](../tests/isles-vocal-onset-v272.test.mjs).

### Le récepteur tente la lecture dès la mise à jour réseau

La première recette Isles V272 a joué sa première voix, puis reçu la seconde à 244,9 ms d'âge. La pose restait fraîche et le canal était prêt. L'audio n'était cependant mis à jour que pendant la construction des entités pour le rendu suivant : à 249,9 ms en entrée de ce traitement, la limite a été franchie avant le contrôle final de démarrage. La voix a correctement expiré au regard du seuil, mais l'attente locale était évitable.

Les clients Realtime et WS notifient maintenant les mises à jour de présentation, d'apparence, d'état et de voix après traitement de leurs stores. Le mode Isles rafraîchit immédiatement l'audio avec la même projection complète des pairs que celle du rendu. Cette opération ne lance ni simulation ni dessin. Le rendu conserve son propre rafraîchissement pour la spatialisation et les expirations.

Le moteur audio garde ses deux lectures de l'horloge réelle avant le démarrage, sa limite de 250 ms et ses règles de pause, visibilité, présence, séquence et révision. Un nouvel événement refusé qui efface l'ancienne voix provoque aussi la notification : son annulation atteint le canal immédiatement. Les callbacks précoces sont protégés pendant la construction et désactivés avant la fermeture du mode.

Les onze nouvelles régressions utilisent les vrais clients, parseurs, stores, moteur audio et reçus vocaux. Elles couvrent notamment une réception à 244,9 ms, les doublons, l'arrêt, un événement refusé qui annule la voix précédente, les poses coalescées, la pause, la visibilité et le départ. Le transport en mémoire et les nœuds matériels Web Audio sont remplacés par des enregistreurs : cette suite ne prétend pas démontrer une écoute matérielle ou un hébergement externe.

Sources : [client Realtime](../app/game/isles/islesRealtimeV1.ts), [client WS](../app/game/isles/islesNetClientV1.ts), [raccord audio du mode](../app/game/IslesModeV1.tsx), [moteur audio inchangé](../app/game/isles/islesRemoteAudioV270.ts), [onze régressions du dispatch](../tests/isles-remote-audio-dispatch-v272.test.mjs).

### Les marqueurs gardent leur signature technologique

Les marqueurs étaient créés avec une signature technologique, puis la classification exécutée pendant le rendu les remplaçait par la signature par défaut d'un matériau minéral. Le classificateur traite maintenant explicitement `kind: "marker"`. Le marqueur conserve sa réponse `predtech` pendant les mises à jour, avec sa couleur personnalisée disponible au retour à la vision naturelle. Une signature explicite reste prioritaire.

Source : [classification des matériaux Isles](../app/game/isles/islesVisionV268.ts).

### La chaleur des véhicules suit leur état de déplacement

Le modèle vivant fournissait déjà `speed` et `stopped`, mais la projection vers les entités du renderer omettait `moving`. Elle transmet désormais `!stopped && speed > 0`. Le renderer peut donc utiliser les deux signatures thermiques prévues : 0,2 à l'arrêt, 0,65 pendant le déplacement. Ce sont les niveaux relatifs du modèle de jeu, sans prétention de température physique en degrés.

Sources : [projection des véhicules](../app/game/IslesModeV1.tsx), [classification des matériaux](../app/game/isles/islesVisionV268.ts), [tests de traversée réelle](../tests/isles-vision-render-v272.test.mjs).

## Validation

Le contrôle central passe sur les sources corrigées : **829 tests réussis sur 829**, puis **89 cibles en typage strict**, avec **2 582 sources résolues et aucun diagnostic**. Les deux bancs de pixels, la compatibilité native et la Chasse complète gardent des empreintes strictement identiques ; leurs résultats restent applicables à leurs périmètres respectifs. Les deux parcours complets Isles restent non validés, pour les motifs détaillés ci-dessous.

L'[agrégation finale des preuves](../production/continuity-20261208-v272/evidence-consistency.json) confirme **intégrité PASS, couverture PARTIAL**, sans divergence détectée. Les deux seuls gates ouverts sont les parcours Isles à un récepteur et à deux scènes. La preuve des peintures Canvas V271 reste applicable à ses six contrôles, car ses quatre sources sont exactement identiques ; elle n'a pas été rejouée dans V272.

Les contrôles ont des portées distinctes :

| Contrôle | Résultat actuel | Ce qu'il vérifie |
| --- | --- | --- |
| Régressions Node | **829/829 PASS** | Suites sélectionnées du domaine et toutes les suites Isles ; 31 tests supplémentaires depuis les 798 de V271 |
| Typage strict | **89 cibles PASS**, 2 582 sources résolues, zéro diagnostic | TypeScript 5.9.3 ; périmètre des fichiers app et fixtures modifiés depuis la base historique, avec leurs dépendances réelles |
| Peintures Canvas V271 conservées | **6/6 PASS**, quatre sources identiques | Preuve précédente toujours applicable à son périmètre, sans nouvelle exécution |
| Optiques natives V272 | **3/3 PASS**, 624 empreintes | Store, adaptateur distant, factory Canvas et pixels réels des lentilles sous des horloges déterministes |
| Matériaux WebGL V272 | **5/5 PASS**, 147 empreintes | Traversée des matériaux, pixels des marqueurs et véhicules, décor froid et passage unique d'une texture native témoin déjà colorée |
| Continuité native V271 rejouée | **7/7 PASS**, 632 empreintes | Vraie voix jouée, cycle du visage, optiques Jungle/City/Feral, rendu sous camouflage et libération des ressources de la petite scène Three |
| Chasse complète | **6/6 PASS**, 618 empreintes | Quatre visions, bond chargé et atterrissage, flash manuel, camouflage/décamouflage, reçu vocal et annulation en pause dans HuntCanvas réel |
| Isles avec pair protocolaire | **FAIL : 1 PASS, 1 FAIL, 11 non atteints sur 13** | Profil distant natif vérifié ; premier cri déjà trop ancien à réception, puis arrêt du parcours |
| Deux scènes Isles complètes | **FAIL : 0 contrôle atteint sur 21** | Crash du renderer A pendant sa première entrée ; B est encore au hub, donc coexistence des deux scènes non validée |

Le banc optique constate notamment 179 pixels de lentilles au flash reçu après une pose sans cue, puis 387 pour un nouveau flash après ralentissement. À 700 ms d'âge source, le canvas optique est entièrement vide alors que le corps n'a avancé que de 250 ms. Le banc WebGL mesure le même véhicule en `[13,33,114]` à l'arrêt, `[164,126,54]` pendant le déplacement, puis exactement `[13,33,114]` au nouvel arrêt. Les neuf pixels prélevés sur la végétation touchent réellement l'arbre par raycast.

Les deux bancs finaux ne rapportent aucune erreur ni aucun avertissement. Leurs premières tentatives, fonctionnellement réussies mais assorties d'avertissements de prélèvement, restent archivées avec les sources exactes. La copie de lecture Canvas et le prélèvement WebGL asynchrone corrigent l'instrumentation sans modifier les canvases ni les shaders du produit.

Les captures PNG des recettes Isles sont séparées de l'observation des effets brefs. Leur coût est consigné ; une nouvelle mise à jour terminée est attendue avant la commande suivante. Aucun délai d'admission du produit n'est augmenté pour les tests.

### Ce qui reste ouvert dans les scènes Isles complètes

Après le correctif de dispatch, le premier cri du parcours à un récepteur arrive avec un âge mappé de **313,2 ms**, au-delà de la limite inchangée de **250 ms**. La pose reste fraîche et le contrôleur prêt. Le nouveau dispatch s'exécute dans le même traitement réseau, environ **0,3 ms** après le relevé de réception : la voix est déjà périmée avant cette opération. Le parcours conserve son échec, sans erreur JavaScript ni avertissement enregistré. Ses 706 empreintes de sources sont stables.

Le parcours à deux scènes enregistre un événement `page-crash` et un signal CDP `killed`, code 9, pendant le premier `join`/`focus` de A. B est encore au hub. Ses 704 empreintes de sources sont stables, mais aucun des 21 contrôles n'a été atteint. La cause précise de la mise à mort n'est pas établie. Aucun nettoyage applicatif ni zéro ressource GPU n'est déduit de cet arrêt.

Les [rapports de recette Isles](ISLES_RECETTES_V272_20261208.md) conservent les deux essais du récepteur, le crash, les captures inspectées, les scripts exécutés et les limites de chaque observation. Les nombres de tests de composants réussis ne remplacent pas ces parcours.

### Mesure distincte du trajet vocal

Une mesure unique supplémentaire conserve la même scène complète, le même pair léger, les mêmes ressources et les mêmes réglages de rendu. Elle publie un seul cri, sans capture ni répétition. Les horodatages relient l'appel WebSocket source, l'entrée serveur, le décodage du relais, son écriture socket et le callback du navigateur observateur.

| Intervalle observé | Durée |
| --- | ---: |
| Envoi source → callback de données serveur | 0,536 ms |
| Entrée serveur → décodage | 0,086 ms |
| Décodage → écriture socket du relais | 0,217 ms |
| Écriture du relais → callback navigateur | 170,360 ms |
| Callback navigateur → entrée du traitement audio | 0,400 ms |

Le total entre l'envoi source et le callback observateur est de **171,2 ms**. Une tâche principale de **168 ms** chevauche cette fenêtre. Le segment après écriture inclut le transport et l'ordonnancement du navigateur : ces mesures ne donnent pas l'heure d'arrivée des octets dans son service réseau et ne permettent pas d'attribuer tout ce délai au seul rendu ou au GPU. Le callback complet dure environ 6,1 ms ; sa borne d'entrée audio à 0,4 ms ne mesure pas la latence acoustique.

Dans cette mesure, l'âge calculé par l'horloge réseau du jeu est de **10,2 ms** et la voix démarre une fois. Cet âge mappé et l'intervalle entre les horodatages de deux processus sont des mesures différentes. Les 705 sources sont stables, sans erreur, avertissement, crash ni débordement des traces. La fermeture de cette scène confirme zéro ressource suivie et zéro canal audio, avec conservation de la sauvegarde de campagne. Cette fermeture diagnostique ne valide pas celle du parcours de deux scènes interrompu.

Le rapport est **DIAGNOSTIC_COMPLETE**, sans résultat gameplay PASS et sans clôture des gates 13/21. La [note du trajet vocal](ISLES_VOCAL_DELIVERY_V272_20261208.md) conserve les limites de l'instrumentation. La suite du travail de performance doit mesurer séparément préparation des entités, composition Canvas native, mises à jour de textures et rendu Three, avant d'attribuer un coût ou de changer le comportement graphique.

## Diagnostics historiques conservés

La [trace initiale V272](ISLES_OPTICS_DIAGNOSTIC_V272_20261208.md), exécutée avant ces correctifs, a observé un second flash sous camouflage et une voix distante effectivement jouée sur la base V271. Elle ne démontre pas la cause du timeout de l'ancienne recette à deux scènes. Ses captures synchrones ont perturbé le rythme de rendu ; cette limite figure dans ses preuves.

Les quatre contre-exemples temporels des optiques et les quatre observations d'ordre de publication vocale sont conservés comme diagnostics avant correction. Leurs empreintes décrivent leur révision d'exécution. Ils ne sont pas réétiquetés comme recettes finales réussies.

Le premier passage central V272 est également conservé : 816 tests réussis sur 817, avec l'ancienne attente du test de flood à adapter ; les 89 cibles de typage strict avaient passé. La relecture croisée a ensuite trouvé le second binding du masque, corrigé avant les validations finales. Le passage suivant de 818 tests reste historique, antérieur aux onze régressions de dispatch.

Le passage actuel de 829 tests a été exécuté entièrement. Sa preuve Node a ensuite été réutilisée uniquement pour les reprises du compilateur, avec vérification de l'identité de la sélection, des sources et du journal. Les interruptions du compilateur restent archivées : un `SIGKILL`, puis deux limites de heap insuffisantes à 1 024 et 1 536 MiB. Le contrôle strict complet a finalement terminé avec son budget de 2 048 MiB, dans une fenêtre disposant d'environ 4,34 millions de KiB de mémoire disponible au départ. Les fichiers et les exigences de typage sont identiques entre ces reprises. La preuve courante comprend les journaux et le contexte de ressources ; elle ne constitue ni un build de production ni un typage de tout le dépôt.

## Portée de la fidélité

La fidélité 1:1 reste l'objectif artistique du projet. Les preuves techniques établissent les transitions, la synchronisation, les pixels, le partage des systèmes et les cycles de vie couverts par chaque scénario. Elles ne certifient pas une correspondance image par image avec la franchise. Les vocalisations originales de synthèse restent provisoires ; ces tests ne remplacent ni une comparaison artistique documentée ni une écoute sur les équipements cibles.

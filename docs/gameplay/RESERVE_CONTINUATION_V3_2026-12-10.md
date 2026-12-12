# Réserve — continuation de l’interface V3

Document du **10 décembre 2026**, rattaché à la reprise de « Interface de chasse Réserve 2 ». Le lot prolonge le catalogue de capture, la présentation du paquetage et le déploiement déjà présents dans le jeu. Il décrit le comportement implémenté et les résultats locaux confirmés dans la section [Validation](#validation). La recette navigateur finale et la qualification CI restent à compléter.

## Point de reprise et problème traité

La [PR 305](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/305), fusionnée le 9 décembre 2026, constitue une **référence historique** pour l’intégration des captures et du déploiement V2. Ses résultats appartiennent à sa propre révision. Ils ne qualifient pas les changements décrits ici. La continuation a commencé depuis la base `c8345f74a01ef491f1145fd20d71f72c0cf04766`, sur `codex/reserve-loadout-deployment-20261210`.

Trois points demandaient un raccord supplémentaire :

- Dans le catalogue, une indisponibilité générale pouvait masquer la véritable exclusion d’un profil. Le joueur devait pouvoir distinguer une approche possible, une condition d’hostilité et une interdiction liée à l’individu ou au récit.
- Le paquetage de combat était déjà engagé par le départ, mais le rendu pouvait encore relire l’apparence courante de la campagne. La tenue, le gantelet et les personnalisations des acolytes devaient rester ceux du départ pendant la descente, sur le terrain et après rechargement.
- Les événements de déploiement possédaient déjà leurs ticks de simulation. Leurs sons devaient suivre ces événements et les arrêts du jeu, sans rejouer les contacts passés après une pause, un saut ou un rechargement.

Les contrats de provenance, de filet, de retour physique et de stase restent décrits dans [la couverture des captures V2](reserve-capture-coverage-v2-20261209.md) et [le parcours de capture et d’admission](reserve-hunt-live-capture-v1-20261209.md). Cette continuation ne transforme pas les lignes de catalogue en prises acquises.

## Catalogue : comprendre les conditions avant le départ

Le panneau de capture combine désormais quatre critères : recherche textuelle, nature du corps, source et **état de la piste**. La recherche ignore les accents et examine le nom, l’origine, le rôle et les raisons de disponibilité ou d’exclusion. Plusieurs mots doivent tous correspondre au profil.

Les états affichés forment une partition du catalogue actuellement recherché :

| État | Sens de l’affichage | Conséquence pour le départ |
| --- | --- | --- |
| Approche disponible | Le profil est admissible et les conditions de départ sont réunies. | L’approche peut être engagée ; la capture physique reste à jouer. |
| Hostilité à constater | Le profil exige une preuve réelle d’hostilité et les conditions de départ sont réunies. | Le départ peut être proposé ; l’occurrence doit manifester son hostilité avant sa capture. |
| Départ indisponible | Une condition de départ manque pour un profil qui n’est pas exclu. | La raison courante est affichée. Une exigence d’hostilité éventuelle reste visible séparément. |
| Capture exclue | La politique source ferme ce profil. | La raison de politique reste prioritaire, même si l’accès général est aussi indisponible. |
| Admissibilité non établie | La politique ne fournit pas de permission reconnue. | Le départ reste fermé. |

Les compteurs sont calculés **après** la recherche, la nature et la source, puis **avant** le filtre d’état. Ils décrivent donc les résultats du contexte affiché. Ils ne constituent ni un inventaire de prises en stase ni un décompte d’espèces distinctes. Les chiffres historiques du catalogue et leur périmètre restent dans l’audit V2.

Chaque carte et la fiche sélectionnée portent leur état et une explication lisible. Lorsqu’un filtre retire la sélection, la fiche suit les résultats restants ; une expédition déjà active conserve son profil de session. Une recherche vide n’expose pas une ancienne action de départ et propose d’effacer les filtres. Les contrôles utilisent les éléments natifs de formulaire, le nombre de résultats est annoncé par une région `aria-live`, et le bouton de départ est relié à son explication. La mise en page prévoit le retour à la ligne et des cibles tactiles adaptées aux petits écrans.

La présentation s’appuie sur le readout et les politiques existants. Elle n’assouplit aucune protection : personnages uniques, alliés et non-combattants, quêtes bloquantes, morts obligatoires et occurrences sans preuve demeurent soumis à leurs contrôles source. Un profil nécessitant une hostilité constatée ne devient pas combattant par sélection dans l’interface. Les corps biologiques doivent être ramenés vivants ; les synthétiques et flores concernés sont neutralisés, sécurisés et ramenés intacts selon leur contrat existant.

Le helper refuse également de présenter comme lançable un profil exclu ou non classé dont les données contradictoires contiendraient `available: true`. Le reducer de l’expédition reste l’autorité du départ et de l’acquisition.

Sources : [panneau de capture](../../app/game/ReserveCaptureExpeditionPanelV2.tsx), [styles](../../app/game/ReserveCaptureExpeditionPanelV2.module.css), [filtrage et états V3](../../app/game/systems/reserveCaptureAvailabilityV3.ts).

## Présentation figée au départ

### Ce qui est conservé

Les nouveaux départs de la console Réserve demandent explicitement `presentationRules: 'loadout-v1'`. Le départ canonique ajoute alors `presentationV1` au terrain actif, au tick initial de l’insertion. Cet instantané est rattaché au `runId` de la sortie et conserve :

- le nom du chasseur et l’apparence de la tenue affectée au mode campagne, avec son nom de tenue lorsqu’il existe ;
- la variante de gantelet admissible et l’usure des pièces gérée par la personnalisation existante ;
- les acolytes effectivement présents dans le manifeste, leur apparence issue des systèmes existants de garde-robe et de brassard, ainsi que leur paquetage canonique.

L’instantané est cloné. Modifier ensuite l’apparence, la garde-robe ou l’usure de la campagne ne modifie pas les données engagées pour cette sortie. Le terrain et la scène de déploiement lisent le même instantané. Le préchargement natif du terrain prend aussi en compte les images réellement présentes dans le rendu du rig.

L’équipement de jeu reste celui de `field.loadout` et de la règle de défi choisie. La nouvelle présentation ne donne aucune arme, statistique, acquisition ou récompense. Les personnalisations des acolytes n’ajoutent pas de capacité de combat.

### Paquetage rendu selon le défi

| Choix du chasseur | Armes rendues | Armure, masque et appareils |
| --- | --- | --- |
| Équipement personnel | Armes du paquetage engagé. | Armure et appareils engagés ; masque porté si l’apparence en possède un ; gantelet et usure conservés. |
| Lames seules | Lames de poignet uniquement. | Armure, masque et appareils laissés à bord. |
| Sans armement | Aucune arme. | Armure, masque et appareils laissés à bord. |

Les modes restreints utilisent les canaux correspondants du rig existant. Le sac dorsal Feral séparé est retiré de leur apparence de sortie. Le tableau décrit le chasseur ; il ne remplace pas le paquetage propre à chaque acolyte.

Une fiche **« Paquetage engagé »** est consultable pendant la descente, sous forme de détail dépliable, et dans le panneau de pause. Elle affiche la protection, les armes, les appareils, le port du biomask et la restriction du défi. Son ouverture ne modifie ni les emplacements ni la simulation. La caisse accompagne le paquetage déjà engagé ; sa présence à l’écran ne constitue pas un second retrait d’inventaire ou une acquisition.

Sources : [instantané et lecture du paquetage](../../app/game/systems/reserveHuntPresentationV1.ts), [fiche de paquetage](../../app/game/ReserveHuntEquipmentManifestV1.tsx), [scène de déploiement](../../app/game/ReserveHuntDeploymentSceneV1.tsx), [terrain](../../app/game/ReserveHuntFieldV2.tsx).

## Compatibilité des sauvegardes et du rejeu

Le changement est activé explicitement par la commande de départ. Le champ `presentationRules` est facultatif pour les commandes historiques et `presentationV1` reste facultatif pour les terrains anciens. Une partie ou une commande dépourvue de ces champs conserve son contrat antérieur ; le chargement ne lui fabrique pas rétroactivement une tenue figée. Pour ce chemin historique, l’apparence du joueur reste lue selon le comportement antérieur et les acolytes conservent leurs références historiques.

Une nouvelle commande portant `loadout-v1` doit utiliser le terrain hybride. Son instantané est construit depuis la sauvegarde au départ et validé avant d’être accepté. Le lecteur contrôle notamment la version, la règle, le `runId`, la forme exacte des données, les apparences normalisées, les identifiants connus d’équipement et de gantelet, et la correspondance avec le manifeste des acolytes. Les données non finies, les formes inconnues et les références invalides sont refusées.

Les mutations passent par les commandes, les révisions et le writer canoniques. Le contrôle de succession rejoue la commande et compare son résultat, y compris les données figées. La reprise après refus d’écriture ou perte de confirmation conserve le mécanisme de commande retenue et de réconciliation du primaire. Le document ne présente pas ces vérifications locales comme une attestation cryptographique d’un fichier de sauvegarde modifié hors du jeu.

Sources : [commandes et normalisation Réserve](../../app/game/systems/reserveHuntV1.ts), [validation du terrain](../../app/game/systems/reserveHuntSimulationV1.ts), [départ de la console](../../app/game/ReserveHuntCommandV1.tsx).

## Sons calés sur le déploiement

Les sons sont des effets synthétiques originaux de transport : largage, ouverture de voile ou freinage de capsule/transport lourd, impact au sol, puis dernier contact du harnais avant la prise de contrôle. Le contact final ne simule ni une voix ni un signal de biomask pour un chasseur sans équipement. Le vent distingue la chute libre, le parachute et le freinage des autres transports.

Le contrôleur lit les événements et les ticks du manifeste de déploiement existant. Il n’introduit pas de calendrier parallèle. Les contacts suivent les acteurs du secteur observé par la caméra ; un secteur hors champ ne produit pas une annonce différée lorsque la caméra le rejoint. Deux canaux courts bornent les contacts simultanés, avec priorité au chasseur et au paquetage, et un canal séparé porte le vent.

La gestion des interruptions fait partie du comportement :

- Une pause, un départ de page, une perte de focus, un onglet masqué ou un échec d’écriture arrête les voix. Le verrou d’arrêt couvre aussi un rendu React déjà en attente.
- Les observations silencieuses sont consommées. Réactiver le son ou reprendre ne rejoue pas un largage ou un impact déjà passé ; le vent peut reprendre selon la descente actuellement observée.
- Un saut explicite du déploiement reste silencieux, y compris s’il ne reste qu’un tick avant la prise de contrôle.
- Un rechargement commence à son tick sauvegardé. Une observation ancienne ou une avance importante ne produit pas un montage sonore de contacts passés.
- À la fin naturelle, le vent s’arrête et le court contact final peut se terminer. Le hook reste dans le terrain parent lorsque la scène de déploiement disparaît.

Les ports utilisent `GameAudio` et son mix effets/volume principal existants. Le remplacement de la factory ou le démontage libère les ports détenus. Un déploiement absent ou déjà terminé et un mix initial nul n’acquièrent pas de canaux inutiles. Si le navigateur refuse un contact faute de graphe audio disponible, ce contact n’est pas placé en attente pour être rejoué plus tard.

Ces sons ne modifient pas la perception de l’IA, les positions, les dégâts ou l’état sauvegardé. Ils n’ajoutent ni voix de personnage ni nouvelle coutume de clan, et ne prétendent pas reproduire une bande sonore de film.

Sources : [contrôleur audio](../../app/game/systems/reserveHuntDeploymentAudioV1.ts), [hook de cycle de vie](../../app/game/useReserveHuntDeploymentAudioV1.ts), [horloge et readout existants](../../app/game/systems/reserveHuntDeploymentV1.ts), [ports audio existants](../../app/game/systems/sceneAudio.ts).

## Validation

La suite locale finale a exécuté **270 tests sur 24 fichiers avec Node v22.24.0 : 270 réussis, aucun échec, aucune annulation et aucun test ignoré**, en 312,5 secondes, avec concurrence 1 et code de sortie 0. Le [rapport QA](../qa/reserve-presentation-v3-20261210/README.md) conserve la commande exacte et le [journal brut](../qa/reserve-presentation-v3-20261210/node-tests.log). Les tests des trois nouveautés font partie de ce total ; ils ne sont pas ajoutés une seconde fois.

| Niveau de preuve | Références et périmètre | Résultat local confirmé |
| --- | --- | --- |
| Politique et affichage des captures | [Tests des filtres V3](../../tests/reserve-capture-availability-v3.test.mjs), catalogue, expéditions, rendus et reprise des commandes. | Inclus dans les 270 tests réussis. |
| Présentation, sauvegarde et paquetage | [Tests de présentation V1](../../tests/reserve-hunt-presentation-v1.test.mjs), terrains historiques et hybrides, simulation, tactique, secours et stockage. | Inclus dans les 270 tests réussis. |
| Horloge audio | [Tests audio V1](../../tests/reserve-hunt-deployment-audio-v1.test.mjs) : contacts, interruptions, saut, rechargement, canaux et nettoyage. | Les 17 tests audio sont inclus dans le total de 270 ; cette preuve porte sur les ports observés, pas sur une écoute humaine. |
| ESLint | 16 fichiers de code, tests et préparation, puis le runner navigateur ; dernière passe sur la fixture, le worker et le runner après leurs corrections. | 17 fichiers distincts contrôlés, codes de sortie 0, aucune erreur ni aucun avertissement ESLint. Les journaux conservent l’avertissement environnemental de l’agent proxy. |
| TypeScript ciblé audio | Contrôleur et hook audio, avec leurs dépendances importées ; `strict` actif et `skipLibCheck` actif. | Contrôle ciblé réussi. Il ne couvre pas toutes les entrées de l’application. |
| TypeScript global | Deux tentatives locales, sous Node 24 puis Node 22. | Contrôles incomplets : processus tués par la limite locale de ressources, code shell 137 / SIGKILL, sans diagnostic TypeScript. Aucun succès global n’en est déduit. |
| Interactions navigateur | [Recette navigateur V3](../../scripts/qa-reserve-presentation-browser-v3.mjs), [préparation](../../scripts/qa-reserve-presentation-worker-v3.mjs) et [fixture](../../tests/browser/reserve-presentation-v3.fixture.tsx). | 35 contrôles réussis dans trois scénarios : équipement personnel, mains nues sur mobile et lames seules. Aucune erreur JavaScript ni ressource manquante ; [rapport et captures](../qa/reserve-presentation-v3-20261210/README.md#navigateur--35-contrôles-réussis). |
| CI et publication | Révision de la continuation et gates distants. | Les résultats locaux sont établis sur les sources du lot. Les gates distants sont à lire sur le commit courant de la PR associée à `codex/reserve-loadout-deployment-20261210`. |

Ces résultats appartiennent aux exécutions locales de cette continuation. Les succès historiques de la PR 305 ne sont pas reportés sur ce lot.

La recette navigateur monte les composants Réserve de production avec le writer et les reducers canoniques. Sa préparation déclare les prérequis de campagne utilisés. Elle ne monte pas `GameClient` et ne constitue pas une progression complète depuis une nouvelle partie. Les observations audio délèguent aux vrais ports `GameAudio` ; elles servent à vérifier les appels et leur acceptation, sans se substituer à une écoute.

## Limites de portée et de preuve

Le lot conserve les ressources natives et les chemins de rendu du projet. Il ne crée pas une nouvelle planche d’animation pour chaque profil, n’efface pas les partages d’atlas historiques et ne transforme pas les projections 2D déclarées en maillages 3D reproduits à l’identique. Les limites artistiques par famille restent celles de l’audit de couverture V2. Une correspondance de chemin d’image, un préchargement réussi ou une capture navigateur ne prouve pas une fidélité graphique **1:1** à toutes les références.

La synchronisation des appels audio avec les ticks ne vaut pas validation d’écoute du mix sur casque, haut-parleurs ou mobile. La perception des transitoires, l’équilibre avec les autres ambiances et le confort d’écoute demandent une recette humaine distincte. Aucun résultat de performance, de spatialisation acoustique complète ou de fidélité à une référence filmique n’est revendiqué ici.

Les tests ciblés et les fixtures n’établissent pas que chaque créature a été capturée dans sa campagne d’origine, que chaque arc a été terminé ou que toute la campagne est jouable de bout en bout. La disponibilité d’une approche reste distincte d’une acquisition effective, et les preuves historiques restent attribuées à leur révision. Le rapport local conserve les commandes, captures et empreintes de cette continuation ; les résultats de CI et de publication restent rattachés au commit courant de sa PR.

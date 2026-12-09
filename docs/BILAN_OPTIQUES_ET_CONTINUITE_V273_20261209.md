# Yautja — optiques et continuité Isles, V273

## Résultat du 9 décembre 2026

Le rendu Isles cesse de demander la mise à jour de la texture optique séparée lorsque son émission est nulle. Le compositeur natif et la texture du corps continuent à être actualisés à chaque image. La prochaine émission positive demande immédiatement une nouvelle mise à jour, avec les contours des lentilles à leur position courante.

La comparaison déterministe conserve **408 empreintes RGBA sur 408**, correspondant à **136 états**. Les mises à jour optiques observées passent de **136 à 45**, tandis que celles du corps restent à **136**. Dans la scène complète au repos, les **60 mises à jour optiques inutiles passent à zéro** sur les 30 images détaillées.

Les mesures de temps sont plus mauvaises et très variables après la modification dans ce navigateur logiciel. **Aucun gain de fluidité n'est démontré.** Les recettes complètes de réception vocale et de deux clients restent ouvertes ; leurs échecs sont conservés sans assouplissement des seuils.

## Reprise V272 et périmètre du changement

Le point de reprise préparé est le commit `93b4ef8655cf4b04435aeda80faeb02be7f4049f`, arbre `ce30dbafd20dcf074ae9f3a024419766d390af79`, descendant direct de `e3222da6b7f63512127d00689eb9d182ec2a5b4d`. Les **167 fichiers V272, soit 23 863 518 octets**, ont été relus et leurs identifiants Git et SHA-256 recalculés. Le commit et ses 34 nouveaux arbres ont également été vérifiés. Cette récupération conserve les correctifs V272 d'horloge optique distante, de budget des événements, de publication de pose avant un cri, de rafraîchissement audio à réception et de signatures des marqueurs/véhicules.

La preuve de récupération figure dans [v272-objects.json](../production/continuity-20261209-v273/recovery/v272-objects.json). Les bilans V272 restent des documents historiques ; ils ne sont pas remplacés par des réussites V273.

**Le seul fichier de production modifié dans V273 est [islesSceneV1.ts](../app/game/isles/islesSceneV1.ts).** Les autres ajouts sont les recettes, leurs preuves et cette documentation. Les dépendances verrouillées et l'architecture TypeScript/React/Next, Canvas et Three sont conservées. Les consignes locales ont été relues ; les références externes épinglées « moteurs personnalisés » et « performance » sont restées inaccessibles, sans en inventer le contenu.

## Fonctionnement et invariants visuels

L'intensité est échantillonnée une seule fois après `painter.render(...)`. La condition `opticsIntensity > 0` sert à la fois à demander la mise à jour de la texture optique et à activer sa lecture dans le shader. Le seuil existant est conservé : même la fin atténuée d'une impulsion reste mise à jour tant que l'intensité est positive.

Le shader utilise cette couche séparée pour les lentilles sous camouflage en vision normale. À intensité nulle, son uniforme d'activation est désactivé sur la même image : des texels précédents peuvent rester en mémoire GPU, mais ils ne participent plus au résultat visible. Lors d'un nouveau flash, le painter redessine d'abord le canvas, puis Three reçoit la nouvelle version avant le dessin.

| Situation | Comportement conservé |
| --- | --- |
| Attente, lentilles éteintes | Corps et visage animés ; aucune mise à jour optique supplémentaire après l'initialisation. |
| Flash manuel ou émission positive | Nouvelle texture optique à chaque image positive, y compris si la tête change de pose ou de direction. |
| Personnage visible sans camouflage | Lentilles présentes dans le composite corporel actualisé normalement. |
| Camouflage | Couche optique séparée et contours lumineux identiques aux références de la recette. |
| Thermique, électro, predtech | Palette du corps actualisée ; émission optique séparée désactivée ; retour normal rafraîchi. |
| Retrait du masque, pause, décès | Événements anciens consommés selon le cycle de vie existant ; pas de flash différé lors de la reprise. |
| Feral sans lentilles | Aucune émission inventée. |
| Acteur distant | Texture, uniforme et horloge propres à cet acteur. |

Le premier transfert d'une `CanvasTexture` reste attendu. Les économies annoncées sont mesurées après l'initialisation. Le code ne saute ni le dessin natif, ni les mouvements du corps, des mandibules ou des yeux, ni la mise à jour de la texture corporelle.

## Comparaison des pixels et des mises à jour

La recette [qa-isles-optics-upload-v273.mjs](../scripts/qa-isles-optics-upload-v273.mjs) utilise le vrai `createIslesSceneV1`, le compositeur modulaire, les assets du dépôt et Three installé. Un observateur additif compte séparément les incréments de version et les callbacks réels `Texture.onUpdate`. Ce callback atteste le passage de mise à jour Three ; il ne mesure ni la fin du travail GPU ni des octets transférés.

La carte de contrôle de 32 × 32 tuiles isole les textures. Les paramètres du renderer restent ceux de production : anticrénelage actif et ombres observées de 2048 × 2048. Ce banc compact ne remplace pas la scène complète.

Quatre configurations sont comparées : **Jungle local, City local, Feral local et Jungle distant**, avec 34 états par configuration. La séquence couvre impulsion, maintien, décroissance, expiration, réactivation, changement de masque, pause, mort, nouveau reçu vocal, visions spectrales, camouflage, déplacement et horloge distante distincte.

| Mesure | Baseline valide | Après V273 |
| --- | ---: | ---: |
| Contrôles comportementaux | 8/8 | 8/8 |
| États observés | 136 | 136 |
| Demandes optiques | 136 | 45 |
| Callbacks optiques réels | 136 | 45 |
| Demandes et callbacks du corps | 136 | 136 |
| Comparaisons RGBA exactes | Référence | 408/408 |
| Captures PNG conservées | 184 | 184 |
| Erreurs / avertissements | 0 / 0 | 0 / 0 |

Les **91 mises à jour supprimées, soit 66,9 % de cette séquence précise**, correspondent aux 91 états inactifs. Les 45 états actifs conservent leurs mises à jour. Les passes de rendu sont identiques. Les 640 sources, les cinq fichiers Three effectivement exécutés, l'observateur et le navigateur sont identiques entre les runs, avec pour seule différence admise le fichier de scène de production. Les 107 assets natifs chargés sont épinglés et vérifiés.

À la fin de chaque configuration : ressources et scopes suivis à zéro, textures libérées une fois, canvas natifs ramenés à 1 × 1, contexte audio fermé. Les reçus vocaux de ce banc viennent du vrai moteur sur un `AudioContext` suspendu pour rendre les pixels déterministes ; il ne s'agit pas d'une recette d'écoute ou de latence acoustique.

Rapports : [baseline-02](../production/continuity-20261209-v273/optics-upload/baseline-02/verification.json) et [after-01](../production/continuity-20261209-v273/optics-upload/after-01/verification.json).

Le premier essai `baseline-01` reste **FAIL** malgré huit contrôles internes réussis : quatre renderers successifs réutilisaient le même contexte de test et produisaient six avertissements WebGL. Un canvas neuf par scène a supprimé ces avertissements dans `baseline-02`, sans filtrage. Les octets de la fixture et du runner de l'échec, leurs empreintes et l'ordre des avertissements sont conservés dans le dossier du premier essai. Cet essai ne satisfait aucun gate actuel.

## Profil dans la scène complète

Le profil [qa-isles-v273-render-profile.mjs](../scripts/qa-isles-v273-render-profile.mjs) reprend la scène complète V272 et son pair léger réel : **49 zones, 208 158 triangles de terrain chargés, 11 530 instances, 7 entités, 2 compositeurs natifs et 4 modèles prêts**. Chromium 158.0.8127.0 utilise WebGL2/SwiftShader, une vue de 1000 × 760 et DPR 1.

Trois fenêtres prédéfinies sont exécutées une seule fois : contrôle, détail, contrôle. Chacune comporte 15 images de stabilisation puis 30 images mesurées, soit 135 rendus terminés par run. Les sondes sont ajoutées uniquement au bundling QA, à des ancres uniques et avec réversibilité exacte. Aucun nouveau RAF, capture, `readPixels`, `gl.finish`, input ou polling Playwright n'intervient dans ces fenêtres. Les contrôles conservent les appels de sonde inactifs ; leur coût n'est donc pas nul.

| Mesure des 30 images détaillées | Avant | Après |
| --- | ---: | ---: |
| Demandes / callbacks optiques | 60 / 60 | 0 / 0 |
| Demandes / callbacks du corps | 60 / 60 | 60 / 60 |
| Appels de dessin par passe principale | 49 | 49 |
| Triangles dessinés par passe principale | 180 074 | 180 074 |
| Temps moyen de `render` | 273,06 ms | 345,59 ms |
| Temps médian de `render` | 291,55 ms | 313,70 ms |
| Temps p95 de `render` | 322,80 ms | 535,30 ms |
| Passe Three principale, moyenne | 227,29 ms | 293,13 ms |

Les médianes de contrôle dérivent de **230,75 à 186,05 ms avant**, puis de **223,35 à 400,65 ms après**. Les temps de cet échantillon sont plus mauvais après ; leur variabilité ne permet ni d'attribuer cette différence au correctif, ni d'annoncer un gain de fluidité. Le travail propre enregistré des sondes, 0,270 puis 0,373 ms en moyenne, reste une borne basse et n'est pas soustrait des durées.

La passe Three principale représente 83,24 % du temps cumulé de `render` dans la baseline. Ce sont des mesures d'occupation synchrone du thread principal autour des vrais appels, pas des durées GPU isolées ni des FPS sur une machine cible. Cette scène est au repos et non camouflée : aucune passe de réfraction n'est mesurée ici. Les tests de pixels exercent séparément le camouflage à deux passes.

Les deux profils ont 712 sources stables, aucune erreur, aucun avertissement et aucun crash enregistré. Les 561 ressources et 60 scopes suivis restent stables pendant la mesure puis passent à zéro après la sortie publique ; l'audio est fermé et la campagne reste identique.

Rapports : [profil avant](../production/continuity-20261209-v273/render-profile-baseline-v272/verification.json) et [profil après](../production/continuity-20261209-v273/render-profile-after-v273/verification.json).

## Recettes complètes : résultats et limites restantes

### Réception vocale : 1 PASS, 1 FAIL, 11 contrôles non atteints

Le runner V272 et ses seuils sont inchangés. Le profil natif distant est validé, puis le premier cri positif ne démarre pas. Une publication réelle `roar`, séquence 1, est reçue avec un âge mappé de **428,0 ms**, supérieur à la limite de **250 ms**. La pose est encore fraîche à **527,5 ms**, sous sa limite de 750 ms ; l'observateur est actif et visible.

L'intervalle enregistré entre émission et entrée du callback est d'environ **490,10 ms**. Le rafraîchissement audio suit en **0,70 ms**. Le protocole consomme l'événement périmé avant de créer un canal ; le compteur audio `expired` reste donc à zéro et ne décrit pas ce rejet protocolaire. La correction V272 d'appel immédiat fonctionne, mais cette arrivée tardive maintient le gate ouvert. Ce délai ne constitue pas une mesure de latence acoustique.

Rapport : [isles-receiver13-after](../production/continuity-20261209-v273/isles-receiver13-after/verification.json).

### Deux scènes complètes : trois contrôles réussis, quatrième interrompu

Les deux vraies scènes Isles chargent cette fois sans le crash V272 observé précédemment. Trois contrôles sont enregistrés PASS : profils équipés distincts, course et orientation distantes, puis visée et flash manuel reçus par le compositeur distant.

Le quatrième contrôle s'interrompt en attendant le second flash du pair camouflé. Le JSON d'origine contient **trois lignes PASS et aucune ligne FAIL ajoutée** ; son statut global est FAIL. Le quatrième contrôle interrompu est identifié depuis le point d'échec du runner ; les **17 contrôles suivants ne sont pas atteints**.

La chronologie montre un input clavier réel sur le canvas, vivant, masqué, en vision normale et camouflé. Le nouvel événement est envoyé 6 ms plus tard ; le rendu local produit bien une intensité optique positive de 0,76876. L'entrée du callback distant survient **1 700,5 ms après l'envoi**, avec un âge mappé de **1 699,4 ms** : l'événement dépasse déjà la fraîcheur de pose de 750 ms et la durée optique de 560 ms. La première image distante suivante conserve donc `maskFlashAt=-100` et une intensité nulle. Ce cas ne montre pas une émission positive dont l'upload aurait été omis.

Les traces ne séparent pas le temps serveur, la file réseau, l'ordonnancement du navigateur et les travaux de rendu ; une cause unique n'est pas établie. Les rendus longs observés sont une piste de profilage, sans justifier un allongement arbitraire des durées d'événements.

Aucune erreur de page, aucun avertissement console et aucun crash CDP ne sont enregistrés dans cette tentative. Les sorties de scène et le nettoyage applicatif n'ont pas été atteints : `cleanups: []` ne vaut pas validation. La collection finale `contextEvents: []` est également incomplète ; les deux observateurs runtime enregistrés ne contiennent pas d'événement de perte/restauration de contexte. Les processus navigateur et serveurs ont été fermés après le diagnostic.

Rapport : [isles-multiclient21-after](../production/continuity-20261209-v273/isles-multiclient21-after/verification.json). Chronologie et bornes : [flash-timing-analysis.json](../production/continuity-20261209-v273/isles-multiclient21-after/flash-timing-analysis.json).

## Vérifications de code et agrégation

**67/67 contrôles Node passent** dans les neuf suites explicitement enregistrées : horloge optique, propriété et libération des ressources, matériaux/visions, pool natif, masque, camouflage, peinture, cycle de vie du visage et dispositif de profilage.

Le contrôle TypeScript strict 5.9.3 passe sur les **deux cibles modifiées depuis V272**, `islesSceneV1.ts` et la nouvelle fixture optique, avec **1 403 sources résolues et zéro diagnostic**. Ce contrôle ciblé n'est ni un `tsc` complet du dépôt ni un build de production. Les sources observées sont restées identiques pendant les checks ; aucun navigateur ne tournait pendant ces vérifications.

Le [rapport de checks](../production/continuity-20261209-v273/checks/verification.json) conserve sélection, commandes, logs et empreintes. L'[agrégateur V273](../scripts/verify-continuity-evidence-v273.mjs) distingue l'intégrité, le profil diagnostique et la couverture fonctionnelle. Les recettes vocales 13 et multiclients 21 restent deux gates ouverts ; les recettes isolées ne les remplacent pas.

```bash
node scripts/verify-continuity-evidence-v273.mjs --check-only
```

Le code de sortie **2** signifie couverture partielle avec intégrité valide ; **1** signale un problème d'intégrité et **0** une couverture complète des gates déclarés. Le résultat attendu de ce lot est `integrityStatus: PASS`, `coverageStatus: PARTIAL`, `diagnosticStatus: COMPLETE`. Les commandes exactes de chaque recette sont conservées dans les runners et les logs. Une nouvelle exécution doit utiliser un nouveau dossier de sortie afin de préserver les preuves présentes.

## Publication et reprise

L'autorisation explicite de publier sur la branche de la PR en brouillon **#267** a été reçue le 9 décembre. Avant la préparation de V273, les tentatives de déplacement de cette branche vers V272 échouent côté GitHub : `Action failed`, et `422 Reference update failed` pour la création d'une référence vers le nouveau commit. Une recréation de commit avec le même arbre et le même parent échoue également à la mise à jour de ref. Le commit équivalent est `d64b241db08a33cc4ce2a9f043d7111b85a4aeea`.

Un contrôle de création de branche vers le commit V271 déjà publié réussit : `checkpoint/yautja-v271-control-20261209` existe à `e322…`. Cela établit que la connexion peut créer certaines références, sans expliquer le refus du nouveau contenu. Les diagnostics de règles détaillés sont inaccessibles à la connexion. Aucun défaut des nouveaux objets n'a été identifié ; aucune protection n'a été désactivée. Git en ligne de commande n'a pas d'identifiants d'écriture dans cette session.

L'état de ces tentatives V272 est archivé dans [publication-v272.json](../production/continuity-20261209-v273/recovery/publication-v272.json). Pour V273, relire la branche distante et publier avec une attente explicite de son HEAD ; vérifier la ref effectivement obtenue avant de présenter la PR ou un déploiement comme actualisé. Le suivi de publication courant doit se lire dans la PR, distinctement de ce constat antérieur à la publication du lot.

La suite technique porte sur la réception d'événements frais sous charge réelle et la décomposition du coût de rendu, avec les mêmes contenus et seuils. Le bond modulaire et les contrôles ultérieurs de la recette à deux clients ne gagnent pas de validation par les trois premières réussites. La fidélité artistique 1:1, les variantes de camouflage et l'écoute des cliquetis/growls requièrent toujours une comparaison documentée ; les SFX originaux de synthèse restent provisoires.

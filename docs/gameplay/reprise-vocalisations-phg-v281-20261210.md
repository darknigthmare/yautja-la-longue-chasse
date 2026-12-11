# Vocalisations et pièges PHG — continuation V281

## Point de reprise

Cette continuation part de la **V280 publiée sur `1b909364ba462a39eeb57b0a055b7cfd1f632f11`**, dans la PR #312. Le travail local indexé retrouvé dans le dossier V280 correspond exactement à ce commit. Il est conservé ; V281 est développée dans un worktree séparé.

V280 conserve les révisions Elder Sword, War Club et Feral Crossbolt, les doubles épées Exalted, la chaîne Oni, les corrections de projectiles et de reprise audio. Le [bilan V280](reprise-vocalisations-phg-v280-20261210.md) et ses preuves gardent leur portée historique.

## Voix des autres chasseurs dans The Isles

Les voix distantes tenaient déjà compte de la distance et de l’orientation du joueur. Elles ne consultaient pas les obstacles de la carte. La reproduction sur V280 relève exactement le même gain devant et derrière une paroi.

Le receveur consulte désormais les colonnes traversées entre les deux personnages, à la hauteur de tête choisie pour ce mixage. Il utilise les hauteurs, les bases et les matières réellement fournies par la carte, y compris les cartes générées par leur provider. Une paroi basse que le trajet survole n’étouffe pas le son ; un relief qui coupe le trajet le fait. Le parcours des colonnes est borné et tient compte des traversées diagonales courtes.

| Trajet | Multiplicateur du gain après la distance | Filtre d’obstruction |
| --- | ---: | ---: |
| Dégagé | 1 | Filtre ouvert |
| Végétation traversée à hauteur d’écoute | 0,78 | 4 800 Hz |
| Paroi, roche ou terrain élevé | 0,32 | 1 100 Hz |

Ces valeurs sont des **réglages originaux de La Longue Chasse**. Le filtre propre au biomask fermé reste une couche indépendante. La voix atténuée reste audible tant que sa portée et son événement sont valides.

Un déplacement, un changement d’orientation ou l’ouverture du trajet actualise le canal existant. Les oscillateurs et le reçu vocal gardent leur identité ; les mandibules continuent de suivre l’âge réel de cette même voix. La pause, une présentation périmée, la mort, le départ et le changement de session conservent leurs règles d’arrêt et de consommation des anciens événements.

### Raccord et preuve

`IslesModeV1` fournit sa carte courante à `islesRemoteAudioV270`. Le nouveau `islesVocalOcclusionV281` calcule l’obstruction ; `GameSceneAudio` applique les transitions de gain et de filtre déjà existantes. Aucun nouvel AudioContext n’est créé pour un chasseur distant.

La recette Chromium `qa-isles-vocal-occlusion-v281.mjs` utilise le vrai moteur sonore, son reçu et le mélangeur facial. Après un geste utilisateur, elle mesure le signal PCM dans une salle contrôlée : trajet libre, paroi, trajet rouvert, demi-tour, pause/reprise et mort. Les treize contrôles réussissent, notamment la continuité des sources, le retour du son à découvert, l’absence de rejeu après pause et la libération des canaux. Son manifeste d’enregistrements facultatifs est explicitement vide pour isoler la synthèse originale déjà présente.

## Leurres : source physique et perception des proies

Un dispositif pouvait disparaître du terrain et arrêter sa lecture sonore, tout en laissant dans l’IA un `NoiseEvent` actif jusqu’à huit secondes. Un nouveau passant ou un boss pouvait alors entendre une source détruite. Un leurre fixé à un corps mobile pouvait aussi conserver son ancien emplacement acoustique.

La chasse réconcilie maintenant chaque événement sonore programmable avec le **dispositif réel et son numéro de pulsation** :

- quand le joueur récupère ou neutralise un appareil ;
- après sa destruction par contact ;
- après l’évolution des pièges, avant la perception des proies ;
- lors de la restauration d’un point de reprise.

Un dispositif encore en train d’émettre conserve son événement et son origine temporelle. Sa position sonore suit son point d’ancrage actuel. Une émission terminée, un appareil disparu ou une ancienne pulsation ne restent pas des sources disponibles pour de nouveaux auditeurs.

**Les proies conservent ce qu’elles ont déjà entendu.** La correction ne réinitialise ni leurs mémoires, ni leurs dernières positions connues, ni l’historique d’alerte du boss. Une revue indépendante a fait entendre le leurre à un vrai `updateRegularEnemy`, puis l’a neutralisé : la position connue reste exactement celle acquise avec l’incertitude native, et la suspicion décroît normalement. Les anciens bruits sans identité de dispositif programmable restent conservés.

La durée acoustique suit la fenêtre de lecture déjà définie par la simulation. Les durées de tous les enregistrements facultatifs ne sont pas remesurées par cette correction.

## Récupération du capteur et reprise

À l’instant exact où son armement se termine, un capteur est déjà `active` mais n’a encore émis aucun balayage. Le moteur autorisait sa récupération et rendait une charge ; le validateur de son reçu n’acceptait que les phases précédentes. Une récupération légitime pouvait donc rendre le point de reprise invalide.

Le reçu accepte maintenant cet état précis : **actif, zéro pulsation, compteur de pulsation nul**. Les contrôles de propriétaire, d’identité payée, de proximité, de chronologie, de sol et de restitution unique sont conservés. Un capteur ayant déjà émis ne récupère pas ce droit. La sauvegarde et le rechargement ne rendent pas une deuxième charge.

## Qualification et publication

Le [reçu V281](../../production/phg-mimicry-arsenal-20261210/v281/qualification.json) rattache les contrôles exécutés aux empreintes finales des sources. Les nouvelles régressions ont d’abord reproduit les défauts sur V280 ; les journaux avant et après correction restent séparés.

Les vérifications portent sur les fonctions natives, la réception des voix, les cartes, la persistance des dispositifs, le rendu du visage via le reçu audio et le vrai graphe Web Audio. Les scénarios contrôlés ne constituent pas une campagne complète ni une validation artistique de tous les personnages.

Les workflows qui matérialisaient uniquement l’ancien inventaire récupèrent désormais les entrées explicitement déclarées par leur commit courant avant la comparaison. Les fichiers sont vérifiés contre les blobs Git exacts. La génération officielle, la revue du candidat et l’admission de l’inventaire demeurent des étapes distinctes. Les anciens reçus ne sont pas réécrits pour leur attribuer les résultats de V281.

Le générateur officiel était également bloqué par le changement de `sound.ts` publié en V280 : l’ajout du bus de musique n’avait pas son reçu de transition. V281 ajoute cette transition en réexécutant d’abord toute la chaîne historique, puis en reproduisant le manifeste depuis la source V280 exacte. **Les 81 emplacements et les 41 enregistrements restent identiques octet pour octet.** Le manifeste n’est pas régénéré en écriture et les anciens identifiants de provenance restent inchangés.

| Contrôle local | Résultat et portée |
| --- | --- |
| Lanceur PHG complet | 382/382, zéro échec, zéro test ignoré |
| Voix Isles, graphe Web Audio réel et visage | 13/13 contrôles Chromium |
| Interface de chasse native | 16 contrôles réussis sur 18 attendus, puis plantage Chromium au montage de la chasse avec capteur ; recette locale incomplète |
| Hydratation des entrées et reçus officiels | 15/15 tests ciblés |
| Transition de la source audio | 13/13 tests, avec reproduction et préflight Hunt Closure réel |
| TypeScript strict ciblé | Zéro diagnostic sur cinq modules applicatifs ; graphes de 1 108 et 1 734 fichiers |

Les groupes de tests et les revues indépendantes se recouvrent ; leurs nombres ne constituent pas un total cumulatif. Une tentative de typage de tout le graphe a été interrompue avec le code 137. Le typage ciblé réussi ne vaut pas une compilation complète Next.js.

La recette de chasse conserve également ses essais incomplets. Le premier a subi un plantage Chromium ; le second a révélé une lecture de bouton effectuée avant la mise à jour asynchrone du DOM React après retrait du mur de test. La recette attend désormais la disparition du message d’obstacle avant de vérifier, avec la même assertion, que la récupération est accessible. Cette attente ne modifie aucun comportement du jeu. Le troisième passage atteint les seize premiers contrôles, y compris les leurres sur corps et les contacts natifs de lame, puis le navigateur plante lors du montage de la chasse suivante. Aucun succès complet de cette recette locale n’est revendiqué ; le workflow conserve les dix-huit contrôles pour l’exécution officielle.

### Reproduction ciblée

```bash
node scripts/test-phg-continuation-v276.mjs
node --test tests/runtime-declared-source-ci-v281.test.mjs
node scripts/qa-isles-vocal-occlusion-v281.mjs
node scripts/qa-hunt-mimicry-management-v276.mjs
```

Les recettes navigateur utilisent `CHROMIUM_PATH` lorsque le navigateur n’est pas à leur emplacement par défaut. La recette de chasse demande les ressources natives déclarées dans son fixture ; elle ne les remplace pas.

## Suivi artistique et culturel

Les gestes et les sons continuent de suivre le [chapitre culturel sur les voix et la perception](../campagne/culture-yautja/GESTES_ET_VOIX.md). L’émetteur, l’obstacle et l’information effectivement reçue ont une conséquence dans la scène. Les réglages de mixage ci-dessus sont documentés comme des choix du jeu.

V281 conserve les fichiers graphiques de V280. La [liste artistique ouverte](phg-art-v280-20261210.md#manquants-artistiques-encore-ouverts) reste applicable : trait chargé Crossbolt, détails de pointe Oni, mécanisme City, gros plans Alpha Sickle, lance Feral assemblée et silhouettes PHG individuelles. Leur présence au catalogue ne leur confère pas une validation 1:1 ; les révisions générées gardent leur statut artistique actuel.

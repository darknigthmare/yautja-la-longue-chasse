# The Isles — diagnostic de livraison vocale V272

Date : 8 décembre 2026. **Une exécution, statut `DIAGNOSTIC_COMPLETE`.** Le [rapport](../production/continuity-20261208-v272/vocal-delivery-diagnostic/verification.json) localise le principal intervalle observé entre l’écriture sur le socket serveur et l’entrée du callback JavaScript du navigateur. Il ne transforme pas les recettes gameplay incomplètes en succès.

## Dispositif et corrélation

Le [runner](../scripts/diagnose-isles-vocal-delivery-v272.mjs) reprend les fixtures de la recette à treize contrôles : une scène Isles complète, un pair léger utilisant le vrai client Realtime, le profil Feral, les assets natifs et l’audio du produit. Le viewport reste **1 000 × 760, DPR 1**, avec les mêmes options Chromium et paramètres de scène. Un unique vocal `roar` est demandé par le coordinateur après une nouvelle image rendue. Aucune capture, nouvelle tentative, modification d’horloge, de paquet, de qualité ou de seuil n’intervient.

La corrélation retrouve exactement un envoi source, un décodage admis par le relais, une écriture vers l’observateur et un callback reçu. L’émetteur, la session, la révision `1`, la séquence `1` et l’action `start` concordent à chaque étape. L’instrumentation laisse inchangé le [relais historique](../scripts/qa-isles-realtime-relay-v269.mjs).

## Mesures du trajet

Les valeurs ci-dessous sont arrondies. Les segments serveur utilisent la même horloge monotone ; les comparaisons entre processus utilisent les epochs explicites `performance.timeOrigin + performance.now()`, sans ajustement. Le rapport ne relève aucune contradiction d’ordre des horloges.

| Intervalle observé | Durée |
| --- | ---: |
| Entrée de `sender.send` → callback `data` serveur | 0,536 ms |
| Callback `data` → point après décodage/admission | 0,086 ms |
| Point après décodage → appel `socket.write` | 0,217 ms |
| Appel `socket.write` → entrée du callback observateur | **170,360 ms** |
| Entrée `sender.send` → entrée du callback observateur | **171,200 ms** |
| Entrée du callback → entrée de `remoteAudio.update` | 0,400 ms |
| Durée totale du callback instrumenté | Environ 6,1 ms |

`socket.write` retourne normalement, sans backpressure signalée, avec `writableLength = 0`. Ce constat concerne la remise à la socket Node ; il ne constitue pas un accusé de réception du navigateur. Le timestamp `data` correspond au callback du dernier chunk nécessaire au décodage, pas à une mesure séparée de toute attente antérieure.

Une **longtask de 168 ms** sur le thread principal de l’observateur chevauche presque tout l’intervalle principal et se termine environ 3,1 ms avant le callback. Cela établit une occupation du thread pendant cette fenêtre. L’heure d’arrivée des octets dans le service réseau du navigateur n’est pas mesurée : les parts exactes du transport et de l’attente d’exécution restent indissociables. Aucune attribution exclusive au GPU, à un manque de mémoire ou à une cause OOM n’est établie.

## Âge mappé et délai observé

L’âge vocal calculé par le protocole vaut **10,2 ms**, distinct des **171,2 ms** entre envoi et callback. Le [store de présentation](../app/game/isles/islesHunterPresentationV269.ts) apprend un offset à partir du minimum des écarts entre réception des poses et temps source. Le [protocole vocal](../app/game/isles/islesVocalProtocolV270.ts) réutilise cette correspondance ; il ne mesure pas directement le délai de transport.

Ici, l’offset appris vaut environ `−826,4 ms`, contre environ `−987,7 ms` pour la différence des origines epoch enregistrées. L’ancre protocole est donc décalée d’environ **161,3 ms** par rapport à cette comparaison diagnostique. Aucun patch d’horloge n’explique cet écart : il résulte de la correspondance existante. Le seuil vocal reste **250 ms**.

La voix démarre effectivement dans le canal applicatif : `started` augmente de `1`, avec un canal actif et un reçu vocal valide. Les **0,4 ms** désignent l’entrée du traitement audio, pas une latence acoustique jusqu’à un haut-parleur. Le refus pour âge mappé de **313,2 ms**, observé dans la recette précédente, n’est pas reproduit par cet échantillon.

## Intégrité et portée

Chromium `158.0.8127.0` ; **705 empreintes sources stables**, zéro erreur, warning, crash ou perte de trace. Le nettoyage confirme zéro ressource suivie, scope, slot et canal restant ; les octets de campagne sont conservés, le navigateur et le serveur sont fermés. Les surcoûts instrumentaux restent consignés dans le rapport.

Cette mesure unique précise les bornes du retard observé. Elle ne remplace ni la recette complète à treize contrôles, ni celle à deux scènes, ni une mesure de performance sur appareil cible.

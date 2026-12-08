# The Isles — voix Yautja distantes et reçu facial V270

Date : 8 décembre 2026. Travail sur la branche de restauration issue de
`0c41709e384a198e4083f3bf564b17630d9d6bcc`, dans la continuité de la PR 267.
Ce document décrit les changements de cette branche ; il ne signifie pas que
la PR est fusionnée dans `main`.

## Manque fermé

Les compagnons des Isles pouvaient transmettre une intention faciale V269,
sans lecture de leur voix sur le client observateur. Cette intention ne
contenait ni le début audio réel, ni la variante, ni la durée. La répéter dans
les poses ne suffisait donc pas pour démarrer ou arrêter correctement un son.

V270 ajoute un flux vocal transitoire séparé et un contrôleur audio par pair.
Le compositeur natif reçoit le **reçu retourné par la lecture effective** du
canal distant : ses mandibules et le haut du visage utilisent l'horloge de ce
reçu. Un événement refusé, inaudible, expiré ou privé de graphe audio ne produit
pas de reçu facial fictif.

Les clients V269 conservent leurs messages de pose stricts et leur comportement
visuel. Le nouveau type `vocal` est facultatif ; un ancien client qui ne le
connaît pas l'ignore. Aucun champ vocal n'est ajouté au payload de pose V269.

## Propriétaires et interfaces

| Module | Responsabilité |
| --- | --- |
| `app/game/isles/islesVocalProtocolV270.ts` | Validation fermée, cadence, séquences, sessions, départs/arrêts et vue locale transitoire. |
| `app/game/isles/islesHunterPresentationV269.ts` | Expose son estimation d'horloge par `clock(id)`, uniquement en mémoire locale ; aucun changement du format V269. |
| `app/game/isles/islesRealtimeV1.ts` | `sendVocal(event)` et `vocal(id, nowMs?)` sur le canal Realtime existant. |
| `app/game/isles/islesNetClientV1.ts` | Même interface pour le client de salle WS locale. |
| `app/game/isles/islesRoomV1.ts` et `scripts/serve-isles-room-v1.mjs` | Validation et relais des événements depuis le siège appartenant au socket. Aucun historique vocal de connexion. |
| `app/game/isles/islesRemoteAudioV270.ts` | Distance, stéréo, disponibilité du canal, nombre de voix, annulations et reçus effectifs. |
| `app/game/IslesModeV1.tsx` et `app/game/isles/islesRemoteHunterV269.ts` | Envoi après acceptation audio locale, sélection des compagnons du lieu courant, passage du reçu au compositeur et nettoyage de scène. |

Les entrées des deux clients sont :

```ts
sendVocal({action: "start", cue, variant, duration, maskClosed});
sendVocal({action: "stop"});
vocal(peerId, observerNowMs);
```

`sendVocal` renvoie `true` uniquement lorsqu'un événement part immédiatement.
Il n'existe pas de file à vider après un déverrouillage audio, un équipement,
une connexion, une reprise ou un retour dans la portée audible. Le départ
exige une apparence et une pose déjà envoyées pour la même révision. L'arrêt
garde la révision du départ accepté et peut partir pendant qu'une nouvelle
apparence ou sa pose attend son intervalle d'envoi.

La vue locale conserve `{session, revision, seq, receivedAt, voice}`. `voice`
contient `{seq, cue, variant, duration, maskClosed, startedAt}` ou `null`.
`startedAt` est exprimé en secondes de l'horloge monotone de l'observateur.
La séquence reste présente après un arrêt ou une expiration : elle empêche
un départ ancien de rétablir la voix.

Le contrôleur expose `update`, `receipt`, `suspend`, `clear`, `dispose` et
`stats`. `update` reçoit les positions en mètres, l'orientation de caméra,
les vues de présentation/vocales et l'état pause/visibilité. `suspend()`
permet de couper immédiatement même lorsque la scène ne rend plus de trames.
Pour synchroniser un contrôle navigateur avec une reprise réelle,
`stats().lastUpdateMs` indique la dernière mise à jour et chaque pair expose
`ready`. Attendre seulement un délai mural ou l'absence de voix ne prouve pas
que la première trame après reprise a consommé sa base silencieuse.

## Contrat du flux et absence de rejeu

Les messages contiennent uniquement la version, la session, la révision,
une séquence croissante, un temps monotone source et l'action. Un départ
ajoute un type parmi `click`, `growl`, `roar`, `pain`, `breath`, une variante
entière de 0 à 2, l'état du masque et une durée de 0,025 à 8 secondes.

Le parseur refuse les champs inconnus, les extensions imbriquées, les URL,
les identifiants de fichier ou d'échantillon arbitraires, les blobs, les
indicateurs de replay, les valeurs non finies et les nombres hors bornes.
Le paquet vocal est limité à 384 caractères ; ses champs textuels autorisés
sont ASCII, de sorte que cette limite ne cache pas une charge UTF-8 variable.
Les enveloppes de transport conservent également leurs plafonds existants.

Le budget autorise une rafale initiale de quatre départs puis huit départs
par seconde. Chaque départ accepté réserve un arrêt, utilisable même quand
le budget des départs est épuisé. Un arrêt supplémentaire sans départ accepté
intermédiaire est consommé mais n'est pas relayé. Un remplacement utilise
directement un nouveau départ, sans nécessiter un couple arrêt/départ.

Les règles de réception sont les suivantes :

- L'appartenance, la session et la révision d'apparence doivent correspondre.
  Aucun émetteur absent ne peut allouer une entrée, et rien n'est mis en
  attente avant l'apparence ou la première pose.
- La pose doit avoir moins de 750 ms. Le début vocal mappé doit avoir au plus
  250 ms, et le son ne doit pas être déjà terminé. Une avance supérieure à
  50 ms sur l'horloge estimée est refusée ; une petite avance admissible est
  ramenée à l'instant de réception.
- Les séquences d'enveloppes valides de la session courante sont consommées
  même si le départ est ensuite rejeté pour ancienneté, révision, fraîcheur,
  budget ou horloge. Renvoyer le même numéro avec une date rafraîchie ne le
  rend pas jouable.
- L'arrivée initiale du contrôleur, un changement de session/révision, une
  résurrection et la première trame après pause, invisibilité ou perte de
  fraîcheur établissent une base silencieuse. Les événements déjà présents
  sont consommés ; seul un départ ultérieur peut jouer.
- Ni le snapshot WS, ni le replay d'apparence/pose, ni la réannonce de présence
  Realtime n'incluent de voix en cours.
- Une disparition, un décès, une expiration, un arrêt explicite ou une
  réinitialisation de la scène coupe le canal concerné et invalide son reçu.

Une pose V269 qui conserve ou omet `faceCue` n'a aucune autorité sur la lecture
audio V270. Cela évite de relancer une ancienne intention faciale et évite
aussi de couper un son vivant dès le prochain paquet de pose sans intention.

## Spatialisation et ressources

La distance est tridimensionnelle, en mètres des Isles. Le gain de chaque
canal atteint au plus 0,7 à deux mètres ou moins, puis diminue de manière
quadratique jusqu'au silence à la portée de son type :

| Type | Portée maximale |
| --- | ---: |
| Cliquetis | 20 m |
| Growl | 32 m |
| Rugissement | 80 m |
| Douleur | 40 m |
| Souffle | 10 m |

Ces valeurs sont des réglages de jeu, pas des mesures acoustiques de films.
Le panoramique projette la direction relative sur le vecteur droit de la
caméra `(cos(yaw), 0, -sin(yaw))`, identique à celui du rendu des Isles.
L'altitude participe à la distance. Un acteur directement au-dessus reste
centré en stéréo. Les positions ou orientations non finies coupent la lecture.

Sept pairs au plus sont conservés, avec quatre voix distantes simultanées.
Les canaux déjà possédés et les fabriques asynchrones encore en cours partagent
un plafond total de sept ressources. Un travail orphelin garde sa réservation
jusqu'à sa résolution et sa destruction ; les départs/reconnexions répétés ne
peuvent pas accumuler indéfiniment des fabriques en attente.

Chaque pair possède un canal distinct, sur le bus d'effets du `GameAudio`
existant. Il ne dispose pas d'un `AudioContext` privé, et ne peut ni remplacer
ni arrêter la voix du joueur local. Les mouvements actualisent le gain et le
panoramique du même canal ; le backend lisse ces changements. Sortir de portée
arrête la voix. Rentrer à nouveau dans la portée ne rejoue pas le même départ.

Le canal est normalement créé de manière synchrone. La protection asynchrone
reste couverte : la résolution d'une promesse ne joue jamais elle-même un son.
La prochaine mise à jour vérifie à nouveau l'époque du pair, la pause, la
fraîcheur et la limite de 250 ms. Un décodage ou une préparation trop lente
ne relance donc pas une voix depuis son début. Un départ encore frais transmet
son âge à `cue(..., {offsetSeconds})`. Le reçu effectif garde cet âge, et le
contrôleur coupe au plus tard à la fin annoncée par la source, même si le
matériau sonore local dure plus longtemps.

## Provenance et limites réelles

**Salle WS locale.** Le serveur prend l'identité dans le siège rattaché au
socket. Un champ `id` injecté par le client rend l'enveloppe invalide ; une
session appartenant à un autre siège ne passe pas la validation. Le test
utilise deux vrais sockets et vérifie ces deux refus avant d'accepter un
départ au nom du bon siège.

**Realtime public.** Le canal existant vérifie la présence, la session, la
révision, les séquences et les limites de contenu/cadence. Il ne fournit pas
d'identité d'expéditeur signée par un serveur de jeu. Un membre malveillant
connaissant les métadonnées publiques n'est donc pas cryptographiquement
empêché d'usurper le champ `from` d'un autre membre. Cette extension ne constitue
pas une authentification ou un dispositif antitriche pour ce transport.

**Synchronisation.** Le début est désormais explicite dans le flux source,
mais le passage d'une horloge à l'autre réutilise l'estimation de décalage
V269 établie par les poses reçues. La latence minimale inconnue et la gigue
réseau restent des limites ; il ne s'agit pas d'une synchronisation audio
à l'échantillon près entre machines. En revanche, sur le client observateur,
le visage suit bien le reçu de sa propre lecture audio effective.

**Ressources sonores.** Aucun fichier audio nouveau n'est généré ou téléchargé
par les messages. Les sons restent les créations originales et les
emplacements d'enregistrements déjà prévus dans `YautjaVocalAudio`. La variante
réellement choisie par la source est demandée au récepteur ; les ressources
effectivement disponibles sur ce dernier et son éventuel repli synthétique
restent déterminants. Aucun de ces tests ne démontre une authenticité
franchise « 1:1 ».

**Périmètre acoustique.** Cette étape traite distance, stéréo, état du masque,
réutilisation des canaux et synchronisation faciale. Elle ne modélise pas
l'occlusion par les murs, la propagation entre pièces, la réverbération du
décor ou un chat vocal humain. Le jeu filtre les pairs du lieu courant avant
de les donner au contrôleur.

## Vérification exécutée

```bash
node --test tests/isles-vocal-protocol-v270.test.mjs tests/isles-remote-audio-v270.test.mjs
```

Résultat : **27 tests réussis, zéro échec**.

- Onze tests couvrent parseurs et enveloppes, horloges distinctes, variante et
  durée, cadence et arrêt réservé, révisions d'apparence en attente,
  anti-rejeu, appartenance et sessions, limites mémoire, vrais clients
  Realtime simulés au niveau du service, vrais clients WS locaux et provenance
  de siège sur le vrai relais.
- Seize tests couvrent le contrôleur : reçu transmis par identité, offset,
  position stéréo, altitude et portées, quatre voix/sept pairs, indépendance de
  la voix locale, pause/invisibilité, décès/réapparition, révisions/sessions,
  arrêts hors ordre, fabriques lentes ou rejetées, annulations, budgets communs
  de ressources, disparition, délais source et expiration du reçu.

Les suites existantes de présentation/réseau/Realtime des Isles ont également
été exécutées : **34 tests réussis, zéro échec**. Aucune reconstruction complète,
vérification TypeScript globale ou mesure de performance navigateur n'est
incluse dans ces résultats ciblés. Les contrôles visuels et audio navigateur
de V270 sont rapportés séparément ; les tests Node ne remplacent pas une
écoute artistique ou une mesure dans la scène complète.

## Références de travail

Les contrats locaux d'`AGENTS.md`, de `docs/GAMEDEV_AGENT_GUIDE.md`, du manifest
épinglé et des systèmes voisins ont été consultés. Les deux références
externes sélectionnées, `custom-engines` et `game-feel` au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, n'ont pas été accessibles lors de
la tentative de lecture. Les décisions ci-dessus reposent donc sur les
modules locaux inspectés et les comportements effectivement testés.

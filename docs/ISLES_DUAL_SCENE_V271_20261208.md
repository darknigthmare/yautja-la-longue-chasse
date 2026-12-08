# The Isles — deux scènes complètes, V271

## État final des recettes navigateur

| Recette sur les sources finales | Résultat | Preuve conservée |
| --- | --- | --- |
| Un récepteur complet et un pair protocolaire | **FAIL : 1/13 réussi** ; un échec enregistré, 11 contrôles non atteints | `isles/attempt04/verification.json` |
| Deux scènes complètes | **FAIL : 3/21 réussis** ; attente bloquée au flash camouflé, 17 contrôles suivants non atteints | `isles-multiclient/attempt02/verification.json` |

Les chemins de preuve de ce document sont relatifs à
`production/continuity-20261208-v271/`, sauf mention d'un chemin historique.
Ces résultats partiels ne sont pas un PASS global de The Isles. Les tentatives
précédentes restent archivées avec leurs propres sources.

## But du contrôle

Le banc `scripts/qa-isles-multiclient-v271.mjs` reprend deux pages réellement
montées avec `IslesModeV1`, les deux campagnes équipées distinctes de la fixture
V269 et les ressources publiques natives vérifiées depuis Git. Il conserve la
résolution **1100 × 800**, un facteur de pixels de **1** et le rayon de streaming
par défaut de la scène de production. Aucun pair léger ne remplace la seconde
scène. Les réglages Chromium restent ceux du contrôle V269.

Le transport Realtime utilise un relais Phoenix local ; la seconde partie utilise
le vrai serveur WebSocket local. Ce contrôle ne contacte pas un service Realtime
externe et ne constitue pas un essai à travers Internet.

## Diagnostic historique conservé

Le rapport `production/restoration-v269-20261208/isles-multiclient/report.json`
reste **FAIL**, après sept contrôles réussis. Son diagnostic 06 échoue dès les
premières captures, avant tout changement de vision. Les deux exécutions signalent
un crash du renderer, sans erreur JavaScript ou avertissement WebGL préalable.

Le diagnostic 06 observe un processus enfant disparu, des timeouts audio puis un
message de mailbox GPU. L'ordre des messages ne prouve pas que le son, le shader
de camouflage ou la vision ont causé le crash. Le RSS maximal relevé du processus
disparu est de 660 868 kB ; le journal ne contient ni signal de terminaison exact
ni rapport explicite d'épuisement mémoire. Les corrections de libération des
ressources V270 ne constituent pas une preuve rétrospective de cette cause.

## Ce que V271 ajoute au banc

- Les événements CDP `Target.targetCrashed`, les événements de crash Playwright
  et les pertes/restaurations de contexte WebGL sont consignés.
- Les processus du navigateur de ce banc sont observés par CDP et `/proc`, avec
  RSS, pic RSS, temps CPU et mémoire disponible. Le RSS n'est pas une mesure de
  mémoire GPU et sa somme peut compter des pages partagées plusieurs fois.
- Les voix émises par les commandes publiques sont réellement reçues et jouées
  par l'autre scène ; le reçu de lecture pilote son visage natif.
- Une voix locale et une voix distante sont contrôlées simultanément dans les
  deux scènes, sans remplacer le backend audio.
- Un flash manuel transmis par le réseau doit activer la texture optique du
  chasseur distant déjà camouflé ; une capture de la scène est prise au même
  instant que la télémétrie active. Ce parcours ne remplace pas le contrôle
  séparé des pixels de lentilles du compositeur natif.
- Une vocalisation envoyée pendant la pause ne doit pas repartir après reprise.
  L'attente porte sur la première mise à jour effective du contrôleur audio,
  et pas seulement sur un délai mural.
- Le transport WebSocket local doit lui aussi transmettre une voix réellement
  jouée et associée au visage natif.
- Chaque sortie de scène doit fermer les propriétaires des ressources et de
  l'audio, sans modifier la campagne correspondante.

Les parcours existants restent couverts : équipement et couleurs distincts,
déplacement natif, lentilles, masque retiré, camouflage, vision de l'observateur,
bond chargé, pose périmée, correction d'horloge, départ, reconnexion, séparation
des salles et ancien client visible par son rendu de repli.

## Exécution et preuves

```bash
node scripts/qa-isles-multiclient-v271.mjs
```

La sortie par défaut est
`production/continuity-20261208-v271/isles-multiclient/verification.json`.
`ISLES_MULTICLIENT_REPORT_DIR` permet de conserver une tentative séparée sans
écraser les preuves précédentes. Les sources applicatives et les scripts de
contrôle possèdent leurs empreintes ; une modification pendant l'exécution
interdit d'attribuer le résultat à une source finale différente.

### Résultat de la tentative 01

**FAIL, aucun parcours fonctionnel terminé.** Dans Chromium
`158.0.8127.0`, le renderer du premier joueur a été tué pendant son premier
chargement de scène. Le second joueur était encore dans le hub. Ce résultat ne permet donc
pas d'attribuer l'échec à deux rendus 3D simultanés.

Le diagnostic apporte une précision absente des rapports V269 : le 8 décembre
2026 à `17:06:40.335 UTC`, CDP émet `Target.targetCrashed` avec
`status: "killed"` et `errorCode: 9`, immédiatement après l'événement `page-crash`
Playwright. La terminaison forcée est constatée ; la raison du kill reste
inconnue. Aucun avertissement WebGL ni erreur JavaScript de page n'a été reçu.
Le journal système du navigateur signale un broken pipe audio au même moment ;
ce message ne prouve pas une cause audio.

Les cinq échantillons des processus CDP relèvent un pic de RSS agrégé de
**1 052 092 KiB** et un minimum de mémoire disponible de **1 235 328 KiB**.
Ces échantillons espacés ne mesurent pas un éventuel pic plus court. Les fichiers
`memory.events`, `memory.max` et `memory.current` de cgroup ne sont pas exposés
dans l'environnement ; aucun diagnostic OOM n'est établi.

Le rapport, la capture du second onglet encore au hub et la sortie complète du
navigateur sont conservés dans
`production/continuity-20261208-v271/isles-multiclient/attempt01/`. Aucun réglage
de scène, rayon de streaming, équipement ou résolution n'a été réduit pour
obtenir un PASS. Les contrôles supplémentaires décrits plus haut sont présents
dans le runner mais **n'ont pas été atteints dans cette tentative**. La validation
de deux scènes complètes reste ouverte.

### Contrôle complémentaire : un récepteur complet

Après les dernières corrections applicatives V271, le runner V270 a été exécuté
sans modification avec
`ISLES_VOCAL_REPORT_DIR=production/continuity-20261208-v271/isles`. Ce banc comporte
une scène `IslesModeV1` complète et un pair protocolaire léger, sur relais local.
Il a réussi les trois premières étapes : profil natif équipé exact, vocalisation
réellement reçue et associée au visage, déplacement du panoramique sans
redémarrage de l'âge audio.

**Cette exécution est aussi FAIL.** Le renderer a crashé pendant le démarrage du
quatrième contrôle, avant de valider la voix locale concurrente. Le runner reçoit
`page.waitForFunction: Target crashed` ; il ne collecte pas l'événement CDP du banc
à deux scènes, donc le code de terminaison de cette tentative n'est pas connu.
Aucune erreur JavaScript de page, aucun avertissement et aucune erreur de
ressource native HTTP/serveur n'ont été enregistrés. La fermeture fonctionnelle
de la scène n'a pas été atteinte ; aucun compteur de ressource à zéro n'est
revendiqué pour cette exécution.

Les **702 empreintes de sources** ont été comparées en lecture seule après
l'exécution, sans différence à cet instant. Le bundle applicatif est
`8791bb96070f31134fc34673905d0e398ad87796805c0dee6b0a89da6df69daa`.
Le rapport, les deux captures natives obtenues et le journal sont conservés dans
`production/continuity-20261208-v271/isles/attempt01/`. Le PASS 13/13 historique de
V270 reste lié à ses propres sources ; il n'est pas attribué à cette exécution.

### Reprise après rétablissement de l'environnement

Les reprises suivantes conservent Chromium `158.0.8127.0`, les dépendances, les
ressources natives et la résolution de **1000 × 760** du banc à un récepteur.

| Preuve conservée | Résultat observé | Portée |
| --- | --- | --- |
| `isles/attempt02/verification.json` | **FAIL**, premier contrôle réussi, timeout du premier son distant | Runner V270 inchangé, aucun crash du renderer. Séquence vocale consommée, sans création de canal ni démarrage audio. |
| `isles/admission-diagnostic/verification.json` | **PASS 2/2** | Diagnostic limité du profil et d'une seule émission réelle. Ce résultat n'est pas le parcours de 13 contrôles. |
| `isles/attempt03/verification.json` | **FAIL**, trois contrôles réussis, voix distante arrêtée avant le contrôle de concurrence locale | Nouveau runner V271 avec barrière de mise à jour ; aucune erreur JavaScript, aucun avertissement et aucun crash observés. |

La seconde tentative ne permet pas de désigner une cause rétrospective certaine.
Les compteurs `started`, `channels`, `suppressed`, `expired` et `failures` à zéro,
avec la séquence déjà consommée, orientent vers les chemins de cycle de vie ou
d'admission. Le booléen `ready` pouvait provenir d'une mise à jour antérieure à
la capture ; sa valeur seule ne garantit pas une nouvelle mise à jour achevée.

Le diagnostic ajoute une observation transparente des messages WebSocket, après
leur traitement par le vrai client. Il relève les horloges, la pose, l'instant
de publication et de réception. Il ne réécrit aucun paquet, état ou délai. Son
émission a été admise, avec un âge source d'environ **172,7 ms** au moment de la
réception. Un succès isolé n'annule pas l'échec précédent.

Le nouveau `scripts/qa-isles-vocal-v271.mjs` conserve les 13 contrôles, y compris
les cas négatifs de pause, de mort, de pose périmée et de distance. Pour les
émissions positives, `scripts/qa-isles-admission-coordinator-v271.mjs` attend une
mise à jour réelle achevée **après** la fin de l'étape précédente, récente et
avec un pair prêt ainsi qu'une pose fraîche. Un `BroadcastChannel` réservé au
banc demande alors **une seule** émission par le vrai client du pair. Il n'y a
ni nouvelle tentative automatique, ni rejeu, ni changement des seuils produit.
La demande, la publication et la réception sont consignées ; les deux scripts
figurent dans les empreintes des sources exécutées.

La tentative 03 a réellement démarré trois voix distantes. Lors de son quatrième
contrôle, le pair n'était plus prêt et la voix avait cessé. Cette trace a conduit
à une reproduction déterministe séparée de la réception des poses par lots.

### Correction démontrée de la réception des poses par lots

`scripts/diagnose-isles-presentation-burst-v271.mjs` utilise les vrais stores de
présentation et de voix. Sa preuve **avant correction** est conservée dans
`isles/admission-diagnostic/presentation-burst.json` avec les empreintes de ces
sources. Après établissement de l'horloge, une pose ancienne puis une pose
récente, toutes deux valides et ordonnées, arrivent à **1 ms** d'intervalle. La
limite locale de 25 ms rejetait la seconde pose entière. Le cache restait périmé
malgré le dernier paquet frais reçu ; une vocalisation âgée de seulement 7 ms
était alors consommée sans voix. Cette reproduction démontre le défaut du store,
sans établir qu'il est à lui seul la cause de chaque échec navigateur conservé.

La correction garde **un seul snapshot** par membre et met immédiatement à jour
ce snapshot ainsi que son horloge pour toute pose valide, de séquence et temps
source monotones. L'horloge conserve le temps source : une ancienne pose ou un
baseline retardé ne reçoit pas artificiellement l'heure présente. La cadence de
**25 ms** continue de limiter les nouveaux signaux de visage et de flash ; leurs
séquences sont consommées même quand la cadence refuse leur déclenchement.
L'appartenance, les sessions, les révisions, les bornes, la fraîcheur de **750 ms**
et l'âge maximal de démarrage vocal de **250 ms** restent inchangés.

Le booléen de `presentation()` indique toujours une admission dans la cadence
de publication/signaux. **`false` peut désormais accompagner le remplacement
du snapshot**, et ne signifie donc pas à lui seul que le paquet est invalide.
Le résultat explicite de `receivePresentation()` distingue `accepted` (snapshot
validé et remplacé) de `publishable` (cadence 25 ms admise). Une pose valide
coalescée renvoie `{accepted: true, publishable: false}` ; une pose invalide
renvoie les deux valeurs à `false`. L'ancienne méthode délègue au même reducer,
sans validation ni horloge supplémentaire.
`clock(id)` reflète immédiatement ce remplacement, sans appel intermédiaire à
`view()`. La dernière réception validée (`arrivalAt`) reste distincte de l'ancre
de cadence (`pacedAt`) ; un `now` rétrograde est rejeté aussi entre deux poses
coalescées.

Les cinq nouveaux tests de `tests/isles-presentation-burst-v271.test.mjs`, ajoutés
aux tests historiques de présentation et de protocole vocal, passent **29/29**.
Ils contrôlent notamment l'admission d'une vraie voix après un retour `false`,
sans lecture de vue intermédiaire, l'âge source d'un baseline, les signaux
consommés sans rejeu et les réceptions rétrogrades. Le journal est
`environment-diagnostics/presentation-burst-result-tests.log`. Cette preuve Node
ne remplace pas une nouvelle exécution des parcours navigateur affectés.

### Résultat final du récepteur complet après le gel réseau

La tentative finale du runner V271 est **FAIL : 1 contrôle réussi sur les
13 attendus**, avec un second contrôle enregistré en échec et les 11 suivants
non atteints. Les preuves exactes sont conservées dans `isles/attempt04/` ; le
journal est `environment-diagnostics/isles-final-after-network-fix.log`.

Le profil natif distant équipé est rendu correctement. Une seule demande de
vocalisation est ensuite émise par le coordinateur, suivie d'une seule publication
réelle par le client du pair. La trace de réception mesure un âge source vocal
de **259,4 ms**, supérieur à la limite produit inchangée de **250 ms**. Au même
instant, la pose reste **fraîche, âgée de 313,9 ms**, et le contrôleur audio est
**prêt**. La séquence est consommée sans création de canal ni démarrage audio.
Le timeout du contrôle est donc compatible avec le refus prévu d'un départ
devenu trop ancien ; cette trace ne démontre aucun nouveau défaut applicatif.

Aucun crash, aucune erreur JavaScript, aucun avertissement et aucune erreur de
ressource native HTTP/serveur n'ont été enregistrés. Le banc a servi **122
ressources visuelles natives** et **26 ressources audio** exactes depuis le
commit épinglé. Les **703 empreintes de sources** ont été comparées après
l'exécution, sans différence. Le bundle applicatif est
`891b112d23278bba56b7d09d199fa713b3f9f733574db0022bac48e8f1256475`.

La capture `isles/attempt04/01-native-feral-rest.png` documente le profil rendu ;
`isles/attempt04/failure.png` montre la scène complète à l'échec. Les contrôles
de concurrence, pause, mort, départ, visions, bond et libération finale ne sont
pas revendiqués pour cette tentative, puisqu'ils n'ont pas été atteints. Le
navigateur a ensuite été fermé. Aucune relance identique et aucun allongement du
seuil vocal n'ont été utilisés pour obtenir un succès.

### Résultat final des deux scènes complètes après le gel réseau

La seconde tentative est **FAIL : 3 contrôles réussis sur les 21 attendus**.
Cette fois, les **deux scènes complètes** ont chargé et fonctionné ensemble.
Les trois contrôles enregistrés valident les profils modulaires équipés exacts,
le déplacement avec pose native et orientation relative, puis la visée et le
premier flash manuel transmis au compositeur distant.

Le chasseur distant a ensuite atteint un niveau de camouflage supérieur à
**0,9** ; la capture `07-remote-optical-cloak.png` a été obtenue. La recette a
échoué après **45 secondes** d'attente du second flash manuel, qui devait montrer
simultanément le chasseur encore camouflé, une intensité optique positive et sa
texture optique. Le quatrième contrôle n'est donc pas validé ; les 17 suivants,
notamment les voix simultanées, le bond, la pause, la reconnexion, le parcours WS
et les fermetures de scène, n'ont pas été atteints.

À l'échec, les deux pages sont non pausées et visibles, les deux contrôleurs
distants sont prêts et leurs poses sont encore fraîches (**508,3 ms** et
**180,9 ms**). Les quatre couches natives possèdent leur texture optique, avec
une intensité nulle. Le camouflage du source est revenu à zéro après l'attente.
Les événements de flash ont expiré : `maskFlashAt` vaut `-100` et les dernières
poses ne portent plus de `maskFlash`.

Ces états finaux ne contiennent pas l'historique intermédiaire de la seconde
commande, de sa séquence de flash, de sa publication et de sa consommation.
Ils ne permettent donc pas de départager une commande non admise, un signal
consommé ou perdu, un pulse manqué par le contrôle ou un défaut d'intégration.
**Aucun nouveau défaut applicatif n'est démontré par cette tentative.** Le PASS
du petit banc natif ne remplace pas non plus cette validation réseau manquante.
Aucune relance identique n'a été effectuée.

Le rapport ne relève aucun crash, aucune erreur JavaScript, aucun avertissement
ni erreur de chargement des ressources natives. Les **701 empreintes de sources**
ont été vérifiées après l'exécution, sans différence ; le bundle applicatif est
le même que celui de la tentative finale à un récepteur. Les diagnostics de
processus contiennent **50 échantillons**, un pic de RSS agrégé de
**1 892 904 KiB** et un minimum de mémoire disponible de **4 352 544 KiB**. Ces
mesures décrivent cette exécution ; elles ne certifient ni les octets GPU ni le
débit d'images d'un appareil cible, et ne prouvent pas la cause du kill historique.

Le rapport, les **sept captures fonctionnelles**, les deux captures d'échec et le
journal sont conservés dans `isles-multiclient/attempt02/`. La capture
`01-realtime-classic-observes-feral.png`, inspectée visuellement, montre les deux
chasseurs natifs équipés ensemble. `07-remote-optical-cloak.png` documente le stade
atteint avant l'attente du flash, sans prétendre prouver l'émission des lentilles.
La résolution **1100 × 800**, le facteur de pixels de **1**, le rayon de streaming
par défaut et le contenu des scènes ont été conservés. Le navigateur a été
fermé ; la libération fonctionnelle de tous les propriétaires applicatifs n'a
pas été atteinte et n'est pas revendiquée.

## Limites

Ce banc apporte une preuve de comportement dans Chromium logiciel. Il ne certifie
ni un débit d'images sur des appareils cibles, ni la fidélité artistique 1:1, ni
l'authenticité d'identité du Realtime public. Les voix de repli restent les
synthèses originales provisoires du projet. Les compteurs de ressources décrivent
les propriétaires applicatifs et ne mesurent pas les octets du tas GPU.

# The Isles — chasseurs distants modulaires, V269

## Portée

Cette passe raccorde les autres joueurs au même compositeur natif que le chasseur
local et les partenaires admis. Le monde conserve sa scène Three, sa profondeur,
ses collisions, ses autorités réseau et sa sauvegarde d’expédition indépendante.
Le personnage reste un assemblage 2D natif affiché sur un plan avec test de profondeur.

Les deux transports existants sont couverts : la salle d’archipel par protocole
Realtime/Phoenix et le service WebSocket local de l’île de test. La prop client
`localRoom` permet d’héberger ce second chemin dans un banc d’intégration ; elle
n’est prise en compte qu’en mode `view`, après validation de l’URL loopback existante.
Le menu standard ne reçoit aucune nouvelle destination réseau.

## Rendu partagé

`IslesModeV1` construit le profil cosmétique depuis son instantané équipé. Il ne
transmet ni l’inventaire, ni la campagne, ni les permissions d’équipement. Les règles
du protocole normalisent les identifiants dans les catalogues natifs. Un autre client
n’utilise jamais une URL d’image fournie par le pair.

`islesRemoteHunterV269` transforme la présentation normalisée en
`ModularHunterCanvasFrame`. La position appartient toujours au transport existant.
Le visage, la pose, le masque, l’arme tenue, la visée, les lames, le bond et la quantité
de camouflage sont exclusivement des données de présentation. Les vitesses réseau
sont exprimées en mètres par seconde ; l’adaptateur les convertit en unités du sprite
avec le même facteur 40 que le chasseur local.

Chaque observateur conserve sa propre vision. Le compositeur applique la réponse
spectrale avant l’assemblage de chaque pièce ; le shader Three évite ensuite une
seconde coloration globale du personnage natif. La peau, les dreadlocks, le masque,
l’armure et le canon peuvent donc avoir des réponses différentes. Le masque retiré
par le sujet observé ne désactive pas la vision du spectateur. La boue et la chaleur
réelle de l’équipement passent par des valeurs bornées. L’âge de décès natif part de
la mort observée et se remet à zéro à la reprise.

Les matériaux natifs partagent une seule capture de l’arrière-plan pour la réfraction
optique. Les quantités et profils de camouflage restent propres à chaque chasseur.
Pendant cette capture, les avatars réfractants sont masqués et tous les samplers
de cette capture sont déliés, y compris ceux des avatars visibles non camouflés :
un branchement shader désactivé ne suffit pas à autoriser la lecture du framebuffer
en cours d’écriture. La réfraction est appliquée en vision normale ; les modes
spectraux continuent d’utiliser les signatures des pièces.

## Événements et cycle de vie

Les flashs et expressions reçus possèdent une session et une séquence. Le récepteur
ne rejoue pas un événement de la première présentation, d’un changement de session
ou d’une reconnexion. L’adaptateur fixe une ancre de temps de simulation à la première
observation de chaque événement ; une différence de quelques millisecondes entre
les horloges ne relance donc pas l’animation à chaque image.

Après 750 ms sans présentation fraîche, le personnage garde son apparence mais
revient au repos : mouvement, visée, extension de lames, bond et événements courts
ne se prolongent pas indéfiniment. Le visage distant reçoit une expression visuelle
silencieuse. Aucun canal audio distant n’est créé, et le reçu audio du chasseur local
reste le seul propriétaire de sa synchronisation vocale.

`islesNativePoolV269` possède les peintres non locaux et leurs décodages. La limite
est de neuf : jusqu’à sept autres joueurs du service local à huit places, plus deux
partenaires admis. Le transport Realtime conserve ses six places, donc cinq autres
joueurs. Les décodages retirés comptent encore contre la limite tant que leur promesse
n’est pas terminée. Une nouvelle révision remplace l’ancien peintre ; un résultat
de chargement périmé est détruit et ne peut pas ressusciter une entité partie.

Pour les chasseurs natifs, le départ, le changement de salle et la destruction de la scène libèrent peintre,
texture, géométrie, matériau et ancres de cues. Un ancien client sans présentation
cosmétique conserve sa représentation volumique existante.

## Horloge de salle et terrain

L’heure du monde et le temps de simulation sont maintenant séparés par
`islesWorldClockV269`. Un message de l’aîné ajuste un décalage du monde ; il ne fait
jamais reculer les secondes du terrain, des soins, des voix ou des cooldowns. Le
jour, la météo, les horaires des véhicules et les dangers programmés continuent de
suivre l’heure de la salle. Lors d’un relais d’autorité, le nouvel aîné publie cette
heure mondiale ajustée. La cadence réseau utilise une horloge monotone indépendante.

Le test navigateur de la passe complète historique rejoue un véritable ancien paquet `clock` de l’aîné courant.
Il vérifie le recul de l’heure du monde, l’avancement conservé de la simulation,
l’absence de reprise d’un ancien cue et l’acceptation d’un scan par les commandes
publiques. Cela ferme l’erreur observée « Temps de terrain invalide. » provoquée
auparavant par une correction d’heure en arrière.

## Vérification

Les tests comportementaux spécifiques sont :

```bash
node --experimental-strip-types --test \
  tests/isles-native-pool-v269.test.ts \
  tests/isles-remote-hunter-v269.test.mjs \
  tests/isles-world-clock-v269.test.mjs
```

Ils couvrent les chargements périmés, les départs pendant décodage, les changements
d’apparence, la borne de décodeurs, le repli après échec de chargement, les unités de
vitesse, les ancres de temps, la fraîcheur, les anciens pairs, les changements de
session et l’âge de décès.

Le parcours navigateur utilise deux vrais `IslesModeV1`, deux stockages isolés,
les assets natifs épinglés par empreinte Git et les actions publiques :

```bash
node scripts/qa-isles-multiclient-v269.mjs
```

Le rapport machine, les empreintes des modules effectivement chargés par esbuild,
les ressources servies, les captures de scène et les captures du compositeur installé
sont écrits dans `production/restoration-v269-20261208/isles-multiclient/`.
Le rapport indique son statut final ; une exécution incomplète ou avec erreur n’est
pas une preuve positive. Les avertissements WebGL font échouer le contrôle.

La passe complète historique du 8 décembre 2026 compte **17 contrôles navigateur réussis**,
15 captures, 691 empreintes de modules, 122 ressources natives et 26 ressources audio.
Aucune erreur JavaScript, avertissement WebGL, erreur HTTP native ou modification
de source pendant le parcours n’a été relevée. Empreinte du bundle de cette passe :
`36fdd178001f528f2e6e0a70b06e41802dea234f1dc9235f6a883b464da77a5e`.

Lors du rejeu du paquet d’horloge, l’heure du monde observée est passée de 30,70 s à
1,08 s tandis que la simulation avançait de 19,25 s à 19,50 s. Le scan public a
ensuite été admis. La capture thermique WS contient 879 129 pixels froids bleus,
confirmant que la capture a été faite après l’application du mode. Le service WS
local compte zéro joueur après fermeture des deux sessions.

Les suites unitaires citées ci-dessus comptent **16 cas réussis** : neuf concernant
les peintres et l’adaptation des pairs, sept concernant l’horloge et le terrain.
Le contrôle TypeScript et les suites générales du lot restent des étapes séparées
du rapport navigateur.

Après les corrections d’annotations TypeScript, cette passe complète a été archivée
sous `attempts/01-before-type-fix.json`. Trois relances destinées à renouveler les
empreintes des sources ont ensuite subi un arrêt du renderer Chromium, après
respectivement trois, un et trois contrôles réussis. Les rapports sont conservés sous
`attempts/02-renderer-crash.json`, `attempts/03-renderer-crash.json` et
`attempts/04-renderer-crash.json`. Le `report.json` courant porte donc **FAIL** ;
ces relances ne sont pas présentées comme de nouvelles passes réussies.

Le bundle JavaScript des trois relances est strictement identique à celui de la
passe complète : les modifications de typage n’ont pas changé son empreinte ci-dessus.
Aucune erreur JavaScript ni aucun avertissement WebGL n’a précédé les arrêts dans les
journaux collectés. Le troisième essai a mesuré un pic RSS agrégé de 1 774,65 MiB
pour les processus Chromium. Les compteurs cgroup/OOM ne sont pas exposés dans cet
environnement ; ces mesures ne permettent pas d’attribuer avec certitude la cause
à la mémoire ou au pilote. La télémétrie est conservée dans
`attempts/04-process-memory.jsonl`. Les répétitions ont été arrêtées après ce troisième
échec, sans modification de l’application, des tests ou des scripts.

Le relais `qa-isles-realtime-relay-v269` transporte seulement les messages Phoenix
entre les deux pages. Les clients de production effectuent les validations. Aucun
service Realtime extérieur ni aucune salle utilisateur ne sont contactés. Le parcours
WS utilise le vrai service `serve-isles-room-v1`, avec ses règles de déplacement.

Les profils sont des campagnes de test équipées avant le démarrage. Un placement
documenté rapproche les chasseurs dans l’archipel pour la lecture visuelle ; il ne
produit aucun effet de masque, de voix, de vision ou de bond. Le bond chargé est
testé par Realtime ; les limites de vitesse historiques du service WS local restent
en vigueur. Les preuves historiques V268 ne sont pas réécrites.

Cette vérification démontre le comportement technique sur Chromium logiciel. Elle
ne constitue ni une mesure des performances sur les appareils cibles, ni une revue
artistique humaine, ni une certification de fidélité 1:1 à la franchise.


Une quatrième relance a ensuite été autorisée dans une condition différente : le
checkout a été déplacé du tmpfs vers le stockage de travail, et la mémoire disponible
avait augmenté. La commande, les scénarios, les paramètres Chromium et les fichiers
applicatifs sont restés inchangés. Cette passe a réussi sept contrôles et produit
13 captures avant un nouvel arrêt du renderer au début du contrôle de l’horloge.
Le rapport est conservé dans `attempts/05-renderer-crash-after-relocation.json`.
La télémétrie `attempts/05-memory-relocated.jsonl` relève 3 533,70 MiB disponibles
au départ, un minimum de 1 044,24 MiB pendant le parcours et un pic RSS Chromium
agrégé de 1 925,54 MiB. Aucun message d’erreur JavaScript ni avertissement WebGL
n’a été collecté ; l’absence de compteurs OOM empêche toujours une attribution
certaine de la cause. Cette série de relances a ensuite été arrêtée.

Les 691 empreintes de fichiers source de cette dernière relance sont identiques
à celles de la tentative précédente. Après le changement de chemin du checkout,
l’empreinte du bundle émis est
`8a5df5cbb052919e6390b0cfbface5610dc9c3293145c9a561f9ee248196cc2e` ; ce dernier
bundle n’est donc pas présenté comme identique octet par octet au bundle de la passe
complète historique. Le rapport courant reste **FAIL**. Les captures ayant été
écrites en place par le runner, leurs empreintes doivent être vérifiées dans les
rapports d’essais correspondants, sans les attribuer toutes à la passe historique.

Un dernier essai de diagnostic, avec `DEBUG=pw:browser`, est conservé séparément
dans `diagnostic-06/`. Il s'arrête après un contrôle et deux captures normales,
avant la première activation spectrale. Les timeouts audio précèdent la perte
d'un enfant Chromium ; l'avertissement de mailbox graphique absent arrive après.
Il n'y a pas de message FATAL/OOM, de signal du renderer ou de rapport crashpad
exploitable. Le statut de sortie normal du navigateur parent provient du nettoyage
du banc et ne décrit pas l'enfant perdu. Ce diagnostic ne démontre aucune cause
certaine. Il ne remplace ni le rapport courant interrompu ni la passe historique.

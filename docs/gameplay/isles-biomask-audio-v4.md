# The Isles — bruitages physiques distants du biomask V4

## Résultat et provenance

Les deux transports de The Isles peuvent transmettre les événements sonores
physiques du biomask à leurs observateurs. L'hôte publie les événements que le
réducteur V1 vient réellement de produire. L'interpolation du geste V3 ne
produit aucun bruitage : elle reste une projection visuelle des échantillons
confirmés.

Les sons réutilisent les recettes synthétiques originales de
`BIOMASK_SFX_SYNTH_V1`. La lecture distante passe par `GameSceneAudio`, sur le
bus effets du `GameAudio` de l'observateur : mêmes contrôles de volume,
silence, pause et cycle de vie, avec le panoramique stéréo existant. Aucun
fichier audio n'est ajouté, aucune URL sonore n'est acceptée et aucun second
`AudioContext` n'est créé pour ce flux. La synthèse spatiale conserve les
enveloppes du canal de scène ; il ne s'agit pas de reproduire un fichier ou
une bande-son de film à l'identique.

La référence de méthode est le guide
[game-feel, révision 19d93f97…](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md),
consulté pour ses principes d'événements discrets, d'effets transitoires et
de séparation avec la simulation. Les règles de variante viennent du
profil biomask V1 déjà présent dans le projet, pas d'une généralisation à
tous les Yautja.

## Sons publics et sons du porteur

| Événement physique V1 | Son partagé | Origine |
| --- | --- | --- |
| `seal-release` | `mask-unlatch` | Ancre du masque sur le rig natif. |
| `air-release` | `mask-air-release` | Même ancre, uniquement pour les profils possédant effectivement des raccords. |
| `detach` | `mask-handle` | Ancre du masque au détachement. |
| `stow` | `mask-handle` | Ancre de rangement au bassin. |
| `attach` | `mask-seat` | Ancre du masque au verrouillage. |
| `connect` | `mask-connect` | Raccord mécanique au masque. |
| `ground-impact` | `mask-ground` | Point de contact fixe de l'événement. |
| `pickup` | `mask-handle` | Point de prise réel au sol. |
| `impact` | `mask-damage` | Choc contre la coque portée. |
| `boot` | Aucun son distant | Calibration/retour du HUD réservé au porteur. |
| `failure` | Aucun son distant | Alarme interne réservée au porteur ; le choc de coque reste public par `impact`. |
| `interrupted` | Annulation | Coupe les sons en cours avant les éventuels bruits physiques de rangement ou de chute. |

Le profil Feral ne possède pas de fuite d'air. Les identifiants standard
inconnus n'en acquièrent pas une automatiquement. Le filtre est appliqué à
la construction, au parsing réseau et avant la lecture.

Les nouveaux événements de dégâts contre un objet au sol dans HuntCanvas
V4 ne sont pas ajoutés implicitement à ce flux. Leur éventuelle intégration
aux Îles devra passer par un producteur physique explicite et sa propre
validation.

## Intégration de l'hôte

`islesBiomaskSfxEventV4(session, events, currentActor, options)` reçoit les
événements du résultat courant, avec la session de la pièce et l'acteur
réel du contact. Il renvoie un lot public, une annulation ou `null`. Il ne
modifie ni la pièce, ni l'inventaire, ni la santé, ni l'apparence.

L'hôte lui fournit `paused`, `hidden`, le contact `groundAt`, l'apparence et
la frame native. La hauteur du son porté est calculée depuis
`maskCenter`, ou le bassin pour le rangement, à 160 pixels par mètre. Les
repères du compositeur sont conservés : pied canvas à 436, translation 70
depuis la racine du rig à 366. Un rig explicite et le retarget des variantes
utilisateur sont pris en compte. Les x/z portés sont ceux du propriétaire
actuel ; ce sont des émetteurs de billboard, sans prétention de géométrie
acoustique anatomique exacte.

Un impact ou une prise au sol utilise les x/y de l'événement V1 convertis
en x/z. L'élévation du registre est utilisable seulement si son point
correspond encore exactement à cet événement. Lorsque le pas termine une
récupération et efface le contact conservé, `groundAt` fournit l'élévation
réelle. Une élévation inconnue supprime ce son au lieu de l'inventer.

Les clients exposent `sendBiomaskSfx(event)` et `biomaskSfx(id, now)`. Le
dispatcher reçoit la même liste de pairs visibles que les voix distantes,
le monde courant et la position/orientation de l'observateur. Il utilise
`audio.createSceneAudio()` pour chaque son court effectivement accepté.

Le changement de visibilité, la pause et la fermeture appellent le stop
réseau et la suspension/disposition locale. Un résultat physique contenant
`interrupted` envoie le stop avant son éventuel nouveau lot. Un état
physique `paused:true` envoie également son stop avant le throttle de 75 ms
du flux V3. Les commandes de son refusées ne sont jamais mises en attente.

## Contrat réseau additif

Le message `biomask-sfx` est distinct des paquets `presentation`, `biomask`
et `vocal`. Les anciens formats de présentation et d'état restent inchangés.

```ts
type IslesBiomaskSfxPacketV4 = {
  v: 1;
  session: string;
  revision: number;
  seq: number;
  t: number; // horloge monotone du propriétaire, en secondes
} & (
  | {
      action: "events";
      maskId: string;
      world: string;
      events: {
        type: IslesBiomaskWorldEventTypeV4;
        position: {x: number; y: number; z: number};
      }[];
    }
  | {action: "stop"}
);
```

Les champs sont fermés, avec au plus 4 événements uniques et 1 536 octets. Les
identifiants, coordonnées, types et nombres sont bornés. Les accesseurs,
chemins de fichier, URL, données audio, identifiants de victime, champs de
replay et sons internes sont refusés.

Le récepteur exige l'appartenance actuelle au salon, la session et la
révision de présentation déjà admises, ainsi que l'identité exacte du
masque. Un état physique confirmé et récent doit autoriser ce masque et
ce terrain. La pause de cet état est lue directement à la réception,
jamais depuis la phase visuelle retardée.

Le relais WebSocket rattache l'événement au siège de la connexion. Un
stop n'a aucun champ permettant de désigner une autre cible. Le Realtime
conserve ses protections coopératives de présence/session/révision ; cela
ne devient pas une attestation cryptographique de chaque action physique
par un serveur de combat. Aucune commande de réparation, de récupération
ou d'écriture dans la progression n'existe dans le flux sonore.

## Temps, coupures et limites

Le temps de départ est converti une fois grâce à l'horloge de présentation
existante. Les séquences déjà consommées, les temps régressifs, les
événements antérieurs à l'admission du pair, les événements âgés de plus
de 250 ms et ceux situés à plus de 50 ms dans le futur sont refusés. Une
séquence nouvelle refusée est consommée : un déverrouillage audio, un
changement de pièce ou une meilleure réception ultérieure ne peuvent la
réparer en bruitage jouable.

Le son accepté saute sa portion déjà écoulée. Un clic court dont la durée
est entièrement passée est perdu, même s'il reste dans la fenêtre réseau.
Le souffle le plus long dure 340 ms. Les sons gardent leur point d'émission
pendant ce bref intervalle ; la chute ne suit donc pas un propriétaire qui
s'éloigne. Le panoramique est recalculé avec l'observateur.

L'arrivée d'un pair, le retour après pause/onglet caché, le changement de
session, de terrain ou d'apparence établissent une base silencieuse. Les
états de reconnexion et les annonces de présence ne contiennent aucun
historique audio. Le relais peut conserver au plus un lot en attente par
siège pour publier sa pose et son état physique préalables ; son audience
est figée aux sièges déjà présents, et son âge reste limité. Ce lot n'entre
jamais dans le replay envoyé à un arrivant.

La cadence est bornée à 12 lots/seconde, rafale initiale 6, avec une place
réservée au stop du propriétaire. La restitution admet au plus 7 pairs et 4 sons
simultanés. Un nouveau lot valide ne coupe pas automatiquement un souffle
déjà en cours ; les sons expirent à leur propre échéance. Le plafond ou une
inaudibilité à distance peuvent supprimer un son, qui ne sera pas rejoué
lorsque le budget se libère ou que l'observateur se rapproche.

L'atténuation reprend les helpers audio des Îles : plein niveau jusqu'à 2 m,
décroissance quadratique vers une portée de 8 à 20 m selon l'événement,
gain spatial maximal 0,7 avant le mix effets. Ce sont des réglages de jeu,
sans mesure d'acoustique de film, simulation d'occlusion ou réverbération
nouvellement ajoutée.

## Vérification

La suite `tests/isles-biomask-sfx-v4.test.mjs` a passé 18 cas sur les sources
initiales stabilisées V4. Elle comprend des commandes et pas de cycle
réels, deux clients WebSocket de production avec le relais réel, deux
clients Realtime de production sur un transport Phoenix déterministe,
la file bornée du relais, la restitution et le véritable `GameSceneAudio`
contre un graphe Web Audio enregistreur.

Elle vérifie notamment les sons internes exclus, Feral sans souffle,
l'identité, les sessions, l'ancien paquet, la pause avant throttle,
l'arrivée tardive, le chevauchement souffle–clic, le silence après stop,
la spatialisation, le point de chute et le routage vers le bus effets.
Cette preuve ne prétend pas faire tourner un service Supabase hébergé ni
mesurer la perception sonore sur des haut-parleurs.

Commande réellement exécutée :

```sh
GOMAXPROCS=1 GOMEMLIMIT=128MiB node --max-old-space-size=512 \
  --test --test-concurrency=1 tests/isles-biomask-sfx-v4.test.mjs
```

Le lint des 3 nouveaux modules, des 3 modules de transport, du service et de la
suite passe sans diagnostic. Les logs bruts sont conservés dans
`production/biomask-lifecycle-v4/audio/`.

Les 56 régressions existantes liées aux transports modifiés ont ensuite
passé ensemble : réplication physique V3 (9), protocole vocal V270 (11),
regroupement des paquets du relais V271 (13), salon V1 (7) et restitution
audio distante V270 (16). L'exécution séquentielle a terminé avec le code 0
en 8,24 secondes. Les empreintes des entrées listées sont identiques avant et
après le contrôle ; le journal complet et les métadonnées du processus
sont dans `network-regressions.log` et `network-regressions-process.json`.
Avec les 18 cas nouveaux, cela représente 74 cas exécutés, sans compter
les suites menées séparément par les autres intervenants.

```sh
GOMAXPROCS=1 GOMEMLIMIT=128MiB node --max-old-space-size=512 \
  --test --test-concurrency=1 \
  tests/isles-biomask-network-v3.test.mjs \
  tests/isles-vocal-protocol-v270.test.mjs \
  tests/isles-room-coalescing-v271.test.mjs \
  tests/isles-room-v1.test.mjs \
  tests/isles-remote-audio-v270.test.mjs
```

Le parcours navigateur V4 du véritable hôte est une preuve distincte. Ses
résultats, empreintes et limites doivent être lus dans le rapport V4
correspondant, sans réétiqueter les rapports historiques V3. Le chemin V4
du runner est activé avec `ISLES_BIOMASK_AUDIO_V4=1` : propriétaire Node
réel, observateur IslesMode Chromium réel, synthèse et sources Web Audio
natives instrumentées sans substitution.

# V275 — voix déportées des pièges et captures Congo

Suite intégrée au chantier : [V278 — obstruction sonore actualisée pendant la lecture](reprise-vocalisations-phg-v278-20261210.md).
Le présent document conserve le contrat et les preuves historiques de V275.

## Contrat livré

`app/game/systems/mimicryAudioV275.ts` consomme les événements `audio` émis par
`stepMimicryTrapV275`. Chaque piège audible possède un canal exclusivement dédié
sur le bus d'effets du `GameAudio` existant. Les positions utilisées sont celles
des dispositifs, avec distance, panoramique et atténuation par les obstacles
natifs `AiOccluder`.

Le contrôleur utilise les deux factories déjà disponibles :

```ts
const trapAudio = createMimicryAudioV275({
  createSceneAudio: () => gameAudio.createSceneAudio(),
  createYautjaVocalAudio: () => gameAudio.createYautjaVocalChannel(),
});

const frame = {
  elapsedSeconds,
  listener: { x: hunterCenterX, y: hunterCenterY },
  sources: traps.map(trap => ({ id: trap.id, x: trap.x, y: trap.y })),
  obstacles: intactCovers, // {x,y,width,height,protection}
  alive: hunterHealth > 0,
  paused,
  hidden: document.hidden,
};
trapAudio.update(frame);
for (const event of freshTrapAudioEvents) trapAudio.play(event, frame);
// Appeler update à chaque frame ; stop à la suspension ; dispose à l'unmount.
```

Les `sources` sont facultatives. Sans cette liste, le son conserve la position
de son émission. Avec une liste, le canal suit le dispositif, notamment son
ancrage sur un corps mobile ; l'absence de son identifiant coupe le canal.
Une liste vide coupe tous les canaux.

`play` retourne un booléen de démarrage effectif ; `stats` expose les compteurs
de ressources et de suppression. Aucun reçu vocal n'est renvoyé au visage du
chasseur et aucun événement n'est ajouté au `onSound` local. Le masque porté
par le joueur ne modifie pas le haut-parleur du piège.

## Captures et provenance

`mimicryCapturedGoalsV275(earthViewV171.field)` lit uniquement le contrat
`T-CT-07A` dans `active`, `last` et `archives["T-CT-07A"]`. Il renvoie une liste
unique ordonnée de `radios-a` et `radios-b`. Il ne modifie pas le journal et
aucune complétion d'un autre contrat ne déverrouille une voix Congo.

| Voix | Capture nécessaire | Slot d'inventaire | Durée du fichier MP3 |
| --- | --- | --- | --- |
| La relève | `radios-a` | `mimicry-congo-releve` | 4,704 s |
| La pirogue | `radios-b` | `mimicry-congo-pirogue` | 3,888 s |
| Le guetteur | `radios-b` | `mimicry-congo-guetteur` | 4,080 s |

Les fichiers `public/audio/sfx/mimicry-congo-{id}/{id}-voix.mp3` sont des copies
exactes des fichiers natifs `public/game/interface/v212/terre-voix/{id}-voix.mp3`
du commit `290284a2580baf1058cb027208977b5da9cd9639`. Les blobs Git des trois
sources ont été vérifiés après récupération. Ce sont les enregistrements déjà
présents dans le projet ; aucune voix de film supplémentaire n'a été créée ou
importée pour ce changement.

La durée de huit secondes du registre de pièges est une fenêtre de simulation,
pas une mesure des prises. Le MP3 termine naturellement après sa durée réelle.
Le canal inutilisé est ensuite libéré au plus tard à la fin de cette fenêtre.

Le type `MimicryRecordingIdV275` figure dans `expectedAudioSlots` du générateur
de manifeste. Les préchargements ciblés de `GameAudio.preloadSfx` acceptent ce
type. Le déverrouillage audio existant précharge déjà les effets déclarés.

## Continuité et cycle de vie

Un couple identifiant de dispositif/série n'est joué qu'une fois. Les émissions
inaudibles, suspendues ou dont le fichier n'est pas encore chargé sont également
consommées : leur arrivée à portée ou le déverrouillage ultérieur de l'audio ne
rejoue pas un ancien son. La simulation fournit uniquement les émissions fraîches
du tick courant ; le contrôleur ne parcourt pas les checkpoints pour inventer
des événements.

Pause, décès, page masquée, recul ou invalidité de l'horloge, retrait du piège et
sortie de portée arrêtent le son et détruisent le canal possédé. L'arrêt explicite
conserve les séries consommées. `dispose` libère tout et interdit les émissions
suivantes. Le nombre de canaux simultanés est plafonné à douze. Le registre de
dispositifs consommés est borné à 4 096 pour la durée de vie du contrôleur ; il
n'évince jamais une ancienne série susceptible d'être rejouée.

Le gain et le panoramique sont actualisés pendant la lecture. L'obstruction
utilise les intersections de couverture existantes et module aussi le gain à
chaque frame. Pour les MP3, le filtre passe-bas est choisi au départ de la prise.
La création et les paramètres du contexte audio global restent gérés par
`GameAudio`.

## Vérification

### Transmission aux hôtes imbriqués

`HuntFieldAudioProviderV275`, placé autour du rendu principal de `GameSession`
dans `GameClient.tsx`, transmet les factories du `audioRef` existant et les
captures normalisées. Les chasses imbriquées Badlands, Réserve, abordage et
autres hôtes descendants obtiennent ces services par `useHuntFieldAudioV275`
lorsqu'elles ne fournissent pas déjà leurs propres props. Le provider ne crée
aucun moteur ni contexte audio et ne possède aucun canal de lecture.

La valeur du contexte est mémorisée sur les deux factories et la clé canonique
des captures `radios-a` / `radios-b`. Un nouveau tableau contenant les mêmes
captures ne réveille pas les consommateurs mémorisés. Les captures restent
gelées pour la chasse active par le raccordement existant de `HuntCanvas`.

Deux vérifications supplémentaires passent : composant React monté dans
Chromium (stabilité, factories communes, changement du propriétaire audio,
isolation des providers et absence d'allocation avant événement), puis analyse
de l'arbre réel `GameSession` vérifiant la couverture des hôtes de chasse.
Le test navigateur est explicitement omis sur un environnement sans Chromium ;
`CHROMIUM_PATH` permet de fournir son exécutable. Il a été exécuté ici, sans
omission. Cette recette du contexte n'est pas une traversée interactive de
chaque mode de chasse.

### Contrôleur et fichiers

- 16 tests comportementaux nouveaux : canaux déportés, captures, copies exactes,
  position mobile, obstacles, séries, pauses, décès, sortie de portée,
  indisponibilité, expiration, erreurs, limite de canaux, nettoyage et journal.
- 44/44 tests passent avec les suites existantes `audio-manifest`, `audio-files`
  et `sound-lifecycle`.
- TypeScript strict ciblé passe avec les options du projet, notamment
  `--jsx react-jsx` et `--moduleResolution bundler`.
- ESLint des fichiers modifiés et `git diff --check` passent.
- `ffprobe` décode les trois fichiers : MP3 mono, 24 kHz. Les empreintes des
  copies correspondent aux trois blobs natifs attendus.
- Le manifeste conserve intégralement ses 78 entrées antérieures et ses
  38 sources. Il comporte maintenant 81 entrées et 41 sources.

Le manifeste a été fusionné à partir de ses entrées existantes et des trois
nouveaux dossiers, sans régénération destructive sur le checkout sparse.
Le rapport machine est dans
`production/phg-mimicry-arsenal-20261209/audio/verification.json`.

Ces contrôles vérifient le contrôleur audio, les fichiers et leurs contrats.
La recette visuelle et interactive de placement/déclenchement appartient au
raccordement `HuntCanvas`/`GameClient` du même lot. Aucune mesure perceptive de
mixage ni équivalence acoustique à une scène de film n'est déduite des tests.

# Restauration visage, lentilles, camouflage et vocalisations — 8 décembre 2026

## Base et objet

Reconstruction sur `724eb64e0c5a7c599b137a4f3057201c80e282df` (PR 267), après perte du chantier local précédent. Le commit local ancien `81afcff1`, ses captures et son WAV ne servent **pas** de preuves de cette reconstruction. Les rapports du dossier `production/facial-performance-20261208/` sont de nouvelles exécutions, associées à leurs propres empreintes.

Le chantier est intégré au moteur existant Canvas 2D et au mix `GameAudio`. Aucun PNG d'origine, fichier sonore d'origine, identifiant d'équipement, coût d'action, collision ou progression n'est remplacé par ce travail.

## Visage modulaire

`facialPerformanceV267.ts` définit sept intentions : repos, observation, clignement, cliquetis, growl, rugissement et douleur. Les quatre familles de têtes V62 gardent leurs propres ancrages. Young et Huntress utilisent la famille anatomique Classic déjà prévue par le moteur ; cela ne signifie pas six têtes originales distinctes.

Les ancrages ont été repris sur les images natives, vues de trois quarts : les anciens points génériques à 35–65 % de largeur ne correspondaient pas aux yeux réellement peints. Les canaux indépendants comprennent les deux paupières, le déplacement du regard, le front, la tension du haut du visage, la mâchoire, la gorge et quatre mandibules. L'écartement n'est pas appliqué comme une rotation unique de toute la bouche.

`facialCanvasV267.ts` déforme une surface continue par triangles. Il n'efface plus quatre trapèzes dans le raster pour recoller des pièces tournées : cette méthode créait des trous. Les sommets voisins partagent les mêmes positions et les clips sont légèrement étendus selon la normale des arêtes. Les limites du crop restent fixes. Deux petits Canvas sont réutilisés par source au lieu de créer un Canvas pour chaque image.

Les pigments et décals précèdent la déformation. `hunterFaceDecorations.ts` incorpore aussi les motifs de peau et les marques dans la même surface. `HunterFaceLayer.tsx` applique ce chemin dans `HunterRigPreview`, avec arrêt du travail de peinture lorsque la surface n'est pas visible. Le personnage porte donc ses motifs sur le visage animé, sans seconde couche statique flottante.

Un masque opaque n'est pas déformé comme de la peau. Le biomask osseux Feral laisse sa bouche libre. Les crops V62 sont calibrés ; un personnage utilisateur sans correspondance anatomique ou une tête `legacy-clan` ne reçoit pas des ancrages arbitraires. Leur identité visuelle est conservée. Une calibration propre à chaque nouvelle tête reste nécessaire avant de déclarer ce contenu animé fidèlement.

## Lentilles des biomasks

`hunterMaskEyes.ts` contient 25 contours conservateurs pour les 13 biomasks natifs à optique, mesurés dans les PNG 1254 × 1254. Chopper utilise une visière continue. Feral ne reçoit pas de fausses lentilles. Un identifiant inconnu ne reçoit pas de points lumineux par défaut.

Les contours suivent le placement du masque et la transformation de l'os de tête. Le renderer vérifie l'identité de la source lorsque celle-ci est fournie. Cela évite d'appliquer les lentilles Jungle à un autre crop utilisant accidentellement le même identifiant logique.

Le flash est attaché à l'événement réel : mise du masque, scan effectivement lancé, commande manuelle. L'état de visée peut maintenir un niveau discret. Le délai minimum de relance est de 180 ms. La préférence de réduction borne l'intensité à 0,28 et supprime le halo. La couleur vient du canal `lightsV146.lenses`, distinct des trois ports de visée laser et des yeux biologiques.

## Camouflage

Quatre profils sont explicitement disponibles :

| Profil | Principe retenu pour le jeu | Origine de la référence |
| --- | --- | --- |
| `classic-1987` | Propagation concentrique et réfraction par bandes | Joel Hynek, camouflage optique de Predator |
| `surface-2010` | Onde et déformation de surface avec fond réfracté | Hybride, approche 2½D de Predators |
| `upgrade-2018` | Propagation par cellules déterministes | Traitement de l'Upgrade dans The Predator |
| `feral-2022` | Membrane de surface et liseré rouge atténué | Traitement Feral dans Prey |

Le profil géométrique n'est plus attribué automatiquement au Fugitive : les sources distinguent son traitement de celui de l'Upgrade. Un choix manuel reste possible dans la personnalisation.

`hunterCloakCanvas.ts` capture la scène déjà dessinée, peint la silhouette réelle et réfracte le fond à travers son alpha. La tête, les membres, les armes et accessoires appartiennent à cette silhouette fournie par le renderer natif. Il n'y a pas de rectangle transparent plaqué devant le personnage. Le compositeur ne lit pas les pixels CPU à chaque image.

Les cinq surfaces de travail sont réutilisées, avec une dimension maximale de 1024 pixels. Les rectangles de couverture sont disjoints et entiers. Les coordonnées de propagation restent liées au personnage entier, même lorsqu'il sort partiellement de l'écran. Les buffers sont liés au Canvas destinataire via une WeakMap.

Une inversion rapide conserve la quantité de camouflage déjà visible. Les ruptures manuelle, par dommage, par eau ou par épuisement d'énergie ont des durées et intensités distinctes. Les réglages de réduction de mouvement suppriment la réfraction oscillante et le liseré animé. Ces effets sont cosmétiques : le système d'invisibilité gameplay conserve ses règles.

## Vocalisations et synchronisation

`YautjaVocalAudio` étend le canal de scène possédé par `GameAudio`. Il utilise donc le même AudioContext et les mêmes volumes/états de pause que les autres SFX. Une scène dispose de son propre canal ; elle ne coupe pas les sons d'une autre scène en changeant d'expression.

Cinq familles de sons existent : cliquetis, growl, rugissement, douleur et respiration. La douleur a priorité sur le rugissement, puis le growl, les cliquetis et la respiration. Les relances trop proches sont refusées. Une demande refusée restaure l'expression déjà audible, au lieu d'animer une nouvelle bouche sur l'ancien son.

Une réception de lecture contient une horloge audio, une durée et la provenance (`synth` ou `recording`). Le visage suit cette horloge. Une simulation qui plafonne le delta de trame à 50 ms ne ralentit donc pas artificiellement les mandibules lorsque le son continue en temps réel. Pause, perte de focus, changement de scène, préemption et destruction du moteur invalident la réception et arrêtent les sources, y compris les clics programmés dans le futur.

Quinze emplacements de prises optionnelles sont définis : trois pour chacune des cinq familles. `build-audio-manifest.mjs` les inventorie à partir du type `YautjaVocalRecordingId` distinct des événements gameplay. Aucune URL ni prise de film n'est inventée. Une prise réellement décodée par le catalogue du projet peut remplacer la synthèse. Son enveloppe est conservée, avec seulement des bords très courts contre les clics numériques. Un biomask fermé applique un filtrage plus sombre ; le biomask Feral ouvert n'est pas traité comme une coque étanche.

La synthèse livrée est originale et provisoire. Elle utilise des impulsions bruitées, des couches voisées et des résonances filtrées. Le WAV d'audition de 12,05 secondes présent dans le rapport est rendu par le vrai `OfflineAudioContext` à partir de ces fonctions de production, et non par un générateur sonore externe. Il n'est pas annoncé comme la voix 1:1 d'un film. Le format PCM et les niveaux ont été inspectés ; l'écoute artistique reste à faire.

## Persistance et scènes

Seules les préférences `appearance.effectsV267` sont persistées : profil de camouflage, flashes automatiques et intensité. La normalisation élimine les champs inconnus, répare les valeurs invalides et borne les intensités. Une sauvegarde ancienne sans ce champ conserve sa forme. Les tenues enregistrées transportent la préférence avec l'apparence.

Les timestamps de flash, le cue facial actif, la progression de transition et la réception audio vivent dans `huntFacePerformance.ts`, par identité d'objet. Ils ne sont jamais ajoutés à `PlayerState` ni aux checkpoints de chasse. Une reprise ne rejoue donc pas un ancien rugissement ou flash.

La factory vocale est propagée depuis `GameClient` vers la chasse, Warp et les quatre wrappers de l'action de guerre ; le Dev utilise son propriétaire audio existant. The Isles partage les mêmes contrats de cue et de profil, via son intégration dédiée.

## Atelier et preuves

`/dev/face-fx` permet de choisir famille, intention, biomask, couleur de lentilles, camouflage et cause de rupture. Il possède une pause, une avance image par image, un ralenti muet et des repères anatomiques. Il ne modifie aucune campagne.

Commandes ciblées :

```sh
node --experimental-strip-types --test tests/yautja-face-stealth-audio-v267.test.mjs tests/yautja-face-restoration.test.mjs tests/yautja-vocal-restoration.test.mjs tests/scene-audio.test.mjs tests/sound-lifecycle.test.mjs tests/audio-manifest.test.mjs tests/audio-files.test.mjs
CHROMIUM_PATH=/tmp/chromium node scripts/qa-yautja-face-restoration.mjs
```

La suite pure contrôle les bornes, la continuité et le sens des triangles, les ancrages, les flashs, les inversions et la non-sérialisation. Les tests de graphe audio contrôlent priorité, relance, arrêt, filtrage, prises réellement disponibles et conservation d'enveloppe. Les vérifications navigateur rendent les sources natives, mesurent l'alpha intérieur du maillage, déclenchent les contrôles de l'atelier, vérifient le format mobile, produisent une planche de lentilles et une audition.

Le rapport navigateur contient l'empreinte du bundle réellement exécuté, les empreintes des fichiers lus au moment de sa construction et les SHA-256 des ressources natives servies depuis les blobs Git. Un changement ultérieur de source n'est pas automatiquement couvert par un rapport plus ancien.

### Résultats effectivement obtenus

- **62 tests Node réussis**, aucun échec ni test sauté ; sortie conservée dans `production/facial-performance-20261208/review/node-tests.txt`.
- **10 scénarios Chromium réussis**, aucune erreur JavaScript, 18 images natives et 25 ressources audio servies depuis les blobs du commit de base. Bundle exécuté : `ac3c5ec97f40b3d36fcf7e28510dcda70575f5d6b2bad3c170f855497c3159a7`.
- Le probe opaque mesure un alpha intérieur égal à 255 pour les quatre familles, avec rugissement, clignement et douleur. Il vérifie la continuité du maillage ; il ne valide pas les textures artistiques.
- Les sept contrôles d'expression, la pause, le pas d'une image, les quatre profils de camouflage avec inversion, la bouche ouverte Feral, la normalisation des préférences et la largeur mobile de 390 pixels ont été exercés dans le laboratoire réel.
- Cinq captures inspectées : Feral ouvert, 13 biomasks avec 25 contours lumineux, membrane de camouflage, laboratoire mobile et surface DOM verte avec motifs déformés. Le rendu DOM conserve la résolution du rig 256 × 384 ; un agrandissement important montre cette limite.
- WAV original mono PCM 16 bits, 48 kHz, 578 402 échantillons, 12,05004 s ; aucun échantillon écrêté. Les cinq intentions et deux versions à masque fermé sont repérées dans `audio-capture.json`. L'analyse de niveaux ne remplace pas une écoute humaine.

La recette finale a été rejouée après le passage des deux buffers du maillage à `willReadFrequently:true`, afin d’éviter des attentes GPU lorsque le filtre spectral lit ces Canvas animés. Le maillage et ses 800 triangles sont inchangés. Le passage réussi avant les buffers CPU est conservé dans `attempt-04-pass-before-cpu-buffers.json`. Une dernière recette de dix scénarios a ensuite été rejouée après le correctif de typage du seul fixture : les champs de couleurs secondaires, accent et lumière sont explicitement nuls, comme après leur normalisation antérieure. Le passage précédent est conservé dans `attempt-05-pass-before-typed-fixture.json`. Le WAV final est identique octet pour octet au précédent ; sa métadonnée de bundle a été actualisée.

Les trois tentatives en échec antérieures sont conservées : une couture alpha à 254 corrigée par l'expansion de clip, un timeout dû aux lectures Git synchrones du serveur de preuve, puis une surface DOM empêchée de démarrer par `display:none` et `IntersectionObserver`. Les deux derniers défauts sont corrigés respectivement par le serveur audio asynchrone partagé et une opacité initiale qui conserve la géométrie observable. Aucun de ces rapports d'échec n'est présenté comme une validation.

Le contrôle TypeScript strict ciblé des modules de visage, de voix, de camouflage, du DOM et du laboratoire a réussi avant les derniers ajustements du serveur de preuve et de visibilité DOM. Le contrôle global des raccords de scène relève de la validation d'intégration commune.

## Références et limites de fidélité

Références relues le 8 décembre 2026 :

- Richard Landon, entretien sur la tête mécanique de 1987 : https://conancompletist.com/eatersofthedead/interviews/landon.htm
- Joel Hynek, camouflage optique et photographie thermique : https://vfxblog.com/2017/06/12/predator-vfx-optical-red-suit-thermal-camera/
- Équipe Hybride, Predators 2010 : https://www.fxguide.com/fxfeatured/even_more_predators/
- Matt Sloan, The Predator : https://www.artofvfx.com/the-predator-matt-sloan-overall-vfx-supervisor/ (ouverture directe indisponible lors de cette reprise ; référence déjà consignée au chantier précédent)
- Chris Uyede, Prey : https://www.artofvfx.com/prey-chris-uyede-vfx-supervisor-mpc/ (même limite de consultation)
- Chris Terhune, Jessie Anne Spence, Craig Henighan, son de Prey : https://www.asoundeffect.com/prey/

Les principes mécaniques et les familles de traitement sont documentés. Les angles, rythmes et amplitudes sont des réglages de cette adaptation 2D. Il reste à comparer des plans de référence précis, image par image, à disposer de prises vocales adaptées et à faire valider les sprites par la revue artistique humaine. Un test technique réussi ne transforme pas ce résultat en fidélité 1:1 certifiée.

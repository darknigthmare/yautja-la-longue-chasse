# Continuité faciale V269 — 8 décembre 2026

## Écart traité

La base `f68b3ece` animait les quatre familles natives avec un cue principal. Le reçu audio remplaçait l’horloge de tout le visage : même le clignement automatique dépendait du début de la voix. Dans l’atelier, Observer et Cligner arrêtaient le canal vocal. L’invalidation d’un reçu refermait la mâchoire sans transition ; la respiration sonore n’avait pas d’articulation propre. Le compositeur pouvait également ignorer un regard exclusivement vertical, une compression ou une tension sans ouverture de mâchoire.

La V269 sépare les couches et garde les registrations déjà mesurées. Elle ne crée ni famille, ni nouveau portrait, ni coordonnées anatomiques supposées. Classic, Elder, Super et Feral restent les quatre familles ; Young et Huntress continuent à partager Classic. Les sept intentions faciales existantes restent disponibles.

## Comportement intégré

`facialMixerV269.ts` compose quatre couches :

| Couche | Entrée réelle | Horloge et comportement |
| --- | --- | --- |
| Vocalisation | Reçu du canal `YautjaVocalAudio`, ou événement explicitement muet | Le temps et la durée du reçu commandent la courbe vocale ; nouvelle voix et préemption partent de la pose affichée sur 100 ms. |
| Regard | Observation existante ou direction locale de tête | Lissage de suivi de 85 ms ; une visée peut accompagner le growl, le rugissement ou la douleur. |
| Paupières | Clignement automatique ou explicite | Horloge de scène indépendante de la voix ; la douleur ajoute sa réaction. |
| Effort | Intensité produite par la simulation | Entrée 180 ms, relâchement 420 ms ; petite respiration visuelle sans création automatique d’un son. |

Une voix invalidée, terminée, non finie, rétrograde ou dont l’horloge lève une exception cesse de commander le visage. La dernière pose retourne au repos sur 160 ms. Le reçu invalidé ne peut plus être attaché pour rejouer l’ancienne intention à partir du temps de scène. Une demande audio encore en attente conserve son prédécesseur audible entre les rendus ; un refus de priorité le conserve également.

Un reçu `breath` accepté produit une expiration douce. Ce n’est pas une huitième expression du catalogue. La compression réutilise le champ de déformation existant autour de la bouche basse ; aucune nouvelle ancre de gorge n’est prétendue mesurée.

Le biomask opaque immobilise la partie couverte. Le masque osseux Feral conserve les mandibules exposées selon le contrat existant. Les pigments, motifs et marques continuent à être peints sur la source avant déformation.

La pause explicite conserve la pose composée, y compris si le canal s’arrête pendant cette pause. À la reprise, une voix invalidée se relâche sans être rejouée. Le mode mouvements réduits supprime le clignement automatique et l’oscillation respiratoire ; le clignement demandé, le regard et les intentions liées à une action restent visibles. Le rendu DOM utilise une horloge locale qui n’accumule pas les trames hors écran ou cachées et conserve un pas de reprise borné.

## API pour les scènes

```ts
import {
  setHuntFaceIntent,
  triggerHuntFaceCue,
  attachHuntVocalReceipt,
  releaseHuntFaceVoice,
  sampleHuntFace,
} from "./huntFacePerformance";

// Dans la simulation/rendu du même propriétaire de scène :
setHuntFaceIntent(owner, {
  gaze: aiming ? { x: localLookX, y: localLookY, weight: 0.7 } : null,
  exertion: effortFromMovement,
});

// Observer et Cligner sont additifs et ne remplacent pas le reçu vocal.
triggerHuntFaceCue(owner, "blink", sceneSeconds);

// Un reçu accepté peut être joint directement, y compris breath.
attachHuntVocalReceipt(owner, receipt);

// Le propriétaire stoppe le vrai canal ; le visage garde sa sortie lissée.
voice.stop();
releaseHuntFaceVoice(owner);

const face = sampleHuntFace(owner, {
  morph,
  now: sceneSeconds,
  maskWorn: opaqueMaskCoversFace,
  reduceMotion,
  paused,
});
```

Les directions sont dans l’espace propre de la tête, normalisées entre −1 et 1 ; poids et effort entre 0 et 1. Les entrées non finies sont bornées. Les mises à jour d’intention peuvent être partielles ; envoyer `gaze: null` et `exertion: 0` demande le retour au repos. Chaque acteur doit garder son propre propriétaire. Aucun état de mélange n’est ajouté aux sauvegardes.

La factory commune reçoit `faceIntent` et `vocalReceipt`. Pour une vraie respiration, transmettre le reçu indépendamment d’un `faceCue` : ne pas recréer un cue `idle` à chaque trame. Une ancre `faceCue.at` reste fixe pour l’événement ; recalculer `seconds - receipt.time()` est inutile puisque le mélange suit déjà le reçu.

## Atelier et résolution

L’atelier `/dev/face-fx` permet de changer le regard pendant une voix, de cligner, d’ajuster l’effort, de déclencher les sept intentions, de faire une pause et d’avancer d’une image. Les demandes de voix passent désormais par les priorités du canal au lieu de l’arrêter systématiquement avant chaque bouton.

La première comparaison native a révélé un saut de netteté en gros plan : le visage d’environ 80–100 pixels dans le rig 256×384 était agrandi quand le mesh devenait actif. Le compositeur accepte maintenant un facteur raster borné à 1, 2 ou 3, avec réutilisation de deux canvases par source/facteur. L’atelier et sa planche comparative demandent 3 ; la sortie est dessinée dans les mêmes coordonnées logiques 256×384. **Le défaut utilisé en chasse et pour les joueurs des Isles reste 1.** Cette correction ne multiplie pas le budget de tous les acteurs.

La revue des captures a confirmé la disparition du saut de netteté marqué dans l’atelier. Les éléments recolorés et décorés qui proviennent déjà d’un raster 256×384 gardent cette résolution source ; aucune restauration de détails inexistants n’est revendiquée.

## Vérification exécutée

Les commandes suivantes ont été exécutées sur la branche de travail, sans migration des dépendances :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/yautja-face-mixer-v269.test.mjs \
  tests/yautja-face-restoration.test.mjs \
  tests/yautja-face-stealth-audio-v267.test.mjs \
  tests/yautja-vocal-restoration.test.mjs

node scripts/qa-yautja-face-mixer-v269.mjs
```

Résultats : **36 tests comportementaux PASS**, dont 14 nouveaux cas de mélange, et **11 contrôles navigateur PASS**. Le banc utilise Chromium réel, les PNG natifs épinglés dans Git, le composant d’atelier de production et son vrai canal `GameAudio`. Il vérifie :

- superposition d’un rugissement reçu, d’Observer, d’un regard indépendant et d’un clignement ;
- priorité du rugissement sur le growl et préemption par la douleur ;
- arrêt, retour sur 24 trames rendues, pause et avance d’une image sans reprise du reçu ;
- respiration reçue, effort visuel séparé, Feral ouvert et masque opaque ;
- réponse des champs verticaux/compression/tension, alpha sans trou et facteurs raster réutilisés ;
- largeur mobile 390 px et surface DOM avec pigments et motifs.

Le rapport enregistre **516 sources consommées**, **18 images natives**, **25 ressources audio natives**, zéro erreur navigateur, ainsi que les empreintes exactes. Bundle exécuté :

`a78fd4bb100f24f77d81f072831126a0c6aac85f3e5b27127dd046c4870aacbe`

Preuves nouvelles :

- `production/facial-performance-20261208-v269/review/verification.json`
- `production/facial-performance-20261208-v269/review/native-four-family-layer-comparison.png`
- `production/facial-performance-20261208-v269/review/live-roar-look-blink-paused.png`
- `production/facial-performance-20261208-v269/review/layered-lab-mobile-390.png`
- `production/facial-performance-20261208-v269/review/dom-pigments-layer-continuity.png`

La planche comparative utilise une trace de reçu contrôlée pour rendre les quatre familles comparables au même instant ; elle le mentionne explicitement. Les interactions de l’atelier vérifient séparément le reçu issu du vrai canal audio. Les preuves historiques du dossier `facial-performance-20261208/review` sont conservées.

## Portée et limites

Les courbes et durées de mélange sont des réglages de jeu. Le reçu fournit l’horloge et la durée du son réellement lancé ; le mesh ne déduit pas la forme des mandibules d’une analyse spectrale de cet échantillon. La synthèse reste originale et provisoire. Ces vérifications établissent le comportement et permettent une inspection native ; elles ne certifient pas une reproduction cinématographique 1:1, un doublage original de la franchise, ni une validation artistique humaine.

Les registrations existantes, les sources et les règles de fidélité restent celles de `docs/GAMEDEV_AGENT_GUIDE.md` et des documents de restauration V267/V268. Les références externes épinglées moteurs personnalisés / game-feel ont été indisponibles pendant cette passe, comme signalé ; la lecture locale et les contrats exécutables ont servi de base. La documentation Next installée sur `use client` a été lue avant les changements d’interface.

Ce banc ne mesure pas un objectif de FPS en partie multijoueur et ne remplace pas le contrôle strict de types central de la passe V269. Le coût en jeu conserve le raster par défaut ; le grand format est réservé à la revue.

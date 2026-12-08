# Visage modulaire : arrêt biologique et reprise — V271

## Défaut constaté

Le compositeur natif transmettait déjà la mort aux optiques et aux signatures de
vision. Le sampler facial ne recevait cependant pas cet état. Un personnage mort
pouvait donc encore cligner spontanément des yeux toutes les 4,7 secondes, suivre
une intention de regard ou conserver la respiration visuelle liée à l'effort.

Le raccord est maintenant effectué dans le véritable appel `sampleHuntFace` de
`HuntCanvas.tsx`, partagé par la chasse et les billboards modulaires des Isles.
Le code utilise l'état confirmé `state.phase === "dead"`; il ne déduit pas la mort
d'une transparence, d'une pose ou d'une simple absence de son.

## Comportement

- `sampleHuntFace(..., {alive: false})` invalide le reçu vocal courant et, s'il
  existe, le prédécesseur encore audible d'une demande asynchrone en attente.
  L'arrêt du véritable canal audio reste la responsabilité de sa scène.
- Les gestes de regard et de paupières déjà observés sont consommés ; les
  intentions d'effort et de visée reviennent au repos. Le watermark temporel
  empêche de réintroduire un geste daté d'avant ou pendant la mort.
- Le mixer part de la dernière pose effectivement affichée. Une relaxation de
  **240 ms de temps de scène** remet toutes ses composantes à zéro, puis fournit
  une pose exactement immobile. Aucun cycle d'yeux ou de respiration n'est joué.
- La pause conserve son gel indépendant : elle ne fait pas avancer cette
  relaxation. Reprendre la scène termine le mouvement sans rejouer la voix.
- Une réapparition peut recevoir une nouvelle voix. Un ancien reçu invalidé ne
  retrouve jamais sa validité. Une reprise avant la fin de la relaxation commence
  à la dernière articulation affichée, sans sauter à une ancienne pose vivante.
- Un masque fermé continue de contenir l'ouverture de bouche et les mandibules.
  Les familles et pivots anatomiques restent ceux des images natives V62/V267.

Le changement reste transitoire et cosmétique : aucune donnée de campagne, aucun
asset, ID ou droit d'équipement n'est ajouté ou modifié. La durée de 240 ms est un
réglage de jeu, sans revendication d'un timing mesuré dans un film.

## Vérification ciblée

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/yautja-face-lifecycle-v271.test.mjs tests/yautja-face-mixer-v269.test.mjs tests/yautja-mask-runtime-v270.test.mjs tests/yautja-effects-lifecycle-v270.test.mjs
```

Résultat : **40 tests réussis**, aucun échec ni test ignoré : neuf nouveaux tests
V271, quatorze tests du mixer V269, cinq tests du raccord des masques V270 et douze
tests des effets V270. Les nouveaux tests couvrent la mort pendant une voix avec
regard/effort, une première observation déjà morte, l'invalidation du prédécesseur
asynchrone, les anciens gestes, la pause, la réapparition, les masques et
l'indépendance des propriétaires. Le maillage des quatre familles garde un sens
de triangle positif pendant toute la relaxation contrôlée.

Ces tests exécutent les modules de production en mémoire.

## Vérification native dans Chromium

`node scripts/qa-yautja-native-continuity-v271.mjs` a terminé avec **7/7 contrôles
réussis**, zéro erreur JavaScript ou warning navigateur et aucune modification des
632 sources exécutées pendant le contrôle. Le rapport final est
`production/continuity-20261208-v271/native/verification.json`.
Le précédent contrôle réussi, réalisé avant la complétude du tuning caméra et
la correction du profil de camouflage repris, reste conservé avec ses captures
dans `production/continuity-20261208-v271/native-attempt01/`. Il ne remplace pas
les empreintes de cette exécution finale.

Le contrôle facial emploie le véritable `createModularHunterCanvasRenderer` avec
les images Git natives et un reçu de `YautjaVocalAudio` effectivement accepté par
un `AudioContext` de Chromium. La banque utilisée est la synthèse originale
provisoire. Dans la région de tête contrôlée :

- le rugissement superposé au regard et à l'effort change 3 258 pixels ;
- le premier affichage du décès ne change aucun pixel de cette pose ;
- la relaxation rejoint le repos ; les observations à 4,79, 9,49 et 14,19 secondes
  de scène ne changent ensuite aucun pixel ;
- réapparaître avec l'ancien reçu expiré ne change aucun pixel ;
- une nouvelle voix acceptée change 3 223 pixels.

Les captures `native-face-speaking.png`, `native-face-dead-settled.png` et
`native-face-revived-new-voice.png` conservent le personnage complet. La pose du
corps est volontairement identique pour isoler le visage : ce banc n'est pas une
validation du mouvement corporel de chute au décès.

Le même runner vérifie la couche des optiques jungle/city/Feral et le véritable
shader Three sous camouflage complet sur une petite carte déterministe 32 × 32.
Il observe les pixels émis, les extinctions et les modes spectraux, puis la
fermeture des propriétaires de ressources. Ces compteurs ne mesurent pas des
octets GPU. Ce banc ne remplace ni deux clients Isles complets simultanés, ni le
transport réseau, ni un budget matériel cible. Le bilan central V271 rapproche
les empreintes de ces preuves de celles des sources finales.

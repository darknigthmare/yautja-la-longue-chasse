# City / Super — tête dédiée V2

Le raccord City/Super utilise désormais une tête à mandibules fermées avec
une gorge continue. Le petit fragment rouge et clair visible sous l'ancienne
coque disparaît dans le DOM et le Canvas ; la coque conserve sa position, ses
lentilles, ses trois ports et la clé de réglage personnel existante.

**Statut de la ressource : `generated-unvalidated`.** La génération, les
mesures, les tests et la revue assistée des captures restent distincts d'une
validation artistique humaine ou d'une certification 1:1.

[Comparaison avant/après](comparison-before-after.jpg) ·
[Raccord porté](01-city-super-attachment.jpg) ·
[Silhouette entière](01-city-super-silhouette.jpg) ·
[Saut vers la gauche](01-city-super-jump-left.jpg) ·
[Tête réellement équipée sous la coque](01-city-super-folded-head.jpg).

## Sélection bornée

`hunterBodyPartPath` sélectionne
`public/game/customisation/biomasks/rig-heads/super-reference-city-v2.png`
uniquement pour la partie `head`, la famille anatomique `super`, le style
`reference` et le masque équipé `city`. Les autres masques, la tête nue, les
visières ouvertes, les autres gabarits et le style `legacy-clan` suivent leurs
sources précédentes. Les deux rendus natifs et THE PIT passent par ce résolveur
commun ; aucun nouveau réglage global ne s'ajoute.

Le [prompt et la provenance](../../../art-source/biomask-calibration-20261210/super-city-head-generation.json)
documentent la retouche avec image_gen à partir des sources existantes. Le
PNG obtenu mesure `1199×1312`, possède un alpha et conserve le placement
`{x:94.66194,y:13.31720,width:85.07095,height:93.08848}`.

SHA-256 de la nouvelle source :
`f89b305d530778d76d74dd99b51dc9f775aa04aba50f6cd1ba6b063d7f58392b`.

## Mesures et contrôles

Les [repères](landmarks.json) comparent les deux images avant activation.
La boîte alpha, au seuil 32, passe de `[118,66,1002,1221]` à
`[119,63,1001,1262]`. Le bas de la boîte avance avec le cou redessiné ; le
fichier entier conserve exactement ses dimensions. Les centroïdes de pixels
ambrés dans deux régions fixes autour des yeux se déplacent respectivement de
`0,0502` et `0,1321` pixel rig. Cette mesure est un contrôle de repère coloré,
pas une détection anatomique ou une preuve de ressemblance canonique.

Dans la même pose de repos, avec les matrices précédentes, le
[chevauchement alpha tête/torse](neck-overlap.json) passe de `31,0625` à
`114,5625 px²` sur la zone et la grille indiquées. Le cou possède ainsi une
surface commune plus large sans translation de la tête ou du masque.

La recette navigateur ciblée donne **3 contrôles réussis, 4 captures,
34 ressources chargées, aucune ressource absente ni erreur de page**.
Le [rapport](report-calibration.json) conserve les matrices de repos, course
et saut dans les orientations concernées, les coordonnées optiques, les
empreintes des sources et du bundle joué. La nouvelle image est correctement
identifiée comme ressource du working tree ; le rapport ne lui attribue pas
une présence fictive dans le commit HEAD.

```bash
BIOMASK_QA_PHASE=calibration BIOMASK_QA_CASE=city:super \
  BIOMASK_QA_OUTPUT=production/biomask-fit-v1/calibration-20261210-city-super-v2 \
  CHROMIUM_PATH=/tmp/chromium node scripts/qa-biomask-fit-v1.mjs
```

Après intégration, les quatre suites de raccord et de sauvegarde donnent
**29 tests réussis, 0 échec**. Le nouveau cas vérifie 48 sélections
corps/style/masque dans la traversée et THE PIT, puis le retrait et le
rééquipement du masque. Les deux invariants historiques sélectionnés dans
`biomask-socket-fit.test.mjs` passent également.

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/biomask-fit-profiles-v1.test.mjs \
  tests/biomask-modular-fit-v1.test.mjs \
  tests/biomask-native-render-fit-v1.test.mjs \
  tests/user-hunter-part-fit-v251.test.mjs

node --experimental-strip-types --test --test-name-pattern='every wearable|full shells' \
  tests/biomask-socket-fit.test.mjs
```

## Portée de la décision

La [planche initiale des douze couples](../calibration-20261210/contact-12-attachments.jpg)
reste disponible. La réparation de City/Super ne répare pas les découpes
communes utilisées par Jungle/Super, City/Elder ou City/Feral : leur creux de
cou et leur raccord visuel restent à reprendre avec leurs références. Le lot
ne fournit pas de projections frontales ou arrière supplémentaires et ne
qualifie pas les centaines d'autres coques. Le catalogue des offsets reste
inchangé : la cause corrigée était dans la tête utilisée sous le masque.

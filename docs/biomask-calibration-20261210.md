# Raccord des biomasks — Jungle et City, six gabarits

## Lot et niveau de preuve

Ce lot examine les douze couples formés par les masques natifs `jungle` et
`city`, les gabarits `classic`, `elder`, `super`, `feral`, `huntress`, `young`
et le style de tête `reference`. Les ressources et leur placement proviennent
du jeu ; les valeurs d'essai de la recette historique ne sont pas des
calibrations.

Le catalogue commun `app/game/data/biomaskFitCatalogueV1.json` reste la source
des corrections livrées. Un profil personnel le remplace uniquement pour sa
clé masque/corps/tête ; effacer ce profil rétablit le catalogue, puis le
raccord hérité si aucune entrée commune n'existe. Un contrôle géométrique ou
un chargement réussi ne confère pas le statut artistique `validated`.

## Ce qui doit être regardé

La tête portée sous un masque fermé n'est pas la tête nue à mandibules
ouvertes. `hunterBodyPartPath` sélectionne les fichiers
`public/game/customisation/biomasks/rig-heads/*-reference.webp`.
`classic`, `huntress` et `young` partagent actuellement la ressource anatomique
classic mais conservent trois clés de raccord distinctes. Les autres gabarits
emploient respectivement les têtes elder, super et feral.

La recette photographie d'abord le raccord porté et le Canvas de traversée.
Elle masque ensuite seulement la coque et ses effets pour montrer la tête
repliée **effectivement équipée**, sans changer le personnage. La silhouette
entière et la pose de saut tournée vers la gauche complètent chaque couple.
Ces vues ne créent ni face ni dos supplémentaires : le contrat reste celui
du rig 2D existant.

| Contrôle | Critère observable | Limite |
| --- | --- | --- |
| Identité | Deux masques × six clés natives, style reference ; chemins et empreintes des fichiers conservés. | Une clé distincte ne prouve pas une nouvelle ressource anatomique. |
| Coque et tête | Front, arcade, joues, bas de masque et mandibules se raccordent ; pas de peau traversant la coque ni de flottement injustifié. | Jugement visuel à consigner séparément. |
| Lentilles | Les deux contours existants suivent exactement la matrice de la coque. | L'alignement mathématique ne certifie pas la ressemblance au film. |
| Ports | Les trois émetteurs proviennent de `hunterLaserEmitter` et restent liés au masque. | La profondeur de la passe lumineuse reste celle du moteur actuel. |
| Mouvement | Matrices DOM et Canvas comparées au repos, en course et en saut, dans les deux orientations pour les poses mobiles. | Ce lot n'ajoute pas d'animation ou de projection. |
| Silhouette | Corps, tête, dreads, pivot et échelle sont visibles dans le montage natif complet. | Les accessoires du DOM et du Canvas diffèrent ; seul le raccord commun est comparé. |
| Persistance | Les suites existantes éprouvent les sauvegardes, tenues, imports et profils inactifs. | La fixture navigateur n'est pas une partie complète de GameClient. |

## Recette reproductible

Utiliser Node 24 et les dépendances du `package-lock.json`. Le binaire Chromium
doit être réellement disponible ; la présence d'un lanceur système ne suffit
pas. La recette ne télécharge aucun fichier d'art et refuse les actifs absents.
Elle sert les blobs Git correspondant exactement au commit courant ; le
checkout peut être sparse si ces objets existent localement.

```bash
BIOMASK_QA_PHASE=calibration CHROMIUM_PATH=/chemin/vers/chromium \
  node scripts/qa-biomask-fit-v1.mjs
```

La sortie par défaut est
`production/biomask-fit-v1/calibration-20261210/`. Un nouveau passage doit
indiquer un dossier distinct avec `BIOMASK_QA_OUTPUT` si une preuve publiée
doit être conservée. `BIOMASK_QA_CASE=jungle:classic` permet une sonde limitée ;
le rapport conserve alors explicitement `selectedPairs: 1` sur douze attendus.

Chaque couple démarre dans un navigateur neuf pour libérer les images et
surfaces décodées du précédent. `report-calibration.json` conserve les
empreintes des sources et du bundle joué, les blobs des images, les dimensions
décodées de la tête et du masque, les paramètres résolus, les matrices et
coordonnées optiques, les captures et leurs SHA-256. Une image manquante, une
erreur de page ou un écart de matrice fait échouer le contrôle technique.

## Décision de calibration

Le [premier passage conservé](../production/biomask-fit-v1/calibration-20261210/README.md)
réussit 36 contrôles navigateur sur les douze couples et fournit 48 captures.
Les 183 ressources demandées chargent, sans erreur de page ni requête échouée.
Les 28 tests ciblés de raccord, sauvegarde, import et tenue passent également.
Ces résultats qualifient le chemin technique testé ; les douze couples gardent
leur raccord hérité et aucune nouvelle entrée artistique n'est ajoutée au
catalogue.

La revue des images isole deux réserves. City/Super révèle un reste rouge et
clair de mandibule présent dans l'alpha de la tête repliée, là où Jungle le
couvre. Le creux visible à l'avant du cou correspond également à des zones
transparentes des découpes tête/torse. Les mesures conservent les pixels,
placements et matrices exacts ; elles ne justifient pas de déplacer toute la
coque pour dissimuler ces limites d'art. Voir le diagnostic chiffré du passage.

Une [suite bornée City/Super V2](../production/biomask-fit-v1/calibration-20261210-city-super-v2/README.md)
remplace ensuite la tête sous **ce seul masque, sur la famille Super en style
reference**, par une ressource à mandibules fermées et gorge continue. Le
placement reste identique ; les centroïdes ambrés mesurés dans deux régions
oculaires fixes varient d'environ `0,050` et `0,132` pixel rig. Les captures
DOM/Canvas montrent la disparition du fragment et le nouveau raccord du cou.
Le statut de cette ressource reste `generated-unvalidated`. Les 29 tests
ciblés et deux invariants historiques passent après intégration ; cette
réparation n'étend pas la qualification artistique aux autres couples.

Après inspection, noter pour chaque couple soit le raccord hérité conservé,
soit les repères observés qui justifient un ajustement. Toute correction doit
être rejouée avec les mêmes sources, dans les deux rendus et les poses du lot,
puis ajoutée uniquement à la clé concernée du catalogue. Les coordonnées ne
doivent pas être copiées d'un autre corps ou d'une valeur de test pour remplir
le tableau. La validation artistique humaine reste une étape distincte.

Le protocole suit les critères locaux de
[GAMEDEV_AGENT_GUIDE](GAMEDEV_AGENT_GUIDE.md) et la
[relecture des créations yautja](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).
Le présent lot conserve les silhouettes et identités des ressources natives ;
il ne prétend pas ajouter une règle de lore ou certifier la fidélité 1:1 de
toutes les combinaisons possibles.

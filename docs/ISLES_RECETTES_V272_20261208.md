# The Isles — recettes V272 et limites observées

## État des deux parcours

Les contrôles complets restent **non validés**. Une assertion réussie sur un
composant, ou le diagnostic historique qui avait observé deux scènes, ne remplace
pas ces parcours.

| Recette | Résultat effectivement enregistré | Portée restante |
| --- | --- | --- |
| Récepteur complet + pair léger, tentative 01 | **FAIL : 2 PASS, puis 1 FAIL sur 13 contrôles attendus.** | Le déplacement spatial pendant la deuxième voix et les contrôles suivants ne sont pas validés par cet essai. |
| Récepteur complet + pair léger, tentative 02 | **FAIL : 1 PASS, puis 1 FAIL sur 13 contrôles attendus.** | Le premier cri arrive trop tard ; les contrôles suivants ne sont pas exécutés. |
| Deux scènes complètes, tentative après le correctif de dispatch | **FAIL : 0 contrôle atteint sur 21 attendus.** | Le renderer A est tué pendant sa première entrée ; B est encore au hub. Aucun résultat de coexistence des deux scènes n'est acquis. |

Ces résultats sont associés à leurs sources exécutées. Les versions V271 et la
première trace optique V272 restent historiques. Aucun échec n'est rejoué pour
obtenir un succès ; aucun seuil audio, rayon de scène ou niveau de détail n'est
abaissé pour les recettes.

## Synchronisation des recettes finales

Les deux runners utilisent les véritables ressources natives et la fixture
existante. Le récepteur complet est affiché à **1 000 × 760**, les deux scènes
à **1 100 × 800**, avec facteur de pixels **1** et rayon de production inchangé.
Chromium utilisé : **158.0.8127.0**.

La réception réseau peut maintenant actualiser l'audio entre deux images. Le
champ `remoteAudio.lastUpdateMs` n'est donc plus utilisé comme preuve exclusive
d'un rendu. L'observateur relève le cumul `game.timing().render` avant et après
un callback RAF déjà présent et enregistre une image seulement si le cumul a
progressé. La barrière exige un nouveau token de rendu, une fin de callback
postérieure à son ouverture et une lecture audio courante au moins aussi récente
que celle de l'observation. Le cumul n'est jamais réinitialisé par le banc.

Après une capture lente, une nouvelle image réellement achevée doit être
observée avant le geste transitoire suivant. Le coordinateur demande une seule
publication au vrai client pair ; il ne rejoue ni le paquet ni la commande si
la voix est refusée. Les images PNG sont encodées séparément du relevé d'un
pulse optique, et leur coût est conservé dans le rapport. La capture 11 du
parcours à deux scènes intervient après l'assertion des deux voix simultanées ;
elle ne prétend pas figer cet instant exact.

Les traces restent bornées : 1 200 rendus, 4 096 événements réseau, 256 événements
d'entrée/cycle de vie, 128 marqueurs et 32 erreurs par page. Les futurs rapports
sont sérialisés sans indentation pour réduire leur taille, sans suppression de
champs ni d'échantillons. Les rapports historiques ne sont pas reformatés.

## Récepteur : tentative 01, avant le dispatch immédiat

Preuve conservée dans
`production/continuity-20261208-v272/isles/attempt01/`.

Le profil distant natif et la première voix passent. La première voix arrive
avec un âge calculé de **145,2 ms** et démarre réellement. Son arrêt de
séquence **2** est ensuite consommé. La voix suivante, séquence **3**, arrive à
**244,9 ms** ; sa pose est fraîche et le contrôleur prêt. L'update audio suivante
commence avec un âge calculé de **249,9 ms**, puis le compteur `expired` passe à
**1** sans deuxième démarrage.

Le moteur vérifie aussi le temps monotone réel juste avant le démarrage. La
trace ne relève pas la valeur exacte de chacune de ces deux gardes : elle permet
d'identifier leur branche d'expiration, pas de publier une valeur mesurée à la
microseconde de la dernière garde. Un canal était déjà en cache. Le défaut
indépendamment reproduit et corrigé ensuite est le délai de dispatch jusqu'au
prochain rendu, avec conservation du seuil de **250 ms**.

Les quatre scripts exécutés dont la synchronisation a ensuite changé sont
archivés dans `attempt01/executed-scripts/`, avec les empreintes correspondant au
rapport original. Cet essai ne valide pas rétrospectivement le correctif.

## Récepteur : tentative 02, après le dispatch immédiat

Preuve conservée dans
`production/continuity-20261208-v272/isles/attempt02/`.

Le premier contrôle vérifie le profil distant natif exact. Une seule publication
vocale est ensuite demandée après un nouveau rendu achevé : le callback observé
se termine à **8 733,4 ms**, la demande part à **8 733,6 ms**. Le client pair
publie réellement une voix de séquence **1**.

Cette voix arrive chez l'observateur à **9 068,1 ms**, avec un âge mappé de
**313,2 ms**. La pose est fraîche, âgée d'environ **389,8 ms**, et le contrôleur
est prêt. L'âge vocal dépasse déjà la limite de **250 ms** à réception.

Le nouveau dispatch est effectivement observé dans ce même traitement réseau :
`audio.lastUpdateMs` passe de **8 921,2 ms** à **9 068,4 ms**, soit environ
**0,3 ms** après le relevé de réception. La séquence est consommée ; aucun canal
ni démarrage n'est créé. Le store vocal refuse l'événement trop ancien avant une
demande de démarrage au moteur audio. Ce résultat ne montre donc pas une attente
du rendu suivant dans le nouveau dispatch.

Le timeout de la deuxième assertion conserve le statut **FAIL**. La télémétrie
contient **142 rendus**, **314 événements réseau** côté observateur et **360**
côté pair léger. Aucun débordement, erreur d'observation, erreur JavaScript ou
avertissement n'est enregistré. Les **706 empreintes de sources** correspondent
aux fichiers relus après clôture.

La capture `01-native-feral-rest.png` montre le composite natif du profil reçu ;
elle a été inspectée. Elle ne constitue pas une validation artistique 1:1.
L'image `failure.png` conserve l'état à l'échec. Les scripts exécutés sont
conservés dans `attempt02/executed-scripts/`.

SHA-256 du rapport :
`5620a2d0c20b6bb24dc2c8021b6774a4a0cdb90f1b60b45a603777eeaa3a7401`.

## Deux scènes : arrêt du renderer avant le premier contrôle

Preuve conservée dans
`production/continuity-20261208-v272/isles-multiclient/`.

La page A atteint son canvas et la condition de profil natif prêt, mais le
renderer est tué pendant le premier `join`/`focus`. Le rapport enregistre un
événement `page-crash` et l'événement CDP **status `killed`, errorCode `9`**, à
**21:27:58 UTC** le 8 décembre 2026. La page B n'a pas encore rejoint la scène.
Sa capture `failure-1.png`, inspectée, montre le hub ; elle ne doit pas être
présentée comme une image de deux scènes en fonctionnement.

Les **704 empreintes de sources** sont stables. La liste des erreurs JavaScript
et celle des avertissements sont vides, mais le crash explicite et l'échec de
lecture de la trace A restent présents. Aucun des **21 contrôles attendus** n'a
été atteint. Aucun nettoyage applicatif de scène n'a pu être mesuré :
`cleanups=[]` ne vaut pas zéro ressource vivante.

Cinq relevés des processus listés par CDP sont conservés. Le maximum de RSS
additionné est **1 117 540 KiB**, et le minimum de mémoire disponible relevé est
**1 181 044 KiB**. Le RSS additionné peut compter plusieurs fois des pages
partagées. Ces chiffres ne prouvent ni une mise à mort pour manque de mémoire,
ni une consommation GPU, ni une performance sur la machine cible. La cause
précise du `killed` n'est pas établie par ce rapport.

La commande se termine avec le code **1** après le chemin de fermeture du
navigateur, du relais, du service WS et du serveur HTTP. Aucun processus de
recette ou Chromium n'est visible lors du relevé suivant. Aucun compteur de
libération GPU ou de scène n'en est déduit.

SHA-256 du rapport :
`f8299bef490280f12d8bd6653e490ebd6fd3e4c5226ae4de80a850603edf703d`.

## Agrégation et commandes exécutées

L'agrégation finale a été exécutée une seule fois après gel des preuves. Elle
produit **intégrité PASS**, **couverture PARTIAL**, sans problème d'intégrité,
avec **149 fichiers inventoriés**. Seuls les gates du récepteur Isles et des
deux scènes restent ouverts. Les diagnostics historiques, y compris celui de
livraison vocale, ne comptent comme aucun contrôle de gameplay réussi.

L'agrégateur V272 sépare intégrité et couverture. Pour le parcours à deux scènes,
le gate conserve **FAIL**, `expectedChecks=21`, `recordedChecks=0`,
`passedChecks=0`, et `completeCurrentGate=false`. Les signaux `crashes` et
`traceFailure` sont retenus même si `errors` est vide. La cardinalité exacte est
nécessaire pour PASS ; les contrôles non atteints ne deviennent pas des succès.
Une intégrité vérifiée avec des gates ouverts donne une couverture **PARTIAL**.

Les échecs du récepteur restent conservés dans leurs sous-dossiers de tentative.
La dernière tentative 02 a été recopiée à l'identique dans `isles/` pour exposer
le résultat courant **FAIL : 1 PASS sur 13 contrôles attendus**. Les empreintes
du rapport, des deux captures et du journal ont été comparées avant et après la
copie ; les 17 fichiers des deux archives sont inchangés. Cette vérification est
conservée dans `isles/restore-attempt02-integrity.json`. Les sources et artefacts
historiques restent inventoriés séparément ; ils ne se substituent pas à un gate
courant complet.

```bash
CHROMIUM_PATH=/tmp/chromium \
ISLES_VOCAL_REPORT_DIR=production/continuity-20261208-v272/isles \
node scripts/qa-isles-vocal-v272.mjs \
  > production/continuity-20261208-v272/isles/run.log 2>&1

CHROMIUM_EXECUTABLE_PATH=/tmp/chromium \
ISLES_MULTICLIENT_REPORT_DIR=production/continuity-20261208-v272/isles-multiclient \
node scripts/qa-isles-multiclient-v272.mjs \
  > production/continuity-20261208-v272/isles-multiclient/run.log 2>&1
```

Les deux dernières commandes ont été exécutées dans le checkout
`/tmp/yautja-v272-work-20261208`, accessible aussi par l'alias de travail du
projet. La migration de stockage n'a pas changé les ressources de production.

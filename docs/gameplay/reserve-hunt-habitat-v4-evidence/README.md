# Réserves — preuves du lot habitat v4

Relevé du 9 décembre 2026. Ce dossier accompagne l’extension de l’habitat aux
28 secteurs des quatre mondes Réserve : couverts, arbres dans les territoires
forestiers, branches projetées, traversées et réceptions sur des appuis réels.
Le nouveau départ `habitat-v4` sélectionne l’habitat version 3 ; les anciens
contrats conservent leurs règles. Le raccord des captures entre modes reste un
[chantier distinct](../reserve-hunt-intake-audit-20261209.md).

Les contrôles Node, ESLint, compatibilité historique et TypeScript ciblé sont
terminés sur la source ci-dessous. **Les trois recettes navigateur finales
sont réussies : 88 contrôles pour le parcours long, 31 pour les commandes et
le secours, 97 pour les nouveaux habitats.** Les deux tentatives locales
interrompues du parcours long restent documentées séparément.

## Source examinée

| Référence | Identifiant |
| --- | --- |
| Commit local des sources vérifiées | `b667b5818c260917fdee30cb9f5225e4099b8b01` |
| Commit équivalent préparé via l’API | `951d0c09118478dacfed3efb3e97af5745f3a469` |
| Arbre commun | `f2764ebaf498c55600f5d1ce9d816945b905922b` |
| Référence de comparaison historique | `74482ac07b59309b05470c64a6704ae48e640e2b` |

Les deux premiers commits portent le même arbre de sources. Lors de la
préparation de ces preuves, le commit préparé via l’API n’avait pas encore
remplacé la tête de branche.
Ces identifiants désignent le lot de code vérifié, avant l’ajout de ses preuves.

Le [dossier du lot secours et commandes](../reserve-hunt-continuation-evidence/README.md)
reste conservé séparément. Ses rapports et captures ne sont pas remplacés par
ce dossier.

## Résultats établis

| Contrôle | Résultat | Pièce conservée et portée |
| --- | --- | --- |
| Tests Node de la sélection Réserve et régressions associées | **311 réussis sur 311**, aucun échec ni test ignoré | [node-tests.log](node-tests.log). Inclut les contrats de lancement, la simulation, la persistance, les habitats et les composants concernés. |
| ESLint | **39 fichiers, zéro avertissement** | [eslint.log](eslint.log). Sélection exacte du workflow Réserve. |
| Comparaison avec le lot publié précédent | **33 scénarios, 12 027 états comparés, 11 984 ticks effectifs** | [legacy-comparison.json](legacy-comparison.json). Comparaison des états avec `74482ac`, canopée et secours historiques inclus. |
| TypeScript ciblé | **22 points d’entrée, 2 déclarations ambiantes, 1 412 sources, zéro diagnostic** | [typecheck-targeted.log](typecheck-targeted.log). Composants et systèmes Réserve, fixture navigateur et imports transitifs ; sources inchangées pendant ce contrôle. |

La campagne v4 est testée par les commandes et le writer réels : acquisition,
engagement, approche d’un arbre isométrique, sauvegarde pendant l’ascension,
refus d’écriture puis réessai, passage dans un secteur latéral et franchissement
de sa crevasse. Les positions et états d’acteurs de ce parcours ne sont pas
injectés après la sauvegarde initiale. Le rang Élite et le solde de départ sont
des données de fixture déclarées.

La comparaison historique établit l’égalité des états pour les scénarios
enregistrés. Elle ne constitue pas une exploration exhaustive de toutes les
entrées possibles. Le contrôle TypeScript local couvre le graphe Réserve et ses
dépendances ; il ne remplace pas le contrôle global du dépôt prévu en CI.

## Recettes navigateur sur la source finale

### Parcours existants : préparation, traversée et rencontres

**Rejeu final sur `b667b581` : 88 contrôles réussis sur 88**, aucune exception
de page ni ressource manquante. Le processus s’est terminé avec le code de
sortie zéro. Le [journal](browser-existing.log) et le
[rapport](browser-existing/report.json) conservent le résultat complet ; le
rapport enregistre 32 empreintes de sources.

Cette exécution est la troisième tentative du parcours long. Elle conserve
les sources, les assertions et le plafond V8 des deux tentatives interrompues.
Seul `DEBUG=pw:browser` a été ajouté pour recueillir stderr de Chromium. Les
interruptions et leurs diagnostics figurent plus bas ; elles ne sont pas
comptées comme des parcours réussis.

### Commandes remappées, interruptions et secours physique

**Rejeu final sur `b667b581` : 31 contrôles réussis sur 31**, aucune exception
ni ressource manquante. Le [journal](browser-continuation.log) et le
[rapport](browser-continuation/report.json) conservent le résultat ; les
32 empreintes de sources concordent avec les fichiers examinés.

La recette engage le contrat v4 depuis la console, puis vérifie les commandes
remappées, la perte de focus, le refus de quota, le réessai et le rechargement.
Elle ouvre ensuite un checkpoint de secours réellement joué sous le contrat
antérieur **habitat version 2**. Le maintien tactile, l’interruption, la
reprise, la retraite physique et le bilan de soutien blessé sont exercés sur
cette sortie conservée. Ce second parcours vérifie la continuité d’une partie
ancienne ; il ne constitue pas un nouveau départ de secours sous habitat
version 3.

### Nouveaux secteurs : habitat, branches et appuis

**Rejeu final sur `b667b581` : 97 contrôles réussis sur 97**, aucune exception
de page ni réponse 404 observée. Le [journal](browser-habitat.log) et le
[rapport](browser-habitat/report.json) conservent le résultat des huit secteurs
représentatifs ; les dix captures sont réunies dans `browser-habitat/`.

Les [checkpoints et leur journal de commandes](browser-habitat/played-checkpoints.json)
sont construits hors navigateur par acquisition, engagement et approches
jouées. Le navigateur les ouvre avec le parser puis poursuit par les entrées
utilisateur et le writer ; les
[reçus navigateur](browser-habitat/browser-receipts.json) conservent les
transactions et sauvegardes finales.

Le rapport contient les empreintes SHA-256 de **733 fichiers du projet et
109 assets**, ainsi que celles des bundles JavaScript et CSS. La vérification
en fin d’exécution confirme que les sources sont restées inchangées pendant
la recette. Les limites de vues, d’entrées et de mesure sont détaillées dans
la section suivante.

## Portée des nouveaux parcours navigateur

La recette habitat vise huit secteurs représentatifs, un secteur isométrique
et un secteur latéral dans chacun des quatre mondes. Le catalogue des 28
secteurs et ses invariants physiques disposent de contrôles Node distincts ;
la recette navigateur ne parcourt pas les 28 secteurs.

| Aspect | Limite de la recette |
| --- | --- |
| Formats d’affichage | Les quatre scènes isométriques sont jouées à 1 440 × 900 et les quatre scènes latérales à 390 × 844. Chaque scène n’est pas parcourue dans les deux formats. |
| Tactile | Les interactions de montée et de descente des deux scènes latérales forestières utilisent de vrais événements tactiles. Les déplacements et sauts de ces parcours restent pilotés au clavier. |
| Animations | La fixture active la réduction des animations. La simulation et les déplacements progressent réellement ; tous les cycles d’animation ne sont pas qualifiés. |
| Appui et cadrage | Les mesures portent sur le pied géométrique, la ligne SVG d’appui et les rectangles affichés. Elles ne mesurent pas les pixels opaques du PNG de branche ni toutes les occultations possibles. |
| Intégration | La fixture utilise les composants Réserve, la simulation, le parser et le writer de production. Elle ne traverse pas le `GameClient` complet. |
| Matériel | La recette ne qualifie ni une manette physique ni les performances sur un appareil réel. |

Ces preuves établissent des comportements et un rendu dans les conditions
décrites. Elles ne constituent pas une validation artistique globale.

## Interruptions locales des tentatives de parcours long

Deux tentatives du parcours long ont été interrompues avant de fournir un
résultat complet. Elles sont conservées séparément des résultats réussis.

- **Première tentative : stockage plein.** Une erreur `ENOSPC` a interrompu
  l’écriture de `08-armed-encounter-telegraph.png`, puis l’écriture du rapport
  d’échec `failure.json` a elle-même échoué. Le diagnostic affiché sur la
  sortie du processus est conservé dans
  [disk-full.log](local-browser-interruptions/disk-full.log).
- **Deuxième tentative : arrêt du renderer Chromium.** Après déplacement vers
  un espace temporaire distinct, le navigateur a signalé `Target crashed` au
  redémarrage après une pause. Les diagnostics conservés indiquent
  `pageerrors=[]` et `missing=[]`, un tas JavaScript d’environ 27 Mo pour une
  limite de 662 Mo, et une mémoire résidente du renderer de **361 968 Kio,
  soit environ 353,5 Mio**, échantillonnée avant l’arrêt. Cette dernière mesure
  n’est pas un pic de consommation et n’établit pas la cause du crash. Le
  [journal](local-browser-interruptions/renderer-crash.log) et les
  [données de diagnostic](local-browser-interruptions/renderer-crash.json)
  restent disponibles ; la cause n’est pas établie.

Aucun plafond ni assertion n’a été modifié. La troisième tentative du parcours
long s’est achevée avec les 88 contrôles réussis, sur les mêmes sources et avec
le même plafond V8 ; seul `DEBUG=pw:browser` avait été ajouté pour recueillir
stderr de Chromium. Cette réussite complète ne détermine pas rétroactivement
la cause du crash de la deuxième tentative.

## Photographie de la CI avant publication

Cette section décrit l’état constaté lors de la préparation des preuves,
avant la publication du lot habitat v4. Les résultats ultérieurs de CI doivent
être lus sur le commit publié correspondant.

À cette étape, le lot précédent `74482ac` disposait d’un
[workflow Réserve intégralement réussi, run 48269636410](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48269636410),
avec TypeScript global, tests, lint et les deux recettes navigateur de ce lot.
**La CI du nouveau lot habitat v4 attendait sa publication.** Le résultat du
lot précédent ne lui est pas attribué.

Le workflow distinct
[« Yautja universal pigments and native rendering », run 48269636262](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48269636262)
a échoué sur une attente de rendu pigmenté dans sa recette de palette. Sa cause
reste non résolue ; aucun lien causal avec les changements Réserve n’a été
établi. Ce résultat n’est qualifié ni de défaut préexistant ni d’échec aléatoire.

La comparaison avec le commit historique est conservée ici comme contrôle
local. Le workflow Réserve exécute ses tests de régression et linte le script
de comparaison ; il ne rejoue pas lui-même cette comparaison entre commits.

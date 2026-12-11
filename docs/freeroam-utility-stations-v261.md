# V261 — trois postes utilitaires explicitement dessinés

Reprise du 10 décembre 2026 depuis l'arbre V260 `bfda06a7`.
Le [registre V261](../app/game/data/homeworldUtilityStationsV261.json) raccorde
trois nouvelles illustrations au personnage modulaire dans le renderer de
traversée. Leur statut reste **`generated-unvalidated`**. Ce sont des créations
originales du projet, soumises à revue artistique humaine, et non des répliques
canoniques certifiées.

## Constat sur les dessins antérieurs

Les trois PNG catalogue ont été relus avant toute modification du runtime.
Leurs fichiers sont conservés sans changement.

| Véhicule | Ce que montre réellement la source catalogue | Ce qui manquait |
| --- | --- | --- |
| Grand Trophy Hauler | Plateau de chargement, arches de levage, treuils, chaînes et bannières | Un poste distinguable du travail des deux opérateurs de levage. |
| Forge mobile de clan | Bras de forge, enclume, outils et creuset | Un conducteur séparé des deux artisans. |
| Sled du voleur de trophées | Cage magnétique et pinces de chargement | Un siège, des commandes et des appuis hors de la cage. |

Les trois planches d'identité V34 ont également été retrouvées et inspectées.
Le Hauler propose un châssis de profil et une amorce de place avant, sans paire
de commandes et d'appuis mesurable. La Forge montre une cabine fermée dans une
autre composition de profil. Le Sled possède une selle et un guidon, mais utilise
un plateau à supports de charge à la place de la cage et des pinces du catalogue.
Ces planches restent des propositions `authored-review`, avec zéro clip runtime
accepté. Aucune n'est convertie arbitrairement en poste du dessin catalogue.

| Source V34 inspectée | SHA-256 |
| --- | --- |
| `grand-trophy-hauler/identity-r1.png` | `0317e865910d29b4c7a63b377c936e166f29267c7289e5ecaaeaf0e0a7810443` |
| `forge-mobile-de-clan/identity-r1.png` | `7020da8cd40b03c67200172d32d80dd143fb5faf9f9f2efdf4c7416ab23ea278` |
| `sled-du-voleur-de-trophees/identity-r1.png` | `22bb2b94afb7bf13b18a28bbcd3e701a8f89c007d42750c3a931da6c84165364` |

## Trois variantes avec un vrai poste distinct

Les nouvelles images ont été produites avec le générateur intégré, un appel par
véhicule, à partir de sa source catalogue inspectée. Chaque sortie conserve une
alpha transparente réelle. Les copies `art-source` et `public` sont identiques
octet pour octet ; aucun détourage, changement de couleur, étirement ou retouche
de pixels n'a été exécuté après génération. Il s'agit de nouvelles illustrations
complètes, pas d'une certification que tous les autres pixels reproduisent la
source antérieure.

| Variante | Poste ajouté | Zones conservées dans leur rôle |
| --- | --- | --- |
| Sled | Siège devant la cage, deux prises articulées, deux repose-pieds | Cage de trophées et deux pinces avant. |
| Forge | Plateforme de conduite avant, siège et commandes, repose-pieds, séparation thermique derrière le dossier | Établi, enclume, creuset et bras de forge du côté de l'atelier. |
| Hauler | Poste bas sur le pont avant, hors des arches, séparé du plateau par une cloison basse | Treuils, arches, plateau de chargement et bannières. |

Le poste accueille le personnage joueur uniquement. Les opérateurs du Hauler et
les artisans de la Forge ne sont pas ajoutés comme PNJ. Les rôles d'équipage du
catalogue restent respectivement un pilote et deux opérateurs, un conducteur et
deux artisans, puis un pilote pour le Sled. Les acquisitions, capacités et
conditions d'utilisation conservent leurs propriétaires existants.

Les prompts complets, empreintes, références d'entrée et réserves de revue sont
dans les trois fichiers de provenance :

- [Sled](../art-source/mobility/utility-v261/trophy-thief-sled-r1.provenance.json)
- [Forge](../art-source/mobility/utility-v261/mobile-forge-r1.provenance.json)
- [Hauler](../art-source/mobility/utility-v261/grand-trophy-hauler-r1.provenance.json)

## Contacts, anatomie et passes de rendu

Le [module utilitaire](../app/game/homeworldUtilityStationsV261.ts) enregistre les
contacts directement sur les surfaces visibles des nouvelles sources de
1536 × 1024 pixels. Les largeurs d'affichage sont des réglages de composition,
pas des dimensions physiques canoniques.

| Modèle | Largeur de présentation | Bassin, en pixels source | Mains, en pixels source | Pieds, en pixels source |
| --- | ---: | --- | --- | --- |
| Sled | 300 | `(650, 422)` | `(640, 347)` ; `(515, 331)` | `(608, 537)` ; `(512, 520)` |
| Forge | 300 | `(441, 671)` | `(375, 623)` ; `(291, 615)` | `(349, 770)` ; `(230, 752)` |
| Hauler | 360 | `(492, 566)` | `(432, 532)` ; `(370, 519)` | `(407, 628)` ; `(328, 614)` |

Les commandes et repose-pieds dessinés sur des supports réglables emploient les
raccords V260 et V258 existants. Le solveur conserve la longueur de chaque segment
anatomique et la sélection du gabarit. Le bassin reste sur le même coussin. Il
ajuste l'extrémité des supports à la portée réelle du corps ; les liaisons de
présentation repartent des repères de l'image. Le diagnostic conserve les trois
ensembles de points : source, demande après adaptation à la stature, et contact
ajusté. Les distances parcourues par ces supports ne sont pas effacées.

Ces liaisons sont des extensions de présentation : les PNG ne sont pas des
ensembles de pièces mécaniques animées indépendamment. En particulier, un faible
écart au contact ajusté ne signifie pas que ce contact coïncide toujours avec
le repère source non ajusté. Le cas le plus exigeant contrôlé visuellement est
Couronne osseuse ; son repose-pied éloigné demande notamment environ 15,1 unités
supplémentaires sur la Forge à zoom 1.

Le véhicule est peint avant les deux côtés du corps, puis les pixels des rebords
proches du siège et des appuis sont recomposés devant lui. Les mains agrippées
terminent la composition. Les polygones d'occlusion reprennent les pixels de la
même nouvelle image et ne mélangent pas une assise V261 avec l'ancienne coque.

La revue utilise `inspectionHideEquipmentV260` : masque, armure, filet, gants,
bottes, armes et accessoires qui cachent les articulations sont retirés de la
présentation. La tête non masquée, les mandibules, les dreads, l'anatomie et les
vraies mains de prise restent visibles. Cette option ne modifie pas l'apparence
sauvegardée.

## Chargement et repli complet

La sélection de la nouvelle source exige une image chargée et les dimensions
décodées exactes. L'illustration, ses contacts, ses occlusions et la visibilité
du pilote changent ensemble. Le diagnostic du propriétaire
`drawTraversalWorldV231` utilise la même condition que le dessin effectif.

Si la nouvelle image est absente, incomplète ou de mauvaises dimensions, le
renderer conserve la source catalogue entière et sa politique historique
`unresolved-station`. Il n'ajoute alors ni personnage au centre de la cargaison,
ni liaison inventée vers le treuil, la cage ou l'établi. Les anciens profils
V252–V258 ne sont pas réécrits pour masquer cette différence. Un véhicule
stationné utilise la même source disponible, sans occupant.

## Vérification

Le [test V261](../tests/homeworld-utility-stations-v261.test.mjs) contrôle les
empreintes, l'alpha, les cinq points observés, le chargement, les longueurs des
membres, le bassin et les diagnostics de support. Il exécute aussi les vraies
fonctions `drawTraversalWorldV231` et `drawTransportPoseV238`, extraites sans
réécriture, avec uniquement le terrain et le dessin des calques remplacés par
des espions. Le test vérifie les quatre états d'image et les passes réelle et
stationnée. L'état de simulation, le catalogue et l'apparence restent identiques.

La matrice comprend **5 778 poses** : trois véhicules, 107 demandes d'apparence,
deux sens, trois vitesses et trois zooms. Les 107 entrées regroupent les six
morphologies natives avec quatre demandes de gabarit et les 83 corps modulaires.
Le normaliseur peut ramener certaines demandes de gabarit à `balanced` ; elles
ne sont donc pas annoncées comme 107 anatomies distinctes.

| Mesure | Résultat |
| --- | ---: |
| Erreur maximale sur un contact ajusté | `0,0000095913` pixel monde |
| Réglage supplémentaire maximal d'une prise, à zoom 1 | `2,6432` unités |
| Réglage supplémentaire maximal d'un appui, à zoom 1 | `15,1088` unités |
| Tests V261 et propriétaire Canopy V260 | 7 réussis |
| Régressions ciblées de rendu V253/V258 | 4 réussies |
| Contrôles finaux ciblés sur le runtime stabilisé | 11 réussis |
| Recette Chromium consolidée | 144 cas, 126 images chargées |

Les 11 contrôles finaux recouvrent une partie des passages précédents ; leurs
comptes ne s'additionnent pas comme des tests distincts. Le contrôle TypeScript
du module et du renderer avec les options strictes du projet passe, ainsi que
le lint des fichiers concernés. Aucun build complet Next n'est revendiqué.

Les régressions incluent le siège passager du Skiff, les reflets de la capsule,
les cabines fermées et les anciennes images sans faux conducteur. Le test du
propriétaire Canopy conserve ses contrôles d'activation, de repli, d'immobilité
occupée, de pause, de mouvement réduit, de retour et de deux canvases indépendants.

La [recette Chromium](../scripts/qa-utility-stations-v261.mjs) utilise le vrai
renderer Canvas et les images réelles. Elle couvre, par véhicule, les six corps
natifs et deux corps modulaires dans les deux sens et à trois vitesses, puis le
mouvement réduit et le stationnement. Chaque repli force l'échec de chargement
de la nouvelle source ; les pixels avec et sans occupant demandé doivent être
strictement identiques.

Le [dernier passage consolidé](../production/freeroam-continuation-v261/utilities/browser/attempts/2026-12-10T13-27-43.588Z/report.json)
a terminé les **144 cas** et chargé **126 images**, sans erreur JavaScript ni
image manquante. Les empreintes des dépendances sont identiques avant et après
la recette, puis ont été revérifiées à la clôture du reçu. La distance de la
matrice est réinitialisée à 137 pour chaque modèle ; les essais de mouvement
réduit sont séparés. Les trois replis sur la source historique conservent une
égalité exacte des pixels avec et sans occupant demandé.

Les reçus et galeries sont sous
[`production/freeroam-continuation-v261/utilities/`](../production/freeroam-continuation-v261/utilities/).
Le reçu de vérification distingue les passages intermédiaires et le passage
consolidé. Les captures des six anatomies, des deux corps modulaires et les
détails ont été inspectés ; ce constat reste une revue de composition par
l'assistant, et non une validation artistique humaine.

Cette livraison ne déclare ni nouvelles animations de forge, de levage ou de
chargement, ni campagne parcourue intégralement, ni certification de fidélité
1:1. L'orientation opposée reste le reflet de la vue unique illustrée.

# La Longue Chasse · progression au 14 décembre 2026

[Télécharger le classeur de 26 feuilles](./PROGRESSION.xlsx) · [Règles de lecture et vérifications](./README.md)

**112 lignes raccordées sur 213 (52,6 %)** dans l’inventaire du 3 décembre. Parmi elles, 90 portent encore une note de suivi. Les éléments ont des durées et des coûts différents. Il serait trompeur d’en déduire un pourcentage de finition du jeu.

Base observée [main 21b9dd01](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7) · [#341 631fafb1](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/631fafb16eeeabc5fd8926ede0f139461fa25a48) examinée séparément. Les preuves supplémentaires sont attribuées à leurs révisions. Les lignes de différentes tables peuvent concerner les mêmes éléments.

## Écart depuis le [bilan précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/07d8a5988dd4d709a697a3f977e94f1e91c93f12/production/progression-20261214)

| Mesure | Avant | Maintenant | Gain | Périmètre |
|---|---:|---:|---:|---|
| [Scénarios SYS02 documentés](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) | 100 / 146 | 109 / 146 | +9 | Contrôles du modèle, du stockage et du rendu serveur. Les sept preuves partielles restent ouvertes. |
| [Approches distinctes avec extraction V4](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603665) | 3 / 240 | 240 / 240 | +237 | Le premier lot était un échantillon de trois voies. Les réexécutions sont dédupliquées. |
| [Missions documentées jusqu’au retour](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213527) | 2 / 20 | 3 / 20 | +1 | Seules les missions avec une extraction sont comptées. |
| [Enquêtes du lot avec trajet continu](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213218) | 0 / 2 | 2 / 2 | +2 | Les quatre essais avec position initialisée près du repère ne constituaient pas un trajet. |
| [Contrats physiques spécialisés](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/clan-war-rts-bible-audit-v243.md) | 16 / 24 | 16 / 24 | +0 | Les 24 aperçus ne modifient pas les règles des scénarios encore génériques. |
| [Exigences intégralement closes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 0 / 246 | 0 / 246 | +0 | Les essais supplémentaires ne suffisent pas à satisfaire tous les critères R7. |

## Ce qui progresse dans cette version

- **Amengi** · [depuis un journal vierge](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213527), P01 puis P02 ont été terminés aux commandes dans Chromium. P03 s’ouvre après rechargement. Sa disponibilité ne valide pas son parcours.
- **Carte stellaire** · [le dossier de reconnaissance](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49243986201/job/151497155053) sépare les voies reconnues des régions avec extraction. Un repli ne débloque pas la suite. Les noms des régions verrouillées y restent cachés.
- **Exploration** · [les 240 extractions sur 240](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603665) couvrent 40 mondes en V4. Le contrôle porte sur les déplacements, les objectifs, la navette et l’écriture du retour. Les résultats V2 restent séparés.
- **Mémorial** · [les huit secteurs](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241839567/job/151489991275) distinguent les traces découvertes des souvenirs achevés. Les 80 issues actuelles et neuf versions anciennes ont été relues à partir de registres préparés.
- **Guerre de clans** · [les 24 mandats](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49242074848/job/151490773464) se consultent sans interrompre la partie en pause. 8 attendent encore leurs règles propres. Les scénarios W3-RTS10, W3-RTS18, W3-RTS19, W3-RTS20, W3-RTS21, W3-RTS22, W3-RTS23, W3-RTS24 sont détaillés dans le classeur.
- **Temple des Trois Ombres** · les trois affrontements de la triade avancent en temps réel. L’avertissement est suspendu si le jeu perd le focus. Les acteurs dans la scène de chasse et le téléphone physique restent à qualifier.
- **Abordage** · le chasseur peut déposer un blessé sur un appui stable et revenir le chercher. Seul le retour au sas compte pour l’évacuation.
- **Vaisseau du clan** · les postes de la volière et de la baie de reconnaissance partagent un budget temporaire dans `/dev`. On peut tester les deux ateliers sans engager la campagne.
- **Voyages** · 109 scénarios disposent maintenant d’une preuve sur 146. Les 37 autres se répartissent entre 7 cas partiels et 30 cas sans preuve retenue.

## Évolution de la campagne

| Relevé | Missions raccordées | Taux | Partielles | Voisines | Sans raccord | Transverses raccordées |
|---|---:|---:|---:|---:|---:|---:|
| [2026-11-22](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261122.json) | 26 / 68 | 38,2 % | 9 | 26 | 7 | 1 / 13 |
| [2026-11-27](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261127.json) | 67 / 68 | 98,5 % | 1 | 0 | 0 | 45 / 138 |
| [2026-12-03](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261203.json) | 67 / 68 | 98,5 % | 1 | 0 | 0 | 45 / 145 |

Les trois inventaires suivent 68 missions. Le périmètre des fiches transverses a grandi entre les relevés. Le dernier relevé de campagne précède les changements décrits ici.

## Mesures par périmètre

| Mesure | Constat | Taux | Écart au total | Lecture |
|---|---:|---:|---:|---|
| [Lignes raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261203.json) | 112 / 213 | 52,6 % | 101 | Chaque identifiant du 3 décembre compte une fois. Les lots varient en taille. Une ligne raccordée peut avoir des réserves. |
| [Missions raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261203.json) | 67 / 68 | 98,5 % | 1 | Seul le Temple des Trois Ombres reste partiel. Vérifier la chasse, les animations et le tactile physique. |
| [Fiches transverses raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/production/INVENTAIRE_BIBLE_20261203.json) | 45 / 145 | 31,0 % | 100 | Ces fiches portent aussi sur les options, l’art, les modes et les suites de campagne. |
| [Travaux entamés sur main](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 22 / 246 | 8,9 % | 224 | Base 21b9dd01. Un travail entamé reste à valider. |
| [Travaux entamés avec #341](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 29 / 246 | 11,8 % | 217 | Sept lignes d’abordage avancées, sans changement des critères de clôture. |
| [Critères entièrement clos](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 0 / 246 | 0,0 % | 246 | Approfondissements R7 seulement. Le jeu antérieur à R7 est hors de cette mesure. |
| [Scénarios avec preuve dans le registre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/approfondissement-systemique-20261207/SYS02-MATRICE-QA-R1-20261208.csv) | 93 / 146 | 63,7 % | 53 | Matrice SYS02 R1, modèle et navigateur isolé. Les recettes partielles ne sont pas validées. |
| [Avec les nouveaux tests SYS02](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) | 109 / 146 | 74,7 % | 37 | Nouveaux contrôles du modèle, du rendu serveur ou du stockage. Voir chaque preuve dans la feuille Voyages. |
| [Adaptations natives](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/amengi/campaigns.json) | 20 / 20 | 100,0 % | 0 | Les adaptations totalisent 128 objectifs. Les versions intégrales de la Bible restent à produire. |
| [Parcours documentés jusqu’au retour](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213527) | 3 / 20 | 15,0 % | 17 | P01 et A01 sont déjà documentés. P02 a été traversé depuis P01 avec reprise vers P03 dans Chromium isolé. |
| [Objectifs des parcours documentés](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213527) | 18 / 128 | 14,1 % | 110 | Seuls les objectifs des chapitres parcourus en entier sont comptés, extraction comprise. |
| [Types d’objectifs des parcours documentés](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213527) | 5 / 6 | 83,3 % | 1 | Une famille est couverte si au moins une mission parcourue la contient. Le duel de fin reste à contrôler. |
| [Quêtes documentées aux commandes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/qa/homeworld-v245/verification-summary.json) | 1 / 200 | 0,5 % | 199 | Le rapport V245 décrit « Le traîneau disputé » en 8 actes. Les 7 scénarios navigateur ne correspondent pas à autant de quêtes complètes. |
| [Branches de décision auditées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/qa/homeworld-v245/verification-summary.json) | 406 / 406 | 100,0 % | 0 | Contrôle des 203 décisions du catalogue. Ne garantit pas l’accès physique à tous les lieux. |
| [Dénouements du cycle historique au clavier](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/derniers-regards/README.md) | 80 / 80 | 100,0 % | 0 | Campagne antérieure à 390 et 1 250 px. La série plus récente porte sur 11 quêtes, dont certaines ont été réécrites. |
| [Dénouements actuels relus au mémorial](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241839567/job/151489991275) | 80 / 80 | 100,0 % | 0 | Chronique isolée dans Chromium, première issue à 390 px, seconde à 1 280 px. Registres préparés, sans rejouer les quêtes. |
| [Anciens témoignages préservés en lecture](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241839567/job/151489991275) | 9 / 9 | 100,0 % | 0 | Vérification du titre et de la première issue dans les sauvegardes antérieures aux neuf réécritures. |
| [Souvenirs illustrés dans le lecteur](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/LastLooksPanel.tsx) | 6 / 40 | 15,0 % | 34 | Trois images pour chacun des six dossiers illustrés. Les autres ont une transcription. Ce choix peut être intentionnel. |
| [Enquêtes à pied dans le moteur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213218) | 2 / 2 | 100,0 % | 0 | ARGOS et Mustang. Commandes simulées de l’insertion au retour, sans repositionner le chasseur. Les autres contrats terrestres sont hors de ce test. |
| [Approches du relevé V2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/planetes-vivantes-20261210/native-scene-validation-v2.json) | 240 / 240 | 100,0 % | 0 | Essai historique de parcours et de reprise. Chaque voie est reprise séparément pour les contacts V4. |
| [Extractions V4 avec retour enregistré](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603665) | 240 / 240 | 100,0 % | 0 | Voies haute et basse sur trois régions par monde. Le premier relevé V4 testait 3 approches. Commandes du moteur, stockage en mémoire et départs reproductibles. |
| [Mondes avec six retours V4](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603665) | 40 / 40 | 100,0 % | 0 | Un seul échec suffit à laisser le monde ouvert. Les menus orbitaux, le tactile et la fidélité visuelle demandent des essais distincts. |
| [Fiches de mandat consultables](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) | 24 / 24 | 100,0 % | 0 | Aperçu de la carte, du rang et de l’objectif. La préparation du mandat ne se déclenche pas à la sélection. |
| [Contrats dédiés · Blooded](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/clan-war-rts-bible-audit-v243.md) | 16 / 20 | 80,0 % | 4 | La carte et le texte du mandat existent aussi pour les scénarios génériques. Les deux issues sont à rejouer séparément. |
| [Contrats dédiés · Elite](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/clan-war-rts-bible-audit-v243.md) | 0 / 4 | 0,0 % | 4 | La carte et le texte du mandat existent aussi pour les scénarios génériques. Les deux issues sont à rejouer séparément. |
| [Scénarios RTS avec contrat physique dédié](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/tests/clan-war-rts-ice-missions-v243.test.mjs) | 16 / 24 | 66,7 % | 8 | Les contrats sont distincts des 108 dossiers narratifs, RTS et trimodes. Huit scénarios restent à spécialiser. |
| [Packs optionnels sélectionnables](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/systems/pitDlcCatalogue.generated.json) | 199 / 201 | 99,0 % | 2 | Le catalogue marque le choix possible. Vérifier les licences du joueur et le chargement des packs séparément. |
| [Études graphiques validées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/pitWorkbookAnimationsV100.json) | 52 / 52 | 100,0 % | 0 | Ce lot de deux combattants ne préjuge pas de la validation de chaque duel. |
| [Emplacements avec fichier](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/public/audio/manifest.json) | 41 / 81 | 50,6 % | 40 | Les autres emplacements utilisent 35 replis procéduraux et 5 silences. Un repli peut être volontaire. |
| [Effets](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/public/audio/manifest.json) | 27 / 61 | 44,3 % | 34 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Ambiances](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/public/audio/manifest.json) | 10 / 11 | 90,9 % | 1 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Musiques](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/public/audio/manifest.json) | 4 / 9 | 44,4 % | 5 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Images V16 et V17 approuvées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/shipBoardingArtV16.json) | 0 / 19 | 0,0 % | 19 | Les deux atlas d’abordage attendent une comparaison en mouvement. Une image chargée ne suffit pas. |
| [Candidats V5 approuvés à 1:1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/loreCoverageCandidatesV5.json) | 0 / 48 | 0,0 % | 48 | Registre de recherche. Certaines entrées ne sont pas des individus yautja. Aucun déblocage fondé sur une référence seule. |

## Campagne par rang

| Rang | Raccordées | Partiel | Taux | Avec note parmi les raccordées |
|---|---:|---:|---:|---:|
| Youngling | 6 / 6 | 0 | 100,0 % | 6 |
| Unblooded | 9 / 9 | 0 | 100,0 % | 8 |
| Young Blood | 4 / 5 | 1 | 80,0 % | 3 |
| Blooded | 31 / 31 | 0 | 100,0 % | 16 |
| Elite | 8 / 8 | 0 | 100,0 % | 4 |
| Elder | 5 / 5 | 0 | 100,0 % | 5 |
| Ancient | 3 / 3 | 0 | 100,0 % | 3 |
| Ancient, épilogue | 1 / 1 | 0 | 100,0 % | 1 |

## Fiches transverses par famille

Les 17 familles ci-dessous servent à lire le relevé du 3 décembre. Elles ne modifient pas les statuts de la Bible. Chaque identifiant compte une seule fois. Le rattachement complet d’une famille peut encore laisser des réserves.

| Famille | Raccordées | Partielles | Taux | Avec note parmi les raccordées |
|---|---:|---:|---:|---:|
| Contrats terrestres | 0 / 60 | 60 | 0,0 % | 0 |
| Rites, héritage et fin de voie | 0 / 4 | 4 | 0,0 % | 0 |
| Origines et formation | 8 / 9 | 1 | 88,9 % | 8 |
| Chasses et exploration | 2 / 9 | 7 | 22,2 % | 2 |
| The Isles, PIT et campagnes annexes | 0 / 4 | 4 | 0,0 % | 0 |
| Warp et autres époques | 1 / 8 | 7 | 12,5 % | 1 |
| Carte stellaire et vaisseaux | 0 / 4 | 4 | 0,0 % | 0 |
| Équipement de chasse | 5 / 5 | 0 | 100,0 % | 5 |
| Atelier, récolte, canopée et galerie | 0 / 2 | 2 | 0,0 % | 0 |
| Personnalisation et optique | 7 / 8 | 1 | 87,5 % | 7 |
| Montures et véhicules | 14 / 15 | 1 | 93,3 % | 14 |
| Chenil, compagnons et équipiers | 4 / 5 | 1 | 80,0 % | 4 |
| Langue, noms et glossaire | 3 / 3 | 0 | 100,0 % | 2 |
| Sons, décors et effets | 1 / 4 | 3 | 25,0 % | 1 |
| Sprites et fidélité visuelle | 0 / 2 | 2 | 0,0 % | 0 |
| Coopération en campagne | 0 / 1 | 1 | 0,0 % | 0 |
| Page de développement | 0 / 2 | 2 | 0,0 % | 0 |

À la date du relevé, les contrats terrestres T-CT représentaient **60 des 100 fiches transverses partielles**. Parmi eux, 52 demandaient encore le raccord de la chasse, de l’affrontement et des récompenses. Le terrain pouvait déjà être accessible. Il faut rejouer le trajet et le retour avant toute clôture.

### Contrats terrestres au 14 décembre

**54 sur 60** ont une définition de chasse ou de duel dédiée sur la branche examinée. On trouve 47 entrées dans les [fiches V208](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/systems/earthFieldHuntsFichesV208.ts) et 7 autres [identifiants de chasse](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/systems/earthFieldHunts.ts). Une définition ne prouve ni le dénouement ni l’écriture du retour.

Dans les [deux enquêtes en temps réel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7d97fc27c025a4e0d09eada5639b4591d647dabc/tests/earth-evidence-native-v1.test.mjs), la mine ARGOS (09C) et les gravures du Mustang (15B), la preuve doit être récupérée au bon moment avant le départ de la navette. La paroi et Hanne Lund restent intactes. Deux [trajets continus dans le moteur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49240690598/job/151486213218) complètent les essais aux repères. La lisibilité sur appareil et le retour dans une campagne navigateur restent à vérifier.

Les [quatre variantes de Patagonie](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/TERRE_FICHES_MISSIONS_20261122.md) 20A, 20B, 20C et 20E exigent une vérification distincte des conditions de partie, du duel ou de la chasse libre. La variante 20D figure déjà dans les 54 définitions.

## Approfondissements par priorité

| Niveau | Exigences | Partielles sur main | Avec #341 | À démarrer | Closes |
|---|---:|---:|---:|---:|---:|
| P0 | 139 | 20 | 26 | 113 | 0 |
| P1 | 79 | 2 | 2 | 77 | 0 |
| P2 | 28 | 0 | 1 | 27 | 0 |

Le registre R7 ne prévoit aucune ligne P3. Un zéro ici indique l’absence de preuve pour cette extension. Un système de base peut déjà être jouable.

## Les 19 systèmes et les trois opérations transversales

| Lot | Entamé avec #341 | P0 | P1 | P2 | Premier travail à vérifier |
|---|---:|---:|---:|---:|---|
| SYS-01 · Chasse et trophées | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS01-R6-01 · Fixer les autorités de cible, de rencontre, de prise et les frontières des modes. |
| SYS-02 · Voyages spatiaux | 0 / 12 | 0 / 9 | 0 / 3 | 0 / 0 | SYS02-R5-01 · Fixer révision cible, autorités de voyage, identités et table d’alias clan. |
| SYS-03 · Exploration planétaire | 1 / 12 | 0 / 4 | 1 / 6 | 0 / 2 | SYS03-R1-01 · Fixer les propriétaires et le schéma des nouvelles instances |
| SYS-04 · Compagnons et acolytes | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS04-R6-01 · Fixer identité, propriétaires et axes d'engagement |
| SYS-05 · Guerre et occupation | 0 / 12 | 0 / 6 | 0 / 4 | 0 / 2 | SYS05-R1-01 · Fixer propriétaire, contexte et activation explicite de l'extension |
| SYS-06 · Honneur et Enforcers | 7 / 12 | 6 / 6 | 1 / 4 | 0 / 2 | SYS06-R1-01 · Inventorier producteurs et propriétaires réels ; corriger les annonces documentaires obsolètes. |
| SYS-07 · Blessures, mort et secours | 0 / 12 | 0 / 8 | 0 / 2 | 0 / 2 | SYS07-R3-01 · Fixer sélection et compatibilité des quatre politiques |
| SYS-08 · Armes et modularité | 1 / 12 | 1 / 8 | 0 / 3 | 0 / 1 | SYS08-R6-08 · Réconcilier entretien, devis et matériaux avec la forge native |
| SYS-09 · Économie et acquisition | 1 / 12 | 1 / 7 | 0 / 4 | 0 / 1 | SYS09-R3-03 · Devis révisés et réservations |
| SYS-10 · Montures et véhicules | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS10-R5-01 · Fixer propriétaires, identités et frontières des branches |
| SYS-11 · Habitations et Clan Ships | 0 / 12 | 0 / 6 | 0 / 5 | 0 / 1 | SYS11-R3-01 · Fixer hôtes, propriétaires et versions des deux plans |
| SYS-12 · Quêtes et ramifications | 0 / 12 | 0 / 6 | 0 / 4 | 0 / 2 | SYS12-R2-01 · Fixer instance d'arc, version, propriétaire et réception des faits |
| SYS-13 · IA et écosystèmes | 0 / 12 | 0 / 6 | 0 / 5 | 0 / 1 | SYS13-R2-01 · Fixer propriétaires, identités et frontières R3/R5A |
| SYS-14 · THE PIT | 6 / 12 | 6 / 7 | 0 / 4 | 0 / 1 | SYS14-R4-01 · Fixer propriétaires de carrière, identités et frontières de modes. |
| SYS-15 · Rangs et responsabilités | 0 / 12 | 0 / 5 | 0 / 5 | 0 / 2 | SYS15-R4-01 · Cartographier rang de profil, chronique, honneur et droits |
| SYS-16 · Chronologie et héritiers | 0 / 12 | 0 / 5 | 0 / 5 | 0 / 2 | SYS16-R4-01 · Réconcilier les horloges et propriétaires sur les révisions d'intégration choisies |
| SYS-17 · Furtivité, alarmes et poursuite | 6 / 12 | 6 / 7 | 0 / 4 | 0 / 1 | SYS17-R2-01 · Cartographier producteurs, cellules et propriétaires de scène/temps |
| SYS-18 · Transitions et cinématiques | 0 / 12 | 0 / 9 | 0 / 3 | 0 / 0 | SYS18-R5-01 · Fixer les propriétaires, opérations et ancres de chaque raccord. |
| SYS-19 · Abordage et fins de mission | 7 / 12 | 6 / 6 | 0 / 4 | 1 / 2 | SYS19-R6-01 · Fixer hôtes, versions, identités d’engagement et propriétaires de règlement |
| INT-01 · Expédition, piste et secours | 0 / 6 | 0 / 4 | 0 / 2 | 0 / 0 | INT01-R7-01 · Fixer l'admission de l'annexe et son propriétaire sans réinterpréter la chasse régionale |
| INT-02 · Convoi, abordage et poste | 0 / 6 | 0 / 5 | 0 / 1 | 0 / 0 | INT02-R7-01 · Fixer l’admission poste–combat piloté–abordage et le propriétaire du règlement durable. |
| INT-03 · Rivalité du PIT et responsabilité | 0 / 6 | 0 / 4 | 0 / 2 | 0 / 0 | INT03-R7-01 · Fixer admission de la séance, identités et observation narrative compatible avec les modes Pit |

## Nouveaux contrôles de voyage

Sur les 146 scénarios, 93 disposaient déjà d’une preuve dans le registre. Les 16 nouveaux cas portent le cumul à 109. Les sept recettes partielles restent à part. Le journal d’origine reste inchangé.

- [SYS02-R1-QA-001](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Les droits remis au chantier ne permettent pas encore un départ (Modèle)
- [SYS02-R1-QA-004](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Trois voyageurs consentants dépassent les deux places à bord (Capacité)
- [SYS02-R1-QA-006](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Le fret prêté reste au prêteur après arrimage (Propriété)
- [SYS02-R1-QA-007](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Le plein de l’aller seul ne garantit pas la réserve du retour (Réserve)
- [SYS02-R1-QA-008](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Après annulation et relecture, le débit est remboursé une seule fois (Registre V87 simulé)
- [SYS02-R1-QA-011](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Pour atteindre Tempest, chaque liaison doit être réellement parcourue (Modèle)
- [SYS02-R1-QA-012](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Le risque apparaît sur Pelagos–Tempest et l’accord W3-S18 est propre à cette liaison (Rendu serveur et reprise)
- [SYS02-R1-QA-017](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Le tirage initial, même absent, survit à un export et une reprise (Modèle)
- [SYS02-R1-QA-018](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Incident en attente, progression et repli bloqués dans le modèle et le panneau (Modèle et rendu serveur)
- [SYS02-R1-QA-019](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Deux commandes A et une reprise ne produisent qu’un retard et un reçu (Commandes et stockage)
- [SYS02-R1-QA-024](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · À propulsion nulle, la balise survit à la reprise sans arrivée automatique (Modèle et reprise)
- [SYS02-R1-QA-026](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Un casier vide empêche la réparation de la coque diagnostiquée (Casier)
- [SYS02-R1-QA-027](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · Une seule réparation et un seul débit après reprise (Reprise et économie)
- [SYS02-R1-QA-034](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49241417050/job/151488603317) · L’échec d’écriture empêche la validation d’un choix et le débit du kit (Stockage simulé)
- [SYS02-R1-QA-035](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Un carnet futur bloque le repli sur la copie de secours et la réécriture (Import et stockage)
- [SYS02-R1-QA-036](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Une autre campagne propriétaire du même modèle ne peut reprendre le voyage (Import et identité)

## Volumes complémentaires

| Périmètre | Nombre | Portée |
|---|---:|---|
| [Monde natal · Quêtes V245](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/systems/homeworldQuestCatalogueV245.ts) | 200 | 10 régions, 160 chasses et 40 respirations. Les versions V244 ont les mêmes identifiants. |
| [Carte stellaire · Astres](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/planetes-vivantes-20261210/catalogue-planetaire-v1.json) | 92 | 18 systèmes et 7 secteurs. 8 chasses historiques, 40 reconnaissances et 44 astres orbitaux. Une station ou une géante gazeuse n’exige pas un terrain de chasse. |
| [Exploration · Régions](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/docs/campagne/planetes-vivantes-20261210/catalogue-regions-v2.json) | 120 | 40 mondes, 80 surfaces, 40 intérieurs et 240 routes. |
| [The Isles · Principales](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/islesGrayhavenCampaignV1.json) | 16 | Verdant ouvre la campagne. Les sept autres missions de l’arc et les huit de Grayhaven complètent cette liste. |
| [The Isles · Annexes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/islesStoryAnnexesV2.json) | 30 | 3 familles répétables suivies à part. Le volume ne mesure pas le multijoueur. |
| [Réserve · Secteurs définis](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/tests/reserve-hunt-habitat-all-sectors-v3.test.mjs) | 28 | Quatre mondes, huit secteurs antérieurs et vingt ajouts V3. Le test parcourt cinq ajouts par monde. |
| [Réserve · Modèles V9](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/reserveIslesNativeArtV9.json) | 8 | Revue visuelle en attente. Les modèles ne fournissent aucune animation native. |
| [Guerre de clans · Dossiers](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/tests/clan-war-source-dossiers-v117.test.mjs) | 108 | Douze campagnes et 48 dossiers narratifs, 24 RTS et 36 trimodes. Un dossier ne valide pas chaque mode. |
| [PIT · Packs facultatifs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/systems/pitDlcCatalogue.generated.json) | 201 | Les deux exceptions au choix dans ce catalogue sont kok-warlord et stone-heart. |
| [Art V85 · PNG distincts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/recentSpriteLibraryV85.json) | 1396 | 1711 entrées de catalogue. Les poses statiques peuvent partager un même PNG. Leur présence ne prouve ni l’animation ni le placement. |
| [Montures · Clips référencés](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/userHunterMountAnimations.json) | 10 | 2 montures, 60 poses. Validation en mouvement encore ouverte. |
| [Langue et culture · Candidats à relire](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2a460e96c480514dd48d32866322871ea84653cb/app/game/data/loreCoverageCandidatesV5.json) | 48 | Séparer l’individu, le clan, l’édition et la morphologie. N’attribuer aucun mot ni glyphe à la langue attestée sans source. |

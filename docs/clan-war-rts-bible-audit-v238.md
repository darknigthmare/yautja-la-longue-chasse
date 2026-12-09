# RTS continu face à la Bible — contrats physiques V238

## Base, méthode et portée

Travail du 4 décembre 2026 à partir de la base publiée **47f2f37**, sur la
branche **feat/clan-war-rts25d-assault-art**. Ce document décrit les ajouts
du moteur et leurs preuves de comportement. L'interface, le dessin Canvas,
les images et la protection du stockage local sont intégrés séparément :
les tests Node décrits ici ne constituent ni un contrôle du navigateur ni
une mesure de fréquence d'images.

La référence reste [clanWarBibleV6Source.json](../app/game/clanWarBibleV6Source.json),
classeur **Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx**, SHA-256
**87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183**.
Les termes W3-METH02/03/08 désignent des propositions de conception du projet
et des valeurs de prototype. Les secondes, distances, PV, vitesses et
capacités numériques ajoutées ci-dessous sont des réglages du jeu continu,
pas des statistiques canoniques.

Consignes consultées : AGENTS.md, docs/GAMEDEV_AGENT_GUIDE.md, le manifeste
épinglé docs/gamedev-skill-sources.json et le guide TypeScript du Next installé.
Les références externes épinglées IA/sauvegarde, déjà tentées, n'étaient pas
accessibles. Les sources et exemples locaux ont permis de continuer sans
migration de dépendances.

L'[audit V237](clan-war-rts-bible-audit-v237.md) conserve la matrice détaillée
des 24 scénarios, des 18 structures, des rôles et des ordres historiques.
V238 ajoute les contrats **RTS07, RTS08, RTS12 et RTS16**. Il ne requalifie
pas rétroactivement les autres variantes ou les anciens exercices en contrats
entièrement simulés.

## Sources précises et décisions

| Mandat et carte | Cellules de référence | Contraintes reprises | Adaptation explicite du terrain continu |
| --- | --- | --- | --- |
| **W3-RTS07**, Scénarios RTS ligne 12 ; **MAP04**, Cartes ligne 9 | E12/I12/J12/K12/L12 ; H9/I9 de la carte | Émission à interrompre, récupération du boîtier ou capture de l'opérateur, fuite vers la toiture, panneaux destructibles, opposition entre destruction rapide et récupération intacte. | Un U05 rival déjà présent devient l'opérateur. Deux alliés présents le maîtrisent ; un seul acteur assure ensuite l'escorte. U20 coupe le relais sur place. Détruire l'antenne encore alimentée sacrifie le boîtier raccordé ; après coupure propre, le boîtier détaché reste intact. |
| **W3-RTS08**, ligne 13 ; **MAP04**, ligne 9 | E13/I13/K13/L13 ; H9/I9 de la carte | Deux issues, personnes et pièces distinctes, pièces légères et stock lourd, toiture annoncée avant fermeture réelle d'un trajet, détour restant disponible, comptage des retours et abandons. | Deux U17 et un U06 du déploiement source sont placés comme personnes isolées. Deux lots légers et un lot lourd sont identifiés ; le lourd exige U19. Une issue est déjà balisée ; U06 doit marquer l'autre sur place. La chute crée un volume opaque et solide et peut ensevelir personnes, pièces ou RAV. |
| **W3-RTS12**, ligne 17 ; **MAP06**, ligne 11 | E17/I17/K17/L17 ; G11 de la carte | Deux groupes, pont de racines réservé aux gabarits légers, gué large pour les porteurs, couverture qui change de rive physiquement, sorties respectives et repli partiel précis. | Les U06 et U19 source forment les deux groupes nommés. Le fleuve devient une barrière réellement infranchissable hors des deux passages. U19 ne peut contourner la restriction par un déplacement générique. Le soutien U25 conserve une sortie commune distincte. |
| **W3-RTS16**, ligne 21 ; **MAP08**, ligne 13 | E21/I21/J21/K21/L21 ; H13/I13 de la carte | Deux feux maintenus simultanément, pièces disponibles à acheminer, transports déjà en route, attaque frontale et débordement, interruption/sabotage, vent affectant les longues lignes de tir. | Deux U20 du déploiement portent chacun un kit identifié. U06, ou un U28 réellement recruté et payé ensuite, maintient un feu. Les transports côtiers parcourent une route et attendent les deux signaux pour leur dernière approche. Les ennemis existants sont répartis entre attaque et débordement ; aucune vague gratuite n'est créée. |

Les textes **W3-R16, C21**, **R17, C22**, **R18, C23** et **R19, C24**
imposent des personnes, pièces, délais et opérateurs effectifs. Les dispositifs
de ces missions sont des pièces déjà disponibles et des sites scénarisés ;
ils ne créent pas gratuitement un catalogue de structures Sxx.

**W3-R20, C25** impose un retour par une vraie sortie.
**W3-METH09, C14** distingue réussite, fin et interruption. Les évacuations
individuelles peuvent donc précéder les objectifs ; une sortie de tout le
monde avec contrat incomplet donne un **repli**, jamais une victoire.

### Contrats historiques consultés

[clanWarSpecializedV107.ts](../app/game/systems/clanWarSpecializedV107.ts)
contient un bateau et une navette avec positions, phases, passagers,
chargements et trajets. Leurs places et certains stocks initiaux sont
explicitement des hypothèses d'exercice, pas des valeurs W3 à recopier
sans distinction.

[clanWarWorksV6.ts](../app/game/systems/clanWarWorksV6.ts) traite le pont
S08 par ancrages, capacité et passages individuels. Sa source **S08,
ligne 13**, donne 14 RAV / 2 d'entretien / 3 tours et U12. Le pont de
racines V238 est un **passage préexistant de RTS12** : il n'est pas une
construction S08 offerte.

De même, **S12, ligne 17**, donne 12 / 2 / 2 et U28 ; **S09, ligne 14**,
16 / 2 / 3 et U25 ; **S18, ligne 23**, 22 / 3 / 3 et U26. La présence
de feux et de transports de mission ne vaut ni atelier de relais, ni quai
constructible, ni fabrique de véhicules ou de renforts.

## Comportements livrés

### Relais RTS07

Les deux panneaux ont une collision réelle tant que leur intégrité reste
positive. L'ordre de destruction utilise les portées, attaques et délais
réels des acteurs source. Les tirs distants débitent **0,2 RAV par tir**
dans le même registre de munitions que le combat ordinaire. Les effets
portent les vrais identifiants de tireur et de dispositif.

Un artisan U20 doit rejoindre le relais et y travailler avant la récupération
du boîtier. Le porteur prend ensuite l'objet sur place ; l'objet suit son
acteur, tombe à sa mort et ne revient que si ce porteur atteint la sortie.
Il n'existe pas de validation parallèle par les trois anciens objectifs
génériques.

L'opérateur est le **même U05 rival** du déploiement. Une menace effectivement
observée déclenche un trajet vers sa sortie de toiture. Deux personnes
sélectionnées et proches peuvent le retenir pendant la capture ; une garde
hostile au contact bloque l'accomplissement. Il n'est ni cloné, ni remplacé
par un allié à statistiques différentes, ni déclaré mort pour simuler sa capture.

Une escorte doit réellement le faire marcher. À l'extraction, elle avance
suffisamment à l'intérieur pour ne pas rester bloquée au bord avec le
captif dehors. Le captif conserve son identité et son camp source ; le
contrat le traite comme non-combattant capturé. Il ne tire plus, n'est plus
une cible hostile et ne conteste plus les dépôts, lots ou ouvrages.

La destruction rapide d'une antenne encore active neutralise l'émission
mais détruit le boîtier raccordé. Si la coupure propre a déjà eu lieu,
le boîtier détaché est préservé, y compris s'il est déjà revenu. Le rapport,
la cible et le choix visuel distinguent ces deux cas.

### Effondrement RTS08

La toiture est choisie sur un trajet initial réel et possède une empreinte
rectangulaire. La création vérifie qu'après sa chute les sites essentiels
et la sortie restent reliés. Les postes logistiques fixes sont hors de
cette empreinte ; une construction ne peut être placée dans la zone
fragilisée.

L'avertissement précède la chute. À la chute, le volume devient solide
et opaque : les trajets présents sont recalculés, les destinations ou
points futurs de file devenus impossibles sont annulés et les ordres
tactiques invalides ne survivent pas dans une sauvegarde.

Une personne sous l'empreinte devient une perte réelle. Les pièces prises
sous les décombres restent perdues à cette position. Un lot de RAV transporté
peut également être enseveli : il reste compté dans le registre fini, sans
crédit automatique, déplacement hors des décombres ou récupération à travers
le sol. Les reprises acceptent ces corps et lots uniquement dans les zones
d'effondrement reconstruites depuis la source validée.

Les trois lots, les deux personnes de la cour et l'éclaireur de la toiture
sont distincts. La réussite complète exige leurs retours effectifs, avec
les issues balisées. Un repli plus tôt donne le détail des personnes et lots
restants, sans effacer ces pertes ni inventer une récompense.

### Routes et groupes RTS12

Trois bandes d'eau bloquent la traversée hors du pont de racines et du gué.
La navigation utilise les obstacles réels, y compris lors d'un ordre
ordinaire, d'une patrouille ou d'une reprise de trajet. Une géométrie
dérivée ferme le pont pour U19 et pour une charge de gabarit supérieur
à sa capacité.

Une porte de passage limite effectivement les entrées : une personne sur
le pont, trois dans le gué. Les acteurs déjà engagés peuvent en sortir ;
une capacité pleine ne les enferme pas. L'évitement et les collisions
restent individuels ; un groupe n'est pas téléporté d'une rive à l'autre.

Les franchissements enregistrés concernent seulement les alliés. L'occupation
publique d'une route montre les alliés et les ennemis actuellement visibles ;
elle ne divulgue pas un comptage de rivaux cachés. Le registre par groupe
distingue rive de départ, rive d'arrivée, personnes encore en traversée,
pertes et personnes extraites.

Les sorties des légers et des récupérateurs sont distinctes. Les légers
peuvent aussi rejoindre le gué, conformément au choix de regrouper les
équipes. L'extraction, son aperçu et le repli utilisent les mêmes sorties
par personne ; atteindre le point commun du soutien ne valide pas le
retour d'un membre sur la mauvaise rive.

### Feux et transports RTS16

Chaque kit commence sur un U20 source identifié. L'installation exige le
bon kit sur le bon site et l'artisan présent. Le dépôt d'une charge,
la mort de son porteur, la reprise par un rôle admissible et le trajet
conservent la même pièce finie.

Un feu n'est actif que si son installation est achevée, un opérateur U06
ou U28 admissible est encore présent dans un ordre de maintien, et le
périmètre n'est pas contesté. Une même personne ne peut tenir deux sites.
Le départ de l'opérateur ou une présence hostile coupe immédiatement
la condition d'approche ; une présence hostile prolongée endommage le site.

Les deux transports existent dès le départ. Ils avancent jusqu'à leur
approche finale puis attendent les deux feux. Ils s'arrêtent de nouveau
si un feu n'est plus maintenu. Après expiration de leur fenêtre, ils restent
en état d'approche manquée ; aucune arrivée, personne ou ressource n'est
créée. Le vent est annoncé et réduit réellement la visibilité et les
longs engagements des deux camps, avec les mêmes réglages explicites que
le vent V237.

Les ennemis sont ceux du déploiement source : le groupe de débordement
va vers le second feu, les autres vers le premier. Ils engagent les
personnes réellement vues et privilégient les porteurs/opérateurs observés.
La pause fige ces décisions, les travaux, transports, dangers et ressources.

## Réglages ajoutés, distincts des sources

La constante **WAR_RTS_EXTENDED_BALANCE_V238** rend ces choix explicites :

| Réglage | Valeur |
| --- | --- |
| Travail simple / activation d'un feu | 2 s |
| Coupure propre du relais / installation d'un kit | 6 s |
| Récupération du boîtier / capture à deux | 4 s / 3 s |
| Rayon d'interaction / extraction | 56 / 100 unités |
| Intégrité panneau / antenne / feu | 18 / 32 / 12 PV |
| Avertissement de toiture / chute | 35 / 50 s |
| Pont / gué | 1 / 3 personnes simultanées |
| Gabarit léger / lourd ; limites pont / gué | 1 / 2 ; 1 / 3, sans unité de tonnage canonique |
| Vitesse en portant léger / lourd ; dans le gué | ×0,86 / ×0,62 ; ×0,70 |
| Transports côtiers | 82 unités/s ; fenêtre de 180 s |
| Vent | Cycle de quatre phases de 3 s ; visibilité 144 pendant la rafale |

L'empreinte de toiture, les positions de groupe, les sorties et les routes
côtières sont également des adaptations géométriques. Les réserves,
prix, PC et délais de renforts restent ceux des systèmes W3/V235/V236 ;
V238 n'ajoute pas d'économie infinie ou de gain de campagne.

## API, terrain et visibilité

Nouveau module :
[clanWarRtsExtendedMissionsV238.ts](../app/game/systems/clanWarRtsExtendedMissionsV238.ts).

- createWarRts25dV238, commandWarRts25dV238, stepWarRts25dV238.
- serializeWarRts25dV238, restoreWarRts25dV238.
- warRtsMissionContractV238 projette un modèle commun pour V237/V238.
- warRtsMissionActionsV238, warRtsMissionTargetsV238 et warRtsMissionObjectivesV238
  fournissent les actions autorisées, raisons, cibles connues et progression.
- warRtsMissionExitV238(state, unitId) et warRtsMissionCanRetreatV238(state)
  partagent les règles d'extraction.
- warRtsMissionSignalActiveV238(state, deviceId) définit un feu réellement maintenu.
- WAR_RTS_PHYSICAL_MISSION_IDS_V238 et isWarRtsPhysicalMissionV238 annoncent
  les nouvelles parties physiques 01–08,12,16, sans recopier la liste dans l'interface.

Les commandes restent **mission-action**, **mission-drop** et
**mission-evacuate**, avec identifiants d'action **W238-***.
Une commande acceptée programme un trajet puis le travail ; elle ne
consomme pas du temps de simulation instantanément.

Les rectangles **routes** et **hazards** donnent **x/y à l'origine**.
Les dispositifs donnent **x/y au centre**. Les cibles publiques sont
centrées pour le cadrage. Les panneaux et décombres utilisent les mêmes
identifiants pour leur collision et leur représentation. L'identité de
l'objet terrain est conservée tant que les solides ne changent pas ;
les caches de navigation ou de sol ne sont pas invalidés à chaque pas.

L'opérateur invisible ne figure ni dans les cibles ni dans les actions
publiques. Les ordres dirigés vers cet acteur sont aussi filtrés dans
la projection commune lorsqu'il n'est plus connu. Le moteur garde
l'état réel nécessaire à la simulation ; les helpers de présentation
ne le transforment pas en suivi permanent sous le brouillard.

## Sauvegardes et migrations

L'enveloppe V238 contient le terrain dynamique V236 validé par ses couches
antérieures et les seules données variables du contrat. Pour les missions
01–06 et les exercices non concernés, elle contient l'enveloppe V237
héritée sans extension physique silencieuse.

Les positions fixes, géométries, rôles, statistiques, capacités, trajets
côtiers, coûts, textes et cellules source sont reconstruits. Les champs
de sauvegarde ne peuvent pas remplacer ces paramètres.

Les sauvegardes **234, 235, 236 et 237** restent acceptées par leurs
validateurs existants. Un ancien RTS07/08/12/16 devient une session
**legacy** explicitement annoncée : pas de nouveau boîtier, groupe isolé,
fleuve, kit ou RAV injecté dans une partie en cours. Seule une nouvelle
partie installe le contrat V238.

Les validations croisent identifiants source, rôles des porteurs,
affectations uniques, proximité des opérateurs, trajectoires, capacités,
phases de transports, moment de l'effondrement, sorties individuelles,
registre de RAV et conditions terminales. Les sauvegardes futures,
missions substituées, transport téléporté, pont franchi par un gabarit
interdit et opérateur déclaré sans ordre sont rejetés.

Le compte rendu conserve toujours **campaignApplied: false**.
La protection concurrente du checkpoint navigateur est un autre module,
intégré et vérifié par la couche d'interface ; elle n'est pas remplacée
par ces validateurs de simulation.

## État des 24 scénarios après cette tranche

| Scénarios | Couverture après V238 |
| --- | --- |
| **01–06** | Contrats physiques V237 conservés, avec leurs variantes encore absentes listées dans l'audit précédent. |
| **07** | Relais, panneaux, boîtier, opérateur mobile/capturé et extraction physique. La totalité des interactions de conduits/toits et les informations persistantes de campagne ne sont pas portées. |
| **08** | Deux issues, personnes/lots distincts, gabarit lourd, avertissement et collision d'effondrement, perte/retour comptés. Un seul secteur de toiture scénarisé ; pas de destruction arbitraire de tout le bâtiment. |
| **12** | Deux groupes, passages et sorties, gabarits/capacité, comptage précis par rive et en traversée. Pas de pont S08 librement construit ou d'hydrodynamique du courant. |
| **16** | Deux kits, feux maintenus simultanément, transports réels, sabotage et vent. **Le feu de réserve et le détournement vers une halte réelle alternative ne sont pas implémentés.** Une fenêtre manquée ne valide donc pas artificiellement cette branche. |
| **09–11, 13–15, 17–24** | Adaptations V236 conservées. Les mécanismes de leurs scènes sources ne sont pas déclarés livrés par cette tranche. |

Les constructions générales restent S01/S06/S07 en V236 et le soin S11
du dépôt en V235. Les autres structures, les capacités complètes des
trente rôles, les technologies historiques et la prise de contrôle héroïque
du même acteur restent les chantiers nommés par l'audit V237.

**W3-METH05/10 et R01/R02/R29** demandent toujours des propriétaires
communs de campagne, une résolution unique par transaction et les mêmes
personnes entre modes. L'exercice continu reste isolé : aucune XP,
blessure permanente, ressource ou récompense n'est transférée implicitement
à une campagne que cette API ne possède pas.

## Vérification de comportement

Nouvelle suite :
[clan-war-rts-extended-missions-v238.test.mjs](../tests/clan-war-rts-extended-missions-v238.test.mjs).

**14 tests V238** couvrent notamment :

- les 24 créations et reprises, ainsi que les migrations 234–237 sans contenu ajouté ;
- les vrais tirs, dépenses de RAV et collisions de panneaux/antenne ;
- la coupure U20, prise/retour du boîtier, préservation après destruction de l'antenne détachée ;
- le filtrage de l'opérateur caché, sa capture à deux, son escorte à la limite de sortie et sa fuite réelle ;
- l'avertissement, la chute solide/opaque, un détour praticable, les ordres futurs invalidés, les personnes/lots perdus et les RAV ensevelis ;
- la réussite RTS08 avec toutes les personnes/lots après l'effondrement, et le repli partiel distinct ;
- la capacité du pont, le gué obligatoire pour U19, les sorties par groupe et l'absence de fuite de comptage ennemi ;
- les kits et opérateurs distincts, le maintien simultané, l'arrêt/reprise des transports, la pause, le sabotage, le vent et l'expiration sans arrivée inventée ;
- le rejet des états incohérents et futurs sans mutation de l'état original.

La passe combinée a exécuté les suites V234, V235, V236, V237 et V238 :
**54 tests réussis, 0 échec**. Les tests emploient des fixtures placées
explicitement quand un événement doit être isolé, puis les actions,
travaux, franchissements, captures et retours se déroulent par la
navigation et le temps de simulation réels.

Commande exécutée :

~~~sh
node --test tests/clan-war-rts-extended-missions-v238.test.mjs tests/clan-war-rts25d-v234.test.mjs tests/clan-war-rts-logistics-v235.test.mjs tests/clan-war-rts-tactics-v236.test.mjs tests/clan-war-rts-mission-contracts-v237.test.mjs
~~~

Le typage commun, la présentation des images et les essais de navigateur
sont rapportés séparément dans la livraison générale V238. Aucune mesure
Node de cette suite n'est présentée comme une garantie de fluidité Canvas.

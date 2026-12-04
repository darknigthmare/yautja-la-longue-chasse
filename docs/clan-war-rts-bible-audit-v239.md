# RTS V239 — canopée et débarquement physiques

## Portée et base

Cette tranche part de `a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb`, dans la
branche de la PR brouillon 254. Elle approfondit **W3-RTS09** et **W3-RTS13**.
Le moteur de combat, les positions continues, la logistique et les ordres
tactiques V234–V236 restent communs ; V239 ajoute un contrat de mission autour
de ce moteur. Les contrats V237/V238 et les exercices antérieurs sont conservés.

Le module de production est
[`clanWarRtsTraversalMissionsV239.ts`](../app/game/systems/clanWarRtsTraversalMissionsV239.ts).
Le raccord UI, les assets et les preuves de validation communes sont décrits dans
[`clan-war-rts25d-assault-v239.md`](clan-war-rts25d-assault-v239.md).
La situation précédente reste documentée dans
[`clan-war-rts-bible-audit-v238.md`](clan-war-rts-bible-audit-v238.md).

Instructions locales relues : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, manifeste
des guides épinglés et guide TypeScript du Next installé. Les références externes
`level-design`, `save-systems` et `custom-engines` ont été retentées à leur révision
épinglée ; elles restent inaccessibles via la consultation web. L'implémentation
s'appuie sur les consignes locales et les sources du dépôt. Aucune dépendance
n'est migrée, aucun build global ni serveur n'est lancé par ce chantier moteur.

## Sources exactes

Source primaire :
[`clanWarBibleV6Source.json`](../app/game/clanWarBibleV6Source.json), classeur
`Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256
`87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.
Les lignes complètes ci-dessous ont été lues, pas seulement leur intitulé.

| Source | Feuille / ligne | Exigences utilisées |
| --- | --- | --- |
| W3-RTS09 | Scénarios RTS, 14 | E/F/I/J/K/L : équipe séparée, sol humide, passerelles, branches hautes et deux ancrages, gabarits différents, proie attirée par le bruit, rivaux coupant un ancrage, vrai retour des blessés et de l'équipement. G/H : PC18 et RAV60. M/N : repli réel, pertes distinctes et résultat appliqué une fois. |
| W3-MAP05 | Cartes des escarmouches, 10 | D/E : 34×30 ; F–L : sud bas/nord haut, trois plans de marche, troncs opaques, feuillages occultants, connexions visibles et clairière de sortie réelle. |
| W3-RTS13 | Scénarios RTS, 18 | E/F/I/J/K/L : petite équipe transportée, bas de l'escalier, nageurs et fenêtre d'eau, lourds attendant un quai sécurisé, garde maintenue au levier, attaque du bateau exposé, amarrage derrière une coque, groupe prévu réellement débarqué et retour possible. G/H : PC18 et RAV60. |
| W3-MAP07 | Cartes des escarmouches, 12 | D/E : 36×24 ; F–L : arrivée de barque, quai direct, escalier, cavité littorale refermée par une montée d'eau annoncée, coques/piles/murs opaques, charge du stockage à extraire. |
| W3-U12 | Unités de guerre, 17 | Grimpeurs, deux personnes ; prises repérées et impossibilité d'utiliser des ancrages coupés. |
| W3-U17 | Unités de guerre, 22 | Équipe d'extraction, trois personnes ; transport de blessés, mains et chemin praticable à respecter. |
| W3-U25 | Unités de guerre, 30 | Nageurs du rivage, deux personnes ; approche aquatique bornée par le courant, l'immersion et le matériel. |
| W3-U26 | Unités de guerre, 31 | Briseurs de blocus, trois personnes ; vrai transport et accès de repli, aucune téléportation. |
| W3-S08 / S09 | Structures de guerre, 13 / 14 | Le pont construit demande trois ancrages posés ; le quai construit demande transport et accès aquatique réels. Ces constructions ne sont pas déclarées livrées par V239. |

La composition initiale précise est celle de l'adaptateur existant
[`clanWarRtsSourceMissionsV129.ts`](../app/game/systems/clanWarRtsSourceMissionsV129.ts)
et de V234 : la Bible décrit les rôles et plafonds, mais ne prescrit pas à elle
seule le découpage cinq passagers/trois personnes en attente choisi ici.
Les identifiants individuels et les profils des membres existants sont conservés.

## Exigences et comportement livré

| Exigence | V238 avant cette tranche | V239 |
| --- | --- | --- |
| Trois hauteurs RTS09 | Exercice générique sur un seul plan continu | Trois domaines de navigation distincts, réellement parcourables ; les connexions déplacent progressivement le même acteur entre leurs extrémités. |
| Deux ancrages / gabarits | Étape générique d'interaction | Vérification sur place par U12 ; branches réservées aux grimpeurs ; gabarit et charge contrôlés ; une personne à la fois sur chaque liaison. |
| Rival coupant l'accès | Pas de sabotage de connexion physique | Rival U12 rejoint l'ancrage et y travaille avant la coupure ; une présence adverse observée sur un autre niveau peut déclencher une vraie traversée. |
| Groupe séparé | Escorte abstraite du runtime générique | Les trois U17 initiaux sont placés parmi les racines, non commandables avant contact ; un membre est réellement blessé, un autre porte l'équipement fini. |
| Proie au bruit | Impulsion générique de danger | Les vrais événements de tir alimentent un bruit borné ; avertissement puis traversée d'un seul individu au sol, avec un impact maximal par personne. |
| Transport RTS13 | Étapes et escorte génériques | Coque mobile, route aquatique, amarrages, capacité, occupants identifiés et transferts progressifs entre terre et coque. |
| Groupe prévu | Pas de manifeste de débarquement | Les trois U26 initiaux attendent au retour. Ils doivent embarquer, voyager puis débarquer ; leur registre ne s'incrémente qu'à la fin du transfert. |
| Levier maintenu | Progression générique d'objectif | Une personne réelle reste à proximité, après travail ; départ, décès ou contestation retire l'accès lourd. Contrôle pendant l'approche et pendant les transferts. |
| Courant et cavité | Fenêtre générique d'objectif | Cavité navigable seulement pour U25 ; avertissement puis fermeture, retrait physique forcé et dommage borné si le nageur tarde dans l'eau. L'escalier terrestre reste praticable. |
| Retour / pertes | Extraction générique | Sortie nominative après vrai retour ; un contrat incomplet donne un repli. Les pertes de coque, personnes et charges gardent leurs identités et positions. |

### RTS09 : trois plans et récupération

Le sol, les passerelles et les branches disposent de terrains de navigation
différents. Les limites des surfaces sont des rectangles continus ; elles ne
transforment pas les déplacements en commandes case par case. Le calcul de chemin
V234 reste un index interne avec contrôle des segments et des coins.

Deux accès relient le sol au niveau moyen ; deux ancrages relient le niveau moyen
aux branches. Une marche ordinaire reste sur son plan. Une sélection mélangeant
plusieurs plans est refusée pour éviter une destination ambiguë. La marche, les
formations, patrouilles et gardes sur un plan utilisent toujours V234–V236.

Le passage réserve une place et interpole la position et la hauteur. L'arrivée
est choisie en tenant compte du volume occupé par les personnes déjà présentes.
Une personne qui entre ensuite dans ce dégagement fait attendre le passage ; elle
n'est ni poussée ni traversée. Pause et rechargement conservent le trajet.

La collision entre personnes respecte le plan courant. La portée utilise la
distance avec hauteur, pour les personnes comme pour les ouvrages au sol.
Les troncs sont des volumes opaques ; le feuillage peut
masquer la vue entre plans sans constituer un obstacle de marche. Les unités
embarquées, isolées ou en transit ne produisent pas de vision. Les marqueurs
d'ordres gardent leur niveau lorsque la caméra change de strate.

Les U17 séparés existaient déjà dans les six alliés initiaux. Leur récupération
requiert vue, approche et temps sur place. Elle ne les soigne pas et ne crée aucun
remplaçant. Le blessé est ambulatoire et ralenti ; l'équipement conservé est une
charge avec porteur admissible. La victoire exige une vérification d'ancrage,
le retour des trois personnes séparées et celui de l'équipement à la clairière.
Les autres survivants doivent également sortir avant la clôture automatique.

Un ancrage coupé est perdu pour ce mandat. Aucun remplacement gratuit n'est
inventé. Un passage déjà engagé revient physiquement vers son origine si sa
connexion est coupée. Les accès restants et le sol restent utilisables.

### RTS13 : coque, places et garde

Les deux U25 et les trois U07 sont les cinq passagers initiaux. Les trois U26
attendent sur la rive du retour. La capacité de six places distingue les personnes
légères d'une charge/gabarit de deux places. Les réservations d'embarquement sont
comptées avant le départ ; aucun renfort n'apparaît directement au quai.

La coque suit un chemin aquatique contrôlé par la même navigation. Le retour,
le bas de l'escalier, le quai et l'abri derrière la coque sont des destinations
physiques. Le bateau peut repartir à vide ; aucun équipage supplémentaire n'est
ajouté aux effectifs jouables. Le contrôle détaillé d'un pilote n'est pas simulé.

Les transferts se déroulent sur une passerelle entre les positions de rive et de
coque. Un départ de bateau est refusé pendant une réservation ou un transfert.
Les lourds attendent au retour ou à un quai tenu et non contesté. Cette condition
est vérifiée lors de l'ordre, à l'approche et pendant le transfert. Si la garde
disparaît en cours de chargement ou de déchargement, la même personne revient
progressivement à son origine. Sa place et son identité sont conservées.

La charge du stockage est portée par un rôle admissible puis voyage avec lui.
Le levier doit être tenu pendant le débarquement lourd. Le registre de groupe
débarqué décrit un événement passé ; l'état actif du levier décrit sa présence
actuelle. Quitter la garde ne laisse donc pas un opérateur fantôme.

Les défenseurs utilisent leurs profils existants pour attaquer les personnes
ou la coque exposée. Un naufrage capture explicitement la liste des occupants
perdus, y compris ceux encore sur la passerelle. Les corps restent à leurs
coordonnées réelles. Une charge au-dessus de l'eau est perdue ; une charge déjà
sur terre reste au sol. Le RAV immergé demeure dans le registre fini des lots,
sans devenir un crédit disponible ni une récupération sous-marine fictive.

## Réglages ajoutés, distincts des sources

| Réglage V239 | Valeur / sens |
| --- | --- |
| Échelle du terrain | Conversion V234 préexistante : 72 unités continues par case source ; 2448×2160 pour MAP05, 2592×1728 pour MAP07. |
| Hauteur des plans de canopée | Suppléments de 0, 110 et 225 au relief continu V234. |
| Capacité d'une connexion | Une personne ; transition de trois secondes. |
| Vérification d'ancrage | Quatre secondes par U12 sur place ; coupure adverse après huit secondes de sabotage. |
| Blessure initiale RTS09 | Premier U17 à 55 % de ses PV individuels arrondis, sans modification de son profil maximum. |
| Classes de charge | Deux places pour U17/U19/U26 et les charges lourdes ; une pour les autres personnes sans charge incompatible. C'est une règle d'exercice, pas un chiffre canonique. |
| Coque | Six places, 48 points d'intégrité, vitesse 115 ; transfert de 1,5 s, travail initial du levier de 3 s. |
| Marée | Basse 38 s, avertissement 12 s, haute 24 s ; retrait physique et dommage de 0,7 PV/s pour un nageur encore dans la cavité à marée haute. |
| Proie | Bruit issu des tirs, seuil 10 ; avertissement 5 s ; vitesse 90 et dommage 2 une seule fois par personne touchée. |

Ces valeurs sont rassemblées dans `WAR_RTS_TRAVERSAL_BALANCE_V239`. Les prix de
recrutement, PC, réserves, munitions et ouvrages existants continuent d'utiliser
leurs sources et registres V234–V236. Le module n'attribue ni XP, ni territoire,
ni stock de campagne ; `campaignApplied` reste toujours faux.

## API et persistance

Le wrapper exporte `create/command/step/serialize/restoreWarRts25dV239` et conserve
la forme des commandes V238. Les opérations spécialisées utilisent les actions
du dossier ; elles ne peuvent pas être validées par un objectif générique en
parallèle. `mission-evacuate` fait rejoindre la vraie issue par les personnes
disponibles au sol. Les passagers doivent revenir en bateau et débarquer.

La projection publique est `warRtsMissionContractV239`, complétée par les helpers
Actions, Targets, Objectives, Exit, CanRetreat et SignalActive. Elle ajoute les
plans, connexions, niveaux, transits, manifeste de transport et état de marée.
Les occupations et transits ennemis invisibles sont retirés de cette projection.
Les helpers de hauteur, niveau, disponibilité et visibilité sont partagés avec
le renderer ; aucune position de passager n'est une source de vision à travers
la coque.

Une nouvelle sauvegarde V239 contient le champ V236 et les données dynamiques du
contrat. Profils, surfaces, coûts, capacités et connexions sont reconstruits depuis
les sources. Le lecteur valide les identités, rôles, niveaux, chemins, positions
interpolées, réservations, capacités, objets, opérateurs, résultats et registre
de RAV. Il rejette source incompatible, version future et contrat impossible.

Les sauvegardes V234–V238 restent lisibles. Un ancien RTS09/13 est marqué legacy,
sans recevoir les plans, personnes déplacées, charge ou bateau V239. Les états,
ressources et résultats antérieurs ne sont pas remplacés par un nouveau départ.
Les nouvelles parties sont nécessaires pour activer les nouveaux contrats.
La protection concurrente des checkpoints appartient au raccord UI distinct.

## Vérification réellement exécutée

Fichier comportemental :
[`clan-war-rts-traversal-missions-v239.test.mjs`](../tests/clan-war-rts-traversal-missions-v239.test.mjs).

- **13/13 tests V239 sur l'état final du moteur** : identités des 24 mandats,
  compatibilité V234–V238, ascension et capacité, pause/reprise au milieu du
  passage, rôle et gabarit, occlusion/portée par hauteur, récupération et retour,
  sabotage, bruit réel et proie, rival changeant de plan, navettes, garde,
  marée, pertes de coque, sauvegardes invalides et naufrage pendant débarquement
  chargé.
- **54 régressions V234–V238 passées** avec les extensions du cœur, dans une
  première passe de 66 cas incluant les 12 tests V239 alors présents. Les correctifs
  de revue suivants concernent le wrapper V239 et le filtre partagé de portée
  contre les ouvrages dans V236. **21/21 cas V236 + V239 repassés après ce dernier
  correctif**, dont un vrai recrutement U02 et un S01 payé et construit au sol,
  inaccessible au tir d'un rival situé 225 unités plus haut avec une portée de 104.
  Le compte de la passe commune finale figure dans la note de livraison générale.
- Les deux victoires complètes de navigation neutralisent explicitement les
  ennemis dans leurs fixtures. Les mouvements, connexions, transferts, objets,
  garde, délais et sorties restent ceux du runtime de production. Ces tests
  établissent la faisabilité du parcours, pas l'équilibrage d'une victoire avec
  tous les combats actifs.
- Vérification native bornée, ennemis actifs et profils inchangés : à 37 s dans
  RTS09, ancrage ouest sécurisé, ancrage est coupé par les rivaux et six alliés
  encore actifs, dont les trois séparés. Pas de victoire annoncée.
- Vérification native bornée RTS13 : le garde envoyé seul au mécanisme est tué ;
  le transport ramène ensuite les sept survivants. À 64,4 s : repli, sept sortis,
  une perte, aucun laissé, quinze acteurs initiaux et finaux, coque 48/48 amarrée,
  levier inactif et sauvegarde terminale acceptée. Aucun gain de campagne.

La revue indépendante a reproduit puis fait couvrir deux défauts : embarquement
lourd poursuivi sans garde, et charge tombée à plus de 70 unités de la coque pendant
un naufrage rendant la sauvegarde illisible. Les tests gardent ces frontières et
vérifient également le refus d'une provenance de perte falsifiée.

Cette note ne constitue ni une recette navigateur, ni une mesure Canvas/FPS, ni
une validation artistique humaine. Le typage commun et les autres contrôles sont
reportés séparément par le raccord principal.

## Limites encore ouvertes

- RTS10, RTS11, RTS14, RTS15 et RTS17–RTS24 gardent leur runtime continu générique.
  V239 porte les nouveaux contrats physiques à douze mandats ; elle ne termine
  pas les vingt-quatre scénarios de la Bible.
- La création d'une nouvelle plateforme, le pont de cordes S08 à trois ancrages,
  le quai S09 constructible et le remplacement d'un ancrage coupé restent à faire.
  Les deux ancrages RTS09 sont des accès préexistants, jamais un substitut gratuit
  à ces ouvrages source.
- Le blessé RTS09 marche avec une limitation réelle. Une civière portée par deux
  personnes, le transfert physique d'un corps blessé et des variantes médicales
  complètes ne sont pas livrés ici.
- La proie est une traversée finie et dangereuse au sol. Sa chasse, sa capture,
  son espèce et une intelligence de faune générale ne sont pas simulées. L'art
  associé est une création originale documentée, sans espèce canonique affirmée.
- Le transport est une coque disponible et un trajet borné. Pas de flotte, de
  recrutement d'équipage, de construction navale ni de réparation du naufrage.
  Les passagers perdus dans l'eau ne sont pas remplacés par des nageurs sauvés
  automatiquement. La récupération sous-marine du matériel reste absente.
- La variante complète d'abordage rival, les statistiques navales détaillées,
  toutes les variantes tactiques des sources et l'équilibrage étendu restent
  ouverts. Le tir adverse contre la coque et les retours sont réellement simulés.
- L'appartenance campagne partagée, les héros, propriétaires persistants,
  technologies et application d'un résultat partagé restent le chantier séparé
  déjà constaté dans les audits V237/V238.

# Clan Wars RTS V241 — Le faux feu de l’île

Date de cette tranche : 4 décembre 2026. Base de travail : V240, commit
`41812772155fceaf19361b7bde4d9d44cf45b472`.

## Résultat et périmètre

Une nouvelle opération **RTS15 / MAP08** possède un contrat physique complet dans
le moteur autonome : deux plans de marche, accès aux pitons, observation,
intervention, tirs sur l’optique, réserve adverse finie, repli avec la lentille,
repère de retour et extraction nominative. Les autres opérations continuent dans
leurs moteurs précédents. La liste de création physique comprend désormais
**14 opérations sur 24** : RTS01–09 et RTS12–16. Plus explicitement : 01, 02, 03,
04, 05, 06, 07, 08, 09, 12, 13, 14, 15, 16.

RTS11 n’a pas reçu de nouveau contrat dans cette tranche. Les dix autres scénarios
restent génériques ou hérités. Ce document ne revendique ni la complétude des
24 mandats, ni une campagne persistante raccordée, ni une victoire vérifiée dans
le navigateur.

La recette native finale se termine par une **victoire en 104,43 secondes de
simulation, avec trois personnes revenues et une perte réelle**. Elle ne modifie
aucune position, santé, munition, ressource ou condition de mission à la main.
Le reçu détaillé est [native-rts15.json](qa/clan-war-rts-v241/native-rts15.json).

## Source et fidélité

Source locale : `app/game/clanWarBibleV6Source.json`, classeur
`Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256 du classeur
`87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.
Les cellules ci-dessous sont celles de l’export versionné. Elles définissent les
contraintes narratives et tactiques ; elles ne donnent pas les coordonnées ou
durées du moteur.

| Source | Exigence | Comportement V241 |
| --- | --- | --- |
| Scénarios RTS C20, E20, F20 | RTS15 sur MAP08 ; atteindre la tour, supprimer le faux signal ; plage, gorge, passerelle | Carte continue de 2 160 × 2 160 unités, dérivée des 30 × 30 cases MAP08 ; plage et gorge au sol, deux pitons et passerelle à l’étage |
| Scénarios RTS G20, H20 | 18 PC, 60 RAV | Limites conservées ; 40 RAV disponibles et 20 en caches au départ selon la comptabilité V235 existante |
| Scénarios RTS I20 | Observateur sur le piton puis intervention, vent, réserve adverse réelle, contournement | Observation avec rôle et présence, console accessible à pied, rafales annoncées, chargeurs et cache finis ; une menace réellement vue sur l’accès est déclenche la préparation du repli |
| Scénarios RTS J20 | Les gardes tentent de se replier avec la lentille | Le garde U05 existant rejoint la console, démonte la lentille, la porte, descend un escalier et atteint une sortie adverse réelle |
| Scénarios RTS K20 | Prendre intact ou neutraliser l’optique | Travail sur la console en préservant la lentille, ou tirs avec portée, visibilité, cadence et consommation de RAV |
| Scénarios RTS L20 | Faux signal éteint ; état précis de la tour | États disponible, endommagée, disputée ou abandonnée calculés à partir de la lentille et des présences réelles |
| Scénarios RTS M20 | Retours, blessés, morts et objets persistants | Identités et PV conservés ; sortie nominative ; lentille déposée ou perdue à sa position réelle ; repli partiel distinct de la victoire |
| Scénarios RTS N20, O20 | Transaction campagne unique, stocks, positions et 8 XP | Données de résultat exposées, mais `campaignApplied: false` ; aucun XP, territoire ou stock de campagne crédité par ce moteur autonome |
| Cartes des escarmouches D13–H13 | Dimensions, déploiement ouest/est, plage, gorge, pitons, ruines | Plans de collision distincts, volumes opaques de falaises et ruines, accès ouest et est et passage supérieur |
| Cartes des escarmouches I13 | Rafales visibles interrompant la visée longue | Cycle annoncé puis actif ; les longues visées sont interrompues, les tirs proches restent possibles |
| Cartes des escarmouches J13 | Éteindre le faux feu puis rallumer le repère avec présence | Repère de plage activable après extinction, travail chronométré d’une personne admissible avec les mains libres |
| Cartes des escarmouches K13, L13 | Plans de marche, occlusions, connexions visibles, extraction physique | Pas de marche dans le vide supérieur ; pas de tir à travers les falaises ; escaliers à capacité un ; retour par le sol jusqu’à la plage |

### Ce qui relève du réglage d’exercice

Les positions, formes de rochers, hauteur des pitons, durées et valeurs de réserve
sont des **réglages explicites de cette réalisation**, pas des nombres prétendument
présents dans la Bible. Le moteur les regroupe dans
`WAR_RTS_BEACON_BALANCE_V241`.

| Réglage | Valeur |
| --- | --- |
| Hauteur du plan des pitons | 156 unités |
| Observation / console / repère / prise de lentille | 3 / 5 / 4 / 2 secondes |
| Traversée d’un escalier | 4 secondes, une personne à la fois |
| Intégrité de la lentille | 24 |
| Munitions adverses | 3 par garde existant, plus une cache de 12 ; total 27 |
| Rechargement au dépôt / démontage adverse | 3 / 3 secondes |
| Vent | 13 secondes calmes, 4 d’annonce, 6 de rafales |
| Seuil de visée longue | 144 unités |
| Vitesse avec lentille | 68 % de la vitesse normale |
| Rayon d’intervention / retour | 55 / 100 unités |

Les quatre alliés initiaux — U02, U05, deux U13 — et les cinq rivaux — deux U13,
U05, deux U09 — sont **la composition déjà créée par V240**, avec les statistiques
des définitions W3. Cette composition d’exercice n’est pas présentée comme une
liste d’effectifs littéralement écrite dans la ligne RTS15. V241 conserve chaque
identité, rôle, PV maximum et ressource ; seule leur implantation sur MAP08 change.
Il n’ajoute pas un U20 gratuit. La console accepte le U05 présent, ou un U20 obtenu
par le recrutement payé existant. Le test de recrutement débite effectivement
13 RAV pour le groupe U20 de deux personnes et conserve les limites de PC.

## Comportements physiques

### Approches, vue et travail

Le sol porte la plage, la gorge et l’approche du repli adverse. Les falaises
occupent ce plan. Le plan supérieur comprend les deux pitons reliés par une
passerelle ; ses autres surfaces sont interdites. Deux escaliers identifiés
relient les plans. La cible publique de chaque connexion utilise son identifiant
canonique, partagé avec les actions Monter et Descendre ; le rendu peut donc
résoudre son extrémité selon le niveau caméra.

Une traversée conserve le même corps, interpole sa position et sa hauteur, occupe
la capacité de l’escalier et interdit les nouveaux ordres pendant le passage.
Un combattant en transition ne tire pas. S’il tombe, sa position intermédiaire
et celle de son chargement restent conservées ; le passage n’est pas occupé par
une personne déclarée active à tort. Les collisions et volumes de vue empêchent
de marcher ou tirer à travers le massif pour atteindre l’étage.

Reconnaître le signal demande U02, U05 ou U01 sur le piton, avec une ligne de vue.
Couper la console demande U05 ou U20 au contact de l’installation. Le repère
demande U02, U05 ou U20 sur la plage. L’approche ne fait pas progresser le travail,
une interruption conserve la progression utile et une présence adverse proche
empêche une intervention tranquille. Une personne portant la lentille doit la
déposer avant de travailler sur une installation.

### Tirs, munitions et repli adverse

Les gardes défendent à partir de contacts réellement vus. Le contrat leur donne
des intentions d’attaque explicites pour ne pas réutiliser la laisse géographique
de l’ancien scénario générique après leur déplacement sur MAP08. Il ne leur
transmet pas une cible cachée. Une réserve et des chargeurs distincts comptent
chaque effet de tir adverse. Le chargeur vide impose une remontée éventuelle au
dépôt, la présence à celui-ci et trois secondes de rechargement. La réserve ne
se régénère pas ; les cartouches encore sur les corps restent dans le bilan.

Une approche de flanc réellement vue près de l’accès est ou de la réserve, ou
l’épuisement du stock complet, déclenche le démontage adverse. Le U05 garde rejoint
la console et emporte l’unique lentille. Les gardes se déplacent vers leur sortie,
en utilisant les mêmes escaliers. L’évasion est enregistrée seulement au passage
de la sortie réelle. La chute du porteur dépose le même objet et met fin à l’état
« transport en cours » ; elle ne le recrée pas au pied de la tour.

L’optique peut aussi être détruite depuis une position de tir réellement atteinte.
Chaque impact coûte 0,2 RAV et respecte la cadence de 1,45 seconde. Les rafales
interrompent la visée au-delà du seuil d’exercice. Détruire l’optique laisse une
tour endommagée ; récupérer une lentille démontée laisse une tour sans lentille.

### Retour et états de tour

La disparition du faux signal ne téléporte personne. Le repère doit encore être
rallumé et les survivants demandés doivent atteindre la plage. La victoire exige
la reconnaissance, le signal éteint, le repère allumé, au moins une personne
revenue et l’absence d’allié encore actif sur le terrain. Les pertes réelles font
partie du résultat. Un repli partiel n’invente ni le retour d’une équipe éloignée,
ni la récupération d’une lentille abandonnée.

« Disponible » désigne ici une tour intacte, éteinte, tenue par une présence
alliée et non disputée. Après le départ de toute l’équipe, la recette termine
correctement avec une tour **abandonnée**, une lentille **récupérée** et une
victoire tactique. Une présence physique ne devient pas automatiquement une
propriété territoriale ou un accord local de campagne.

## Sauvegarde et compatibilité

Le format V241 sauvegarde les deux niveaux, progressions, occupations d’accès,
PV, ordres, chargements, réserves et listes nominatives. Son lecteur reconstruit
la géométrie à partir du code source ; il n’accepte pas une géométrie arbitraire
dans une archive. Il vérifie notamment les identités, rôles, capacités, positions
interpolées, porteur unique, progression temporelle, sorties réelles, conservation
des cartouches et des RAV et cohérence des phases de fin.

Le lecteur ancien V234 vérifiait le point mémorisé d’une attaque contre le seul
terrain au sol. L’adaptation V241 valide d’abord ce point sur les plans physiques
appropriés, adapte cette seule coordonnée pendant la lecture commune, puis la
restitue inchangée. Les identités de cible, chemins et autres données passent
toujours dans le lecteur historique. La recette sauvegarde maintenant au milieu
du combat sur le piton et vérifie une égalité complète après reprise.

Les archives V234 à V240 restent lues par la chaîne précédente. Une ancienne
RTS15 conserve explicitement son interprétation générique : elle ne reçoit ni
nouvelle lentille, ni nouveau relief, ni nouveaux effectifs lors du chargement.
Les 24 scénarios passent l’aller-retour de format courant et l’ancienne RTS15
conserve exactement ses unités et ses RAV.

Les contrôles sont des vérifications de cohérence d’un instantané, **pas un
journal signé de toutes les commandes**. Ils ne constituent pas une preuve
cryptographique qu’une archive entièrement réécrite à la main a été jouée.

## Preuve native finale et tests

Commandes reproductibles depuis la racine du dépôt :

```sh
node --test tests/clan-war-rts-beacon-missions-v241.test.mjs
node scripts/qa-clan-war-rts15-v241.mjs
node_modules/.bin/eslint app/game/systems/clanWarRtsBeaconMissionsV241.ts scripts/qa-clan-war-rts15-v241.mjs tests/clan-war-rts-beacon-missions-v241.test.mjs
```

Résultats enregistrés dans [le dossier de preuve](qa/clan-war-rts-v241/validation.json) :

- **12 tests comportementaux réussis**, zéro échec.
- Parcours natif, ennemis actifs et aucune mutation de fixture : montée des quatre
  alliés, observation, combat, coupure intacte, prise de la lentille, descente des
  trois survivants, dépôt et transfert de la même lentille, rallumage du repère,
  retour physique.
- **13 checkpoints** sauvegardés puis chargés avec égalité complète, dont une
  ascension interrompue, le combat en cours, la lentille au sol et le retour final.
- **12 tirs alliés, 7 tirs adverses** ; trois gardes du haut abattus, deux U09
  toujours vivants au sol à la fin de l’opération.
- U02 perdu avec 0/17,5 PV et sa position conservée sur le piton. Revenus :
  U05 à **2/18 PV**, U13 à **11,5/19,5 PV**, autre U13 à **19,5/19,5 PV**.
- Bilan RAV : **37,6 disponibles + 20 en caches + 2,4 consommés = 60**.
  Bilan adverse : **7 tirées + 12 en réserve + 8 dans les chargeurs = 27**.
- ESLint ciblé : code de sortie 0, sans diagnostic. La validation TypeScript
  finale de l’ensemble du raccordement appartient à la validation séquentielle
  racine et n’est pas revendiquée par ce reçu ciblé.

### Fixtures des tests isolés

La recette native ci-dessus n’en utilise aucune. Les tests de mécanismes isolés
annoncent leurs mutations dans le fichier de test : gardes neutralisés pour
étudier les travaux et l’optique ; positions légales imposées pour comparer une
vue cachée et une menace visible ; stock transféré vers le compteur « dépensé »
pour déclencher un repli ; porteur mis à terre pendant une traversée pour vérifier
la chute de la lentille. Le test d’épuisement restaure les PV d’une cible à chaque
pas afin qu’un unique garde puisse tirer ses 3 cartouches puis les 12 de la cache.
Il ne modifie ni sa cadence ni ses munitions et vérifie ensuite qu’il ne tire plus.

La branche « optique détruite puis retour » est validée avec les gardes neutralisés
dans ce test isolé. Elle n’est pas présentée comme une seconde victoire native
contre la composition adverse complète.

## Présentation et limites restantes

Le moteur expose les helpers V241 de création, commande, pas de simulation,
sauvegarde, contrat, actions, cibles, objectifs, niveaux, disponibilité, élévation,
visibilité et sortie. La présentation de mission ajoute `beacon` : tour,
lentille visible, observation, signal, état de tour, repère, réserve visible et
repli. Les quantités de réserve et la position d’une lentille déplacée ne sont pas
exposées au panneau si elles ne sont pas actuellement vues.

Les cibles sélectionnent les cinq props intégrées par le chantier art :
`mission-beacon-tower-active`, `mission-beacon-tower-off`,
`mission-beacon-tower-damaged`, `mission-beacon-tower-empty` et
`mission-beacon-lens`. Le repère utilise `mission-portable-beacon` déjà existant.
L’état « tour vide » évite de montrer une seconde lentille montée pendant le portage.

Le navigateur et les performances de rendu ne sont pas mesurés dans ces preuves
moteur. Le raccordement UI/rendu et sa vérification restent un chantier racine.
La campagne propriétaire, l’application unique des 8 XP, les stocks mondiaux,
les accords locaux et les conséquences d’une revanche ne sont pas raccordés par
ce module. Une lentille tombée au milieu d’un escalier conserve sa position réelle
et se sauvegarde. Il n’existe pas d’interaction spécialisée à mi-escalier : une
lentille hors de portée des surfaces de marche peut rester abandonnée sur cette
portion verticale. La recette de victoire ne prétend pas couvrir cette récupération.

Guides suivis : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, documentation Next
installée `01-app/02-guides/interactive-apps.md`, ainsi que les références
`level-design` et `custom-engines` du dépôt gamedev épinglé au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`. Les deux références externes ont été
lues via le connecteur GitHub après indisponibilité de leur ouverture Web directe.

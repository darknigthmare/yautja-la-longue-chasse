# Audit du RTS continu face à la Bible — V237

## Périmètre et méthode

Audit commencé sur `f1cc311`, branche `feat/clan-war-rts25d-assault-art`, le 4 décembre 2026. La colonne **V236** ci-dessous décrit cette base avant les changements V237. La section **Livraison V237 vérifiée** décrit uniquement les mécanismes ajoutés et testés dans cette tranche. La présence d'un dossier, d'un bouton, d'un sprite ou d'une recette de trois objectifs ne prouve pas l'exécution de toutes les actions de sa mission source.

Source principale : `app/game/clanWarBibleV6Source.json`, classeur `Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256 `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Le registre contient 975 entrées. L'audit porte notamment sur les 24 scénarios RTS, les 30 profils W3-U, les 18 structures W3-S, les règles W3-R01–32, les objectifs W3-OBJ01–18, la progression W3-UP01–09 et les spécialités W5-SP01–30.

Les textes W3-METH02 (`C7`), W3-METH03 (`C8`) et W3-METH08 (`C13`) qualifient ces données de propositions de conception du projet et de valeurs de prototype. Ce sont des sources du jeu ; elles ne certifient ni des statistiques de films ni des événements canoniques. Les positions, secondes, PV individuels, vitesses et rayons introduits par les moteurs continus restent des réglages de gameplay explicitement ajoutés.

Sources historiques distinctes : `app/game/clanWarV85Source.json`, classeur `Yautja_V3_Guerres_de_Clans_Trois_Modes.xlsx`, SHA-256 `3ef3712c9ffa865f918133bee7667155c1bb320f060b4a19cc58ff650ffd0dfa`. Ses identifiants `TECH-01…12` et `RTS-O01…24` ne sont pas des identifiants W3 actuels. Leurs prix en matériaux/énergie ne doivent pas être convertis implicitement en RAV.

Consignes consultées : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, manifeste épinglé `docs/gamedev-skill-sources.json`, guide TypeScript du Next installé dans `node_modules/next/dist/docs/01-app/03-api-reference/05-config/02-typescript.md`. Les références externes épinglées IA/sauvegarde, déjà tentées, n'étaient pas accessibles ; les sources locales ont permis cet audit. Aucune migration de dépendances.

## Ce que le runtime V236 fait réellement

| Couche | Capacités effectivement présentes avant V237 | Limites pertinentes |
| --- | --- | --- |
| `app/game/systems/clanWarRts25dV234.ts` | Positions continues, trajectoires A* lissées, collisions balayées, individus rattachés à des détachements, sélection d'ordres, visibilité et brouillard, combat réel, dépenses de tirs, pause, sauvegarde strictement liée à la source. | Les trois objectifs sont des interactions génériques de proximité. Pas de rôle spécialisé exigé. Une seule escorte est acquise à l'objectif 2. |
| `app/game/systems/clanWarRtsLogisticsV235.ts` | Dépôt et caches finis, réserves prélevées sur les RAV initiaux, capture physique, transport et perte de lots, renforts payés aux prix/PC/délais source, soin S11 avec U18 et traitements limités. | Postes préplacés ; pas de réseau complet d'ouvrages. Pas de propriétaire de campagne. |
| `app/game/systems/clanWarRtsTacticsV236.ts` | Patrouille de 2 à 6 points, formation orientée, garde de secteur, postures, construction S01/S06/S07 avec kit physique, entretien payé et opérateur présent, destruction par les ennemis, IA de garde/raid/repli fondée sur les contacts observés. | Trois ouvrages sur dix-huit ; aucun système de toutes les capacités propres aux trente rôles. |
| `app/game/systems/clanWarRtsSourceMissionsV129.ts` | Recettes et intitulés des 24 scénarios, équipes suggérées, trois tâches par scénario, indications de fenêtre, courant et pression. | Adapter une recette à trois interactions ne simule pas toutes les scènes, choix ou contraintes de capacité du classeur. |
| `app/game/ClanWarRts25dV234.tsx` et `app/game/clanWarRts25dRendererV234.ts` | Interface et présentation du terrain continu, ordres tactiques, logistique et ouvrages V236. | À la base auditée, les props reçoivent les règles et l'identifiant de mission ; elles ne transportent pas les personnes/propriétaires de campagne. |

### Mesures et distinctions nécessaires

- `processObjectives` accepte n'importe quel allié : interaction de 3, 6 ou 9 secondes, périmètre libre, puis tâche suivante. Les contraintes portent essentiellement sur un booléen d'alimentation/pression et une fenêtre périodique. Une unité disponible ne devient pas pour autant l'artisan, le porteur ou l'opérateur demandé par le texte source.
- `power` inverse instantanément un booléen près de l'objectif sur les cartes 02/10/11/12 ; `stabilize` valide instantanément le sas alimenté. Ces commandes ne représentent ni une pièce livrée ni une vanne occupée.
- Les profils individuels sont dérivés pour ce moteur : PV bornés à 16–34, attaque bornée à 2–8, portée source bornée puis multipliée par 52, vitesse bornée à 48–85, rayon 8, vision initiale 340. Le moteur n'emploie pas directement tous les estimateurs d'équipe W3. La défense source contribue principalement aux PV, avec les couvertures ajoutées en V236.
- Un tir allié à portée supérieure à 70 coûte 0,2 RAV ; délais de tir de 1,45 s à distance et 0,95 s au contact. Ces constantes sont des réglages. Le stock de munitions ennemi n'est pas débité : le comportement n'est donc pas encore conforme aux scénarios exigeant ses réserves finies.
- La hauteur continue est une fonction de présentation avec un bonus de tir ; ce n'est pas une simulation de trois étages, de capacités d'ascenseur ou de gabarits de passage.
- Les dangers V234 sont des impulsions génériques de 2 PV sur des cercles aux temps définis. Ils ne constituent pas une implémentation distincte du vent, de la vapeur, des marées, de la glace cassante ou de la décompression.
- L'escorte générique suit un porteur ou s'y attache et peut changer automatiquement de porteur disponible. Il n'y a pas de sélection d'admissibilité, de caisse initiale sur une personne identifiée ni de dépôt/transfert explicite.
- L'extraction V236 attend tous les alliés actifs et l'escorte près du point, après les trois tâches. Le repli peut fermer la mission avec d'autres personnes encore sur le terrain. L'évacuation sélective avant la fin des objectifs n'est pas un ordre de cette base.

## Matrice des 24 missions

Chaque ligne pointe vers l'entrée de la feuille **Scénarios RTS**. Les colonnes `E/F/I/J/K/L/M` décrivent respectivement objectif, implantation, gestes, adversaire, choix, réussite et persistance/reprise. Toutes les lignes de la colonne M demandent une véritable continuité des personnes, blessures, consommations et charges abandonnées ; aucun résultat de campagne n'est appliqué par cette tranche V237.

| ID / ligne source | Base V236 et manque concret | Statut de cette tranche |
| --- | --- | --- |
| **W3-RTS01, ligne 6** — L'angle avant le pont | Escorte générique. Il manque le porteur initial admissible, le rôle d'éclaireur, les deux extrémités gardées, la charge réellement traversante, la diversion et le choix réflecteur/point haut. | V237 : charge initiale sur U19, U17/U19 pour reprise, éclaireur admissible, deux U07 distincts présents, traversée portée, vraie sortie finale. La diversion et le choix du réflecteur restent absents. |
| **W3-RTS02, ligne 7** — Le sommet change de mains | Tenue d'objectif générique ; aucun arrivant ne constitue la relève physique. Pas de branche du relevé ramené au débarcadère, ni de deuxième vague structurée à partir d'une réserve existante. | V237 : U07 maintient le poste et un U28 nommé déjà déployé doit y arriver. L'affectation de ce détachement à la relève est une adaptation explicite. Branche de repli avec relevé et vague structurée restent absentes. |
| **W3-RTS03, ligne 8** — La conduite sous les lances | Réparation générique conditionnée par un booléen. Ni régulateur initial, ni livraison préalable, ni artisan obligatoire, ni deux vannes occupées. | V237 : régulateur sur U19, livraison, deux personnes distinctes aux vannes, U20 assemble puis vérifie le circuit court. Le second filtre et les circuits de pièces multiples restent absents. |
| **W3-RTS04, ligne 9** — Le bassin retourne le piège | Tenue alimentée sans intégrité du circuit ni objectif ennemi de prise du levier. Vapeur sans occultation de tir. Pièges et raid logistique spécifiques absents. | V237 : intégrité 3, dégâts temporisés si un ennemi occupe le levier non gardé par U07, défense réelle, groupe ennemi existant dirigé vers ce site, vapeur occultante. Pas de pièges source ni de raid complet sur une conduite de ravitaillement. |
| **W3-RTS05, ligne 10** — Le porteur entre trois cratères | Balise acquise à une position fixe. Pas de porteur rival, de leurre indépendant, de reconnaissance vraie/fausse, de choix de fuite ou de perte par sortie. | V237 : balise sur un rival existant, identification U01, leurre séparé, récupération U04/U21, fuite vers une sortie évaluée avec les alliés observés, perte réelle si le porteur sort. Pas de poussière laissant une trace temporelle ni d'abandon dynamique du leurre. |
| **W3-RTS06, ligne 11** — Les chasseurs derrière le vent | Escorte unique représentant une équipe ; aucun registre nominatif d'extraction. Le vent n'affecte pas la vision. Pas de caisse à abandonner. | V237 : U07 existants placés comme groupe isolé, U02 confirme la crête, U17 rejoint le groupe, rafales limitant les deux camps, sorties individuelles nommées. Caisse optionnelle et portage des blessés ne sont pas ajoutés. |
| **W3-RTS07, ligne 12** — Le relais attire sa relève | Désactiver/récupérer génériques ; opérateur ne s'échappe pas par le toit, boîtier n'a pas deux états intact/détruit, panneaux non destructibles. | Adaptation V236 conservée, contrat physique spécifique absent. |
| **W3-RTS08, ligne 13** — La cour avant l'effondrement | Secours/sécurisation ; aucun effondrement annoncé modifiant réellement les routes, plusieurs lots/personnes, ordre de chargement ou persistance des pièces. | Adaptation V236 conservée. |
| **W3-RTS09, ligne 14** — Les trois hauteurs de la chasse | Escorte sur carte de canopée ; trois niveaux et accès par rôle, coupe d'ancrages, bruit et proie autonome non simulés. | Adaptation V236 conservée. |
| **W3-RTS10, ligne 15** — Le cercle de la clairière | Observation/désactivation/tenue ; pas de proie autonome, plusieurs camps rivaux, duel accepté et choix effectif défi/corridor/extraction. Un seul camp ennemi dans le runtime. | Adaptation V236 conservée. |
| **W3-RTS11, ligne 16** — La piste n'est pas la cible | Identification/tenue ; les voyageurs neutres n'ont pas d'itinéraire réel, les pièges ne doivent pas encore les éviter, pas de classification des traces. | Adaptation V236 conservée. |
| **W3-RTS12, ligne 17** — Le retour par l'autre rive | Une escorte ; pas de deux groupes distincts avec routes de gabarits différents, capacité de pont et retour partiel par rive. | Adaptation V236 conservée. |
| **W3-RTS13, ligne 18** — Le quai avant le flot | Fenêtre périodique et tenue du levier ; pas de places de bateau, embarquement/départ/débarquement, nageurs, attaque de bateau ou maintien durant le débarquement. | Adaptation V236 conservée. |
| **W3-RTS14, ligne 19** — La dernière caisse du ponton | Charge lourde unique ; pas de treuil à deux opérateurs, lots multiples, manifeste du bateau adverse, choix personnes/dernière caisse. | Adaptation V236 conservée. |
| **W3-RTS15, ligne 20** — Le faux feu de l'île | Désactivation/sécurisation ; pas de vent affectant la visée, munitions adverses finies, repli avec lentille ou état précis de la tour. | Adaptation V236 conservée. |
| **W3-RTS16, ligne 21** — Les deux feux du retour | Signal/tenue successifs ; pas de deux balises maintenues simultanément, transports réels, extinction, sabotage et déroutement. | Adaptation V236 conservée. |
| **W3-RTS17, ligne 22** — Le convoi sur la fissure | Fenêtre de glace et escorte blessée ; pas de plaques à charge limite, rupture persistante, passage d'une charge à la fois, choix personnes/charge. | Adaptation V236 conservée. |
| **W3-RTS18, ligne 23** — Le refuge dans le souffle | Secours/tenue ; pas de fenêtre ouvrant une route physique, groupes d'arrivée distincts, défense prolongée choisie ou départ partiel. | Adaptation V236 conservée. |
| **W3-RTS19, ligne 24** — La galerie qui respire | Fenêtre thermique et réparation alimentée ; pas de vannes locales, livraison de pièces, circuit de refroidissement, portes individuelles et choix d'itinéraire. | Adaptation V236 conservée. |
| **W3-RTS20, ligne 25** — Le cordon dans la chaleur | Secours/scellement ; pas d'écrans successifs, opérateur propre à chaque fermeture, énergie, créature autonome et abandon de stock scellé. | Adaptation V236 conservée. |
| **W3-RTS21, ligne 26** — La charge entre les étages | Transfert/installation ; pas de capacité d'ascenseur, deux opérateurs, rotations, paliers sûrs, coupure de courant et test du relais. | Adaptation V236 conservée. |
| **W3-RTS22, ligne 27** — Le mandat au dernier palier | Escorte/tenue ; pas de transit allié réel, limite du mandat, poursuite détournée ou duel optionnel. | Adaptation V236 conservée. |
| **W3-RTS23, ligne 28** — L'abordage de la coque muette | Escorte et booléens courant/pression ; pas de transport, pression par compartiment, conduits à gabarit, équipement extérieur, seconde sortie ou prise de contrôle héroïque du même acteur. | Adaptation V236 conservée. |
| **W3-RTS24, ligne 29** — La soute des noms repris | Un témoin non combattant ; pas de personnes/objets multiples, capacités de poids/places, deux vagues, consentement du témoin et lots laissés. | Adaptation V236 conservée. |

## Contrats anciens qui contenaient déjà de la logique utile

`app/game/systems/clanWarRtsScenariosV119.ts` était appelé par l'ancien runtime d'opération V115, mais pas par V234–236. Il contient `warSourceRtsScenarioV119`, `warRtsScriptedEligibilityV119`, `createWarRtsScriptedObjectiveV119`, `resolveWarRtsScriptedTickV119`, `warRtsSourceSightV120`, `warRtsBeaconEscapeStepV121` et `warRtsRivalTargetV120`.

Ses six exercices imposent des porteurs U17/U19, des éclaireurs U01/U02/U05/U06, U07 pour relève/défense, U19 et U20 pour réparation, U01 et U04/U21 pour la balise, U02 et U17 pour le retour sous le vent. Ils suivent les charges et les équipes par identifiant, la chute du porteur, la livraison avant réparation, l'intégrité, le leurre, la fuite et les équipes extraites/perdues. Leurs anciennes coordonnées 9 × 6 et leurs tours ne doivent pas être copiés comme géométrie/temps du terrain continu 32 × 24. V237 reprend les contraintes, avec ses propres coordonnées et secondes annoncées.

### Ordres spécialisés restés dans le runtime historique

`app/game/systems/clanWarRtsSquadsV133.ts` possède aussi des actions qui ne sont pas des boutons cosmétiques :

| Ancienne action | Effet réellement présent dans cette branche historique | État du continu V236/V237 |
| --- | --- | --- |
| Suppression V135 | 2 RAV d'exercice, cible en ligne de vue, une réponse adverse empêchée. | Non portée. Ne pas assimiler toute attaque à une suppression. |
| Vigilance V136 | Deux ticks maximum, un tir déclenché réellement, coût 1 au tir. | Garde de secteur V236 partiellement comparable, sans reprendre ce contrat de réservation. |
| Appui V137 | Couvert réel, une fois par groupe, bénéfice défensif temporaire. | Ouvrages et garde V236 apportent un autre modèle, pas la même capacité. |
| Médecin V138 | U18 adjacent à un membre à 0 PV de son groupe, 3 RAV, limites par soigneur/patient. | Ne pas copier la réanimation avant de distinguer blessé à terre et mort. S11 V235 soigne uniquement un vivant blessé. |
| Évacuation V139 | Passage réel à la sortie avant la fin de la mission ; contraintes de relève et de porteur. | V237 permet désormais une évacuation individuelle dans les six contrats physiques ; pas une migration complète de toutes les contraintes historiques. |
| Feu croisé V144 | Deux tireurs physiques vers la même cible visible, 2 RAV, une réponse. | Absent comme ordre coordonné. Deux tirs indépendants ne prouvent pas cette capacité. |
| Relève V144 / transfert V145 | Groupes réellement voisins et conservation de la tenue. | V237 ajoute une relève de mission RTS02, pas un ordre général de transfert entre tous les groupes. |
| Échange, ralliement, circulation, marche | Organisation de passages et de files sur grille. | Une partie de leur besoin est satisfaite par déplacements continus, formations et patrouilles ; recopier les commandes case par case ferait régresser cette interface. |

## Structures : dix-huit sources, couverture partielle

Feuille **Structures de guerre**, lignes `numéro S + 5`. `D` = prix RAV, `E` = entretien, `F` = tours de montage, `G` = opérateur ; les descriptions `H/I` précisent effet et limites. Les valeurs ci-dessous sont celles de la source, sans conversion de matériaux/énergie.

| ID | Prix / entretien / tours | Opérateur | Couverture du continu, et code historique à réexaminer |
| --- | --- | --- | --- |
| S01 Poste de veille | 6 / 1 / 2 | U02 | Constructible V236, bonus de visibilité si occupé et entretenu. Rayon 16, PV 20 et seuil de hauteur 12 sont ajoutés pour le jeu. |
| S02 Abri de relève | 8 / 1 / 2 | U17 | Absent du continu ; repos dans les anciens travaux de guerre. |
| S03 Cache logistique | 10 / 1 / 2 | U19 | Caches préplacées V235 et capacité source de vingt RAV ; pas de cache librement construite avec dépôts de lots. Ancien registre de lots V87. |
| S04 Atelier | 12 / 2 / 2 | U20 | Absent du continu ; travaux et `app/game/systems/clanHoistMaintenanceV90.ts`. |
| S05 Balise de route | 4 / 1 / 2 | U06 | Absent comme objet implantable du continu ; ancien système de travaux. |
| S06 Plateforme | 10 / 1 / 2 | U13 | Constructible V236 avec couverture orientée. Pas de véritable plancher surélevé/angle mort inférieur. Rayon 22 et PV 28 ajoutés. |
| S07 Seuil | 12 / 1 / 2 | U07 | Constructible V236 ; défense directionnelle 15 % avec opérateur, attaque haute contournant la couverture. Rayon 24/PV 34 ajoutés. |
| S08 Pont | 14 / 2 / 3 | U12 | Absent du continu ; ancien travail avec ancrages et traversées individuelles. |
| S09 Quai | 16 / 2 / 3 | U25 | Absent du continu ; `clanWarSpecializedV107.ts` contient fenêtre et manifeste de bateau, dont trois places sont un réglage. |
| S10 Aire de montures | 12 / 2 / 3 | U21 | Absente du continu ; module spécialisé avec animaux, gabarit, eau et fatigue finie. |
| S11 Soin | 14 / 2 / 3 | U18 | Dépôt médical V235, trois traitements finis ; 6 PV / 6 s ajoutés, entretien de 2 RAV source. Pas de transport réel d'un patient ou indisponibilité de campagne. Ancien `clanWarMedicalV92.ts`. |
| S12 Relais de signaux | 12 / 2 / 2 | U28 | Absent du continu ; anciens travaux avec renseignement horodaté. |
| S13 Écran | 18 / 3 / 3 | U27 | Absent du continu ; spécialisé avec cellule finie de quatre charges et corridor bloqué, détour voisin ouvert. |
| S14 Duel | 8 / 1 / 2 | U08 | Absent du continu ; spécialisé avec signatures d'acceptation et objet disputé. |
| S15 Écoute | 10 / 1 / 2 | U05 | Absente du continu ; enregistrements localisés et incertitude dans le spécialisé. |
| S16 Retour | 14 / 2 / 3 | U17 | Dépôt préplacé V235, partiel. Ancien V88 suit patients et routes. |
| S17 Treuil | 16 / 2 / 3 | U20 | Absent du continu ; travaux + `clanHoistMaintenanceV90.ts`, deux opérateurs, charge déplacée entre niveaux et pannes. |
| S18 Escale | 22 / 3 / 3 | U26 | Absente du continu ; spécialisé avec transport autorisé, carburant, manifeste et trajet subdivisé réel. |

V237 n'ajoute pas ces structures manquantes sous un nouvel habillage. Les vannes, filtres et postes de ses six contrats sont des dispositifs scénarisés déjà présents ; ils ne débitent pas un coût de construction Sxx inventé. Les constructions payées demeurent dans le registre V236.

## Rôles, technologies et progression

Les trente types existent et produisent des combattants individuels. Cela ne signifie pas que leurs trente comportements sont implémentés. Avant V237, beaucoup se distinguaient surtout par les statistiques dérivées et le sprite. Exemples restant à porter : retour du disque U09, protection mobile U10, escalade U12, chaleur U14, filet U15, pièges U16, portage réel des blessés U17, réparation avec inventaire de pièces U20, monture U21, chien U22, faune U23, nage/navigation U25, quarantaine U27, liaison U28, escorte consentie U29 et coordination locale U30. V237 ajoute des rôles obligatoires aux contrats décrits ; il ne prétend pas résoudre tout ce catalogue.

`app/game/systems/clanWarBibleV6.ts` fournit déjà les équipes à membres nommés, états apte/blessé/mort, XP, fatigue et spécialisation A/B, ainsi que `applyWarResult`, `estimateWarTeam` et les choix de spécialité. Les anciens travaux exploitent une partie de ces données. Le moteur continu n'est pas raccordé à ces propriétaires :

- W3-R10 `C15` : facteur logistique 0,70 en rationnement ; non utilisé par les profils continus.
- W3-R11 `C16` : marche +10, bataille +20, repos −20, facteur `MAX(0,50 ; 1 − fatigue/200)` ; absence d'un cycle individuel de fatigue/repos dans le continu.
- W3-R14 `C19` et W3-UP01–03 : seuils 40/80 XP et spécialité exclusive ; aucune acquisition ou spécialisation locale V237.
- W3-UP04–08 : 4/6/8/6 XP selon résultat, finale 12 en remplacement et plafond par transaction ; aucun gain simulé dans cette tranche.
- W3-UP09 : remplacement d'un membre réel sans copier l'XP du mort ; les renforts d'exercice V235 ne constituent pas cette migration de campagne.

Les douze technologies historiques couvrent relais, filtres de terrain, plaques modulaires, gestion thermique, berceau médical, passage amovible, interfaces de sas, conteneurs, discrétion de signature, navigation, entretien partagé et archives d'exercice. Elles proviennent du classeur V85 distinct. Leur présence dans ce registre ne justifie ni douze recherches W3 inventées ni une économie infinie/unifiée à partir de noms voisins.

## Identité commune, héros et persistance : chantier explicitement restant

W3-METH05 `C10`, W3-METH10 `C15`, W3-R01 `C6`, W3-R02 `C7`, W3-R22 `C27`, W3-R23 `C28` et W3-R29 `C34` demandent les mêmes personnes/équipes/objets entre carte, RTS et action, une résolution unique par transaction, la reprise du même état et le même acteur lorsqu'il passe sous contrôle héroïque.

À la base auditée, `ClanWarOperationsV115.tsx` ouvre le continu avec les règles et l'ID de mission. La session `yautja.clan-war.rts25d.v236` et ses versions antérieures sont isolées de la campagne ; un `squadId` d'exercice n'est pas automatiquement un `teamId` de campagne. `app/game/systems/clanWarHeroActionV116.ts` possède un lien spécifique vers une action de forge KR05 et ses identifiants participant/équipe/opération, mais ne permet pas de prendre le même individu sur le champ continu courant.

V237 conserve ce cloisonnement. Il n'applique ni XP, ni décès, ni ressources à un propriétaire partagé qu'il ne connaît pas. Son rapport porte `campaignApplied: false`. Les pertes et lots sont persistés **dans la session locale** ; il n'existe toujours pas de nouvelle revanche créée depuis un état permanent de campagne conforme à toutes les colonnes M. Ces limites ne sont pas masquées par un écran de victoire.

W3-R20 `C25` impose de ne rendre que les personnes réellement arrivées. W3-METH09 `C14` distingue terminé, réussi, refusé et interrompu. V237 corrige ce point dans son périmètre : on peut extraire individuellement avant la fin du contrat ; si tout le monde est sorti sans l'accomplir, le résultat est **repli**, jamais victoire. Une sortie contestée ne téléporte aucune personne. Un repli clôturé peut nommer des personnes restées sur place, sans les rapatrier automatiquement.

## Livraison V237 vérifiée

### Moteur et API

Nouveau `app/game/systems/clanWarRtsMissionContractsV237.ts`, wrapper de V236 :

- `createWarRts25dV237`, `commandWarRts25dV237`, `stepWarRts25dV237`, `serializeWarRts25dV237`, `restoreWarRts25dV237`.
- État `missionV237` : objets et porteurs, dispositifs et opérateurs, ordres de travail, personnes nommées à l'extraction, météo, jalons et rapport.
- Commandes `mission-action`, `mission-drop`, `mission-evacuate` ; déplacements ordinaires et ordres tactiques restent possibles, en annulant les affectations devenues incompatibles.
- `warRtsMissionActionsV237`, `warRtsMissionTargetsV237`, `warRtsMissionObjectivesV237` fournissent les données à l'interface. Les cibles n'exposent jamais les coordonnées du porteur rival sous brouillard ; la connaissance d'une balise ne fournit pas son suivi permanent.

Le cache dérivé `scenarioControl` de V234 désactive les objectifs/escorte/extraction génériques uniquement en mode physique, applique la visibilité météo aux deux camps et interdit les tirs automatiques pendant le travail. V236 ne réaffecte pas le porteur ennemi scripté. Les statistiques source ne sont pas modifiées ni acceptées depuis la sauvegarde. La vapeur bloque les segments de vue, sans devenir un obstacle au déplacement ; les rafales réduisent la vision à 144 unités. Les dégâts périodiques génériques V234 sont désactivés dans ces contrats plutôt que présentés comme une autre mécanique de vent/vapeur.

Les éléments ajoutés sont finis : une charge ou un régulateur, une vraie balise et un leurre selon le mandat, des personnes déjà présentes. Pas de nouveau gain RAV. Les vannes nécessitent deux personnes distinctes ; la réparation ne démarre qu'après la livraison et progresse seulement pendant leur présence. L'assemblage interrompu est conservé. Une observation, une livraison et une vérification sont des actes séparés. Les sorties suivent les identités individuelles, y compris les renforts payés réellement arrivés.

### Réglages annoncés

`WAR_RTS_MISSION_BALANCE_V237` sépare les secondes/rayons des sources : action 2 s, réparation 6 s, relève 9 s, défense 12 s, intégrité 3 et dommage toutes les 3 s, interaction 58, sortie 100, contestation 105, vitesse de portage ×0,8, cycle météo 12 s avec phases de 3 s, vision de rafale 144. L'intégrité et les durées reprennent une adaptation des anciens exercices ; ce ne sont pas des cellules chiffrées de réussite des 24 scénarios. La relève U28 RTS02 utilise le détachement de signaux initial, elle n'invente aucune arrivée gratuite.

### Compatibilité des sauvegardes

Une nouvelle partie RTS01–06 reçoit le mode `physical`. RTS07–24 reste `baseline` et l'indique dans son rapport. Une sauvegarde antérieure V234/V235/V236 devient `legacy`, conserve ses unités/objectifs/RAV et n'acquiert ni régulateur ni nouveau groupe isolé. Pour le nouveau contrat, il faut relancer ce mandat ; charger une ancienne session ne réécrit pas son passé.

L'enveloppe V237 conserve le champ V236 et valide le scénario/source, les identités, les porteurs autorisés, les états d'objets, les coordonnées de livraison/sortie, les affectations uniques, les dépendances des jalons, les personnes extraites/perdues/restées, les chemins et les registres de dépenses. Les caches de visibilité, libellés, géométrie et rapports sont reconstruits. Les anciennes règles de chargement direct restent strictes : seule la couche V237 source-validée prend en charge les extractions partielles et les défaites par perte du circuit ou fuite de balise.

### Vérifications exécutées

Les tests moteur ont été exécutés en Node, sans compilation applicative globale ni navigateur par cet agent :

| Suite | Résultat observé | Ce qu'elle vérifie |
| --- | --- | --- |
| `tests/clan-war-rts25d-v234.test.mjs` | 14/14 | Navigation/collision, temps continu, ordres, brouillard, dépense de tirs, objectifs/escorte et sauvegardes de l'ancien champ. |
| `tests/clan-war-rts-logistics-v235.test.mjs` | 8/8 | Réserves finies, postes, lots, renforts, soin, registres et migrations. |
| `tests/clan-war-rts-tactics-v236.test.mjs` | 8/8 | Formations, patrouille, secteurs, kits, entretien/opérateurs, destruction, IA observée et checkpoints. |
| `tests/clan-war-rts-mission-contracts-v237.test.mjs` | 10/10 | 24 créations/restaurations, anciennes versions sans nouveaux objets, rôle et chute/reprise de charge, traversée gardée et sortie RTS01, relève RTS02, livraison/vannes/réparation RTS03, intégrité RTS04, leurre/balise/fuite RTS05, LOS météo, extraction nominative RTS06, repli, contestation et rejets transactionnels. |

Commandes finales de cette vérification :

```sh
node --test tests/clan-war-rts25d-v234.test.mjs
node --test tests/clan-war-rts-logistics-v235.test.mjs tests/clan-war-rts-tactics-v236.test.mjs tests/clan-war-rts-mission-contracts-v237.test.mjs
```

Les parcours de réussite mettent les adversaires hors de combat dans la préparation des fixtures pour isoler les mécanismes ; ensuite les actions suivent leurs chemins, temps de travail et sorties réels. D'autres cas gardent un adversaire réel pour le levier, la visibilité et la fuite. Cela prouve ces comportements et la non-régression des 30 tests précédents, pas l'équilibrage intégral des six batailles, leur qualité visuelle ou la complétude des 24 scénarios. Les mesures de simulation V236 précédentes ne constituent pas une mesure de FPS V237 ni un diagnostic du crash du navigateur.

## Priorités suivantes, sans résultat prétendu dans V237

1. Raccorder le propriétaire d'opération et les vrais `teamId/memberId/objectId`, puis un registre de transaction unique, avant tout gain ou perte de campagne. Le contrat de reprise doit distinguer ordre préparé, mouvement, résolution validée et retour, conformément à R29.
2. Porter un groupe cohérent d'ouvrages de transport : S08/S09/S16/S17/S18, gabarits, places/poids, opérateurs, trajets et manifestes. Ces mécanismes couvriraient les lacunes majeures des scénarios 12–14 et 21–24.
3. Élargir les contrats après les six premiers : objets/boîtier et fuites du RTS07, effondrements du RTS08, groupes distincts du RTS12, balises simultanées du RTS16. Chaque mission doit disposer de conditions et de tests propres avant d'être annoncée complète.
4. Introduire les capacités de rôles et les ennemis à ressources finies à partir des sources, puis fatigue/spécialisation avec les personnes persistantes. Éviter de transformer des statistiques générales ou des sprites en promesses de capacités non jouées.
5. Préparer le contrôle héroïque de la même entité et du même objectif partagé, avec entrée physique, délégation ou pause cohérente. L'ancien lien vers un exercice de forge ne remplit pas encore R22/R23.

Les propriétaires partagés et la progression sont laissés à ce chantier suivant par cadrage explicite ; ils ne sont pas simulés par des reçus fictifs dans V237.

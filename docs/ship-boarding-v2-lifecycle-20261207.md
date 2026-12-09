# Abordage spatial V2 — sabotage, retour au vaisseau et règles de chasse

**État actuel, 8 décembre 2026 :** voir [la validation V13](ship-boarding-v13-validation-20261208.md). Les nouveaux abordages offensifs conservent maintenant le même `HuntCanvas` pendant la décision et le retour, avec une enveloppe native version 2. Les sections V2–V12 ci-dessous documentent l'évolution et les contrats historiques ; leurs limites de moteur simplifié ne décrivent plus le chemin natif V13. Les archives version 1 restent compatibles.

Date : 7 décembre 2026. Branche : feature/ship-boarding-sabotage-escape-v2-20261207.
Portée : exploration spatiale (itinéraires V159 et bataille de Clan Ship), pas le mode ClanWars/RTS.

## Contrat jouable raccordé

- ShipBoardingV1 conserve les niveaux de HuntCanvas, les rencontres déterministes,
  le code d'honneur et la détection/combat du moteur de chasse.
- À l'attaque, choisir assaut ou infiltration avant l'entrée. L'infiltration
  réduit les effectifs des premières vagues (et laisse les vagues d'objectif intactes).
  La détection réelle relève encore de l'IA de HuntCanvas. Aucun faux compteur
  « jamais repéré » n'est créé.
- Après réussite : repartir en laissant la coque intacte, revendiquer la prise
  ou saboter. Échec/abandon ne donne jamais accès à ces issues.
- Le sabotage est déclenché depuis la console du sas après le combat. L'évacuation
  traverse le parcours réellement généré en sens inverse, jusqu'au premier sas.
  La passerelle signale que le navire personnel se place au sas d'origine.
  Trois méthodes : surcharge courte, charges, déclenchement différé.
- ShipBoardingEscapeV2 propose déplacement avec clavier (D/→, Q/←),
  sprint (Maj), forçage de porte (E), manette (stick, gâchette, A)
  et boutons tactiles maintenus. Obstacles de cloison/verrous, fuite de vapeur,
  intégrité de combinaison, compte à rebours proportionnel aux ponts.
  La simulation est pure/déterministe, cadencée par petits pas. Une fenêtre
  masquée ne consomme pas le chrono : retour sans saut temporel.
- Évacuation réussie → lancement et destruction ; échec du chrono ou de l'intégrité
  → défaite réelle. Aucune victoire inventée par le débrief.
- ShipBoardingV1 comporte une vignette spatiale de désamarrage / destruction,
  puis rapporte une seule fois l'issue au propriétaire de la rencontre.
- shipBoardingToEncounterOutcomeV1 accepte les nouvelles victoires
  destroyed et extracted ; les anciennes issues gardent leur sens.
- La résolution d'un contact spatial applique une prime de prise entière pour
  capture, 80 % pour sabotage réussi, 50 % pour coque intacte, moins les marques
  de déshonneur. Le voyage reprend une seule étape, sans double règlement.
  Les primes sont des règles originales de jeu, non des données officielles.

## Règles de lore et limites d'intégration

- L'honneur Yautja n'est pas synonyme de combat frontal. Le camouflage,
  l'embuscade, l'approche patiente et une chasse digne restent des options.
- L'explosion d'une coque ne crée pas automatiquement de trophée, d'honneur
  ou de cible digne. Les violations observées pendant la chasse restent appliquées.
- Les PNJ, prisonniers, civils et objets non combattants ne sont pas encore
  tracés physiquement à l'intérieur du sabotage V2. L'interface avertit
  de ne pas sacrifier une proie désarmée ; les règles de perte d'honneur liées
  à ces entités devront attendre les véritables données d'équipage.
- Une « prise du clan » signifie ici un rapport et un gain de marques.
  Elle ne crée pas encore une coque persistante dans l'inventaire de flotte,
  ni un équipage assigné ou un navire pilotable récupéré.
- La vignette extérieure est un rendu CSS transitoire, pas une cinématique
  1:1 film ni des sprites modulaires validés. Aucune fidélité de film n'est revendiquée.
- Les effets directs des choix sur les factions, les alliances, la poursuite IA,
  les membres perdus, l'économie et le calendrier de la galaxie ne disposent pas
  encore de contrats persistants dans le voyage V159.
- La fuite a un contrôle latéral et des obstacles jouables, mais pas encore une
  seconde scène HuntCanvas conservant les portes, entités, blessures et PNJ
  de l'aller. L'intégration complète des ascenseurs, dépressurisations, incendies
  dynamiques et équipages physiques reste un travail ouvert.
- Rien de ce lot n'est un contenu canonique reconstruit : classes, textes et valeurs
  de gameplay sont originaux et conservent une cohérence de chasse Yautja.

## Vérification

Tests à exécuter dans un checkout complet :

    node --experimental-strip-types --test --test-concurrency=1 tests/ship-boarding-v1.test.mjs tests/ship-boarding-resolution-v2.test.mjs tests/space-travel-boarding-v1.test.mjs
    npm run typecheck
    npm run lint

Parcours navigateur encore requis : les deux approches, le choix de retour,
la prise, les trois méthodes de sabotage, ouverture de porte et chrono expiré,
manette/tactile, réductions de mouvement, reprise d'un onglet masqué,
vieille sauvegarde V159, bataille spatiale défensive, débrief exactement une fois.

Ne pas déclarer ces parcours ni la revue artistique réussis sans preuve.

## Suite V2 : trace persistante dans la campagne

- `shipBoardingJournalV2.ts` ajoute un registre d'au plus 40 rencontres spatiales
  réellement réglées, lié à l'identité de la campagne et à son numéro de voyage.
- `GameClient` écrit ce registre **dans la même transaction** que les marques de
  clan et l'avancement de la route, avec refus en cas de doublon divergent.
- Le panneau des routes affiche les six derniers abordages et leur sort.
- Les anciennes sauvegardes sans ce champ sont inchangées. Les valeurs futures,
  incohérentes, étrangères à la campagne ou dédoublées sont rejetées à l'import.
- Une défaite par blessures avant l'explosion ne prétend plus que la destruction
  de la coque a été observée ; elle reste non confirmée.
- Ce registre est un historique, pas un système de propriété navale.

## V2.1 — raccord personnage modulaire à la fuite

L'évacuation possède une scène latérale en DOM avec le véritable
`HunterRigPreview` du joueur (gabarit, armure, armes, couleurs, masque,
poses idle/run et orientation). Cette scène utilise encore des décors de
coursive procéduraux en CSS ; elle n'est **pas** une reconstruction 1:1
du film ni le moteur de collisions physique du `HuntCanvas`.
La carte d'extraction conserve les distances et obstacles déterministes.

## V2.2 — aucune téléportation après une victoire

Le choix de repartir en laissant la coque intacte et le choix de prise
ouvrent maintenant une **traversée de retour physique** de la même suite de
ponts ; seul le sabotage lance un compte à rebours. L'infiltration peut
quitter un itinéraire silencieux sans porte verrouillée, tandis qu'un assaut
peut subir des cloisons et verrous encore fermés. La prime finale n'est
transmise qu'après avoir rejoint le sas.

La fonction de résultat `resolveBoardingDepartureV2` refuse désormais une
prise et un départ intacts tant que le retour au sas n'est pas réellement
terminé. C'est une condition d'admission vérifiée dans le système pur,
pas seulement dans le rendu des boutons.

## V2.3 — premières transitions SFX natives

L'entrée en sabotage réutilise le signal d'alerte procédural déjà
présent dans `GameSfxId`; dégâts, ouverture de verrous, retour réussi
et échec déclenchent les événements du moteur sonore existant. La
vignette d'explosion déclenche un son procédural en phase avec sa
dislocation visuelle. Aucun SFX de film n'a été importé ni présenté
comme une fidélité 1:1. La qualité audio reste à écouter en navigateur.

## Admission des résultats d'extraction V2

Le moteur de résultats transmet maintenant `returnedToAirlock: true`
**uniquement** quand l'extraction normale, la prise ou la fuite de sabotage
se termine réellement au sas. Le règlement spatial refuse toute nouvelle
victoire `destroyed` / `extracted` sans ce témoin, et refuse une destruction
dont le type de sabotage, le temps et l'intégrité d'arrivée sont illisibles.
Les anciennes victoires `captured` de V1 restent acceptées pour compatibilité.

## V2.4 — coursives recalées sur les ponts existants

La scène de fuite projette, en sens inverse, les **partitions de ponts**,
**passerelles** et **installations dangereuses** de `level.world`, la source
réelle utilisée au trajet aller par HuntCanvas. Un seul coefficient d'échelle
et une caméra suiveuse relient tout le chemin. Les repères graphiques sont
désormais cohérents en x et en longueur avec les vrais niveaux.

**Limite importante :** les passerelles, mécanismes et hazards historiques
ainsi dessinés ne sont encore que des représentations : seule la simulation
d'évacuation gère la collision des portes et les dégâts des obstacles V2.
Cela ne constitue pas une relecture complète des acteurs du HuntCanvas.

## V2.5 — identité réelle du vaisseau personnel en cinématique

Le handoff de route transmet le `ShipId` effectivement inscrit dans la
sauvegarde; la cinématique de désamarrage charge désormais le profil natif
du catalogue (`shipProfileAssetPath`) et son nom. Les anciennes rencontres
qui n'ont pas cet identifiant conservent le blockout géométrique.
Ceci utilise des ressources déjà présentes ; aucune nouvelle image
film 1:1 n'est prétendue générée.

## V2.6 — véritable pause de l'extraction

La fuite peut être suspendue avec Échap, Start de la manette ou le
bouton visible. Le chrono est gelé et les touches sont relâchées, y
compris au passage en arrière-plan. Un retour d'onglet n'inflige plus
de dégâts par saut de temps. La pause ne change pas le résultat
ni le règlement de mission. La tourelle n'est plus prise à tort
pour une porte à forcer.

## Admission stricte V2.7 — aucun gain pour un SAS non atteint

Le résultat de mission vérifie maintenant la progression physique jusqu'à
la dernière unité du parcours, la validité des bornes de route et un chasseur
vivant. Un simple `status: "docked"` fabriqué ou transmis trop tôt ne suffit
plus à enregistrer une capture ou destruction. Test négatif dédié.

## V2.8 — matrice de vérification spatiale

Les nouveaux tests parcourent chaque classe d'appareil et plusieurs
graines pour vérifier le retour réel au sas, sans se limiter à une
fixture unique. Ils vérifient également que le mode furtif n'invente
pas de dangers après une chasse sans alerte réellement relevée, et
que les trois sabotages n'utilisent ni le même temps ni les mêmes
risques de réacteur.

Ces assertions de simulation ne remplacent pas un parcours navigateur,
un contrôle de collision dans HuntCanvas ou une revue artistique.

## V3 — continuité des ennemis réellement survivants

Le résultat de `HuntCanvas` fournit désormais uniquement les unités hostiles
encore **vivantes et actives** à la fin de l'aller : identifiant, espèce,
archétype, position exacte sur le pont, santé et dégâts. La transition
génère jusqu'à huit contacts d'évacuation depuis ces unités, en inversant
les coordonnées de la même coque. Aucun adversaire mort n'est ressuscité.

Le joueur peut repousser un survivant avec F/X maintenu, sans nouvel
octroi de trophée ou de mise à mort enregistrée. Un humain peut être
contourné au camouflage ; une créature ou un Yautja ne devient pas
automatiquement aveugle au camouflage optique. Un hostile non résolu
bloque le passage jusqu'à son esquive ou son recul. Les tests vérifient
la provenance des contacts, les interactions et le refus d'une victoire
avec un adversaire actif sauté.

La sauvegarde enregistre seulement les nombres de contacts réellement
contournés ou repoussés dans le journal V2, pas les états complets des
acteurs. **Limite :** les confrontations de retour forment un mini-moteur
de contrôle simplifié. Ce n'est pas encore la même IA tactique / animation
de combat que `HuntCanvas` : acteurs, pathfinding et blessures corps
complets restent à raccorder à un système de persistance d'instance.

## Historique positionné dans le voyage — lot V3.1

Chaque **nouveau** rapport de route enregistre désormais l'identifiant de
la véritable liaison spatiale, l'étape de rencontre et ses systèmes d'origine
et d'arrivée. La position vient de la campagne et du contact réellement
généré, jamais de coordonnées aléatoires. Le panneau des routes montre le
segment et l'étape avec la prise / la destruction.

Ce registre conserve un événement historique, **pas** une épave physique
dans l'espace : il n'existe pas encore d'objet dérivant, de récupération,
d'IA de navire de secours ni de scène jouable liée à cette trace. Les
anciens rapports restent valides sans ces champs ; les rapports nouveaux
ayant des liaisons incohérentes sont rejetés.

## V3.2 — armement physique avant le chronomètre

Le sabotage ne se déclenche plus à distance depuis le simple écran de
résultats. Le mode jouable retourne jusqu'à la véritable zone
`engine-room` ou `bridge` du parcours généré, matérialise la console,
puis exige une interaction maintenue à portée. Le temps d'armement
diffère pour surcharge, charges et sabotage différé.

Le compte à rebours, le voyant rouge et les signaux sonores ne démarrent
**qu'une fois cette étape accomplie**. Passer devant la console sans agir
ne déclenche aucune destruction et ne crée aucun état de victoire.
L'échec avant armement ne confirme pas une explosion fictive. L'extraction
sans sabotage reste exemptée du terminal et du chronomètre.

Cette interaction se trouve encore dans le mini-moteur d'évacuation et
non dans le `HuntCanvas` d'origine; le placement est vrai sur le plan
de ponts, mais il manque les sprites 1:1 de la console et les animations
de la main Yautja sur l'appareil.

## V3.3 — retraite anticipée et position réelle

La fin d'une chasse abandonnée ne téléporte plus le joueur au pont.
Le résultat de `HuntCanvas` transmet la position horizontale du chasseur
et la longueur de sa véritable coque. La scène de retour se cale à
`worldWidth - playerX` sur l'axe inversé; les dangers déjà derrière
le chasseur n'ont pas à être rejoués, et seuls les survivants encore
devant lui peuvent barrer le passage.

Une retraite réussie est un `withdrawn` (sans prime de capture,
destruction ou honneur de victoire) ; si le joueur tombe avant son
sas, elle devient `lost`. Son lancement est explicite et ne nécessite
pas de prétendre que le boss a été défait. Les anciens résultats qui
ne disposent pas de coordonnées conservent le point de départ V2.

## Réconciliation main / SYS-01 — sécurité du transport

Une autre branche a ajouté le **repli physique de campagne** dans
`HuntCanvas`. Les fichiers de la PR ont été réconciliés avec ces
changements, sans perdre les reçus de repli ni les captures de l'abordage.

Le test de `tests/hunt-physical-retreat-v1.test.mjs` vérifie maintenant
le refus du transport planétaire sur les niveaux `ship-boarding-*`.
Le bouton de repli planétaire est masqué dans ces seuls niveaux : l'action
« Décrocher et regagner le sas d'amarrage » lance notre trajet inverse
depuis la position réelle du chasseur. Les autres chasses conservent
le système SYS-01. Le workflow ciblé inclut la vérification de ces
deux contrats.

## V3.4 — interverrouillage physique du sas de retour

Atteindre la dernière coordonnée du chemin ne suffit plus : une fois
au sas d'amarrage du vaisseau du joueur, il faut maintenir l'interaction
pour verrouiller la trappe et accomplir le cycle de pression (~1,65 s).
Si le joueur relâche, l'interverrouillage repart de zéro.

Le compte à rebours continue même après l'arrivée au sas jusqu'à
sa fermeture réelle. Une détonation pendant ce cycle provoque une
défaite ; aucun succès n'est accordé par une simple arrivée à
l'extrémité du niveau. Le cycle est aussi nécessaire aux prises et
retraits non sabotés. Les contrôles clavier / manette / tactile
sont déjà communs au bouton d'interaction existant.

## V3.5 — avaries atmosphériques après sabotage

Après armement aux machines, le sabotage déclenche une zone de pont
dangereuse liée au véritable segment `engine-room` / `bridge` :
dépressurisation pour surcharge réacteur, incendie local pour charges
ou vapeur cryogénique pour la méthode différée. La réserve
atmosphérique descend lors de l'exposition au vide ou aux vapeurs ;
la combinaison perd de l'intégrité de façon déterministe. Une
exposition prolongée à réserve vide amplifie les dégâts.

Une vanne de confinement **physiquement située avant le compartiment**
peut être manœuvrée en maintenant E/A. Ce choix ralentit la fuite,
mais évite l'exposition ; courir à travers le compartiment reste
possible et ne nécessite aucune clé introuvable. Aucun danger de
sabotage ne se déclenche avant l'armement, ni pendant un retour normal
sans sabotage. Le décor et les fluides sont encore des VFX de
blockout ; pas une simulation volumétrique d'atmosphère du HuntCanvas.

## V3.6 — renoncer à la destruction avant armement

La console non armée n'enferme plus le joueur dans une fausse impasse.
La scène d'évacuation propose « Renoncer au sabotage ». Le système pur
ne permet cette transition qu'avant le déclenchement effectif. Elle
conserve la position, les blessures, l'énergie, les portes déjà
déverrouillées et l'identité des ennemis survivants, tout en annulant
les dangers spécifiques au réacteur, les charges et le compte à rebours.

Le résultat final devient une **extraction avec coque épargnée**,
uniquement après fermeture réelle du sas. Le jeu ne crédite aucune
explosion, aucun trophée ou statut de prise du fait de l'annulation.
Un sabotage déjà armé nécessitera ultérieurement une véritable
mécanique de désarmement, et ne peut pas être effacé par ce bouton.

## V3.7 — désamarrage et poussée d'évasion

Le retour ne se valide plus immédiatement après avoir scellé le sas.
L'action transfère le joueur aux commandes de son navire. Il doit
maintenir une poussée avant (D / → ou joystick) pour franchir une
**distance de sécurité proportionnelle à la taille du bâtiment**.
Maj augmente la puissance de la propulsion. Le timer de sabotage
reste actif jusqu'à cette sortie du périmètre : un appareil qui
reste immobile à côté du réacteur perdu échoue, même si la trappe
est pressurisée. Les départs normaux et les retraites anticipées
nécessitent également la séparation, sans inventer d'explosion.

Un panneau extérieur propre à cette manœuvre reprend le sprite
profil du vaisseau effectivement équipé lorsqu'il est disponible,
sinon un blockout CSS identifié comme provisoire. La cinématique
de détonation reste ensuite conditionnée à la réussite de la
séparation. Il manque encore un pilotage libre de combat spatial
et une cinématique 2D 1:1 de chacune des classes ciblées.

## V3.8 — état réel de coque lors du désamarrage

Le résultat de `ClanShipSpaceBattleV1` expose déjà `hullLeft` en
pourcentage, mais ce chiffre correspond à la **coque du vaisseau du
joueur** et NON à la coque ennemie. La transition du combat piloté
le transmet désormais explicitement comme `playerHullPercent`.
Lors de la poussée d'évasion, un navire endommagé accélère moins
vite (facteur borné de 55 % à 100 %). Il ne retrouve pas
magiquement une propulsion intacte.

Les rencontres d'itinéraire sans combat piloté reçoivent une valeur
neutre de 100 %. Cela ne crée ni nouvelles avaries à la flotte,
ni état ennemi extrapolé depuis les dégâts reçus par le joueur.

## V3.9 — campagne de contrôle du moteur pur (non navigateur)

Un contrôle ponctuel a évalué les **fonctions pures réelles** de
`shipBoardingResolutionV2.ts` dans une isolation JavaScript, en retirant
uniquement les déclarations de type TS : 25 graines x 3 modes x 2 approches
x 2 niveaux d'intégrité du navire = **300 parcours complets**. Chacun a
franchi les vrais ponts du scénario de référence, armé sa charge,
traversé les incidents, verrouillé le sas et mis l'appareil en sécurité
avant la fin du chronomètre. Aucun soft-lock détecté dans ces combinaisons.

Le même jeu de scénarios est maintenant inclus dans le test Node
`tests/ship-boarding-resolution-v2.test.mjs`, pour être contrôlé par
CI et reproduit sur un checkout complet. Ce contrôle isolé **ne garantit
pas** que `tsc`, React, le rendu des assets, les manettes, la sauvegarde
ou le navigateur fonctionnent. Conserver la PR en brouillon.

## V4 — point de reprise d'une évacuation spatiale réelle

La fermeture ou le rechargement du jeu **ne doit plus imposer de
recommencer tout l'abordage** après avoir quitté le moteur de chasse.
Une seule reprise active peut être enregistrée dans la campagne sous
`spaceBoardingResumeV4`. Elle contient le contact et le voyage exacts,
la décision (prise, abandon, coque intacte, sabotage), la preuve de la
mission d'aller et l'état du mini-moteur physique à l'instant sauvegardé :

- santé/énergie, armement, fumées, oxygène, vannes fermées et portes forcées ;
- survivants réellement relevés pendant la chasse, rencontres repoussées,
  franchies ou encore actives, sans recréer de trophées ;
- temps de réacteur restant, sas pressurisé et distance de sécurité
  réellement parcourue par le vaisseau du joueur.

Le système crée un checkpoint **avant** de permettre le premier pas
du retour, puis renouvelle le dernier état confirmé à intervalles
d'environ quatre secondes, lors d'une pause ou d'une perte de focus.
Une écriture refusée produit un avertissement et ne prétend pas être
sauvegardée. La carte propose « Reprendre l'évacuation » uniquement
pour le même voyage, même contact et même graine de génération.

Sur restauration, la machine exige la géométrie authentique des ponts
du `ShipBoardingV1`; un plan étranger ne peut pas raccourcir la fuite.
Si cette géométrie a changé à cause d'une nouvelle version du jeu,
le joueur revient à la carte et **abandonne explicitement** l'ancien
checkpoint pour recommencer sans crédit artificiel de prise.

L'import `SaveGame` refuse les versions futures et les checkpoints
étrangers, malformés, suspects ou de mission achevée ; les anciennes
sauvegardes sans propriété V4 restent inchangées. Le checkpoint ne
sert jamais de reçu de victoire. Après débrief effectivement confirmé,
la même transaction qui avance la route et inscrit le sort du bâtiment
efface le checkpoint. La reprise ne garantit pas encore une
sauvegarde de combat en cours de `HuntCanvas` avant la phase d'évasion.

### QA V4
- `tests/ship-boarding-resume-v4.test.mjs` : reprise déterministe,
  import/export campagne, identité stricte du contact, compatibilité
  des anciennes sauvegardes, changement de topologie, sabotage annulé,
  interverrouillage et résistance aux relectures de progression.
- À valider dans un vrai navigateur : chargement après coupure pendant
  l'armement, fermeture du sas, reprise avec manette, deux onglets,
  échec d'écriture locale et déploiement sans assets de film.

## V5.1 — contre-ordre physique au réacteur (lot codé, CI et navigateur à qualifier)

Une surcharge déjà armée ne peut pas être effacée par le bouton « Renoncer » :
l'issue ne change que si le chasseur **revient à la console d'origine**,
s'arrête, puis maintient **R / Y / tactile pendant 5,5 s sans interruption**.
La manœuvre est traitée par le moteur déterministe avec le **compte à rebours
toujours actif**. S'éloigner, bouger ou relâcher la commande remet
le progrès du désarmement à zéro ; une détonation pendant la manœuvre reste
un échec réel. Le contrôle distinct de l'interaction E/A évite de
désamorcer accidentellement pendant une fuite en maintenant la touche
d'ouverture des portes.

Une fois l'opération achevée, le mode passe de `sabotage` à `return`.
Le compte à rebours est supprimé et aucun trophée de destruction n'est
crédité, mais les **brèches de coque déjà ouvertes et leurs vannes restent**
avec leurs dégâts : désamorcer le réacteur ne ressoude pas les tuyaux. Les
blessures, énergie, oxygène, position, acteurs survivants et portes forcées
sont conservés ; la traversée des fuites reste dangereuse.
Le trajet inverse, le sas, le désamarrage et la distance de sécurité
restent obligatoires. On ne peut pas transformer cette manœuvre en
« prise confirmée » : c'est un départ coque épargnée.

La preuve `reactorDisarmedV5` et le temps de maintien
`disarmHoldSecondsV5` sont des champs facultatifs, compatibles avec
les anciennes sauvegardes V4. La transition du point de reprise
`sabotage` → `leave` depuis un réacteur armé exige le maintien complet
et ne permet pas de faire disparaître arbitrairement les autres progrès
irréversibles. Cette preuve est **un état de gameplay local**, pas une
autorité cryptographique contre un joueur modifiant ses archives.

Tests Node ajoutés : désarmement manuel complet, interruption,
impossibilité à distance, expiration du compte à rebours, sortie
sans explosion, absence de prise inventée, import/refus des checkpoints
corrompus. **Ces tests sont écrits, pas encore déclarés réussis par CI.**
Vérifier aussi clavier/manette/tactile, annonce du changement de
mission, recharge en cours de maintien et absence de double résultat
en navigateur réel.

## Suites encore ouvertes : pas de faux « terminé »

Le contre-ordre au réacteur ne constitue ni des captifs sauvés,
ni une capture effective de la coque, ni une IA de pont persistante.
Le registre `shipBoardingJournalV2` conserve maintenant un reçu facultatif
de désarmement réel distinct de l'annulation avant armement, visible dans
la chronique de la route. Le journal reste une preuve de mission,
pas une coque acquise.
La fiche de production V5 doit continuer avec des acteurs **sourcés
depuis l'instance réelle du vaisseau**, le déploiement d'acolytes
autorisé par le roster de campagne, les ascenseurs et collisions du
même `HuntCanvas`, les épaves et remorqueurs persistants, les
droits de prise avec équipage assigné, puis les sprites et
cinématiques 1:1 soumis à revue artistique.

## V5.2 — dangereux compartiments sourcés du HuntCanvas (lot connecté, CI en attente)

Le rapport réel d'aller transmet maintenant le **plan des dangers de l'instance HuntCanvas** :
identifiants, type, coordonnées, dimensions, dégâts/seconde, cycles actifs et temps
écoulé. Au retour, le sous-système `projectBoardingWorldHazardsV5` inverse
leur axe X par rapport aux mêmes ponts et **ne simule que les installations qui
atteignent réellement la bande de sol**. Un danger situé sur une plateforme
supérieure n'est pas artificiellement plaqué sur la voie du joueur.

- Si ce relevé existe, même vide, les obstacles de sécurité et sentinelles
  V2 tirés d'un hash ne sont plus ajoutés au retour. Un vaisseau sans tel obstacle
  connu n'en reçoit pas magiquement après la chasse. Les dangers **causés par un
  sabotage réel** restent distincts.
- Les dégâts continus sont calculés sur la portion du chemin réellement traversée,
  avec son exposition, et les installations cycliques reprennent leur phase
  depuis le temps mesuré dans `HuntCanvas`. Camouflage ne protège pas de
  la vapeur ou d'un phénomène environnemental.
- Une pause ne fait pas avancer ces cycles. La santé et les fractions de
  dégâts en cours restent sauvegardées ; `nativeHazardsV5`,
  `nativeElapsedV5` et `nativeDamageRemainderV5` sont des champs
  **facultatifs** pour garder les anciens checkpoints V4 valides.
- Le serveur de sauvegarde refuse les dangers aux coordonnées hors de la coque,
  les cycles impossibles et la réécriture d'une liste ou d'un temps de
  danger déjà enregistrés pendant la reprise.
- La scène visuelle marque comme réellement simulées les installations
  source de ce registre. Les autres dispositifs du décor restent
  **visuels seulement**, jamais présentés comme une collision validée.

**Limite importante :** c'est encore une simulation de bande de sol en 1D.
Les plateformes, ascenseurs, coursives superposées, portes mobiles et
IA tactiques du `HuntCanvas` original ne sont pas encore exécutés en
continu dans le même moteur de retour. Les nouvelles captures ne prouvent
ni un intérieur 1:1, ni une traversée multi-ponts en hauteur. Les captifs
et les acolytes ne sont pas créés par ce relevé.

**Tests ajoutés** : dangers source vs faux obstacles, exclusion des
installations des étages supérieurs, phase de laser périodique,
dégâts continus, pause, ancien fallback, checkpoint intact/corrompu.
Le typecheck et les tests GitHub Actions du dernier lot sont encore
à confirmer avant de qualifier V5.2 de validé.

## V6 — les acolytes réellement présents peuvent quitter une coque ennemie

**Portée livrée dans le code, qualification CI/navigateur en cours :** les
rencontres d'abordage d'une **route V159** peuvent désormais lancer la chasse
avec zéro ou **deux acolytes recrutés et prêts**, affectés au **vaisseau
personnel réellement possédé** et installés dans ses quartiers. La sélection est
explicite avant l'aller : un seul membre sélectionné ne peut pas lancer un
faux équipage incomplet. Les réservistes, blessés indisponibles, personnages
absents de leur époque et membres d'une autre coque ne sont pas invoqués.

1. `eligibleShipBoardingCrewV6` lit `companionResidencePresence` et
   `ExpeditionRoster`; le catalogue des PNJ ne crée aucun droit de présence.
   Les autres types de combats spatiaux sans bail de voyage V159 restent
   **solo**, en attendant un contrat de persistance adapté.
2. Le `HuntCanvas` d'**aller** reçoit un plan `triad/ship` et instancie les
   deux véritables `HuntCompanion` (corps, PV, IA, ordres suivre/tenir,
   attaques et dangers). Il n'ajoute pas les patrouilles planétaires issues
   d'un pod et ne fait **jamais** apparaître un dropship sur la coque ennemie.
3. En quittant l'aller, `boardingCrewWitnessV6` transmet **les deux corps
   réellement simulés**, identifiant de session, santé, posture, coordonnées,
   ordre et composition explicite (y compris les deux membres par défaut).
   Une liste de recrutement seule **ne suffit pas** à produire ce reçu.
4. Le retour existant reste **en bande de sol 1D** : les chasseurs se
   déplacent individuellement vers le joueur à vitesse bornée, ralentissent
   lorsqu'ils sont blessés, subissent les dangers réels du pont et les
   avaries de sabotage. Ils ne traversent pas une porte non dégagée ni un
   hostile encore actif. Le joueur peut les rappeler, s'approcher pour
   porter un blessé inconscient (course ralentie), puis les embarquer
   **physiquement** au sas.
5. Le sas refuse sa fermeture tant qu'un membre est actif, inconscient ou
   porté mais non embarqué : aucun sauvetage automatique à l'arrivée du
   joueur. Un abandon exige une action **distincte et confirmée** devant
   le sas; il inscrit « laissé derrière », jamais « sauvé ».
6. Si la fuite est effectivement sûre, seuls les acteurs `embarked`
   deviennent `extracted`. Si la coque personnelle est détruite pendant
   l'évasion, même un membre qui venait d'embarquer **n'est pas crédité
   sauveteur**. Un camarade inconscient porté jusqu'au vaisseau reste à
   santé 0, devient `recovering` à l'accueil du clan, sans guérison fictive.
7. Le résultat est validé contre l'identité de la session/du contact,
   puis `settleExpeditionOutcome` est préparé avant **une seule écriture**
   comprenant `ExpeditionRoster`, voyage, marques, journal spatial et
   suppression du checkpoint. Le registre conserve les nombres réels
   évacués / manquants et refuse les comptes incohérents.
8. Le point de reprise V4 conserve en option les corps individuels, la
   santé, les ordres et les statuts. Il refuse un équipier étranger,
   une régénération de PV, un sas déjà fermé avec des membres encore
   dehors, ou la disparition d'une personne après checkpoint. Les
   anciens contacts sans V6 restent parfaitement **solo**.

**Contrôles prévus dans CI :** `tests/ship-boarding-crew-v6.test.mjs`,
`tests/ship-boarding-resume-v4.test.mjs`,
`tests/ship-boarding-journal-v2.test.mjs`, ainsi que les tests V2/V5
de sabotage, repli et chronomètre. L'exécution du **dernier commit**
GitHub, le `npm run typecheck`, le test réel navigateur,
l'accessibilité, les animations, manettes et tactile doivent encore
être confirmés.

**Limites ouvertes, sans faux terminé :** les acolytes utilisent leur
IA et collisions natives **sur l'aller**; au retour le déplacement demeure
un système intérimaire 1D, pas un deuxième `HuntCanvas` partagé. La
continuité des étages, ascenseurs, ordre Y, pathfinding et blessures de
combat en temps réel demande encore une instance physique commune.
Aucun prisonnier, civil, groupe inconnu, hound ou équipage de film
n'est créé ou « sauvé » par ce lot. Les missions de loyauté,
les sauts temporels et les héritiers doivent être branchés au
contrat de déploiement avant d'affirmer les avoir couverts.

## V7 — retour avec vraies coordonnées 2D et solveur physique partagé

**Codé sur la branche, pas encore déclaré « validé en navigateur » :** les
dangers V5.2 ne sont plus les seuls éléments hérités de l'aller.
`HuntCanvas` émet maintenant `boardingWorldGeometryV7` au moment précis
où le chasseur quitte l'instance : dimensions du monde, planchers,
plateformes solides ou sens unique, échelles et chaînes, dangers
(avec coordonnées Y et cycles), ainsi que **le vrai rectangle du
chasseur, sa hauteur, vitesse verticale et statut au sol**.

`shipBoardingReturnPhysicsV7` renverse uniquement la coordonnée X pour
l'axe de retour et appelle **le même `resolvePlatformMotion` que
`HuntCanvas`**. Les collisions latérales d'une cloison solide empêchent
le retour sans saut, contournement physique ou passage déjà ouvert.
Les passerelles acceptent un saut et l'escalade utilise les
échelles/chaînes du vrai niveau. Aucun nouveau pont n'est généré pour
cette phase. La scène de retour déplace verticalement le rig du
chasseur; Z/W ou RB saut, ↑/↓ montent ou descendent sur un
élément d'escalade réel. Les contrôles tactiles ont leurs touches
dédiées.

Contrairement à la projection plane V5.2, les dangers de V7 calculent
leur exposition sur les **rectangles dans les deux dimensions** et
reprennent les cycles du monde réel. Le relevé antérieur V5 ne peut pas
infliger un **double dégât** sur une traversée déjà traitée en 2D.
Le sas, la console et les vannes ne peuvent pas être manipulés depuis
une passerelle supérieure : le chasseur doit réellement être au niveau
du plancher et près du point correct. Si un acolyte n'est pas embarqué
ou explicitement abandonné, le sas reste fermé.

`spaceBoardingResumeV4` accepte les champs optionnels
`returnWorldV7`, `returnBodyV7`, `returnDamageRemainderV7`.
Le validateur rejette les dimensions impossibles, corps hors
limites, coordonnées de retour incompatibles, clés additionnelles
et fermeture de sas sans vraie présence au sol. À la restauration,
`SpaceTravelBoardingHandoffV1` **recompare toutes les plateformes,
échelles, collisions et dangers au monde réellement régénéré** de
la même classe / graine : un ancien checkpoint sur un plan différent
est refusé sans attribuer de récompense. Les archives antérieures
restent compatibles par le moteur de retour pré-V7.

**Tests ajoutés** : `tests/ship-boarding-return-physics-v7.test.mjs`
(miroir X, vraie collision, saut au-dessus d'un obstacle, échelle,
installation dangereuse au sol mais pas sur passerelle, cycle,
validation du checkpoint et sas), plus vraie source `HuntCanvas`
dans `tests/hunt-physical-retreat-v1.test.mjs`. Inclure le fichier
dans GitHub Actions avant de qualifier le lot. Tests CI, build complet,
manette, tactile et audit visuel en attente.

**Important : limites du lot** : le chasseur dispose désormais d'une
physique 2D sur le retour, mais **les acolytes V6 restent un système
de poursuite latérale** dans cette phase; ils ne partagent pas encore
le pathfinding des ascenseurs et étages du `HuntCanvas`. Les
événements d'équipage, les captifs, les portes mobiles avec IA
persistante et les sous-ponts ne sont pas encore des scènes
complètes en continuité. Des plateformes et échelles existent,
pas une flotte d'intérieurs 1:1 validée artistiquement.

## V8 — escorte Yautja en coordonnées 2D (lot codé, qualification encore ouverte)

Les deux acolytes recrutés et **effectivement observés** pendant
l'abordage aller ne reviennent plus seulement comme marqueurs X.
`prepareBoardingCrewV6` reconstruit dans la coque miroir un
`physicalBodyV8` pour chaque véritable acteur, depuis son centre
`boardingCrewWitnessV6.members[].x/y`. Les dimensions du corps
proviennent du gabarit `EXPEDITION_MEMBER_SIZE` réel du projet,
jamais de chiffres propres à un PNJ inventé.

Le moteur `shipBoardingCrewPhysicsV8.ts` utilise le **même
`stepBoardingReturnMotionV7` que le chasseur** : balayage de collision
avec les vraies plateformes solides et unidirectionnelles, gravité,
sauts balistiques depuis le sol et escalade par une échelle ou
chaîne effectivement présente dans le plan de départ.

**Ordres et secourisme** :
- Un compagnon `follow` se déplace à sa vitesse bornée, diminuée
  par ses blessures; `hold` conserve sa position, sous réserve de
  la gravité et des dangers du pont. La commande de rappel repasse
  explicitement les membres actifs en `follow`.
- Quand le compagnon et le chasseur ne sont pas au même étage,
  l'acolyte recherche un *point de passage existant* parmi les
  échelles traversant leur intervalle vertical. Il doit rejoindre
  cette échelle, grimper physiquement et retrouver le plancher.
  Un obstacle bas déclenche une tentative de saut avec le vrai
  solveur. Un chemin impossible ne donne jamais une téléportation
  de secours : le chasseur doit ouvrir une voie ou laisser le
  compagnon au risque de subir les conséquences.
- Le contact pour porter un membre à 0 PV exige la proximité
  **horizontale et verticale**; une victime allongée sur une
  passerelle n'est pas récupérable depuis le couloir dessous.
  Après le portage, son corps suit le corps réel du chasseur,
  conserve 0 PV et réduit la vitesse de celui-ci.
- Le retour au sas ne crédite comme embarqué qu'un acolyte à
  portée, au **bon plancher**. Un camarade sur le pont supérieur
  n'est pas « extrait » par proximité de X. L'abandon exige une
  confirmation explicite, enregistrée avant la fermeture du menu.
- Les dégâts environnementaux dépendent du **rectangle réel X/Y**
  et du cycle de la machine d'origine (plasma, vapeur, etc.).
  `damageRemainderV8` conserve les fractions de dégâts entre
  deux pas et entre deux reprises. Les brèches atmosphériques
  persistantes gardent leur effet indépendamment de l'arrêt du
  réacteur.

**Images et scène** : les rigs Yautja modulaires utilisés
pendant la chasse sont rendus à leur altitude réelle. Les
plateformes, passerelles, échelles et volumes dangereux sont
dessinés à partir des objets de `returnWorldV7` plutôt qu'un
décor qui aurait l'air praticable sans collision. C'est
un rendu technique; les gestes de portage, de montée, les
variantes artistiques de chaque clan et les intérieurs de
vaisseaux 1:1 demandent encore une production dédiée.

**Reprises** : chaque membre V8 porte un objet `physicalBodyV8`
facultatif et un `damageRemainderV8` facultatif; le validateur
V4 refuse une position sous la coque, un gabarit modifié,
un faux acteur, un compteur de dégâts hors limite et des
coordonnées X incompatibles. `GameClient` empêche le
retour en arrière d'un membre définitivement embarqué ou
abandonné, toute guérison non autorisée, la disparition
du corps physique et les déplacements irréalistes entre
checkpoints d'une même mission. Les anciens V6/V7
**sans corps V8** continuent par leur ancienne simulation
compatible, sans inventer des positions en hauteur.

**Tests écrits** :
`tests/ship-boarding-crew-physics-v8.test.mjs` (obstacle,
saut, ascension, bonne hauteur pour porter/embarquer,
dangers périodiques, position Y et checkpoint),
`tests/hunt-physical-retreat-v1.test.mjs` (les deux vrais corps
relevés depuis `HuntCanvas`),
ainsi que la matrice de non-régression V6/V7.
Le nouveau fichier est ajouté au workflow CI.
**Tests GitHub Actions et navigateur à confirmer**.

**Toujours incomplet :** recherche d'itinéraires élaborée
entre étages multiples, ascenseurs et écoutilles mobiles,
coopération tactique pendant la retraite (actuellement
les survivants ennemis restent un contact simplifié),
PNJ non-Yautja et captifs, continuité exacte des
animations de combat, scènes d'atterrissage et
textures/cinématiques 1:1. L'escorte V8 n'est pas
un moteur de jeu intégralement refondu.

## V9 — survivants ennemis sur le vrai étage, sans effacement de personne

Le retour ne doit pas simuler un garde sur le couloir du bas
simplement parce que le survivant original partage le même X.
L'instance aller de `HuntCanvas` transmet désormais, dans le
rapport `boardingHostilesV3`, deux propriétés **facultatives**
pour ne pas invalider les anciens rapports : `yV9`, centre Y
du corps réel, et `heightV9`, hauteur du même corps.

`prepareBoardingReturnV2` conserve ces données au lieu de
recréer un garde sur le plancher. Avant de reconnaître un contact,
le moteur calcule la position possible du chasseur par le vrai
solveur de plateforme; il vérifie qu'il a réellement atteint
l'abscisse de ce survivant et qu'une partie des deux corps
pourrait se rencontrer verticalement. Si l'ennemi est sur un
autre pont, le chasseur peut l'**éviter physiquement**, sans tir,
sans second trophée ni nouveau décès. Si l'ennemi occupe la
même hauteur, il conserve son rôle d'obstacle vivant et les
options de camouflage/repoussement du retour existant.

Les acolytes V8 appliquent le même filtre vertical aux
survivants enregistrés, évitant les murs invisibles causés
par un ennemi situé au-dessus d'eux. Un ennemi contourné
ou repoussé reste **visible à sa position originale en 2D**
avec un traitement graphique non agressif : son statut
`evaded` ou `repelled` ne le tue pas et ne le fait pas
disparaître du vaisseau.

`shipBoardingResumeV4` valide les données X/Y/hauteur,
leur cohérence avec le rapport original et leur stabilité
entre deux checkpoints. Une vieille sauvegarde sans Y conserve
son comportement conservateur pré-V9 : aucun nouvel étage
n'est fabriqué a posteriori.

**Tests ajoutés** à la suite V7 :
- hostile authentique au niveau supérieur contourné sans
  collision et sans perte de PV;
- hostile de même étage toujours réellement bloquant;
- adversaire sans Y conservant le contrat historique;
- report altéré (Y ou taille du garde) refusé au chargement;
- vérification des données d'ennemis contre les vrais corps
  `HuntCanvas` présents dans le test d'intégration SYS-01.

**Limites ouvertes :** ce nouveau filtre s'appuie toujours sur
des contacts de confrontation simplifiés. Le véritable combat
2D de retraite avec IA, déplacements d'ennemis, coordination,
cover, cadavres, armes, explosions et collisions sur tous
les étages n'est pas encore une session unique `HuntCanvas`.
L'affichage des survivants est une preuve de continuité,
pas un sprite source-film 1:1 terminé. Le QA navigateur,
les manettes et le CI des nouveaux commits restent à confirmer.

## V10 — captifs ORIGINAUX réellement instanciés et évacués

**Contenu écrit dans le dépôt, tests GitHub et navigateur encore à
qualifier** : le moteur d'abordage possède maintenant un contrat de
vie prisonnière *physiquement sourcé*, sans confondre les crânes des
trophées, le nombre de membres d'équipage et l'existence de civils.

Le registre `BOARDING_CAPTIVE_DEFINITIONS_V10` contient **une seule
rencontre originale explicitement documentée** : un non-combattant
retenu par la *Barge écorcheuse*. Il n'apparaît QUE lors d'un
abordage d'attaque si le niveau généré contient vraiment une
`cargo-bay` et qu'un point de sol sûr est disponible. Les
Rôdeurs Épine, Frégates Braise, missions défensives et configurations
sans cette soute n'ont **aucun prisonnier créé automatiquement**.
Cet acteur est une création du jeu et n'est pas présenté comme un
personnage connu de film, de comic ou de figurine.

### La vie du captif suit la véritable instance de combat

Dès `createShipBoardingV1`, sa géométrie, son identité, sa
santé et ses entraves sont transmises à `HuntCanvas`.
L'acteur est visible dans la soute de l'**aller** et possède un
corps `WorldRect` réel, collisions et dommages environnementaux.
Le joueur doit s'approcher à la bonne hauteur et interagir pour
libérer physiquement ses entraves. Une fois libéré, le captif
suit le chasseur lentement sans téléportation. À la fin de la
chasse, le rapport `boardingCaptivesWitnessV10` contient
**uniquement les corps présents à l'écran avec leur vrai état**.
L'absence de captif signifie absence de témoin et interdit
d'inventer un sauvetage après la victoire.

Les checkpoints de chasse conservent la position, les blessures,
la libération et les entraves, et refusent les personnages
étrangers à la rencontre. Les anciennes archives sans V10
restent sans nouveau captif ajouté a posteriori.

### La fuite et son prix

La même personne est ensuite projetée dans les mêmes ponts de
retour avec un corps 2D et un statut :
`restrained/freed/downed/carried/embarked/left-behind/dead`.

- Interaction de libération (T), portage d'un inconscient (H),
  progression plafonnée, vraie proximité X/Y, risques de
  chaleur, de plasma ou de dépressurisation.
- La porte du sas refuse la pressurisation tant qu'un captif
  encore identifié n'a pas été réellement embarqué,
  explicitement abandonné ou confirmé mort.
- L'abandon exige une seconde confirmation au sas et une
  **écriture de checkpoint reconnue** avant de masquer le
  choix. Un corps blessé ne compte pas comme « sauvé »
  parce qu'il se trouve dans la soute à proximité.
- Après une fuite sûre, **seuls** les captifs
  `embarked` sont déclarés `rescued`. Une
  perte de liaison pendant la fuite ne crédite aucun
  sauvetage, même si une personne avait atteint le sas.
- Les états non confirmés sont `missing`, pas
  automatiquement `dead`. Les décès ne sont enregistrés
  que si le moteur les a réellement constatés; la
  destruction du vaisseau ne devient pas un certificat
  inventé sans preuve d'issue.

La clôture de la route vérifie une partition exacte de
l'ensemble original `rescued/missing/dead`. La transaction
de sauvegarde écrit ensemble le trajet, les marques et
le journal, qui affiche séparément les comptes de captifs
réellement sauvés, restés à bord et déclarés morts.

### Compatibilité, sécurité et limites

La reprise V4 conserve éventuellement le témoin et les
acteurs du retour. Elle valide l'identité et la santé
maximale des personnes originales, les dimensions des
corps, les états, la position dans le plan physique,
l'embarquement et les changements irréversibles. Le
rechargement vérifie aussi la liste de captifs de la
**même classe/variante de vaisseau**, de sorte qu'un
prisonnier ne peut pas être déplacé d'une autre coque.

La silhouette actuelle est un **repère technique
original**, pas un asset final « 1:1 » ; le rig
spécifique et les animations de chaîne, libération,
traînée/portage, dialogue et panique sont encore à
produire. Les captifs ne savent pas encore emprunter
les échelles multi-étages de façon complète et
ne disposent pas d'une IA de négociation ou de
combat. Les captifs d'autres espèces ou réellement
documentés dans les films devront être **référencés et
instanciés chacun depuis une source vérifiable**, pas
inférés de l'arrière-plan d'une coque.

**QA ajoutée** : `tests/ship-boarding-captives-v10.test.mjs`,
extension `tests/hunt-physical-retreat-v1.test.mjs` sur la
vraie Barge écorcheuse, tests du journal, workflow de
l'abordage. Le CI, le build complet, les contrôles
manette, tactile et navigateur restent à confirmer.

## V11 — captif libéré, échelles et gardes bidirectionnels (code branché, CI non encore qualifiée)

Le captif **original et déjà observé par HuntCanvas** sur la Barge
écorcheuse utilise désormais pendant la **fuite** la même projection 2D
et le même solveur de plateformes que le chasseur :
shipBoardingCaptiveNavigationV11.ts. La fonction est appelée par le
retour V10 existant; elle ne crée aucun nouveau captif.

- La poursuite conserve une vitesse de non-combattant plafonnée, réduite
  si la santé tombe sous 35 %. Le personnage se rapproche de la
  **véritable échelle/chaîne** présente entre ses pieds et ceux du
  chasseur, s'aligne puis grimpe par pas physiques, sans saut de pont
  fictif. Une collision infranchissable reste infranchissable.
- Une petite cloison réellement rencontrée peut déclencher une
  tentative de saut résolue physiquement; un obstacle trop haut ou une
  plateforme sans échelle n'entraîne jamais de téléportation. La route
  générale multi-ponts, les lifts et les portes animées restent à
  développer.
- Au retour au sas, l'acteur doit toujours atteindre sa **hauteur
  d'embarquement**. Le garde survivant bloque aussi bien une progression
  vers la droite que vers la gauche sur le même pont; un garde de
  passerelle supérieure ne crée pas de barrage invisible en dessous.
  Un garde repoussé demeure vivant, mais ne bloque plus ce passage.
- Aucun champ nouveau de sauvegarde : corps, blessures, fractions de
  dégâts et statut déjà intégrés aux snapshots V10 suffisent. Une
  session ancienne sans témoin de captif ne gagne aucun PNJ.
- Le comportement de libération, portage, abandon volontaire,
  pressurisation du sas, explosion et reçu rescued/missing/dead de
  V10 reste inchangé. Le code V11 n'accorde aucun honneur,
  récompense, vaisseau ou trophée de façon autonome.

**Recette automatisée ajoutée** :
tests/ship-boarding-captives-v11.test.mjs, branchée au workflow
ship-boarding-v2.yml, couvre ascension par vraie échelle, échelle
absente, survivant réellement bloquant dans les deux sens, ennemi d'un
autre étage, refus de l'embarquement depuis une coursive supérieure
et affichage indicatif de l'échelle directement observée par le HUD.
Ce sont des tests écrits, **pas une affirmation de CI, build ou
validation navigateur réussis**.

### V11 n'est pas le pathfinding global définitif

Le véritable trajet entre plusieurs ponts, échelles interrompues,
ascenseurs mobiles, couloirs dépressurisés, portes verrouillées et
choix de détour nécessite un graphe dynamique **issu de la même
instance** HuntCanvas. Un personnage à court de chemin devra avertir
le joueur (« voie inaccessible », « accès bloqué »), être escorté vers
une alternative réellement ouvrable, porté depuis sa position
physique s'il est blessé, ou rester à bord après confirmation
d'abandon. Aucun « bouton sauver tous les survivants » ne doit
contourner l'absence de passage.

## V12 à V15 — suites de chantier ciblées, NON CODÉES par le lot V11

### V12 — IA tactique de retraite et protection des non-combattants
- Les ennemis vivants reprennent leurs positions, santé, vigilance,
  ligne de vue, munitions, délais de réarmement et affiliation de
  l'instance aller. Patrouille, poursuite et tir doivent fonctionner
  sur la même grille de collision 2D, jamais sur une seconde liste
  abstraite de gardes.
- Projectiles et effets de tirs ont une trajectoire et des collisions
  avec cloison, chasseur, acolytes et personnes non armées. Un coup
  reçu laisse une blessure mesurée et une cause de mort prouvable.
- L'ordre « protéger » d'un acolyte ne vaut que pour un membre
  réellement présent : protection rapprochée, tir de couverture et
  suppression de menace sans fabriquer une immunité au captif.
- Poursuivants et renforts doivent traverser sas et ponts existants
  selon alarme et itinéraire; aucune apparition automatique derrière
  une cloison scellée.

### V13 — conséquences Yautja avec preuves et doctrine de clan
- Distinguer une proie menaçante (chasse honorable), un défenseur
  hostile, un civil sans défense, un captif libéré, un prisonnier tué
  accidentellement, une mort causée par sabotage et une exécution
  volontaire. Aucune pénalité ne doit découler d'une victime supposée.
- Garder le camouflage et la ruse comme tactiques potentiellement
  honorables. Les Bad Blood peuvent agir autrement, mais les
  conséquences dépendent des témoins, de la faction, du code et
  de la doctrine du clan, pas d'une moralité universelle ajoutée.
- Journal/contrat de chasse, réputation, droit de réclamer une prise
  et fidélité d'un acolyte sont résolus **une fois** par rencontre,
  à partir de faits et preuves sauvegardés.

### V14 — prise effective, remorque et épave visitable
- Revendiquer un bord survivant ne crée pas automatiquement un
  vaisseau pilotable. Il faut relever son état, neutraliser la menace,
  démontrer l'autorité de prise puis organiser l'équipage et la
  navigation/remorque. Le navire devient un objet de flotte **après**
  règlement positif auprès du clan/chantier.
- Une coque explosée peut laisser une épave seulement si les
  débris/coordonnées/orbite sont conservés par l'événement. Elle peut
  être dangereuse, inaccessible ou pillée par un rival.
- Les récupérations (trophées, équipement, pièces détachées, marchandises)
  ont provenance, capacité de cargo, intégrité, propriété et prix.
  Une ressource non prélevée physiquement ne figure pas dans le butin.

### V15 — fin de mission cinématique fidèle et QA multi-supports
- Départ depuis son vrai vaisseau avec silhouette, équipage et dégâts
  réels. Trois variantes au minimum : coque laissée intacte,
  sabotage armé puis explosion à distance, fuite ratée.
- Le timing des plans suit les événements simulés : fermeture du sas,
  découplage, accélération en fonction de la coque du joueur,
  distance de sécurité et rupture de la cible. Une surcharge
  physiquement désarmée ne peut jouer l'explosion.
- Les animations en parties séparées, VFX (feu/vide/cryo), SFX et
  décors des intérieurs requièrent un inventaire de références,
  dessins réellement produits et revue artistique pour toute
  mention « 1:1 ». CSS blockout ≠ sprite final.
- Tests impératifs : clavier, manette, tactile, navigateur,
  sauvegarde/reprise, perte de focus, correction temporelle,
  identité d'acolyte, impossibilité d'extraire à travers un étage,
  explosion avant distance sûre et double crédit après recharge.


## V12 — lot implémenté et vérifié du 8 décembre 2026

La première tranche V12 est maintenant reliée : impacts hostiles sur le captif dans le vrai HuntCanvas, suivi physique partagé des captifs/acolytes jusqu'au pont et au sas, portage unique, reprise compatible avec les anciens doubles portages, exposition des corps aux dangers et corrections des consoles/désarmement. **177 tests locaux passent**, ainsi que le contrôle TypeScript complet. Un script reproductible vérifie quatre scénarios clavier du vrai composant de retour.

La description détaillée, les commandes exécutées, la fixture historique et les limites sont dans [le rapport V12](ship-boarding-v12-validation-20261208.md). Le manifeste distingue désormais les contrôles locaux exécutés des validations encore attendues. La même instance d'IA native pendant la fuite, les ascenseurs dynamiques, les prises/épaves, les assets 1:1 et la campagne navigateur complète restent ouverts ; le plan V12–V15 ci-dessus demeure valable pour ces parties non livrées.

## Lots de continuité V13–V14 — état du 8 décembre 2026

Le [lot V13](ship-boarding-v13-validation-20261208.md) conserve maintenant le même HuntCanvas entre l'objectif, la décision et le retour, avec ses corps, IA, projectiles, blessures et mécanismes de sas/réacteur. Son enveloppe native version 2 reprend la décision ou le retour ; les anciens retours version 1 restent compatibles.

Le [lot V14](ship-boarding-v14-validation-20261208.md) ajoute la reprise du combat initial de route dans une enveloppe version 3. L'écriture initiale précède la simulation, l'équipement engagé reste figé après rechargement, les refus d'écriture bloquent le combat et la mort finale est réglée avant le débrief. La rencontre engagée ne peut plus être remise à neuf par un relais ou par l'effacement de son point depuis la carte ; son repli reste physique jusqu'au sas.

Les régressions locales comptent **260 tests réussis** dans 19 fichiers. Le rapport V14 conserve les commandes, les autres contrôles exécutés et les limites du parcours navigateur. Les ascenseurs dynamiques, la navigation globale, les droits de prise, les épaves, les cinématiques approuvées et la qualification de la campagne complète restent dans la feuille de route. La PR #270 demeure en brouillon.

## Lot de cohérence de campagne V15 — état du 8 décembre 2026

Le [lot V15](ship-boarding-v15-validation-20261208.md) réunit maintenant la préparation du règlement dans une fonction de production partagée avec GameClient. Elle lie le résultat au contact capturé et à l’engagement V3 confirmé, puis prépare ensemble route, marques, journal, sort des acolytes et retrait du checkpoint. La fermeture du sas et les passagers déjà embarqués, abandonnés ou morts ne peuvent pas être contredits par le rapport.

**294 tests locaux passent**, dont les callbacks exacts de GameClient avec les vrais writer et mécanisme de réconciliation. Le parcours navigateur en rendu logiciel réussit le retour complet, l’écriture refusée, la confirmation récupérée sans double paiement, la perte définitive et le conflit ordonné de deux onglets dont l’un poursuit réellement la route. Le rapport documente les limites mémoire des analyses statiques locales et conserve leurs contrôles complets dans la CI. Le rendu accéléré, la campagne entière jouée sans poses de test et les objectifs de cinématique, de prises/épaves et de navigation globale restent à qualifier. Ce lot ne clôt pas ces éléments de la feuille de route initiale.

## Lot V16 — itinéraires statiques et sprites natifs

Le [lot V16](ship-boarding-v16-validation-20261208.md) relie maintenant les supports statiques du vaisseau par les seules échelles et chaînes présentes. Les acolytes natifs, le captif natif et le retour historique peuvent descendre puis remonter entre deux passerelles séparées à la même hauteur. Les gabarits, collisions, blessures, ordres et champs de sauvegarde sont conservés.

La [qualification de navigation](ship-boarding-v16-navigation-20261208.md) couvre douze cas nouveaux et 75 tests voisins : trois ponts, passage selon gabarit, cloisons, route impossible, invalidation de cache, blessure pendant l’escalade et vraie reprise V3 comparée pendant 420 images. Un scénario complet fait rejoindre le sas aux passagers depuis la passerelle, puis embarquer et pousser jusqu’au résultat de deux acolytes extraits et un captif sauvé.

Douze PNG originaux sont produits : dix poses du captif, une console et une vanne. Deux éléments de porte V21 sont réutilisés sous leur identité. Le rendu natif utilise les positions physiques et les états de transport/mécanismes, avec des pivots mesurés et un secours visible si une texture manque. L’[audit artistique](../production/ship-boarding-v2-20261207/art-v16/README.md) distingue les ressources existantes, les nouveaux fichiers et les manques persistants des douze catégories initiales. Aucun statut `validated` ni certification 1:1 humaine n’est attribué.

Les résultats de l’ensemble intégré, les captures navigateur, leurs montages contrôlés et la CI du commit publié sont référencés dans le rapport V16. Ascenseurs dynamiques, portes mobiles, tactiques de protection, art des dégâts/VFX, animations complémentaires, cinématiques, prises et épaves restent ouverts. La PR #270 demeure en brouillon.

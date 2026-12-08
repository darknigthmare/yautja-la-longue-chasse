# Intégration et qualification du 8 décembre 2026

**État de rédaction : consolidation locale en cours ; publication finale non établie par ce document.**

Les branches ont été rapprochées par système, en conservant les fonctions les plus
avancées et en corrigeant leurs raccords de sauvegarde, de simulation et de rendu.
Les résultats ci-dessous qualifient des périmètres précis. Ils ne constituent ni
une validation complète du jeu, ni une certification artistique 1:1, ni la preuve
que toutes les PR sont déjà fusionnées sur `main`.

Ce bilan complète [l'audit jeu, bible et Excel](AUDIT_JEU_BIBLE_EXCEL_20261208.md).
Il ne réécrit pas son snapshot historique et ne transforme pas les anciens liens
de preuve en tests exécutés pendant cette session.

## 1. Trois états distincts

| État | Ce qui est établi à la rédaction | Ce qui reste à consigner |
| --- | --- | --- |
| Intégration locale | Historique de consolidation disponible jusqu'à `ed8b6069d3f8cfe5d6f5687aed1599c83bfabe3e` ; médecine, dernières têtes #267/#270/#278/#285/#287, bible #288 et réserve #289 intégrées localement. | Commit de clôture des correctifs de qualification et des gardes V14. |
| Validation | Tests ciblés relus, reprises distinguées des premiers essais ; contrôles stricts de huit racines et de sept points d'entrée V14 réussis dans leur périmètre, après correction des diagnostics. | Attribution au commit final, puis contrôles distants sur son SHA publié. |
| Publication | Aucune publication globale n'est attestée ici. | SHA publié, état de chaque PR, contrôles du SHA publié et éventuel déploiement. |

La base distante initiale de l'audit était
`e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. La présence d'un commit de fusion dans
l'historique local ne suffit pas à affirmer sa publication. Les intégrations locales
récentes sont consignées en section 7 ; le responsable complétera séparément
l'état distant. La tête documentaire #288
`8b8362a0464cfb83f1721b5906069a2a9aab630c`, qui comprend les suites R4–R5, a été
rapprochée au commit local `21cec9659`.

## 2. Résolutions par système

### Sauvegardes, Homeworld et retours d'expédition

Les chemins anciens et récents de traversée ont été conservés avec leur version
de règles. Les nouveaux départs utilisent les règles courantes ; un ancien relevé
ne reçoit pas rétroactivement une physique différente. Les retours au garage,
l'usure, la fatigue et les blessures de monture suivent le même départ identifié.
Un refus d'écriture conserve le retour en attente pour permettre une nouvelle
tentative sans le régler deux fois. Les contrats et les récompenses physiques
enregistrent le registre et le portefeuille ensemble. [V02, V03]

La première capture destinée à une réserve pouvait être perdue lorsque le registre
endgame n'existait pas encore. Le raccord initialise maintenant ce registre dans
les deux chemins concernés, `openTravelSettlementV229.ts` et
`homeworldTraversalCheckpointV236.ts`, sans créer de réserve si aucune capture
qualifiante n'est cédée. Les tests couvrent le premier retour, le rechargement,
l'absence de doublon et la conservation d'une progression endgame déjà existante.
[V01]

Repère local : consolidation #252/#263 au commit
`6faa77982` ; points d'entrée : `app/game/save.ts`, `HomeworldHub.tsx` et les deux
modules de règlement cités ci-dessus.

### Compagnons, maîtrise, ateliers et soins de groupe

Les raccords de #269, #279, #280–#285 ont été réunis autour des mêmes états de
compagnon : disponibilité, réservation d'entraînement, équipement personnel,
maîtrise et usure. Les anciens bonus bruts remplacés par la règle commune V26 ont
été retirés afin de ne pas réintroduire un cumul parallèle. La garde-robe, le
portrait et la forge du brassard utilisent la même pièce possédée. Un atelier
reste indisponible pendant une réservation active, y compris après import de
sauvegarde. [V04]

Repères locaux : `408617902`, `c3bf3cd40`, `37b0bf3e0`, `75c3eeee8` et
`d88143695`. La dernière tête #285 est intégrée localement par `30fe15601`, puis
son extraction de garde réelle de secours est raccordée par `9ace3ba52`. Le
guidage V29 relie les soins au départ sans créer un second équipement ou effacer
une réservation de formation. Les 30 cas du lot sont couverts : 26 réussites
initiales et quatre reprises réussies après raccord de la fixture à la vraie garde
de scène de secours. Cette couverture ne déclare pas une publication distante.
[V19]

### Vaisseaux, abordage et réception au clan

Les intérieurs de #270, les secours et achats de #278 et les avancées natives de
#231 ont été rapprochés en conservant la continuité du propriétaire, du départ,
des compagnons et des retours. Le cycle d'import entre l'abordage et ses dépendances
a été corrigé pendant cette consolidation. Les objectifs de pont, la progression
de scène et le retour de `SpaceBoardingV216` ont été réconciliés ; les commandes
respectent pause et perte de focus. [V05]

Repères locaux : `92e32cb44`, `9a7bdfed4`, `580ef42c3` et `6faa77982`.
Les dernières têtes #270 et #278 sont ensuite intégrées localement par
`124829be4` et `08ca2dd40`. La récupération physique R1EH garde les stations,
routes, achats et consentements temporels dans leur règlement atomique. Les
27 cas ciblés de routes et secours sont couverts : 26 réussites initiales et la
reprise réussie du rendu SSR après levée des conflits de fusion. [V18]

Le lot final V14 passe **102 tests sur huit suites**, comprenant les nouveaux
contrôles et les reprises des comportements existants. La vérification stricte
de ses sept points d'entrée et le lint ciblé passent également. Les contrôles
protègent la continuité de la chasse, des soutiens, des fournitures et des mines
dans les reprises natives. Le raccord de simulation transmet aussi les paramètres
de loyauté et de maîtrise des compagnons : les références manquantes de la fusion
ont été corrigées. Les contrôles de types restent ciblés ; une suite de règles
d'abordage réussie n'atteste pas tous les trajets dans un navigateur. [V24, V25]

### THE PIT, carrière et contenus installés

La résolution #231/#252 conserve la carrière, les rivaux natifs, le personnage
personnel, les propriétaires de sauvegarde et le catalogue de **201 packs**.
L'ancien préparateur limité à 18 packs historiques ne doit pas écraser le catalogue
natif étendu. La préparation web vérifie les distributions et les ressources
réellement disponibles ; le runtime contrôle les manifestes et la disponibilité
des panoramas. Le nombre de packs ne mesure pas leur validation artistique. [V01]

La technique de contre du gantelet Tracker a été conservée avec son objectif
historique. Les impacts doivent être réels et qualifiants ; garde, coup manqué,
distance ou attaque ordinaire du chien ne donnent pas la récompense du contre.
Les récompenses restent liées au propriétaire, au pack installé et à une victoire
effective ; reprises et replays conservent leurs recettes versionnées. [V01]

Le raccord #267 conserve l'apparence complète du personnage personnel : chargement
atomique des sources sélectionnées, refus d'une banque devenue obsolète, erreur de
ressource explicite et nouvelle tentative possible. Après #287, les **80 variantes
intégrées** gardent leurs pièces dans le plan de rendu du PIT. Les tests comparent
aussi les matrices avec le rendu de chasse ; ils ne remplacent pas une revue
visuelle des poses et des contacts au sol. [V06, V09]

### Terre, Warp, endgame et Black God

Les parcours natifs issus de #231 ont été conservés lors de la reprise #252, avec
les améliorations de cycle de scène, de dialogue et d'extraction. Les gardes de
fin de chronique ont priorité sur les opérations de lancement, de reprise et
d'arrivée monté : un refus ne modifie pas la campagne. [V07]

Dans les scènes Warp, les répétitions automatiques du clavier sont absorbées.
Le pas initial reste unique et la cadence de déplacement appartient à la boucle
prévue de 170 ms ; saisie de texte, modificateurs et perte de focus restent protégés.
La formulation d'adjudant est conservée comme fonction, sans création d'un rang
supplémentaire. [V01, V08]

### Apparence, pigments, inventaire et arsenaux

#264 réconcilie l'inventaire des biomasks avec ses réserves de fidélité. Le raccord
#265–#268/#287 conserve les couleurs et les sélections locales, les collections
d'équipement liées, les ancrages d'épaule et de poignet et les nouvelles pièces
modulaires. Les cinq emplacements de filet sont explicitement reliés à la pièce
`fishnet` et au canal `outfit`. Les tests utilisent les vrais emplacements du
catalogue et vérifient que leur couleur ne se propage pas à la peau. [V10]

Le raccord des nouvelles sources ajoute quatre palettes de personnages et
26 échantillons représentatifs, ainsi que 59 palettes d'arsenal. L'arsenal compte
**229 palettes, 244 échantillons et 243 sources** : le même sprite de grappin
Lasershot conserve sa palette historique et sert aussi de projectile au canon
Lasershot. L'identité d'un échantillon comprend donc sa palette ; ce partage ne
crée pas un nouveau dessin. [V11]

Les pigments étendus comptent **3 265 échantillons, 1 887 suppléments modulaires et
19 065 pigments**, pour 2 368 pièces. Les anciens IDs, triplets et 1 802 suppléments
restent identiques. Une exception de source a été détectée : le PNG du plastron
Exiled a changé alors que son enregistrement de pièce n'avait pas changé. Son
rééchantillonnage conserve le triplet représentatif et actualise l'empreinte ainsi
que les pigments détaillés. Les générateurs natifs ont été contrôlés ; aucun
ancien triplet n'a été remplacé par une couleur inventée. [V12]

Les quatre nouvelles palettes sont également raccordées au registre documentaire,
avec les références utilisateur déjà présentes et sans nouvelle certification
officielle. Les anciens enregistrements restent identiques. Les empreintes des
reçus archive et univers étendu ont été actualisées, puis le générateur étendu a
été relancé : son contenu pigmentaire reste identique octet par octet ; seule
l'empreinte entrante du reçu archive évolue dans le reçu étendu. Le test ciblé de
liaison et les cinq contrôles de métadonnées passent. [V13]

La dernière tête #267 est intégrée localement par `c39264c06`. Le visage continu
combine voix, regard, clignement et effort sans rejouer une ancienne émission
vocale ; pause, réduction des animations et invalidation du propriétaire restent
contrôlées. La présentation distante des Isles conserve l'identité équipée,
borne les messages, les révisions et les horloges, et refuse les sources arbitraires.
Les **40 cas** de ce delta passent dans l'exécution groupée de 61 cas, dont les
21 autres concernent la médecine. Les essais WebSocket locaux des Isles ne valent
pas une partie coopérative WebRTC jouée dans deux navigateurs. [V20]

### Drones, chiens, gadgets et simulation des armes

Le raccord #287 conserve la manipulation au contact des gadgets, les interruptions
de geste, les réserves, les horloges de pause et les états de reprise. Le nettoyage
protège les objectifs et les trophées non récupérés. Les éclaireurs et chiens
conservent leurs ordres, leur état et les contraintes de leur laisse. Les corrections
de fusion évitent un recul physique appliqué deux fois et conservent les impacts
directionnels du bouclier. [V14, V15]

Les tests natifs exercent les fonctions réelles de simulation et de contact. Le
test d'interface des éclaireurs emploie, lui, des métadonnées graphiques synthétiques
déclarées. Un contrôle distinct a vérifié les **19 vrais PNG** de
`huntSupportArtV1.json` dans l'arbre Git #287 : SHA-256, tailles et dimensions
concordent. Cette vérification technique ne certifie pas leur apparence 1:1. [V14]

La dernière tête #287 est intégrée localement par `f56ff6698`. Elle ajoute les
installations physiques de soutien et le suivi des fournitures embarquées. Les
gardes de secours et de présence au vaisseau restent prioritaires ; une sortie
utilise les doses réellement emportées et restitue seulement le reliquat admissible.
Le lot de campagne couvre **73 cas distincts** après correction : 59 réussites
initiales, dix cas natifs rattrapés et quatre cas de récupération raccordés au vrai
helper de chronologie. La relance native compte 11 réussites, dont une déjà acquise ;
elle n'est pas comptée deux fois. [V21]

### Réserves préparées et chasses persistantes

La nouvelle PR #289 est intégrée localement par `ed8b6069d`. Sa console prépare
les proies, l'équipement, le transport et les soutiens d'une chasse ; le terrain
conserve un manifeste identifié, une révision et les commandes nécessaires au
rejeu déterministe. Une commande déjà réglée ne doit pas prélever ni créditer une
seconde fois. Les retours et incapacitations restent propriétaires de la scène
tant que leur bilan n'est pas clos. La navigation et un ancien callback médical
ne peuvent donc pas remplacer cette scène active. [V22]

Le rendu des alliés compose leur tenue V21 et leur brassard V24 avec les fonctions
communes. Le masque du joueur suit le masque réellement sélectionné, y compris
celui d'une variante utilisateur avec `biomaskId=null`. Les contrats « sans armes »
et « lames seules » conservent le corps et le visage natifs en retirant seulement
les couches exclues. Les quatre suites couvrent **36 cas distincts** : 16 de règles,
quatre de persistance, dix de navigation/reprise et six de rendu. Une observation
complémentaire des propriétés JSX et du rendu React SSR vérifie les raccords de
tenue et de masque sans modifier la sauvegarde. Ce contrôle n'observe pas des pixels
dans un navigateur. [V22, V23]

Trois limites fonctionnelles restent ouvertes dans cette tranche :

- Les captifs du manifeste préparé occupent le registre `reserveHuntV1.captives`.
  Les captures d'`endgameV213` et des retours Homeworld V229/V236 ne sont pas
  importées implicitement. Aucun inventaire unifié entre ces modes n'est acquis.
- Les incidents d'honneur apparaissent au bilan ; ils ne déclenchent pas encore
  une sanction du registre de justice ou de l'honneur de campagne.
- L'incapacitation du joueur dans ce nouveau simulateur n'alimente pas encore son
  dossier médical persistant. Le règlement des soutiens ne constitue pas cette
  liaison médicale du joueur.

Ces limites résultent de la lecture des modules `reserveHuntV1.ts`,
`reserveHuntSimulationV1.ts` et de leurs raccords de campagne. Aucun double débit
ou double crédit de captures n'a été détecté dans le périmètre des tests exécutés.

### Coopération distante

La preuve d'accès est attribuée par l'hôte à la connexion ; un message `hello`
ne peut plus revendiquer librement un siège. La frontière distante refuse les
commandes réservées à l'hôte, contrôle la provenance et les répétitions et ne
réserve pas un emplacement après un refus d'invitation. L'admission conserve le
véritable invité distant. Un échec de persistance ne produit pas d'accusé de
réception de réussite. [V01]

**Une connexion WebRTC réelle entre deux contextes de navigateur n'a pas été
établie pendant cette qualification.** Les tests de protocole, de session et de
callbacks ne doivent pas être présentés comme une partie coopérative réseau jouée.

### Bible R4–R5 : approfondissement documentaire

La tête #288 `8b8362a0` prolonge l'état R3 lu dans l'audit initial. Sa revue
incrémentale R5 vérifie 23 empreintes et 50 liaisons au code de référence déclaré,
`e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. Les graphes décrits disposent de chemins
accessibles et terminables ; ce contrôle porte sur leur description, pas sur leur
exécution dans le jeu. Les 42 nouvelles recettes restent non exécutées. Le plan
cumulé R1–R5 comprend 180 tâches et conserve exactement les 144 lignes antérieures.
Ce delta est une avancée de conception et de traçabilité, sans crédit de gameplay
supplémentaire. [V17]

## 3. Blessures persistantes et atelier de reconstruction

La tranche médicale issue du commit de travail `951b0d22` est désormais intégrée
au dépôt de consolidation par le commit local
`8db609c258b087b721594074e2fdb1fc6a834de7`. Elle réunit le dossier médical du joueur,
le panneau d'intervention, l'accès physique et les raccords de sauvegarde et de
fin de chasse. Les **21 tests médicaux ont été rejoués avec succès sur l'arbre
intégré**, dans le groupe final de 61 tests visage/Isles/médecine. Le commit de
travail n'est pas présenté comme un lien GitHub publié ; la publication du résultat
de consolidation reste à établir. [V16, V20]

Le service se situe dans la chambre des soins du `clan-lodge` et dans le poste
`medbay` du vaisseau. Une présence constatée dans la scène autorise l'intervention ;
la simple ouverture d'un panneau distant ne suffit pas. Le vaisseau fournit les
soins essentiels et la reconstruction médicale ; la pose volontaire demande
l'atelier complet du clan. Diagnostic, stabilisation, restauration naturelle,
réparation et prothèse médicalement nécessaire sont gratuits. La restauration
d'un membre défectueux n'oblige pas à choisir un implant. [V16]

La transformation volontaire d'un membre sain demande consentement et ressources.
La conséquence prévue est une relation traditionaliste locale, une seule fois
par emplacement, avec exception pour un statut Bad Blood déjà établi. Elle ne
retire pas automatiquement le rang ou l'honneur global et ne déclare pas un
personnage Bad Blood. Cette réaction est une coutume de clan proposée pour le
jeu ; elle n'est pas présentée comme une interdiction universelle démontrée du
code yautja. Voir [le document de conception et ses sources](../campagne/atelier-reconstruction-v1-20261208.md).

Le mode standard borne les séquelles : une seule conséquence mécanique active,
vitesse de chasse au minimum à 94 %, puis 97 % après stabilisation. Le mode
assisté conserve l'historique sans ralentissement. Le trajet vers les soins et les
commandes essentielles restent disponibles ; aucun délai réel de récupération
n'est imposé. Les écritures de dossier et de marques sont atomiques et les commandes
répétées ou périmées ne doivent pas débiter une seconde fois. [V16]

**Limite fonctionnelle à conserver :** le modèle et les tests supportent un membre
perdu et sa reconstruction, mais le combat courant ne possède pas encore de
déclencheur anatomique live de type finisher ou danger grave. Le raccord de chasse
enregistre uniquement une incapacité générale du tronc après une vraie défaite
avec second souffle consommé, hors rencontre protégée. Il ne prétend pas qu'un
bras a été sectionné. Les pièces visuelles de prothèses et leur fidélité restent
à produire et à valider séparément. [V16]

## 4. Preuves locales et portée des résultats

Les nombres ci-dessous décrivent les exécutions ou, lorsque cela est explicité,
les **cas distincts couverts après reprise**. Il n'existe pas de total global à
additionner : certaines suites recouvrent les mêmes modules et une relance peut
répéter un cas déjà réussi. Les premiers échecs et leur reprise restent identifiables.
Les journaux sont des fichiers temporaires de session ; les modules et tests
restent les points de reproduction du dépôt.

| Repère | Périmètre et résultat relu | Journal de session |
| --- | --- | --- |
| V01 | 47/47 : frontière coop distante, premières captures V229/V236, distribution/récompenses PIT, Tracker et répétition clavier Warp. | `/tmp/yautja-merge252-review/regressions.log` |
| V02 | 23/23 : traversées Homeworld V225/V227/V231, reprises et retours atomiques. | `/tmp/merge252-homeworld-tests.log` |
| V03 | 12/12 : contrats physiques, écritures refusées, récompenses et reprises après lecture de confirmation défaillante. | `/tmp/merge252-homeworld-contracts-retry.log` |
| V04 | 4/4 : garde-robes personnelles/clan, brassard, import et réservation d'atelier. | `/tmp/merge252-companion-retry.log` |
| V05 | 12/12 : raccord d'abordage V216. | `/tmp/yautja-merge252-review/boarding-final.log` |
| V06 | 28/28 : gardes UI de la consolidation #252. | `/tmp/yautja-merge252-review/ui-guards-fixed.log` |
| V07 | 3/3 : fin de chronique Black God avant lancement, reprise ou arrivée. | `/tmp/merge252-black-god-guards.log` |
| V08 | 26/26 : tests ciblés Warp après résolution. | `/tmp/yautja-merge252-review/warp-tests-final.log` |
| V09 | 11/11 apparence PIT dans l'exécution groupée de 37 tests ; les deux autres échecs de ce groupe concernent le raccord documentaire et un PNG arsenal absent, traités séparément en V11/V13. | `/tmp/yautja-merge287-palettes-tests.log` |
| V10 | 12/12 : couleurs communes/locales, cinq vrais slots de filet, sérialisation, alpha et cache. | `/tmp/yautja-merge287-colors.log` |
| V11 | 6/6 arsenal avec les 243 vrais PNG ; générateur natif `build-yautja-arsenal-colors.py --check` réussi. | `/tmp/yautja-merge287-arsenal-tests.log`, `/tmp/yautja-merge287-arsenal-generator-check.log` |
| V12 | Générateur étendu `--verify-local --check` réussi ; 4/5 tests unitaires, le dernier bloqué par un ancien PNG modulaire absent du checkout partiel, après vérification des empreintes d'entrée. | `/tmp/yautja-merge287-extended-check.log`, `/tmp/yautja-merge287-extended-tests.log` |
| V13 | Test ciblé du raccord documentaire : 1/1 ; cinq contrôles de métadonnées réussis ; reconstruction étendue puis `--check --verify-local` réussis après actualisation des reçus. | `/tmp/merge287-color-source-link-tests.log`, `/tmp/yautja-color-registry-final-verification-20261208.json` |
| V14 | 34/34 drones/gadgets/éclaireurs ; contrôle distinct des 19 PNG du manifeste. | `/tmp/merge287-native-tests.log`, `/tmp/yautja-hunt-support-asset-integrity.json` |
| V15 | 34/34 armes/checkpoints/collisions/mines ; reprise ciblée laisse et terrain 3/3. | `/tmp/merge287-weapon-integration-tests.log`, `/tmp/merge287-hounds-integration-retry.log` |
| V16 | 21/21 sur la tranche médicale initiale, puis les mêmes 21 cas médicaux rejoués avec succès après intégration locale `8db609c25`, dans le groupe V20 de 61 cas. Aucun double compte. | `/tmp/yautja-prosthetics-integration-20261208/outputs/qa-player-prosthetics-v1/final-tests.log`, `/tmp/yautja-final-facial-medical-tests.log` |
| V17 | Revue documentaire R5 : 23 empreintes, 50 liaisons de source, graphes et reprise des 144 tâches antérieures vérifiés ; aucune exécution runtime. | `/tmp/pr288-r5-incremental-review-20261208.json` |
| V18 | #278 : 27 cas distincts couverts ; 26/27 au premier essai, puis le cas SSR bloqué pendant la fusion réussit 1/1. | `/tmp/merge278-r1eh-routes-stations-tests.log`, `/tmp/merge278-r1eh-routes-ssr-retry.log` |
| V19 | #285 : 30 cas distincts couverts ; 26/30 au premier essai, puis 4/4 après raccord de la fixture à la vraie garde de secours. | `/tmp/merge285-departure-v29-tests.log`, `/tmp/merge285-departure-session-retry.log` |
| V20 | 61/61 : 40 cas du nouveau delta #267 visage/Isles et 21 cas médicaux intégrés. Les tests de transport local utilisent de vrais clients et le service WebSocket ; aucun succès WebRTC de navigateur n'en est déduit. | `/tmp/yautja-final-facial-medical-tests.log` |
| V21 | #287 soutiens et fournitures : 73 cas distincts couverts ; 59/73 initialement, dix cas natifs rattrapés dans une relance 11/11, puis 4/4 de récupération après import du vrai `confirmedMainlineYearV1`. | `/tmp/yautja-final-support-campaign-tests.log`, `/tmp/yautja-final-field-supply-native-retry.log`, `/tmp/merge287-support-recovery-retry.log` |
| V22 | #289 : 36 cas distincts couverts ; règles 16/16, campagne 4/4, navigation/reprise 10/10 après correction de la garde de scène et rendu 6/6 après assertion du vrai visage natif. | `/tmp/merge289-reserve-pure-campaign-routing-tests.log`, `/tmp/merge289-reserve-routing-retry.log`, `/tmp/merge289-preview-reserve-final.log` |
| V23 | Observation des vrais composants JSX et du SSR : tenue, brassard porté ou retiré, apparence native et masque utilisateur ; sauvegarde inchangée. Aucun rendu de navigateur certifié. | `/tmp/merge289-reserve-ally-render-proof.log` |
| V24 | Lot final V14 : 102/102 tests sur huit suites, comprenant les nouveaux cas et les reprises existantes ; contrôle strict des sept points d'entrée réussi, 1 450 sources résolues, aucun diagnostic ; lint ciblé réussi. Les sources résolues ne sont pas toutes des fichiers contrôlés sémantiquement. | `/tmp/yautja-v14-final-tests.log`, `/tmp/yautja-v14-supports-types.json`, `/tmp/yautja-v14-guards-lint.log` |
| V25 | Contrôle TypeScript strict ciblé sur huit racines : 2 842 sources résolues, 11 diagnostics réels corrigés, puis reprise PASS sans diagnostic ni modification pendant le contrôle. Ce résultat n'est pas un `tsc` global. | `/tmp/yautja-final-roots-types.log`, `/tmp/yautja-final-roots-types.json` |

Compléments relus : le contrôle de syntaxe #252 ne signale aucune erreur sur
821 modules (`/tmp/merge252-syntax.json`). Pour #267, 46 cas du groupe runtime
initial passent ; la reprise du fichier de bond natif passe ensuite 5/5 après
restauration des manifestes. Le groupe montures passe 29/31, avec deux cas de
lecture de pixels bloqués par des PNG absents du checkout partiel. Ces résultats
ne sont pas un build global ni une mesure de fluidité.

### Régression additionnelle : transmission de la triade au moteur

Le contrôle strict a révélé que l’enveloppe native `stepGame` ne transmettait plus
les paramètres de coopération, maîtrise et serment à `stepHuntSimulation`.
La signature et l’appel sont corrigés. Un test traverse maintenant le vrai moteur
avec Karhek et Saketh, sans remplacer le calcul des frappes : Karhek inflige 9 dégâts
sans bonus, 12 avec coopération, 13 avec maîtrise de terrain, puis 15 avec terrain,
coopération et serment réunis. Le plafond commun de +6 est conservé.
Le fichier natif complet passe 13/13 ; douze de ces cas figurent déjà dans les
102 cas V14 précédents. Il s’agit d’une régression nouvelle, pas de 13 succès
supplémentaires indépendants. Preuve : `/tmp/yautja-v14-supports-final-13-tests.log`.

### Dernière vérification visuelle et médicale

La prévisualisation réserve passe 6 cas, le cadrage 10 cas et l’arsenal rendu 11 cas.
Le helper de cadrage parcourt désormais les vrais composants et leurs images articulées ;
les contraintes de géométrie restent présentes. Les neuf échecs initiaux de ce helper
avaient été reproduits sur le parent `f56ff6698`, avant la fusion de #289.

L’essai final du vrai GameClient valide sept observations : campagne chargée, marche et
portes jusqu’à l’infirmerie, poste physique actif, observation conservée pendant le panneau,
soin gratuit disponible, écriture du reçu `ship-medbay` et état restauré sans coût ni perte
d’honneur. Le bouton volontaire est désactivé à bord avec le message de retour à l’atelier ;
le consentement n’ayant pas été coché, cette dernière observation n’isole pas à elle seule
la cause géographique du refus. La recette a été corrigée pour un essai ultérieur.

Chromium plante ensuite sur `page.reload: Page crashed`. Il n’y a eu ni exception de page
ni requête `/game/` en 404, mais aucune preuve de rechargement complet ou de parcours clan
n’est acquise. Cet essai ne permet pas de diagnostiquer un manque de mémoire ou d’espace.
Le [rapport brut avec sa limite](ATELIER_NAVIGATEUR_20261208.json) conserve l’échec.
Les [huit contrôles de racine](TYPECHECK_RACINES_20261208.json) et les
[sept points d’abordage](TYPECHECK_ABORDAGE_20261208.json) portent leurs empreintes sources.

## 5. Limites encore ouvertes

- **Sources graphiques partielles.** Le checkout utilise le mode sparse. Les
  fichiers nécessaires aux nouvelles sources et aux contrôles d'arsenal ont été
  restaurés sans modifier leurs octets. Des tests de pixels historiques restent
  bloqués, notamment dès `public/assets/user-variants/ref01-comic-blue-dreads/head.png`
  pour les pigments étendus. Leur échec d'accès ne devient pas un succès de test.
- **TypeScript global indéterminé.** La tentative globale avec un heap demandé
  de 3 584 Mo a été tuée avec le code 137. Le journal
  `/tmp/yautja-integration-typecheck-initial.log` est vide : aucun diagnostic de
  type n'a été livré. Ce contrôle n'est déclaré ni réussi ni porteur d'une erreur
  TypeScript identifiée. Les vérifications ciblées ne le remplacent pas.
- **Portée du contrôle strict ciblé.** La vérification distincte des huit racines
  `GameClient`, `HuntCanvas`, `IslesModeV1`, `islesSceneV1`, `ReserveHuntFieldV1`,
  `HunterRigPreview`, `save` et `types` a d'abord livré 11 erreurs réelles. Les
  champs de glyphes, le contrat de pose modulaire, les paramètres de bonus de
  compagnons et le type de plage horaire Isles ont été corrigés. La reprise est
  **PASS : zéro diagnostic, 2 842 sources résolues et aucune modification pendant
  le contrôle**. Le contrôle sémantique porte sur les huit fichiers racines ;
  résoudre leurs dépendances ne signifie pas contrôler sémantiquement l'ensemble
  du dépôt. Le résultat strict V14 est lui aussi limité à ses sept points d'entrée.
  [V24, V25]
- **Lint incomplet.** Le lint du grand `PitCanvas.tsx` a atteint la limite mémoire
  JavaScript (`/tmp/yautja-merge252-review/lint-canvas.log`). Les lint ciblés réussis
  ailleurs ne permettent pas de qualifier le lint complet du dépôt.
- **Réseau et navigateur.** La session WebRTC réelle entre deux navigateurs n'a
  pas été établie. Le parcours médical complet n’est pas certifié : la dernière exécution valide
  sept observations jusqu’au soin écrit, puis Chromium plante au rechargement.
  Les anciens essais `Target crashed` / `ENOSPC` restent des échecs historiques distincts.
  Ni le rechargement, ni le parcours clan, ni le refus distant isolé ne sont qualifiés.
- **Art et lore.** Les statuts `generated-unvalidated` et les réserves
  `not-certified-1-to-1` restent en place. Dimensions, empreintes, chargement,
  matrices et tests de simulation ne remplacent pas une comparaison artistique
  aux références. Les créations originales, adaptations et attestations doivent
  rester distinctes.
- **Appareils et performances.** Aucune conclusion globale n'est donnée sur les
  appareils physiques, le framerate, la mémoire en longue partie ou l'ensemble
  des parcours de campagne. Une preuve locale garde son scénario et son périmètre.

## 6. Les deux classeurs historiques restent des snapshots

Les deux classeurs ont été rouverts en lecture seule directement depuis le commit
`5d78e6aca80488fe974664f5ca56e79dcc61de91`. Leurs empreintes concordent avec
`audit-data.json` et `verification-audit.json`. Leur date métier demeure le
**3 décembre 2026**, sur la base `843c3e21a7a7f4f7e23facdeff85818a2e623f84`.
Aucune cellule des classeurs source n'a été modifiée pour ce bilan.

| Classeur source | Lecture confirmée | SHA-256 |
| --- | --- | --- |
| `production/INVENTAIRE_BIBLE_20261203.xlsx` | 5 feuilles : Synthèse, Campagne, Transverses, Avenants, Preuves. Le snapshot suit 68 missions, dont 67 raccordées et une partielle, 145 points transverses, 49 PR historiques et 1 516 références de preuve. | `480cf2bb67a2bcded428424fadf02c75e1c384e06d4ae6655d120f381aeb09c0` |
| `production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx` | 6 feuilles : Synthèse, P0, P1, P2, P3, Livraisons. La qualification technique du lot XX conserve le périmètre et les réserves inscrits dans ce snapshot. | `0c4eae7493aecf201d592fae92a92150cd95153429aa5b7d927e8fde7893ba9c` |

Sources accessibles au commit audité :
[inventaire bible](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx),
[lots P0–P3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx).
Les 1 516 références ne sont pas 1 516 tests nouvellement exécutés. Le statut
« raccordé » ne clôt pas les réserves de la fiche. Les dix priorités et leur
classeur de synthèse du 8 décembre restent dans le rapport d'audit séparé.

## 7. Clôture de l'intégration et publication — à compléter

Cette section est réservée à l'état final constaté après les dernières intégrations.
Elle doit porter les références exactes du résultat publié, sans réattribuer les
tests intermédiaires à un autre SHA.

| Point de clôture | État à la rédaction |
| --- | --- |
| Commit de consolidation finale | Dernier repère local `ed8b6069d3f8cfe5d6f5687aed1599c83bfabe3e` ; commit de clôture des correctifs de qualification encore à consigner. |
| Médecine et blessures persistantes | Intégrées localement par `8db609c258b087b721594074e2fdb1fc6a834de7` ; 21 cas médicaux rejoués avec succès. |
| Dernière tête #270 | Intégrée localement par `124829be426a9869797bd78197c33aec540269cb`. |
| Dernière tête #278 | Intégrée localement par `08ca2dd408b00522c3b400ccb0a45cb6bd961d9f` ; 27 cas ciblés couverts après reprise. |
| Dernière tête #285 | Intégrée localement par `30fe15601d40bb356723e23d378ebdd6d363ef63` ; raccord de fixture de session `9ace3ba52` ; 30 cas couverts. |
| Bible #288, tête R4–R5 `8b8362a0` | Intégrée localement par `21cec9659b92704965f22077ff6268816d5dd77b` ; nature documentaire conservée. |
| Dernière tête #267 | Intégrée localement par `c39264c06b472acd890cc3bd21675d56969361be` ; 40 cas du delta visage/Isles réussis. |
| Dernière tête #287 | Intégrée localement par `f56ff6698d2bf1893b4a5c99285a8e48ab700195` ; 73 cas distincts soutiens/fournitures couverts après reprises. |
| Nouvelle réserve #289 | Intégrée localement par `ed8b6069d3f8cfe5d6f5687aed1599c83bfabe3e` ; 36 cas couverts et limites fonctionnelles consignées en section 2. |
| Gardes V14 et qualification stricte | V14 : 102 tests, lint ciblé et contrôle strict des sept points d'entrée réussis ; huit racines : reprise stricte réussie après correction des 11 diagnostics. Attribution au commit de clôture à compléter. |
| SHA effectivement publié | Non établi ici. |
| PR fusionnées et PR encore ouvertes | À renseigner depuis l'état distant final. |
| Contrôles distants sur le SHA publié | À renseigner ; ne pas substituer les contrôles d'une ancienne tête. |
| Déploiement ou livraison jouable | Non établi ici. |

# V5 — Interception Enforcer sur un départ identifié

**Date : 10 décembre 2026.** Ce lot ajoute une intervention de capture vivante
effectivement jouée entre deux activités. Il ne constitue pas une campagne de
traque galactique complète, une exécution d’Enforcer ou une refonte du tribunal.

## Point de départ et cause

Le propriétaire de campagne vérifie le départ avant d’ouvrir la chasse, puis à
nouveau avant de réserver l’arrivée planétaire. Il vérifie également
l’engagement d’une liaison spatiale V159 de type `clan`. Un voyage ou une
chasse déjà engagé ne reçoit pas cette nouvelle rencontre rétroactivement.

L’intervention demande ensemble un mandat actif de capture vivante applicable
aux routes alliées, un incident dont le joueur est l’auteur réel et une preuve
authentique effectivement transmise à cette juridiction. Les agressions et
meurtres des parcours Bad Blood V2/V3 utilisent leur dossier existant. Une
apparence, une race, une origine, l’exil volontaire, une réputation ou une
accusation non établie ne créent pas ce détachement. Les autres contrôles et
recours judiciaires restent dans leur propriétaire historique.

Pour une chasse, le système d’origine doit être relié à une liaison `clan`
explicitement cataloguée par V159 : Oseris, Nivalis, Cinder, Kaail, Naraka ou
Serekh. Il s’agit du poste de départ de cette liaison, pas d’une garnison
présumée sur chaque planète du système. Acheron, Vardos, Pelagos, Mycora, Umbra
et Tempest ne reçoivent aucun capteur de ce relais. Leur destination de chasse
reste valide pour les contrôles ordinaires. Les routes humaines, sauvages et
interdites n’importent aucun mandat de clan dans ce lot.

Cette correspondance entre liaisons et juridiction est une règle de cette
campagne. Elle ne prétend pas ajouter une géographie canonique à la franchise.

## Rencontre et choix jouables

Shaal-Keth est un prévôt-capteur original affecté au relais. La sommation nomme
les faits transmis, le départ suivi et le moyen d’identification : le
transpondeur de ce départ. Elle propose une reddition immédiate ou l’entrée
dans le terrain natif. Elle annonce les conséquences avant le choix.

| Choix ou événement | Ce qui est effectivement joué | Conséquence conservée |
| --- | --- | --- |
| Reddition avant l’entrée | Acceptation de la sommation | Détention existante, équipement conservé, aucun combat ajouté |
| Entrée et fuite | Déplacements, sauts, couverts et seuil de sortie du terrain Canvas | Fuite seulement à proximité physique du seuil et après deux secondes continues sans contact visuel ou thermique |
| Confrontation | Les impacts réels des armes réduisent une protection de capture finie | À zéro, le capteur se retire vivant ; le chasseur doit encore rejoindre la sortie |
| Capture par le capteur | Approche par l’IA native, télégraphie et coups effectivement portés | Neutralisation à un point d’intégrité, puis détention ; aucune mort Hardcore et aucun Second Wind fabriqué |
| Reddition en cours de poursuite | Commande explicite depuis la pause, avec le point physique actuel | Même procédure de capture vivante et même sauvegarde que le résultat |
| Échec d’enregistrement | La scène reste sur le candidat exact refusé | Horloge et commandes bloquées ; réessai du même point, sans changer l’issue |

Le capteur utilise les perceptions natives : vision, thermique, indices
sonores et traces. Une position derrière une paroi ne lui est pas donnée
comme une cible visible. La perte de contact indiquée dans l’interface porte
sur la vision et la thermique ; un bruit ou une trace peut encore orienter sa
recherche. Une nouvelle perception remet le compteur de fuite à zéro.

La rencontre est limitée à une opération de capture. La jauge de l’adversaire
est explicitement la protection de son appareil de capture. La neutraliser ne
produit ni cadavre, ni meurtre, ni trophée. Le personnage se retire avec son
identité ; le jeu ne prétend pas avoir joué son exécution.

Le décor, les collisions, les armes et les commandes proviennent du moteur
Canvas existant. Le terrain n’introduit aucun danger létal. Le mode de capture
arrête les coups à un point d’intégrité avant les chemins ordinaires de mort et
de Second Wind. Les autres chasses conservent leurs règles.

## Propriétaires et persistance

`app/game/systems/enforcerPursuitV5.ts` possède le journal version 5, lié à
`SaveGame.createdAt`, avec révision monotone, rencontre active, historique des
64 dernières interventions, nombre total d’interventions closes et passage
éventuel. Les identifiants de missions et de routes sont vérifiés dans les
catalogues réels. Une extension future ou illisible est protégée.

`justice.ts` garde les incidents, les preuves, les mandats et la détention. La
V5 demande les transitions existantes de sommation, reddition ou perte de
contact ; elle ne tient pas un deuxième tribunal. Une libération conditionnelle
normale reste compatible avec les archives de l’interception. Elle ne
transforme pas un acte réel en fausse accusation.

`HuntCanvas.tsx` possède les corps, la perception, les déplacements, les impacts,
le compteur de perte de contact et les points de reprise. Le marqueur du
checkpoint lie le run à son contexte exact et conserve la protection perdue.
Le lecteur `isRestorableEnforcerPursuitV5` utilise le véritable décodeur du
moteur. Le composant `EnforcerPursuitHuntV5` le consulte avant le montage d’une
reprise, puis avant chaque checkpoint ou résultat transmis au propriétaire.
Une archive étrangère ou une reprise qui restaure la protection déjà perdue
est refusée. Le retry de chasse ordinaire n’est pas proposé.

Le composant présente une projection seulement après l’accusé de sauvegarde.
Le propriétaire `GameClient` conserve ses contrôles de session, activité,
écran, focus et transfert d’archives. L’écriture du résultat inclut le journal
et la transition judiciaire dans le même candidat de campagne. La rencontre
ne produit aucun résultat de mission, aucune récompense, aucun trophée et
aucune participation d’apprenti.

### Un passage pour un seul départ

La fuite laisse les mandats actifs. Son reçu peut ouvrir la préparation du
départ interrompu, sans remettre le joueur dans la même interception à chaque
fermeture de panneau.

| Départ | Identité conservée | Consommation atomique |
| --- | --- | --- |
| Chasse | Système d’origine, `missionId`, index `attempts` actuel | Le passage est attaché au nouveau `planetArrival.runId` dans la même écriture que l’arrivée |
| Liaison V159 | Route, origine, destination, modèle et instance de coque, séquence de voyage suivante | Le passage est attaché au `tripId` créé par l’engagement de cette liaison |

L’index `attempts` des missions augmente au règlement du résultat, et non au
départ. Il ne suffit donc pas à lui seul pour consommer le reçu. Le successeur
de sauvegarde exige bien la création de l’arrivée ou du voyage exact dans la
même transaction. Une écriture isolée qui consomme le passage est rejetée.

L’empreinte couvre l’ensemble des mandats reçus au relais, même si seuls les
actes établis déclenchent la rencontre. Un nouveau dossier reçu ou une
aggravation après la fuite ne peut pas emprunter la permission précédente.
Un passage ne libère ni une détention ni une procédure déjà ouverte dans une
autre juridiction. Le budget et le délai entre interventions restent ceux de
la justice existante.

## Vérification

La fixture `tests/helpers/enforcer-pursuit-v5-fixture.mjs` admet un chasseur
Blooded au début du scénario, puis joue réellement le propriétaire Bad Blood
V3 : impacts natifs, première agression, mort éventuelle, transmission, mandat,
points physiques complets, déplacement au seuil et clôture de la sortie. Elle
ne crée pas directement un objet judiciaire simplifié.

Les **11 groupes** de `tests/enforcer-pursuit-v5.test.mjs` passent. Ils couvrent
notamment les causes et juridictions, la reddition suivie d’une libération
conditionnelle, la traversée depuis le véritable spawn, le retrait du
capteur, la capture par ses coups natifs sans événement de dégât synthétique,
la sauvegarde refusée puis réessayée, la reprise de son état physique, les
conditions de fuite, les nouvelles accusations et la consommation conjointe
avec une arrivée ou un voyage effectivement créé.

Les régressions exécutées séparément passent également : **7 groupes** du
Canvas Bad Blood V3 et **12 groupes** des décès de compagnons V4. Le lint des
trois fichiers de production du volet Enforcer a terminé sans erreur ; les
deux variables inutilisées signalées dans la première passe ont été retirées.
Une tentative de lint plafonnée à 512 Mio avait épuisé le tas ; sa relance
avec 1536 Mio a terminé. Il ne s’agissait pas d’une erreur de règle.

Commandes ciblées :

```sh
NODE_OPTIONS=--max-old-space-size=512 node --test tests/enforcer-pursuit-v5.test.mjs
NODE_OPTIONS=--max-old-space-size=512 node --test tests/bad-blood-native-canvas-v3.test.mjs tests/companion-death-v4.test.mjs
NODE_OPTIONS=--max-old-space-size=1536 npx eslint app/game/systems/enforcerPursuitV5.ts app/game/EnforcerPursuitHuntV5.tsx app/game/HuntCanvas.tsx
NODE_OPTIONS=--max-old-space-size=768 node scripts/qa-enforcer-pursuit-v5.mjs
```

La recette Chromium utilise le composant et le Canvas de production, le
véritable writer de campagne et un hôte d’accusé de sauvegarde autonome. Son
rapport et ses captures se trouvent sous
`docs/qa/life-paths-v5-20261210/enforcer-browser/`.

La passe mécanique complète (`report.json`) est verte : sommation desktop et
mobile, déplacement clavier, arrêt de l’horloge en pause, reprise du même run
après rechargement, refus d’écriture terminale puis réessai exact, reddition
persistée et capture portée par l’IA mobile. Cette dernière arrive après
9,35 secondes simulées, avec le joueur à un point d’intégrité et aucun crédit
de mission. Aucun événement de dégât n’est injecté dans cette capture
navigateur. La recette laisse jusqu’à 120 secondes murales au Chromium en
rendu logiciel ; elle n’accélère pas l’horloge du jeu.

Une passe de présentation ciblée (`presentation-report.json`) suit les
dernières corrections de texte et d’affichage : la pause décrit le relais,
les cartes de Cinder et le journal de la mission enveloppe sont absents,
l’icône du biomask est chargée, les images DOM affichées ne sont pas cassées,
et le débrief ne conserve plus l’ancien accusé d’entrée dans le terrain. Les
captures `field-desktop.png`, `field-mobile.png`, `paused-desktop.png` et
`debrief-phase-desktop.png` correspondent à cette passe. Les deux rapports
sont distincts ; la passe mécanique avait précédé le dernier ajustement de
présentation et le chargement du pictogramme.

Le manifeste `selected-assets.json` vérifie 74 fichiers existants, soit
5 418 964 octets, contre leurs objets Git : les deux rigs et l’unique icône
DOM affichée. Les préchargements génériques restant absents sont listés dans
les rapports ; ils ne valent pas une qualification artistique du catalogue.
Le fond `ash-plain` est le décor procédural explicitement déclaré par le
terrain. L’image de fond de la mission enveloppe n’est pas affichée derrière
ce décor personnalisé.

Cette recette ne constitue pas une traversée complète de la navigation
`GameClient`, qui possède ses tests d’intégration séparés. La fuite complète
et le retrait après neutralisation de la protection sont parcourus par les
tests natifs CPU, pas revendiqués comme une traversée manuelle navigateur.

## Limites du lot

Un seul capteur original et un seul terrain de relais sont joués. Il n’existe
pas encore d’escouade spatiale qui voyage continûment entre les systèmes, de
blocus de tous les ports, d’exécution du poursuivant, de guerre contre les
Enforcers ou de longue réhabilitation nouvelle. Les routes sans liaison
clanique ne reçoivent pas cette intervention.

Le personnage utilise le rig modulaire et les pièces déjà disponibles dans le
jeu. Ce lot ne certifie pas de nouveaux sprites Enforcers, ne retrouve pas les
originaux manquants de la famille historique V6.10/V6.13 et ne remplace pas sa
revue de provenance ou une qualification artistique complète.

## Références de conception consultées

- `docs/GAMEDEV_AGENT_GUIDE.md` et guides épinglés moteur personnalisé/sauvegarde.
- `docs/campagne/culture-yautja/README.md` et `RELECTURE_DES_CREATIONS.md`.
- `docs/campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md`.
- `docs/campagne/approfondissement-systemique-20261207/06-honneur-rites-et-bad-blood.md`.
- Propriétaires vérifiés : `justice.ts`, `badBloodPredationV2.ts`, `badBloodNativeV3.ts`,
  `spaceRoutesV159.ts`, `planetArrival.ts`, `HuntCanvas.tsx` et `GameClient.tsx`.

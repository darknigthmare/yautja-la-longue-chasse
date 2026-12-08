# R4 — Carrière, reconnaissance et passage des époques

**8 décembre 2026 · Quatrième passe parallèle de la bible · CONÇU, non implémenté par cette passe.**

Cette passe complète les [expéditions, occupations et audiences R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md), les [quêtes, écosystèmes et alertes R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md), puis les [blessures, ateliers et services R3](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md). Parent documentaire : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**. Les sources de jeu de cette branche restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**.

Le raccord central est le suivant : **un résultat de combat, une preuve recevable, une reconnaissance de clan, une responsabilité et un changement d'époque sont des faits différents**. Chacun possède ses conditions, son autorité et ses conséquences. Leurs présentations peuvent se suivre dans une scène ; cette proximité ne suffit pas à autoriser les cinq effets.

## 1. Livrables et périmètre

Les trois passes précédentes ont été fusionnées dans main par la [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286) pendant la préparation de R4. Le parent de fusion possède exactement le même arbre que la livraison R3 vérifiée ; R4 poursuit donc sur une [branche de suivi dédiée](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/docs/systemes-carriere-rangs-chronologie-r4-20261208). Les audits de code gardent leur révision de référence.

| Système | Chapitre approfondi | Catalogue de conception | Recettes à exécuter |
| --- | --- | --- | --- |
| SYS-14 | [Carrière, rivalités et retour du PIT](SYS14-CARRIERE-RIVALITES-RETOUR-R4-20261208.md) | [Quatre parcours de carrière](SYS14-CARRIERES-R4-20261208.json) | [Douze recettes](SYS14-SCENARIOS-R4-20261208.json) |
| SYS-15 | [Rangs, rites et responsabilités](SYS15-RANGS-RITES-RESPONSABILITES-R4-20261208.md) | [Quatre parcours rituels](SYS15-RITES-R4-20261208.json) | [Douze recettes](SYS15-SCENARIOS-R4-20261208.json) |
| SYS-16 | [Chronologie, départs et héritiers](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) | [Quatre parcours de fenêtre temporelle](SYS16-FENETRES-R4-20261208.json) | [Douze recettes](SYS16-SCENARIOS-R4-20261208.json) |
| Raccords | Présent chapitre | Preuves, droits, temps et identités | [Six recettes communes](SCENARIOS-INTERSYSTEMES-R4-20261208.json) |

Chaque chapitre comporte quatre parcours originaux en six phases et douze travaux de production. Les exemples sont des créations du jeu ; ils ne déclarent ni nouveau fait officiel de la franchise, ni filiation canonique, ni mission historique remplacée. Les catalogues ne sont pas importés par le runtime.

Le [suivi R4](SUIVI-PRODUCTION-PARALLELE-R4-20261208.csv) ajoute **36 travaux**. Le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R4-20261208.csv) conserve les 108 précédents : **144 travaux pour douze chapitres approfondis**, **48 parcours/situations originaux** et **168 recettes déclaratives non exécutées**. La situation commune de la section 8 sert de raccord ; elle n'ajoute pas une mission à ce compte.

Le [triage des 19 fiches](COUVERTURE-19-SYSTEMES-R4-20261208.csv) distingue les approfondissements présents, les livraisons ciblées et les branches voisines observées. Ces comptes mesurent le contenu de conception ; ils ne donnent pas un pourcentage d'achèvement du jeu.

## 2. Socles existants à préserver

| Domaine | Ce qui existe dans les sources inspectées | Limite pour R4 |
| --- | --- | --- |
| THE PIT | [Sauvegarde indépendante](../../../app/game/systems/pitSave.ts), résultats, circuits et contrats propres aux modes | Un résultat du PIT n'écrit pas automatiquement les marques, l'honneur, le trophée, l'inventaire ou la mission de campagne. |
| Reprise d'un résultat | Liste de résultats appliqués bornée dans pitSave | La présence de 1 024 identifiants récents ne prouve pas une protection éternelle contre la réutilisation d'une ancienne preuve. |
| Rang et rites | [Chronique de clan](../../../app/game/systems/clanChronicle.ts), [dossier rituel](../../../app/game/systems/rankRiteDossierV168.ts), [progression](../../../app/game/systems/progression.ts) et missions situées | Rang calculé depuis l'honneur et reconnaissance narrative restent des pistes distinctes. La bible ne prétend pas les avoir harmonisées. |
| Hauts rangs | [Reconnaissance narrative](../../../app/game/systems/elderNarrativeRank.ts), assemblée Elder et parcours Ancient | Les ellipses et cérémonies ne sont pas absentes. Le raccord de leurs effets aux disponibilités générales demeure à définir puis produire. |
| Warp | [Époques et voyages V165](../../../app/game/systems/warpEpochsV165.ts) | Visiter une année de destination n'avance pas automatiquement l'époque de la campagne d'origine. Le retour réservé conserve son rôle. |
| Mort et héritage | Contrats de mode et [politiques SYS-07 R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) | Nouvelle partie, héritage du joueur, mémoire d'un compagnon et recrutement d'un successeur sont des parcours différents. |

Les rapports voisins ont été consultés au 8 décembre 2026. Aucune fusion ni reprise de leurs résultats de tests n'est réalisée ici.

| Chantier | Révision observée | Raccord à respecter |
| --- | --- | --- |
| [Apparence du PIT #266](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266) | c082a3b50d151f07856d4307a94f8ec6cbf89892 | Le [rapport de présentation](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/c082a3b50d151f07856d4307a94f8ec6cbf89892/docs/yautja-colors-continuation-20261207.md) conserve le profil de combat et les règles de replay du slot personnel. Une apparence fidèle n'accorde pas les droits de l'acteur représenté. |
| [Compagnons et mentorat #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4 | Préavis, arrivées, départs historiques, adieux et représentants originaux possèdent déjà des contrats sur cette branche. Le [mentorat V25](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/acolytes-mentors-clan-v25.md) réserve les participants et conserve les preuves acquises après leur départ. |
| [Soins aux postes #285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) | 1f96b1326aa1ff1852fca38c043870f44c7b486b | Une disponibilité chronologique n'annule pas blessure, rapatriement, affectation ou admission. Le [rapport V28](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md) reste celui de son service. |

Le [dossier V20 voisin](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/heros-historiques-heritiers-factions-v20.md) distingue les personnages historiques, les représentants originaux et les références encore à examiner. Il signale notamment la granularité annuelle insuffisante de certains événements. R4 approfondit l'ordre des événements et les raccords aux ellipses ; il ne recatalogue pas ces personnages ni ne transforme leur année proposée en preuve canonique supplémentaire.

## 3. Cinq décisions, cinq autorités

| Décision | Autorité attendue | Conditions conservées |
| --- | --- | --- |
| Le combat est terminé | Moteur et mode du match | Participants, règles, session, issue et règlement durable ; une image finale ou un replay ne crée pas un nouveau résultat. |
| La preuve peut être présentée | Source du résultat et dossier destinataire | Origine, identité, type d'épreuve, intégrité, admissibilité et usages déjà réglés. |
| Le clan reconnaît un titre | Propriétaire du rite et autorité narrative prévue | Conditions L-01 à L-10, objectifs joués, preuves et réception de la décision. |
| Une responsabilité peut être exercée | Contrat de mission, service, lieu ou commandement | Rang pertinent, mandat, disponibilité, moyens et consentements requis ; un titre n'engage pas gratuitement un équipage. |
| L'époque et ses disponibilités changent | Commande chronologique réellement concernée | Préavis actuel, engagements compatibles, effets confirmés et ordre des événements. |

La qualification d'un résultat n'est pas forcément consommatrice de l'objet qui le prouve. Une prise peut être présentée puis conservée selon le rite ; un témoignage déjà reçu reste archivé. Un même fait ne devient toutefois pas plusieurs chasses indépendantes parce qu'il est résumé par plusieurs écrans.

Le dossier indique précisément les preuves manquantes. Une réussite sportive peut produire du respect ou une invitation dans son contexte, sans offrir le rang rituel de campagne. À l'inverse, un droit historique déjà acquis ne disparaît pas parce qu'un nouveau formulaire de preuve n'existait pas dans une ancienne sauvegarde.

## 4. Carrière, rites et accès

Une carrière propose des adversaires, règles, préparations, interruptions et lendemains. Les rivalités peuvent mener à une chasse commune ou à un défi, avec l'accord et la présence du personnage concerné. Elles ne convertissent pas un slot du roster en compagnon vivant ni un combattant d'un DLC en recrue de la campagne.

La petite Fosse de jeunesse, les modes de combat du PIT, les duels sanctionnés et les rites d'ascension gardent leurs accès respectifs. Le classement compétitif, le rang calculé du profil et les reconnaissances de la chronique sont nommés séparément. Les conditions de navigation, de navire, de logement ou de zone Elite restent chez leurs propriétaires.

Les missions de formation, rites Elite, assemblée Elder et séquences Ancient déjà présentes servent de points de raccord. Les nouveaux parcours détaillent notamment la vérification d'une preuve, la continuité d'un mandat, un témoin indisponible ou une responsabilité transmise. Ils ne remplacent pas une mission jouée par un nouveau bouton de certificat.

Une sanction restreint les droits désignés par son jugement. Elle n'efface ni les titres antérieurs ni les chasses inscrites ; une victoire d'arène ne lève pas la sanction. Une contestation de preuve reste distincte d'une faute constatée. Les règles d'audience de SYS-06 continuent à décider de ces qualifications.

## 5. Préavis avant une vraie rupture d'époque

Le préavis répond à une action identifiable : départ, mission, rite ou transition qui change effectivement le temps du monde. Une augmentation d'honneur sans ellipse, un résultat de match ordinaire ou une simple ouverture du menu de rang ne crée aucune perte fictive de compagnon.

Avant l'engagement, le joueur doit connaître les conséquences pertinentes déjà établies : personnes recrutées ou contacts connus concernés, missions accessibles qui se fermeraient, engagements incompatibles et possibilités de report. Le texte peut prévenir qu'un allié répondra à un appel sans révéler un destin que le joueur n'a pas appris.

L'acceptation porte sur cette commande et ses conséquences connues. Une modification matérielle du projet — autre destination, autre saut, autre personne concernée, mission ou travaux nouvellement engagés — impose de recalculer la situation. Une palette modifiée ou le temps passé à lire n'invalident pas artificiellement l'accord. Les conditions sont relues à l'engagement et à l'application, selon le propriétaire.

Le préavis existant des voyages de #269 est à réutiliser dans son périmètre. Les ellipses narratives présentes sur la branche principale nécessitent leur propre raccord explicite. Additionner automatiquement les années des arrivées et les durées des rites, ou remplacer l'une par l'autre, ne constitue pas un calendrier validé.

Reporter une mission doit conserver les effets déjà acquis, les positions réelles, les commandes payées et les personnes prises en charge. Si un engagement bloque la transition, proposer sa résolution appropriée ; la confirmation du joueur ne dispense pas de porter un blessé, de rendre un bien ou de clôturer une opération.

## 6. Événements ordonnés et connaissance du joueur

Une époque peut contenir plusieurs événements ordonnés. « Appel reçu », « départ effectif », « événement historique » et « nouvelle apprise » ne sont pas synonymes. Une frontière annuelle trop grossière ne doit ni faire mourir plusieurs personnages au même instant ni avancer artificiellement la connaissance du joueur.

Le monde peut conserver un état qui n'est pas encore connu localement. Un témoin, une archive ou un message apporte ensuite l'information à ceux qui la reçoivent. La fermeture d'une fenêtre de recrutement n'est pas une preuve de décès. Une disparition, une capture et une mort confirmée restent des états distincts.

Les horloges restent explicitement séparées : ticks de combat, étapes d'une mission, arrivées, ellipses narratives et événements ordonnés. Un adaptateur futur doit préciser ce qu'il traduit et pourquoi. Le temps civil hors application, la pause, la durée de lecture ou un replay ne font pas avancer la chronologie.

Une ancienne sauvegarde ne reçoit pas une histoire rétroactive de départs, décès ou adieux pour remplir les champs nouveaux. Les événements déjà attestés sont conservés ; l'absence de détail supplémentaire reste une absence de détail. Une version future inconnue refuse la mutation et garde les données récupérables.

## 7. Départs, adieux et nouveaux individus

Un personnage qui répond à son appel cesse d'être assignable selon son contrat, mais ses accords, chasses, enseignements et adieux reçus restent dans les archives. Ses objets conservent leurs propriétaires et conteneurs. Une libération de quartier n'offre ni ses armes ni une copie de sa tenue.

Le rôle vacant peut être repris par une personne réellement disponible. Elle possède un accord, une aptitude et une localisation propres ; ni le poste ni le rang du joueur ne la créent. Une cérémonie peut être poursuivie par une autorité de remplacement prévue, sans réécrire le nom du témoin qui avait déjà reçu la preuve.

Un héritier, ancien apprenti, membre de tribu ou vengeur original est un nouvel individu. Le lien narratif doit être qualifié : confirmé par une source, proposé comme création du jeu ou encore inconnu. La ressemblance, le même masque ou une entrée voisine de catalogue ne prouvent pas une filiation.

La transmission matérielle suit le contrat de propriété : bien identifié, droit de remise, garde actuelle, destination et réception. Pour deux propriétaires de sauvegarde, conserver réservation source, transfert confirmé, effet et reçu ensemble à destination, puis acquittement et clôture. Un échec d'acquittement ne rend pas le même objet disponible aux deux personnes. Une mémoire consultée n'est pas un legs matériel.

Les profils du PIT et les sessions du Warp peuvent représenter d'autres époques. Ils ne ressuscitent pas un compagnon dans la continuité principale. Les fictions alternatives annoncent leur périmètre ; leurs résultats ne blanchissent pas une identité ou un équipement pour le présent.

## 8. Situation de raccord : le dernier défi avant l'appel

**Support original commun ; pas une mission historique supplémentaire livrée.**

1. **Entrer dans le bon cadre.** Le joueur rejoint un défi de carrière selon son règlement. Son adversaire, ses équipements admis et sa politique de défaite sont identifiés avant le combat.
2. **Conclure et sortir.** Le résultat est confirmé une fois. Le joueur suit la sortie prévue et reçoit l'invitation ou la distinction autorisée ; un replay peut revoir la scène sans refaire la récompense.
3. **Présenter une preuve admissible.** Un vétéran examine le fait accepté par le contrat de responsabilité. Le dossier distingue ce résultat des autres chasses requises et n'accorde pas de promotion au seul classement.
4. **Prendre connaissance de l'appel.** Une mission ultérieure ferait franchir un jalon d'époque. Le préavis indique qu'un allié connu ne sera plus disponible après cette transition et que son entretien facultatif reste accessible avant le départ.
5. **Régler les engagements.** Le joueur peut terminer cet entretien, résoudre une affectation ou reporter la mission. Une blessure, un transport ou un travail financé ne disparaît pas au clic de confirmation.
6. **Accepter la suite et conserver la mémoire.** La transition confirmée applique seulement ses effets autorisés. Plus tard, un nouveau membre du clan peut proposer sa propre chasse, en connaissant uniquement les faits qui lui ont été transmis.

Les issues partielles sont conservées : titre compétitif sans reconnaissance rituelle, preuve reçue mais cérémonie reportée, départ avec entretien non réalisé, rencontre d'un successeur sans recrutement. Aucune de ces branches n'est transformée en réussite totale pour fermer le dossier.

## 9. Premières tranches de production et preuve attendue

| Chantier | Première boucle proposée | Cas à démontrer |
| --- | --- | --- |
| SYS-14 | Une inscription, un résultat natif, une sortie et une conséquence de carrière | Reprise sans double règlement ; entraînement/replay sans résultat neuf ; aucune mutation gratuite de campagne. |
| SYS-15 | Un dossier de preuves, une autorité recevable, une reconnaissance et un mandat | Rang calculé distinct du certificat ; témoin remplacé sans effacement ; moyens du mandat réellement disponibles. |
| SYS-16 | Une commande d'époque, son préavis, un engagement bloquant puis un départ | Consentement adapté aux conséquences actuelles ; absence distincte de mort ; archive et identité conservées. |

Les trois boucles se développent en parallèle, avec des interfaces et révisions explicites. Leurs écrans présentent au joueur les conditions, coûts, conséquences et possibilités de report. Les détails de stockage restent dans les dossiers techniques.

Les entrées d'arène, remises, gestes de reconnaissance, adieux, passages du temps et rencontres de successeurs exigent leurs animations, mises en scène et sons. Les profils et graphes ne prouvent ni assets terminés, ni fidélité 1:1, ni cheminement physique. La [vérification R4](VERIFICATION-PARALLELE-R4-20261208.md) porte sur les documents, graphes, références et suivis.

Les [empreintes R3 à leur livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R3-20261208.json) restent historiques, avant les nouveaux liens R4 des index. Aucun test de gameplay, build, parcours navigateur ou asset nouveau n'est livré par cette passe.

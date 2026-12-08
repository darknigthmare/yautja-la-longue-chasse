# R3 — Blessures, économie et vie des lieux

**8 décembre 2026 · Troisième passe parallèle de la bible · CONÇU, non implémenté par cette passe.**

R3 poursuit les [expéditions, l'occupation et la justice R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md), puis les [quêtes, l'écologie et les alertes R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md), dans la PR #286. Parent documentaire : **91fa937784f99a37d298c9b671c59ba928612d41**. Les sources de jeu de cette branche restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**.

Cette passe relie trois besoins encore peu détaillés dans les fiches générales : **comment ramener et remettre sur pied un acteur blessé ; comment obtenir, transformer et livrer les biens nécessaires ; comment faire fonctionner les lieux qui reçoivent ces personnes et ces ressources**. Les situations, politiques et paramètres ajoutés sont des propositions originales du projet. Les contrats déjà jouables et la continuité applicable restent prioritaires.

## 1. Livrables et lecture

| Système | Chapitre approfondi | Catalogue de conception | Recettes à exécuter |
| --- | --- | --- | --- |
| SYS-07 | [Blessures, secours et récupération](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) | [4 politiques de défaite, secours et perte](SYS07-POLITIQUES-R3-20261208.json) | [12 recettes](SYS07-SCENARIOS-R3-20261208.json) |
| SYS-09 | [Économie, provenance et ateliers](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) | [4 filières de biens](SYS09-FILIERES-R3-20261208.json) | [12 recettes](SYS09-SCENARIOS-R3-20261208.json) |
| SYS-11 | [Bases, services et incidents](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) | [6 profils fonctionnels de service](SYS11-SERVICES-R3-20261208.json) | [12 recettes](SYS11-SCENARIOS-R3-20261208.json) |
| Raccords | Présent chapitre | Identités, capacités, opérations et temps | [6 recettes communes](SCENARIOS-INTERSYSTEMES-R3-20261208.json) |

Chaque chapitre comporte quatre parcours originaux en six phases et douze travaux de production. Les catalogues JSON permettent de vérifier et préparer la conception ; aucun chargement par le runtime n'est ajouté. Un profil de service n'est pas une nouvelle pièce, une politique de secours n'est pas une nouvelle règle de mort universelle et une filière ne crée pas une monnaie.

Le [suivi R3](SUIVI-PRODUCTION-PARALLELE-R3-20261208.csv) ajoute **36 travaux**. Le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R3-20261208.csv) conserve les 72 précédents : **108 travaux** pour neuf chapitres approfondis. Les trois passes réunissent **36 parcours/situations originaux et 126 recettes déclaratives non exécutées**. La situation de raccord de la section 8 sert de support commun ; elle n'ajoute pas une mission à ce compte.

Le [triage actualisé des 19 fiches](COUVERTURE-19-SYSTEMES-R3-20261208.csv) distingue conception approfondie, livraison ciblée documentée, travaux voisins observés et besoins restant à auditer. Il n'attribue pas un pourcentage d'achèvement au jeu.

## 2. État observé des chantiers voisins

Les éléments ci-dessous proviennent des métadonnées et rapports des PR au 8 décembre. Leurs tests n'ont pas été rejoués dans cette passe ; aucune fusion n'est réalisée ici.

| Chantier | Révision observée | Frontière à respecter |
| --- | --- | --- |
| [Compagnons #285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) | 1f96b1326aa1ff1852fca38c043870f44c7b486b | Les soins aux postes et le rapatriement annoncés conservent leurs propriétaires. R3 précise admission, moyens disponibles et reprise autour de ces opérations. |
| [Voyages et secours #278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) | 729b3694e3098daefc8399a064b801e4eedfd5ff | La réception du joueur au Clan Ship ne livre pas automatiquement sa coque, son fret ou d'autres passagers ; ces suites restent distinctes. |
| [Abordage #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | a0041ef937386e183554707aed313d25ab581196 | Continuité native, portage partagé, soins consommés et règlement du retour annoncés. Ne pas ajouter un second porteur ou refaire le sas. |
| [Écosystème et mentorat #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4 | Acquisition, résidences, compagnons et moyens matériels gardent leurs identités. R3 ne duplique pas ces registres. |
| [Équipement et réparation #279](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279) | 88ca2a3e0a5b97cfd90353a9450bde44624602d1 | La durabilité et la réparation de l'équipement annoncées restent chez leur propriétaire ; la filière R3 fournit des lots explicitement acceptés. |
| [Éclaireurs et gadgets #287](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) | 98c4ded4426766ce5d55783409084cbf946b7b24 | Drones, animaux, chaîne et charges ont leurs états propres. Un retour à la base ne reconstitue pas gratuitement l'éclaireur perdu ou les doses utilisées. |

Les chapitres confrontent séparément les modules de la branche inspectée : exercices médicaux et logistiques, soins de scène, atelier de trophées, résidences, opérations et diagnostics du Clan Ship. Une fonction nommée « logistique » ne prouve pas une économie mondiale ; une fonction de soin située ne démontre pas une médecine générique pour tous les corps.

## 3. Propriétaires des faits et droits de commande

| Fait | Propriétaire qui doit le confirmer | Ce que les autres systèmes peuvent en faire |
| --- | --- | --- |
| Blessure, état vital et aptitude | Système de l'acteur et politique de mode applicable | Déterminer transport, poste accessible et traitement permis ; ne pas créer une seconde santé. |
| Position et portage | Scène/transport réellement en cours | Réserver une arrivée compatible ; ne pas déplacer le blessé depuis un simple panneau de soins. |
| Possession et quantité d'un bien | Inventaire, lot ou conteneur concerné | Réserver, transférer, consommer ou exposer selon un droit ; ne pas dépenser une copie de catalogue. |
| Capacité et état d'un lieu | Configuration et incidents du site | Accepter un patient ou un lot, dégrader une fonction et organiser un détour réel. |
| Présence et disponibilité d'un spécialiste | Affectation, résidence et engagement actifs | Ouvrir un créneau compatible ; une affectation permanente ne vaut pas présence physique. |
| Résultat de fabrication/réparation | Opération de production et destinataire | Remettre un bien ou rétablir un service après réception et contrôle, sans payer à nouveau une étape acquise. |
| Mort, succession et sanction | Continuité/mode, droits de propriété et autorité compétente | Archiver, proposer récupération ou nouvel engagement ; aucune résurrection ni confiscation par l'atelier. |

Un service peut lire la blessure pour refuser une tâche incompatible ; il ne modifie pas en retour le destin canonique de l'acteur. Une économie peut constater l'absence d'une marchandise ; elle ne conclut pas qui l'a volée. Une base peut abriter une personne sans la recruter dans l'escouade. Chaque changement conserve son fait source et son périmètre.

L'aptitude doit être observable par le joueur : ce que le blessé peut encore faire, le moyen de retour disponible, le traitement proposé et les conditions de reprise. Une pénalité cachée permanente ne doit pas apparaître parce qu'une information de diagnostic n'a pas été lue.

## 4. Personnes, places et services : trois comptes distincts

L'affectation conserve une place réservée, des affaires et un rôle ; la présence indique où se trouve réellement l'individu. Le service exige en plus un acteur apte, un poste utilisable, les ressources et l'accès nécessaires. Un médecin déployé ne travaille pas simultanément à bord ; son départ ne fait pas disparaître l'infirmerie de base.

Les huit espaces M022/V21 du **vaisseau personnel**, les sept IDs présents dans le module actuel du **Clan Ship**, et les quatre ponts/paliers **7 / 13 / 19** de la conception de campagne sont des références différentes. [L'annexe des compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md) conserve les salles de base et distingue ces capacités des recrutements. R3 lie ses fonctions aux espaces réellement déclarés ; il ne certifie pas les quatre ponts jouables par la seule présence d'un anneau de salles dans le code.

Une place médicale est réservée pour un patient identifié, avec compatibilité de corps et accès. Une réservation n'est ni arrivée ni soin. Si les places sont occupées, proposer une attente surveillée, une autre installation réellement disponible ou un transfert préparé ; ne pas supprimer un patient, le déclarer guéri ou déplacer un résident pour satisfaire un quota.

Une file de travail explicite son ordre, son coût et ce qui peut la suspendre. Les urgences de jeu peuvent avoir une priorité déclarée ; elles ne consomment pas secrètement un matériau déjà engagé dans une autre opération. Changer de priorité avant engagement est possible si les conditions le permettent. Après consommation, le joueur voit ce qui reste récupérable et les conséquences de l'arrêt.

Le praticien engagé reste réservé jusqu'à une interruption médicalement sûre ou une relève apte confirmée ; une demande de déploiement concurrent est refusée. Un danger suspend le geste sans imposer une évacuation impossible : le patient conserve sa position réelle et la demande de secours demeure ouverte. Un retrait de porteur exige un dépôt effectivement joué ou une remise confirmée à un autre porteur ; fermer une demande ne libère pas fictivement le lien de portage.

## 5. Matière, transformation et capacité de transport

Les unités doivent rester cohérentes d'un propriétaire à l'autre. Masse, volume, nombre de pièces, charges de gadget et marques de clan ne sont pas interchangeables. Un devis précise la version du besoin, les biens exacts, la quantité, l'état accepté et l'éventuel paiement déjà admis par le système concerné. Ni l'honneur ni une réputation générale ne deviennent une seconde monnaie.

Pour un lot de matière, chaque étape distingue **réservé**, **encore intact**, **consommé**, **produit en cours**, **produit fini**, **rebut** et **perdu par événement confirmé**. Une même matière ne finance pas simultanément soin, forge et vente. Les filières déclarent leurs entrées, leurs sorties et leur règle de bilan ; une transformation d'unité demande sa conversion explicite, pas une égalité numérique artificielle.

Annuler avant consommation libère seulement la réservation encore valide. Annuler après consommation conserve le travail et les résidus réellement obtenus ; cela ne restitue pas la matière intacte en plus du produit. Une commande partiellement reçue se règle sur les quantités confirmées ; la partie en transit, perdue ou refusée garde sa propre issue.

La capacité d'un sac, d'une civière, d'une soute ou d'un local se réserve avant transfert lorsqu'elle est nécessaire. Le gabarit doit aussi passer par les portes et chemins : une réserve volumétrique libre ne prouve pas qu'une caisse franchit l'ouverture. Une arrivée de passager n'est pas une preuve d'arrivée du navire qui le transportait auparavant, ni de son stock distant.

La provenance suit les changements de conteneur et les transformations. Une pièce récupérée peut être inutilisable, sous garde ou soumise à une restitution ; la vendre ne blanchit pas son origine. Les conséquences sociales passent par les faits reçus et les règles de justice R1, sans sanction automatique émise par une caisse.

## 6. Reprise, écritures refusées et horloges

Conserver le protocole R1 : réserver à la source ; prouver le transfert ; écrire **effet et reçu ensemble chez le destinataire** ; acquitter puis clôturer à la source. Une panne entre réception et acquittement laisse la source indisponible. Elle ne rend pas à la fois un objet utilisable au départ et un produit utilisable à l'arrivée.

Pour un soin ou une fabrication entièrement détenu par une même sauvegarde, l'engagement, la consommation et l'effet suivent les frontières atomiques de ce propriétaire. Pour plusieurs propriétaires, les engagements restent visibles comme incomplets jusqu'à résolution ; aucun appel unique existant n'est supposé tout régler.

Une dose engagée au début d'un soin n'est pas débitée à nouveau au contrôle final. Rouvrir le poste conserve les résultats et reçus confirmés ; cela ne réarme pas une commande réglée. Pour le troc de SYS-09, les deux inventaires, les contreparties et le reçu doivent appartenir à une même écriture native de campagne. S'ils dépendent de sauvegardes autonomes, cette première tranche de troc reste indisponible : le protocole de livraison simple ne garantit pas à lui seul un échange bilatéral.

L'absence de reçu confirmant une opération ne justifie pas de poursuivre une simulation contradictoire. L'interface de reprise doit conserver l'état durable connu, expliquer ce qui attend et offrir le nouvel essai prévu par le propriétaire. Un import périmé ne réactive pas un spécialiste déjà en mission, un lot consommé ou un acteur transféré.

Les secondes de terrain, les tours d'exercice et les jalons de campagne restent distincts. Récupération, détérioration, quart de personnel et travaux utilisent un intervalle logique reconnu et un adaptateur à produire. Le temps civil hors application n'épuise pas le stock, n'achève pas un chantier et ne tue pas des habitants.

Une ancienne sauvegarde sans extension nouvelle reçoit des valeurs compatibles, sans inventer des blessures, des dettes ou une attaque historique. Les états déjà connus restent prioritaires : l'absence d'un nouveau champ de blessure n'efface pas un état blessé enregistré ailleurs. Une version future inconnue refuse la mutation et conserve les données récupérables.

## 7. Incidents et conséquences durables

Un incident de base exige un déclencheur du monde, une aire touchée, des moyens et une résolution. Une alerte reçue peut permettre de fermer un passage ; elle ne prouve pas que le stock situé derrière a brûlé. Le compte rendu distingue dommages matériels, personnes affectées, objets déplacés et faits seulement supposés.

Les dégâts limitent les fonctions concernées. L'atelier peut avoir un établi intact et une alimentation coupée ; la réserve peut rester accessible par un autre passage ; les archives peuvent conserver une copie déjà reçue. Le service revient après les réparations effectivement nécessaires, pas à l'ouverture du dialogue de bilan.

Les rôles de défense viennent de personnes disponibles. Envoyer un spécialiste protéger le hangar exige d'abord la libération autorisée de son travail courant ; son retour ne double pas les heures de production manquées. Les moyens réparés ou remplacés ont une provenance économique. Une pénurie donne un choix de priorité, de détour ou de repli ; elle n'engendre pas gratuitement un marchand secourable.

Après mort confirmée dans le mode et la continuité applicables, séparer archive, récupération du corps, garde des biens, droits de succession et recrutement d'un nouvel individu. Un membre de la même tribu peut proposer vengeance ou service dans une intrigue originale ; il conserve une identité, un accord et un équipement propres. Il ne réactive pas l'ancien compagnon sous un autre libellé.

## 8. Situation de raccord : le retour au quai endommagé

**Support original commun ; pas une mission supplémentaire livrée.**

1. **Préparer le retour réel.** Un groupe revient d'une expédition avec un blessé stabilisé et une charge récupérée. Le transport vérifie les personnes, le porteur, le passage et ce qui a réellement été embarqué. Les biens laissés sur place restent localisés.
2. **Constater l'incident.** Le quai a subi un dommage confirmé. Une voie de circulation est fermée ; le réseau de sécurité n'a transmis que les faits observés. Le joueur rejoint le passage de secours prévu, sans téléportation du patient vers l'infirmerie.
3. **Réserver l'accueil.** Le poste médical est présent, mais son spécialiste est encore engagé ailleurs. Le patient peut être mis en attente surveillée selon sa politique ; aucun soin complet n'est attribué à sa seule arrivée. Un second patient ne prend pas silencieusement la même place.
4. **Choisir l'usage des biens.** Un même lot compatible intéresse deux travaux. Le devis expose les quantités et l'effet de chaque engagement. Réserver pour une réparation le rend indisponible au soin jusqu'à libération autorisée ou approvisionnement réel.
5. **Exécuter et réceptionner.** Les moyens et personnes requis sont réunis, le travail est accompli puis contrôlé. Si l'écriture finale échoue, la reprise garde le résultat en attente de confirmation sans recréer un lot intact ni un second patient.
6. **Reprendre une activité admissible.** L'acteur ne reprend que les tâches compatibles avec son aptitude confirmée. L'atelier fonctionne dans son état réellement rétabli. Un épilogue SYS-12 peut reconnaître le secours ou l'accord tenu, sans rejouer paiement, récompense ou tentative de mission.

Une réussite partielle reste possible : patient évacué mais matériel perdu, réparation minimale permettant le départ, demeure temporairement fermée mais occupants reçus ailleurs. Chaque issue garde ses coûts et ses obligations ouvertes.

## 9. Premières tranches parallèles et vérification

| Chantier | Première boucle de production | Cas à démontrer dès cette boucle |
| --- | --- | --- |
| SYS-07 | Un blessé, une stabilisation située, un portage et une admission | Incapacité distincte de mort ; même acteur pendant reprise ; admission sans guérison gratuite. |
| SYS-09 | Un lot réservé, une transformation et une livraison partielle | Devis périmé refusé ; arrêt avant/après consommation ; aucun remboursement du bien déjà livré. |
| SYS-11 | Un service existant, un spécialiste et une panne localisée | Salle conservée malgré absence ; disponibilité réelle ; réparation et réouverture après contrôle. |

Les trois boucles peuvent être développées ensemble. Elles se raccordent ensuite aux propriétaires et aux branches voisines sur des révisions choisies explicitement. Les interfaces du jeu montrent les besoins, les voies possibles, les coûts et les conséquences ; elles n'exposent pas au joueur les détails techniques des reçus.

Les animations de soin, portage, dépôt, travail, inspection, fermeture et reprise demeurent à produire ou à réconcilier avec les rigs existants. Les gabarits, pivots, voies accessibles, sons utiles et indications visuelles doivent être qualifiés séparément. Une pièce de décor ou un bouton actif ne prouve pas un parcours complet.

La [vérification R3](VERIFICATION-PARALLELE-R3-20261208.md) contrôle documents, catalogues, liens, suivis et conservation des passes antérieures. Les [empreintes R2 à leur livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/91fa937784f99a37d298c9b671c59ba928612d41/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R2-20261208.json) restent historiques, avant les nouveaux liens R3 des index. Aucun test de gameplay, build, parcours navigateur ou asset nouveau n'est livré par cette passe.

# SYS-02 — Voyages, manifestes, secours et retour — R5

**8 décembre 2026 — conception originale à implémenter.** Ce chapitre approfondit la [fiche SYS-02](02-voyage-spatial-depart-retour-secours.md), avec quatre parcours complets, douze travaux et douze recettes. Il ne livre aucun nouveau moteur, niveau ou asset. Les [voyages déclaratifs](SYS02-VOYAGES-R5-20261208.json) sont `design-only-not-implemented` ; les [recettes](SYS02-SCENARIOS-R5-20261208.json) sont `design-only-not-executed`.

La lecture principale porte sur les sources du code `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`, conservées dans le parent documentaire `a4abe6f8e983165910d9eb31dac3daa72a7742df`. Le main observé, `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c`, contient R1–R3 ; R4 reste proposé dans la PR #288. Les branches voisines citées sont inspectées séparément, sans prétendre qu’elles sont fusionnées ni rejouer leurs validations.

## 1. Ce qui existe et ce que le voyage doit encore relier

| Source inspectée | Contrat observé | Limite à conserver |
| --- | --- | --- |
| [spaceRoutesV159](../../../app/game/systems/spaceRoutesV159.ts), `planSpaceRouteV159`, `actSpaceRoutesV159` | Graphe de systèmes, itinéraire minimisant les étapes de base, trajet courant, incident déterministe, choix et reçu d’arrivée. | Une étape n’est ni une seconde ni une distance physique. Le manifeste ne contient actuellement que la coque et l’éventuel accord W3-S18. |
| Même module, `spacePersonalShipV159`, `spaceLegacyTripV159` | Le départ exige le reçu de chantier V89. La coque amarrée est indisponible ; certains anciens voyages peuvent finir sans autoriser un nouveau départ. | Une coque débloquée, sélectionnée ou dessinée ne devient pas possédée. Préserver la fin des anciens trajets admis. |
| [spaceTravelBoardingV1](../../../app/game/systems/spaceTravelBoardingV1.ts), `pendingSpaceTravelContactV1`, `resolveSpaceTravelContactV1` | Contact dérivé de campagne, voyage et route ; réponse liée à ce contact ; règlement des marques et progression. | Le résultat `captured` ne constitue pas un reçu d’acquisition d’une seconde coque ni un manifeste de prisonniers. |
| [GameClient](../../../app/game/GameClient.tsx), `onSpaceRouteActionV159`, `settleSpaceTravelContactV1` | Gardes d’abordage et d’incident avant mutation ; sauvegarde confirmée avant annonce de la nouvelle route. | Un nouvel écran ne contourne pas ces callers. Les retours de fonction ne prouvent pas seuls une écriture durable. |
| [clanShipDocking](../../../app/game/systems/clanShipDocking.ts), `actClanShipDocking` | Approche, amarrage, embarquement et retour sont distincts ; coque verrouillée pendant la visite. | Le DTO d’amarrage ne donne ni propriété, récompense de service ni accès de mission. |
| [shipInsertionEnergy](../../../app/game/systems/shipInsertionEnergy.ts), `debitShipInsertionCloak` | Budget auxiliaire par coque et débit unique par départ ; recharge payée contrôlée. | Ce budget n’est explicitement pas le carburant interstellaire. Ne pas en faire une réserve universelle. |
| [shipFlightV87](../../../app/game/systems/shipFlightV87.ts), `stepShipFlightV87` | Exercice discret : alignement, vitesse de fermeture, attaches, bague et retour par les lieux attendus. | Ses distances et vitesses sont des échelles de jeu. Cet exercice ne qualifie pas toute navigation spatiale. |
| [homeworldCargoLedgerV108](../../../app/game/systems/homeworldCargoLedgerV108.ts), `normalizeHomeworldCargoV108` | Lots localisés, consentements, porteur unique, racks, dépôt et reprise contrôlés pour une opération déterminée. | Ce registre local n’est pas un inventaire galactique ; ses deux lots ne sont pas exportables par simple copie. |

La [PR #278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278), observée à `a094faba08196d32e43c84cd92fbf63af888926f`, possède désormais l’accueil durable E et la visite avec retour F2. Le [rapport primaire F2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a094faba08196d32e43c84cd92fbf63af888926f/docs/campagne/approfondissement-systemique-20261207/SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) décrit un journal unique, la localisation dérivée du joueur, les spécialistes réservés et le retour payé. Ce travail est à raccorder, pas à réécrire sous une nouvelle autorité R5. Ses bancs navigateur montent des composants de production isolés ; ils ne qualifient pas un parcours complet de `GameClient`.

La [PR #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), à **`1b3e33bdbf5eb41005ea03489dae8cef4325253b`**, dispose déjà d’une archive native d’abordage, de reprises et d’un règlement confirmé, décrits dans le [rapport V14](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1b3e33bdbf5eb41005ea03489dae8cef4325253b/docs/ship-boarding-v14-validation-20261208.md). R5 exige la compatibilité avec cette continuité ; il ne crée ni second combat ni récompense de remplacement. Le gel sur refus du writer qualifié par V14 ne certifie pas toutes les transitions de main. Les ascenseurs, prises, épaves et raccords de navigation encore ouverts restent à qualifier.

## 2. Un manifeste ne déplace personne à lui seul

Le contrat distingue cinq identités : campagne propriétaire, personne, coque, lot et opération de transport. Une définition de modèle décrit des capacités ; une instance dit quel appareil se trouve réellement au quai. Dans la base, `ShipId` et le reçu existant restent l’autorité reconnue. Une future extension d’instances devra définir sa migration, sans présenter un nouveau champ documentaire comme déjà sauvegardé.

Le pilote possède une affectation et une aptitude ; il n’est pas la coque. Un passager peut quitter une coque immobilisée sans la déplacer. Un propriétaire de fret peut rester au port. Le cotre de secours demeure l’appareil de sa sortie, sans rejoindre la flotte personnelle. Une monture, un compagnon blessé et un colis requièrent des emplacements différents ; une banquette libre n’est ni une alcôve permanente ni une cage adaptée.

| Registre du voyage proposé | Preuve avant engagement | Ce qu’il ne donne pas |
| --- | --- | --- |
| Personnes | Identité connue, accord, disponibilité, poste ou place, aptitude pertinente et localisation. | Recrutement, guérison ou présence instantanée. |
| Appareil | Reçu, coque exacte, lieu, état de propulsion, droits de départ et équipement installé. | Réparation ou changement de propriétaire. |
| Fret | Lot source, quantité, provenance, titulaire, arrimage et réception envisagée. | Objet absent, valeur marchande acquise ou trophée personnel. |
| Réservations | Capacité réellement disponible, durée logique, consommables et personnel affectés. | Embarquement, transport ou réception déjà effectués. |
| Arrivée | Quai ou aire compatible, admission, personne à recevoir et destination de chaque lot. | Accès à tous les services du lieu. |

La préparation crée une réservation, puis le chargement produit une preuve matérielle distincte. Un passager encore dans le hangar reste dans le hangar ; le départ attend son embarquement ou une modification assumée du manifeste. Décharger avant décollage restitue seulement ce qui revient réellement au point source. Les frais déjà consommés de préparation gardent leur provenance et leur politique affichée.

La capacité est multidimensionnelle : masse de jeu, encombrement, passages, points d’arrimage, confinement, autonomie et places compatibles. Les valeurs devront être produites depuis les catalogues et la géométrie qualifiés. Aucun nombre de sièges d’une fiche de mobilité n’ajoute des recrues, des quartiers ou un inventaire. Le stockage d’une monture exige aussi un chemin de chargement, une aire de descente et un gardien disponible si son contrat le demande.

Les identifiants de clan gardent leurs domaines : `clanShipDocking.CLAN_SHIP_ID` vaut `avp-clan-mothership`, tandis que le `CompanionHost` de [companionResidence](../../../app/game/systems/companionResidence.ts) utilise `avp-predator-mothership`. Le libellé « Clan Ship » ne suffit pas à fusionner ces états. Un adaptateur documenté doit vérifier campagne, fonction, site, version et contexte ; il ne réécrit pas les archives par remplacement de chaîne.

## 3. Carte, route et temps : quatre échelles explicites

La carte explique origine effective, destination, segments connus, incident en attente, étape acquise et possibilités de repli. `planSpaceRouteV159` calcule le plus petit nombre d’étapes de base ; il ne garantit pas le chemin le plus sûr, le moins cher, une baie disponible ou l’absence de retard. La sélection visuelle d’un monde reste une intention. Une route commence seulement depuis le système où la coque est attestée et avec son reçu admissible.

Chaque segment futur décrit ses conditions : propulsion compatible, carburant du propriétaire concerné, charge, droit de passage, état de menace et réception possible. Une route affichée avec condition manquante doit expliquer le refus. Si la destination retire son admission pendant le transit, le segment acquis demeure ; on cherche une attente autorisée, une autre réception compatible ou le retour depuis le dernier point effectivement accessible.

Quatre échelles restent séparées : étapes intersystèmes V159 ; secteurs et ticks tactiques du secours voisin ; unités locales des scènes ; événements narratifs de campagne. La consommation d’une primitive du cotre ne produit pas une année de vie. Le temps joué, l’heure système, la pause et la fermeture du navigateur ne constituent pas une arrivée. L’autonomie affichée indique son unité et son appareil, sans additionner carburant, énergie auxiliaire et budget de soins.

La [chronologie R4](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) et la [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), observée à `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`, possèdent le contrat de préavis à préserver. Toute nouvelle conséquence temporelle exige une correspondance versionnée et un accord lié au vrai voyage. L’absence de correspondance bloque cette conséquence avant engagement ; elle ne permet pas de choisir arbitrairement une date. Une différence tardive conserve les coûts et le mouvement acquis, puis suspend la mutation temporelle au point de reprise prévu.

Le retour n’est pas nécessairement l’inverse disponible de l’aller : droit expiré, relais fermé, propulsion dégradée ou gabarit chargé peuvent l’empêcher. Le briefing montre une solution de repli recevable et ses conditions. Une solution disparaissant après départ devient un incident à résoudre, jamais une téléportation silencieuse ni une interdiction de reprendre la sauvegarde.

## 4. Boucle complète et interruptions

**Préparation.** Lire l’appareil, son lieu, la route, l’admission et les personnes réellement disponibles. Comparer les capacités à la charge envisagée. Réserver le personnel et les ressources au bon propriétaire. Présenter coût, risque connu, retour et éventuel préavis temporel avant confirmation. Toute variante modifiant personnes, trajet ou charge exige une relecture des contraintes concernées.

**Engagement.** Le joueur rejoint le poste approprié ; personnes et lots franchissent les passages requis. L’état d’embarquement n’est pas déduit du bouton de mission. Fermer le sas exige une liste cohérente des occupants et une voie de retrait libre. Le départ conserve sa référence, sa coque, son manifeste et ses débits ; relancer l’écran ne recrée pas l’opération.

**Transit et action.** Avancer seulement après les gardes natives. Un incident attend sa réponse ; un abordage hostile ne disparaît pas en sélectionnant une autre route. Une manœuvre interrompue garde distance logique, dégâts, carburant, personnes et résultat déjà acquis. Le pilote ne peut entreprendre une action incompatible tout en tenant une commande. Les commandes disponibles dépendent de la scène et de l’autorité active, sans doubler les raccourcis.

**Approche et réception.** L’arrivée dans un système ne vaut pas arrimage. Vérifier corridor, gabarit, vitesse relative de jeu, attaches, joint et sas selon le moteur propriétaire. Une réception partielle peut accepter une personne et refuser un colis ; elle ne transforme pas le refus en confiscation implicite. Chaque débarquement nomme sa destination. Une baie médicale ne soigne qu’après un contrat de soin distinct.

**Retour.** Reconstituer la liste réellement embarquée, les ressources restantes et l’état de l’appareil. Le membre toujours sur site ne revient pas avec le simple écran de bilan. Un retour réservé protège les moyens nécessaires à sa clôture ; il n’accorde pas un voyage supplémentaire. La personne déposée et l’équipage de transport peuvent terminer à deux moments différents.

**Conséquence.** Régler seulement les faits reçus : passager remis, fret livré, appareil récupéré, perte constatée, service interrompu ou retour terminé. La récompense d’un combat ne répare pas la coque. Un retrait propre peut terminer le contrat sans remplir l’objectif initial. Le journal explique la situation restante et les acteurs encore engagés.

La reprise relit toutes les phases confirmées chez leurs propriétaires, y compris une clôture dont la réponse s’est perdue. Un terminal F2 déjà écrit reste terminé : aucun nouveau vol, passage, débit ou paiement de récompense. La localisation du joueur seule ne permet pas de choisir une phase ; identités, journaux, révisions et reçus doivent concorder.

| Rupture | État conservé | Reprise ou issue recevable |
| --- | --- | --- |
| Écriture refusée | Dernier état durable et résultat non réglé. | Résoudre le conflit, relire et réessayer la même commande sans annoncer une arrivée. |
| Propulsion indisponible | Coque au point attesté, consommation et avaries acquises. | Diagnostic local, réparation avec ressources réelles, secours ou immobilisation documentée. |
| Contact hostile | Contact, instance native et conséquences déjà jouées. | Reprendre le combat ou son règlement ; retrait permis seulement par son moteur. |
| Capture | Personnes, coque et biens distingués ; détenteur constaté. | Issue de captivité ou récupération à concevoir, sans nouvel appareil gratuit. |
| Épave inaccessible | Identité et dernière position connues ; pertes séparées des inconnues. | Renoncer à cette sortie, revenir, conserver une demande future ou constater une perte autorisée. |
| Service indisponible | Réservation existante et limite connue. | Attendre sans avancer une horloge arbitraire, obtenir une relève réelle ou clore sans prestation. |

Le protocole de [transfert R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) reste obligatoire entre stockages : réserver à la source ; prouver le transfert matériel ; écrire effet et reçu ensemble chez le destinataire ; retourner l’accusé ; clôturer à la source. Un accusé perdu laisse la source réservée et la destination créditée une fois. La reprise relit le reçu ; elle ne rembourse pas un lot déjà reçu. Le retour physique constitue un nouveau transfert identifié.

## 5. Conserver les acquis E et F2 du secours

Le choix E reçoit durablement le joueur au clan, tandis que sa coque demeure au SOS. Le rapport voisin conserve explicitement une coque à **0 % d’intégrité** : l’accueil ne la répare pas et ne signifie pas la mort du joueur. La récupération ultérieure est une opération distincte, avec son matériel, ses droits et son trajet. L’entrée E part du poste de sas réellement rejoint ; une intervention F1 antérieure doit avoir rendu le joueur à sa coque et Suture au cotre sans engager le repli réservé.

F2 exige l’embarquement F1 effectif du joueur et de Suture. Ses **180 marques supplémentaires** sont distinctes des 180 marques de mobilisation ; elles incluent le retour vers la même coque. Le solde peut ensuite être nul. La recharge unique **`2D + 2` unités**, pour la distance de sortie `D`, reste propre au cotre et comprise dans ce contrat. Elle ne reconstitue ni la propulsion ni le carburant de la coque personnelle.

La visite F2 demeure une consultation dans les salles natives. Elle ne donne aucun soin, autre survivant, fret, remorquage, mission ou réparation distante. L’arrivée du cotre ne débarque pas le joueur ; le hangar n’autorise pas à le réembarquer depuis une autre salle. Les portes réservées au retour restent utilisables lorsque le budget de visite libre est épuisé. La preuve durable concerne la salle ; les coordonnées intérieures demeurent locales et reprennent à une entrée sûre.

Les trois spécialistes restent réservés après la première arrivée au clan et après la dépose du joueur dans sa coque. Leur libération attend le retour de Suture au cotre et la fermeture de la dernière rotation vide. Un exil tardif ferme les consultations interdites tout en conservant le retour déjà payé. Une réservation à un poste concurrent ne peut pas produire un second exemplaire du spécialiste.

E et F2 restent exclusifs dans réducteur, replay, import et writers. Un journal E même annulé interdit la confirmation F2 ; F2 engagé interdit le passage E. Le retrait manuel F1 suivi d’E reste permis selon ses conditions. R5 ne transforme donc pas la visite en installation définitive : le joueur choisit l’issue avant l’engagement approprié et reçoit une explication de ce choix.

## 6. Prouver le passage spatial et produire son art

Le [layout personnel](../../../app/game/systems/shipInterior25d.ts) possède ses unités au sol, empreintes, portes, ascenseurs et approches. La [géométrie du clan](../../../app/game/systems/clanShipInterior.ts) possède rayon d’acteur, vitesse, proximité, obstacles et recherche de chemin. Ces métriques natives précèdent tout nouveau blocage ou décor. Les sprites, leur alpha et leur taille CSS ne définissent pas les solides ; aucune constante d’un exemple Godot n’est transférée au jeu.

Pour chaque charge et occupant, mesurer largeur, profondeur, hauteur utile, virage, arrêt, ouverture et aire de dépose. Tester le chemin de chargement, le sas, l’arrimage et la descente avec l’empreinte effective. Une cage qui entre droite peut rester bloquée au coude ; une personne portée peut supprimer un geste. Les chemins conditionnels demandent leurs vrais accès, sans consommer la seule ressource nécessaire au repli. Une route dans le JSON prouve une connexion logique, pas ce passage spatial.

La production doit fournir coque intacte/avariée/épave, sas ouvert/fermé, pinces, joint, arrimages occupés, fret attaché, places réservées/occupées et gestes de transfert. Les VFX rendent lisibles propulsion, fuite, verrouillage et détresse sans remplacer la collision. Les sons essentiels disposent d’un signal visuel. Le cotre voisin reste un prototype tactique original ; aucun rendu canonique ou « 1:1 » n’est certifié ici. La qualification inclut clavier, manette, tactile, focus, petit écran et modes de mouvement réduit, avec les commandes réelles de chaque scène.

## 7. Quatre parcours originaux en six phases

Les titres suivants sont des situations originales de jeu. Ils n’ajoutent aucun lieu officiel, personnage de film ou événement canonique. Les emplacements concrets doivent être sélectionnés parmi les lieux compatibles réellement intégrés.

### SYS02-TRIP-01 — La baie refusée

Un dépôt demande une pièce scellée et un lot volumineux. La coque peut transporter la première ; le second rencontre un refus au coude du sas. Le dilemme concerne ce qui part maintenant et ce qui reste sous garde, sans faire disparaître la commande incomplète.

| Phase | Déroulement et résultat attendu |
| --- | --- |
| Préparation | Identifier les deux lots, leur propriétaire et le quai récepteur. Réserver la baie compatible ; signaler que la réservation du gros lot ne prouve pas son chargement. |
| Engagement | Marcher avec le chargement autorisé et confirmer l’arrimage. Le gabarit refusé reste au dépôt ; modifier le manifeste et obtenir l’accord de livraison partielle avant départ. |
| Action | Parcourir la route avec la coque acquise. Un contrôle compare les lots effectivement embarqués aux autorisations ; le stock resté au dépôt ne sert pas à réparer en vol. |
| Réception | Décharger le lot admis vers sa destination réelle. Si son reçu n’est pas confirmé, conserver la remise en attente sans crédit de mission annoncé. |
| Retour | Revenir avec les contenants réellement conservés et les ressources restantes. Un accusé perdu est recherché ; il ne ramène pas la pièce livrée dans la soute. |
| Conséquence | Clore la prestation partielle et laisser le gros lot à son propriétaire. Une future rotation avec un appareil adapté exige un nouveau contrat et un vrai chargement. |

### SYS02-TRIP-02 — Le relais silencieux

Une perturbation de propulsion survient après un segment acquis. Le relais prévu refuse la réception ; un point d’attente connu reste accessible. Le joueur choisit entre une intervention limitée avec pièce disponible et un secours borné, avec possibilité de renoncer à l’objectif.

| Phase | Déroulement et résultat attendu |
| --- | --- |
| Préparation | Vérifier route, réserve propre à l’appareil, réponse du relais et solution de repli. Montrer les incertitudes sans promettre une admission permanente. |
| Engagement | Fixer manifeste et destination avant le départ. Conserver le segment payé, les occupants et les consommations lors du premier incident. |
| Action | Diagnostiquer depuis un poste accessible. Une pièce compatible réellement possédée permet seulement la réparation prévue ; sinon demander une sortie de secours disponible. |
| Réception | Le relais fermé ne reçoit rien. Rejoindre le point autorisé avec propulsion suffisante, ou rester au SOS avec état explicite jusqu’à l’intervention réelle. |
| Retour | Reprendre le trajet restant ou rentrer après contrôle de propulsion. Un abandon conserve avaries et frais ; un changement de carte ne supprime pas l’incident. |
| Conséquence | Enregistrer arrivée effective ou repli. Le rapport distingue mission non accomplie, personne secourue et coque encore immobilisée. |

### SYS02-TRIP-03 — Le dossier avant l’ellipse

Depuis sa coque immobilisée, le joueur souhaite consulter au clan le dossier d’un compagnon connu avant de préparer un futur départ susceptible de changer l’époque. La visite F2 éclaire ce choix ; elle n’engage ni ce départ ni une nouvelle mission depuis le clan.

| Phase | Déroulement et résultat attendu |
| --- | --- |
| Préparation | Reprendre F1 avec embarquement prouvé. Présenter l’alternative E avant engagement, vérifier admission et paiement F2 ; la coque source reste identifiée au SOS. |
| Engagement | Confirmer une fois le supplément et rejoindre le clan avec le cotre. Même à solde nul, les moyens de retour inclus restent réservés. |
| Action | Débarquer, marcher dans les salles et consulter seulement les données connues. Aucune fenêtre temporelle ne se ferme parce que le joueur lit les archives. |
| Réception | La salle visitée est le checkpoint ; après rechargement, reprendre son entrée sûre. Un service affiché ne fournit aucun soin ou transfert de compagnon. |
| Retour | Rejoindre le hangar, réembarquer, charger la recharge unique et retrouver la même coque. Après dépose, finir le retour de Suture et la rotation vide. |
| Conséquence | Conserver le reçu F2 puis préparer séparément le futur départ et son préavis R4 actualisé. Le dossier consulté ne vaut ni consentement temporel ni nouvelle affectation. |

### SYS02-TRIP-04 — La coque et le sceau intact

Après une réception durable E, un propriétaire demande la récupération d’un lot resté dans la coque au SOS. La coque ne peut pas repartir. L’équipe doit décider ce qu’elle peut ramener physiquement et reconnaître ce qui reste inaccessible, sans assimiler le fret confié à une récompense.

| Phase | Déroulement et résultat attendu |
| --- | --- |
| Préparation | Vérifier le lieu de la coque, ses droits et le propriétaire du lot. Réserver une nouvelle sortie avec personnel réellement libéré, arrimage compatible et réception du fret. |
| Engagement | Rejoindre la coque par la navigation et les sas requis. Un signal existant n’autorise ni ouverture distante ni accès à travers une épave condamnée. |
| Action | Une interception utilise le combat natif et sa reprise. Après victoire en route, achever encore rendez-vous, arrimage et accès avant d’inspecter la prise ; aucun résultat ne remet automatiquement une coque capturée dans la flotte. |
| Réception | Charger uniquement le lot accessible avec consentement. Si aucun passage sûr n’existe, conserver son emplacement ou constater une perte prouvée selon la scène. |
| Retour | Ramener l’équipe et la charge réellement arrimée. L’absence de capacité de remorquage laisse la coque sur place ; une sortie vide reste une issue recevable. |
| Conséquence | Remettre le lot et attendre son accusé, puis libérer la sortie. Le service peut finir avec une coque toujours au SOS et un objectif matériel partiellement accompli. |

## 8. Douze travaux exécutables après choix de la révision d’intégration

Les dépendances suivantes sont locales et acycliques. Les raccords R1, R3 et R4 cités plus haut gardent leur propriétaire ; leurs textes ne sont pas des moteurs déjà intégrés. Une acceptation décrit la future preuve à produire, pas un test exécuté dans R5.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS02-R5-01 | P0 | Fixer révision cible, autorités de voyage, identités et table d’alias clan. | Aucune | Main et voisins distingués ; aucune fusion de sauvegardes par libellé ; anciens trajets admis conservés. |
| SYS02-R5-02 | P0 | Définir manifeste personnes, appareil, lots, réservations et réception chez leurs propriétaires. | SYS02-R5-01 | Chaque élément possède une origine, un lieu et un état ; réservation distincte d’embarquement. |
| SYS02-R5-03 | P0 | Qualifier gabarits, arrimage et chemins de chargement/déchargement. | SYS02-R5-02 | Parcours chargé et repli joués sur géométrie native ; refus expliqué avant fermeture du sas. |
| SYS02-R5-04 | P0 | Raccorder admission, segments et budgets de propulsion sans confondre les échelles. | SYS02-R5-01, SYS02-R5-02 | Route impossible refusée ; énergie auxiliaire séparée ; retour ou attente accessible documenté. |
| SYS02-R5-05 | P0 | Inscrire départ et transfert physique avec reçus et accusé source. | SYS02-R5-02, SYS02-R5-03, SYS02-R5-04 | Débit unique ; effet et reçu destination atomiques ; accusé perdu sans duplication ni remboursement. |
| SYS02-R5-06 | P0 | Préserver incidents, combat natif et reprise de transit. | SYS02-R5-04, SYS02-R5-05 | Même contact et instance après interruption ; résultat refusé non perdu ; aucune route échappatoire fictive. |
| SYS02-R5-07 | P0 | Réconcilier accueil E, visite F2 et fin de service sur la branche retenue. | SYS02-R5-01, SYS02-R5-05 | E/F2 exclusifs ; coque à 0 % conservée ; retour F2 à solde nul et spécialistes libérés seulement en fin réelle. |
| SYS02-R5-08 | P1 | Construire récupération partielle, sortie vide et devenir de l’épave. | SYS02-R5-03, SYS02-R5-06, SYS02-R5-07 | Objet inaccessible conservé ; capture sans acquisition gratuite ; retour d’équipe prouvé. |
| SYS02-R5-09 | P0 | Raccorder préavis R4 et événements d’arrivée sans double horloge. | SYS02-R5-04, SYS02-R5-05, SYS02-R5-07 | Accord actualisé avant mutation ; pause sans vieillissement ; réception et ellipse non comptées deux fois. |
| SYS02-R5-10 | P1 | Produire information de quai, animation, signaux et alternatives de contrôle. | SYS02-R5-03, SYS02-R5-07, SYS02-R5-08 | Coque/passager/fret lisibles ; sas et charge concordants ; repli visible et commandes accessibles. |
| SYS02-R5-11 | P0 | Recetter imports, conflits, coupures et limites de journaux sur les vrais writers. | SYS02-R5-05, SYS02-R5-06, SYS02-R5-07, SYS02-R5-09 | États futurs préservés ; reprise sans doublon ; fin payée possible aux limites prévues. |
| SYS02-R5-12 | P1 | Jouer les quatre parcours et publier leurs preuves de portée explicite. | SYS02-R5-08, SYS02-R5-10, SYS02-R5-11 | Réussite, retrait, refus et reprise documentés ; preuve spatiale distincte de validation JSON et d’examen artistique. |

## 9. Recette et limites de cette livraison

Les douze recettes couvrent identité et alias, réservation, capacité et chemin, route et horloges, transfert avec accusé perdu, incident et combat, accueil E, retour F2 sans solde, occupation des spécialistes, épave/capture, reprise et preuve spatiale. Chacune précise préconditions, actions, effets et invariants ; son statut reste `not-executed`.

Le contrôle documentaire attendu vérifie unicité des IDs, schéma, symboles source, liens, quatre graphes accessibles, issue atteignable depuis chaque état et terminaux sans sorties. Il ne démontre ni carburant suffisant dans une scène produite ni sortie physiquement traversable. Aucun build, test runtime, recette navigateur, image ou son n’est livré ici. La qualification du prochain lot devra nommer sa révision exacte et séparer code vérifié, jeu réellement joué, art examiné et limites restantes.

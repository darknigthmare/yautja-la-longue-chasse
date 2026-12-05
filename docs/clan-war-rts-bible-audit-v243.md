# RTS17 V243 — Le convoi sur la fissure

## Résultat et provenance

La façade `app/game/systems/clanWarRtsIceMissionsV243.ts` possède désormais **RTS17**. Les autres scénarios restent délégués à leur propriétaire antérieur. La couverture passe de quinze à **seize contrats RTS physiques sur vingt-quatre**.

Le parcours natif depuis la source aboutit à une victoire à **108,6 secondes** : **sept chasseurs revenus, un U17 mort pendant le retrait, le blessé identifié revenu avec ses 8 PV et la charge principale ramenée**. Huit tirs adverses produisent la perte et les blessures ; aucun tir allié n’est émis par cette route. Aucun PV, déplacement, effectif, objet, objectif ou stock n’est retouché pour obtenir ce résultat. Les conséquences sont conservées dans le checkpoint final. Ce parcours n’est pas une solution optimale sans perte.

La source est `app/game/clanWarBibleV6Source.json`, issue de `Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx` :

- SHA-256 du classeur inscrit dans l’extrait : `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.
- SHA-256 du fichier JSON source : `ce27085c44196fefa600407f0bc46cbb74934eb5437126b29d03d35a1e7a751d`.
- Base du chantier V243 : `009c81d9b7de0b621eb12cb4933600f6e1c44703`.
- Relecture culturelle de référence partagée par l’intégration : PR236, tête `225cdaa8d5677b6c756aa3c98d875b85aaff4e83`.

Les lignes W3 décrivent les créations de ce projet. Les distances, durées, masses de jeu, positions exactes, traîneau et kit fini constituent le réglage de l’exercice. Ils ne certifient pas une scène de film ni une règle universelle de la société yautja.

## Audit des neuf scénarios encore génériques au départ

| Source | Carte | Contrat à construire | Décision V243 |
| --- | --- | --- | --- |
| RTS10, ligne 15 — Le cercle de la clairière | MAP05 | Confrontation de chasse, plusieurs intérêts, passage propre et défi local | Reste générique. Il réclame une logique distincte de confrontation et de personnes. |
| RTS17, ligne 22 — Le convoi sur la fissure | MAP09 | Appuis sondés, portage du blessé, charge réelle et retour sous menace | **Contrat physique livré dans cette tranche.** |
| RTS18, ligne 23 — Le refuge dans le souffle | MAP09 | Tenue d’une halte, retour puis évacuation sous le vent | Reste générique. La carte commune ne suffit pas à en faire le même mandat. |
| RTS19, ligne 24 — La galerie qui respire | MAP10 | Circuit de chaleur, vannes et passage bloqué | Reste générique ; exige des dispositifs de chaleur reliés. |
| RTS20, ligne 25 — Le cordon dans la chaleur | MAP10 | Retrait d’une équipe de confinement et menace contenue | Reste générique ; l’équipe et le confinement doivent avoir leurs états propres. |
| RTS21, ligne 26 — La charge entre les étages | MAP11 | Relais, paliers et ascenseur de charge | Reste générique ; nécessite transport vertical et embarquement physiques. |
| RTS22, ligne 27 — Le mandat au dernier palier | MAP11 | Passage limité pendant le retrait d’une coalition | Reste générique ; les personnes de la coalition et son accord local ne sont pas implémentés ici. |
| RTS23, ligne 28 — L’abordage de la coque muette | MAP12 | Entrée disputée et retour par sas | Reste générique ; sas et chemins de coque restent à posséder. |
| RTS24, ligne 29 — La soute des noms repris | MAP12 | Personnes et objets identifiés pendant un retrait de coque | Reste générique ; il exige ses identités et ses transferts propres. |

RTS17 est retenu parce que ses rôles et ses moyens sont déjà explicites dans la source et que ses deux issues partagent un même trajet physique vérifiable. Aucun second scénario n’est annoncé comme livré par simple réemploi du terrain.

## Correspondance avec la Bible

| Cellules | Exigence source | Comportement V243 |
| --- | --- | --- |
| RTS17 C22, D22, G22, H22 | MAP09, Blooded, 18 PC et 60 RAV | Création depuis le scénario et les caractéristiques historiques. Aucun effectif ou profil de combat n’est fourni par la sauvegarde. |
| RTS17 E22, F22 | Convoi bloqué, glace rapide, moraine lente, corniche à charge limitée | Convoi au nord, deux plaques centrales, détour ouest et corniche supérieure à l’est, avec crevasses et aiguilles opaques. |
| MAP09 D14–F14 | 32 × 28 cases ; refuge au sud, convoi au nord | Terrain 2 304 × 2 016 ; refuge et dépôt de retour à `(1112,1760)`, traîneau initial à `(1112,730)`. |
| RTS17 I22 | Guide, appuis sains, porteurs répartis, une charge à la fois, lourds par la moraine | U24 sonde ; U19 renforce puis deux U19 tirent la même charge. Le blessé ajoute une charge au porteur U17 et lui impose la moraine. Les corps restent distincts et les opérateurs se déplacent avec le traîneau. |
| RTS17 I22, J22 | Groupe du nord, séparation des opérateurs et petit groupe par la corniche | Les **deux U24 rivaux** prennent la corniche ; **trois U07 et deux U13** passent par la moraine. Un contact réellement vu peut interrompre cette approche. Le groupe de moraine atteint le retrait dans la preuve native. |
| RTS17 K22 | Personnes d’abord, ou support renforcé et charge principale en plus | Deux priorités annoncées avant les travaux. L’issue « personnes » peut gagner sans le traîneau ; l’issue « personnes et charge » exige les deux retours. |
| RTS17 L22, M22 | Refuge réel, charges localisées, blessures et pertes persistantes | Retour nominatif, dépôt/reprise du patient et du traîneau, abandon à la position atteinte, perte sur rupture, repli partiel. Aucun bouton de fin ne téléporte les personnes. |
| RTS17 N22 | Propriétaire de campagne commun et validation unique du résultat | Le rapport garde `campaignApplied: false`. Les transactions globales de campagne, XP, stocks et territoire ne sont pas revendiquées par cet exercice. |
| MAP09 I14 | Craquements liés à l’évolution des plaques | Événements datés internes par plaque, avec liste des personnes à portée auditive. La présentation n’exporte que les événements effectivement entendus par des alliés. |
| MAP09 K14, L14 | Hauteurs, connexions, occlusions et chemin de sortie | Corniche et rampes reliées, hauteur continue sur les rampes, capacité commune entre leurs niveaux, portée calculée avec la hauteur ; la moraine demeure le détour physique. |

### Personnes et rôles

Le détachement conserve **deux U24, trois U17 et trois U19**, soit huit chasseurs. La force adverse conserve **deux U24, trois U07 et deux U13**, soit sept rivaux. Le recrutement générique est refusé pour ce départ : le mandat ne crée pas de renforts pour remplacer ses pertes. Cette restriction appartient à RTS17 ; les scénarios délégués gardent leur fonctionnement.

Le blessé `W3-RTS17-TRACKED-01` existe déjà dans le scénario source, avec 8 PV. Il est transféré depuis l’escorte générique vers l’état physique V243, et l’ancienne escorte devient nulle. Il n’existe donc pas de deuxième corps correspondant au même blessé. Sa représentation U19 est celle d’un blessé du convoi ; elle n’ajoute pas un quatrième membre à l’escouade U19 ni une nouvelle fiche combattante.

U17 reste l’**équipe d’extraction**, dont le rôle source est le transport de blessés. Ce n’est pas une infanterie lourde inventée pour la carte. Un seul U17 porte ce patient. Il occupe ses mains, se déplace à 62 % de sa vitesse avant les ralentissements de terrain et ne peut pas recevoir un ordre de tir ou un autre travail chargé. Si le porteur tombe, le patient reste sur son appui réel, avec son identité et ses PV conservés ; un autre U17 peut venir le reprendre.

U19 reste le récupérateur de charges. Les charges de jeu sont des paramètres explicites : corps U19 = 2, corps léger = 1, patient porté = 2 supplémentaires, traîneau = 3. Ces nombres ne prétendent pas mesurer une masse biologique canonique. Le gabarit chargé modifie réellement le terrain praticable et le chemin calculé.

## Contrat et mécanique

| Domaine | Propriétaire |
| --- | --- |
| Création, commandes et ticks | `createWarRts25dV243`, `commandWarRts25dV243`, `stepWarRts25dV243` |
| Profil, collision et combat | V234–V236 ; données source et registre RAV conservés |
| État de mandat | `missionV243` : deux plaques, observations datées, patient, traîneau, kit, travaux, rivaux et extraction |
| Présentation publique | `warRtsMissionContractV243`, `warRtsMissionTargetsV243`, `warRtsMissionActionsV243`, `warRtsMissionObjectivesV243` |
| Plans de marche | `warRtsUnitLevelV243`, `warRtsPointElevationV243`, `warRtsVisiblePointV243` |
| Sauvegarde et reprise | `serializeWarRts25dV243`, `restoreWarRts25dV243` ; enveloppe V243 et délégation antérieure |

Les ticks sont subdivisés en pas d’au plus 1/30 s dans une mise à jour plafonnée à 0,25 s. La pause arrête déplacement, travail, traction, météo, dommage et craquements. Les approches des travaux utilisent les mêmes corps et chemins que le reste de la simulation.

Chaque sondage U24 demande trois secondes au contact. L’installation du kit demande six secondes à un U19 après les deux sondages. Ce kit est unique et devient livré à l’appui ; une nouvelle commande ne le restitue pas. Le support ne répare pas une plaque déjà disparue. Le soin au patient n’est pas inventé : les quatre secondes de l’action U17 sont sa prise physique, et ses 8 PV ne sont pas restaurés ou majorés.

La traction requiert **deux U19 libres**, arrivés aux deux postes réels, puis deux secondes de préparation. Elle déplace continûment le traîneau et les deux opérateurs, à 22 unités par seconde avant le vent. Leurs positions relatives sont conservées, et une obstruction par un autre corps peut interrompre l’avance. La ligne parcourue mesure 950 unités. Une affectation différente, un dépôt explicite ou la mort d’un opérateur libère la traction. Le même objet reste sur place ; une reprise exige de revenir aux postes et de préparer de nouveau les deux opérateurs. Il n’est jamais recréé au point de départ.

Les plaques totalisent les charges des corps présents, du blessé déposé ou porté et du traîneau. La plaque nord admet 3 unités avant renforcement, 2 pendant le vent actif, et 8 une fois renforcée. La plaque sud admet 8. Trois secondes continues de surcharge provoquent une rupture ; sous la limite, le stress se résorbe à une demi-seconde par seconde. Une plaque renforcée peut donc encore céder si la charge totale dépasse 8. La rupture crée un vrai obstacle de crevasse, fait tomber ses occupants et conserve le traîneau perdu à l’endroit de la rupture.

La glace centrale accélère les corps légers à 115 % hors rafale. La moraine ralentit la marche à 60 %, accueille au plus cinq corps simultanés et reste praticable aux charges lourdes de ce mandat. La corniche impose une charge individuelle maximale de 1 et une occupation unique, rampes incluses. Elle culmine à 76 unités au-dessus du terrain local ; les rampes ajoutent cette hauteur progressivement. La capacité de la corniche est partagée entre les niveaux : un entrant au sol compte aussi la personne déjà présente en hauteur.

Le cycle de vent comprend quarante secondes calmes, dix secondes d’annonce et vingt secondes actives. Pendant la phase active, la vision est limitée à 180 unités, le mouvement sur la corniche est multiplié par 0,45 et celui sur la glace par 0,65 ; la traction sur glace subit également ce facteur. L’abaissement de la capacité nord peut faire céder une plaque qui supportait auparavant trois personnes. Ce changement est testé avec les règles de masse et de rupture réelles.

### Commandes du dossier

Le préfixe commun des identifiants est `W243-W3-RTS17-`.

| Suffixe | Opérateur | Condition principale |
| --- | --- | --- |
| `choose-people` | Aucun | Priorité encore non annoncée |
| `choose-cargo` | Aucun | Priorité encore non annoncée |
| `north-plate-probe` | Un U24 | Appui accessible, approche puis trois secondes de sondage |
| `south-plate-probe` | Un U24 | Même condition sur l’autre appui |
| `brace` | Un U19 | Deux sondages acquis, kit fini présent, six secondes de travail |
| `rescue` | Un U17 | Patient actuellement vu, libre et accessible ; quatre secondes au contact |
| `haul` | Deux U19 | Charge actuellement vue, support prêt, postes libres et deux secondes de préparation |
| `guard` | Chasseurs libres | Approche réelle du poste de garde ; aucun travail artificiel n’est animé |

`mission-drop` désigne l’ID du patient ou du traîneau. `mission-evacuate` désigne les chasseurs qui doivent rejoindre le refuge. `retreat` ne peut clore le repli qu’une fois au moins un chasseur revenu ou physiquement présent au refuge non contesté. Les autres personnes actives restent inscrites comme laissées sur le terrain.

## Connaissance, culture et présentation

Le briefing parle du **mandat local de ce clan**. Il n’impose pas cette priorité à tous les Yautja, et le rôle technique d’une personne n’explique pas à lui seul son motif personnel. Les rivaux restent les adversaires de cette opération ; leur opposition ne déclenche aucun classement automatique comme Bad Blood, aucun trophée et aucune prise territoriale.

La géométrie des passages fait partie du dossier de départ. Leur existence peut être ciblée avant leur visite. En revanche, la vue seule ne mesure pas la résistance de la glace. Avant le sondage U24, la présentation peut montrer une surface intacte, fissurée ou rompue, mais `capacity`, `load` et `stress` restent nuls. Cette règle vaut également pour un ancien constat datant d’avant le sondage.

Après le sondage, un constat actuel peut fournir les valeurs mesurées. Hors de vue, il conserve leur dernière date et leurs anciennes valeurs. Une rafale ou une surcharge cachée ne met pas à jour la fiche. Le patient et le traîneau suivent la même distinction entre position actuelle visible et dernier constat ; un portage possédé ou un retour réalisé reste connu. Les plans internes des rivaux ne sont pas publiés. Leurs contacts mémorisent un point effectivement vu et cessent de suivre la position réelle lorsque cette vue est perdue.

Un craquement interne est lié à une plaque, un instant et les personnes présentes dans le rayon auditif de 480 unités. L’API publique `ice.cracks` ne conserve que `{ id, at, heardByUnitIds }` et seulement les auditeurs alliés. Elle ne contient ni coordonnée exacte, ni charge, ni capacité, ni stress. Un craquement lointain uniquement entendu par des rivaux ne devient pas un événement du joueur. Aucun mécanisme de radio ou de retransmission entre personnes n’est revendiqué par cet événement.

La présentation graphique et le bus audio ont leurs propriétaires et tests d’intégration séparés. Le moteur expose le mouvement réel pour les cycles de travail et conserve un patient distinct du porteur. Il ne justifie pas le réemploi d’un ancien sprite composite à deux porteurs pour un ordre à un seul U17.

## Sauvegarde, échecs et reprise

La source reconstruit les identités, rôles, caractéristiques, géométries, quantités et paramètres. Le lecteur vérifie ensuite les durées, dates, positions, progression de traction, charge unique, relation de portage, kit fini, observateurs, extraction et résultat. Il rejette notamment un patient remplacé ou téléporté, une charge dont la masse est effacée, des opérateurs dupliqués, un renforcement sans kit, une observation future ou un retour fabriqué.

Deux options de lecture ciblées restent définies par le propriétaire du mandat, jamais par le checkpoint :

- `managedEscortId` autorise la suppression de l’escorte générique uniquement si son ID est exactement celui de la personne source reconstruite et remplacée par le contrat physique. Une lecture V234–V236 directe ou un mauvais ID continue de refuser cette absence.
- `missionDepotPoint` place **le même dépôt V235** au refuge sud. ID, réserves, inventaire, coûts, stocks des caches et registre RAV restent inchangés. La lecture sans cette option, avec une autre position ou avec un dépôt déplacé dans le fichier, est refusée. Le lecteur V236 reprend également ce lieu pour les kits d’ouvrages hérités.

Les anciennes sauvegardes RTS17 génériques conservent leur interprétation, leurs personnes, leur escorte et leurs positions ; V243 ne leur injecte pas rétroactivement les plaques, le traîneau ou les travaux. Les autres missions continuent de déléguer leurs formats précédents.

Une victoire exige la priorité annoncée, les deux sondages et le retour effectif du blessé. L’option charge exige en plus le traîneau au refuge. Tous les chasseurs encore vivants doivent avoir terminé leur retour. La mort du patient ou la perte de la charge obligatoire empêche cette victoire, mais les survivants peuvent toujours tenter un repli. Aucun retour de chasseur donne une défaite lorsque toute la force est perdue. Un départ partiel conserve les absents, morts, blessures, plaques, kit consommé et objets abandonnés.

Ce lecteur contrôle la cohérence d’un état ; il ne constitue pas un journal cryptographiquement signé de toutes les commandes antérieures. Le retour futur sur ce terrain depuis une campagne commune reste à raccorder. La sauvegarde présente conserve ses conséquences, sans annoncer que cette réouverture globale ou les transactions de XP et territoire existent déjà.

## Parcours natif et preuves

Commande : `node scripts/qa-clan-war-rts17-v243.mjs`.

| Checkpoint | Temps | Fait vérifié |
| --- | --- | --- |
| `source-start` | 0 s | Huit chasseurs, sept rivaux, blessé source HP8, dépôt sud, aucune retouche |
| `both-supports-probed` | 15,6 s | Les deux U24 ont rejoint leurs appuis et terminé les sondages |
| `source-patient-carried` | 19,6 s | Un U17 porte le même patient ; ni caisse ni deuxième porteur |
| `finite-support-installed` | 46,3 s | Le kit unique est installé, les porteurs ont pris la moraine |
| `same-sled-in-traction` | 50 s | Deux U19 déplacent la charge et leurs propres corps |
| `same-cargo-returned` | 97,2 s | Le traîneau a réellement parcouru 950 unités |
| `same-patient-returned` | 97,2 s | Le patient est déjà au refuge, avec ses 8 PV conservés |
| `physical-return` | **108,6 s** | **Sept chasseurs revenus ; U17 `ALLY-2-M3` mort ; blessures conservées** |

La paire U24 rivale est retardée par l’occupation de la corniche. Les cinq autres rivaux utilisent la moraine, conformément à la répartition opérationnelle de J22. Huit tirs adverses surviennent pendant le retour : un U17 est perdu, un U24 revient avec 11,5/23,5 PV et un U19 avec 10/22 PV. Les sept rivaux sont encore vivants. Le mandat n’exige pas leur extermination.

Les huit checkpoints reprennent à l’identique. Le replay des mêmes commandes publiques donne exactement la même sauvegarde finale. Les cases explorées sont sérialisées dans un ordre canonique afin qu’une reprise de l’horloge de brouillard ne modifie pas l’ordre d’un ensemble équivalent.

`tests/clan-war-rts-ice-missions-v243.test.mjs` contient **21 tests comportementaux** : formats des vingt-quatre scénarios, migration générique, ownership du patient et du dépôt, route native et replay, approche/rôle/pause, observation non sondée, constat daté, patient unique, traction et abandon/reprise, gabarits, corniche et hauteur, climat, rupture, auditeurs, mort de porteur/opérateur, perte du traîneau, combat et mémoire sous LOS, issue personnes seules, repli partiel et sauvegardes incohérentes.

Les tests de surcharge, de mort ciblée et d’observation utilisent des fixtures de positions ou de santé explicitement signalées. Ils vérifient ensuite la simulation de production. Ils sont distincts du parcours natif, qui contient `fixtureMutations: []`. Ils ne constituent pas des victoires supplémentaires depuis un état source intact.

Ce rapport prouve le moteur et ses reprises, sans revendiquer une mesure de fréquence d’images ou une validation artistique humaine. La recette navigateur, l’art V243 et le bus audio sont documentés par l’intégration générale.

### Fichiers

- `scripts/qa-clan-war-rts17-v243.mjs`
- `tests/clan-war-rts-ice-missions-v243.test.mjs`
- `docs/qa/clan-war-rts-v243/native-rts17.json`
- `docs/qa/clan-war-rts-v243/*.save.json`
- `docs/qa/clan-war-rts-v243/validation.json`
- `docs/qa/clan-war-rts-v243/tests.txt`
- `docs/qa/clan-war-rts-v243/lint.txt`

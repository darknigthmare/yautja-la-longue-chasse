# SYS-11 R3 — Bases, services et incidents habités

**8 décembre 2026 — CONÇU, NON IMPLÉMENTÉ.** Ce lot approfondit la [fiche SYS-11](11-habitations-bases-clan-ships-vie.md). Les six profils de service, quatre parcours, états et paramètres R3 sont des **créations originales du jeu**, sans technologie, coutume ou dimension canonique supplémentaire. Aucun bâtiment, PNJ, soin, attaque ou asset n'est livré par ces documents.

**Base examinée :** code de `main` à `e8ef3b1fafe230ccb0c249ba14b1bea229cba762` ; documentation R1/R2 disponible à `91fa937784f99a37d298c9b671c59ba928612d41`. Les [règles transversales](REGLES_TRANSVERSALES.md) et [l'annexe compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md), notamment ALL-01 à ALL-05, gouvernent le raccord. Le guide de développement et sa référence level-design épinglée conduisent à vérifier gabarits, accès et retour avant l'habillage.

## 1. Audit : ce que le bord possède déjà

| Source inspectée et symboles | Existant constaté | Limite pour R3 |
| --- | --- | --- |
| [shipLevelLayout.ts](../../../app/game/systems/shipLevelLayout.ts), `SHIP_LEVEL_ROOMS`, `SHIP_LEVEL_DOORS`, `SHIP_LEVEL_LADDERS`, `stepShipDoorStates` | Huit espaces personnels sur deux niveaux, coursives, puits et portes avec maintien ouvert au seuil occupé. | Cette géométrie n'est pas le plan du Clan Ship ; une échelle praticable au chasseur ne certifie pas un transport de blessé. |
| [clanShipInterior.ts](../../../app/game/systems/clanShipInterior.ts), `CLAN_SHIP_INTERIOR_ROOMS`, `doorsFor`, `isClanShipInteriorWalkable`, `planClanShipInteriorPath` | Sept salles en anneau ; mobilier, empreintes et approches physiques. Rayon acteur 18, portée d'interaction 64 dans ses unités locales. | Pas de quatre ponts simulés ni de graphe générique de cloisons avariées dans ce module. |
| [clanShipOperations.ts](../../../app/game/systems/clanShipOperations.ts), `CLAN_SHIP_CONTRACTS`, `actClanShipOperations` | Accueil, circuits intérieurs, six accords de spécialistes, contrats de terrain et opérations spatiales avec révisions. | Un accord n'installe pas automatiquement un quartier ; ces contrats ne sont pas un système général de maintenance. |
| [companionResidence.ts](../../../app/game/systems/companionResidence.ts), `companionResidencePresence`, `availableClanResidenceCrew`, `companionBerthCapacity` | Affectation, installation, déploiement, disponibilité et service sont distingués ; capacité clan 7/13/19, joueur compris, donc 6/12/18 places résidentielles. | Les postes historiques disposent d'une compatibilité explicite. R3 ne les efface pas et n'invente pas leurs blessures. |
| [clanShipIncidents.ts](../../../app/game/systems/clanShipIncidents.ts), `actClanShipIncident`, `clanShipIncidentInReach` | OPS-B01 scellé, OPS-B02 relais et OPS-B03 attribution de trophée : gestes localisés, journal, révision, présence et gratification unique. | Interventions refusées pendant l'engagement spatial ; ne pas recycler leurs récompenses pour un incident R3. |
| [clanShipMaintenanceDiagnostics.ts](../../../app/game/systems/clanShipMaintenanceDiagnostics.ts), `readClanShipRelayDiagnostic`, `clanShipSealTrustReply` | Conséquences de réparations déjà enregistrées ; conseils bornés, liés au véritable état de rencontre. | Lire un conseil n'effectue ni réparation ni ordre. |
| [clanShipReturnEscort.ts](../../../app/game/systems/clanShipReturnEscort.ts), `actClanShipReturnEscort`, `CLAN_SHIP_RETURN_ESCORT_ACTOR_IDS` | OPS-B04 accompagne `return-alpha` et `return-beta` du hangar aux soins ; passage et docking sont confirmés ensemble. | Ces deux acteurs temporaires ne prouvent ni recrutement, ni blessures, ni admission médicale générale. |
| [residenceV149.ts](../../../app/game/systems/residenceV149.ts), `RESIDENCE_SLOTS_V149`, `confirmDepartureV149`, `confirmArrivalV149` | Droits locaux, une résidence active, objets uniques, emballage, transit et activation au nouveau seuil. | Le coffre à capacité logique illimitée ne prouve pas un volume physique illimité ; le transit ne simule pas chaque portage. |
| [residenceLifeV150.ts](../../../app/game/systems/residenceLifeV150.ts), `inviteGuestV150`, `settleResidenceLifeV150` | Visites avec trajet, places libres et progression aux checkpoints régionaux ; trois sorties d'absence peuvent laisser une marque au seuil. | Cette absence ne constitue ni une attaque ni un décès hors champ. |
| [pathObjectsV158.ts](../../../app/game/systems/pathObjectsV158.ts), `buyMaterialV158`, `applySceneActionWithStockV158` | Matériaux réels pour les choix résidentiels concernés, vérification du stock et reçu de consommation. | La liste vide historique de V154 ne décrit plus seule le comportement du caller ; aucun stock universel de coque n'en découle. |
| [GameClient.tsx](../../../app/game/GameClient.tsx), `persistSocialProgress`, `residenceSceneActionV154` ; [save.ts](../../../app/game/save.ts), `writeSaveWithStatus`, `reconcileSaveWrite`, `parseSaveImport` | Les callers réunissent résidence, dépense ou incident et marques ; confirmation après écriture, rapprochement d'une écriture incertaine, refus de versions incompatibles. | Ces garanties locales ne forment pas une transaction mondiale avec tous les modes. |

**Branches voisines, déclarations d'auteurs observées le 8 décembre, non fusionnées et non rejouées ici :** [#269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) à `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4` annonce notamment la réservation du mentor et du cercle ; [#285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) à `1f96b1326aa1ff1852fca38c043870f44c7b486b` annonce rapatriement, soins aux postes et admissions temporaires ; [#278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) à `729b3694e3098daefc8399a064b801e4eedfd5ff` annonce réception du joueur seul au clan, coque personnelle restant ailleurs ; [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) à `a0041ef937386e183554707aed313d25ab581196` annonce retour natif et portage unique. R3 prépare leurs interfaces, sans présenter leurs résultats comme ceux de `main`.

## 2. Deux plans conservés, six fonctions réparties

Le vaisseau personnel conserve exactement `galaxy-map`, `wall-armory`, `clan-archives`, `appearance-forge`, `trophy-hall`, `medical-bay`, `training-arena`, `launch-airlock`. Les sept IDs actuellement présents au Clan Ship sont `hangar`, `armurerie`, `entrainement`, `conseil`, `archives`, `trophees`, `soins`. L'ordre circulaire du code est hangar → armurerie → entraînement → conseil → archives → trophées → soins → hangar. Les connexions fonctionnent dans les deux sens.

La bible décrit aussi une cible Clan Ship à quatre ponts. Cette différence entre intention et réalisation reste datée et à réconcilier ; elle n'autorise ni huitième salle clan livrée, ni déplacement des huit services M022 dans un nouveau plan. Les six profils ci-dessous sont des **fonctions d'exploitation**, parfois partagées dans une même salle. Ils ne créent pas une neuvième installation personnelle.

Pour les maisons, le premier périmètre emploie les véritables `HOME-CM01-P1`, `HOME-CM01-P2`, `HOME-CM01-P3`, et leurs équivalents CM02, définis dans [residencesV149.json](../../../app/game/data/residencesV149.json). Ce sont des pièces fonctionnelles de données, pas six volumes supplémentaires déjà construits. P1 accueille sans obstruer le seuil, P2 conserve repos/coffre/mémoire, P3 reçoit établi et exposition limitée. Une machine de bord ne devient pas utilisable sur un petit établi domestique.

L'accès exige droit, présence, route et place d'usage. [homeworldUsageEnvelopesV81.ts](../../../app/game/systems/homeworldUsageEnvelopesV81.ts), `homeworldUsageEnvelopesV81`, distingue empreinte, manipulation et marge sociale. [homeworldInteriorNavigationV112.ts](../../../app/game/systems/homeworldInteriorNavigationV112.ts), `homeworldInteriorRouteV112`, conserve le corps complet 24 × 14 en demi-dimensions et vise l'interaction réelle. Ces métriques Homeworld ne se copient pas dans le Clan Ship. Une charge, une civière ou une monture exige son propre gabarit et un trajet contrôlé dans les deux sens.

## 3. Habitants, métiers et autorisations

Chaque intervenant conserve son ID, son engagement, son hôte, sa présence, son poste et son état vital. Être recruté permet de proposer une affectation ; être affecté réserve une place ; être présent et apte permet seulement ensuite de tenir un service. Mission, soins, exercice réservé, réaménagement et repos peuvent rendre ce même individu indisponible. Le retour d'une mission ne le dédouble pas entre galerie médicale et atelier.

Les paliers 7/13/19 n'ajoutent personne. Un lit ou une alcôve laissés par un déployé restent installés ; son avatar et ses prestations sont absents. Une admission temporaire protège un patient et réserve un poste de soins, sans créer recrutement, chambre permanente ou arme. Le contrat déclaré par #285 doit être réconcilié avant de compter cette admission comme implémentée. Les chiens suivent leur propriétaire médical existant ; aucun passage automatique dans le roster Yautja.

Un service de base subsiste comme installation lorsque le spécialiste part. La forge peut conserver l'examen manuel et refuser le travail spécialisé ; les soins peuvent permettre un geste personnel déjà autorisé, puis orienter vers un praticien. L'absence d'un médecin ne produit ni guérison gratuite ni disparition de l'infirmerie. Un remplaçant exige compétence, accord, présence et capacité disponibles ; son nom ne remplace jamais celui du titulaire dans les anciens reçus.

Le commandement, l'accès local, le respect communautaire, le rang et une décision judiciaire restent distincts. Aider à réparer n'accorde ni propriété, ni promotion, ni recrutement collectif. Une alarme, un refus de poste ou une fuite ne qualifie pas automatiquement un Bad Blood. Une succession ne contourne pas les rites de la campagne.

## 4. Boucle d'exploitation et états

Boucle proposée : constater l'état → choisir un usage permis → réserver personnes et moyens → rejoindre le poste → exécuter → contrôler le résultat → recevoir une fois → réouvrir ou maintenir une restriction. L'état décrit une implantation de service ; les blessures et objets restent dans leurs propriétaires. Une file de travaux ne devient pas un second inventaire.

| Transition | Précondition et effet | Refus ou interruption |
| --- | --- | --- |
| À vérifier → prêt | Inspection locale, accès et équipement confirmés ; disponibilité publiée avec sa révision. | Un ancien registre absent ne crée pas une panne rétroactive. |
| Prêt → engagé | Place, opérateur et ressources réservés ; action située au bon poste. | Offre périmée ou intervenant déjà réservé : aucune dépense. |
| Prêt/engagé → dégradé | Cause établie : départ d'un spécialiste, ressource manquante ou panne circonscrite. | Conserver les fonctions encore prouvées et les travaux interrompus. |
| Dégradé → isolé | Danger réel ou accès obstrué ; sécuriser, informer les personnes atteignables et dégager le retrait. | Ne pas fermer sur un occupant ou inventer sa sortie. |
| Dégradé/isolé → réparation | Cause identifiée, poste accessible, énergie isolée si nécessaire, réparateur apte et pièce reçue. | Pas de prélèvement sur une livraison encore en transit. |
| Réparation → contrôle | Geste achevé, pièce posée, outils retirés ; le service ne se déclare pas déjà rétabli. | Reprise sur le dernier geste confirmé, sans reconsommer la pièce. |
| Contrôle → prêt/dégradé | Essai local et chemin de sortie vérifiés ; capacités réellement retrouvées seulement. | Un essai raté conserve coût, dommage et diagnostic. |

Une action refusée laisse l'état durable intact. Un départ volontaire conserve l'installation sécurisée et ses limites ; revenir ne remet pas les dégâts à zéro. Les machines détaillées du [catalogue](SYS11-SERVICES-R3-20261208.json) déclinent cette boucle avec des gardes propres à chaque fonction.

## 5. Six profils fonctionnels

| Profil | Espaces et service proposé | Fonctionnement limité et frontière |
| --- | --- | --- |
| SERVICE-01 · Accueil et soins | Hangar/sas pour l'arrivée ; `soins`/`medical-bay` pour réception clinique. | Admission physique unique, état connu et orientation. Soigner exige le contrat médical existant ; être attendu ne vaut pas être reçu. |
| SERVICE-02 · Atelier et forge | `armurerie`, `appearance-forge`, établi P3. | Diagnostic puis entretien compatible avec le poste. La forge d'apparence actuelle ne prouve pas une réparation d'armes ; #279 reste propriétaire de leur durabilité. |
| SERVICE-03 · Réserve et manutention | Hangar, râtelier personnel, coffre P2. | Réception, réservation, déplacement et remise de lots. Le registre ne téléporte pas la matière et une réserve isolée peut garder un inventaire consultable. |
| SERVICE-04 · Hangar et départ | `hangar`, `launch-airlock`. | Contrôler route, occupants, chargement et moyens présents. Accueillir le joueur ne ramène pas sa coque ; navigation et sas restent chez SYS-02/#270. |
| SERVICE-05 · Communication et commandement | `conseil`, `archives`, `galaxy-map`, `clan-archives`. | Maintenir opérateur, alimentation et accès au poste ; transmettre les observations connues selon SYS-17. Une projection restaurée n'émet aucun ordre gratuit. |
| SERVICE-06 · Habitation et mémoire | P2/P3, `trophees`, `trophy-hall`, archives. | Repos autorisé, accueil limité, déplacement d'originaux, exposition et souvenir. Ni résurrection par un dialogue ni reproduction d'un trophée exposé. |

**Réglages originaux à mesurer :** un traitement, un travail d'atelier, une manutention lourde ou une transmission active par poste du premier lot ; quatre lots en attente au point de réserve, plage d'étude 1–8 ; un dossier d'aménagement actif. Ces capacités comptent du travail, jamais des habitants supplémentaires. Une intervention propose trois gestes contrôlables et un essai de 5–15 secondes locales. Aucun délai ne se termine en fermant le navigateur. Les inventaires, coûts de soin et limites historiques ne sont pas remplacés par ces valeurs.

## 6. Matériaux, panne et réception

Chaque travail référence le composant touché, le diagnostic observé, les ressources admissibles, leur propriétaire et le résultat attendu. Le réparateur réserve une pièce disponible, la reçoit sur place, réalise le montage puis éprouve la fonction. Une réparation non achevée distingue pièce transportée, installée et éventuellement devenue inutilisable ; « annuler » ne recrée pas une pièce déjà consommée.

V158 fournit déjà les matériaux de certains aménagements résidentiels. R3 réutilise ces débits quand ils correspondent exactement au geste. Une nouvelle pièce de coque demeure indisponible tant que son catalogue, son acquisition et son stock ne sont pas définis par leurs propriétaires. Le composant scénarisé R-2 d'OPS-B02 n'est pas un distributeur de pièces pour tous les travaux. L'exposition d'un trophée, son examen ou son déplacement ne le transforme jamais en matériau.

Un dépôt touché retire seulement les quantités réellement détruites selon l'événement confirmé. Les biens isolés derrière une porte restent existants mais indisponibles. Une consultation d'archive peut raconter leur dernier état connu ; elle ne promet pas qu'ils sont encore intacts. Un débit réellement déclenché par le geste final et son effet partagent la confirmation du même propriétaire.

**Soins :** une dose peut déjà avoir été consommée au geste initial selon le contrat natif. Le contrôle final rapproche cette consommation et son reçu ; il ne débite pas une dose supplémentaire. Un coût final s'applique seulement si le propriétaire médical prévoit ce montant encore dû. Reprendre conserve le même ID de commande, sa phase et les effets confirmés. Une commande réglée reste close quand le poste revient à l'accueil ; une nouvelle tentative exige une nouvelle cause qualifiée et une nouvelle autorisation, sans effacer le traitement précédent.

## 7. Incidents, défense et évacuation

Un incident R3 possède origine, composant ou entrée, symptômes perceptibles, progression autorisée, personnes exposées, possibilités de retrait et issue persistante. Une surchauffe suit une surcharge réellement engagée ; une intrusion exige une force existante et une entrée praticable ; une obstruction découle d'un objet déplacé ou d'un dommage constaté. Ni l'absence de trois sorties V150 ni le temps civil ne déclenchent un massacre.

Le premier lot autorise **un incident majeur actif par site** et deux défauts locaux associés. Ce budget limite l'introduction d'incidents, pas la conservation de dommages déjà établis. Une cause déjà comptée ne se répète pas à chaque alarme. Une menace extérieure ne devient connue qu'après observation ou réception SYS-17 ; l'écran de maintenance ne révèle pas les attaquants encore cachés.

La défense réserve des gardes présents et aptes dans un effectif fini. Déployer l'armurier retire son travail d'atelier ; un médecin ne devient combattant sans capacité admise. Les postes vides restent vides. Les dégâts et blessures proviennent du propriétaire de combat ; la fermeture du dossier ne choisit pas rétroactivement des victimes. L'intervention d'un Enforcer contre une personne reste soumise au mandat de SYS-06.

Avant une fermeture, vérifier occupant, charge et passage de secours. Dans l'anneau clan, une connexion bloquée peut laisser le trajet opposé accessible ; deux connexions peuvent isoler un secteur. R3 demande de simuler ces refus et détours, aujourd'hui absents du graphe simple. Une évacuation vise un lieu réellement atteignable et compatible, puis une réception confirmée. Un simple clic ne transfère pas tout le bord au hangar.

Un blessé incapable de marcher exige assistance ou moyen de portage existant. Le contrat annoncé par #270 garde son emplacement unique, partagé avec le captif ; aucun deuxième porteur implicite n'est accordé. Un danger confirmé interrompt immédiatement le soin, même si la mise à l'abri reste impossible. Si la sortie est coupée, conserver position réelle, aide en cours et refuge effectivement existant, sans prétendre le patient évacué. Le déplacement à l'abri exige un parcours réellement franchi. Une reprise propose secours, dégagement ou repli justifié ; elle ne guérit pas, ne téléporte pas et ne condamne pas automatiquement l'isolé.

## 8. Déménagement, mémoire et succession

Les fonctions `confirmDepartureV149` et `confirmArrivalV149` restent propriétaires du déménagement domestique. Avant départ, l'annulation peut déballer sur place. Après départ, une impossibilité d'arrivée conserve le transit ; R3 ne réactive pas arbitrairement deux maisons. L'ancienne adresse reste l'unique résidence active jusqu'à confirmation du nouveau seuil, avec ses droits conservés ensuite.

Le manifeste distingue original, propriétaire, contenant et destination. Une vitrine démontée laisse une place vide ; son trophée conserve le même ID. Le rangement en coffre n'est pas une seconde copie exposable. Une migration de coque conserve également hôte, réservations, passagers et installations effectivement transférables ; un droit au Clan Ship ne vaut pas possession de son mobilier collectif.

Une succession exige l'événement narratif qualifié, l'autorité compétente et des droits explicitement transmis. Recevoir temporairement un dépôt ne rend pas héritier. Un gardien peut préserver un objet si son mandat le permet ; son identité demeure distincte du défunt. Les archives conservent les anciennes voix comme enregistrements situés. Une fenêtre historique fermée ne fait apparaître ni héros de remplacement ni personnel recruté gratuitement.

## 9. Reprise, temps et modes

Le modèle proposé ajoute, chez le propriétaire retenu, identités de service et d'implantation, version du plan, disponibilité, cause de panne, travail réservé, gestes confirmés et reçus. Il référence les acteurs et objets existants sans copier leur santé ou leur stock. Les identifiants historiques `avp-clan-mothership` du docking et `avp-predator-mothership` de résidence restent dans leurs contrats respectifs ; aucun remplacement global de chaînes n'est proposé.

Une commande relit propriétaire, révision, droits, présence, blessure, route et ressources. L'effet et son reçu sont écrits ensemble avant d'annoncer le succès. Si l'écriture échoue, l'affichage conserve l'attente et le dernier état confirmé ; si seule la confirmation est incertaine, utiliser le rapprochement du writer natif avant toute nouvelle dépense. Préserver export et sauvegarde récupérable ; ne pas appliquer au navigateur une recette de fichier temporaire puis renommage.

Entre SaveGame, conquête et autres stockages, appliquer le [protocole R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) : réservation source, transfert justifié, effet et reçu atomiques chez le destinataire, acquittement puis clôture source. Un accusé étranger, périmé ou d'une autre révision ne libère rien. Pendant l'incertitude, aucun même lot ou spécialiste n'est disponible aux deux extrémités.

Les secondes locales, ticks régionaux et activités de campagne restent distincts. Pause, perte de focus et menu bloquent la simulation selon leur propriétaire. Un incident hors champ n'avance que par un intervalle logique autorisé, borné et reproductible ; son adaptateur reste à concevoir. Les anciennes sauvegardes sans extension R3 conservent leurs services et historiques, sans panne ni personnel rétroactifs. Une version future est conservée et refusée, jamais réinitialisée. THE PIT, Chroniques et sessions libres n'exportent ni dégâts de maison ni habitants vers la campagne.

## 10. Quatre parcours originaux en six phases

Chaque parcours vise 20–35 minutes, hypothèse de production. Les acteurs requis viennent d'un registre admissible ; sans eux, l'accroche reste indisponible. Aucun parcours n'exécute de nouveau OPS-B01 à B04.

### BASE-01 — Une place pour celui qui revient

1. Recevoir au hangar l'annonce qualifiée d'un blessé déjà identifié ; vérifier le vrai moyen de retour et le poste disponible.
2. Observer la réception physique. Si seul le joueur est arrivé par cotre, ne matérialiser ni compagnon attendu ni coque abandonnée.
3. Dégager l'approche des soins, déplacer une charge réelle vers une place libre et préserver le passage inverse.
4. Accompagner le patient effectivement reçu ; choisir attente protégée ou praticien admissible. « Son quartier peut attendre. Libère d'abord ce passage. »
5. Présenter l'état au poste ; appliquer seulement le soin autorisé et son coût confirmé. Une admission temporaire ne devient pas une affectation.
6. Vérifier la sortie du patient et la disponibilité du spécialiste ; consigner le résultat sans compter une seconde réception.

**Échec/retrait :** médecin indisponible ou voie coupée conserve patient et attente au dernier lieu réel. Repartir ne le soigne pas. La réception réussie demeure même si le traitement est différé.

### BASE-02 — La forge travaille encore

1. Constater une vibration sur un support pendant une commande d'entretien acceptée ; identifier l'outil et la charge.
2. Réduire le travail au diagnostic manuel, éloigner les personnes réellement présentes et isoler la fonction dangereuse.
3. Comparer les traces d'usure au support accessible. L'armurier absent ne commente pas le résultat depuis son ancien poste.
4. Aller chercher une pièce compatible, déjà admise au stock, puis la réceptionner à l'atelier. « Celle-ci tient la charge. L'autre n'en a que la forme. »
5. Monter et éprouver sous charge limitée. Un essai raté conserve la pièce posée et le service dégradé.
6. Réouvrir uniquement la capacité démontrée ; restituer les outils et libérer l'intervenant réservé.

**Échec/retrait :** pièce manquante permet mise en sécurité et autre poste réellement accessible. Aucun trophée n'est fondu en substitution ; le travail interrompu garde sa facture matérielle réelle.

### BASE-03 — Garder la sortie ouverte

1. Recevoir une alerte provenant d'une entrée observée ; confronter l'information à l'état des portes et des personnes connues.
2. Affecter au plus deux défenseurs réellement disponibles, ou préparer le repli du joueur seul ; annoncer les postes qu'ils quittent.
3. Rejoindre la connexion menacée, contrôler l'occupation du seuil et choisir maintien surveillé ou isolement.
4. Repousser les adversaires présents pendant qu'un groupe identifié emprunte la voie encore praticable. Aucun renfort ne naît du changement de salle.
5. Escorter les retardataires par le trajet opposé de l'anneau si celui-ci est confirmé. « Ferme derrière eux. Pas entre eux. »
6. Recenser survivants et dégâts selon les faits reçus, garder le secteur atteint isolé et préparer sa réparation.

**Échec/retrait :** la perte du passage peut conduire à un refuge accessible puis à un secours ultérieur. Une défense perdue ne détruit pas les biens de pièces jamais atteintes ; quitter le site conserve menace, positions connues et absences incertaines.

### BASE-04 — Ce que la maison garde

1. À HOME-CM01, accepter un déménagement vers HOME-CM02 seulement si les droits et la route sont acquis ; sinon conserver le domicile actuel.
2. Examiner l'original exposé, identifier son propriétaire et choisir ce qui part, reste ou est confié à un gardien mandaté.
3. Démonter le support, emballer l'objet unique et dégager P1 ; une charge trop large attend un transport admissible.
4. Confirmer le départ au seuil puis parcourir le trajet. Un incident conserve charge et occupants dans leur véritable état.
5. Au nouveau seuil, vérifier droits, place et réception ; activer la nouvelle résidence une fois. Sans destinataire légitime, maintenir le dépôt non réglé.
6. Installer la même mémoire en P2 ou P3 selon son usage, et identifier l'auteur du récit. « Je garde son ouvrage. Je ne prends pas son nom. »

**Échec/retrait :** annulation avant départ suit V149 ; après départ, préserver le transit. Un décès ou une retraite qualifiés ouvrent une procédure de droits distincte, jamais une succession automatique déclenchée par le meuble.

## 11. Présentation et production artistique

Le joueur lit au poste : fonction disponible, limite actuelle, cause observée, personne attendue, moyens manquants et prochaine action. Les inconnues restent visibles comme inconnues. Le plan montre les accès connus et le dernier contrôle ; un stock inaccessible n'est pas affiché comme détruit. La file explique une attente sans révéler des positions ennemies cachées.

Conserver déplacement et interaction natifs. `ClanShipInterior.tsx` possède clavier, pointage, contrôles tactiles et chemin manette ; R3 doit raccorder les nouvelles intentions et vérifier focus, annulation et libération des commandes maintenues. Aucune nouvelle touche n'est annoncée comme déjà disponible. Un dialogue de service ne laisse pas une direction tenue déplacer le chasseur derrière lui. Les avertissements existent en texte et son, sans dépendre d'une couleur ou d'un flash.

À produire : variantes de support sûr/endommagé/réparé, caisse avec identité lisible, place temporaire d'attente et signalétique de détour ; animations situées d'examen, consignation, manutention, montage, essai et évacuation, avec outils et contacts alignés. Réutiliser les rigs autorisés ; les animations de portage/sas voisines gardent leur propriétaire. Les VFX de panne restent localisés, sans nouvelle capacité de capteur. SFX distincts pour défaut, isolement, essai et retour au service ; sous-titres pour les annonces. Captures, orientations, profondeur, collisions, alpha et revue humaine seront nécessaires avant toute validation artistique.

## 12. Douze travaux de production

**Statut de toutes les lignes : à implémenter.** Les acceptations sont futures, pas des résultats de cette passe.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS11-R3-01 | P0 | Fixer hôtes, propriétaires et versions des deux plans | Audit main ; réconciliation #269/#270/#278/#285 | Huit espaces personnels et sept IDs clan conservés ; aucun habitant ou droit inventé. |
| SYS11-R3-02 | P0 | Raccorder accès et enveloppes d'usage aux services | SYS11-R3-01, SYS-03 | Aller, interaction et retour refusent obstacle, mauvaise porte et charge incompatible. |
| SYS11-R3-03 | P0 | Réserver le personnel et calculer la prestation disponible | SYS11-R3-01 ; résidence et roster | Affecté, présent, apte, en soins et déployé restent distincts ; un poste ne fournit pas deux opérateurs. |
| SYS11-R3-04 | P0 | Implémenter les six machines de service | SYS11-R3-02, SYS11-R3-03 | Dégradation conserve les fonctions permises ; contrôle réel requis avant réouverture. |
| SYS11-R3-05 | P0 | Relier stocks, réception et gestes de réparation | SYS11-R3-04 ; V158 et propriétaires d'objets | Débit et effet uniques ; aucun stock en transit, trophée ou pièce historique consommé à tort. |
| SYS11-R3-06 | P1 | Construire accueil et orientation de BASE-01 | SYS11-R3-02 à SYS11-R3-05 ; #285/#278 | Patient reçu une fois, admission sans quartier ; absence de praticien et coque distante respectées. |
| SYS11-R3-07 | P1 | Produire BASE-02 avec atelier limité et essai | SYS11-R3-04, SYS11-R3-05 | Montage interrompu reprenable sans seconde pièce ; essai raté garde le service dégradé. |
| SYS11-R3-08 | P1 | Raccorder incident causal, défense finie et BASE-03 | SYS11-R3-02 à SYS11-R3-05 ; SYS-17 | Alerte reçue, acteurs existants, seuil libre et dégâts localisés ; aucune attaque issue de l'heure civile. |
| SYS11-R3-09 | P1 | Qualifier évacuation et assistance physique | SYS11-R3-06, SYS11-R3-08 ; #270 | Incapacité, portage unique, détour et refuge conservés ; aucune remise depuis un menu. |
| SYS11-R3-10 | P1 | Produire BASE-04 et raccord des droits de transmission | SYS11-R3-05 ; V149, SYS-12/16 | Une résidence active, un original et un propriétaire ; gardien distinct du successeur. |
| SYS11-R3-11 | P2 | Produire présentation, animations et sons admissibles | SYS11-R3-06 à SYS11-R3-10 | Commandes accessibles, causes lisibles, poses et gabarits contrôlés ; statut art séparé. |
| SYS11-R3-12 | P0 | Raccorder persistance et exécuter les douze recettes | SYS11-R3-01 à SYS11-R3-11 | Refus d'écriture, reprise, ancien format et modes qualifiés sur SHA ; reçus jamais rejoués. |

## 13. Recette et limite

[SYS11-SCENARIOS-R3-20261208.json](SYS11-SCENARIOS-R3-20261208.json) contient exactement douze recettes déclaratives, toutes **non exécutées**. Les contrôles de cette rédaction portent sur sources, identifiants, graphes de données et liens. Ils ne prouvent ni un parcours, ni une guérison, ni une évacuation, ni une image livrée. Une tranche deviendra jouable seulement après raccord de ses propriétaires et vérification de ses sorties réelles.

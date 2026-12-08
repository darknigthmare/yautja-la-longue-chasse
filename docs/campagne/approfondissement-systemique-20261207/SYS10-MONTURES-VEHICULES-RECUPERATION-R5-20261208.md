# SYS-10 — Montures, véhicules et récupération · R5

**8 décembre 2026 — conception originale, non implémentée par cette passe.** Ce chapitre approfondit la [fiche SYS-10](10-montures-vehicules-cycle-de-vie.md). Parent documentaire : `a4abe6f8e983165910d9eb31dac3daa72a7742df` ; code audité : `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`, également présent dans l’arbre documentaire. Les quatre profils, douze tâches et douze recettes décrivent une extension du cycle existant. Aucun nouveau moteur, asset, transfert de campagne ou test de jeu n’est livré ici.

## 1. Résultat recherché et frontières

Une monture devient un individu que le joueur rencontre, obtient, prépare, mène, retrouve et confie. Un véhicule devient une coque identifiable, entretenue, chargée, immobilisable et récupérable. Leur sortie possède un début matériel et une fin constatée : être propriétaire ne suffit pas pour partir ; appuyer sur « rentrer » ne prouve pas une arrivée. L’écurie, le garage, le quai et le refuge doivent dire où se trouve réellement ce qui leur appartient.

La progression reste celle de la campagne : permis, rang, preuves de chasse, recrutement et BOND ne sont pas interchangeables. Une réussite de conduite ne remplace ni rite ni trophée. Les 68 missions, L-01 à L-10, les quarante quêtes de biomask et les loyautés gardent leurs conditions. Les transports de clan, compagnons nommés, drones et chiens disposent de leurs propres contrats ; l’identité d’un compagnon éventuellement montable doit être reliée, jamais recopiée. L’annexe historique impose déjà ces distinctions. [S01]

Les quatre profils sont des **usages originaux** de familles présentes : destrier terrestre, fouisseur, Skimmer et porteur utilitaire. Ils ne décrivent pas quatre nouvelles espèces canoniques. Le [catalogue R5](SYS10-PROFILS-R5-20261208.json) expose états, enveloppes, contraintes et preuves ; les [recettes R5](SYS10-SCENARIOS-R5-20261208.json) restent toutes non exécutées. Leur graphe vérifiable ne vaut ni mesure physique, ni traversée jouable, ni validation d’une silhouette.

## 2. Audit : ce qui fonctionne déjà, ce qui manque

| Source réelle | Fonction observée | Limite pour le cycle territorial R5 |
| --- | --- | --- |
| Catalogue et projection [S02] | Cinquante fiches, trente-quatre machines et seize montures ; politiques d’acquisition, modules et statistiques dérivées. | Une fiche n’est pas un individu. Les indices 3, 5, 8 et 19 seulement activent les essais du garage ; aucune généralisation à cinquante engins pilotables. |
| Registre de mobilité [S03] | Prêt de formation, permis, remise séparée du Grav-Sled, achat de moto, remise du Skimmer, convoi et porteur personnel. | Identité principalement par modèle ; pas de registre territorial multi-individus. La récupération clôt une sortie d’aire, sans trajet de remorquage dans un monde ouvert. |
| Conduite et atelier [S04] [S05] [S17] | Charge, énergie, chauffe, chocs, devis et modules ; contrôleur conserve les entrées si écriture refusée. | Unités de scène ; aperçu de devis sans effet comptable. Pas de diagnostic mécanique détaillé, épave ou réception distante. |
| Montures V153 [S06] | Preuves d’approche, recrutement/adoption, BOND, fatigue, injury, réactions, soins et apparence. | La capture sauvage du catalogue n’est pas une capture physique universelle. Ni faim, tempérament individuel complet, ni mortalité de campagne ne doivent être déduits des jauges. |
| Chevauchées V156 [S07] | Départ conditionné, simulation, peur, fatigue, blessures, rapport et gain limité ; registre sauvegardable. | Le pied à terre de sécurité ramène localement au sas ; ce raccourci d’aire n’est pas un secours territorial produit. |
| Expéditions et terrains [S08] [S09] | Approches spécifiques, Razorwing aux falaises, Wyrm sous terre, guide traversant un passage temporaire. | Déplacements et portes appartiennent à leurs circuits ; aucune ouverture automatique dans tous les biomes ou missions. |
| Chasse montée et appelants [S10] [S11] | Choix d’une monture recrutée admissible, monte/charge/descente, refus et retour au poste ; ancrage de selle et hauteur du cavalier. | `HuntCanvas` indique explicitement que `mountV1` n’est pas sérialisé : reprise à pied. La position de campagne abandonnée sur le terrain reste à produire. |
| Admission et quais [S12] [S13] | Admission liée au recrutement et à la fatigue ; amarrage, embarquement du joueur et coque sélectionnée distincts. | Une admission ne transfère pas un animal. Le quai ne certifie ni stalle, ni fret, ni occupants supplémentaires. |

Le vrai raccord d’écriture existe : `GameClient` vérifie notamment présence au comptoir, propriétaire, activité concurrente et sauvegarde ; il persiste les résultats V153 ou V156 dans leurs registres natifs. Il faut étendre ces frontières avec leurs propriétaires, sans introduire un second solde, un second BOND ou une seconde santé. La mémoire de consommation d’événements V153 est bornée à 64 entrées ; elle ne constitue pas un journal infini garantissant toutes les futures opérations territoriales. [S06] [S11]

### Réconciliation des branches voisines

À la tête **#269 `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`**, la sellerie V19 existe réellement : trois matériaux du même clan CL7 ou CL15, BOND 50, comptoir admissible, réduction de deux points de fatigue par exercice V153 réussi. Son reçu est attaché à la monture ; fabrication et inventaire forment une même proposition de sauvegarde. Elle ne modifie ni blessures, ni peur ou panique, ni BOND, ni physique V156. Cette branche non fusionnée ne doit être ni décrite comme main ni redéveloppée en parallèle. Sprites découpés, nouvelles selleries et capture sauvage restent à produire. [S14]

La tête **#287 `98c4ded4426766ce5d55783409084cbf946b7b24`** traite notamment drones, chiens et laisse physique : ces acteurs ne deviennent pas des montures par analogie. **#278 `a094faba08196d32e43c84cd92fbf63af888926f`** sépare secours du joueur, séjour et retour F2 ; la coque personnelle peut rester au SOS. Son voyage ne transporte pas implicitement animal, engin ou fret. Les contrats SYS-02/SYS-18 devront constater leurs réceptions propres. **#270 `1b3e33bdbf5eb41005ea03489dae8cef4325253b`** conserve son archive d’abordage et ses reprises ; aucun de ses corps n’est recruté comme monture par cette passe. Ces frontières proviennent du relevé de branches R5, pas d’une preuve d’intégration commune.

## 3. Identité, obtention et droit d’usage

Chaque futur acteur territorial possède une référence stable reliant modèle, provenance, individu ou coque, propriétaire de campagne et preuve de remise. Le modèle décrit une famille ; l’individu porte son histoire. Comme les registres actuels utilisent souvent l’identifiant du modèle, l’introduction de plusieurs individus identiques exige une migration explicite : aucune modification silencieuse de la signification de `mount.id` ou `OwnedMobility.id`.

Le dossier distingue **propriété**, **droit d’usage**, **garde**, **affectation**, **aptitude** et **position**. Le porteur prêté reste au clan ; le joueur peut le conduire uniquement pour l’opération admise. Un animal confié à un soigneur garde son propriétaire, perd provisoirement sa disponibilité et occupe une place réelle. Un engin saisi n’appartient pas immédiatement au vainqueur : contestation et nouvelle attribution demandent leur preuve. Aucun recrutement ne naît du simple achat d’une selle.

Les voies natives sont préservées. Le Kha’Rha requiert ses épreuves ; l’adoption ajoute un devis de 180 Marques et ne fournit aucun BOND initial. Le Wyrm suit son approche en quatre postes, avec mère vivante, couveuse, entraînement et constat ; ce parcours n’est pas un calendrier d’élevage mesuré. Le Skimmer dépend des preuves de la chasse `desert-sandmaw` et des mandibules. Le porteur personnel dépend de l’agrandissement à 120 Marques ; le prêt du convoi possède une autre condition et un autre propriétaire. [S03] [S06] [S08]

La nouvelle capture sauvage demandera rencontre, approche, interruption possible, contention compatible et remise au responsable. Le récit « animal capturé » ne remplacera pas les gestes. Une voie annulée avant obtention ferme son dossier sans animal, matériel gratuit ni remboursement d’une dépense qui n’a jamais eu lieu. Une acquisition réussie conserve les coûts réellement acquittés, les droits limités et l’état à réception.

## 4. Données pertinentes et mesures préalables

| Donnée | Traitement R5 | Provenance et unité |
| --- | --- | --- |
| BOND, fatigue, injury | Garder les champs natifs ; santé biologique détaillée à raccorder sans doublon. | Points V153 ; BOND 0–100, gain plafonné à 5 par séance valide. [S06] |
| Aptitude à monter | Reprendre les refus existants, puis ajouter les contraintes physiques qualifiées. | BOND minimal 50 ; refus à fatigue 80 ou injury 50. Ce sont des règles de jeu. [S07] |
| Tempérament, peur, faim | Réactions déjà présentes ; traits individuels et besoins supplémentaires à concevoir avec SYS-13. | Déclencheurs qualitatifs ; aucun score universel inventé pour remplir une fiche. [S06] |
| Énergie, chauffe, état mécanique | Conserver les jauges du circuit ; qualifier ensuite chaque énergie et avarie hors circuit. | Points, points/s et état 0–100 ; aucune conversion arbitraire en litres. [S04] [S17] |
| Vitesse, accélération, rotation | Afficher les unités natives et mesurer la conduite complète avant conversion. | u/s, u/s², rad/s ; aucune valeur présentée comme performance canonique. [S02] [S17] |
| Charge et occupants | Distinguer limite simulée, masse physique qualifiée, sièges et volume utile. | kg de simulation ; les circuits déplacent notamment 25 ou 75 kg. [S04] |
| Gabarit, appuis, rayons | Mesurer assemblage complet, en mouvement et sous charge. | m, kg, N selon la grandeur ; valeur inconnue conservée à `null`. |

Les dimensions du catalogue sont des intentions : Kha’Rha 2,8 m au garrot et 5,1 m de long ; Wyrm 1,6 m de diamètre et 9 m de long ; Skimmer 5,4 × 2,4 × 1,1 m ; porteur 3,4 × 1,8 × 0,9 m. Elles ne prouvent ni collision, ni rayon de virage, ni porte franchissable. Le Skimmer possède une proposition de passager compact ; elle n’autorise pas automatiquement un Yautja équipé. [S15]

Les paramètres chiffrés du JSON sont bornés et marqués `proposed-untested`. Lorsqu’ils reprennent une constante native, leur justification l’indique ; cela n’affirme pas que le parcours R5 a été testé. Toute grandeur non qualifiée conserve valeur, minimum et maximum nuls avec `to-measure`. Une machine reçoit des champs mécaniques ; un animal n’obtient pas une consommation de noyau par souci de symétrie.

Le guide Level Design impose de mesurer mouvement et corps avant géométrie. Pour chaque famille : vitesse chargée, freinage, encombrement au virage, saut éventuellement admis, pente, sortie après chute et possibilités de recul. Le blocage est ensuite testé avec armure, arme, selle, sangles et charge. Une route graphique atteignable ne remplace jamais cette qualification. [S16]

## 5. Sellerie, locomotion et art modulaire

La selle doit porter le cavalier : bassin au siège, mains aux prises disponibles, jambes autour d’un volume réel, pieds sur appuis et armes dégagées. L’ensemble se contrôle en attente, montée, descente, virage, accélération, arrêt et désarçonnement. Le code de chasse calcule déjà pose et supplément de hauteur depuis ses ancrages ; il reste à qualifier les silhouettes complètes et leurs collisions pour chaque montage. [S10]

Un passage refusé reste refusé même si diminuer le sprite permettrait de le dessiner. Le joueur peut descendre, déposer une charge compatible, emprunter une autre route ou abandonner l’opération avec conséquences connues. Une monture large ne suit pas le joueur dans une fente ; un Wyrm ne fore pas une roche dure ; un véhicule ne traverse pas une porte avec sa cargaison invisible. Les objets déposés conservent leur position et leur propriétaire.

La sellerie V19 constitue le point de raccord des recettes, matériaux et reçus. R5 lui demande ensuite des compatibilités mesurées et des variantes produites, sans multiplier ses bonus ni créer un autre inventaire de selles. Une apparence colorée demeure distincte d’une pièce équipée. Les baisses de fatigue natives s’appliquent seulement à leur domaine ; elles ne rendent ni charge ni blessure négligeables. [S14]

**À produire pour l’objectif visuel 1:1** : corps latéral complet, membres séparés, mâchoire, queue ou segments, panneaux dorsaux, étriers, boucles, sangles, attaches et sacoches ; vues arrière et avant utiles ; pivots et masques d’occlusion cohérents ; états abîmés et équipements détachés. Les machines demandent coque, train ou sustentation, voiles, pinces, coffre et ancrages mobiles. Chaque assemblage doit partager la même échelle avec le cavalier. « 1:1 » désigne la fidélité à une référence identifiée et validée humainement ; les créations originales restent identifiées comme telles. Aucun asset manquant n’est déclaré terminé. [S01] [S14]

## 6. Sortie, stationnement et transport

Le départ valide d’abord position et identité, puis droit, aptitude, gabarit, route et ressources. Le coût affiché sépare acquisition déjà réglée, préparation, soins ou réparation, énergie, manutention, passage et éventuelle récupération. Une réserve payée n’est consommée qu’à son événement prévu. Un tunnel temporaire ou une porte exigeant un consommable garde son compte de passages ; la première ouverture ne crée pas une permission éternelle.

La charge comprend cavalier ou pilote, équipements, selle, fret et fixations. Le nombre de sièges n’est ni le nombre d’objets ni une masse libre. Chaque original chargé est retiré de la disponibilité de sa source après prise en charge ; une caisse de trophées garde son propriétaire et sa provenance. Un blessé humain demande place, soins et accès spécifiques ; une bête demande contention, ventilation et accueil adaptés. Les 75 kg du convoi natif ne prouvent aucun de ces usages. [S04]

Le transport vérifie la chaîne entière : trajet jusqu’au quai, rampe, ouverture, courbure, hauteur, plancher, arrimage, accès du soigneur, sortie et destination. Il réserve une capacité technique compatible sans inventer un habitant ou une stalle nominative pour un animal inconnu. L’accueil nominatif peut être accepté avant départ ; la réception effective attend l’arrivée et le débarquement. La réservation échoue proprement si l’accès matériel est impossible. Le propriétaire du navire ne devient pas propriétaire de ce qu’il transporte.

Une fois stationné sur une planète, l’engin ou l’animal y reste. L’écran du garage peut afficher sa dernière position confirmée, son gardien et les moyens de retour ; il ne propose pas de sortie locale d’un acteur absent. Si la position exacte n’est plus connue, la carte affiche la dernière observation et l’incertitude, pas des coordonnées secrètes. La réception au garage exige le retour physique et son accusé ; elle conserve fatigue, usure et ressources restantes.

Le suivi hors champ appartient à des pas de simulation qualifiés, pas au temps civil écoulé depuis la fermeture. Une réservation n’est pas une arrivée ; une durée prévue n’achève pas un trajet sans preuve. Les contrats de [chronologie R4](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md), de [services R3](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) et d’[économie R3](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) gardent leurs propriétaires.

## 7. Incident, secours et fin du cycle

**Animal :** la peur peut produire refus, fuite ou chute selon le déclencheur et la règle de mode. Le cavalier et l’animal possèdent désormais deux positions, deux aptitudes et deux besoins d’aide. Le rappel ne commande pas une téléportation : le signal doit être perçu, l’animal disposé à répondre et un chemin admissible disponible. Sinon, le joueur piste, contourne, rassure ou fait intervenir un soigneur. Un BOND élevé n’annule ni obstacle, ni fatigue, ni douleur.

Les soins distinguent stabilisation, repos, traitement et contrôle d’aptitude. Dans V153, le devis dépend déjà de injury et fatigue ; il ne donne pas de BOND. La future faim et le tempérament individuel ne pourront être ajoutés sans ressource, temps pertinent et conséquences vérifiables. L’absence de nourriture pendant un menu fermé ne doit pas produire un décès improvisé. Une bête soignée mais incapable de porter peut revenir en main ou sur transport adapté. [S06]

**Machine :** panne d’énergie, surchauffe, pièce endommagée, fixation rompue et coque irréparable exigent des réponses différentes. Réparer ne recharge pas ; recharger ne restaure pas l’intégrité. L’atelier natif respecte déjà cette séparation. Le remorquage territorial devra choisir un tracteur, un attelage, une charge et une route qualifiés. Le tarif natif de récupération d’aire, plafonné à 120 Marques, reste une dette de ce circuit ; il n’évalue ni distance métrique ni sauvetage orbital. [S03]

Si le secours ne peut commencer, la réservation peut être libérée conformément au contrat. S’il est interrompu, la coque demeure au lieu atteint ; pièces utilisées, déplacement effectué et facture confirmée ne sont pas annulés magiquement. Un engin amené au garage arrive endommagé. Après réparation, le départ revalide énergie, pilote présent, droits, charge, arrimage et route ; une pièce neuve ne fournit aucun de ces prérequis. Une épave possède diagnostic, localisation, droits sur les pièces et traitement des originaux embarqués ; l’explosion visuelle ne supprime pas automatiquement leur comptabilité.

**Politique de mode :** entraînement, instance et campagne doivent annoncer leurs conséquences avant engagement. Aucun injury égal à 100 ne devient une mort si le contrat natif n’en définit pas. Une mort persistante exige une règle autorisée, une preuve et l’archivage de l’individu ; le corps et son équipement demandent leur récupération. Retraite, absence, captivité et décès sont distincts. La retraite ferme le déploiement mais conserve l’être vivant et son lieu d’accueil ; l’option visuelle de violence ne décide pas la létalité. Le raccord suit les [politiques corporelles R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md).

## 8. Reçus et reprises sans duplication

Une commande transporte propriétaire, identité concernée, version, révision attendue, opération et preuve de présence. Le devis est recalculé au moment de confirmer. Une mauvaise identité, révision périmée, version future ou archive invalide refuse la mutation en conservant les données. Les futurs reçus de transport précisent source, destination, charge, droit, dépenses confirmées et état de réception ; ils prolongent les archives natives, sans nouveau registre concurrent de propriété.

Le transfert suit le protocole commun R1 : réserver à la source ; prouver la prise en charge ; écrire effet et reçu ensemble chez le destinataire ; accuser réception ; fermer la source de manière idempotente. Des propriétaires distincts ne deviennent pas une transaction globale fictive. Si la destination a accepté mais que l’accusé manque, l’original reste indisponible chez la source. Un retour ultérieur constitue un nouveau transfert, jamais l’effacement d’une livraison.

Les contrôleurs `MobilityDriveController` et `MountRideControllerV156` conservent déjà les entrées et bloquent leur avance lorsque l’écriture n’est pas confirmée ; une reprise ne doit pas recalculer arbitrairement l’opération sur une révision nouvelle. Cette garantie concerne ces deux contrôleurs, sans être attribuée au montage général GameClient/HuntCanvas. R5 applique la même discipline aux départs, stationnements, soins, remorquages et réceptions. Le message indique ce qui attend confirmation et garde l’état matériel atteint. Il ne propose pas une nouvelle monture ou un nouvel engin comme solution à une archive incompatible. [S05] [S07] [S11]

## 9. Quatre parcours originaux en six phases

### MOB-R5-A — La trace sous les roches

1. **Préparer.** Un Kha’Rha recruté et apte reçoit un paquetage pesé ; le joueur choisit une piste possédant refuge et retour accessibles.
2. **Partir.** Le départ confirme l’individu, sa selle et la position ; la stalle ne conserve qu’une réservation de retour.
3. **Subir.** Une alerte provoque chute et fuite ; blessures du cavalier et de l’animal sont constatées séparément.
4. **Retrouver.** Les traces mènent sous un surplomb. Le rappel échoue si le passage est fermé ; le joueur rejoint et apaise la bête.
5. **Ramener.** L’animal blessé revient en main ou reçoit un transport adapté ; l’abandon provisoire conserve son lieu et son besoin d’aide.
6. **Recevoir.** Le soigneur accueille le même individu, facture le service admis et conserve les soins restants ; aucune récompense de BOND pour la seule récupération.

### MOB-R5-B — Le passage qui se referme

1. **Préparer.** Wyrm recruté, guide identifié et harnais contrôlé ; la sortie du tunnel doit accepter leurs corps respectifs.
2. **Rejoindre.** Le cavalier mène la monture jusqu’au sol meuble ; la roche dure interdit le raccourci.
3. **Ouvrir.** Une émergence réelle crée l’ouverture temporaire ; le guide attend encore à l’entrée.
4. **Interrompre.** Le signal arrive trop tard : dans le circuit natif, le guide revient à l’entrée lorsque le passage se referme. Aucun succès enregistré.
5. **Reprendre.** Le joueur creuse à nouveau en assumant fatigue et durée, puis fait traverser le guide ; la monture n’obtient aucun passager supplémentaire.
6. **Clore.** Le refuge reçoit séparément guide et monture ; le crédit éventuel suit uniquement le parcours natif réellement achevé.

### MOB-R5-C — La voile et la panne

1. **Obtenir.** La remise du Skimmer est confirmée sur les preuves natives ; charge et occupants admissibles sont préparés.
2. **Sortir.** La piste des dunes conserve son vent et ses limites ; l’objectif territorial reste un raccord à produire.
3. **Immobiliser.** Une avarie distincte de la batterie oblige à stationner. Le joueur peut rejoindre le refuge à pied ; le garage indique la coque absente.
4. **Diagnostiquer.** Le technicien inspecte la pièce et le trajet de secours ; le paiement accepte un devis précis sans réparer avant intervention.
5. **Récupérer.** Attelage et route compatibles déplacent la coque ; une interruption conserve la position atteinte et les dépenses acquises.
6. **Réceptionner.** Le garage constate arrivée, état et charge. Réparation, recharge et prochain départ demandent leurs opérations propres.

### MOB-R5-D — Le coffre qui attend sa réception

1. **Attribuer.** Le clan prête son porteur pour un convoi ; la propriété demeure au clan, même si le joueur possède déjà un autre modèle.
2. **Charger.** Le coffre original et ses droits sont vérifiés ; poids, pinces et itinéraire sont qualifiés avant retrait de la disponibilité source.
3. **Acheminer.** Une porte trop étroite impose le détour prévu ; réduire visuellement le coffre est interdit.
4. **Suspendre.** Le destinataire reçoit la charge, puis l’accusé échoue. Le coffre source reste réservé et la gratification attend sa condition native.
5. **Réconcilier.** L’état `receipt-ack-pending` garde le coffre reçu à destination ; le même accusé est reconnu sans second coffre, second paiement ni nouveau voyage fictif.
6. **Restituer.** L’état `returning` suit le retour physique du porteur au clan ; une panne conserve sa position. La réception de l’engin clôt le prêt ; le coffre reste à sa destination réelle.

## 10. Douze tâches de production

Toutes sont à réaliser après choix des révisions d’intégration. Les dépendances locales suivent l’ordre des identifiants ; les références R3/R4 sont des tâches existantes, sans réécriture rétroactive.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS10-R5-01 | P0 | Fixer propriétaires, identités et frontières des branches | Aucune | Catalogue, individus, sellerie V19, chiens et voyages possèdent des autorités distinctes. |
| SYS10-R5-02 | P0 | Étendre provenance, droits et acquisition sans doubler les registres | SYS10-R5-01 | Prêt, recrutement, adoption et propriété conservent leurs preuves et coûts natifs. |
| SYS10-R5-03 | P0 | Raccorder position territoriale et disponibilité exclusive | SYS10-R5-02 | Acteur laissé sur place absent du garage ; migration refuse une identité ambiguë. |
| SYS10-R5-04 | P0 | Mesurer cavalier, selle, monture, coque et passages | SYS10-R5-03 | Gabarits chargés et manœuvres testés ; inconnues affichées à mesurer, aucun sprite réduit. |
| SYS10-R5-05 | P0 | Raccorder peur, soin, aptitude et rappel physique | SYS10-R5-03, SYS13-R2-04 | Animal rejoint par trajet admissible ; BOND sans guérison ni téléportation. |
| SYS10-R5-06 | P1 | Construire charge, places et arrimage par usage | SYS10-R5-04, SYS10-R5-05 | Fret, pilote, passager et animal ont capacités et fixations distinctes. |
| SYS10-R5-07 | P0 | Préserver devis, reçus et reprise entre propriétaires | SYS10-R5-02 | Refus ou accusé perdu sans double dépense ni original disponible deux fois. |
| SYS10-R5-08 | P1 | Produire stationnement, transport et réception physique | SYS10-R5-03, SYS10-R5-06, SYS10-R5-07 | Le même acteur traverse rampe et porte puis est reçu ; capacité seule sans arrivée. |
| SYS10-R5-09 | P1 | Produire chute, panne, récupération, remorquage et épave | SYS10-R5-05, SYS10-R5-08, SYS07-R3-05 | Deux corps après chute ; reprise au lieu réel ; garage sans réparation gratuite. |
| SYS10-R5-10 | P0 | Qualifier migrations, retraite et mort selon mode | SYS10-R5-07, SYS10-R5-09, SYS16-R4-06 | Archives anciennes conservées ; retraite vivante, absence et décès non confondus. |
| SYS10-R5-11 | P2 | Produire assemblages 1:1 et les quatre scènes | SYS10-R5-04, SYS10-R5-06, SYS10-R5-09 | Contacts, pivots, chargement, refus et retours lisibles ; revue humaine distincte. |
| SYS10-R5-12 | P2 | Jouer les douze recettes sur les raccords produits | SYS10-R5-10, SYS10-R5-11 | SHA, sauvegardes, captures et limites consignés ; aucune réussite déduite des JSON. |

## 11. Vérification et sources

La vérification de cette passe porte sur schémas, douze identifiants de tâches, douze recettes, quatre profils, références de source et graphes d’états. Aucun scénario n’a été exécuté ; aucun chiffre inconnu n’a été mesuré. Les futures vérifications doivent distinguer écritures, parcours, art, accessibilité et performance, et garder les résultats négatifs. Pour les deux commandes de récupération déjà présentes, le contrôle essentiel consiste à empêcher qu’un raccourci local soit annoncé comme un transport territorial fini.

Les guides Save Systems et RPG déjà appliqués dans les passes précédentes restent les règles de reprise et de progression. Le [contrat R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md), les [services R3](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) et les [profils écologiques R2](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) fixent les autres frontières. Les sources suivantes sont le code et les documents effectivement confrontés ; un symbole présent n’est pas une preuve de qualité visuelle ou de compatibilité physique.

[S01]: ../mobilite/README.md
[S02]: ../../../app/game/systems/mobility/catalogue.ts
[S03]: ../../../app/game/systems/mobility/ledger.ts
[S04]: ../../../app/game/systems/mobility/course.ts
[S05]: ../../../app/game/systems/mobility/controller.ts
[S06]: ../../../app/game/systems/mobility/mountsV153.ts
[S07]: ../../../app/game/systems/mobility/mountRidingV156.ts
[S08]: ../../../app/game/systems/mobility/mountExpeditionsXVII.ts
[S09]: ../../../app/game/systems/mobility/mountTerrainXVIII.ts
[S10]: ../../../app/game/systems/homeworldHuntMountV1.ts
[S11]: ../../../app/game/GameClient.tsx
[S12]: ../../../app/game/systems/w3S10MountAdmission.ts
[S13]: ../../../app/game/systems/clanShipDocking.ts
[S14]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/sellerie-montures-v19.md
[S15]: ../mobilite/catalogue/
[S16]: https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md
[S17]: ../../../app/game/systems/mobility/workshop.ts

Compléments d’audit : [unités et aperçu d’atelier](../../../app/game/systems/mobility/workshop.ts), [approches V153](../../../app/game/systems/mobility/mountExpeditionsV153.ts), [état non sérialisé et dessin de chasse](../../../app/game/HuntCanvas.tsx), [terrains XVIII](../mobilite/MONTURES_TERRAINS_XVIII.md), [escorte XIX](../mobilite/MONTURES_ESCORTE_XIX.md), [réducteur de sellerie V19 à la tête inspectée](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/app/game/systems/mountSaddleForgeV19.ts).

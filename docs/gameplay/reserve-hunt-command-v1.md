# Mondes Réserve — commandement et préparation des chasses V1

**Date :** 8 décembre 2026.
**Branche de travail :** `feat/reserve-hunt-preparation-20261208`.
**Base inspectée :** `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c`.
**Statut documentaire :** contrat de conception et registre de vérification. La section « État vérifié » distingue les éléments effectivement inspectés des objectifs du chantier. Une exigence écrite dans ce document ne constitue pas une attestation de livraison.

**Suite livrée le même jour :** les nouveaux départs de la console utilisent désormais les [territoires hybrides V2](reserve-hunt-hybrid-v2.md) : quatre réserves, vingt-huit secteurs reliés, exploration isométrique, traverses latérales et combat en profondeur. Les descriptions et preuves V1 ci-dessous restent l'historique du premier jalon et le contrat des anciennes sorties déjà engagées. Le registre, le marché, le manifeste et les conséquences de campagne restent communs aux deux moteurs.

## 1. Intention

Après avoir acquis le droit de gérer un monde Réserve, le joueur prépare une véritable chasse depuis son poste de commandement : choisir le territoire, affecter des captifs déjà possédés, embarquer ses auxiliaires disponibles, établir les équipements et les règles, puis vérifier un manifeste avant l'insertion. Chaque sélection doit changer les acteurs ou les conditions de la sortie jouable et son bilan persistant.

La direction artistique recherchée est une interface de jeu plein écran, lisible et diégétique : projection tactique de la planète, métal sombre, ambre et rouge des alertes, glyphes Yautja décoratifs accompagnés de libellés compréhensibles, portraits et silhouettes tirés des ressources identifiées du jeu. Le joueur doit percevoir un poste d'intendance et de chasse appartenant à son clan.

**La fidélité demandée porte sur l'univers, les silhouettes, les objets documentés et leurs usages.** Aucun menu de gestion complet de ce type n'est montré dans *Predators*. Sa composition, ses coûts, ses capacités et ses commandes sont une création du jeu ; ils ne peuvent pas recevoir une certification « copie 1:1 du film ».

## 2. Contrat visé

### 2.1 Déblocage et continuité

La gestion des réserves exige simultanément :

- le rang **Elite** ou supérieur ;
- l'accès narratif **`reserve-hunt`** reconnu par la campagne ;
- une coque personnelle acquise et utilisable pour la sortie ;
- l'absence d'une situation de campagne empêchant ce départ.

Cette gestion est distincte du mode historique `GameReserveV66`, dont l'accès et les sorties doivent rester compatibles. Pouvoir explorer une réserve ou ouvrir un mode avec avertissement de spoilers ne constitue pas une preuve d'autorisation de gérer des captifs. Les conditions doivent être évaluées dans les transitions métier autant que dans l'affichage du bouton.

Une campagne ancienne sans données `reserveHuntV1` possède initialement un registre vide. Les autres progrès, équipements, visites et expéditions restent conservés. Une indisponibilité temporaire de la coque doit expliquer le blocage sans effacer le brouillon de chasse.

### 2.2 Les six étapes de préparation

Le panneau adopte six intitulés : **Monde / Stase / Escouade / Équipement / Insertion / Briefing**. Les responsabilités de chaque étape sont précisées ci-dessous ; le parcours effectif doit être inspecté lors de la revue finale.

| Étape | Décision du joueur | Informations nécessaires | Effet attendu |
| --- | --- | --- | --- |
| 1. Monde | Choisir le territoire et sa zone exploitable. | Identité, biome, conditions, points d'insertion, capacité et menaces connues. | Le monde retenu définit le terrain et les destinations possibles de la sortie. |
| 2. Stase | Sélectionner des individus du registre ; consulter le marché ou préparer une capture de faune locale. | Espèce, provenance, armement d'origine, danger, état, disponibilité, occupation de soute. | Les captifs déployés sont réellement possédés ; une proie locale n'entre en stase qu'après capture et retour. |
| 3. Escouade | Partir seul ou embarquer des acolytes, compagnons, un chien et une monture possédés. | Disponibilité, état de santé, rôle, place de transport, insertion compatible. | Les auxiliaires retenus deviennent des acteurs de la sortie. |
| 4. Équipement | Régler séparément le matériel du chasseur et celui des proies. | Restrictions, arsenal autorisé, conséquences tactiques. | Les commandes et capacités effectivement disponibles suivent le contrat. |
| 5. Insertion | Choisir doctrine, avance des proies et point de déploiement. | Répartition, séquence de largage, sécurité matérielle, effets sur la chasse. | La simulation applique les délais et placements décidés. |
| 6. Briefing | Examiner le manifeste puis lancer la chasse. | Tous les acteurs, dépenses, charge, avertissements et obstacles au départ. | Une seule transition réserve les ressources et crée la sortie. |

Le brouillon reste modifiable tant que le départ n'a pas été validé. Passer d'une étape à l'autre n'achète rien, ne consomme aucun captif et n'abandonne pas une sortie active. Les erreurs sont affichées à proximité de la sélection responsable et récapitulées dans le manifeste.

Les quatre réserves originales du catalogue du jeu ne doivent pas être renommées comme des lieux officiels sans source. Leurs biomes et paramètres demeurent des créations originales, même lorsque leur usage s'inspire de la planète de *Predators*.

### 2.3 Lisibilité et commandes

L'écran principal privilégie le territoire et la préparation en cours. Les informations permanentes sont le nom de la réserve, le statut de la sortie, le coût de départ et la charge totale. La fiche de la sélection montre les détails utiles au choix sans transformer l'écran en tableur.

Le parcours clavier doit permettre d'atteindre chaque étape, fiche, réglage et validation, avec focus visible. Les états sélectionné, verrouillé, blessé, indisponible et prêt ne reposent pas seulement sur une couleur. Les animations de projection ne doivent pas bloquer la navigation ; le mouvement réduit doit conserver le même contenu. À petite largeur, les panneaux se réorganisent sans recouvrir le manifeste ni la commande de retour.

Une fonction manette, une voix Yautja, des transitions de caméra ou une cinématique de largage ne seront annoncées que lorsqu'elles auront été intégrées et parcourues. Leur présence dans la direction artistique ne prouve pas leur disponibilité.

## 3. Registre individuel des captifs

### 3.1 Origine réelle

Chaque captif représente un individu persistant avec un identifiant unique. Il provient d'une acquisition effectivement enregistrée ou d'une capture non létale confirmée par une sortie compatible. Il ne provient jamais du simple choix d'un nom dans un catalogue.

Le registre doit permettre de retrouver au minimum : espèce ou archétype, nom ou désignation, origine de l'acquisition, événement source, armement d'origine, état vital et de stase, dernière affectation et état de disponibilité. Les valeurs d'équilibrage restent propres au jeu ; une menace de niveau élevé n'établit aucune supériorité biologique universelle.

| Groupe | Profils utilisables | Particularités de conception |
| --- | --- | --- |
| Humains | Combattants adultes, soldats, mercenaires et autres adversaires compétents réellement obtenus. | Coordination, armes à distance, fuite, récupération d'équipement et contre-attaque. |
| Extraterrestres | Espèces identifiées dans le catalogue et créatures originales explicitement signalées. | Locomotion, gabarit, danger naturel et conditions de confinement propres à l'espèce. |
| Yautja ennemis | Rivaux ou adversaires dont le statut hostile a été établi par le jeu. | Capacités et matériel propres ; un Yautja allié ne peut pas être reclassé en proie par la sélection. |

Un personnage nommé mort dans sa continuité ne devient pas automatiquement disponible. Si un adversaire original reprend un équipement ou une appartenance de clan connus, sa fiche l'identifie comme tel.

### 3.2 États et exclusions

Les étapes conceptuelles sont : vivant et capturé, stabilisé, en stase, affecté à un manifeste, déployé, puis recapturé, tué ou échappé. Le stockage effectif peut employer un nombre d'états différent, mais ne doit pas confondre ces situations.

Un captif ne peut pas être sélectionné deux fois. Un individu déployé, perdu, mort ou indisponible ne peut pas participer simultanément à une autre sortie. Les états incompatibles restent visibles dans les archives quand cela est utile, mais pas dans la liste des candidats prêts au départ.

**Interdiction de migration implicite depuis V66 :** dans `app/game/systems/gameReserveV66.ts`, `secured` ne représente pas un prisonnier vivant. L'état est associé à un combattant `down`, à zéro point de vie, et à une prise de trophée. Aucun de ces enregistrements ne doit alimenter le registre de stase. Les totaux historiques conservent leur signification.

### 3.3 Capture non létale

La capture doit résulter d'actions de jeu sur une cible encore vivante : incapacité non létale, approche, sécurisation et retour compatibles. Une cible tuée n'est pas réanimée par l'action de capture. La portée, le danger et le délai éventuel doivent être appliqués par la simulation, pas seulement dessinés dans l'interface.

Une capture réussie conserve une trace d'origine qui empêche de créditer plusieurs captifs pour le même événement. L'enregistrement de fin de sortie doit mettre à jour le registre une seule fois. La capture depuis les autres modes de jeu reste un raccordement distinct : l'existence d'une capture dans la sortie Réserve ne prouve pas sa disponibilité dans le Homeworld, l'abordage ou toutes les chasses de campagne.

Le raccordement V1 ajoute le choix `source: 'wild'` : une expédition vise un adulte de la faune déjà au sol dans le secteur sélectionné. Il faut l'immobiliser réellement, le sécuriser et revenir. Le registre n'est crédité qu'au règlement de ce retour. Son identité est liée à l'expédition et sa provenance indique une capture, distincte d'un achat. Ce parcours constitue l'acquisition initiale par capture de V1 ; il ne remplace pas un futur raccordement de toutes les prises vivantes des autres modes.

### 3.4 Marché des caissons

Le marché spécialisé est une adaptation de gameplay construite autour des moyens de stase attestés dans les comics. Il propose des lots ou individus déterminés et affiche ce qui est acheté : occupant, provenance connue, état, coût, place et éventuelles restrictions.

L'achat est une transaction : vérifier accès, fonds, stock et capacité, puis débiter et enregistrer ensemble. Cliquer deux fois ne doit pas produire deux exemplaires du même lot. Un achat impossible explique son motif sans débiter les ressources. Aucun rafraîchissement du panneau ne doit renouveler gratuitement un stock limité.

Les montants, monnaies, renouvellements et capacités réellement retenus restent dans le catalogue de production. Une variante de marché clandestin peut avoir une incidence de réputation propre au jeu ; elle ne constitue pas une règle universelle attestée de la civilisation Yautja.

Le marché V1 fonctionne par convois finis de dix offres. L'appel explicite du convoi suivant devient disponible après une chasse archivée ou le transfert de tout le stock courant. Cet appel ne réalise aucun achat. Le numéro de convoi fait partie des identités : un nouvel occupant d'un même profil ne ressuscite pas l'ancien individu mort ou évadé. Un indicatif individuel visible permet de distinguer les profils répétés.

## 4. Compagnons, acolytes, chiens et montures

### 4.1 Propriété et disponibilité

La préparation réutilise les possessions et recrutements de campagne. Un portrait présent dans la liste ne vaut pas recrutement. Les personnages indisponibles, déjà engagés ailleurs, blessés ou interdits sur ce contrat ne peuvent pas être embarqués silencieusement.

Les rôles ont des effets perceptibles : un acolyte participe selon son comportement de combat ; un chien peut rabattre ou poursuivre ; un compagnon de soutien agit dans son domaine ; une monture porte un cavalier ou facilite le déplacement selon les fonctions réellement disponibles. Un simple bonus chiffré ne doit pas être décrit comme un compagnon physiquement présent.

Le contrat prévoit un groupe d'alliés, un chien et une monture distincts. Les limites exactes dépendent du moteur et de la soute. Une chasse annoncée « solo » doit rester sans assistance active. Les conditions du contrat doivent indiquer si un drone de reconnaissance ou une monture sont comptés comme assistance.

### 4.2 Soins et retour

Les blessures et disponibilités après retour doivent être cohérentes avec le bilan. Les soins ont un coût et un effet explicites, sans perte irréversible arbitraire d'un compagnon lors d'un échec technique. Les règles de mortalité permanente, si un mode les autorise, nécessitent une règle de campagne explicite ; elles ne sont pas déduites du caractère brutal de l'univers.

Un départ puis un abandon doivent libérer les affectations selon le résultat enregistré. Le joueur doit savoir qui est rentré, qui nécessite des soins et qui reste à récupérer. Une unité uniquement affichée sur l'écran de préparation ne peut pas apparaître blessée par une simulation à laquelle elle n'a pas participé.

## 5. Équipement et doctrines

### 5.1 Deux décisions d'armement indépendantes

| Paramètre de contrat | Valeurs prévues | Sens |
| --- | --- | --- |
| Équipement du chasseur | `standard`, `blades`, `unarmed` | Paquetage personnel, lames seules ou absence d'armes, d'armure, de masque et d'appareils. |
| Armement des proies | `original`, `disarmed` | Armement d'origine opérationnel ou armement neutralisé ; capacités anatomiques conservées. |

Le libellé de V1 est **« Armement neutralisé »** : les charges, mécanismes ou munitions des armes portées sont neutralisés pour cette sortie. Ce réglage empêche réellement les attaques équipées des proies humaines ou Yautja. Il ne retire pas les capacités anatomiques d'une créature, ses griffes ou sa force. Les atlas V7 des proies comportent leur arme dans le dessin ; V1 conserve donc cette silhouette et ne promet pas un retrait visuel du fusil. Une future variante sans arme exigerait des planches dédiées.

Les restrictions visuelles du chasseur sont distinctes : le mode sans équipement retire effectivement les couches d'armes, d'armure, de biomasque, de gantelet et de gadgets du rig. Le mode lames seules conserve le corps et les lames de poignet, avec leur logement, sans ces autres couches. Les vêtements et ornements de l'apparence ne constituent pas une nouvelle armure. Une restriction aux lames doit aussi empêcher les tirs ou gadgets incompatibles dans la simulation.

Le défi sans armes ne doit pas effacer l'inventaire général de campagne : le contrat définit ce qui est emporté ou autorisé pour cette sortie. Les ressources et consommables ne sont dépensés qu'à l'événement prévu par la règle. L'écran récapitulatif nomme précisément les restrictions appliquées.

### 5.2 Politique de clan

| Doctrine prévue | Intention de conception | Limite de l'affirmation lore |
| --- | --- | --- |
| `clan` | Chasse encadrée par le clan du joueur, sélection de proies capables de se défendre et restrictions annoncées. | Le détail de cette règle et ses pénalités est créé pour le jeu. |
| `war` | Engagement contre des adversaires hostiles, avec conditions de guerre définies par le contrat. | Un ennemi Yautja n'est pas automatiquement Bad Blood ; son statut vient du récit. |
| `rogue` | Réserve brutale ou pratiques déviantes, avec conséquences de clan prévues par le jeu. | Ne pas assimiler toute une morphologie ou toute la culture Yautja à cette doctrine. |

Le film et les propos de Robert Rodriguez distinguent les pratiques des Super Predators de celles du classique. On ne doit donc pas présenter une même règle d'honneur comme universelle. Les effets sur réputation ou récompense restent annoncés dans le manifeste et calculés à partir d'actions prouvées.

Une pénalité d'honneur ne remplace pas un verrou de cohérence : un allié ne devient pas un captif achetable et un mort ne redevient pas vivant, même dans une doctrine brutale.

## 6. Transport, parachutage et séquence de lancement

### 6.1 Budget de transport

La charge totale tient compte des individus et dispositifs effectivement embarqués. Les places de stase, volumes de créatures et besoins d'une monture ne sont pas assimilés arbitrairement à un siège humain. L'interface affiche la charge actuelle, la limite de la coque et les éléments qui la consomment.

Le lancement vérifie de nouveau le manifeste complet. Modifier un équipement, une monture ou le monde peut invalider une préparation auparavant prête. Le message indique l'élément à retirer ou le moyen de transport nécessaire.

### 6.2 Insertion adaptée au sujet

| Sujet | Insertion visée | Provenance |
| --- | --- | --- |
| Humain équipé | Parachute avec harnais et arme attachée selon le profil. | Largage des proies directement inspiré de *Predators*. |
| Créature lourde ou occupant en stase | Capsule ou cage cargo avec ouverture et réception adaptées. | Dispositif à concevoir et référencer ; ne pas le présenter comme un accessoire exact du film sans preuve. |
| Yautja allié ou acolyte | Insertion volontaire avec son équipement et un point de regroupement. | Adaptation aux moyens et systèmes existants du jeu. |
| Chien ou monture | Capsule ou plateforme avec harnais de contention, amortissement et libération. | Adaptation de transport ; aucun parachute humain redimensionné sans étude du gabarit. |
| Animal volant ou drone | Sortie d'une volière ou d'un compartiment approprié puis vol actif. | Raccordement futur aux installations concernées, à vérifier séparément. |

Le joueur et ses alliés restent distincts des proies transportées. Une animation de parachute ne doit pas immobiliser la position du cavalier ou du compagnon après l'atterrissage. Les pivots, attaches et transitions d'animation demandent une vérification à l'échelle de jeu.

### 6.3 Ordre et délais

L'avance des proies prévue par le contrat est de **0, 15, 30 ou 60 secondes**. Ce sont des valeurs d'équilibrage du jeu. Le lancement doit afficher quand les proies deviennent actives et quand le chasseur peut les engager.

La zone d'insertion doit appartenir au monde retenu et être praticable. Les acteurs lourds n'apparaissent pas dans une paroi, dans une fosse ou empilés sur un autre acteur. La phase de déploiement doit se terminer dans un état jouable, y compris si une animation est ignorée.

Dans la simulation compacte V1, la voie d'évasion ne permet un départ qu'après une fenêtre de soixante secondes suivant l'arrivée du chasseur. Les proies se déplacent auparavant et peuvent atteindre cette voie. Cette règle de jeu préserve une possibilité réelle d'interception, notamment avec l'avance maximale de soixante secondes ; elle n'est pas présentée comme une règle du film.

Une interruption avant validation conserve le brouillon. Une interruption après départ conserve ou clôt la sortie selon les règles de sauvegarde ; elle ne rend pas les captifs disponibles à la fois sur la planète et dans les caissons.

## 7. Chasse active et bilan

### 7.1 Simulation

La cible de réalisation V1 est une simulation à **30 pas par seconde**, avec temps de simulation contrôlé. Cette fréquence est un choix technique, pas une mesure de fluidité sur une machine donnée. Les performances affichées ne peuvent être certifiées sans mesure.

Le mouvement, la sélection de cible, les attaques, la capture non létale, les fuites et les délais s'appuient sur les acteurs réellement affectés au manifeste. La pause, le masquage de l'onglet et la reprise ne doivent pas permettre de traiter des minutes d'actions d'un coup ni de dupliquer les récompenses.

Les proies cherchent à survivre : fuir, riposter ou exploiter leur avantage selon leur profil et leur armement. Les mécaniques d'évasion élaborées de `GameReserveV66` restent propres à ce mode tant qu'un raccordement explicite n'a pas été inspecté. Un ennemi se déplaçant vers une sortie dans V1 ne suffit pas à annoncer la totalité du sabotage et de l'embarquement historiques.

### 7.2 Résultats persistants

Le bilan identifie les captifs tués, recapturés, échappés ou laissés sur place selon les états réellement gérés. Il détaille le retour des alliés, leurs soins éventuels et le matériel dépensé ou récupéré. Les résultats d'une sortie clôturée sont consultables sans rejouer leur règlement.

Une extraction anticipée doit expliquer ce qu'il advient des proies restantes. Une fuite est une vraie perte de disponibilité du registre, pas un simple compteur qui laisse l'individu sélectionnable. La recapture restitue le même individu et sa provenance, pas un nouveau clone.

Les archives conservent l'identité de la réserve, les choix du contrat et les résultats nécessaires à la compréhension du bilan. Elles ne servent pas à créditer de nouveau les gains au chargement.

## 8. Contrat de données et persistance

Le nouveau domaine est **`SaveGame.reserveHuntV1`**, séparé de `gameReserveV66`. Le contrat comporte `captives`, `draft`, `active`, `history` et `revision`, ainsi que les reçus de commande, l'identité de campagne, les achats, les compteurs d'expédition et de convoi. Les types complets sont définis dans `app/game/systems/reserveHuntV1.ts` ; ce document ne prétend pas constituer leur schéma JSON exhaustif.

Le brouillon porte les références suivantes : monde parmi quatre réserves, `source` (`stasis` ou `wild`), `preyIds`, `allyIds`, `houndId`, `mountId`, `equipment`, `preyArmament`, `doctrine`, `headStartSeconds` et `dropZoneId`. Les références inconnues, doublons et affectations incompatibles doivent être refusés ou normalisés sans produire d'acteurs gratuits.

Les protections attendues sont :

- état rattaché à sa campagne et progression de révision cohérente ;
- aller-retour de sérialisation sans perte des identités ni des états ;
- conservation des anciennes expéditions ;
- achats, départs et bilans réglés une seule fois ;
- validation des catalogues, des bornes numériques et des combinaisons de contrat ;
- absence de mutation persistante annoncée comme réussie lorsque l'écriture échoue ;
- reprise de la sortie active avec ses acteurs et ses délais, ou limitation de reprise explicitement documentée.

Il est interdit d'initialiser artificiellement le registre avec des prisonniers gratuits pour rendre la démonstration plus spectaculaire. Les données de démonstration et fixtures de test doivent rester identifiables et ne pas modifier la campagne réelle.

## 9. Direction artistique et liste des manquants 1:1

La livraison artistique doit être suivie séparément des fonctionnalités. Réutiliser un sprite existant n'en certifie ni l'identité ni les animations de transport. Les statuts utiles sont : **référence trouvée**, **à créer**, **généré**, **intégré**, **contrôlé techniquement**, **revue artistique humaine**. Le statut `validated` des atlas reste réservé à cette dernière revue selon les consignes du projet.

| Lot | Ressources ou animations à vérifier / produire | Critères de fidélité et d'intégration |
| --- | --- | --- |
| Console de réserve | Structure matérielle, projection planétaire, commandes, signalisation. | Création originale cohérente ; aucun menu prétendument extrait du film. |
| Caissons de stase | Fermé, contrôle vital, déverrouillage, ouverture, vide, occupant visible. | Références de *The Last Hunt* à examiner planche par planche ; gabarits humains et extraterrestres distincts. |
| Parachutes humains | Sac, harnais, voile ouverte, suspentes, chute, réception, retrait. | Équipement et silhouette de la proie conservés ; attaches plausibles ; pas de corps réduit pour tenir dans une planche. |
| Cargo lourd | Capsule, plateforme, harnais monture, amortissement, portes, dégagement. | Original du jeu clairement indiqué ; pivots et volumes adaptés aux occupants. |
| Humains | Profils réels du registre, arme d'origine, présentation de l'armement neutralisé, déplacement, riposte, incapacité et capture. | Identité, tenue et visage conservés. Les atlas actuels incluent l'arme ; aucune variante sans fusil n'est certifiée ou annoncée comme disponible. |
| Extraterrestres | Silhouette complète, locomotion propre, attaque, incapacité, stase et libération. | Ne pas réutiliser un humain recoloré ; identité et origine explicitement documentées. |
| Yautja adverses | Morphologie, masque, dreadlocks, équipement, postures et transitions. | Proportions spécifiques à l'archétype ; absence de visage humain substitué. |
| Auxiliaires | Acolytes, compagnons, chiens, montures avec réception, regroupement et retour. | Rôles lisibles ; mouvement indépendant ; cavalier correctement attaché au bon pivot. |
| Drone éclaireur | Déploiement, vol, reconnaissance, retour, rangement. | Référence Falconer distincte d'un oiseau original ; fonction effectivement raccordée avant annonce. |
| Effets | Entrée atmosphérique, souffle, impact de capsule, stase, verrouillage, capture non létale. | Effets liés aux événements réels ; lisibilité des impacts et absence de confusion avec une mort. |
| Son | Validation, déverrouillage de caisson, projection, alarme de soute, largage et retour. | Signaux propres aux événements, sous-titres ou équivalents visuels si information essentielle. |

Cette liste est une liste de production et de vérification. À la rédaction initiale, aucun nouveau lot visuel n'est déclaré validé 1:1 par cette bible. Les ressources déjà existantes doivent être inventoriées avant d'être reclassées comme manquantes ou terminées.

## 10. Références et limites de provenance

Les références suivantes ont été recherchées le 8 décembre 2026. Les affirmations de conception précédentes restent distinctes des faits soutenus ci-dessous.

### R1 — Film et galerie officiels

[20th Century Studios : *Predators*](https://www.20thcenturystudios.com/movies/predators).

La fiche officielle présente les combattants humains chassés sur une planète étrangère. Sa galerie montre plusieurs protagonistes armés. Elle soutient le principe de proies compétentes ; elle ne documente ni un marché, ni une interface de gestion.

### R2 — Témoignages de fabrication du film

[Ian Failes, fxguide : *Even more Predators…*, 6 octobre 2010](https://www.fxguide.com/fxfeatured/even_more_predators/).

Les équipes Troublemaker et Hybride décrivent le parachutage initial, l'arme ajoutée dans les plans de chute, les chiens de rabattage, l'éclaireur Falcon et une proie extraterrestre appelée « Ram Runner » en production. Ce dernier nom est une désignation de fabrication ; la fiche du jeu doit conserver son identification éditoriale réelle lorsqu'elle est connue. L'entretien atteste aussi la présence d'un camp et d'un vaisseau utilisé dans une tentative d'évasion.

### R3 — Deux tribus et différence de code

[SFX, été 2010 : interview Robert Rodriguez et Nimród Antal](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/201007-sfx.pdf), page imprimée 50, page PDF d'indice 6.

Robert Rodriguez décrit des tribus rivales et une différence de code entre les chasseurs classiques et les nouveaux chasseurs brutaux, capables de tuer les leurs. C'est un témoignage primaire publié dans une revue, conservé par un site spécialisé. Il justifie la prudence envers une règle d'honneur universelle ; il ne définit pas les doctrines chiffrées de notre jeu.

### R4 — Comics Marvel et stase

[AIPT : aperçu de *Predator: The Last Hunt* #1, 19 janvier 2024](https://aiptcomics.com/2024/01/19/marvel-first-look-predator-the-last-hunt-1/), et [annonce du 21 novembre 2023](https://aiptcomics.com/2023/11/21/predator-the-last-hunt-1/).

Ces publications relayent une communication Marvel et une déclaration d'Ed Brisson sur les installations de stase où les chasseurs gardent leurs prisonniers pour de futures chasses. Les résultats de recherche donnent accès à la déclaration ; certaines ouvertures directes des pages ont échoué pendant cette consultation. Il s'agit d'une parole du créateur relayée par la presse, pas d'une lecture exhaustive des planches.

[Penguin Random House / Marvel Universe : *Predator: The Theta Saga*](https://www.penguinrandomhouse.com/books/797775/predator-the-theta-saga-by-ed-brisson/9781302965105/) confirme le corpus recueilli : *Predator* (2022) #1–6, *Predator* (2023) #1–5 et *Predator: The Last Hunt* (2024) #1–4, avec des captifs humains de la réserve et un Super Predator.

### R5 — Épilogue Dark Horse de *Predators*

[Catalogue officiel Dark Horse 2011](https://images.darkhorse.com/common/salestools/catalogs/DH_Backlist_2011.pdf) : recueil *Predators*, ISBN 978-1-59582-628-2. [Annonce contemporaine de *Preserve the Game*](https://bloody-disgusting.com/news/523/dark-horse-comics-announces-preserve-the-game-to-serve-as-an-epilogue-to-rodriguezs-predators-reboot/) : reprise du résumé éditeur de l'épilogue.

Ces références établissent le prolongement de la survie sur la planète. Elles ne suffisent pas à certifier l'apparence de nouveaux accessoires qui demandent une inspection des pages correspondantes.

### R6 — Appui secondaire, à ne pas confondre avec l'éditeur

[AvP Central : *The Preserve*](https://www.avpcentral.com/predator-the-preserve) et [*The Last Hunt*](https://www.avpcentral.com/predator-the-last-hunt) fournissent des résumés illustrés utiles pour retrouver caisses, espèces et installations. Leur usage ici sert au repérage. La revue artistique doit revenir à la référence publiée et ne pas attribuer à Marvel une interprétation du site.

### Ce qui demeure une adaptation du jeu

Le marché des caissons, les prix, les places de soute, l'ordre détaillé de préparation, le choix des doctrines, l'avance réglable et les moyens de déploiement des alliés sont des adaptations. Leur cohérence doit être testée contre les références et les systèmes de campagne, sans les qualifier de pratiques universelles attestées.

## 11. État vérifié

### 11.1 Modules présents et paramètres de V1

Les modules inspectés sont `app/game/systems/reserveHuntCatalogueV1.ts`, `app/game/systems/reserveHuntV1.ts` et `app/game/systems/reserveHuntSimulationV1.ts`. Les interfaces sont `app/game/ReserveHuntCommandV1.tsx` et `app/game/ReserveHuntFieldV1.tsx`, avec leurs feuilles CSS. Les raccordements ont été lus dans `GameClient.tsx`, `ClanChroniclePanel.tsx`, `save.ts`, `types.ts` et `systems/campaignWorldResumeV70.ts`.

| Élément | Implémentation inspectée | Portée réelle |
| --- | --- | --- |
| Préparation | Six étapes et confirmation du manifeste ; chaque modification passe par la commande persistée du propriétaire de campagne. | Inspection de source ; validation de clics et de rendu séparée. |
| Terrains | Quatre identités de réserves existantes ; aires latérales de 4 200 unités, trois zones de dépose et deux extrémités fonctionnelles. | Aires compactes au tracé de base commun ; ne remplacent pas les grandes cartes de douze secteurs. |
| Captifs | Registre vide au départ, achat ou capture locale, recapture du même individu, morts et évadés indisponibles. | Aucun import automatique depuis les anciennes prises V66 ni depuis toutes les captures de campagne. |
| Marché | Dix profils, stock fini par convoi, renouvellement explicite et nouveaux identifiants. | Quatre profils humains, quatre extraterrestres et deux Yautja hostiles, créés pour le jeu. |
| Manifeste | Jusqu'à huit proies en stase, ou une proie locale ; jusqu'à deux acolytes, un chien et une monture. | L'accès individuel dépend des recrutements et disponibilités existants. |
| Stase et charge | Capacité de stase de seize individus ; soute calculée selon coque et plafond du secteur. | Coûts et unités abstraits de gameplay ; pas des dimensions canoniques. |
| Coût de départ | 40 marques + 12 par unité de charge + un tiers de l'avance en secondes. | Prix d'équilibrage ; les achats de captifs sont facturés séparément. |
| Armement | Trois restrictions du chasseur appliquées aux couches du rig ; armement des proies opérationnel ou neutralisé, capacités naturelles conservées. | Simulation de combat compacte ; ni raccordement des movesets de chaque arme, ni retrait du fusil dessiné dans les atlas des proies. |
| Terrain actif | Mouvement, camouflage autorisé, neutralisation, capture, combat, fuite, monte et rappel des auxiliaires. | Pas fixe de 30 Hz ; aucune mesure de performance ni validation artistique déduite de ce nombre. |
| Retour | Sort des proies, blessures et indisponibilités des alliés, fatigue de monture, bilan et archivage. | Les services de soins restent ceux de la campagne ; le module ne donne pas de recrutement ou de lien gratuit. |
| Persistance | Révisions, commandes rejouées, contrôles d'identité et règlement des dépenses dans le même changement. | État lié à une campagne, jamais à une liste d'acteurs fournie librement par l'interface. |

Les anciennes entrées mortes ou échappées sont limitées dans le registre mémoriel. L'élagage intervient à l'archivage, après libération des références de la scène terminée. L'historique conserve les trente-deux derniers bilans. Cette limite ne doit jamais recréer une ancienne identité.

### 11.2 Inspection et preuves disponibles

| Domaine | Résultat observé | Limite |
| --- | --- | --- |
| Consignes et architecture | `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md` et manifeste des guides lus ; branche et base relevées. | Les références upstream n'installent pas de nouveaux outils. |
| Réserve historique | `GameReserveEntryV66.tsx` et `gameReserveV66.ts` inspectés pour le point d'entrée et les états de prise. | Aucun audit complet de toutes les versions historiques dans ce sous-travail documentaire. |
| `secured` V66 | Associé à un adversaire à 0 PV et à la prise de trophée. | Ne permet aucune migration vers des prisonniers vivants. |
| Sources de lore | Sources R1–R5 consultées directement ou via leur résultat de recherche, avec limites signalées. | Aucune certification artistique des assets du chantier. |
| Moteur `reserveHuntV1` | Modules et contrats inspectés ; revue des états, règles d'accès, retours, identité des convois et élagage des archives. | La revue de source ne remplace pas les scénarios exécutés. |
| Panneau de préparation et terrain | Six étapes, commandes, capture, entrée de sauvegarde et reprise présents ; recette Chromium décrite ci-dessous. | Le banc parcourt les vrais composants et le writer, pas un déploiement complet de `GameClient`. |
| Atlas existants | Huit fichiers uniques du catalogue vérifiés dans git, dimensions 1 536 × 192 ; atlas `frontier-raider` ouvert visuellement, six cellules de 256 × 192 confirmées. | Existence et découpe technique ne prouvent pas la fidélité au canon. |
| Imports malformés | Exécution indépendante sur des entrées `null` des tableaux captifs, proies et soutiens : refus sans exception après correction. | Vérification ciblée de robustesse, pas un audit de sécurité exhaustif. |
| Cycle du writer réel | Exécution indépendante via `writeSaveWithStatus` et stockage de test en mémoire : achat, configuration, lancement, capture, retour au tick 558, archivage puis convoi 2 acceptés ; identité revenue en stase avec une seule recapture. | Scénario de logique, sans interaction navigateur. Aucun stockage de campagne utilisateur modifié. |
| Suite métier | `tests/reserve-hunt-v1.test.mjs` : seize tests exécutés et réussis sur les règles d'accès, achats, captures, retours, fuite, équipements, auxiliaires, monture, imports, transactions et maintien des références après trente-deux pertes. | Tests métier déterministes ; la fluidité du terrain et la présentation des contrôles nécessitent un parcours navigateur. |
| Suite de persistance campagne | `tests/reserve-hunt-campaign-v1.test.mjs` : quatre tests exécutés et réussis via le vrai writer, parseur et Storage de test. | Ces tests ne simulent ni clics, ni rendu, ni stockage d'une partie utilisateur. |
| Suite de rendu natif | `tests/reserve-hunt-renderer-v1.test.mjs` : six tests exécutés et réussis avec les vrais composants React, le rig et la fiche Pit. Les trois modes respectent leurs couches, les entrées ne sont pas modifiées, les atlas conservent leurs six cellules et les noms distinguent les individus. La monte simulée sélectionne une pose assise stable. | SSR de structure et de styles, sans contrôle des pixels, du chargement d'images, de l'hydratation ou du ressenti d'animation. La fiche de duel est vérifiée ; ce n'est pas un parcours de combat Pit. |

Commande exécutée pour la suite de persistance :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/reserve-hunt-campaign-v1.test.mjs
```

Résultat constaté : **4 tests réussis, 0 échec, 0 ignoré**. Les scénarios vérifient l'ancienne sauvegarde V66 sans prisonnier inventé ; l'échec d'une écriture de transaction d'achat sans débit durable ; le réessai exact et le rejeu sans doublon ; le refus de suppression, régression, remboursement associé à une commande et changement de propriétaire ; enfin une capture jouée, l'import et la reprise, l'échec du règlement du retour suivi de son réessai, puis l'archivage et le renouvellement du convoi.

Le contrôle de remboursement porte sur les montants du changement Réserve rejoué. Il n'interdit pas les revenus légitimes provenant d'autres systèmes de campagne. La suite évite de confondre la protection d'une transaction avec une interdiction globale de modifier le solde.

Commande exécutée pour le rendu natif :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/reserve-hunt-renderer-v1.test.mjs
```

Résultat constaté : **6 tests réussis, 0 échec, 0 ignoré**. Les nouveaux paramètres `showArmor` et `showGauntlet` gardent `true` comme valeur par défaut : le rendu implicite reste identique au rendu explicitement équipé, et la vraie fiche du combattant personnel dans le Pit conserve son paquetage. La preuve porte sur les composants exécutés, sans certification artistique de leurs planches.

Exécution regroupée après les corrections d'intégration inspectées :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/reserve-hunt-v1.test.mjs tests/reserve-hunt-campaign-v1.test.mjs tests/reserve-hunt-renderer-v1.test.mjs
```

Résultat constaté : **26 tests réussis, 0 échec, 0 ignoré** — seize tests métier, quatre tests du writer et six tests de rendu natif. Ce résultat porte sur ces trois fichiers ciblés ; il ne signifie pas que la suite complète du dépôt, le parcours navigateur ou la revue artistique ont été validés.

### 11.3 Recette navigateur et reprise réellement exécutées

Le banc Chromium utilise les vrais `ReserveHuntCommandV1`, `ReserveHuntFieldV1`, moteur, `writeSaveWithStatus`, `localStorage` et `parseSaveImport`. Seuls le contexte de campagne Élite déjà acquise et la coque sont des données de recette. Il n'attribue rien à une partie utilisateur. **31 contrôles réussissent, sans erreur JavaScript non interceptée ni ressource demandée en 404.**

Le parcours clique la préparation et le marché, constate le débit, provoque une écriture refusée et vérifie que les octets sauvegardés restent identiques. Il joue ensuite au clavier une capture locale : déplacement, immobilisation, sécurisation, pause, rechargement exact du checkpoint et du solde, retour à la navette, bilan nominatif, archivage, nouveau convoi et acquisition d'une nouvelle identité. Une seconde sortie vérifie visuellement dans le DOM l'absence des couches d'équipement du chasseur à mains nues et confirme les dernières trames avant le retour au menu.

La pause externe arrête les entrées et le temps ; fermer les réglages laisse la chasse en pause jusqu'à l'action Reprendre. Les vues **1600 × 1000, 1920 × 1080, 390 × 844 et 360 × 800** ont été parcourues. Les contrôles tactiles tiennent dans les deux écrans mobiles et les commandes visibles respectent une cible minimale de 44 pixels.

Preuves conservées avec le code : [rapport des 31 contrôles](reserve-hunt-evidence/browser-qa.json), [console sur ordinateur](reserve-hunt-evidence/console-desktop.png), [terrain natif](reserve-hunt-evidence/terrain-desktop.png), [terrain mobile](reserve-hunt-evidence/terrain-mobile.png) et [bilan individuel](reserve-hunt-evidence/bilan-desktop.png).

`tests/reserve-hunt-routing-v1.test.mjs` ajoute **10 cas réussis et 45 assertions**. Il extrait les vrais callbacks et effets de `GameClient.tsx` avec TypeScript puis les invoque. Les cinq phases de la Réserve gardent leur priorité sur une ancienne arrivée, une reprise de mission, la navigation et l'entrée V66. Les drapeaux de démarrage sont consommés sans effacer l'histoire ; l'archivage ne relance pas ensuite une ancienne mission.

Commande regroupant les quatre suites de la fonctionnalité :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/reserve-hunt-v1.test.mjs tests/reserve-hunt-campaign-v1.test.mjs tests/reserve-hunt-renderer-v1.test.mjs tests/reserve-hunt-routing-v1.test.mjs
```

Résultat final de cette commande : **36 tests réussis, 0 échec, 0 ignoré**.

### 11.4 Portée des vérifications et limites restantes

Le contrôle TypeScript strict ciblé a réussi pour les deux composants, les trois modules métier, le rig, le dossier, la reprise, la sauvegarde et les types, avec leurs imports transitifs. ESLint a réussi sur les fichiers concernés hors monolithe `GameClient.tsx`. Sa syntaxe a été vérifiée et ses nouveaux gardes exécutés comme indiqué ci-dessus. Les essais de typage global et de lint complet du monolithe ont atteint la limite mémoire du poste ; ils ne sont pas déclarés réussis. Aucun build ni déploiement de production complet n'est attesté par ce chantier.

Les suites voisines exécutées donnent **116 réussites sur 133** après matérialisation des deux ressources natives manquantes du checkout. Les **17 échecs** restants appartiennent au banc existant `game-client-ship-flow.test.mjs` : sa VM n'injecte pas `huntCargoWasExtractedV1`. La même exception a été reproduite sur le callback `completeMission` de la base `cf62986…`, avant les changements Réserve. Aucun de ces tests n'a été désactivé ni modifié pour masquer ce résultat.

Les aires de chasse V1 sont compactes et réutilisent un tracé latéral commun. L'acquisition par capture locale est raccordée ; les autres modes de campagne ne disposent pas encore tous d'un événement de capture vivante compatible. Les ressources d'animaux et de montures conservent leurs limites d'animation natives ; leur présence ne certifie pas une nouvelle planche de mouvement ou une validation artistique humaine. Le contrôle manette réutilise le système existant, mais cette recette a joué la chasse au clavier et n'atteste pas un parcours avec manette physique.

La console et sa boucle sont **implémentées, testées en logique et parcourues dans le navigateur**. La certification artistique AAA ou 1:1, un parcours complet de l'application de production et le raccordement des captures de tous les autres modes restent distincts de ces preuves.

### 11.5 Continuation par les territoires hybrides V2

Le [dossier V2](reserve-hunt-hybrid-v2.md) décrit le remplacement des aires latérales communes pour les **nouveaux départs**. Les sorties historiques restent sur leur moteur afin de conserver leur reprise et leur rejeu. Le routage choisit le renderer selon le manifeste actif; il ne migre pas une chasse en cours.

Le jalon V2 ajoute des entrées physiques, des sauts et plateformes, une profondeur de combat réelle, des chemins propres aux quatre mondes, les ordres du groupe, les contournements pour montures et la continuité des mêmes individus entre secteurs. La préparation montre le réseau réellement joué. La vérification consolidée compte **95 tests Réserve réussis**, **11 tests V66 réussis** et **40 contrôles navigateur réussis**. Les preuves et le script reproductible sont référencés dans le dossier V2; les 31 contrôles et les limites spécifiques aux aires V1 restent ci-dessus comme historique, sans être présentés comme la mesure du nouveau terrain.

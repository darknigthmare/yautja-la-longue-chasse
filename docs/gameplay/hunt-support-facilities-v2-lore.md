# Installations des éclaireurs V2 — lore, usages et direction artistique

**Recherche vérifiée le 8 décembre 2026. Base du projet : `98c4ded4`.**

Ce document est une spécification de conception pour le Clan Ship. Il distingue
les références vérifiées, les contrats V1 déjà présents et les aménagements V2
proposés. Sa présence ne certifie ni la production des sprites, ni le raccord des
services, ni une validation artistique. Les résultats effectivement livrés doivent
être consignés dans le document d’intégration de V2.

Les services et coûts retenus par le moteur sont détaillés dans la
[spécification opérationnelle V2](hunt-support-facilities-v2.md). Les propositions
d’aménagement ci-dessous ne valent pas déclaration d’implémentation de chacune
de leurs fonctions.

**Mise à jour de la reprise V3 :** les deux salles, les six images V2 et les
services retenus ont été récupérés puis raccordés. La mallette Wolf ajoute deux
images distinctes et un dépôt de consommables au poste de reconnaissance.
L’état effectivement implémenté et les résultats de recette sont consignés dans
[hunt-support-continuation-v3.md](hunt-support-continuation-v3.md). Les propositions
de ce document restent séparées de ces livraisons ; aucun statut de validation
artistique n’est déduit de leur intégration technique.

## 1. Décisions qui structurent le chantier

Deux installations distinctes donnent une place aux trois éclaireurs existants :

| Installation proposée | Occupants | Fonction principale |
| --- | --- | --- |
| **Volière du clan** | `clan-wing-scout-original` | Hébergement pressurisé, repos, rations, soins, préparation au départ et exercice de rappel. |
| **Baie des drones** | `falconer-drone` et unités `witch-scout-drone-phg` | Transport arrimé, contrôle de l’état, recharge et réparation du réutilisable, gestion du stock jetable et des données rapportées. |

La volière, son sas et ses procédures sont une **création originale de La Longue
Chasse**. La baie technique l’est également. Les références retenues ne montrent
pas le plan d’une installation canonique correspondant à ces deux salles.

L’identité animale volante reste celle créée en V1. La recherche ci-dessous ne
justifie l’ajout d’aucune nouvelle identité présentée comme un compagnon volant
canonique. Falconer garde sa classification de dispositif mécanique ; son nom et
sa silhouette ne transforment pas l’appareil en animal.

Le mobilier et les occupants sont des couches distinctes. Un berceau vide, un
perchoir inoccupé ou un stock épuisé doivent être représentables avec les mêmes
assets, sans conserver un faux animal ou un faux drone peint dans le décor.

## 2. Références vérifiées et portée de chaque preuve

Les liens ci-dessous sont des sources officielles, des fabricants de produits
licenciés, ou une source de provenance d’un objet de tournage. Un accessoire de
figurine peut documenter une forme et sa présentation ; il ne suffit pas à
prouver une procédure de maintenance dans l’univers du film.

| Réf. | Source | Élément établi | Limite pour ce chantier |
| --- | --- | --- | --- |
| S1 | [NECA, Falconer Series 7, 16 novembre 2012][s1] | Accessoire Falconer en forme d’oiseau ; fixation au dos ou à l’avant-bras de la figurine. | Cette fixation de produit licencié étaye un mode de présentation porté. Elle ne documente pas un chargeur, un hangar ou une volière. Les lames amovibles du jouet ne sont pas une preuve d’attaque du drone dans le film. |
| S2 | [IllFonic, annonce Witch, 24 avril 2025][s2] | Drone jetable, camouflage après déploiement, impulsion de repérage temporaire. | Aucun atelier, type de cellule, prix de remplacement ou protocole de récupération n’est décrit. |
| S3 | [Hot Toys / Sideshow, Tracker, MMS139][s3] | Représentation licenciée de Tracker et de son molosse de *Predators*. | La fiche ne fournit pas de plan d’hébergement, de régime alimentaire ou de médecine animale. |
| S4 | [Prime 1 Studio, Predator Hound, PMTPR-03][s4] | Molosse de *The Predator* utilisé par l’Assassin ; socle annoncé comme inspiré d’un intérieur de vaisseau. | Un socle inspiré d’un vaisseau ne constitue pas un chenil canonique ni un plan de salle reproduisible. |
| S5 | [Propstore, marionnette de molosse SFX, lot 71710][s5] | Provenance d’une marionnette quadrupède de *Predators*, description et proportions de l’objet de production. | Ses câbles, tubes et support sont des éléments de tournage, pas de l’anatomie ni du matériel de dressage diégétique. |
| S6 | [NECA, Thia & Bud, *Predator: Badlands*][s6] | Bud et Thia sont explicitement présentés comme compagnons de Dek. | La fiche n’établit aucune aptitude de vol de Bud et ne justifie pas son ajout à la volière. |
| S7 | [The Yard VFX, fabrication de *Predator: Badlands*, 20 janvier 2026][s7] | Le studio ayant travaillé sur le film cite plusieurs créatures, dont les Vultures et Bud. | Cette liste de faune n’établit ni leur apprivoisement, ni une fonction de compagnon volant. |

### Transport, stockage et maintenance des drones

La référence de transport la plus concrète obtenue ici est la fixation du Falcon
sur la figurine NECA. Le retour au porteur, la conservation de batterie et la
réparation en atelier restent définis par les règles du projet. Aucun chiffre de
batterie V1 ou V2 ne doit être présenté comme une mesure de *Predators*.[S1][s1]

Pour Witch, la séparation entre **unité dépensée** et **unité en réserve** est
structurante : le texte d’IllFonic décrit un consommable. Un achat au dépôt peut
fournir une nouvelle unité ; la mise hors service d’une unité déployée ne doit pas
la reconstituer. La capacité du dépôt et le coût de chaque unité sont des choix
d’équilibrage propres au projet.[S2][s2]

Les berceaux, attaches de transport, cellules échangeables, outils, pièces,
connecteurs et procédures de diagnostic proposés plus loin sont des créations
fonctionnelles de V2. Une représentation technique crédible ne leur donne pas
une provenance canonique.

### Habitat des animaux de chasse

Les références Tracker et Predator Hound établissent des identités utilisables
comme animaux de chasse ; elles ne donnent pas les conditions d’élevage ou de vie
à bord.[S3][s3] [S4][s4] La volière pressurisée, l’eau, les rations, les perchoirs,
la séparation des animaux blessés et le dressage décrits ici sont donc des choix
de conception pour notre animal original. Aucun taux d’oxygène, température,
aliment ou médicament n’est présenté comme une donnée biologique officielle.

## 3. Recherche des compagnons volants canoniques

La recherche a porté sur les références de *Predators* et de ses produits
licenciés, l’annonce de *Predator: Hunting Grounds*, les pistes du préquel en
comics, et des sources récentes relatives à *Predator: Badlands*. Ce périmètre ne
constitue pas une revue de toutes les pages de tous les romans et comics.

| Candidat ou piste | Conclusion utilisable |
| --- | --- |
| Falcon de Falconer | Conserver l’identité technologique déjà établie dans V1. Une forme avienne et le vocabulaire « falcon » ou « bird » ne prouvent pas une nature organique. |
| Drone de Witch | Appareil technologique consommable, explicitement décrit par IllFonic ; aucune identité animale à dériver de cette référence.[S2][s2] |
| Falcon du préquel *Predators* | Les pistes secondaires renvoient à une représentation avienne. Cette recherche n’a pas obtenu de planche d’éditeur établissant un animal vivant apprivoisé : ne pas créer une nouvelle espèce à partir de cette seule piste. |
| Bud | Compagnon attesté dans une référence licenciée ; aucune capacité de vol établie par la source consultée.[S6][s6] |
| Vultures de *Badlands* | Faune mentionnée par un studio de production ; aucun lien de compagnon confirmé dans cette source.[S7][s7] |
| Éclaireur ailé du clan | Création originale du projet, déjà représentée par trois poses V1. C’est l’occupant retenu pour la volière V2. |

**Décision éditoriale :** écrire « aucun compagnon volant organique suffisamment
documenté pour être ajouté dans ce lot », et conserver cette conclusion comme une
limite de recherche. Pour ajouter une identité canonique ultérieure, il faudra une
œuvre, une scène ou une page identifiable, une preuve de relation avec le
chasseur, et une preuve du vol. Une créature sauvage ailée ou un concept abandonné
ne satisfait pas à lui seul ces trois critères.

## 4. Aménagement original du Clan Ship

### Implantation et circulation

La volière se place dans une zone calme, proche des soins et accessible depuis
la coursive intérieure. La baie technique se place près de l’armurerie ou des
services de préparation. Ce sont deux destinations identifiables, avec leurs
propres meubles, points d’interaction et libellés. L’accès à l’une ne traverse pas
l’habitat de l’autre.

Le plan final appartient au moteur de scène existant. Les huit stations
historiques et les trajets de départ doivent rester praticables. Chaque ajout
doit posséder une approche libre, un point d’usage accessible et un retour vers
la coursive. Une porte dessinée ne devient une sortie que si son passage existe
dans les données de navigation et de collision. Ces contraintes prolongent les
[règles locales du niveau de préparation](../ship-level-design-v21.md) et le
[guide de développement du projet](../GAMEDEV_AGENT_GUIDE.md).

Le sas de la volière est un **sas intérieur de confinement**, relié à une zone
déjà pressurisée. La fiction ne demande pas d’ouvrir l’habitat directement sur
l’espace. Deux seuils successifs, un petit vestibule et des témoins d’état rendent
son rôle lisible. Tant qu’un cycle de portes et une pression ne sont pas simulés,
le texte de livraison doit le décrire comme un aménagement visuel, sans annoncer
de mécanique de dépressurisation.

### Volière du clan

La pièce sert à un éclaireur vivant préparé pour une chasse. Sa silhouette se
distingue d’un chenil au sol : volume libre en hauteur, perchoirs décalés et aire
d’approche devant le chasseur.

| Zone | Objet ou espace proposé | Usage à raccorder |
| --- | --- | --- |
| Vestibule | Deux cadres de sas, joints, témoin de confinement | Entrée lisible et séparation de la coursive ; cycle de sas uniquement s’il est réellement simulé. |
| Volume de vol | Espace central dégagé, sans câbles traversant la trajectoire | Déplacement local ou exercice de rappel lorsque la navigation correspondante existe. |
| Perchoirs | Supports hauts et bas, surface large pour les serres, dégagement pour la queue | Repos, affichage de l’individu réellement présent, point de départ d’un rappel. |
| Nourrissage | Récipient couvert pour ration et réceptacle d’eau distinct | Consommation d’une ration enregistrée, disponibilité visible, effet borné sur l’état. |
| Alcôve de repos | Recoin sombre, écran latéral, fond lavable | Présentation du repos ; aucune guérison automatique déduite du seul changement de pose. |
| Soins | Table basse, appuis adaptés à l’animal, rangement fermé | Traitement explicite d’une blessure récupérable et présentation de son coût. |
| Préparation | Perchoir proche de la sortie et du chasseur | Choix de l’éclaireur pour le prochain départ et contrôle de sa disponibilité. |

L’animal livré en V1 possède une longue queue, des ailes membraneuses repliées,
des pattes à serres et une tête allongée. Les meubles s’adaptent à ce dessin déjà
livré ; ils n’imposent pas de le transformer en rapace terrestre. La sélection
cosmétique conserve le même individu et ses états.

Le rappel local demande une destination et une route réelles. Un bouton de
préparation peut sélectionner un occupant sans animation de vol ; dans ce cas,
son libellé est « Préparer pour la chasse ». « Rappeler au perchoir » suppose que
l’animal rejoint effectivement le point annoncé.

### Baie des drones

La baie présente une organisation de maintenance : surfaces de travail stables,
supports ouverts, compartiments fermés et commandes lisibles. Sa proximité avec
les réserves du vaisseau explique les services entre deux chasses.

| Zone | Objet ou espace proposé | Usage à raccorder |
| --- | --- | --- |
| Retour de mission | Plateau de réception distinct du stock neuf | Afficher l’appareil récupéré, son état et les opérations disponibles. |
| Berceau Falconer | Support large, mâchoires de maintien sous le corps, espace libre sous les ailes | Contrôle, recharge et réparation de l’instance réutilisable. |
| Cellules | Emplacements fermés avec prises distinctes | Montrer une ressource de recharge si celle-ci existe dans l’économie retenue. |
| Pièces | Tiroirs et bac d’éléments de réparation | Fournir la ressource réellement consommée par une réparation ; l’art ne crée pas de stock. |
| Stock Witch | Alvéoles ou étuis individuels fermés | Afficher le nombre d’unités neuves et préparer la réserve de départ. |
| Banc de contrôle | Console compacte et support d’inspection | Diagnostic de santé, charge et disponibilité ; confirmation de l’opération et du coût. |
| Quarantaine des données | Terminal séparé, liaison isolée et témoin d’attente | Identifier un dossier rapporté, le contrôler puis le classer ou l’effacer, si un tel état est implémenté. |

La forme exacte des connecteurs et le principe des cellules sont originaux. Le
berceau respecte l’encombrement de l’image Falconer existante : il soutient
l’appareil sans inventer des articulations de pliage absentes des dessins. Le
stock Witch utilise ses propres emplacements et son propre compteur.

La quarantaine est une proposition de service documentaire, pas une preuve de
capacité cybernétique issue de la franchise. Son raccord minimal peut afficher
l’origine du dossier, son statut et l’action de classement. Elle ne transforme
pas d’anciens repères de chasse en positions actuelles de proies, ni en révélation
du contenu d’une mission future. Si elle reste décorative, sa description doit
le dire.

## 5. Contrats de gameplay à préserver ou à compléter

Cette section prescrit des comportements pour V2 ; les coûts, durées et limites
définitifs doivent provenir des tables effectivement branchées au jeu.

### Services et autorité des ressources

| Occupant | Services cohérents | Ressource faisant autorité |
| --- | --- | --- |
| Animal original | Nourrir, repos, soigner une blessure récupérable, préparer ou laisser à bord | État persistant de l’individu, rations et ressource de soins effectivement retenue. |
| Falconer | Contrôler, recharger, réparer, préparer ou laisser au berceau | État persistant de l’appareil, énergie ou cellules, pièces ou coût de service retenu. |
| Witch | Acheter/réapprovisionner des unités neuves, préparer une réserve, consulter son solde | Stock persistant d’unités ; le déploiement dépense une unité une seule fois. |

Une action montre son effet et son coût avant validation. Une ressource
insuffisante, un occupant absent ou un service déjà inutile donnent un refus
explicite sans débit. Les quantités, soins et coûts sont appliqués ensemble par
la même opération. Les prix de boutique, la disponibilité commerciale des
figurines et leurs dimensions physiques ne sont jamais des paramètres de jeu.

Le repos de l’animal en chasse conserve le contrat V1 : récupération d’endurance
au portage, sans coût technologique. La volière peut ajouter du confort et des
soins entre les chasses ; elle ne doit pas créer un deuxième compteur d’endurance
incompatible avec le moteur de mission. La baie constitue le lieu du nouveau
service de recharge ; aucun plein automatique n’est ajouté au simple rappel.
Voir les [contrats existants des éclaireurs](scouts-v1-notes.md).

### Départ, reprise et retour

1. **Préparation à bord :** lire l’individu, l’appareil ou le stock de campagne
   existant. La visite d’une salle ne recrée pas les valeurs initiales.
2. **Départ confirmé :** attribuer un identifiant de sortie et transférer ou
   réserver le chargement une seule fois. Un changement d’apparence conserve les
   états attachés aux identités.
3. **Chasse :** la réserve emportée et les états de mission restent autoritaires.
   Les services à bord ne modifient pas une chasse en cours ou suspendue.
4. **Reprise :** charger les mêmes valeurs, sans simuler un retour, un achat ou
   un nouveau départ.
5. **Retour résolu :** rapprocher une seule fois le bilan de mission et l’état de
   campagne. Une nouvelle ouverture de l’écran de résultat n’accorde aucun stock
   supplémentaire.
6. **Entretien :** proposer les actions correspondant à l’état rapporté. Une unité
   Witch dépensée reste dépensée ; une unité neuve vient du dépôt.

**Compatibilité retenue pour le raccord natif :** une chasse déjà active sans
configuration de soutien V2 conserve son contrat V1 jusqu’à sa clôture. Aucun
registre ni coût de sortie ne lui est injecté rétroactivement. La migration de
campagne intervient au prochain service ou au prochain nouveau départ.

Une nouvelle sortie fige `configuration.supportSortieV2 = { version: 2, lease,
scoutsV1 }`. Le `lease.runId` désigne cette sortie et reste stable lors des reprises.
Il est distinct de l’identifiant de session que la reprise peut renouveler. Les
bilans, états emportés et contrôles d’appartenance utilisent le lease figé.

L’extraction, l’abandon et l’échec doivent avoir chacun une règle explicite de
retour. Un éclaireur non récupéré ne doit pas apparaître au berceau ou au perchoir
par une déduction implicite du changement de scène. Si la récupération abstraite
est choisie pour un cas, le jeu et la documentation doivent l’annoncer comme règle
de ce cas.

### Blessures, appareils détruits et anciennes sauvegardes

V1 utilise `health === 0` et la phase `damaged` pour les éclaireurs ; son interface
parle de réparation ou de soins nécessaires. Ce format ne distingue pas un animal
mort d’un animal hors de combat. V2 doit définir cette distinction avant
d’introduire une mort définitive. Une migration ne doit pas condamner
silencieusement un ancien individu soignable.

Pour un modèle de mortalité explicite, un ancien état V1 hors de combat est
interprété selon la règle de migration publiée, et les nouveaux décès V2 sont
enregistrés comme tels. Un service de soins refuse un décès définitif. Un
appareil détruit peut relever d’une réparation ou d’un remplacement selon le
modèle économique retenu ; cette différence apparaît dans son statut et son coût.

Les anciens déblocages restent distincts des services. L’existence d’une volière
ou d’une baie ne débloque pas automatiquement la famille de reconnaissance. À la
base inspectée, cette famille requiert 225 honneur et `jungle-vey` dans
[`app/game/data.ts`](../../app/game/data.ts). Toute évolution de cette progression
doit être décrite comme un choix V2.

## 6. Briefs artistiques

### Contrat commun

Créer des éléments pour le rendu de préparation existant : matériaux sombres
patinés, métal gris, bronze sourd, supports lisibles, éclairage contenu. La
caméra, le point de fuite et l’assise au sol doivent être comparés aux sprites
V23 du vaisseau, notamment
[`shipInterior25dArt.ts`](../../app/game/shipInterior25dArt.ts). Les proportions
et les codes de couleur ci-dessous sont une direction originale, pas une
reconstitution d’un décor de film.

Les éléments isolés demandent un fond transparent, une silhouette entière avec
marge de sécurité, une ombre de contact discrète et un pivot mesurable. Les
volumes de salle, sols, collisions, points d’usage et déplacements restent dans
la scène. Une image de meuble ne contient ni interface, ni texte lisible, ni
personnage, ni animal, ni drone, ni faux stock chiffré.

Les signes lumineux sont de petits accents : ambre chaud pour le repos animal,
cyan froid pour le banc de contrôle, rouge ponctuel pour un défaut. Le texte et
la forme d’un pictogramme donnent aussi l’état ; la couleur seule ne porte pas
une information nécessaire.

### A — Installation de volière

**Brief principal :** une structure d’habitat de vaisseau pour l’éclaireur ailé
original. Ossature courbe en métal patiné, parois secondaires ajourées, joints
épais autour de l’accès et haut volume de vol dégagé. Deux perchoirs asymétriques
à hauteurs différentes ; le plus proche offre une surface horizontale assez
large pour les deux pattes. Fond avec alcôve sombre. Au bas, réceptacles séparés
pour ration et eau, console de soins discrète sur un côté. La face accessible
reste dégagée pour le chasseur. Les portes et occupants sont composés par la
scène selon leur état.

**Contraintes de continuité :** ménager l’espace de la longue queue et des ailes
du sprite `clan-wing-scout-perched-right`. Prévoir une zone vide utilisable pour
ses poses de vol. L’enveloppe visible du meuble ne doit pas masquer les pieds du
chasseur lors de l’interaction. Le dessin ne contient aucun oiseau terrestre
supplémentaire.

**Décomposition recommandée :** bâti de volière ; perchoir indépendant ; petit
ensemble de ration et eau ; station de soins. Un seul bâti peut être livré en
premier, mais les éléments mobiles et les stocks visibles restent des objets
séparés lorsqu’un comportement doit les modifier.

### B — Installation de baie technique

**Brief principal :** une station de maintenance basse et large, à la même
échelle et sous la même caméra que les meubles V23. Un berceau central ouvert à
trois points soutient le corps d’un appareil Falconer ; l’espace au-dessus et
sur les côtés reste libre. Une section latérale rassemble des alvéoles de stock
Witch, toutes vides dans le sprite de mobilier. La base contient tiroirs de
pièces et logement de cellules. Une console inclinée, de petite surface, termine
le banc ; un module de données séparé possède une liaison courte et isolable.
Assemblages robustes, arrêtes usées et surfaces de contact visibles.

**Contraintes de continuité :** le Falconer et le Witch existants sont ajoutés
comme acteurs ou props d’inventaire à leurs points d’arrimage. Le dessin du meuble
ne change pas leurs silhouettes. Le dépôt ne contient pas une rangée immuable
d’unités que le joueur aurait déjà consommées. Les pinces du berceau ne traversent
ni les ailes ni le noyau de l’appareil.

**Décomposition recommandée :** banc et berceau vides ; casier de consommables ;
cellule de service ; bac de pièces ; module de données. Le nombre d’images
produites est compté à partir des fichiers distincts retenus ; les variations de
compteur, copies ou miroirs ne sont pas de nouveaux dessins.

### C — Ressources visuelles déjà disponibles

Ces fichiers ont été inspectés ou relevés dans le manifeste V1. Ils servent de
continuité du projet ; leur présence ne certifie pas une fidélité canonique 1:1.

| Usage | Ressource du dépôt |
| --- | --- |
| Animal au repos | `public/assets/hunt-support-v1/clan-wing-scout-perched-right.png` |
| Animal en vol | `public/assets/hunt-support-v1/clan-wing-scout-flight-right.png` et `clan-wing-scout-flight-down-right.png` |
| Falconer | `public/game/sprites/v58/pit/falconer/drone-flight-right.png` et `drone-flight-left.png` |
| Witch | `public/assets/produced-arsenal/witch-scout-drone-phg.png` |
| Métadonnées de sprites | `app/game/data/huntSupportArtV1.json` |

La [publication NECA S1][s1] contient les vues d’accessoire Falconer et reste la
page de référence licenciée pour la présentation portée. L’illustration
[Drone publiée par IllFonic][witch-image] donne la référence de forme du Witch.
La page NECA reste accessible, mais ses liens d’images historiques directs
`Falconer_02.jpg` et `Falconer_03.jpg` n’ont pas pu être ouverts lors de cette
recherche ; ne pas déclarer ces deux fichiers inspectés.

## 7. Critères de livraison à documenter

| Domaine | Preuve attendue |
| --- | --- |
| Lore | Chaque fiche différencie source de franchise et création originale ; aucune nouvelle identité animale canonique n’est déduite d’une silhouette. |
| Accès | Parcours vers les deux services et retour dans la scène réellement utilisée ; refus pendant une chasse suspendue. |
| Volière | Individu visible selon son vrai état ; nourriture, repos et soins ont des effets bornés et des refus compréhensibles. |
| Baie | Appareil et stock visibles selon l’inventaire ; recharge, réparation et réapprovisionnement ont un débit unique. |
| Rappel et sas | Démonstration du mouvement ou du cycle s’ils sont annoncés comme mécaniques ; sinon mention explicite de leur statut visuel. |
| Données | Observations anciennes datées et sans poursuite de cibles cachées ; statut exact de la quarantaine documenté. |
| Sauvegarde | Aller-retour de sérialisation, reprise de chasse, migration V1, bilan appliqué une fois, absence de recharge par changement de modèle. |
| Art | Existence, alpha, limites visibles, empreintes et pivots mesurés ; captures à l’échelle réelle avec occupants absents et présents. |

Une recharge validée par test ne valide pas le dessin du berceau. Un beau visuel
de sas ne démontre pas son fonctionnement. La livraison distingue recherche de
sources, intégration technique, comportement vérifié et revue artistique.

## 8. Références et limites de consultation

Les sources S1 à S7 ont été ouvertes le 8 décembre 2026. La référence NECA sert
au produit licencié ; IllFonic sert au comportement explicitement annoncé ; les
références d’animaux n’ajoutent aucun habitat absent de leur description. La fiche
historique Hot Toys Falconer n’a pas pu être obtenue directement depuis le lien
Sideshow essayé : elle n’est pas utilisée pour affirmer une capacité nouvelle.

Les consignes locales `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, le plan de
préparation et les contrats V1 ont été lus. Le guide externe `level-design`
épinglé par le projet a été tenté via GitHub puis son URL raw ; ces deux accès
ont échoué. Les prescriptions spatiales ci-dessus reposent donc sur les contrats
locaux, sans prétendre avoir consulté ce guide externe. Aucun moteur, code de
production ou asset n’a été modifié dans ce sous-travail documentaire.

[s1]: https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure
[s2]: https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352
[s3]: https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303
[s4]: https://www.prime1studio.com/tpr-predator-hound/PMTPR-03.html
[s5]: https://propstore.com/product/predators/sfx-predator-hell-hound-puppet/
[s6]: https://store.necaonline.com/collections/predator-badlands/products/predator-badlands-ultimate-thia-bud-7-inch-scale-action-figures
[s7]: https://theyard-vfx.com/2026/01/20/inside-the-vfx-of-predator-badlands/
[witch-image]: https://forum.predator.illfonic.com/uploads/default/original/3X/5/8/58a5f51d350d1406283d358c521a8dcce6278d1a.jpeg

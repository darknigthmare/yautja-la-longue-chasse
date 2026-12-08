# Monde natal — Guidage, reprise et sites de terrain V236

## État et origine de cette passe

Cette passe poursuit la Traversée libre V232, source locale `fd3d511`, elle-même
issue de V231 (`a784044`) et de la branche d’intégration
`codex/bible-consolidation-20261203` (`15c78e7`, PR252).

La V236 ajoute le guidage par les passages praticables et la reprise d’une sortie
interrompue. Elle distingue aussi l’apparence des vigies, des caches et des
mémoires du clan. **Trente sprites indépendants sont livrés avec leurs sources
PNG, leurs encodages WebP et leur catalogue technique.** Leur chargement a été
contrôlé dans les dix régions du navigateur ; la revue artistique humaine
reste en attente.

Les objets Git de V231/V232 ont été transférés dans le dépôt : 149 blobs distincts
pour 193 chemins, avec leurs empreintes Git vérifiées. Ce transfert d’objets ne
constitue ni une fusion ni un déploiement. La publication du candidat final et
son numéro de PR doivent être consignés après la création de la branche distante.

## Ce qui était déjà présent et ce qui change

| Domaine | Base V231/V232 conservée | Apport V236 |
| --- | --- | --- |
| Géographie | Monde de 96 000 × 72 000 unités ; dix régions ; soixante secteurs ; 422 formes de terrain ; cent routes et approches | Guidage construit sur ces routes, leurs intersections et les accès des sites |
| Exploration | Soixante sites interactifs, carnet, observations, caches et mémoires | Itinéraire vers un site ou une porte, prochain passage et distance réelle du parcours |
| Images | V231 : 22 sprites de paysage/transport et dix textures ; V232 : dix stations régionales | Dix vigies, dix caches et dix mémoires régionales indépendantes, livrées en PNG et WebP |
| Progression | Découvertes et résultats conservés après le retour de sortie | Enregistrement du relevé actif, reprise depuis le garage, identité stable de la sortie |
| Règlement | Rejeu des commandes et registres existants | Préparation commune de l’usure, des gains et des effets de la sortie, puis une seule écriture de campagne |

La V236 ne multiplie pas à nouveau la surface du monde. Les coordonnées, les
identifiants de sites et les collisions V231 restent ceux du territoire déjà
construit. Les chapitres précédents décrivent sa composition :
[géographie V231](homeworld-traversee-v231.md) et
[exploration V232](homeworld-traversee-v232.md).

## Se repérer et suivre les passages

Choisir un site dans le carnet, dans la liste de l’atlas ou sur un symbole de la
carte établit un repère. Les dix portes régionales restent également disponibles
dans la liste. Le guidage affiche le nom de la destination, la distance restant
à parcourir et le prochain passage à rejoindre. Le parcours apparaît sur l’atlas
et sur la petite carte ; le cercle du terrain vise son prochain point.

Le réseau relie les véritables intersections de chaussées et les branchements
des secteurs. Il conserve les coins des rampes et les détours déjà relevés en
V232, notamment celui du Plateau des fourneaux. La distance annoncée est la
somme des segments du parcours. Elle peut donc dépasser la distance directe
jusqu’au repère.

Chaque segment retenu est contrôlé avec `openCollisionV225`, la fonction utilisée
par le déplacement du joueur. Cela inclut les formes de terrain, les petits
obstacles dispersés et les limites du monde. Les zones infligeant des dégâts
sont écartées. Le rayon de contrôle est de dix unités à pied et de vingt unités
pour les transports. Les passages de rampe et les raccords hors chaussée sont
échantillonnés tous les quatre unités au maximum ; les segments des chaussées
existantes utilisent un pas de vingt-quatre unités au maximum.

Un repère sur un obstacle ou un sol dangereux reçoit une explication. Si aucun
raccord local n’est vérifié, le HUD invite à rejoindre une chaussée ou un accès
dégagé. Le guidage n’affiche alors aucun parcours présenté comme praticable. Il
ne pilote pas le personnage et ne calcule pas l’évitement des ennemis mobiles.

Le graphe est construit une fois pour la géographie V231 ; les contrôles de
passage sont conservés dans deux caches, correspondant aux deux rayons. Une
requête examine au plus seize raccords locaux dans un rayon de 2 600 unités,
32 000 échantillons et douze chemins alternatifs. Le graphe possède une limite
de 1 024 nœuds. Ces bornes limitent le travail demandé au navigateur ; elles ne
constituent pas une recherche de chemin exhaustive sur toute la surface du monde.

## Reprendre une sortie interrompue

### Départ et enregistrement

Le départ de campagne crée un relevé avant l’entrée sur le terrain. Il conserve
l’identité de la campagne, le modèle utilisé, ses conditions initiales, ses
améliorations, les compagnons, les expéditions qui influencent la simulation et
les commandes enregistrées.

Le composant de traversée tente de conserver ce relevé toutes les cinq secondes
de simulation, à la pause et lors des événements de suspension ou de fermeture
pris en charge par le navigateur. La reprise correspond au **dernier relevé dont
l’écriture a été confirmée**. Une fermeture brutale sans événement de page peut
donc perdre les dernières secondes depuis cette confirmation.

Après réouverture de la même campagne, le garage présente **Reprendre la
traversée** et la durée conservée. Le moteur rejoue les commandes depuis le
départ enregistré : position, santé, énergie, découvertes, prises et ordres du
chien sont ainsi reconstruits par la simulation. Les tableaux de récompenses
ne sont pas pris comme une photographie de résultat à croire directement.

La reprise garde le même identifiant de sortie, `runId`, et revendique une
nouvelle identité de session, `leaseId`. Une ancienne vue qui constate cette
nouvelle session refuse de remplacer son relevé. La vérification compare le
contenu attendu puis relit la valeur écrite. Elle protège les remplacements
observables, sans constituer un verrou atomique entre des onglets écrivant
exactement au même instant.

### Compatibilité du départ

Le relevé doit correspondre à la même campagne et aux mêmes entrées de simulation.
Une modification de l’engin, de sa réserve, de son état, de ses améliorations,
des compagnons ou des expéditions concernées peut rendre ce départ incompatible.
Le relevé est alors conservé et le garage explique le refus. Une modification
sans incidence sur ces entrées ne suffit pas à invalider la reprise.

Un relevé illisible, d’une version future, appartenant à une autre campagne ou
remplacé par une autre session n’est pas écrasé par un nouveau départ. Le bouton
**Abandonner ce relevé** efface seulement les octets effectivement présentés à
l’utilisateur ; il n’accorde aucune récompense. Les écritures sont également
refusées lorsqu’un transfert d’archive est en cours.

### Retour et règlement de campagne

Le retour prépare un ensemble de modifications à partir du même rejeu : usure
et réserve de l’engin, fatigue/blessures de la monture, découvertes, matériaux,
honneur, prises et effets concernant le chien ou la réserve, selon le résultat
de la sortie et les règles existantes.

L’application soumet cet ensemble à une seule transaction de sauvegarde de
campagne. Lors de l’entrée dans une région, les contrôles d’accès, le règlement
de la traversée et le nouvel état régional utilisent la même écriture. Une porte
refusée ne règle pas séparément les gains ou l’usure.

Le registre retient le `runId` déjà réglé. Réessayer le même retour ne donne pas
une deuxième récompense et n’applique pas une deuxième usure. Après confirmation,
le garage peut supprimer le relevé exact de la sortie. Si la page se ferme entre
la confirmation et ce nettoyage, la sortie déjà consignée est reconnue à la
lecture suivante.

En cas d’échec de conservation ou de retour, la sortie reste ouverte et la scène
propose une nouvelle tentative. Le résultat ne doit pas être annoncé comme
réglé tant que l’écriture de campagne n’a pas été acceptée.

Si l’écriture du relevé a réussi mais que sa relecture immédiate échoue, la
tentative exacte reste disponible en mémoire. La nouvelle tentative peut
reconnaître les octets déjà écrits sans les remplacer ; une identité de session
ou un historique différent reste refusé.

### Limites conservées

- Trente minutes de simulation active par sortie, soit 108 000 pas à 60 Hz.
- Vingt mille segments de commandes au maximum ; les commandes identiques
  peuvent continuer à être regroupées dans le dernier segment.
- La pause, le carnet et la carte arrêtent le temps actif. Une reprise conserve
  le temps déjà enregistré et ne redonne pas trente minutes supplémentaires.
- Le rejeu de reprise reste synchrone et borné par ces limites.
- Le relevé actif est local au profil de navigateur. Son transfert par l’archive
  de campagne, l’export/import et la synchronisation entre appareils n’est pas
  ajouté dans cette passe.

## Apparence des soixante sites

La base possède six sites par région. Le lot V236 apporte trois ressources graphiques
par région, affectées à leur fonction :

| Fonction | Sites existants | Ressources V236 | Usage |
| --- | ---: | ---: | --- |
| Halte | 10 | 0 | Conserve la station régionale V232 et son repos limité par sortie |
| Vigie | 20 | 10 | Pupitre ou poste d’observation propre au biome |
| Cache | 20 | 10 | Coffre ou réserve matérielle distincte d’un poste habité |
| Mémoire du clan | 10 | 10 | Stèle ou monument de retour de chasse |

Les deux vigies d’une région partagent leur ressource régionale ; il en va de
même pour ses deux caches. Le lot représente donc **trente images
indépendantes utilisées sur cinquante sites**, avec les dix haltes V232
conservées. Un PNG source et son encodage WebP désignent le même visuel et ne
sont pas comptés deux fois.

Les volumes, matières et marques d’usure suivent les régions : givre, basalte
d’orage, embruns, balises de réserve, racines et lueurs du marais, végétation de
jungle, verre du désert, soufre, cendres ou pierre des anciennes terrasses. Les
images sont des poses fixes indépendantes. Les états ouverts de coffre et les
animations dédiées ne sont pas déclarés livrés par leur seule présence.

Les trente sources mesurent environ 1,57 mégapixel chacune, avec des dimensions
comprises entre 1 086 et 1 536 pixels en largeur et entre 1 024 et 1 448 pixels en
hauteur. Le contrôle de leurs pixels a relevé de 24,1 % à 70,7 % de transparence
complète, sans pixel opaque sur les bords. Ce sont les dimensions livrées ; le
lot n’est pas décrit comme un ensemble de sources 4K.

Les sources PNG restent sous `art-source/homeworld-traversal-v236/originals/` ;
le jeu charge les WebP de `public/game/homeworld/traversal-v236/`. Le catalogue
conserve les dimensions, empreintes, contrôles d’alpha, marges et pivots.
Les sources représentent 68 162 674 octets et les trente WebP 7 152 836 octets,
avec un côté maximal de 1 024 pixels pour le rendu. Le catalogue source et le
manifeste public contiennent le même inventaire final.
Le rendu utilise une largeur propre au rôle et un pivot bas, avec son tri de
profondeur et l’atténuation des éléments qui masquent le joueur. Les images
n’ajoutent pas de nouveaux obstacles invisibles aux sites.

Ces accessoires et ces régions sont des créations du jeu inspirées de sa
direction artistique Yautja. Leur génération, leur transparence et leur
chargement ne certifient pas une correspondance canonique 1:1 à un élément de
film. Le statut de revue artistique humaine reste en attente.

## Commandes

| Commande | Fonction |
| --- | --- |
| Flèches ou ZQSD / WASD | Avancer, reculer et tourner |
| Maj | Poussée / accélération |
| Espace | Freiner |
| E ou Entrée | Interaction selon la proximité et les priorités existantes |
| M | Atlas, choix d’un site ou d’une porte et guidage |
| J | Carnet et relevés des lieux explorés |
| Échap | Pause / retour à la traversée, avec gestion des erreurs de conservation |
| 1, 2, 3, 4 | Rappeler, pister, rabattre, attaquer avec le chien présent |
| Pause → Rentrer à la capitale | Demander le règlement et le retour |
| Garage → Reprendre la traversée | Reprendre le dernier relevé confirmé |

Les boutons tactiles et les listes de destinations restent disponibles. Le
guidage peut être retiré avec **Effacer le repère**.

## Contrats de code et recette

| Domaine | Fichier principal |
| --- | --- |
| Réseau, vérification des passages et progression du guidage | `app/game/systems/homeworldTraversalNavigationV236.ts` |
| Format de reprise, propriété du relevé et plan de retour | `app/game/systems/homeworldTraversalCheckpointV236.ts` |
| Commandes, conservation du relevé et HUD de guidage | `app/game/HomeworldOpenWorldV225.tsx` |
| Départ, reprise et abandon explicite au garage | `app/game/MobilityGarage.tsx` |
| Transaction de retour et entrée régionale | `app/game/GameClient.tsx` |
| Atlas et prochain passage visible | `app/game/homeworldTraversalRendererV231.ts` |
| Affectation des images par rôle et biome | `app/game/systems/homeworldExplorationV232.ts` |
| Dimensions et chemins du rendu V236 | `app/game/data/homeworldTraversalSiteArtV236.json` |
| Encodage et inventaire technique des sources | `tools/build-homeworld-traversal-art-v236.mjs` |

Les résultats réellement obtenus, les scénarios encore à exécuter et les limites
de vérification sont séparés dans la
[recette V236](qa/homeworld-traversee-v236.md). La compilation de la fixture
navigateur ne vaut pas compilation de production de l’ensemble du jeu.

Le contrôle final des huit suites a réussi ses 52 tests en une exécution après
les derniers correctifs de production. Les sept fichiers
de production modifiés ont chacun passé un contrôle TypeScript strict ciblé,
ainsi que la fixture de navigateur. Les observations dans cette fixture
confirment une reprise à position et distance identiques après rechargement,
un guidage interrégional sans déplacement automatique, la récupération après
refus de sauvegarde et un retour de véhicule conservé une seule fois après
rechargement. Les trente sites représentatifs des nouvelles images ont été
visités dans la fixture : leurs images visibles étaient chargées, sans ressource
manquante ni chargement restant. Le contrôle TypeScript global et le build Next de production
restent non validés après interruption par les ressources de l’environnement.

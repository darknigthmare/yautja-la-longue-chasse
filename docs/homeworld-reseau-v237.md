# Monde natal — Réseau de traversée V237

## Demande et critères de jeu

Cette passe prolonge la [Traversée libre V236](homeworld-traversee-v236.md).
Le réseau doit relier les dix régions et leurs six secteurs, proposer plusieurs
chemins et tenir compte du moyen de déplacement. Une ligne sur l'atlas correspond
à une géométrie réellement parcourable dans la simulation.

Les quatre familles demandées sont les suivantes :

| Famille | Accès | Aspect et fonction |
| --- | --- | --- |
| Voie large | À pied, véhicule et monture | Axe commun et desserte logistique ; chaussée visible, dégagement adapté aux véhicules. |
| Sentier à pied | À pied uniquement | Raccourci étroit ; les transports doivent prendre un autre passage. |
| Passage de monture | Monture uniquement | Franchissement et raccourci adapté à la monte ; accès refusé aux autres modes. |
| Traversée sans trace | À pied, véhicule et monture dans le catalogue V237 actuel | Sol praticable sans route peinte, notamment dans le désert ; tracé de cartographie distinct sur l'atlas. |

Les boucles de desserte évitent de revenir systématiquement à la même radiale.
Les liaisons latérales évitent un retour obligatoire à la capitale entre régions.
Les raccourcis exclusifs disposent d'une alternative commune plus longue. Les
soixante sites et leurs rampes conservent leurs identités et leurs interactions.

## Réseau réalisé

Le catalogue actuel contient **162 itinéraires**, répartis en quatre familles.
Ce total inclut les grandes chaussées, les dessertes de secteurs, les accès de
sites et les raccourcis ; il ne signifie pas que 162 routes entièrement nouvelles
ont été construites. Il reprend les cent tracés du terrain V231 et les vingt-neuf
approches de sites qui comportaient une rampe ou un détour, puis ajoute dix
boucles, trois liaisons latérales et vingt raccourcis.

| Famille | Itinéraires | Largeur physique, en unités du monde | Accès |
| --- | ---: | --- | --- |
| Voies communes | 129 | 280 pour les radiales ; 240 pour les liaisons ; 220 pour les boucles ; 180 pour les dessertes ; 80 pour les accès de sites | Trois modes |
| Sentiers à pied | 10 | 52 | À pied uniquement |
| Passages de monture | 10 | 88 | Monture uniquement |
| Corridors sans trace | 13 | 80, comme enveloppe de repérage sur le sol naturel | Trois modes |

Le rayon de collision du joueur est de dix unités à pied et de vingt unités en
véhicule ou en monture. Les largeurs ci-dessus sont celles de la géométrie du
monde, pas des épaisseurs de trait de l'atlas. La carte utilise des traits adaptés
à son échelle afin que les catégories restent lisibles.

### Boucles et liaisons

Chaque région possède une boucle fermée rejoignant les six approches de ses
secteurs. Les boucles comportent des inflexions entre les accès ; les points de
jonction sont partagés avec les dessertes et les raccourcis. Le joueur peut
enchaîner plusieurs secteurs sans revenir obligatoirement à la radiale.

Le réseau conserve les dix liaisons de frontière existantes et ajoute :

- Première Cité ↔ Jungle des Piliers.
- Première Cité ↔ Désert de Verre.
- Jungle des Piliers ↔ Désert de Verre.

Ces trois voies ferment une liaison latérale dans la partie centrale et
méridionale du monde. Le guidage les utilise entre ces régions sans imposer un
passage par la capitale. Les dix grandes radiales restent utiles pour les départs
et les retours.

Les soixante sites demeurent accessibles aux trois modes. Vingt-neuf ont un
itinéraire d'approche supplémentaire comprenant leurs points de rampe ou leur
détour V232 ; les trente et un autres sont déjà placés sur un accès desservi.
Le lot graphique et les interactions V236 sont conservés.

### Raccourcis propres aux régions

Chaque région possède un raccourci à pied et un raccourci de monture. Leur milieu
est situé hors des voies communes. Leur restriction a donc un effet réel et
visible. Pour chacun des vingt passages, le parcours autorisé entre ses extrémités
est plus court que l'alternative commune calculée pour un véhicule.

| Région | À pied uniquement | Monture uniquement |
| --- | --- | --- |
| Couronne Froide | Corniche du givre | Passe des neiges tassées |
| Chaîne des Orages | Sentier des crêtes | Col du basalte |
| Côte du Léviathan | Sentier des falaises | Passe des ossements |
| Réserve Interdite | Sentier des balises | Passe des gardiens |
| Marais Luminescents | Sentier des îlots | Passe des racines |
| Jungle des Piliers | Sentier des piliers | Passe des troncs anciens |
| Désert de Verre | Sentier du verre noir | Passe des dunes fermes |
| Grottes Thermiques | Corniche des fumerolles | Passe des cheminées |
| Marches de Cendre | Sentier des scories | Traversée des cendres froides |
| Première Cité | Sentier des colonnes | Passage des terrasses |

Ces noms décrivent les aménagements de ce jeu. Ils n'annoncent pas une nouvelle
animation de saut, d'escalade ou de franchissement animal.

### Sols sans trace

Les treize corridors naturels comprennent les huit dessertes du Désert de Verre,
ses trois approches de sites élevées, l'accès à la Faille des anciens dans la
Couronne Froide et celui de la Chaussée des cendres dans les Marches de Cendre.
Dans le désert, les destinations incluent les Citernes Hautes, l'Épave vitrifiée,
les Dunes vitrifiées, le Canyon des miroirs et les Fissures du verre noir.

Leurs coordonnées suivent des passages déjà praticables du terrain V231. La V237
ne leur ajoute aucun dégagement de relief ou d'obstacle. Le navigateur n'y peint
aucune chaussée, y compris sur les anciennes approches de sites. L'atlas les
présente en pointillés, et le guidage sélectionné conserve cette distinction.

Une traversée sans trace reste soumise au terrain et à la météo : elle n'accorde
pas le comportement routier ni une protection invisible contre la tempête de
verre. Le joueur suit les repères de la carte, le prochain passage et les éléments
du paysage.

## Accès physique et lecture en jeu

### Une géométrie commune au terrain, au rendu et au guidage

Le catalogue identifie 123 itinéraires comme construits : 103 voies communes et
les vingt raccourcis exclusifs. Leur emprise visible dégage le sol et les obstacles
de décor. Les accotements raccordent progressivement la hauteur sur 180 unités.
Le même échantillonneur sert à la collision, à la hauteur du joueur, aux objets
affichés et aux interactions des sites. Les obstacles retirés du passage sont
également retirés du rendu.

Les vingt-six accès de site communs et les treize corridors naturels restants
ne sont pas déclarés construits. Ils utilisent le terrain existant, avec les
rampes et les détours déjà relevés. Un couloir sans trace ne transforme donc pas
une coulée de lave ou une crevasse en sol praticable invisible.

### Refuser un passage incompatible

Le contrôle examine toute la bande du passage en tenant compte du rayon de
l'acteur. Il examine aussi le segment complet entre les positions de départ et
d'arrivée : un mouvement rapide ne peut pas traverser une bande interdite entre
deux extrémités pourtant libres.

Une intersection effectivement couverte par une voie commune demeure accessible
aux trois modes. La restriction s'applique en quittant ce carrefour pour entrer
dans la branche exclusive. Le refus arrête le déplacement et explique « Passage
réservé aux chasseurs à pied » ou « Passage réservé aux montures ». Il n'ajoute
pas de choc, de dégât d'impact ni d'usure d'accident, et une commande maintenue ne
répète pas indéfiniment le même événement dans le carnet. Les autres phénomènes
de la simulation continuent selon leurs règles.

### Repérer une destination

Le HUD affiche le mode de déplacement et le type de voie présent sous le joueur.
Dans l'atlas, la rubrique **Passages de la région** permet de choisir le milieu
d'un raccourci ou d'un corridor naturel. La liste présente le nom réel du passage
et son accès. Le guidage vers un milieu interdit explique le refus ; il ne
dessine pas de trajet présenté comme utilisable par le mauvais mode.

Les voies communes ont un trait continu sur la carte, les sentiers des tirets
courts, les passages de monture des tirets plus longs et les corridors naturels
des pointillés espacés. Les passages incompatibles sont atténués et portent une
marque de fermeture. Les entrées proches des branches exclusives possèdent des
repères et un libellé de restriction dans la scène. Les surfaces au sol reprennent
les couleurs du biome : grain minéral et joints sur les chaussées, terre et roche
irrégulières sur les sentiers et les passages de monture. Ces derniers ne portent
pas de marquage central. L'identité cartographique reste portée par la légende.

## Contrat technique

- `worldVersion: 231` et `explorationVersion: 232` restent les identités de la
  géographie et des sites. Le champ additionnel `roadNetworkVersion: 237`
  sélectionne le nouveau réseau pour les nouvelles sorties.
- Une sortie active sans ce champ conserve les collisions, le guidage et le
  rendu historiques. Sa reprise ne migre pas silencieusement le terrain.
- Le catalogue versionné partage ses points, largeurs, accès et modifications
  de terrain avec le guidage, la simulation et le renderer.
- Les aménagements de chaussée peuvent dégager leur emprise visible. Un corridor
  sans trace doit rester praticable sur le terrain sous-jacent ; il ne supprime
  pas silencieusement une crevasse ou une coulée de lave.
- Le contrôle d'accès examine le déplacement complet, y compris les croisements
  et les mouvements rapides. Un refus produit une explication et arrête le
  déplacement sans simuler un accident dommageable.
- Le calcul des itinéraires tient compte du mode de déplacement. La progression
  suit ensuite la ligne vérifiée sans reconstruire le graphe à chaque image.

## Reprise et compatibilité

Les nouveaux départs de campagne enregistrent `roadNetworkVersion: 237` avec
leurs paramètres de simulation. Le relevé actif conserve ce champ, sa reprise
le restitue et le règlement de campagne rejoue les mêmes règles. La version
d'un départ déjà enregistré ne peut pas être remplacée au milieu de son historique.

Une sortie V225, V231 ou V232 sans ce champ conserve ses règles historiques.
Pour un relevé de Traversée libre V236, cela comprend le planner V236 et le rendu
antérieur. Le chargement ne lui ajoute pas les nouvelles chaussées, les restrictions
de mode ou le dégagement V237. Les empreintes de quatre rejeux historiques servent
de contrôle de compatibilité comportementale.

Un numéro de réseau inconnu ou une combinaison incompatible avec le monde n'est
pas interprété comme V237. Le relevé concerné reste protégé contre un remplacement
silencieux. L'identité de campagne, le modèle et les conditions du départ restent
soumis aux contrôles de reprise V236.

La durée maximale de trente minutes actives et la limite de vingt mille segments
de commandes ne changent pas. Une reprise conserve le temps déjà utilisé. Le
mode et le modèle sont choisis au départ : la V237 n'ajoute ni changement de monture,
ni embarquement, ni descente de véhicule au milieu d'une sortie.

## Guidage et limites

Le nouveau planner utilise un graphe statique de **468 nœuds et 668 arêtes**. Les
intersections réelles sont reliées, les arêtes incompatibles avec le mode sont
écartées et les segments retenus sont vérifiés avec la physique active. La distance
annoncée suit la ligne parcourue. Le personnage reste contrôlé par le joueur.

Le calcul est relancé lors d'un changement de destination ou d'une sortie du
couloir de guidage, sans reconstruire le graphe à chaque image. Les résultats
de dégagement sont conservés dans un nombre borné de profils de mode et de rayon.
Un raccord à une position hors réseau doit être vérifié avant d'être proposé.
Une recherche peut refuser un point isolé plutôt que d'annoncer un raccourci
direct non contrôlé à travers le relief.

La recherche est bornée à seize raccords candidats dans un rayon de 2 600 unités,
48 000 échantillons par requête et seize chemins alternatifs. Le graphe possède
une limite de 2 048 nœuds. Les six combinaisons possibles de trois modes et de
deux rayons limitent les caches ; les usages normaux emploient trois profils.

Le guidage couvre le terrain et les accès statiques. Il ne prédit pas les mouvements
des ennemis, ne conduit pas automatiquement et ne change pas le mode du joueur
pour emprunter un passage. Les convois, le combat et les autres risques conservent
leurs systèmes propres. Les mesures de tests Node ne constituent pas une mesure
de fréquence d'affichage dans le navigateur.

## Fichiers et vérification

| Domaine | Fichier principal |
| --- | --- |
| Catalogue, largeur, accès, terrain et dégagement communs | `app/game/systems/homeworldRoadNetworkV237.ts` |
| Recherche et progression des itinéraires par mode | `app/game/systems/homeworldTraversalNavigationV237.ts` |
| Mouvement, refus et rejeu versionné | `app/game/systems/homeworldOpenWorldV225.ts` |
| Départs et relevés versionnés | `app/game/MobilityGarage.tsx`, `app/game/systems/homeworldTraversalCheckpointV236.ts` |
| HUD, atlas et sélection des passages | `app/game/HomeworldOpenWorldV225.tsx` |
| Surfaces, repères, carte et absence de trace | `app/game/homeworldTraversalRendererV231.ts` |
| Altitude active des rampes et interactions de sites | `app/game/homeworldTraversalRampProjectionV232.ts`, `app/game/systems/homeworldExplorationV232.ts` |

Ce document est le cadrage unique de cette évolution. Il reprend les contrats
du guide local de développement et les principes de spécification, réalisation
et vérification décrits dans `.ai-tools/README.md`. Il n'atteste pas l'installation
des plugins optionnels Spec Kit ou Superpowers dans le client.

## État de vérification

La dernière exécution combinée a réussi **77 tests sur 77**, sans échec,
annulation ni test ignoré, en 48,890 secondes. Elle couvre notamment 180 parcours
vers les soixante sites, vingt raccourcis exclusifs avec alternative commune,
treize corridors naturels, la compatibilité des anciennes sorties et le rendu.

La [recette V237](qa/homeworld-reseau-v237.md) détaille les commandes, les résultats
et leurs limites. Des essais ciblés dans le navigateur ont observé
le passage à pied, le refus d'un glisseur, la progression d'une monture, un
corridor désertique sans chaussée et une liaison latérale sur l'atlas. Le contrôle
TypeScript strict ciblé des douze fichiers concernés a réussi, avec 735 dépendances
réelles résolues. La recette contient les captures finales du chasseur à pied,
de la monture, du désert et de l'atlas ; la capture de refus, issue de la première
passe, est explicitement distinguée du rendu final.
Les résultats V236 demeurent historiques ; ils ne valent pas validation globale
de V237. Aucune compilation de production complète ni publication n'est affirmée
par cette fiche.

# Monde natal — Chasses souterraines et grandes proies V242

## Contrat de version

Les nouvelles chasses utilisent `huntsVersion: 242` avec les versions de monde
231, exploration 232, routes 237, déplacement 238 et lieux 241. Leur progression
de départ contient le rang, les rapports d’expédition régionaux et les contrats
déjà remis au clan. Cette photographie provient de la campagne ; le checkpoint
conserve les commandes du joueur et reconstruit le combat par rejeu.

Une ancienne visite V241 reste paisible. Ajouter des touches de combat à une
simulation qui n’a pas activé V242 ne crée pas d’ennemi ni de récompense.

Le propriétaire de la simulation est toujours la traversée. Le module
[`homeworldHuntsV242.ts`](../app/game/systems/homeworldHuntsV242.ts) ne remplace ni
ses déplacements, ni ses portails, ni son horloge. Il reçoit une géométrie, des
emplacements d’ennemis et un accès au cheminement. Son résultat est raccordé par
[`homeworldHuntIntegrationV242.ts`](../app/game/systems/homeworldHuntIntegrationV242.ts).

## Contenu des territoires

Les dix régions conservent leurs identités et leurs clans V68. Chaque grotte
possède trois prédateurs dans la galerie haute et trois dans la chambre profonde,
avec un boss supplémentaire dans cette dernière : **70 ennemis sur 20 étages,
dont 10 boss souterrains**.

Chaque extension extérieure utilise huit emplacements de patrouille de trois
ennemis et trois grandes proies : un boss, un géant et un world boss. Cela donne
**27 ennemis par extension**, soit 270 sur les dix territoires. Le catalogue
comprend donc 340 emplacements de combat, dont 40 grandes proies. Les animaux
sont des adaptations originales d’archétypes déjà présents dans le projet ; les
sentinelles des ruines demeurent des automates.

| Région | Boss des profondeurs et dominant extérieur | Géant extérieur | World boss régional |
| --- | --- | --- | --- |
| Marches de Cendre | Brise-Basalte | Dos-de-Fournaise | L’Ancien des Coulées |
| Désert de Verre | Mâchoire de Verre | Briseur de Dunes | L’Ancien sous les Miroirs |
| Jungle des Piliers | Griffe des Piliers | Porte-Canopée | Le Patriarche des Racines |
| Marais Luminescents | Veilleuse des Vasques | Porte-Racines | La Matriarche des Eaux Noires |
| Chaîne des Orages | Serre des Trois Vents | Aile-de-Basalte | L’Ancien des Orages |
| Côte des Léviathans | Brise-Marée | Dos des Profondeurs | Le Grand Veilleur du Ressac |
| Grottes Thermiques | Gueule des Forges Basses | Porte-Cheminées | Le Cœur de la Roche Chaude |
| Couronne Froide | Croc du Dernier Givre | Échine des Hautes Neiges | Le Patriarche du Glacier |
| Ruines de la Première Cité | Serpent des Soubassements | Colosse des Colonnes | La Sentinelle des Premières Chasses |
| Réserve Interdite | Griffe du Confinement | Briseur de l’Arche | L’Apex de la Roche-Voilée |

Le boss souterrain et le dominant extérieur partagent une identité régionale,
mais ils ont des emplacements, des identifiants de prise et une résistance
distincts. Les 40 grandes proies ne prétendent pas représenter 40 jeux de
sprites uniques. Le « world boss » est un événement régional de la campagne
solo, sans serveur multijoueur ni chronomètre partagé entre joueurs.

## Commandes et ressources

Le déplacement garde ses commandes actuelles. **X** emploie les lames de
poignet, **C** tire au plasma et **V** déclenche une esquive. Les commandes
E/F restent dédiées aux interactions et au transport ; la barre d’espace
conserve le freinage.

| Action | Portée / durée | Coût et cadence |
| --- | --- | --- |
| Lames | 110 unités plus le rayon de la cible, cône avant | 46 dégâts avant armure ; 35 pas entre deux attaques. |
| Plasma | 650 unités plus le rayon de la cible, aide de visée dans la direction du chasseur | 58 dégâts avant armure ; 12 énergie ; 48 pas entre deux tirs. |
| Esquive | Jusqu’à 150 unités dans la direction du chasseur ; arrêt au premier obstacle ou corps | 20 énergie ; protection de 24 pas ; récupération de 62 pas ; nouvel appui requis. |

La simulation tourne à 60 pas par seconde. X et C peuvent être maintenus, avec
leurs délais et ressources effectivement appliqués. Maintenir V ne répète pas
l’esquive. L’énergie du chasseur récupère à 5 unités/seconde en présence d’une
menace active, 10 hors combat, en plus du comportement de déplacement existant.
Le tir et l’esquive partagent donc une réserve limitée. Les attaques nécessitent
une ligne de vue : un mur arrête le tir et empêche les dégâts de mêlée.

L’attaque touche la cible vivante la plus proche dans son cône. Les créatures
endormies de l’événement final restent invulnérables jusqu’au déclenchement.
L’armure des boss multiplie les dégâts reçus par 0,62 hors ouverture ; leur
récupération les multiplie par 1,7. Le joueur peut donc gagner du temps en
évitant une attaque puis en frappant pendant cette ouverture.

## Décisions, anticipation et collisions

Chaque ennemi possède des états distincts : repos, poursuite, anticipation,
attaque, récupération, retour et défaite. Le world boss ajoute un état dormant.
Les décisions, le suivi d’un chemin et le déplacement avec collision sont
séparés. Les demandes de chemin sont espacées d’au moins 90 pas ; une absence
de chemin ne relance pas A* à chaque trame.

La première entrée dans un étage accorde 90 pas avant l’acquisition des cibles.
Une attaque commence par une anticipation dont l’origine et la cible sont
figées. Elle ne suit pas silencieusement les derniers mouvements du joueur.
Les formes renvoyées par `huntAttackShapeV242` servent à la fois au rendu de
l’avertissement et au calcul des dégâts :

- **Griffe :** secteur circulaire devant l’ennemi.
- **Charge :** couloir balayé entre l’origine et une cible, raccourci devant un
  obstacle. Le joueur subit un choc seulement quand le corps arrive réellement.
- **Frappe au sol :** disque autour du point visé pendant l’anticipation.
- **Onde :** anneau avec une poche intérieure et un extérieur hors de portée.

Une attaque ne peut blesser qu’une fois. La ligne de vue bloque aussi les
dégâts d’une onde ou d’une frappe derrière une paroi. L’esquive vérifie tout
son déplacement au lieu de sa seule destination. Les ennemis vivants,
y compris le world boss dormant, ont une empreinte physique ; sortir d’un
chevauchement reste permis afin d’éviter d’emprisonner le chasseur.

| Grade | Santé grotte / élite | Dégâts de base | Anticipation | Récupération |
| --- | ---: | ---: | ---: | ---: |
| Prédateur | 82 / 190 | 9 / 14 | 48 pas | 62 pas |
| Boss | 380 / 620 | 18 | 66 pas | 104 pas |
| Géant | extérieur : 1 000 | 27 | 96 pas | 125 pas |
| World boss | extérieur : 1 700 | 34 | 112 pas | 138 pas |

Les grandes proies changent de phase à 60 % puis 30 % de santé. Leur vitesse
de poursuite et leurs dégâts augmentent, mais l’anticipation conserve sa durée.
Le boss alterne griffe et charge ; le géant utilise frappe, onde et charge ;
le world boss combine onde, charge, frappe et une seconde onde. Après une
perte durable de cible ou une sortie de son territoire, l’ennemi regagne son
point d’origine. Sa santé se rétablit seulement lorsqu’il l’a réellement rejoint.

Les deux dominants extérieurs doivent tomber dans la même sortie pour réveiller
le world boss régional. Ce réveil annonce la proie et impose encore un délai
avant son premier engagement. Les autres cartes restent suspendues pendant
qu’un lieu est actif ; leurs ennemis et prises ne sont pas recréés lors d’un
simple aller-retour entre étages.

## Trente contrats et retour au clan

Chaque région possède trois contrats, aux critères observables :

1. **Pistes sous la roche :** atteindre la galerie haute, abattre deux prédateurs
   et relever les marques de passage.
2. **La chasse de la chambre profonde :** rejoindre l’étage profond, abattre
   son boss et consigner le relevé de cet étage.
3. **La grande chasse du territoire :** vaincre le dominant extérieur, le géant
   et le world boss. Dans les ruines, le contrat devient « Les gardiens des
   archives » et distingue les sentinelles mécaniques des proies animales.

Ces objectifs sont disponibles à partir de la visite et suivis sans dialogue
bloquant. Un objectif terminé est **prêt à remettre**. Il n’est **consigné**
qu’au règlement d’un retour physique en lieu sûr. Relever l’étage haut ne
reconnaît jamais le bas, et achever un combat ne valide pas son relevé.

L’extension élite exige trois conditions cumulatives : rang Élite ou Elder,
rapport de la région et contrat profond déjà remis au clan. Le rapport peut
provenir d’une expédition historique, d’un contrat régional V68 terminé ou du
nouveau contrat de galerie remis. Les dix régions possèdent ainsi une voie
réelle de déverrouillage, même lorsque l’ancien registre d’expéditions n’avait
aucune clé pour leur territoire. Les
preuves encore transportées dans une sortie n’ouvrent pas la porte. La même
règle s’applique aux dix régions.

| Récompense | Honneur | Marques du clan | Matériau régional |
| --- | ---: | ---: | ---: |
| Contrat de galerie | 6 | 8 | 2 |
| Contrat profond | 16 | 20 | 4 |
| Contrat élite complet | 40 | 55 | 8 |
| Prédateur ordinaire, au plus cinq par région et sortie | 1 | 0 | 1 |
| Première prise d’un boss nommé | 10 | 10 | 2 |
| Première prise d’un géant | 20 | 18 | 4 |
| Première prise d’un world boss | 35 | 30 | 6 |

Les prises nommées donnent aussi un trophée identifié. Les automates géant et
world boss des ruines rapportent des **fragments de sentinelle** et un **noyau
neutralisé** : aucune récompense d’honneur pour leur mise à mort n’est ajoutée.
L’honneur du contrat de protection des archives demeure un accomplissement
distinct. Ces nombres sont un premier équilibrage du projet, pas une règle
canonique de la franchise.

Un retour de sécurité depuis une grotte, un territoire élite ou une zone
sauvage ne sécurise aucune prise ou récompense de contrat V242. La mort et
l’immobilisation du transport ont le même effet. Le retour physique au clan
reste nécessaire. Le règlement utilise l’état reconstruit depuis les commandes,
jamais un nombre d’ennemis ou un montant fourni par l’interface.

Les contrats et trophées nommés ont des identifiants permanents dédupliqués.
Les prises ordinaires peuvent être chassées à nouveau, dans la limite de cinq
par région et sortie. Le registre de sorties conserve les 200 dernières
identités, comme le registre V229 auquel il est lié. Les récompenses d’un
nouvel envoi de la même sortie déjà consignée ne sont pas appliquées deux fois.

## Vérification et portée des preuves

Les tests de [`homeworld-hunts-v242.test.mjs`](../tests/homeworld-hunts-v242.test.mjs)
exercent les règles de combat, les lignes de vue, les corps, la faiblesse, les
phases, l’éveil, les objectifs, la déduplication et le rejeu déterministe.
[`homeworld-hunt-campaign-v242.test.mjs`](../tests/homeworld-hunt-campaign-v242.test.mjs)
vérifie le raccord aux commandes de la traversée, à ses checkpoints et au
règlement de campagne, avec un parcours physique enregistré jusqu’à une grotte.
Les résultats chiffrés définitifs relèvent du dossier de recette de la V242.

Les tests de simulation ne remplacent pas une inspection des animations,
des proportions et du combat dans le navigateur. Les sprites réutilisés,
leurs adaptations et leur statut de revue artistique sont documentés par
le catalogue graphique V242 ; aucune validation humaine ou fidélité filmique
1:1 ne découle d’un test technique.

# Assaut latéral V243 — diversion observée et contrôle de l’arsenal

## Périmètre et sources

V243 ajoute **OR003 et OR024**, soit **13 contrats raccordés à 12 graphes latéraux**. OR019 reprend un terrain et ses personnes conservées ; il ne possède pas une treizième carte. Les 300 variantes du catalogue V120 ne deviennent pas autant de cartes achevées.

La référence de contenu est `app/game/systems/clanWarVariantAtlasV120.ts`, sans modification de ses champs. OR003 et OR024 appartiennent à sa famille `original`, portent `canonClaim: false` et n’ont ni œuvre ni continuité de référence. Les coordonnées, durées, points de contact, caractéristiques des dispositifs et recettes de test sont des décisions d’exercice. Elles ne constituent pas une règle canonique Predator.

La lecture culturelle suit les garde-fous du chantier PR236, révision `225cdaa8d5677b6c756aa3c98d875b85aaff4e83` : mandat attribué à un clan, acteurs distincts, savoir lié à ce qui a réellement été observé, personnes et matériels conservés. Une restriction locale sur les armes n’est pas transformée en morale universelle, jugement rituel ou statut automatique de Bad Blood.

| Contrat source | Exigence conservée | Réalisation V243 |
| --- | --- | --- |
| OR003, « Détourner les éclaireurs » | Attirer un groupe hors de sa position sans sacrifier d’équipe | Une patrouille réellement issue du budget du territoire peut trouver la piste, changer de destination et parcourir le graphe ; une perte de formation alliée fait échouer le mandat. |
| OR003 | Guet neutralisé après le leurre ; alerte avant déplacement = échec | Le poste reste verrouillé tant qu’un membre vivant n’a pas constaté le déplacement. Une patrouille voyant le poseur pendant la fabrication donne l’alerte. |
| OR003 | Empreintes artificielles ; soldats non remplacés | U01 consacre trois échanges au contact à la piste. La patrouille garde son identifiant et son rôle source, même si elle est neutralisée pendant son premier échange. |
| OR003 | Fjords à particules, marais à îlots mobiles, crue dans une faille | Masse opaque, accès inférieur et îlots supérieurs, crue fermant réellement le passage inférieur ; calage artisanal facultatif. |
| OR024, « Contrôle de l’arsenal » | Surveiller un dépôt et empêcher la distribution aux renforts | Inspection au contact, fermeture mécanique par U20, confirmation sur le poste de surveillance et retour physique. |
| OR024 | Une équipe peut couper seulement la distribution ; armes non identifiées inutilisables | La consigne appartient au clan mandant. Le râtelier reste fermé, sans prélèvement, changement d’équipement, recrutement ou crédit d’arsenal. Propriétaire et provenance ne sont pas inventés après inspection du raccord. |
| OR024 | Explosion condamnant le chemin de vie | Destruction réelle du dépôt, souffle sur les corps proches, traitement normal des pertes et patients, arête fermée et volume de gravats opaque. |
| OR024 | Îles de sel entre chenaux alternés, cavernes lumineuses, pluie d’eau salée | Chenal inférieur submergé pendant la pluie, accès supérieur conservé, graphes de navigation recalculés. |

Le système électrique générique évoqué dans le catalogue n’est pas un nouveau réseau complet dans ces deux cartes : les interventions ajoutées ici sont mécaniques. La pluie et la crue sont des phases déterministes du graphe, pas une simulation hydrologique. Le décor de caverne et les props accompagnent les points physiques ; la scène ne prétend pas produire tous les biomes du générateur de planète.

## OR003 : de la pose au constat

Le module `clanWarAssaultDiversionV243.ts` distingue cinq faits :

1. La piste est posée par une formation U01 présente, visible et disponible, après paiement de 4 AP et trois échanges de travail sans mouvement, impact ou contestation.
2. La patrouille source aperçoit effectivement la piste par sa portée visuelle et une ligne de vue libre. Sa position au moment de la découverte est mémorisée dans la simulation.
3. Elle s’écarte réellement de sa position, d’au moins cinq unités depuis ce point et dix depuis le guet, en réduisant sa distance à la piste d’au moins quatre unités. Une marche sans rapprochement du leurre ne suffit pas.
4. Un membre vivant du détachement la voit ensuite. Seul ce constat produit un reçu public, daté, avec son observateur et la position vue.
5. U01, U05 ou U20 rejoint le guet, le neutralise pendant trois échanges, puis toutes les formations commandées reviennent et paient leur extraction.

Les étapes 2 et 3 sont des états internes nécessaires à la reprise de la simulation. Elles ne sont ni affichées comme compteur ni transformées en position adverse actuelle. À l’échange 45 de la route native, la patrouille a trouvé la piste puis s’est déplacée, mais aucun membre du joueur ne la voit encore : le guet demeure indisponible et le texte indique qu’aucun déplacement n’a été constaté. Le reçu à l’échange 50 reste explicitement une observation passée lorsque la patrouille quitte ensuite le champ de vision.

Une cible adverse directement visible garde la priorité dans la navigation de la patrouille ; le leurre ne permet pas de suivre un joueur caché à travers le relief. Une patrouille neutralisée avant son détournement fait échouer le mandat. La logique ne prend pas une autre unité pour la remplacer.

Le passage inférieur est averti à 60 et fermé par la crue à 76. Les îlots supérieurs restent praticables. U20 peut caler le passage en quatre échanges, y compris au cours d’un secours ultérieur. Cet artisan est facultatif pour OR003 : l’obligation d’affectation des artisans ne concerne que les postes obligatoires dont U20 est l’unique rôle admis.

## OR024 : distribution, pluie, destruction et secours

U01 ou U05 examine le raccord pendant trois échanges. U20 ferme ensuite la vanne pendant quatre échanges. Une formation confirme enfin la surveillance depuis le poste oriental pendant quatre échanges. Chaque intervention coûte 4 AP ; l’extraction coûte toujours 10 AP par formation.

Les territoires V6 présents ont une garnison de 1 PC. Sans contrainte de sortie, leur unique détachement était déjà entré au huitième échange, avant que l’équipe puisse atteindre la vanne. Le dépôt possède donc un **créneau de distribution annoncé à l’échange 52**. La logique retient le détachement source jusqu’à cette sortie : son rôle, ses membres effectifs, son budget PC et son enregistrement V140 ne changent pas. Une vanne coupée ou un dépôt détruit empêche cette entrée ; aucun adversaire déjà présent n’est supprimé. Le test compare la même sauvegarde avant le créneau avec une vanne ouverte puis fermée et vérifie aussi la coupure après une arrivée réelle.

La pluie salée submerge le centre du chenal inférieur de 34 inclus à 58 exclus. Le trajet supérieur demeure ouvert. Une formation déjà dans le chenal conserve sa position et peut se retirer vers la rive qu’elle occupe ; aucun passage ne traverse le centre fermé. Les deux rives peuvent toujours être reliées par le détour supérieur lorsque le gabarit et les corps présents le permettent.

Le dépôt peut subir des tirs dirigés ordinaires : portée, vue, obstacle humain, cadence et 12 AP par tir sont contrôlés par les commandes existantes. Il possède 18 PV. Sa destruction ferme le chenal et active les gravats. Au prochain échange, un souffle unique de 6 PV maximum touche les acteurs réels à moins de 12 unités, selon l’occlusion. Il est appliqué avant le traitement des formations vaincues et des patients. L’échec est consigné une seule fois.

Le site conservé comprend l’état du dépôt, la coupure éventuellement déjà accomplie, le temps écoulé, les couverts, les positions et la disponibilité des personnes. OR019 ne relance ni l’explosion ni l’ancien objectif. Un artisan existant peut déblayer le chenal en cinq échanges au contact de sa rive occidentale. Le déblaiement rouvre la navigation et désactive l’obstacle opaque ; le dépôt reste détruit et l’ancien rapport reste un échec. Les patients éventuels exigent toujours une véritable équipe U17 disposant de deux porteurs aptes.

## Présentation et connaissances

Le stage consomme les mêmes postes et arêtes que les commandes. Les nouveaux props sont : `mission-false-trail`, `mission-arsenal-rack-closed`, `mission-arsenal-feed-open` et `mission-arsenal-feed-closed`. La piste est dessinée au sol seulement après sa pose. Le dépôt et son inspection partagent un seul râtelier. La vanne garde une échelle commune dans ses deux états. Les accessoires inconnus ne se matérialisent qu’en vue actuelle ; un emplacement annoncé par le briefing reste un marqueur de poste signalé.

Les animations de travail ne se déclenchent qu’à partir d’un reçu de travail ou d’achèvement : lecture de piste pour U01/U05, intervention artisanale pour U20. Une animation spécialisée peut conserver le repli visuel déjà prévu par le résolveur pour les rôles sans séquence correspondante ; elle ne crée pas une action simulée supplémentaire. Les nouveaux contrats ont une ambiance froide ou de caverne et ne conservent pas les grands végétaux de premier plan de la scène de jungle.

La commande de destruction annonce expressément le risque d’explosion et l’échec du mandat. Le panneau ne prétend pas identifier une arme, un propriétaire ou une provenance à partir du sprite du râtelier. La fin de ces deux mandats n’accorde aucune pression militaire globale supplémentaire.

## Sauvegarde et compatibilité

La version d’archive du terrain reste 238. `diversionV243` et `arsenalV243` sont présents uniquement sur leurs deux cartes et exigés lorsqu’elles sont chargées. Les anciens graphes et leurs archives conservent leur schéma ; aucune migration générale n’ajoute un événement V243 à un contrat ancien.

Le lecteur contrôle les identités, rôles, temps, ordre des interventions, positions sur le graphe, cohérence des postes et correspondance de la patrouille avec une vague source. OR019 conserve les deux nouveaux sous-états historiques à l’identique. Seul le travail de secours autorisé sur les postes peut progresser. Une sauvegarde de commande entre le dernier tir sur le dépôt et l’échange du souffle est admise avec sa cadence de tir ; un site terminal sans reçu d’explosion ne l’est pas.

Ces contrôles de cohérence ne sont pas une preuve cryptographique de tout l’historique d’une sauvegarde modifiée à la main. Les recettes publiques séparées constituent la preuve reproductible des parcours natifs.

## Preuves reproductibles

Commandes depuis la racine du dépôt :

```sh
node scripts/qa-clan-war-assault-v243.mjs
node --test --test-reporter=tap tests/clan-war-assault-diversion-v243.test.mjs
```

La première écrit `docs/qa/clan-war-assault-v243/native-routes.json` et les instantanés de terrain dans `artifacts/clan-war-v243/`. Chaque commande acceptée est suivie d’une sérialisation/relecture du lecteur public. Chaque recette est ensuite rejouée et ses empreintes déterministes sont vérifiées.

| Parcours public | Composition initiale source | Résultat et jalons |
| --- | --- | --- |
| OR003 | Deux U01 et un U07 | Piste 19, perception rivale 42, déplacement 45, constat allié 50, retour avec victoire à 96. |
| OR024 | U07, U01, U20 | Inspection 22, coupure avant 52, surveillance puis retour avec victoire à 74 ; aucune entrée de la vague retenue. |
| Destruction OR024 puis OR019 | Mêmes U07, U01, U20 ; U20 reste non déployé pendant le premier mandat | Explosion à 33, scout de 8 à 2 PV, échec et positions conservés ; l’U20 existant rejoint les deux mêmes formations après déblaiement et revient en 83 échanges. |

La composition initiale est une fixture d’exercice explicitement choisie parmi les rôles V6 inchangés. Après le début, aucun déplacement, AP, santé, ressource ou adversaire n’est modifié en dehors des commandes publiques. Les fixtures unitaires qui isolent un impact létal, un franchissement à l’instant de fermeture ou une falsification JSON sont distinctes et signalées comme telles dans les tests.

Les 18 tests V243 vérifient les sources, rôles, interventions, connaissances, alerte, absence de remplacement de la patrouille, effets du relief et de la météo, coupure avant et après arrivée, pertes/patients réels, falsifications, reprises et trois parcours natifs. Les validations de navigateur, de rendu, d’art et le bilan commun TypeScript/régression appartiennent au reçu global V243 ; ce document ne les revendique pas à leur place.

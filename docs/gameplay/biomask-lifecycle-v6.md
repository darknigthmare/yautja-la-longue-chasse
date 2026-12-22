# Cycle du biomask — V6 : déplacements, gestes et contacts matériels

Révision du 11 décembre 2026, à la suite de la [V5](biomask-lifecycle-v5.md).
Le périmètre reste le même objet physique possédé par le chasseur : les réactions
au sol ne créent ni équipement supplémentaire, ni réparation, ni dégât corporel.

## Comportement en jeu

Un impact matériel admis peut pousser la coque, lui donner un petit saut et une
rotation amortie. La position utilisée pour le dessin, les coups suivants, la
récupération et la sauvegarde est la position réellement atteinte. L'angle final
reste visible lorsque le mouvement s'arrête. Le masque cassé conserve ces mêmes
réactions et reste récupérable à zéro d'intégrité.

Le joueur attend l'immobilisation avant de ramasser la pièce. Si un coup atteint
le masque pendant que la main s'en approche, le geste est interrompu ; une nouvelle
demande est nécessaire après l'arrêt. Après le transfert dans l'inventaire, les
contacts au sol sont refusés. La main conserve l'orientation de la coque au début
du ramassage, même lorsque le personnage regarde à gauche, puis la redresse pendant
le rangement. L'état d'usure est conservé.

La dépose volontaire garde le geste existant du cycle V1. La V6 ajoute la réaction
aux coups effectivement reçus une fois l'objet déposé ; elle ne prétend pas simuler
la chute libre initiale depuis chaque position possible de la main.

## Attaques raccordées

Les contacts V4/V5 demeurent : projectiles, tirs des Îles, explosions disposant
d'un volume matériel, frappes de l'arsenal et attaques Canvas. La V6 raccorde aussi
les producteurs suivants aux collisions de la coque.

| Producteur | Action matérielle ajoutée | Priorités conservées |
| --- | --- | --- |
| Chasse libre des Îles | Morsures ordinaires et légendaires contre le joueur ou un compagnon | Corps et obstacles rencontrés avant la coque |
| Chasse inversée | Faune et coup d'un duel réellement engagé | Portée et cadence de l'action existante |
| Population des Îles | Chiens et acteurs dont l'action est une mêlée | Un seul tirage de précision ; aucun dommage corporel si la coque intercepte |
| Faune du monde vivant | Morsures visant le joueur ou un compagnon visible | Perception et couvert réels du terrain |
| Soutiens du chasseur | Morsure du chien et frappe d'un compagnon | Action et délai consommés, aucun crédit de proie ni riposte corporelle inventés |

Les balayages sont des adaptations explicites : morsure basse et frappe descendante,
rayon de 0,10 m, portée fournie par le producteur. Une frappe sur la face supérieure
peut donner une impulsion verticale sans translation horizontale. Aucun cercle de
dégâts général n'est ajouté autour du masque. Voir le [détail des producteurs](isles-material-strikes-v6.md).

## Mouvement et terrain

Le [module physique déterministe](biomask-ground-motion-v6.md) utilise un pas fixe
de 1/120 seconde et refuse un rattrapage supérieur à 0,25 seconde. Les hôtes gardent
la décision sur les sols, les parois et les limites du monde.

Dans HuntCanvas, les appuis proviennent des plateformes et du sol de la scène ;
les bords mesurés du sprite servent aux contrôles de passage contre les couverts.
Dans les Îles, les coordonnées du cycle sont converties à 160 pixels par mètre
sur le plan X/Z, et l'élévation du support reste distincte. Les contrôles utilisent
le terrain praticable et, lorsqu'elle est disponible, l'enveloppe native mesurée.
Un appui absent, l'eau ou une différence de hauteur non admise arrêtent le déplacement
horizontal. Ils ne produisent pas une position de sol fictive.

Les coefficients sont des réglages de gameplay originaux. Les réactions ne sont
pas une mesure de la masse, du centre de gravité ou de l'élasticité de chaque
biomask du catalogue. Les grandes chutes depuis une corniche, le flottement et
l'enfoncement dans des sols meubles ne sont pas simulés par cette version.

## Dessin, collision et son

HuntCanvas emploie la même matrice de rotation et de hauteur pour le dessin natif
et le rectangle de collision. Les Îles gardent une copie bitmap neutre : le plan
Three reçoit le mouvement autour de son point de prise, tandis que les coins de
collision sont recalculés depuis l'alpha mesuré. Le déplacement, la caméra et la
rotation ne déclenchent pas une nouvelle lecture de pixels à chaque image. Voir
la [spécification de présentation](biomask-ground-presentation-v6.md).

Les rebonds et les parois emploient les sons matériels existants. Un seul son
d'impact, celui du contact le plus fort, est retenu par pas d'hôte : le protocole
audio accepte ainsi le cas où une paroi et un rebond surviennent ensemble.
Les rebonds n'appliquent aucun dégât d'intégrité supplémentaire. Les canaux des
Îles restent positionnels et s'arrêtent à la pause, à la perte de visibilité et
à la fermeture. Ces sons synthétiques ne sont pas des enregistrements des films.

## Sauvegarde et lecture distante

| Donnée | Règle |
| --- | --- |
| `mask.groundMotionV6` | Extension facultative, admise uniquement sur un masque au sol |
| Position et intégrité | Identité et usure du même objet conservées |
| Vitesses, hauteur, angle, âge et reste de pas | Sérialisés exactement pour une reprise en mouvement |
| `operation.groundAngleV6` | Angle du masque conservé pendant le geste de récupération |
| Ancienne sauvegarde sans extension | Toujours lisible |
| Mouvement fourni mais invalide | Sauvegarde refusée, sans effacer silencieusement les dégâts |
| Pause, décès ou autre terrain | Aucune progression de la physique au sol |
| Lecture réseau | Copie de présentation, sans autorité pour endommager ou récupérer l'objet distant |

L'export des Îles interrompt un geste de main sur une copie de sauvegarde, car la
session suivante repart d'un point d'apparition. Il n'avance pas le masque au sol
et ne supprime pas sa vitesse ou le reste du pas. Une reconnexion ou une lecture
de snapshot ne déclenche aucun nouveau son. Le budget réseau historique reste à
2 048 octets UTF-8 ; une extension V6 valide dispose de 512 octets supplémentaires.
Le [contrat réseau](biomask-motion-network-v6.md) détaille les formes fermées.

## Validation et limites

Les exécutions, leurs sources et les essais interrompus sont conservés dans le
[dossier de vérification V6](../../production/biomask-lifecycle-v6/README.md).
Il distingue le moteur pur, les vrais hôtes, les transports WebSocket, les matrices
de présentation, les parcours Chromium et les contrôles TypeScript.

Le harnais du test de reprise V142 du gantelet charge désormais les véritables
helpers actuels de GameClient. Ses sept scénarios sont conservés. Cette réparation
de test n'est pas assimilée à la réussite de tout le workflow du dépôt.

Restent hors de cette tranche : les trous balistiques dans une coque creuse,
les fragments séparés après casse, la prédation instantanée entre animaux, les
pièges Reverse définis par leur déclencheur et l'enveloppe verticale de son
autodestruction terminale. Le catalogue complet des gestes, sources audio et
silhouettes n'est pas certifié image et son 1:1 par ces essais techniques.

# Réserves — embuscades depuis la canopée

## Intention et périmètre

Ce lot prolonge la [canopée, les couverts et les trois plans du terrain](reserve-hunt-habitat-v1.md).
Le chasseur peut préparer une attaque depuis une ramure, engager sa trajectoire
vers un point au sol, toucher ou manquer une proie, puis reprendre la chasse après
une récupération réelle. Les rivaux Yautja disposent des liaisons entre branches
déjà inscrites dans le terrain. Les coordonnées des arbres et les anciens contrats
de chasse ne sont pas remplacés.

Le périmètre reste celui des mondes Réserve et de leur simulation hybride :
préparation, terrain, perception, interactions et persistance. Il ne valide pas
une campagne entière, l'ensemble des interfaces du jeu, ni une fidélité artistique
« AAA » ou une reproduction canonique intégrale.

## Attaque plongeante

L'intention est explicite et distincte du bond de ramure. Le joueur choisit
neutraliser ou frapper, depuis un appui autorisé et sur un contact réellement
visible. Une silhouette révélée uniquement par le scanner ne fournit pas de
cible au plongeon.

Au déclenchement, la simulation conserve l'identité de la cible et son point au
sol. Elle déplace ensuite le chasseur vers ce point. Elle ne recalcule pas une
position d'arrivée sur la proie à chaque image. Un déplacement, une sortie de
scène ou une résolution de la proie par un allié peut donc faire manquer le coup.
Le marqueur du terrain utilise le même point verrouillé que la simulation.

| Étape | Règle de ce lot |
| --- | --- |
| Préparation | 12 ticks de simulation ; l'engagement devient perceptible. |
| Coût | 18 points d'énergie, payés une seule fois à l'engagement. |
| Trajectoire | Durée calculée selon le trajet, au moins 18 ticks et plafonnée à 30 ; position et altitude progressent physiquement. |
| Impact | Résolution sur la cible engagée, à sa position réelle, dans la même scène. |
| Récupération | 30 ticks conservés dans le contrat de canopée. |
| Capture | Action séparée au sol après neutralisation et récupération. |

La simulation tourne à 30 ticks par seconde. Ces nombres sont des paramètres
de gameplay originaux. Les règles d'équipement, de vulnérabilité et d'honneur
restent applicables : le plongeon ne confère pas d'invulnérabilité et ne fabrique
pas une capture ou un trophée automatiquement.

## Rivaux et couverts

Les rivaux ne disposent pas d'un déplacement libre entre tous les arbres.
Ils choisissent une liaison existante et effectuent la même traversée physique
que celle décrite par le terrain. Leur choix s'appuie sur leur perception et
leur dernière observation datée. Les positions cachées du chasseur ne sont pas
une source d'information permanente pour ces décisions.

La contrainte de récupération et l'historique de leurs sauts empêchent les
allers-retours immédiats entre les mêmes ramures. Le retour au sol reste possible,
y compris lorsqu'un rival est neutralisé dans un arbre.

## Interface et cohérence des interactions

Le terrain représente la préparation, le point de réception, le vol, l'impact
ou le coup manqué, puis la récupération. Le clavier et les boutons tactiles
émettent la même intention de gameplay ; un clic bref doit suffire. Le mode
de mouvement réduit conserve les informations de cible et de phase.

| Intention | Clavier par défaut | Bouton accessible |
| --- | --- | --- |
| Bond entre ramures reliées | Espace + direction | Bondir |
| Plongeon de neutralisation | Bas + J | Neutraliser en chute |
| Frappe plongeante | Bas + K | Frapper en chute |
| Retour au pied de l'arbre | E | Descendre |

Ces accords suivent les commandes remappées. La sélection d'une action de
plongeon affiche son point de réception ; le HUD reste à l'échelle de l'écran.
Le choix de neutralisation et de frappe reste explicite. Un accord maintenu
ne doit pas se transformer en tir classique lorsqu'un plongeon est impossible.
Une nouvelle activation après reprise garde son intention jusqu'au tick de
relâchement nécessaire.

Les avertissements d'attaque imminente et d'entrave passent avant le conseil de
grimper ou de descendre. Les tirs verticaux utilisent leur véritable catégorie
d'arme et leur différence d'altitude pour afficher le projectile approprié.

La capture dispose d'un prédicat commun à l'intention, au calcul de progression
et au conseil de l'interface. Sur ce nouveau contrat, elle exige un segment
physique libre et n'est pas disponible pendant un plongeon ou sa récupération.
La proximité autour d'un angle d'obstacle ne suffit plus à fermer le caisson.

## Versionnement et reprise

Le nouveau lancement demande explicitement :

```ts
{
  type: 'launch',
  layout: 'hybrid-v2',
  encounterRules: 'tactics-v1',
  terrainRules: 'habitat-v2'
}
```

Il conserve `hybrid.habitat.version === 1` et ajoute `hybrid.canopy.version === 1`.
Les champs historiques et les coordonnées du catalogue d'habitat restent inchangés.
L'extension ne peut être engagée qu'à l'insertion initiale. Les sorties V1, V2,
tactiques et `habitat-v1` conservent leurs règles. Le writer refuse une intention
`dive` sur ces anciens contrats.

La sauvegarde enregistre les échéances et les coordonnées de l'action, son
résultat déjà résolu et l'état des rivaux. Une reprise ne redéclenche ni le coût
ni l'impact. Le writer canonique rejoue les entrées, vérifie le successeur et
conserve la transaction avec le manifeste et les marques du clan.

## Références et adaptation

La page officielle de [Predator: Hunting Grounds](https://predator.illfonic.com/about/)
présente le déplacement Predkour entre branches, la préparation d'embuscades en
hauteur et les attaques depuis les arbres. Elle fournit une référence de
comportement et de mise en scène ; elle n'établit pas nos durées, dégâts,
coordonnées, contraintes de capture ou règles d'IA comme des faits universels
des films et comics Predator.

Les ressources natives, les identités de proies et les choix de présentation
suivent le lot habitat précédent. Les cartes et réglages décrits ici sont des
adaptations originales au moteur du projet.

Les méthodes appliquées sont les guides `game-feel` et `save-systems` épinglés
dans [le manifeste du projet](../gamedev-skill-sources.json), selon les contrats
du [guide de développement](../GAMEDEV_AGENT_GUIDE.md).

## Vérification

La preuve de ce lot doit identifier son commit source, ses suites comportementales,
la comparaison des quatre anciens contrats, les interactions navigateur et les
captures relues. La preuve historique du lot habitat conserve sa propre provenance.

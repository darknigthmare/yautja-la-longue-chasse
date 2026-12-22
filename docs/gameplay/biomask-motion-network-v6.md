# Biomask V6 — lecture distante du mouvement au sol

## Contrat de transport

Le message physique conserve son enveloppe `v: 1`, sa session de présentation,
sa révision d’apparence et sa séquence. La V6 ajoute deux champs facultatifs dans
la pièce déjà existante ; elle ne crée aucun projectile ni autre objet possédé.

| Champ | Données conservées | Présence admise |
| --- | --- | --- |
| `mask.groundMotionV6` | `version: 6`, `vx`, `vy`, `lift`, `vz`, `angle`, `spin`, `age`, `remainder` | Pièce au sol ; aucune opération simultanée lorsque le mouvement est actif |
| `mask.operation.groundAngleV6` | Angle de repos en radians | Récupération uniquement, y compris après le transfert de la pièce vers le rangement |

Les coordonnées du contact restent dans `mask.ground`. Les vitesses, la hauteur,
la rotation et le reste de pas sont transmis sans arrondi ni conversion d’unité.
Le moteur local utilise des pixels de cycle de vie ; la scène Îles applique sa
conversion habituelle de 160 pixels par mètre. Les limites numériques et les
combinaisons d’états sont celles du normaliseur de cycle de vie V6.

`islesBiomaskNetworkV3.ts` impose une forme fermée avant cette normalisation,
y compris dans les deux extensions. Propriétés inconnues, accesseurs,
symboles et prototypes inhabituels sont refusés. Une version future, une valeur
non finie ou un mouvement partiel invalide fait refuser le paquet entier ; aucun
masque neuf ne remplace alors la pièce usée déjà affichée.

L’absence de mouvement, ou sa valeur `null` dans une donnée ancienne, donne le
repos conservateur sans ajouter de champ à la sortie historique. Le plafond
historique reste de **2 048 octets UTF-8**. Un état portant effectivement la
motion V6 ou l’angle de récupération dispose de **2 560 octets**, métadonnées de
paquet comprises. Le supplément de 512 octets est conditionnel ; un champ nul
n’ouvre pas ce budget. Les enveloppes WebSocket et Realtime restent inchangées.

## Lecture et rendu

La piste de présentation garde les snapshots confirmés, avec son retard existant
de 150 ms. Elle peut toujours interpoler l’avancement d’un même geste entre deux
échantillons compatibles. Le déplacement au sol, la rotation et le reste de pas
ne sont ni interpolés ni avancés chez l’observateur. Une coupure, une pause ou
une arrivée tardive ne produit donc aucune collision ni son supplémentaire.
L’angle de repos reste exactement celui transmis, même longtemps après la
dernière réception.

`islesRemoteHunterV269.ts` fournit à l’entité de sol une copie de
`biomaskMotionV6`. La géométrie de scène applique sa hauteur et sa rotation ;
le bitmap natif de l’objet conserve son ancre statique, pour éviter de les
appliquer deux fois et de refaire une lecture alpha à chaque pas. La pièce
reste rattachée au propriétaire et au terrain reçus. Le déplacement ou la
rotation de l’observateur ne modifie pas son ancre mondiale.

## Autorité et vérification

Les paquets ne commandent ni dégâts, ni impulsion, ni réparation, ni récupération
d’une pièce étrangère. Les contrôles existants de membre, session, révision,
identité de masque et séquence restent en place. La normalisation et la lecture
produisent des copies : modifier une vue ou une entité de rendu ne modifie pas
le snapshot admis, l’état local possédé ou sa condition.

`tests/isles-biomask-motion-network-v6.test.mjs` couvre les données historiques,
la fidélité des nombres, la récupération avant/après transfert, les formes
malformées et les accesseurs, les versions futures, le budget UTF-8 complet,
la pause, les baselines, les copies de rendu et les limites d’autorité. Un cas
utilise le service de salle et de vrais clients WebSocket de production pour
vérifier mouvement, pause, arrivée tardive, reconnexion et absence de son rejoué.
Les décodeurs de salle et Realtime sont exercés séparément. Ces tests vérifient
le transport et l’état ; ils ne constituent pas une revue artistique du rendu
ni une mesure réseau sur Internet.

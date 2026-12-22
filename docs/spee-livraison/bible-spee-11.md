# SPEE 11 · Deux vaisseaux, une Terre

La baie s’ouvre sur le limbe bleu. La navette franchit le seuil. Au lieu d’amorcer la rentrée, elle poursuit son élan dans le silence de l’orbite. Le pilote choisit son cap. Le vaisseau de clan attend au point de départ.

**Premier essai en trois minutes.** Choisis **Vaisseau-mère**, avance avec **Z** ou **W**, puis freine avec **X**. Presse **E** pour rejoindre le hangar. Avance au milieu de la rampe et presse **E** au siège, puis **E** pour sortir. Quand la caméra passe derrière les moteurs, laisse défiler les 7,5 secondes de départ. Après séparation, tourne avec les flèches. **H** rappelle la navette vers le sas. **F** accélère la manœuvre.

## Prendre le cap à bord du vaisseau de clan

Le [vaisseau-mère](vaisseau-mere.md) mesure 600 m d’envergure. Les six réacteurs balisent la poupe. La passerelle domine l’ouverture du hangar. En caméra arrière, la Terre reste sous les ailes lorsque le pilote longe l’horizon à assiette nulle. En vue subjective, le pupitre indique le cap, l’altitude et la vitesse.

Sur une nouvelle partie, la carte s’ouvre près de Monaco. Ce repère sert à cadrer l’atlas. Si tu rejoins directement le hangar sans confirmer de site, le cockpit indique **Vol libre**. Pour lancer la mission classique, choisis explicitement un site. Tu peux aussi abandonner la destination au siège avec **Sans destination**.

| Commande | Effet en vol spatial |
| --- | --- |
| ZQSD ou WASD | Poussée avant, arrière et latérale |
| Espace et C | Poussée verticale |
| Flèches ou glissement | Cap et assiette |
| Maj | Poussée renforcée |
| X | Annuler le guidage et freiner |
| V | Caméra arrière ou poste de pilotage |
| F | Accélérer le temps ou revenir à ×1 |
| P | Carte de la Terre |
| R | Engager ou couper le guidage vers la cible |
| E | Depuis la passerelle, stabiliser le vaisseau et rejoindre le hangar. En navette, rejoindre la cible et descendre |
| H | Depuis la navette, retour au sas. En survol lié, remontée vers l’espace |

Les deux appareils évoluent dans le référentiel terrestre. Le pilote commande une propulsion capable de tenir une position au-dessus du sol. Le vaisseau-mère peut descendre jusqu’à 160 km. La navette bascule en vol planétaire quand elle franchit 120 km en descente manuelle. Le plafond de la zone spatiale terrestre est de 20 000 km. Le système solaire conserve ses [transferts interplanétaires](vol-hors-terre.md) guidés.

## Lire la Terre depuis l’espace

Ouvre la carte avec **P**. Touche le globe ou choisis **GPS**. La latitude va de −90 à 90°, la longitude de −180 à 180°, positive vers l’est. La visée porte sur l’ellipsoïde WGS84. Seuls les repères effectivement touchés à l’écran sélectionnent leur site. Une mer ou un lac reste survolable. Le système de pose contrôle le sol séparément.

**Zoom local** cadre la zone à 2 500 m ou conserve un cadrage déjà plus proche. La molette, le pincement et les boutons de zoom permettent d’atteindre une altitude de vue de 150 m. La réglette mesure la distance au centre du plan tangent. La carte et le vol n’utilisent pas la même hauteur de référence. Le vol distingue l’altitude au-dessus du niveau moyen de la mer et la garde au sol.

| Couche | Chargement et précision |
| --- | --- |
| Carte embarquée | Images NASA, relief NOAA, eaux et côtes Natural Earth. Le moteur recalcule les contours au zoom. Les données de fond restent de résolution variable. |
| Satellite HD en ligne | [Sentinel-2 de 2016](globe-detail.md), fenêtre de 4 × 4 tuiles maximum, zoom 14 maximum. La mosaïque se renouvelle autour de la caméra en atlas et en vol. |
| Routes et bâtiments en ligne | [OpenFreeMap et OpenStreetMap](tuiles-osm.md). Neuf tuiles vectorielles au maximum, projetées sur une couche de 2 048 × 2 048 pixels recadrée au zoom. La sélection prépare la zone et le déplacement renouvelle la fenêtre. |
| Terrain jouable | La proximité déclenche le chargement du relief, des bâtiments et des obstacles. Les quartiers embarqués et importés ont priorité. Les [fichiers HGT et Terrarium](dem-planete.md) complètent le relief. |

Les deux options réseau sont indépendantes et désactivées au départ. Leur activation transmet les identifiants des tuiles au fournisseur concerné. Sans réseau, en cas d’erreur de service et au-delà de la couverture Mercator vers les pôles, les données embarquées prennent le relais. Les contours peuvent rester nets alors que les photos du terrain manquent de détails. La hauteur de caméra minimale ne mesure pas la résolution au sol des sources.

## Descendre sur le point choisi

Pour reproduire le vol de contrôle, pars de **52,52° N, 13,405° E**. En navette, ouvre la carte et saisis **52,53** et **13,46**. Choisis **Descendre ici**. Le pilote automatique rejoint d’abord ces coordonnées, stabilise la navette et commence la rentrée. La position à lire sur le masque est **52,53000° N, 13,46000° E**. Sur un clavier utilisant le point décimal, saisis 52.53 et 13.46.

**Mettre le cap** s’arrête à la verticale de la cible. Tu peux alors inspecter le terrain et lancer la descente avec **E**. Une commande de poussée rend le pilotage manuel. **F** modifie le temps simulé. Le multiplicateur se réduit près du vaisseau-mère et de la cible.

Depuis l’atlas de départ, **Survoler ce point en 3D** ouvre directement un vol d’exploration près du sol. Pour un parcours continu avec le même appareil, pars du hangar en vol libre. La sortie liée est conservée dans la sauvegarde de la navette, séparément du signet d’exploration.

Les missions historiques comme **Riviera** et **Sous le viaduc** conservent leurs objectifs et leurs cartes locales. Pour les jouer, sélectionne-les avant le lancement guidé. Le survol mondial n’attribue aucun relevé de mission à la place du joueur.

## Le masque, le quai et le relief

À Monaco, le bassin reste au niveau marin. Les parois verticales et la chaussée du quai se raccordent au relief. Les obstacles et le rendu utilisent la même emprise urbaine. Dans les autres régions, le chargement des rues tient compte du déplacement et de la destination. Les [hauteurs et profils des quais](ville-planete.md) restent en partie estimés.

À l’arrêt au-dessus d’une aire dégagée, **O** lance l’insertion. Après la pose, le pilote quitte le siège et emprunte la rampe. Utilise de nouveau **O** pour aller au poste. Vise et relève avec **L**. Le [carnet](carnet-planete.md) garde une trace du passage. Les mouvements du siège et des commandes sont animés. La marche libre à travers toutes les coursives reste à développer.

## Retrouver la coque par le treuil

À pied, **H** appelle la navette. Elle cherche une trajectoire dégagée et un point de prise praticable. Surveille la longueur de câble, son angle, le déport latéral et la tension en newtons. Le vent fait osciller le crochet. Le treuil contrôle la projection du câble, la marge au sol et le passage du pilote pendant le déplacement du chariot.

Les limites de jeu sont de **12°**, **1,25 m** de déport et **2 400 N** de tension. Une alerte signale la cause du repli. **H** ou **X** interrompt la récupération. Le contrôleur assure le retour du pilote avant de libérer le câble. La prise utilise un câble tendu, sans rupture ni élasticité des brins.

Après rétraction, le [chariot](coque-planete.md) se déplace de 2,19 m vers la soute. Deux portes ventrales et une plate-forme accompagnent le retour au siège. La séquence intérieure dure 3,25 s. Le [contrôle du rappel](vol-planete.md) inclut une reprise de sauvegarde pendant la suspension.

## Partir en mission et retrouver le sas

À bord après le relevé, **Vers l’espace** commande la remontée. Sous 120 km, laisse la navette prendre de l’altitude. À partir de ce seuil, les commandes spatiales reprennent à la position courante. **H** guide vers le vaisseau-mère, même après un détour autour du globe.

Le [retour au hangar](deploiement-visuel.md) rejoint un point situé 850 m devant le sas. La caméra suit la poupe. La navette s’aligne, franchit l’ouverture, pivote, sort les patins, se pose puis déploie la rampe. L’amarrage final prend **20 s à ×1**. **F** le passe à ×8. **X** inverse le parcours vers le point d’attente. Cette dernière phase suit une trajectoire guidée. Les forces de contact des patins et de la coque ne sont pas simulées par un solveur de corps rigides.

## Avancement de la bible au chapitre 11

| Chantier | État vérifiable |
| --- | --- |
| Retour | Rendez-vous spatial, alignement, annulation et amarrage jusqu’à la rampe |
| Terrain mondial | 1 036 800 cellules contrôlées dans l’atlas, 2 409 repères, antéméridien et pôles compris |
| Pilote | Passerelle et cockpit, commandes animées, trajet vers le siège |
| Extraction | Vent, pendule, obstacles connus, procédure de repli et reprise en suspension |

Ces quatre chantiers ont une implémentation jouable. La grille vérifie la continuité géographique du jeu. La validation de chaque bâtiment réel ou de chaque mètre de relief demanderait des relevés indépendants.

## Prochain chapitre proposé

1. **Rendez-vous dynamique.** Faire manœuvrer le vaisseau de clan pendant que la navette est au sol, puis calculer une interception sur sa position future.
2. **Secteurs haute définition.** Préparer des paquets locaux de relief et d’orthophotos sous licence ouverte, avec date de prise de vue et précision au sol affichées.
3. **Vie à bord.** Relier la passerelle, le hangar et le poste de pilotage par un parcours intérieur jouable.
4. **Récupération en terrain complexe.** Ajouter un point de renvoi et un équipier à la manœuvre pour les forêts et les canyons urbains.

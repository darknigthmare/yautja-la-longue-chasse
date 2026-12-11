# Personnages modulaires V262 — appuis, portage et vol du Canopy

## Résultat

Cette suite poursuit V261 dans la PR **318**. Elle traite quatre défauts concrets : les repose-pieds des utilitaires restaient peints dans leur illustration, le Canopy ne pouvait pas être transporté à pied ni planer dans le terrain, aucun parcours autoritaire ne permettait de le gagner, et une référence City PHG ne retrouvait pas son arme déjà produite.

Le travail conserve les identités, les proportions des corps et les masters existants. Les ajouts graphiques de plancher et de mécanisme sont des créations originales documentées. Ils gardent le statut `generated-unvalidated` ; les tests ne constituent pas une validation artistique humaine 1:1.

## Trois utilitaires : des appuis réellement mobiles

Le **Trophy Thief Sled**, la **Forge mobile** et le **Grand Trophy Hauler** déplacent désormais leurs surfaces de repose-pieds comme des pièces indépendantes. Les plaques sont prélevées dans les pixels du master V261 et déplacées rigidement jusqu’aux contacts du pilote. Le solveur conserve l’assise, les longueurs des membres et le gabarit sélectionné.

Un plancher original occupe uniquement la zone libérée par les plaques. Les vérins et pivots sont composés séparément ; les pièces éloignées, le pilote et les rebords proches conservent leur ordre. Les longues commandes manuelles du Sled restent des commandes manuelles.

Au repos sans réglage, l’image composée est exactement identique au master sur les quatre canaux RGBA. En mouvement, la recette vérifie que l’ancienne surface n’existe plus à sa position précédente et que la nouvelle position appartient à la bonne plaque. Une source auxiliaire absente conserve le master V261 entier ; l’absence du master conserve le véhicule historique entier avec sa propre politique d’occupant.

| Utilitaire | Déplacement maximal, ramené au zoom 1 | Cas limitant |
| --- | ---: | --- |
| Trophy Thief Sled | 7,933931 unités | Young équilibré, pied éloigné |
| Forge mobile | 18,779247 unités | Young fin, pied éloigné |
| Grand Trophy Hauler | 14,843007 unités | Young fin, pied éloigné |

La matrice couvre **5 778 poses**, soit 107 demandes d’apparence, trois utilitaires, deux sens, trois vitesses et trois zooms. Certaines demandes sont normalisées vers le même corps : ce nombre ne représente pas 107 anatomies distinctes. L’erreur de contact maximale est inférieure à **0,00001 unité**.

Les gros plans ciblent Young fin, Couronne osseuse et Spiked Tail, sans équipement, sur les trois utilitaires et les deux sens : **18 compositions**, 57 ressources, aucune erreur de page ni modification des dépendances pendant la capture. Un premier passage séparé couvrait aussi Classic et Couronne sur la Forge.

Voir [la description des appuis](freeroam-utility-footplates-v262.md) et [les mesures et limites](../production/freeroam-continuation-v262/utilities/verification.json).

## Canopy : reprise, portage et pose

Le même exemplaire possède désormais trois situations exclusives : **monté, garé ou porté**. F permet de descendre à l’arrêt et au sol. Après le repli, le personnage rejoint réellement le point de prise puis effectue un geste de levage enregistré. Une nouvelle action le dépose dans une zone suffisamment dégagée avant de permettre la remontée.

Les gestes durent 72 pas de simulation. Une pause fige leur progression ; une interruption conserve ou restitue le bon propriétaire. Le checkpoint enregistre les commandes, puis reconstruit l’état au rechargement. La marche jusqu’à portée est réelle. Le dernier ajustement, limité à 12 unités et soumis au contrôle du passage libre, est appliqué à la position autoritaire puis animé comme un petit pas pendant les 20 % initiaux du geste ; ce raccord est également reconstruit par le rejeu.

Les mains se placent sur le rebord tressé visible, à portée des petits gabarits. Les sacs, le medicomp dorsal Feral, les pièces modulaires dorsales et les armes portées dans le dos peuvent bloquer le portage. La règle ne supprime ni ne masque un équipement sauvegardé pour faire de la place.

La matrice de contact couvre **3 204 poses** : 89 anatomies, deux sens, deux gestes et neuf phases. Elle conserve les longueurs anatomiques et un exemplaire unique. Les tests exercent aussi l’interruption, les obstacles, les ressources et le retour depuis un checkpoint.

**Le harnais reste encombrant.** Les ailes repliées, les sangles et les étriers sont ceux de la source existante. Cette version ne produit pas le sac dorsal compact décrit dans le catalogue et ne prétend pas disposer de ses nouvelles surfaces cachées.

Voir [le fonctionnement du portage](homeworld-canopy-carry-v262.md) et [le parcours d’interface](../production/freeroam-continuation-v262/canopy-carry/ui/latest-report.json).

## Canopy : vol dans la Traversée libre

Le planeur peut prendre le vent depuis **16 bords réels** de terrasse dans la Jungle des Piliers, le Désert de Verre et les Ruines. Le départ exige le pilote monté, un harnais utilisable, des ailes déployées, une différence de hauteur et une trajectoire libre. Deux bords initialement envisagés ont été rejetés lorsque le contrôle a été élargi à toute l’envergure ; aucun arbre n’a été déplacé pour les rendre utilisables.

Le vol gère altitude, vitesse verticale, vitesse dans l’air, inclinaison, piqué, arrondi, décrochage et récupération. Les courants ajoutent une portance bornée. Le Canopy ne reçoit pas de moteur : le boost n’apporte aucune propulsion et l’énergie reste inchangée pendant le plané.

Sept sondes couvrent le harnais et les deux ailes. La borne verticale basse provient des masques d’ailes et de la projection existante. Une collision ralentit et dévie le planeur à sa position réelle. Un atterrissage doux sur terrain praticable n’ajoute pas d’usure ; un choc plus violent applique une usure bornée. L’eau, la lave et les failles ne deviennent pas des places de stationnement sûres.

Le pilote et le harnais s’inclinent ensemble, avec leurs contacts existants. L’ombre reste au sol. Les attaques de contact au sol respectent la hauteur ; les comportements de faune déjà aériens conservent leur logique. Descendre, porter le harnais ou entrer dans un lieu sont refusés en plein vol.

Les arbres et bâtiments sans hauteur de toit mesurée restent des volumes solides conservateurs. Cette physique utilise le terrain et les unités du moteur ; elle ne prétend pas reproduire une aérodynamique ni une géométrie 3D de franchise.

### Acquisition dans une campagne

Le Garage propose une leçon après l’accès adulte aux Forges, le rang Blooded, la marque de pilote du Grav-Sled et la chasse régionale de la Jungle des Piliers avec son trophée exact. Le parcours du district 4 utilise le même terrain et la même physique que la traversée normale.

Le joueur doit décoller, traverser un courant pendant au moins deux secondes et atterrir doucement. Le retour affiche le résultat ; une confirmation séparée remet **un seul Canopy**, avec son état et sa distance réels. La leçon coûte zéro marque. Le contrôle autoritaire vérifie les prérequis, le propriétaire, la révision, la capacité du hangar et les inputs rejoués : un résumé ou un état final déclaré par le client ne suffit pas.

Le relevé final de vérification comprend 1 500 pas, dont **1 327 en vol** et **223 dans le courant**, un atterrissage doux et aucun atterrissage dur. La remise conserve **84,2 % d’état**, 100 % d’énergie et 1 589,265 unités parcourues. Elle n’offre donc aucune réparation implicite.

Les anciens départs ne reçoivent pas cette physique automatiquement. Les versions et bits d’entrée restent explicites dans la baseline ; les empreintes des trajets historiques V238 sont revérifiées à l’identique.

Voir [le vol et le rendu](canopy-flight-and-performance-v262.md), [l’acquisition](canopy-acquisition-v262.md) et [la preuve physique du district 4](../production/freeroam-continuation-v262/canopy-acquisition/training-proof-district4-final.json).

## Coût du rendu des ailes

Le composite utilise un corps fixe réutilisable et une résolution adaptée à la largeur affichée : 384, 768 ou 1 536 pixels. Une pause, un changement de zoom ou le remplacement d’une image conservent un rendu cohérent. Les masques, triangles et le master restent inchangés.

| Largeur affichée | Médiane V261 | Médiane V262 | P95 V261 | P95 V262 |
| --- | ---: | ---: | ---: | ---: |
| 220 px | 9,6 ms | 3,8 ms | 23,6 ms | 11,4 ms |
| 440 px | 9,4 ms | 7,3 ms | 17,1 ms | 14,8 ms |
| 768 px | 8,4 ms | 6,6 ms | 18,3 ms | 11,8 ms |

Ce banc Chromium logiciel alterne les deux méthodes, force la fin du raster par une lecture des pixels et conserve cent mesures après échauffement. **Ce ne sont pas les FPS du jeu.** À résolution égale, les huit poses comparées présentent zéro différence RGBA. Le raccord final aux quatre largeurs contrôlées ne perd ni n’ajoute de pixel opaque ; les différences de rééchantillonnage restent mesurées séparément.

Voir [le reçu du banc](../production/freeroam-continuation-v262/canopy-performance/latest-report.json).

## City PHG et inventaire

La référence `v182-illfonic-gauntlet-city-hunter-97-wrist-launcher` retrouve maintenant le modèle existant `city-wrist-launcher-phg`, son master et son origine de tir. Le choix conserve corps, inventaire et emport. Aucun nouveau modèle ni nouveau dessin n’est inventé pour ce raccord ; l’acquisition demeure obligatoire.

| Indicateur | V261 | V262 |
| --- | ---: | ---: |
| Références officielles | 408 | 408 |
| Raccords vers l’arsenal | 58 | 59 |
| Références seules | 239 | 238 |
| Éléments manquants | 234 | 233 |
| Études parmi les références seules | 5 | 5 |

Une couleur supplémentaire d’un même dessin reste une couleur de ce modèle. Les quatre sources auxiliaires originales des utilitaires ne réduisent pas le nombre de références canoniques manquantes.

Le master City PHG est une illustration unique. Le raccord ne le transforme pas en kit articulé. La vue plus latérale du City à support court et l’anatomie modulaire Assassin/Upgrade restent des manquants réels ; les archives complémentaires contrôlées ne fournissent aucun kit Assassin complet approuvé.

Voir [les sources City et l’audit Assassin](city-phg-reference-and-assassin-sources-v262.md).

## Vérification consolidée

**108 tests ciblés distincts passent, dans plusieurs exécutions conservées.** Ce total ne présente pas les contrôles comme un unique passage global et ne compte pas les mêmes tests City deux fois.

| Groupe | Tests réussis |
| --- | ---: |
| Vol, intégration terrain, cache raster et maillage partagé | 23 |
| Trajets V238 et propriétaire de présentation Canopy | 13 |
| Régression ciblée des anciens renderers | 5 |
| Catalogues V251/V260 et raccord City V262 | 20 |
| Portage | 8 |
| Acquisition autoritaire | 8 |
| Appuis utilitaires | 4 |
| Visée, bouches et transformations d’arsenal | 27 |

Le typage strict des écrans réels, du renderer et de leurs dépendances passe. Le lint central couvre 47 fichiers : 46 sans diagnostic ; les deux derniers fichiers de recette de vol passent séparément, soit 49 fichiers distincts contrôlés. `HomeworldOpenWorldV225.tsx` conserve quatre erreurs de règles React déjà présentes dans HEAD V261, sur les mêmes instructions. Aucun nouveau diagnostic ne subsiste et aucune règle n’a été désactivée. Le scope complet de lint conserve donc un code de sortie 1 ; il n’est pas annoncé vert.

| Recette navigateur finale | Résultat et portée |
| --- | --- |
| Appuis utilitaires | 18 compositions ciblées, trois gabarits, trois utilitaires, deux sens ; 57 ressources sans erreur |
| Galerie de portage | 192 compositions sur huit anatomies, 133 ressources présentes, 769 sources stables |
| Interface de portage | Reprise clavier, pause, checkpoint et nouveau bail, panne HTTP 503, récupération, interruption de pose, dépôt puis remontée ; dix captures et réconciliation du seul changement de type |
| Vol en scène | Quatre exports directs du canvas, Classic/Super aux zooms 1 et 2, après 120 vrais pas de vol ; 42 ressources présentes, 436 sources stables, sans voile de pause DOM |
| City PHG | Trois choix confirmés puis rechargés et douze vues de pose ; 78 ressources et 842 sources stables, aucune erreur |

Les quatre exports de vol conservent la même télémétrie : altitude 122,048634 unités, terrain à zéro, inclinaison 0,48 radian et énergie zéro. Le planeur glisse donc réellement dans ces vues sans consommer une réserve reconstituée par la fixture. Chaque pilote dispose de ses 25 couches chargées, avec les contacts observés à leur position attendue.

Les essais interrompus, premiers échecs de fixtures et réparations d’environnement restent archivés. Une annotation de type de largeur a changé pendant une capture d’interface ; la réconciliation conserve le reçu initial et vérifie que les JavaScript avant/après sont strictement identiques. Les premiers décors absents de la copie locale sont distingués des pièces de personnage et du Canopy ; leur récupération utilise les blobs exacts du commit distant V261. Douze espaces de fin de ligne et trois sauts de ligne finaux excédentaires ont été retirés de six journaux initiaux pour le contrôle Git ; les originaux exacts restent conservés en gzip avec leur table de correspondance. Les deux fichiers vides issus du disque plein portent le suffixe `.empty` et restent explicitement sans résultat.

Les résultats navigateur détaillés, les empreintes finales et les limites de chaque recette sont rassemblés dans [le reçu de livraison](../production/freeroam-continuation-v262/verification/summary.json). Les vérifications restent ciblées : ni campagne entière, ni build global, ni fusion, ni déploiement ne sont revendiqués.

## Travail encore ouvert

- Sac dorsal compact Canopy et surfaces réellement conçues pour ce pliage.
- City à support court dans une vue plus latérale et kit mécanique interne réellement articulé.
- Corps Assassin/Upgrade modulaire complet, distinct du corps Super, avec ses pièces et animations propres.
- 233 références encore manquantes au catalogue officiel, à traiter selon leur édition et leur source.
- Artisans de la Forge, opérateurs du Hauler et animations de travail dédiées.
- Validation artistique humaine 1:1 des sources générées, vues inverses inédites et mesure de performance sur le matériel cible.

La livraison poursuit ces corrections sans requalifier les études, créations originales ou substitutions anatomiques en répliques canoniques validées.

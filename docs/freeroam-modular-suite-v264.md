# Personnages modulaires — continuation V264

11 décembre 2026 · suite de V263 · PR en brouillon #318.

Suite disponible : [continuation V265](freeroam-modular-suite-v265.md). Le présent document conserve les résultats et limites propres au lot V264.

Cette suite corrige le portage du Canopy sur les petites anatomies et raccorde
le montage droit du tentacule Clan Leader existant. Les personnages, le planeur
et les sept pièces de l'arme conservent leurs sources graphiques. Les images
produites précédemment restent `generated-unvalidated` : leur fonctionnement
mesuré ne vaut pas certification artistique humaine 1:1.

## Point de reprise effectivement publié

La reprise a d'abord publié la V263 finalisée. Le commit GitHub
`8653b2c4811bc2cef6f2a03822b7e396b4757cb4` possède exactement le même arbre
`3799835d063f49d9b782b7978d1665d38f1969ab` que le commit local contrôlé
`138476802d5d671eae4cf7f1b193d8c1391d06d8`. Ses 266 chemins comprennent
252 ajouts et 14 modifications, sans suppression. La PR demeure en brouillon,
ouverte et non fusionnée. Cette publication précède le présent lot V264.

## Canopy : une attache adaptée à l'anatomie

La marche complète révélait un défaut du paquet compact V263 : sa partie basse
traversait légèrement le sol sur le Young. La Couronne osseuse conservait une
garde trop faible. L'attache V264 remonte le paquet dans les coordonnées du torse,
avec un réglage fixe par anatomie. Elle suit ensuite les os pendant la marche
et la course. Elle ne se déplace pas indépendamment à chaque frame.

| Anatomie | Garde minimale du raster V263 | Garde minimale du raster V264 |
| --- | ---: | ---: |
| Young | −0,833 unité monde | +5,833 unités monde |
| Couronne osseuse | +2,083 unités monde | +5,833 unités monde |
| Classic, Elder, Super, Feral, Huntress, Spiked Tail | Garde existante | Même position et mêmes dimensions |

Ces mesures proviennent des véritables pixels du rendu, à zoom 2,4, sur
260 compositions par anatomie : deux directions, marche/course et 65 phases.
La boîte alpha conservatrice vise quatre unités de garde et sert au calcul de
présentation. Elle ne crée aucun nouveau volume de collision.

Le planeur conserve l'échelle `220 / 1536` unité par pixel source. Les corps
conservent leur stature, leurs proportions et la longueur de leurs membres.
Pendant la prise et la pose, les rotations des bras rejoignent les deux prises
réelles du master. Le point au sol reste celui du geste V262.

Les galeries Canopy montrent les anatomies sans armure, masque ou équipement
superposé. Les essais concernent huit assemblages : six corps natifs, Couronne
osseuse et Spiked Tail. La description complète est dans
[l'étude d'attache dorsale](canopy-carry-fit-v264.md).

## Versions et sauvegardes

Les nouveaux départs du Garage choisissent explicitement `canopyFlightVersion:
264`. Le portage conserve son contrat `canopyCarryVersion: 262` et les commandes
déjà enregistrées. Une ancienne sortie V262 ou V263 reprend sa propre version.
L'exercice d'acquisition conserve sa version V262.

La physique au sol et en vol de V264 reste celle de V263. Quatre scénarios
complets ont été figés à partir du code V263 avant les changements : déplacement
au sol, vol depuis la terrasse, prise suivie de marche et pose interrompue. Les
tests comparent leurs empreintes intégrales, puis vérifient l'équivalence V264
en ne normalisant que le numéro de version. Les anciennes références V262 et
V238 restent également contrôlées.

La nouvelle présentation ne crée ni second planeur, ni énergie, ni récompense.
Le propriétaire, la révision du registre et le bail de sauvegarde restent
vérifiés. Une version inconnue ou un autre modèle ne peut pas obtenir cette
présentation en falsifiant uniquement le numéro de version. Si une des deux
sources du compact manque, le rendu revient entièrement à V262, puis retrouve
V264 lorsque la source redevient disponible.

Le HUD de traversée est normalement rafraîchi toutes les six frames. Lors de
l'ouverture d'une vue en pause, il prend désormais immédiatement le dernier
état accepté de la simulation. Le menu, la carte ou le journal n'affichent donc
plus une position légèrement antérieure à celle du checkpoint.

La recette de l'interface de production fait porter le Canopy au Young, le
déplace au clavier de **114,75 unités**, puis ouvre la pause. Elle compare
exactement position, distance et tick entre la scène en pause, le checkpoint
et la scène restaurée dans un nouveau processus navigateur, avant d'avancer
l'horloge. Le bail change à la reprise. La pose puis la remontée conservent un
seul appareil, son énergie à zéro et son état à 88. Les cinq contrôles passent,
avec quatre captures et 34 ressources chargées sans erreur.

## Clan Leader : choix explicite du poignet droit

La documentation officielle NECA décrit des tentacules fixables aux poignets
ou aux épaules du Clan Leader :
[présentation de la figurine](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader).
Ce lot raccorde uniquement le poignet droit avec le master et le kit de sept
pièces déjà disponibles. Les deux montages d'épaule restent ouverts.

Dans l'Atelier des pièces, le Catalogue permet maintenant d'appliquer la
référence **Clan Leader — tentacules au poignet droit**, puis d'enregistrer
l'apparence. Le choix gauche reste disponible. Passer de l'un à l'autre déplace
le même équipement et retire seulement la sélection opposée de ce tentacule.
Les autres références de bras sont conservées.

Le réglage droit emploie une rotation rigide et un pivot propre au poignet
arrière du squelette. L'échelle, les pixels, l'empreinte du master et ses sept
pièces restent identiques. Le côté anatomique reste stable dans les deux sens
de déplacement. Le mannequin, le rendu de chasse et la traversée utilisent
ce même choix ; le portage dorsal ne duplique pas l'équipement droit.

La sauvegarde ajoute une option explicite `clanLeaderTentacleMountV264`.
Une ancienne préférence de catalogue seule ne modifie donc pas rétroactivement
l'apparence d'un personnage. L'option est rejetée si le modèle, la référence ou
le côté enregistré ne correspondent plus. La sélection cosmétique n'accorde
aucune arme, aucun déblocage et aucune capacité d'emport supplémentaire.

Le catalogue conserve **408 références et 236 entrées de modèles d'arsenal**. Les
références d'arsenal raccordées passent de **69 à 70** ; le compteur des
références sans illustration raccordée passe de **223 à 222**. Ces compteurs
contiennent aussi des lignes d'effet, de teinte et d'absence d'équipement ; ils
ne représentent pas autant de modèles physiques à créer.

Les réglages, les sources et les limites du montage sont détaillés dans
[la fiche Clan Leader V264](clan-leader-wrist-mount-v264.md).

## Preuves et limites de validation

Les résultats, commandes, empreintes de sources et limites sont consolidés dans
[le résumé V264](../production/freeroam-continuation-v264/verification/summary.json).
Les tentatives interrompues restent distinctes des reçus réussis.

Les **58 tests ciblés du Canopy et de ses régressions** passent : versions,
replay, propriété, acquisition, physique, portage et présentation compacte.
La synchronisation d'affichage en pause est ensuite vérifiée dans l'interface
réelle ; elle ne modifie pas les fonctions de simulation de ces tests.

La matrice géométrique Canopy comprend 8 320 poses et 2 336 états de geste.
La matrice navigateur comprend 2 080 comparaisons ancien/corrigé et 160
échantillons complémentaires sur plusieurs résolutions. Ces observations
constituent le contenu des tests ; elles ne sont pas comptées comme autant
de tests unitaires distincts. Deux pannes de source vérifient l'égalité RGBA
du repli avec V262 et le retour à V264.

La recette du tentacule emploie le véritable Atelier pour les sélections,
confirmations et rechargements. Le mannequin est inspecté sans armure ; le
Canvas de traversée conserve sa passe d'armure native. Les matrices de contact
et les pièces dessinées sont contrôlées séparément de ces captures.

### Résultats finaux

| Contrôle | Résultat |
| --- | --- |
| Tests Canopy et régressions | 58 tests distincts réussis. |
| Tests d'arsenal, montage, visée et sauvegarde | 76 tests distincts réussis ; le reçu consolide 71 résultats inchangés et les cinq tests historiques de côté rejoués. |
| Total des tests ciblés | **134 réussis**, sans doubler les reprises ou les échantillons numériques. |
| Interface de traversée | Cinq contrôles réussis : prise, marche, pause, reprise dans un nouveau navigateur, pose et remontée du même appareil. |
| Atelier et montage droit | Dix confirmations/rechargements et 48 compositions sur huit anatomies ; les deux recadrages de galerie ne rajoutent pas de tests. |
| TypeScript | Graphe transitif de **1 712 fichiers**, dont les 18 fichiers de production modifiés ou ajoutés ; aucun diagnostic. |
| ESLint | **36 fichiers** de code, tests et recettes ; zéro erreur et zéro avertissement. |

Le premier contrôle TypeScript a relevé une inférence trop étroite sur un
tableau de deux identifiants de référence. Sa correction explicite uniquement
le type `readonly string[]`. Les 2 792 octets de JavaScript minifié émis avant
et après sont strictement identiques. Le reçu de réconciliation conserve les
deux sources et leurs empreintes ; les premières preuves de comportement
restent rattachées à leurs versions exactes.

Le banc de tests historique des côtés de poignet avait omis des dépendances
réelles du renderer et lisait l'ancien niveau de calque au lieu du groupe
V263. Ses imports et sa lecture de groupe ont été remis à jour, avec les
comparaisons de matrices et d'occlusion conservées. Ses cinq tests sont
rejoués après correction. Les premiers échecs restent archivés.

Les options strictes et les dépendances du projet sont conservées. TypeScript
porte sur les racines de production concernées et toutes leurs dépendances,
ainsi que les nouvelles scènes de recette ; ce contrôle ne constitue pas un
build Next global de tout le dépôt.

Les objets graphiques historiques absents du stockage Git local sont récupérés
à l'octet près, avec un reçu propre à chaque source. Leur identifiant Git
correspond exactement à celui attendu dans HEAD.
Cette remise à disposition n'ajoute et ne modifie aucun sprite.

## Travaux restant ouverts

- Vue latérale articulée du City Hunter et anatomie propre de l'Assassin.
- Autres références sans source fidèle raccordée, en distinguant les objets des
  effets de camouflage, décharges, teintes ou études de matière.
- Nouvelle vue arrière du Canopy, profondeur physique mesurée du paquet et
  accès aux passages étroits ou aux intérieurs avec ce matériel.
- Atterrissage sur branche, camouflage de feuillage et armes légères en vol.
- Acquisition et emploi mobile de la Forge et du Grand Trophy Hauler, équipes
  en déplacement, chargement et écriture complète de l'extraction Colossus.
- Validation artistique humaine des pièces produites et des assemblages.

La validation de ce lot concerne les parcours décrits dans ses reçus. Elle ne
revendique ni campagne entière, ni mesure de performance globale, ni déploiement
sur le site public.

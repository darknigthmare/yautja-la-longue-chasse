# Soutiens de chasse V4 — pistes observées, ordres localisés et poses de molosses

Date : 8 décembre 2026. Suite de V1–V3 dans la PR #287, sur la branche
`feat/drones-hounds-gadgets-20261208`. Ce document décrit le lot de continuation ;
il ne déclare pas son intégration à `main`.

## Problèmes traités

Le moteur possédait déjà les ordres des éclaireurs, leur navigation, leurs
observations temporaires, la chaîne physique et les gestes Wolf. Deux raccords
limitaient leur usage : les boutons de reconnaissance choisissaient un point
prédéfini devant le porteur, et l'ordre Pister transmettait au chien les positions
courantes d'ennemis vivants. Les foulées du chien dépendaient en outre de l'horloge
globale, avec une mise à hauteur identique de chaque dessin qui faisait varier
la taille anatomique selon la pose.

V4 conserve les individus, inventaires, commandes et moteurs existants. Il relie
la reconnaissance à un point choisi, le pistage aux preuves de la scène, et le
dessin du molosse à son déplacement effectif.

## Pister une preuve de terrain

`updateHoundV147` passe désormais par `stepHuntHoundTrackingV4`. Entrer dans Pister,
directement ou par le cycle d'ordres, ne consulte pas les coordonnées des ennemis
vivants. Le choix de cible de combat est réservé à un ordre d'attaque.

Le chien peut constater une empreinte proche selon ses capacités et les obstacles.
Une signature issue de la seringue Wolf peut restreindre la recherche ; ses relevés
doivent correspondre à une trace native encore présente. Le point mémorisé ne suit
jamais automatiquement son propriétaire lorsqu'il se déplace.

Le panneau distingue recherche, suivi, inspection, perte de piste et blocage. Le
marqueur de scène désigne la preuve fixe. L'ancien repère mobile de proie est
effacé au passage et à la reprise de Pister. Nettoyer une preuve ou la laisser
expirer ne crée pas une piste de remplacement. Une nouvelle preuve peut permettre
au chien de reprendre le travail.

Le même corps, le même contrôleur de déplacement et le même solveur de laisse sont
utilisés. Un obstacle ou une chaîne trop courte peut arrêter le pistage. Cette
version ne fournit pas au molosse un calcul de chemin pour contourner tout mur.
Le rappel, le rabattage et l'attaque gardent leurs mécanismes natifs. Le crédit
d'ordre utilise l'historique des sources déjà marquées : répéter Pister sur la
même proie ne multiplie pas les récompenses de lien.

Voir [le contrat du pistage](hound-tracking-v4.md) pour les états et les réglages
de gameplay, qui sont des choix originaux du projet.

## Choisir une zone de reconnaissance

Les boutons de l'éclaireur ouvrent un éditeur de point. Le joueur peut cliquer ou
toucher la scène, saisir X/Y, ajuster le point par petits pas ou reprendre le centre
de la vue actuelle. Le clic est transformé depuis les pixels CSS vers la vue du
jeu, puis vers le monde en utilisant la caméra actuelle.

La sélection consomme ce clic avant l'attaque de mêlée. Elle ne dépense aucune
charge et n'envoie aucun ordre. Le joueur confirme ensuite avec Reconnaître ici
ou Patrouiller ici. Le moteur valide à nouveau le point et les ressources au moment
où la simulation consomme cet ordre.

Le viseur et le trajet prévu apparaissent dans la scène. Les bornes tiennent compte
du rayon réel de l'éclaireur. Un point placé dans un obstacle n'est pas déplacé en
secret : le panneau montre le refus. L'édition clavier ne remonte pas aux raccourcis
du chasseur. Échap ferme le ciblage ; pause, perte de focus, décès, fin de chasse
et rechargement effacent cet état transitoire et ses commandes en attente.

Le calcul de réserve prend en compte les détours, accélérations et changements de
direction. Pour un soutien réutilisable, il inclut le retour au porteur. Une
patrouille prévoit également un passage par ses deux extrémités. Le drone Witch
reste consommable : son budget couvre son trajet et un relevé, sans remboursement
ni retour en stock inventé.

Le retour autonome tient compte du trajet courant, avec un recalcul borné à
0,6 seconde. Un porteur qui s'éloigne ensuite ou un passage devenu inaccessible
peut encore empêcher un retour ; le panneau présente une estimation, pas une
garantie. Une nouvelle commande du même type invalide immédiatement l'ancien
trajet. Le format de sauvegarde V1 des éclaireurs reste inchangé.

Voir [les ordres et leur réserve](hunt-scout-orders-v4.md) et
[le contrat de ciblage](hunt-scout-target-v4.md).

## Six poses et une marche liée au terrain

Chaque identité possède trois nouveaux PNG droits : flair, alerte et posture
couchée. Ce sont six images séparées de 1774 × 887 pixels, copiées intégralement
depuis la génération. Les vues gauches sont des miroirs au rendu. Les deux dessins
de foulée existants sont conservés et alternent tous les 36 pixels réellement
parcourus ; ces poses ne constituent pas une animation complète supplémentaire.

La géométrie utilise une hauteur anatomique de référence propre à l'identité,
un point de sol et un socket de cou. Le corps ne grossit plus pour compenser une
posture plus basse. La physique et le dessin de chaîne partagent le socket, et
l'angle du collier suit les poses couchées. La réconciliation finale intervient
après mouvement et dégâts.

Le décès utilise le dessin couché. Le renderer sait également présenter une
incapacité explicite ; V4 n'ajoute pas une nouvelle incapacité à la simple blessure
du contrôleur V147. Un molosse blessé qui peut encore revenir continue de marcher.
La priorité de décès empêche un ancien ordre de morsure ou de déplacement de le
faire se relever visuellement. Les deux identités ne s'échangent pas leurs images.

Les 19 anciennes entrées du manifeste sont conservées ; les six ajouts portent
le total à 25. Les six images restent `generated-unvalidated` et leur fidélité
canonique n'est pas certifiée. La revue technique du rendu est distincte d'une
validation artistique humaine.

Voir [le contrat de rendu](hound-motion-v4.md),
[la provenance des images](hound-motion-art-provenance-v4.json) et
[les six demandes exactes de génération](hound-motion-imagegen-requests-v4.json).

## Reprise et identité de la chasse

Le checkpoint peut conserver `houndTrackingV4`, avec identités de rencontre,
mission et molosse, horloge, signature et preuve fixe. Un ancien checkpoint sans
ce champ reste compatible. Un champ présent et invalide est refusé ; il n'est pas
remplacé silencieusement par un état neuf.

La vérification structurelle est suivie d'une vérification de la preuve contre les
traces, gadgets et acteurs restaurés. Cette vérification intervient aussi avant
que l'effet d'initialisation autorise la reprise, pour les deux archives : chasse
active et point de retry. Ainsi un point inventé mais bien typé rejoint le chemin
de reprise invalide du client.

Le retry suit sa règle historique : les traces de terrain sont retirées et le
chien recherche de nouveau une preuve. La distance d'animation, l'éditeur de point
et les aperçus de trajet restent transitoires. Les stocks Wolf et les registres de
sortie V2/V3 gardent leur autorité.

## Réparation des contrôles du catalogue

Les deux contrôles GitHub du lot précédent ont été diagnostiqués : les trois
nouveaux objets n'avaient pas de source de production consommée par le générateur,
et leurs miniatures WebP manquaient. Le contrôle de pixels a ensuite révélé des
bounds calculées avec un seuil différent de celui du pipeline.

Le lot dispose désormais d'un handoff autonome dans
`production/hunt-support-v1/compiled-arsenal.json`, inclus dans le checkout CI et
la composition du catalogue. Le générateur refuse une source absente ou tronquée,
une identité en doublon, un binding invalide ou une fidélité indûment certifiée.
L'ordre installé reste conservé, tandis que les valeurs viennent de la production.

Les trois bounds sont recalculées selon le contrat alpha ≥ 128 du catalogue. Les
PNG natifs, hashes, dimensions et pivots ne sont pas modifiés. L'encodage JSON est
normalisé vers celui du générateur et les trois miniatures manquantes sont ajoutées.
Le catalogue reste à **222 fiches et 243 ressources**.

Voir [le diagnostic du catalogue](hunt-support-catalogue-v4.md).

## Vérification et limites

Le registre `hunt-support-continuation-v4-verification.json` rassemble les
commandes, résultats, empreintes et limites du lot final. Les tests exécutent les
moteurs et les helpers de scène réels ; les contrôles de source, de rendu React,
de comportement natif et de navigateur sont distingués.

| Contrôle local final | Résultat et portée |
| --- | --- |
| Régressions gameplay et catalogue | **334 cas distincts vérifiés dans 25 fichiers**, sans échec restant, cas ignoré ou annulé. |
| Reprise des trois échecs initiaux | Deux anciens bancs de test actualisés ; leurs fichiers complets repassent à **16/16** et **25/25**. Aucun code de production modifié pendant ces corrections. Les reruns ne gonflent pas le total. |
| ESLint | **28 fichiers JS/TS modifiés**, aucun diagnostic. |
| TypeScript strict ciblé | **13 points d’entrée modifiés**, zéro diagnostic ; 1 286 fichiers de dépendances résolus. Ce n’est pas un `tsc` complet du dépôt. |
| Rendu des molosses | **32 dessins, 11 actions et 17 empreintes PNG**, quatre captures, aucune erreur navigateur. |
| Ciblage des éclaireurs | **9 groupes de contrôles**, trois captures dont une à 390 px, aucune erreur navigateur ni requête échouée. |
| Miniatures du catalogue | **243 ressources vérifiées**, aucun PNG natif modifié par la correction du catalogue. |

Le workflow de gameplay comporte désormais une étape dédiée aux **14 fichiers de
tests des soutiens**, avec leurs entrées de checkout et leurs déclencheurs. Le
registre ci-dessus décrit les résultats locaux ; l’état des exécutions GitHub
postérieures à la publication reste consultable dans la PR.

Les références externes épinglées custom-engines, game-ai et create-game-assets
n'étaient pas accessibles pendant ce lot. Le guide gamedev local et les contrats
du dépôt ont été lus et appliqués ; aucune lecture externe réussie n'est supposée.

La revue des molosses charge les PNG réels dans le renderer natif et vérifie
deux identités, huit états et deux directions. La recette des éclaireurs utilise
les vrais composants et helpers dans une rencontre isolée. Ces parcours ne sont
pas une campagne complète déployée, un benchmark mobile ou une certification de
lore. La mine Wolf reste dans son état préparé et verrouillé ; ce lot ne modifie
pas ce chantier ni les autres branches de travail parallèles.

# Personnages modulaires — continuation V266

11 décembre 2026 · suite de [V265](freeroam-modular-suite-v265.md) · PR en brouillon #318.

Cette tranche corrige les fragments parasites du corps Young, contrôle le
guidage avec l'encombrement réel du Canopy porté et ajoute une remise en état
complète au comptoir de la Forge. Elle part du commit publié
`d64af65411c8f13e2387e2b73c522072e3abfc6f`, sur la branche de destination
`fix/modular-characters-recovery-v258-20261210`.

Les huit fichiers de production concernés gardent les autorités existantes :
découpes communes aux rendus, physique V262 et registre natif de mobilité.
Aucune image de production ni dépendance n'est modifiée. La fusion et le
déploiement restent distincts de cette livraison dans la PR.

## Young — supprimer les fragments sans couper les doigts

La revue V265 avait repéré des marques ocre près des avant-bras en escalade.
L'audit des plaques sources établit leur origine : cinq îlots résiduels
occupent les coordonnées du bassin, des cuisses et de la jambe dans les plaques
de bras et de main. Une fois ces plaques articulées, les îlots suivent les bras.

V266 définit trois enveloppes de découpe propres au Young. Les rectangles
Canvas et les polygones du mannequin DOM décrivent la même sélection de pixels.
Les images WEBP restent identiques.

| Plaque Young | Pixels du membre conservés | Fragments exclus |
| --- | ---: | ---: |
| Avant-bras avant | 1 471 | 132 |
| Avant-bras arrière | 2 043 | 97 |
| Main arrière | 733 | 17 |
| **Total** | **4 247** | **246** |

Les deux petites composantes du pouce arrière, soit **54 pixels légitimes**,
restent présentes. Le contrôle distingue ces doigts des traces indésirables ;
il ne supprime pas automatiquement toutes les petites composantes isolées.

L'audit compare 90 contrats de découpe : les trois pièces Young changent,
les 87 autres contrats restent identiques. Les six consommateurs du module
commun sont inclus dans le contrôle des types. La recette visuelle monte le
véritable mannequin et le véritable Canvas de traversée, avec des mains
natives ou de prise identiques dans les deux présentations.

La passe finale comporte **72 comparaisons avant/après**, soit 144 vues,
sur huit anatomies. Les 56 comparaisons portant sur les sept anatomies autres
que Young ne changent aucun pixel du Canvas. Les matrices restent identiques
dans les 72 cas. Seize captures sont conservées et relues.

Le bundle avant utilise le graphe courant avec le seul module de découpe
remplacé par celui du commit de base. Ce protocole isole la correction ; il
ne prétend pas comparer deux campagnes complètes ni jouer un combat PIT.

Détail, attribution alpha et limites :
[Young — découpes V266](young-limb-clipping-v266.md).

## Canopy — un guidage cohérent avec le harnais porté

Le planificateur piéton pouvait afficher un passage que le corps déporté du
Canopy refusait physiquement. Le cas est reproduit sur le véritable Sentier
des crêtes de la Chaîne des Orages : la simulation portée s'arrête au tick
986, tandis que le piéton sans charge continue. La position de départ est une
scène géométrique de recette explicitement identifiée ; aucun voyage de
campagne jusqu'à ce secteur n'est revendiqué.

Le nouveau diagnostic appelle le contrôle natif de portage V262, vérifie le
corps du piéton et les sols dangereux, puis conserve ou retire le guidage :

| Situation | Résultat pour le joueur |
| --- | --- |
| Tracé contrôlé avec la charge | La ligne reste visible ; le message précise qu'elle tient compte du Canopy porté. |
| Passage ou changement de côté refusé | La destination reste choisie ; la ligne et la flèche ne présentent plus ce tracé comme praticable. |
| Calcul incomplet ou budget dépassé | Le contrôle est annoncé non vérifié, avec une proposition de repère intermédiaire. |
| Arrivée à un seuil extérieur | La consigne demande **« Poser le Canopy »**. Après la pose réelle, la commande d'entrée piétonne revient. |

Le plan complet est mis en cache et limité à 512 balayages. Le suivi local
dispose de huit balayages et propose un point à 128 unités au maximum. Si le
joueur s'écarte, le raccord rejoint d'abord le segment contrôlé. Un changement
de côté invalide le cache ; un refus peut être réévalué après un déplacement
significatif, sans refaire toute la route à chaque image.

Cette extension est activée explicitement pour les départs possédant déjà la
politique d'équipement V265. Les appels historiques du cache sont comparés au
module du commit de base. Dix sources de physique, de présentation et de
checkpoint restent identiques. Le diagnostic ne devient ni une commande ni
un champ de sauvegarde, et ne crée aucun autre propriétaire de l'appareil.

Les treize tests Canopy comprennent le refus physique, les virages, les budgets,
les arrivées particulières, les raccords et la compatibilité. Un parcours de
prise, marche et pose surveille 238 ticks ; le rejeu de 142 segments retrouve
exactement l'état attendu jusqu'au tick 672. Les six contrôles navigateur
montent le véritable écran de traversée et vérifient notamment la reprise
dans un nouveau contexte ainsi que la pose avant le seuil.

Le diagnostic contrôle le tracé proposé. Il ne cherche pas encore de détour
compatible et conserve l'empreinte 2D prudente du portage V262.

Détail : [Canopy — navigation V266](canopy-navigation-v266.md).

## Forge — réparer et recharger en une seule opération

Le comptoir propose maintenant **« Réparer et recharger »** pour un châssis
possédé. Le devis détaille la réparation et la recharge, puis une confirmation
applique les deux effets avec un seul débit et une seule révision du registre.

Les prix sont ceux des fonctions natives. Dans le cas testé, un véhicule à
62 % d'état et 27 % de réserve coûte **67 + 30 = 97 marques**. Une réserve déjà
pleine ramène la recharge à zéro ; un châssis déjà intact ne fait pas augmenter
le compteur de réparations. Un véhicule entièrement remis en état ne peut pas
être facturé une seconde fois pour le même service.

Le total et ses deux composantes sont vérifiés lors de la confirmation. Le
service conserve l'identité du châssis principal, secondaire V21 ou restauré
V23. Les autres véhicules, modules, livrées et distances restent intacts.

La transaction utilise le reducer et le writer natifs. Les tests couvrent le
double clic, la pause, la fermeture, la reprise dans un navigateur neuf,
l'échec avant écriture, l'accusé perdu après une écriture complète et le conflit
avec une campagne plus récente. La reprise ne débite pas une seconde fois une
opération déjà enregistrée. Un checkpoint apparu après l'ouverture du panneau
peut toujours empêcher la confirmation.

Les neuf tests directs et les neuf contrôles navigateur de ce service passent.
Le navigateur monte le vrai Garage et son atelier avec les API natives de
sauvegarde, sans monter tout `GameClient`. Le marqueur `write-failed` visible
dans une capture appartient à la fixture ; le message français du jeu reste
inchangé.

Cette fonction complète le comptoir accessible. L'audit ne trouve pas encore
de parcours natif remettant la Forge mobile après restauration de l'atelier
ancestral. Les missions de livraison et de restauration de moto existantes
ne constituent pas une acquisition de cette Forge.

Détail : [Forge — entretien V266](freeroam-utility-maintenance-v266.md).

## Vérification consolidée

Les [résultats statiques et unitaires](../production/freeroam-continuation-v266/verification/summary.json)
et la [réconciliation des recettes navigateur](../production/freeroam-continuation-v266/verification/browser-source-reconciliation.json)
donnent les commandes, les sources et les empreintes des preuves.

| Contrôle | Résultat final et portée |
| --- | --- |
| Tests unitaires et régressions | **183 tests distincts réussis**, issus des 14 fichiers retenus, avec les reprises comptées une seule fois. |
| TypeScript strict | **1 687 fichiers transitifs**, huit fichiers de production couverts, aucun diagnostic. |
| ESLint | **17 fichiers**, zéro erreur et zéro avertissement. |
| Comparaisons Young | **72 avant/après**, huit anatomies ; 56 comparaisons non-Young sans pixel Canvas modifié. |
| Forge dans le navigateur | **9 contrôles**, quatre captures. |
| Canopy dans le navigateur | **6 contrôles**, quatre captures. |
| Captures finales | **24** ouvertes par les agents ; douze relues indépendamment par l'agent principal. |
| Sources des recettes | **2 581 entrées d'empreintes**, représentant 922 chemins distincts, sans divergence. |
| Ressources servies | **321 entrées**, représentant 248 chemins distincts ; leurs octets correspondent aux sources. |

Les premiers échecs restent archivés. La passe unitaire initiale dépendait
de fichiers historiques absents de la copie sparse, et le test V259 supposait
encore toutes les mains arrière sans découpe. Les fichiers exacts ont été
récupérés ; seules les deux assertions concernées ont été adaptées au contrat
Young mesuré. Les six tests tête/main passent ensuite. Le test du raccord
Canopy a aussi été renforcé pour appeler le vrai calcul de progression : ses
treize tests finaux remplacent leurs occurrences antérieures dans le bilan.

Le compilateur TypeScript a terminé avec zéro diagnostic. Son enveloppe de
surveillance avait néanmoins signalé une modification concurrente du test
Canopy `.mjs`, qui n'appartient pas au graphe compilé. La réconciliation garde
ce premier statut et vérifie séparément les sources réellement compilées
ainsi que les configurations finales. Le lint du test final a été rejoué.

Le premier essai navigateur Canopy avait perdu un manifeste lors d'une
modification concurrente du checkout. Le fichier exact a été rétabli, puis
toute la recette inchangée a été rejouée. Dix autres images, volontairement
non matérialisées dans le checkout sparse, sont servies par le helper existant
depuis les blobs Git : leurs tailles et empreintes correspondent au commit de
base. Le contrôle ne les assimile pas à des images inventées ou modifiées.

L'environnement verrouillé et le Chromium utilisé sont consignés dans
[environment.json](../production/freeroam-continuation-v266/verification/environment.json).
Ces contrôles ne sont pas un build Next complet, un parcours exhaustif de
campagne ou un benchmark de performances sur le poste du joueur.

## Travaux encore ouverts

- Les petites composantes historiques visibles sur Classic, Elder, Feral et
  Huntress nécessitent leur propre attribution anatomique ; elles sont inchangées ici.
- Les logements d'armure et vues manquantes Clan Leader, la vue latérale
  articulée City Hunter et l'anatomie Assassin restent à produire ou valider.
- Le Canopy conserve ses besoins de vue arrière, profondeur mesurée, détour
  compatible, atterrissage sur branche, feuillage et actions en vol.
- La Forge et le Hauler n'ont pas encore leur acquisition complète, leur
  mobilité avec équipage et les opérations de transport des prises Colossus.
- Les libellés centraux se superposent localement sur la capture du seuil ;
  le panneau de guidage et le bouton de pose restent lisibles.
- Les sources artistiques restent `generated-unvalidated` ; aucune validation
  humaine de fidélité 1:1 n'est attribuée par ces tests techniques.

Les captures et limites individuelles sont disponibles dans la
[relecture principale](../production/freeroam-continuation-v266/verification/root-visual-review.json)
et dans les reçus de chacun des trois sous-lots.

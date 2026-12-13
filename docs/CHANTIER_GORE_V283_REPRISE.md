# Gore V283 — reprise, cellules source et suspension en jungle

Suite publiée dans le même chantier : [V284 — sprites de prélèvement et préparation](CHANTIER_GORE_V284.md).

Reprise du 11 décembre 2026 de **« Améliorer les animations gore 7-Old »**.
Base réellement récupérée : `f8e21b0206c604a9e4165e7f98dea7a1080e1186`,
branche `feat/hunt-anatomy-victory-v282-20261210`, PR #317.

## Point de reprise vérifié

Les PR #290 et #310 sont fusionnées. Le portage, les tractions de hissage,
les méthodes rapide/soignée et les quatre prises humaines V281 ne sont donc
pas présentés comme des créations de cette passe. V282 ajoute déjà les
anatomies, les stocks imbriqués et les victoires occasionnelles.

L'ancienne conversation mentionne deux commits locaux V283, `673eeeb` et
`a4aef15`. Ils n'ont pas été retrouvés dans les références GitHub accessibles,
les copies locales disponibles ni les fichiers enregistrés recherchés. Cette
livraison reprend les manques depuis le code publié ; elle ne prétend pas
restaurer octet pour octet ces commits ni réutiliser leurs anciens résultats
« 238 tests / 35 contrôles navigateur ». Les preuves ci-dessous appartiennent
au nouveau code uniquement. Les preuves historiques V282 restent intactes.

## Les pixels du corps restent ceux de sa proie

Le registre exact passe de trois à cinq cellules de mort inspectées. Chaque
entrée fixe l'espèce, l'URL, les dimensions, la cellule, les bornes alpha,
le pivot et le SHA-256 du PNG source. Une autre espèce, une autre URL ou une
autre dimension ne reçoit pas ce masque par ressemblance.

| Source exacte | Articulation visible | Prises brutes utilisant le sprite source |
| --- | --- | --- |
| Marine colonial | Avant-bras proche | Tête, avant-bras |
| Synthétique Weyland | Avant-bras proche | Tête, main |
| Drone xénomorphe | Queue, avant-bras proche | Tête, segment terminal de queue correspondant à `bone` |
| Duelliste Bad Blood | Main proche | Tête, main |
| Hell-Hound Stalker | Queue, patte proche | Aucune nouvelle prise native : ses prélèvements gardent le catalogue existant |

Ces nombres représentent **cinq cellules, sept fragments d'articulation et
huit représentations de prises brutes**. Ce ne sont ni sept nouvelles actions,
ni huit nouveaux objets de récompense, ni de nouvelles planches dessinées.
L'avant-bras synthétique, l'avant-bras du drone et la patte du Hell-Hound ne
deviennent pas des prélèvements autorisés. Prendre le segment caudal du drone
ne retire pas toute sa queue. L'équipement du poignet Yautja reste distinct
de la main anatomique.

La carcasse et la pièce tenue utilisent la même cellule, la même découpe et
la même échelle uniforme. À la séparation, le fragment conserve son angle
source. La levée l'amène progressivement à son angle de présentation autour
de la main réellement résolue ; la victoire reprend cette orientation sans
retournement instantané. Le rendu ne crée aucun reçu et ne change aucun stock.

Les découpes manquantes sont soustraites successivement. Un chevauchement
entre deux zones retirées ne fait pas réapparaître leur intersection. Les
mêmes retraits sont appliqués à l'intérieur des membres articulés. Une main
ou une tête dont une sous-pièce a déjà été obtenue conserve la géométrie V282
qui représente cette absence ; le crop intact ne peut pas la remplacer.

## Corps suspendus et points de travail

Les cinq corps enregistrés peuvent maintenant être dessinés depuis leurs
vrais pixels pendant le hissage et la suspension. Le câble conserve son
support et ses règles de transport. Les chevilles, la rotation et l'échelle
de la cellule placent le corps ; les avant-bras, la main, les queues et la
patte suivent de petites oscillations amorties. Les pixels originaux des
membres mobiles sont retirés avant leur nouveau dessin.

Le point de coupe, le point d'appui, la découpe et la pièce séparée partagent
la même transformation. Le premier temps du travail calme progressivement
l'oscillation des membres pour préparer le contact. Une cible restée à genoux
utilise la hauteur réelle du point d'incision : le chasseur n'est plus forcé
dans une pose basse simplement parce que la carcasse est au sol.

Le corps humain écorché garde son dessin V270 et ses articulations propres.
Pour les autres espèces, l'état de préparation ne constitue pas un nouveau
sprite écorché : le corps source réellement affiché continue de fournir les
points de travail et les fragments. Les préférences de gore et de mouvements
réduits conservent leurs présentations de remplacement.

Les vraies dimensions des corps source servent également à protéger leur
visibilité contre les plateformes et les couvertures, et à éloigner le
repère de trophée. Le compteur de prises de terrain s'efface pendant le
geste et sa présentation ; le menu conserve le détail du stock.

## Chargement ou refus d'une texture

Une texture absente, d'une autre identité ou de dimensions incorrectes ne
doit pas changer les points de travail. Les cinq cellules disposent d'un
secours sobre, mesuré sur leur alpha : 704 rectangles disjoints couvrent
exactement les 40 316 pixels dont l'alpha est supérieur ou égal à 24. Ces
données restent liées au SHA-256 de leur image inspectée.

Le secours utilise les mêmes pivots, masques, échelles et rotations au sol,
en suspension et pour les huit pièces brutes. Il ne dessine aucun détail
caché et n'ajoute pas d'image à charger. Une pièce préparée, incomplète ou
présentée avec le gore réduit conserve les règles de représentation V282.
Le chargement d'image ne modifie ni la simulation, ni l'identité, ni le stock.

## Suspension accessible dans la vraie jungle

Un défaut de composition du monde retirait tous les anciens objets de la
route `canopy`, y compris les arbres physiques hors de la zone remplacée.
La scène de jungle chargée ne proposait donc plus les supports attendus.

`applyPilotWorld` conserve maintenant les troncs existants hors de la zone
remplacée et hors des objets propres au nouveau parcours. Il ne remet ni
les anciennes plateformes de contournement, ni les lianes remplacées. Les
petites prises V112 ne deviennent pas des supports porteurs. Le contrôle de
masse, de proximité et de collision de chaque carcasse reste actif.

La régression effectue un déplacement avec le contrôleur réel, transporte
la carcasse jusqu'au tronc central, l'y suspend, reprend la sauvegarde puis
revient au sol. Elle garde le terrain, les portes et les collisions chargés
par `makeGameState`. L'ennemi et le point de départ sont contrôlés : cette
recette locale ne représente pas une campagne complète.

## Sauvegarde, pause et stock

La passe de reprise n'a pas reproduit de défaut de sauvegarde sur les
prélèvements examinés. Aucun correctif de persistance supposé n'a donc été
ajouté. Les nouveaux tests passent par la vraie sérialisation, le décodage
et la porte de restauration, avant et après le marqueur de séparation,
puis après le reçu. Les méthodes, techniques, qualité, sous-pièces absentes
et identités conservées sont comparées.

Le même chemin est exercé pendant le portage, le hissage et la suspension.
La boucle en pause ne fait pas avancer l'opération. Le reçu reste unique,
le chargement ne crée pas une deuxième carcasse et un prélèvement terminé
ne peut pas être répété. Les règles de possession, de proie protégée, de
stock partagé avec les trophées V18 et d'interruption restent celles de V282.

## Sources, culture et limites artistiques

Cette passe utilise les PNG déjà présents dans le dépôt. Elle ne modifie
pas leurs pixels, ne présente pas les silhouettes de projet comme des
photogrammes et ne change pas leur statut de validation artistique.
L'[audit des sources V282](AUDIT_ANATOMIE_SOURCES_V282.md) reste le socle
des distinctions entre précédents documentés et adaptations de campagne.

Les temps, les méthodes, les prélèvements de petites pièces et les victoires
occasionnelles restent des adaptations du jeu. Aucun nouveau rite universel
Yautja ni nouveau droit de prendre la dépouille d'un compagnon n'est ajouté.

Les cinq images sont aplaties. Le masque ne reconstruit pas le torse caché
derrière un bras, la face masquée du drone ou les dreadlocks occultés. Les
cellules synthétiques restent recroquevillées et les autres cellules gardent
leur pose de mort. Certains pixels d'équipement peuvent subsister dans une
zone devenue visuellement isolée après une coupe. Les retraits minuscules
non mesurés ne sont pas tous représentés dans la texture du corps brut.

Les autres espèces, les nouvelles vues et les états de conservation complets
nécessitent toujours leurs propres dessins et leur inspection. Aucune
fidélité artistique complète 1:1, animation de squelette intégral par espèce
ou campagne entière validée n'est revendiquée.

## Vérification et publication

Les commandes, sorties, captures et empreintes de cette reprise sont réunies
dans [le registre V283 reprise](../production/hunt-feedback-v283-reprise/README.md).
Il distingue tests de logique, contrôle strict TypeScript, contrôle de
pixels source, rendu natif et scènes contrôlées dans Chromium.

Les nouveaux tests et les deux PNG nécessaires sont ajoutés au workflow de
campagne existant. Une vérification locale ne remplace pas le résultat de
ce workflow ni le build de production. La livraison reste sur la PR #317,
conformément à l'autorisation de publier cette suite sans fusion ni mise
en production.

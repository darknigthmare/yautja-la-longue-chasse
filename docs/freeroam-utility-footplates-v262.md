# V262 — surfaces de repose-pieds indépendantes

Base locale `b5cb5c33639149f855026dbd75b780198a94449a`, correspondant à l'arbre
publié V261 `4babd71baa142479e27120fa1ac5e4db8544c7be`.

Ce lot corrige la limite explicitement consignée en V261 : les liaisons atteignaient
les pieds, mais la surface nervurée restait peinte à sa position initiale. Les
plaques du Sled, de la Forge et du Hauler sont maintenant des pièces de rendu
distinctes qui suivent le contact réel de chaque pied. Leur contour, leurs
dimensions et leurs pixels proviennent des masters V261 conservés intacts.

## Décision fondée sur les sources

Le grossissement des trois dessins montre deux plaques distinctes dans chaque
poste. Elles recouvrent un plancher opaque : une découpe déplacée seule laisserait
un trou, et une copie ajoutée laisserait deux appuis. La Forge et le Hauler montrent
aussi de petits supports. Les grandes tiges derrière les plaques du Sled sont les
commandes des mains ; elles ne sont pas réinterprétées comme des vérins de pieds.

Trois sous-couches de plancher ont donc été créées avec le générateur intégré,
chacune à partir de sa référence V261 inspectée. Un kit de vérin et de pivots
séparés complète cette mécanique originale. Ces quatre ressources restent
**`generated-unvalidated`**. Le fond découvert est une création nouvelle, pas une
surface canonique cachée que l'on aurait retrouvée.

Les PNG source et public sont des copies exactes des sorties du générateur. Aucune
retouche raster manuelle, recoloration, découpe enregistrée ou extraction d'alpha
n'a été appliquée aux masters. Le rendu découpe les pièces à l'exécution. La sortie
de plancher du Sled possède un extérieur non transparent ; seuls ses pixels de
plancher intérieur sont échantillonnés. Cet extérieur n'entre jamais dans le rendu.

Les prompts, références et empreintes sont enregistrés sous
[`art-source/mobility/utility-v262/`](../art-source/mobility/utility-v262/).
Le [registre de pièces](../app/game/data/homeworldUtilityFootplatesV262.json)
décrit les surfaces, rebords, emprises des anciens supports et ancrages.

## Mouvement et profondeur

Le [module V262](../app/game/homeworldUtilityFootplatesV262.ts) reçoit le résultat
du solveur existant. Il convertit l'écart entre le repère source et le contact
ajusté en une translation dans les coordonnées de l'image. Chaque sommet de la
plaque reçoit la même translation ; aucune plaque ni aucun segment anatomique
n'est étiré pour atteindre le pied. Le bassin, l'apparence sauvegardée et les
diagnostics source/demande/contact conservent leurs propriétaires.

Les vérins sont une mécanique de présentation originale : leurs yeux d'articulation
gardent leur taille et tournent autour des points d'attache. La course longitudinale
visible du fût et de la tige varie ; le fourreau recouvre la partie entrante de la
tige. Ce comportement ne prétend pas simuler un mécanisme industriel documenté.

La composition peint le châssis, l'appui éloigné, le côté éloigné du corps et son
rebord, puis l'appui proche, le côté proche du corps et son rebord. Les mains sont
terminées dans leur passe existante. Les anciennes lignes vers les pieds sont
retirées uniquement quand les pièces indépendantes sont réellement disponibles.

Le nouveau plancher est utilisé seulement dans l'emprise libérée par les pièces
natives. Une plaque déplacée prend la propriété de ses nouveaux pixels, sans
conserver une deuxième plaque en dessous. Au repos, le chemin direct du master
V261 est conservé pour obtenir une identité de pixels exacte.

## Chargement et périmètre

Le master V261, le fond et le kit mécanique doivent tous être décodés aux dimensions
attendues. Un auxiliaire absent conserve intégralement le poste V261 et ses liaisons.
Un master V261 absent conserve le catalogue historique sans conducteur inventé.
Les acquisitions, capacités, simulations et sauvegardes ne sont pas modifiées.

## Résultats numériques après reprise de l'environnement

Le [test dédié](../tests/homeworld-utility-footplates-v262.test.mjs) a terminé ses
quatre contrôles, avec **4 réussites, aucun échec**, en 140,05 secondes. La matrice
complète compte **5 778 poses** : 107 demandes d'apparence (six corps natifs avec
quatre demandes de carrure, plus 83 variantes modulaires), trois utilitaires, deux
sens, trois vitesses et trois niveaux de zoom. Toutes utilisent l'inspection sans
équipement.

Les assertions vérifient la position physique de chaque surface, ses dimensions
rigides, les longueurs des segments anatomiques, le maintien du bassin, les
diagnostics source/demande/contact et l'absence de mutation des apparences ou des
profils. L'erreur de contact maximale mesurée est **0,000009592 unité**. Les trois
autres contrôles couvrent les identités des sources et copies, le chargement
atomique, les passes du véritable renderer et ses replis complets.

| Utilitaire | Déplacement physique maximal, ramené au zoom 1 | Cas correspondant |
|---|---:|---|
| Trophy Thief Sled | 7,933931 | Young, carrure équilibrée, pied éloigné |
| Mobile Forge | 18,779247 | Young, carrure fine, pied éloigné |
| Grand Trophy Hauler | 14,843007 | Young, carrure fine, pied éloigné |

Ces valeurs mesurent l'écart entre la plaque source et sa position réellement
rendue. Le cas Couronne osseuse/Forge précédemment inspecté atteint 15,107396 unités
et ne représente donc pas le maximum de la matrice.

Le reçu est [tests-final.log](../production/freeroam-continuation-v262/utilities/tests-final.log).
Le lancement direct conserve une exécution séquentielle des tests et libère la
mémoire entre anatomies :

```bash
GOMAXPROCS=1 GOMEMLIMIT=64MiB node --max-old-space-size=384 --expose-gc tests/homeworld-utility-footplates-v262.test.mjs
```

Les tentatives interrompues avant l'indisponibilité de l'hôte sont conservées dans
les logs séparés ; elles ne sont pas comptées comme des réussites. La matrice
achevée n'a pas été relancée après son succès.

## Pixels et portée de la revue visuelle

La [preuve native des trois utilitaires](../production/freeroam-continuation-v262/utilities/pixels/2026-12-10T14-41-34.463Z/report.json)
obtient pour chacun **zéro pixel RGBA différent au repos** et **zéro pixel
auparavant d'alpha supérieur à 200 passant sous 200 après déplacement**. La sonde
de propriété confirme que les anciennes positions sont libérées et que les deux
surfaces occupent leurs nouvelles positions. Le contrôle initial avait détecté
528 pertes de couverture sur la Forge avec le compositing Canvas `copy` ; le
helper final utilise le compositing normal et les trois contrôles suivants ont
passé.

La [recette avec le véritable pilote](../production/freeroam-continuation-v262/utilities/browser/attempts/2026-12-10T14-49-13.209Z/report.json)
a passé **quatre cas sur la Forge** : Classique et Couronne osseuse, dans les deux
sens, sans équipement. Elle charge 36 ressources sans erreur, contrôle le
mouvement réduit et les deux replis, et ne relève aucune dépendance modifiée
pendant la capture. Les deux gros plans ont été ouverts : pas de trou ni de double
plateforme observé. Cela ne constitue pas encore une revue de tous les corps sur
les trois utilitaires.

La [recette ciblée finale](../production/freeroam-continuation-v262/utilities/browser/attempts/2026-12-10T15-19-40.437Z/report.json)
avec `--focus` a ensuite passé **18 compositions** : Young en carrure fine,
Couronne osseuse et Spiked Tail, dans les deux sens, sur les trois utilitaires.
Elle charge 57 ressources sans erreur, n'observe aucune dépendance modifiée et
confirme aussi les contrôles de pixels au déplacement réel de Young. Les six
planches de gros plans ont été ouvertes ; les plaques suivent les pieds, y compris
l'anatomie du cas maximal sur la Forge, sans double plateforme ni trou apparent
dans les zones libérées. La mesure source à zoom 1 vaut 18,777985 unités pour
l'appui arrière de Young sur la Forge ; le maximum normalisé de 18,779247 provient
du cas à zoom 0,6 de la matrice. Le mouvement réduit et les deux replis restent couverts sur les
trois modèles. La [revue visuelle](../production/freeroam-continuation-v262/utilities/visual-review.json)
enregistre précisément les images relues et leurs limites.

```bash
GOMAXPROCS=1 GOMEMLIMIT=64MiB CHROMIUM_PATH=/tmp/chromium node --max-old-space-size=384 scripts/qa-utility-footplates-v262.mjs --focus
```

Cette recette utilise les fonctions réelles du renderer et de l'avatar, isolées de
la scène complète. Elle complète la matrice numérique par des cas visuels ciblés ;
les 144 cas de la recette étendue ne sont pas revendiqués comme exécutés. Le lint
ciblé du helper, du renderer, des tests et des deux recettes a également passé.

Les preuves et leurs empreintes sont conservées sous
[`production/freeroam-continuation-v262/utilities/`](../production/freeroam-continuation-v262/utilities/).
Les contrôles techniques et la revue visuelle restent distincts de la validation
artistique humaine. Les fonds et mécanismes restent `generated-unvalidated` ; le
second sens reflète la même vue source et ne certifie pas une face opposée inédite.

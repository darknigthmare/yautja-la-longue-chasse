# Predator vs. Spider-Man — reprise de fidélité V2

**11 décembre 2026.** Cette reprise corrige l'interprétation de la tenue en
peaux de rats, les deux revêtements de visage et livre la lame courbe de main
qui avait été refusée lors de la V1. Le lot conserve quatre identités, cinq
configurations et 170 entrées modulaires. Les sources et les contrôles V1 restent
consultables dans le [bilan d'intégration](SPIDERMAN_SKINNER_INTEGRATION_V1.md).

## Correction demandée et références examinées

La coiffe de la première version représentait une grosse tête de rat : museau
central unique, deux grandes oreilles symétriques et moustaches communes.
L'utilisateur a précisé qu'il s'agit de plusieurs peaux de rats attachées entre
elles. La comparaison des photographies `IMG_5659.jpeg` et `IMG_5660.jpeg`
confirme une superposition irrégulière de petites peaux, avec des museaux,
oreilles et queues placés individuellement autour de la tête et des épaules.

La V2 reprend cette construction et conserve un enroulement sombre autour du
bas du visage. La tenue complète réutilise la base corrigée `skinner-full-v3`
avec une seule grande tresse latérale, visible dans `IMG_5645.jpeg`.

Ces vêtements sont attribués à **Skinner**, dans les scènes du crossover
photographiées par l'utilisateur. Ils ne deviennent pas une coutume générale
des Yautja. La [relecture culturelle du personnage](culture-yautja/COMICS_ET_PRESTIGE.md#16-predator-vs-spider-man--situer-un-chasseur-conçu-comme-une-exception)
reste applicable. Les photos sources sont citées par leur nom ; leurs copies
ne sont pas ajoutées au dépôt par cette reprise.

## Six sources ajoutées

Le [manifeste](../../public/assets/comics/spiderman-skinner/manifest.json)
conserve **45 PNG sources historiques**, soit **85 991 883 octets**. Les six
nouveaux fichiers représentent **11 211 053 octets** : cinq corrections et une
arme supplémentaire. Les copies servies par l'arsenal ne sont pas comptées
comme de nouvelles illustrations.

Tous les fichiers ci-dessous sont dans
`public/assets/comics/spiderman-skinner/`.

| Source V2 | Dimensions | Référence directe | Correction ou ajout |
| --- | ---: | --- | --- |
| `skinner-rat-hood-front-v2.png` | 1326 × 1187 | `IMG_5659.jpeg`, `IMG_5660.jpeg` | Plusieurs petites peaux attachées, museaux individuels, ouverture du visage ; suppression de la tête de rat unique. |
| `skinner-rat-cape-v2.png` | 1312 × 1199 | `IMG_5659.jpeg`, `IMG_5660.jpeg` | Mantelet épais et irrégulier sur les épaules ; petits éléments individualisés. |
| `skinner-rat-outfit-full-v2.png` | 1024 × 1536 | `IMG_5645.jpeg`, `IMG_5659.jpeg`, `IMG_5660.jpeg` | Tenue complète avec les constructions corrigées, une seule grande tresse latérale et l'épaule recouverte par les peaux. |
| `human-face-biomask-v2.png` | 1290 × 1219 | `IMG_5644.jpeg` | Dôme métallique clair, couronne de petits pics, face plus large et pointe inférieure raccourcie ; revêtement sec. |
| `human-face-mask-v2.png` | 1200 × 1310 | `IMG_5641.jpeg` | Cheveux conservés, larges ouvertures, surface souple étirée et relief du nez adouci ; adaptation sans sang. |
| `skinner-curved-hand-blade.png` | 724 × 2172 | `IMG_5666.jpeg` | Lame courbe indépendante tenue de la main gauche sur la couverture, avec dos convexe et pointe courbe. |

Les dimensions, cadrages, empreintes SHA-256 et résultats de lecture alpha sont
consignés dans le [rapport des six sources](qa-spiderman-skinner-fidelity-v2/asset-validation.json).
Le [jeu de prompts](SPIDERMAN_SKINNER_FIDELITE_V2_PROMPTS.json) conserve les
consignes de génération et leurs références.

## Raccord aux personnages et aux sauvegardes

Les cinq corrections remplacent les images consommées par les pièces
existantes. Les **170 identifiants modulaires restent inchangés** : une ancienne
sélection retrouve sa pièce corrigée sans réinitialiser la tenue ou les couleurs.
Les anciens PNG restent présents et sont indiqués comme versions remplacées
dans le manifeste.

L'ancien atlas `skinner-rat-hood.png` conserve un seul emploi actif : le cadrage
de l'écharpe. Ses deux coiffes en tête de rat unique ne sont plus utilisées.
La nouvelle coiffe est recalibrée sur le crâne ; le mantelet passe devant le
torse et derrière la plaque avant (`z: 47`). L'écharpe couvre le bas du
visage. Le biomask métallique reste facultatif, car la vue `IMG_5660.jpeg` le
montre tenu séparément.

Les grandes pointes de l'épaulière sont retirées de la tenue rats par défaut :
les peaux recouvrent cette épaule dans le montage et dans le PNG complet final.
La pièce d'armure reste sélectionnable et conserve son identifiant ; le
catalogue garde ses 170 entrées. L'empreinte finale du sprite complet est
`dc6a1543964c54f9112d337e174a72302afebe6522199ade8331102e8c308e5c`.

**Le sprite complet et le montage modulaire ne montrent pas exactement les
mêmes couches.** Le PNG complet V2 expose le harnais en X et le filet du torse.
Le préréglage modulaire de la tenue rats conserve le vêtement de visages déjà
sélectionné. Ce vêtement reste une couche indépendante ; il n'est pas annoncé
comme dessiné dans le nouveau PNG complet.

Les deux revêtements de visage V2 emploient un traitement sec sans sang. Le
filtrage existant des pièces par **Gore réduit** est conservé, ainsi que leur
sélection dans la sauvegarde. Cette adaptation visuelle n'est pas une
reproduction matérielle 1:1 de tous les détails des photos.

## Lame courbe : refus V1 résolu

La source est `IMG_5666.jpeg`, photographie de la couverture variante créditée
à Björn Barends. La lame apparaît dans la main gauche de Skinner, à droite de
l'image. Sa poignée est en grande partie cachée par les doigts ; sa
reconstruction reste sobre et explicitement non certifiée.

Le modèle `spiderman-skinner-curved-hand-blade` est ajouté au catalogue
`spidermanSkinnerArsenalV1.json`. Il utilise la famille **épée** pour le
comportement de mêlée, les statistiques et les conditions d'accès existants.
Son identité reste distincte de l'épée droite et de la lame de poignet de
Skinner. Le lot comprend désormais **six modèles d'armes et neuf vues**.

La copie d'arsenal se trouve à
`public/assets/produced-arsenal/spiderman-skinner-curved-hand-blade.png`.
Les pixels générés restent inchangés ; cadrage, poignée, échelle et orientation
sont des réglages de rendu. Cette source fixe ne constitue pas une nouvelle
planche d'animation.

## Refus et limites conservés

| Élément | État après cette reprise |
| --- | --- |
| Lame courbe tenue en main | Fournie ; refus V1 résolu et modèle ajouté à l'arsenal. |
| Tête humaine écorchée dédiée | **Non fournie** ; refus conservé, rendu natif existant inchangé. |
| Groupe de corps humains suspendus | **Non fourni** ; première image d'espèce incorrecte exclue, correction graphique refusée. Le support vide demeure le seul décor livré pour cet ensemble. |
| Corps et tête Yautja du premier lot | Atlas statique conservé, sans raccord anatomique actif. |

La reprise ne clôt donc pas tous les refus. Les détails invisibles, le nombre
total et les attaches arrière des petites peaux, la longueur inférieure du
mantelet, les plis complets des revêtements et certains panneaux latéraux du
biomask restent reconstruits. La photo du biomask est oblique ; son adaptation
au rig frontal reste à apprécier artistiquement. Aucun nouveau label 1:1 n'est
accordé.

## Vérification et portée

Le [rapport des sources](qa-spiderman-skinner-fidelity-v2/asset-validation.json)
confirme la présence de pixels transparents et visibles dans les six PNG, la
copie identique des sources et **zéro pixel de bord d'alpha supérieur à 10**.
La tenue complète finale contient **56,78 % de pixels d'alpha 0**. Le halo coloré
visible dans une lecture RGB existe principalement dans ces pixels transparents ;
les zones examinées autour du personnage et entre les jambes sont transparentes
dans la lecture RGBA. Une couleur RGB résiduelle seule ne démontre pas un fond
opaque en jeu.

La revue visuelle constate la disparition de la grosse tête unique de rat,
la lecture séparée des petites peaux, la tresse unique, les contours de la lame
et les principales corrections de proportions des deux masques. Elle laisse
les statuts **`generated-unvalidated`**, **`corrected-awaiting-human-review`**,
**`not-certified-1-to-1`** et **`working-placement`** en place.

La passe finale V2 a réussi **30 tests sur 30**, sans échec, annulation ni test
ignoré, en **13,3 secondes**. Le rapport du navigateur compte **15 rigs attendus
et chargés**, **413 cadrages**, aucun rig en échec, aucune image cassée, aucune
erreur et aucune ressource manquante.

Les deux masques sont aussi examinés isolément : chacun est monté sur les
quinze segments anatomiques avec sa seule couche de masque, sans armure,
coiffure ni arme susceptible de masquer un défaut d'ajustement. L'aperçu du
sprite complet final à sa taille native **1024 × 1536** figure à côté du montage
modulaire ; l'épaule recouverte et la transparence ont été inspectées.

Le contrôle d'intégration vérifie les **45 sources et leurs empreintes**, les
cadrages dans les limites des images natives, les **170 identifiants modulaires**
et les **cinq identifiants de configuration** conservés. Il confirme l'absence
d'emploi des anciennes coiffes erronées et le réemploi limité de leur atlas au
cadrage d'écharpe.

- [Résultats des 30 tests ciblés](qa-spiderman-skinner-fidelity-v2/targeted-tests.tap)
- [Rapport des 15 rigs, des masques isolés et des 413 cadrages](qa-spiderman-skinner-fidelity-v2/report.json)
- [Galerie finale des rigs, des armes et du sprite complet](qa-spiderman-skinner-fidelity-v2/rigs-and-weapons.png)
- [Contrôle des sources, cadrages et identifiants conservés](qa-spiderman-skinner-fidelity-v2/integration-validation.json)

Ces contrôles valident le chargement et le raccordement examinés. Ils ne
constituent pas une validation humaine de fidélité 1:1, un parcours complet de
la mission ou une nouvelle qualification de toutes les animations. Les 53 tests
et captures de la V1 restent des preuves de cette ancienne révision ; ils ne
sont pas réattribués aux nouveaux fichiers ou placements.

## Documents liés

- [Raccord des sprites et du rendu commun](SPIDERMAN_SKINNER_SPRITES_V1.md)
- [Bilan d'intégration et preuves historiques V1](SPIDERMAN_SKINNER_INTEGRATION_V1.md)
- [Mission de New York et réseau électrique](SPIDERMAN_SKINNER_TERRE_V1.md)
- [Présentation des peaux et limites des trophées](SPIDERMAN_SKINNER_TROPHEES_V1.md)

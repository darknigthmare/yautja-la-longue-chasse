# ClanWars V241 — artisans, porteurs et faux phare

## Livré et enregistré

Ce lot ajoute **29 PNG runtime indépendants**, issus de **11 originaux sélectionnés** produits avec `image_gen.imagegen` intégré. Les fichiers sont enregistrés dans le résolveur du jeu, avec les identités visuelles déjà utilisées par U19 et U20.

| Famille | Images indépendantes | Résolution |
| --- | ---: | --- |
| U20, travail mécanique droit / gauche | 8 | `work`, sémantique `artisan-work` |
| U19, marche en portage droite / gauche | 8 | `carry`, sémantique `carry-cargo` |
| U19, traction et alignement droits / gauches | 8 | `work`, sémantique `cargo-haul` |
| Tour au faux signal actif | 1 | `mission-beacon-tower-active` |
| Tour intacte mais éteinte | 1 | `mission-beacon-tower-off` |
| Tour dont l’optique est endommagée | 1 | `mission-beacon-tower-damaged` |
| Tour privée de son optique | 1 | `mission-beacon-tower-empty` |
| Module optique transportable | 1 | `mission-beacon-lens` |

Les unités se trouvent sous `public/game/clan-war/v241/units/{u19,u20}/{left,right}/`. Les objets sont sous `public/game/clan-war/v241/terrain/`. Les manifestes consommés sont `app/game/data/clanWarUnitArtV241.json` et `app/game/data/clanWarMissionArtV241.json`.

Le [résolveur de combat](../../app/game/systems/clanWarCombatArtV235.ts) accepte la nouvelle action `work`. Il relie ces actions aux familles existantes : `generated-v235` pour l’artisan masqué U20, `generated-v236` pour le récupérateur U19 avec sac. Les marches et repos précédents restent disponibles. Une demande de soin ou de frappe incompatible ne sélectionne pas une animation de travail.

Le [registre calculé depuis les résolveurs](runtime-inventory.json) compte **595 PNG runtime distincts** : 436 poses latérales, 24 vues RTS fixes, 48 images d’effets, 79 terrains/objets et huit poses de faune. Les trente rôles conservent leur marche animée dans les deux sens. Douze associations rôle/sens proposent une attaque ; dix associations rôle/sens/action proposent un soutien animé. Les quatre nouveaux cycles de travail et les deux nouveaux cycles de portage constituent six associations, et non six nouveaux rôles.

## Source et identité

La Bible cumulée V6 définit **W3-U19, Récupérateurs de charges**, à la ligne 24 d’« Unités de guerre » : logistique avancée, portage borné et vulnérabilité pendant le chargement. **W3-U20, Artisans d’ancrage**, à la ligne 25, exige des pièces, du temps et l’interruption des tirs pendant la réparation. La Bible ne fournit pas un uniforme cinématographique littéral pour ces rôles originaux.

Les références visuelles sont les poses de marche réellement enregistrées par le jeu :

- `public/game/clan-war/v235/units/u20/right/walk-00.png` et `left/walk-00.png` : biomask de bronze, dreadlocks bagués, tablier d’outils, clé et bobine. Les anciennes illustrations U20 non masquées ne sont pas utilisées comme identité active.
- `public/game/clan-war/v236/units/u19/right/walk-00.png` et `left/walk-00.png` : visage yautja sans masque, sac et couverture roulée, harnais, protections, pagne et poches. Les différences de protections visibles selon le côté sont conservées dans les références respectives.
- Le dispositif de signal reprend les matériaux et la perspective de `mission-portable-beacon` V237 et de `mission-relay-panel-intact` V238. La tour et sa lentille sont des créations originales pour RTS15, pas des accessoires attestés d’un film.

Les directions ont été **générées séparément**, chacune depuis sa référence de côté. Aucun miroir, recoloriage ou déformation raster ne produit une nouvelle pose. Tous les prompts exacts, chemins de sorties et SHA-256 sont conservés dans [generation-prompts.json](generation-prompts.json). Aucun des onze résultats n’a été rejeté ou perdu pendant cette passe.

## Objets séparés et actions physiques

Les mains U19 du cycle de portage soutiennent une charge **absente des pixels du personnage**. La caisse doit rester un objet indépendant dessiné une seule fois à sa position réelle, y compris si plusieurs personnes partagent son poids. La traction U19 ne contient pas non plus de corde intégrée : le câble suit l’objet du moteur. Ces choix évitent de fabriquer visuellement une caisse ou un câble supplémentaire pour chaque opérateur.

Le travail U20 représente un mouvement de clé, avec la bobine attachée au côté et les deux mains libres pour l’intervention. Aucun établi, mur, mécanisme ou cible supplémentaire n’est incorporé au sprite.

Les trois boucles comportent quatre poses à huit images par seconde. Le renderer doit alimenter leur horloge avec la progression de travail effective ou le déplacement en portage. Une attente de garde, de marée, d’accès ou d’opérateur conserve une pose immobile. La disponibilité d’une boucle dans le résolveur ne suffit pas à autoriser une action du moteur.

La tour vide est un état distinct : lorsque la lentille est portée, tombée au sol ou partie avec son porteur, elle ne reste pas simultanément visible au sommet. Les quatre états de tour partagent le même point d’ancrage source et la même hauteur de référence de **1 172 pixels**, même si la silhouette vide est plus courte. Le module séparé possède sa propre échelle.

## Extraction et vérification

Commande depuis la racine du dépôt :

```bash
node art-source/clan-war-v241/extract-art.mjs
node art-source/clan-war-v241/build-runtime-inventory.mjs
node --test tests/clan-war-art-actions-v239.test.mjs tests/clan-war-art-actions-v240.test.mjs tests/clan-war-art-actions-v241.test.mjs
```

L’extraction détecte les gouttières transparentes, puis copie des rectangles RGBA avec huit pixels de marge. Elle ne repeint ni visage, ni couleur, ni contour, ni transparence. Les 29 découpes sont comparées aux échantillons des originaux : **zéro différence RGBA**, 29 hashes de pixels distincts, transparence réelle et alpha maximal des bords de **1/255**.

Chaque feuille d’unité conserve une échelle unique fondée sur sa plus grande silhouette. Une pose penchée n’est donc pas agrandie à la taille d’une pose debout. Le centre horizontal nominal de chaque cellule fournit l’ancrage horizontal ; le point de contact opaque le plus bas ancre chaque pose au même sol dans le jeu. Les pivots et rectangles sont des métadonnées ; les pixels ne sont pas déplacés ou reconstruits. Les quatre tours partagent directement le pivot de la version active sur leur canevas commun de 1 254 × 1 254.

Les **14 tests** d’art V239, V240 et V241 réussissent. Les cinq tests nouveaux vérifient les résolutions et sémantiques d’action, la conservation des identités, le portage distinct du soin, les échelles et ancrages, l’absence physique d’optique sur la tour vide, l’alpha, la provenance et tous les pixels extraits. Le lint des scripts d’art, du résolveur et du test V241 termine sans erreur ni avertissement. Les preuves sont dans [validation-art.json](validation-art.json), [validation-art-tests.txt](validation-art-tests.txt), [validation-art-lint.txt](validation-art-lint.txt) et [art-extraction-audit.json](art-extraction-audit.json).

Les originaux et leurs variantes ont été inspectés lors de la production : silhouette entière, maintien de l’équipement, mains, espace entre poses, état visible de l’optique et perspective. La recette interactive du renderer appartient au bilan général V241 ; ces contrôles de pixels ne prouvent ni une mission complète dans le navigateur, ni des performances.

## Limites conservées

`humanArtValidated:false` et `canonCertified:false` restent présents. La fidélité de découpe RGBA ne certifie pas une fidélité canonique 1:1. L’examen humain des proportions, de la continuité des gestes et de la lisibilité à l’échelle réelle reste ouvert.

La transition de prise U01, les autres attaques, les blessures/chutes, les directions RTS animées sous huit angles et les effets audio ne sont pas produits par ce lot. Les cycles U07 d’attaque V237 existaient déjà et n’ont pas été dupliqués.

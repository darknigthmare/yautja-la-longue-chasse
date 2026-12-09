# ClanWars V240 — pisteurs U01 et manutention du ponton

## Livré et raccordé

Le lot ajoute **20 PNG runtime indépendants**, issus de **six originaux sélectionnés** :

| Famille | Images indépendantes | Résolveur |
| --- | ---: | --- |
| U01, marche droite | 4 | `resolveCombatArtV235("W3-U01", "right", "walk")` |
| U01, marche gauche | 4 | `resolveCombatArtV235("W3-U01", "left", "walk")` |
| U01, tir droit | 4 | `resolveCombatArtV235("W3-U01", "right", "attack", "ranged-shot")` |
| U01, tir gauche | 4 | `resolveCombatArtV235("W3-U01", "left", "attack", "ranged-shot")` |
| Treuil au repos / en traction | 2 | `mission-cargo-winch-idle`, `mission-cargo-winch-active` |
| Caisse au sol / arrimée | 2 | `mission-cargo-crate-ground`, `mission-cargo-crate-secured` |

Les quatre séquences U01 appartiennent à la famille visuelle `generated-v240`, à
huit images par seconde. La marche boucle ; le tir s'arrête sur sa dernière pose
tant qu'un nouvel événement de tir n'a pas été émis. Le repos conserve une vraie
pose de marche figée, explicitement marquée `derivedStill`, sans produire une
animation supplémentaire. Une demande de coup de bouclier ou d'une autre action
incompatible ne joue pas le tir. L'horloge existante de simulation garde les
animations immobiles en pause ; une reprise ne rejoue pas un tir historique.

Les anciennes poses U01 restent conservées dans leurs fichiers et manifestes.
Le nouveau résolveur préfère la famille V240 pour ce rôle sans remplacer les
autres identités. Le bateau V238 et le mécanisme de quai V239 sont réutilisés ;
ils ne sont pas comptés parmi ces vingt ajouts.

Les PNG se trouvent sous `public/game/clan-war/v240/units/u01/{left,right}/` et
`public/game/clan-war/v240/terrain/`. Les deux manifestes consommés sont
`app/game/data/clanWarUnitArtV240.json` et
`app/game/data/clanWarMissionArtV240.json`.

## Sources et intention artistique

La Bible cumulée V6 définit **W3-U01, Pisteurs de lisière**, à la ligne 6 de
« Unités de guerre » : rôle de reconnaissance C6, attaque I6, portée K6 et
limite face aux spécialistes de mêlée N6. Elle ne décrit pas le modèle exact
de leur arme. L'identité visuelle vient des deux poses U01 du projet, notamment
`public/game/clan-war/v235/units/w3-u01-right-static-native.png` : peau tachetée,
visage yautja sans masque, dreadlocks noirs bagués, harnais croisé, brassards,
pagne gravé, poches et protections des tibias. Il s'agit d'un rôle original du
jeu, et non de la reproduction d'un personnage nommé d'un film.

Le petit objet cylindrique déjà tenu par U01 est interprété ici comme un
**lanceur compact de reconnaissance**, cohérent avec son attaque à distance
générique. Son mécanisme détaillé, sa munition et son apparence précise ne sont
pas définis par la Bible ou certifiés par une référence de film. Aucun canon
d'épaule, masque ou autre grande arme n'est ajouté au personnage.

Les accessoires sont des créations originales pour le contrat **W3-RTS14** et
son environnement **W3-MAP07** : treuil installé, charge au sol et charge arrimée.
Les reliefs de bronze usé et métal sombre reprennent les matériaux du projet.
Les deux états d'un même accessoire gardent la même hauteur de référence et le
même pivot nominal. La corde longue, les déplacements, les réservations et le
chargement réel appartiennent au moteur et au renderer, pas aux pixels du PNG.

Les sorties d'images ont été inspectées visuellement lors de la production :
corps entier, silhouette, équipement, positions des bras et des pieds,
séparation des objets, lisibilité du repos et de la traction du treuil. Les
asymétries incorrectes décrites ci-dessous ont été exclues. Ces inspections ne
sont pas une validation artistique humaine ni une certification canonique 1:1.

## Gauche, droite et corrections

Les directions ont été **générées indépendamment**. Aucune opération de miroir
n'a servi à produire les fichiers runtime.

Deux essais gauches ont montré une inversion de prise : l'objet était tenu par
le bras gauche proche, alors que le bras droit devait rester porteur ; le premier
cycle de marche changeait même la prise entre ses poses. Ces essais sont
**conservés hors runtime** dans `u01-walk-left-original.png` et
`u01-attack-left-original.png`. Ils ne constituent pas huit poses livrées en plus.

La correction du tir gauche place le bras gauche proche sous l'avant du lanceur
et la main droite à l'arrière. Le cycle de marche gauche utilise ensuite cette
prise basse à deux mains et la maintient entre ses quatre phases. La marche
droite garde l'objet baissé dans la main droite. **Le changement de direction
fait donc passer d'une prise de marche à une main à une prise basse à deux mains,
sans animation de transfert dédiée.** Ce raccord reste à améliorer ; il n'est
pas présenté comme une séquence de transition complète.

La continuité fine de l'anatomie, des motifs de peau, des attaches, le glissement
apparent des pieds et les variations d'armure restent soumis à une revue
artistique. Les quatre phases de marche et de tir ne représentent ni un cycle
UHD de plusieurs dizaines d'images, ni huit angles RTS animés.

## Refus et générations non retenues

Les prompts exacts, les entrées, les chemins de sortie, les empreintes des copies
et le statut de chaque tentative sont conservés dans
`unit-generation-prompts.json` et `mission-generation-prompts.json`.

| Tentative | Résultat et traitement |
| --- | --- |
| U01 marche droite initiale | Refus `output` / `other`, ID `7ea02baf-ae99-46e6-8518-6512590ae04d` ; aucun PNG produit |
| U01 marche gauche initiale | Refus `output` / `other`, ID `db4a35ba-85ea-4160-aace-d821877db5e7` ; aucun PNG produit |
| Correction de main du premier cycle gauche | Refus `output` / `other`, ID `ea9c72a9-9916-47ce-81ba-9f773d724e05` ; aucun PNG produit |
| Premier treuil | Halo large partiellement transparent avec motif de damier ; source conservée, exclue du runtime ; nouvelle génération propre retenue |
| Premier cycle gauche et premier tir gauche | Deux sources conservées pour provenance ; erreurs de prise corrigées dans des générations distinctes ; exclues du runtime |

La référence anatomique NECA était incluse dans la première demande refusée,
pas dans la génération droite finalement retenue. Il ne faut donc pas présenter
le résultat final comme une comparaison exhaustive validée contre cette photo.

## Extraction et preuves

Commande depuis la racine du dépôt :

```bash
node art-source/clan-war-v240/extract-art.mjs
```

Le script lit `extraction-config.json`, localise les séparations dans les vallées
transparentes, conserve les marges et découpe avec `sharp.extract()`. Il n'applique
**ni redimensionnement, ni miroir, ni repeint, ni suppression ou remplacement
d'alpha**. Les couleurs de bord natives restent présentes. Le seuil alpha 16
sert uniquement à mesurer les limites visibles, pas à modifier les pixels.

Chaque séquence partage un centre horizontal nominal et une ligne de sol
calculée depuis les pixels opaques. Le cadrage commun de la galerie évite de
changer l'échelle entre une pose étroite et une pose de tir étendue. Les colliders
et les portées continuent à provenir des données du jeu.

`art-extraction-audit.json` conserve les rectangles source, pivots, dimensions,
SHA-256 des fichiers et pixels, empreintes de blobs Git et références de chaque
original. Les **20 découpes ont zéro échantillon RGBA différent de leur rectangle
source**, vingt empreintes de pixels distinctes, un alpha réel, des corps/objets
contenus et un **alpha maximal de bord de 1/255**.

La suite ciblée a exécuté **12 tests réussis**, zéro échec/annulation/ignoré :
cinq nouveaux cas V240, quatre cas d'art V239 et trois cas de cadrage V239. Elle
vérifie les résolveurs, le refus d'une action incompatible, les événements de tir,
la pause/reprise, les échelles des accessoires, les vingt PNG réels, leurs pixels
et l'exclusion des essais non retenus. Le lint du résolveur modifié et le contrôle
de syntaxe du script d'extraction passent également.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/clan-war-art-actions-v240.test.mjs tests/clan-war-art-actions-v239.test.mjs tests/clan-war-art-gallery-presentation-v239.test.mjs
node node_modules/eslint/bin/eslint.js app/game/systems/clanWarCombatArtV235.ts
node --check art-source/clan-war-v240/extract-art.mjs
```

Preuves spécifiques à ce sous-lot : `validation-art-tests.txt`,
`validation-art-lint.txt` et `validation-art.json`. La suite commune V240,
l'inventaire cumulatif, le contrôle TypeScript et la recette navigateur sont
tenus séparément par le raccord principal. Les tests de pixels ne valident pas
la jouabilité, les FPS ou la fidélité artistique.

Toutes les fiches gardent `humanArtValidated:false` et `canonCertified:false`.

# RTS V238 — sources publiées récupérées le 4 décembre 2026

La galerie **Archives → Sprites → RTS V238 · 7 originaux / 25 images** rend consultable le nouveau lot artistique publié dans la [PR #254](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/254), figé au commit [`a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb). Cette livraison ajoute **32 images distinctes** : sept sources originales et vingt-cinq images extraites de ces sources sur la branche productrice.

Les octets publiés sont conservés sans génération, redimensionnement, miroir ni nouvelle extraction. Le raccord concerne la consultation des sources. Les règles RTS, leurs états de mission et leurs séquences animées restent ceux de leur branche de production ; aucun code de gameplay de cette branche n’est importé par ce lot.

## Contenu et rôles

| Sujet | Sources originales | Images extraites publiées | Consultation |
| --- | ---: | ---: | --- |
| Équipe d’extraction U17, portage à droite | 1 | 4 poses | Deux porteurs adultes et un patient couvert anonyme, dans quatre poses de la même équipe |
| Équipe d’extraction U17, portage à gauche | 1 | 4 poses | Source gauche dessinée séparément ; aucune symétrie ajoutée lors de la récupération |
| Soigneur U18, stabilisation | 1 | 8 poses | Quatre poses dans chaque direction ; le patient est extérieur à ces dessins |
| Relais et verrous | 1 | 6 états | Boîtier et panneau intacts/brisés, verrou actif/inactif |
| Pont de racines | 1 | 1 | Objet de mission statique |
| Décombres d’effondrement | 1 | 1 | Objet de mission statique |
| Transport côtier | 1 | 1 | Objet de mission statique |
| **Total** | **7** | **25** | **16 poses de soutien et 9 états/objets de mission** |

Ces comptes désignent des images, des poses et des états ; ils ne représentent pas 32 personnages. Les poses de soutien restent des fiches de référence, séparées des apparences de PNJ. Les sept originaux restent identifiés comme sources ; chaque image extraite possède une fiche distincte et un renvoi vers son original visible dans **Bases natives de comparaison**. Les images restent des créations du projet sans validation artistique humaine ni certification canonique 1:1.

## Versions et absence dans la destination

Le contrôle a comparé les neuf branches suivies au précédent relevé [`pinned-production-branches.json`](../lost-assets-recovery-20261204/pinned-production-branches.json). Sept têtes sont inchangées, dont PR #257 / LOT09. La PR #255 a avancé jusqu’à `730bf15ae36594d05bce5d698f5c85f273a2fde0` ; ses onze nouveaux JPG sont des captures de QA Homeworld, sans nouveau sprite ni archive à récupérer. La PR #254 a avancé de `47f2f37b5788bf85224c5b490851732c7072664a` au commit V238 ci-dessus ; son delta contient les 32 nouveaux PNG.

Les 32 chemins et leurs 32 blobs étaient absents de l’arbre complet de la destination `55814456bd4751b6a36c6f98aca3b09566f3b978` : 39 505 entrées contrôlées, aucun chemin et aucun blob identique. Ce contrôle porte sur les nouvelles livraisons depuis le relevé précédent. Le compteur « 515 sprites » de la branche RTS inclut ses livraisons antérieures ; il ne décrit pas le nombre de nouveaux fichiers récupérés ici. Les liens V234–V237 des sources originales sont conservés comme références de la branche productrice.

## Fichiers et provenance

- [`manifest.json`](manifest.json) : reçu daté, 32 images sélectionnées, dimensions, SHA256, blobs Git, rôles, rectangles et pivots publiés, limites du raccord et état des 2 760 enregistrements antérieurs.
- [`source-files.json`](source-files.json) : métadonnées des 53 chemins publiés copiés exactement, soit 32 PNG et 21 fichiers de provenance.
- [`branch-delta.json`](branch-delta.json) : relevé des neuf têtes comparées et résultat de la comparaison avec l’arbre complet de la destination.
- [`comparison-files.json`](comparison-files.json) : listes des fichiers des deux deltas publiés PR #254 et PR #255, obtenues par comparaison GitHub ; les onze JPG Homeworld y sont identifiés comme captures de QA.
- [`known-tree.json`](known-tree.json) : 60 entrées réutilisables par l’outil de publication, dont les sept chemins publics d’exposition des originaux qui réemploient leurs blobs existants.
- [`import-source-snapshot.py`](import-source-snapshot.py) : importeur reproductible ; il vérifie toutes les tailles et tous les blobs avant la copie, refuse l’écrasement de fichiers différents et n’exécute aucun script artistique ou de gameplay de la livraison source.
- [`art-source/clan-war-v238/`](../../art-source/clan-war-v238/) : les sept originaux et leurs 21 documents/scripts de provenance, conservés à l’identique. Les résultats d’extraction et de gameplay présents dans ces documents sont les constats de la branche productrice, distincts des vérifications d’intégration de ce dossier.
- [`rtsV238SourceRecovery20261204.json`](../../app/game/data/rtsV238SourceRecovery20261204.json) : les 32 fiches du nouveau filtre de galerie.

Les 32 images distinctes représentent **25 365 979 octets**. Les sept sources sont également exposées sous `public/game/clan-war/v238/sources/` afin que le navigateur puisse les afficher ; ces copies strictement identiques représentent **12 068 447 octets** supplémentaires dans le checkout, mais aucun nouvel original et aucun nouveau blob Git. Les 25 images extraites gardent leurs chemins natifs publiés sous `public/game/clan-war/v238/units/` et `terrain/`, pour rester compatibles avec une éventuelle intégration ultérieure de leur branche.

## Vérification de ce raccord

Le détail reproductible est dans [`verification.json`](verification.json). Les cinq tests ciblés contrôlent les octets, dimensions, identités, liens vers les originaux, 60 blobs de publication et la conservation des 2 760 enregistrements précédents. Le banc navigateur exécute le vrai composant de galerie : il contrôle les 32 affichages, les filtres par groupe et rôle, la pagination, les renvois vers les sept originaux et les compteurs des six sélections antérieures récentes. Le contrôle TypeScript global n’est pas relancé pour ce raccord ciblé.

Les captures de [`qa/`](qa/) montrent la galerie, deux comparaisons entre image extraite et original, et les sept originaux composés par le navigateur sur fonds clair, sombre et magenta. La revue visuelle assistant de ces captures vérifie la lisibilité et la transparence à cette échelle ; elle ne remplace ni une validation artistique humaine ni une certification de fidélité canonique.

Après l’ajout séparé des deux études de luminaires Badlands, le [contrôle combiné final](../recovery-continuation-20261204/qa/gallery/verification.json) vérifie à nouveau les 32 sources RTS, les deux nouvelles études et leurs références. Ce passage compte 52 contrôles navigateur réussis et neuf tests ciblés, dont les cinq contrôles RTS. Les captures du dossier `qa/` présent restent le relevé intermédiaire du lot RTS seul ; le dossier [galerie combinée](../recovery-continuation-20261204/qa/gallery/) contient la preuve des fichiers d’interface finaux.

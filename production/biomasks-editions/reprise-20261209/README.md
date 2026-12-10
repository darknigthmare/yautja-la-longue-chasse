# Reprise des biomasks — 9 décembre 2026

**Trois reconstructions visuelles produites : Abyss, Cyclone et Vapor.** Chaque modèle possède un master transparent et un export proportionnel de 192 pixels de hauteur. Les six images ont été décodées ; les exports ont été affichés et examinés.

**État : images produites et normalisées, essayage porté encore à faire.** Aucun de ces nouveaux fichiers n'est annoncé comme intégré, testé en jeu ou certifié 1:1. Après le retour de l'environnement, l'export a été reproduit en CLI et les six PNG décodés indépendamment. Ces contrôles portent sur les fichiers ; l'essayage sur le personnage reste à réaliser.

## Résultat visuel

| Modèle | Export à 192 px | Master | Correction |
| --- | --- | --- | --- |
| Abyss | ![Abyss](abyss/export-192.png) | [Master transparent](abyss/master.png) | Joues ouvertes, mécanisme central exposé, optiques maillées sombres. |
| Cyclone | ![Cyclone](cyclone/export-192.png) | [Master transparent](cyclone/master.png) | Deux sorties cylindriques rétablies, six composants concentriques, visière sombre. |
| Vapor | ![Vapor](vapor/export-192.png) | [Master transparent](vapor/master.png) | Ouvertures du museau et des joues, optiques sombres, inserts dorés. |

Référence primaire réellement inspectée : [annonce IllFonic des trois masques](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768). Les copies de référence et leurs SHA-256 sont déjà archivées dans [references/phg-official-20261207](../references/phg-official-20261207/). Il s'agit de reconstructions frontales à partir d'une vue oblique ; cette production ne certifie pas les détails cachés.

## Taille des fichiers et taille portée

| Modèle | Master produit | Export produit | Ancien calque porté A/B |
| --- | ---: | ---: | ---: |
| Abyss | 1105 × 1424 | 150 × 192 | 152 × 192 |
| Cyclone | 1158 × 1359 | 148 × 192 | 160 × 192 |
| Vapor | 1145 × 1374 | 142 × 192 | 155 × 192 |

Les dimensions ci-dessus décrivent des fichiers. Elles ne constituent pas une mesure de la taille portée dans le jeu. Le recadrage ignore les traces d'alpha inférieures à 16 qui élargissaient artificiellement le rectangle du dessin. Deux pixels de marge transparente sont gardés autour de l'export ; le contenu est réduit proportionnellement, sans redessiner son contour. Les masters sont conservés tels qu'ils ont été générés.

L'ancienne réserve de largeur d'environ 11 % de Vapor concernait le master historique. Elle n'a pas été appliquée une seconde fois aux calques A/B déjà recalés. Leur mise en place actuelle est conservée.

## Raccord restant

Le moteur possède déjà le raccord aux **six morphologies × deux styles de tête**. Le repère Classic est **(156, 60,5)** sur la toile de 256 × 384. Les masques fermés utilisent une tête aux mandibules repliées ; les masques partiels conservent leurs ouvertures.

Le centre optique et l'émetteur doivent être relevés sur chaque **nouvelle** image. Un redimensionnement global, ou la copie automatique du placement de l'ancienne image, ne suffit pas. Le manifeste conserve donc `placement: null` et `emitter: null` pour ces exports. Les anciennes éditions A/B gardent leurs images, leurs identifiants, leurs provenances et leurs empreintes.

## Contrôles effectués

- Les trois images officielles et les trois reconstructions ont été examinées visuellement.
- CRC des blocs PNG, Adler32 zlib, dimensions RGBA et contenu alpha contrôlés.
- Les trois exports ont une hauteur de 192 pixels et un fond réellement transparent.
- Le cycle décodage → encodage → décodage des exports conserve exactement leurs pixels RGBA.
- Les trois exports réduits ont été affichés et examinés.

Le montage sur le personnage, les poses, les douze combinaisons de têtes et l'interaction dans la personnalisation restent à vérifier pour ces nouvelles images. Les anciens rapports d'essayage ne sont pas réattribués à ces nouvelles images.

Le script [export-biomask-revisions-20261209.mjs](../../../scripts/export-biomask-revisions-20261209.mjs) reproduit l'export depuis les masters. Il a été exécuté sans `--write` avec Node 24.22.3 sur une copie bornée des octets Git exacts de `2ff5cdd226b0d27cb380e76ebdfc54437954aeaf` : trois exports vérifiés, masters et exports inchangés. Un second décodeur, Pillow, a chargé les six PNG RGBA avec les dimensions attendues. Le [reçu CLI](cli-verification.json) conserve les empreintes, la commande et les limites. Le workflow `biomask-revision-exports-20261209.yml` reproduit désormais ce contrôle en Node 22 et conserve son propre reçu lié au SHA exécuté.

## Manques encore ouverts

| Cible | Situation vérifiée |
| --- | --- |
| Witch PHG | Aucun biomask autonome équipable retrouvé. Galerie officielle localisée ; vue du masque encore à inspecter. |
| Exalted PHG | Aucun biomask autonome équipable retrouvé. Galerie officielle localisée ; vue du masque encore à inspecter. |
| Gladiator PHG | Aucun biomask autonome équipable retrouvé. Les fichiers du chantier des armes montrent le trident et une vue de dos ; ils sont exclus. |
| Djinn / Hunters II, moitié détruite | L'état intact existe ; l'état endommagé reste à produire sur référence. |
| White Skull | Peinture à documenter sur sa coque réelle, sans inventer une géométrie de masque. |

Les sources, les prompts complets, les métriques et les étapes restantes sont consignés dans [manifest.json](manifest.json).

## Inventaire et portée

À la base `86fa64f75eca9a109f620591c6a9b9fdddac4679`, les registres contiennent 445 éditions dont 442 équipables. Avec 33 masques antérieurs, cela donne **475 choix de masque**, hors visage découvert. Cette reprise n'ajoute pas encore de choix équipé.

Les **46 lignes anciennes « à illustrer » du CSV V181–V186** avaient déjà été réconciliées. Ce relevé est distinct des **46 cibles historiques du suivi de novembre**, dont le rapprochement a permis de retrouver les manques ci-dessus. La présence d'un fichier ne prouve pas sa fidélité artistique.

Cette passe est centrée sur les biomasks existants du jeu. Elle ne modifie pas les catalogues séparés des 90 créations originales et 50 Bad Blood ; leur présence dans un catalogue ne constitue pas un raccord au personnage.

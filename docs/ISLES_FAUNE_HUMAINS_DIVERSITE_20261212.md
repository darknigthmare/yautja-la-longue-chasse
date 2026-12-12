# The Isles · diversité de la faune et des humains (12 décembre 2026)

Demande du propriétaire : « diversité flore, faune, humanité ». La flore et le relief sont traités dans
[ISLES_TERRAIN_NATUREL_20261212.md](ISLES_TERRAIN_NATUREL_20261212.md). Ce document couvre l’aspect des
animaux et des personnes de l’archipel. Aucune règle de jeu ne change : santé, dégâts, honneur, alerte et
populations restent ceux de `islesLivingWorldV1.json`.

## Constat avant le changement

- Les 43 types de personnes n’avaient que deux couleurs (armé, non armé), une seule taille et une seule
  carrure. Un civil non armé portait la même arme dessinée qu’un policier.
- Les 53 espèces se partageaient 11 modèles. Les teintes prévues dans `speciesModels.tints` n’étaient pas
  appliquées : la scène ne teintait que les hélicoptères. Un coyote, une hyène et un loup étaient le même loup.
- 18 espèces sans modèle (oiseaux, serpents, phoque, tortue, singe, renard, rat…) étaient dessinées avec le
  volume du sanglier, y compris en vol.

## Ce qui change

Données : [`app/game/data/islesLivingLookV1.json`](../app/game/data/islesLivingLookV1.json).
Module pur : [`app/game/isles/islesLivingLookV1.ts`](../app/game/isles/islesLivingLookV1.ts).

### Animaux

| Champ | Effet |
|---|---|
| `scale` | Gabarit de l’espèce par rapport au modèle emprunté (élan 1,45 ; chèvre 0,55 ; rhinocéros 1,35). |
| `vary` | Écart individuel de taille, ± 7 %, tiré du numéro de l’animal. |
| `tint`, `tints` | Robe appliquée au modèle. Une liste donne plusieurs robes dans une même harde ou meute. |
| `shape` | Silhouette simple d’une espèce sans modèle : `bird`, `serpent`, `seal`, `flat`, `small`, avec sa longueur. |

Le python et l’anaconda quittent le modèle du crocodile pour une silhouette de serpent.

### Personnes

Chaque personne reçoit, d’après son numéro : une peau (6), des cheveux (6), un bas (6), un haut tiré de la
liste de son type, une taille (0,90 à 1,08) et une carrure (0,88 à 1,16). Un métier reconnaissable porte un
couvre-chef (`hat`) : casque de chantier, casquette de police, casque militaire, chapeau de touriste. Un
uniforme garde une seule couleur de haut ; la personne dessous varie. Les lycéens sont plus petits.

Une personne non armée ne porte plus d’arme. Les types qui ont un modèle 3D (fermier, bûcheron, détenu,
braconnier, unité tactique…) gardent leur modèle : seule leur taille varie.

### Même aspect pour tous les joueurs

Le look vient d’un hachage du numéro (`islesLookHashV1`), sans hasard ni horloge. Deux clients qui voient la
même personne la voient habillée de la même façon. Rien n’est envoyé sur le réseau ni écrit dans la sauvegarde.

## Vérifications

- Tests : `tests/isles-living-look-v1.test.mjs` (8 tests). Ils vérifient que chaque espèce et chaque type a un
  look, que deux espèces sur un même modèle se distinguent par la robe ou le gabarit, et qu’une foule varie.
- Navigateur : `node scripts/qa-isles-living-look-v1.mjs` aligne des personnes et des animaux dans la vraie
  scène Three, sur l’île de test. Captures dans `production/qa/evidence/isles-diversite-20261212/`.
  Chromium en rendu logiciel ; 24 modèles chargés.
- Revue visuelle des captures par l’auteur du changement seulement. Pas de revue artistique indépendante.
- Performances non mesurées. Le look est mis en cache par numéro ; une silhouette simple compte 3 à 14 boîtes.

## Limites connues

- Le rhinocéros reste un buffle gris agrandi, le morse un buffle brun, la chèvre et le mouflon un petit cerf
  à bois, le mouton un sanglier clair. Il faudrait des modèles propres.
- Les silhouettes simples ne sont pas animées : un oiseau en vol ne bat pas des ailes.
- Les modèles 3D de personnes ne changent pas de couleur.
- La chasse libre de Verdant et la Chasse inversée (hors villes) gardent leurs couleurs par rôle.

## Suite du 12 décembre : îles peu peuplées

Demande du propriétaire : « plus de PNJ, faune, flore, détails, etc., cohérents ».

- **Habitat écrit dans les données.** Une espèce peut porter `habitat` et `swims`. Les barracudas et la raie naissaient sur la
  terre ferme, le crocodile marin et le python ne nageaient pas : c'est corrigé.
- **Sept espèces** pour les îles qui en avaient le moins : rennes et renard arctique (Frost Isle), poneys des landes (Highland
  Isle), zèbres et phacochères (Tallgrass), tapir (Verdant), ragondins (Saltmarsh). Aucun apex ajouté.
- **Espèces existantes étendues** là où elles sont chez elles (détail dans la fiche du monde vivant, révision du 12 décembre).
- **Prédation et migration** : le lion chasse aussi le zèbre, la hyène le phacochère, le loup arctique le renne ; zèbres, rennes
  et poneys se déplacent en troupeau.
- **Habitants** : pêcheurs, marins et touristes à Porto Solana, berger et chien sur les terrasses, promeneurs sur les falaises
  de Highland Isle, villageois à Northwick et à Bayou Cross, pêcheurs à Port-Tahren, garde et touristes de safari au point d'eau
  de Tallgrass le jour, braconniers la nuit. Aucune faction nouvelle, aucune police sur les îles sans ville.
- **Petits objets** : listes par île allongées avec les objets déjà dessinés (casiers, poteaux, palettes, bottes de foin, rondins).
- Un éléphant a été essayé puis retiré : agrandi 2,1 fois, le modèle du buffle ne ressemblait pas à un éléphant.

Preuves : `production/qa/evidence/isles-life-20261212/`.

## Seconde passe du 12 décembre : faune commune et métiers

Demande du propriétaire : « continue à ajouter des variétés de PNJ, d'animaux ».

- **Dix-sept espèces** : chats errants, écureuils, lapins, canards, flamants roses, pélicans, macareux, chouette, toucans,
  chauves-souris, iguanes, tatou, crabes, vaches, gnous, lynx, dauphins. Le détail (île, valeurs) est dans la
  [fiche du monde vivant](campagne/ISLES_MONDE_VIVANT_20261128.md), tableau de la faune.
- **Dix-huit métiers civils**, chacun rangé dans les lieux où on l'attend (école, plage, marina, église, ferme…).
- Halcyon Cay reçoit trois espèces et non quatre : avec une de plus, les tortues ne sortaient plus au tirage dans les cellules
  que vérifie `tests/isles-fauna-v1.test.mjs` ; l'iguane reste sur Ember.
- Le lynx a le tempérament « chasseur » : la table de prédation n'accepte que les chasseurs et les meutes.


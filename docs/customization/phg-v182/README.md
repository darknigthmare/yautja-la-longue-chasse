# PHG V182 — Jotun : Shock Gauntlet, premier prop autonome (candidat graphique)

**Date : 30 novembre 2026.** Suite du [lot V181](../phg-v181/README.md) et des [11 prompts correctifs](../phg-v181/PROMPTS_RECONSTRUCTION_HQ.md), dans `Yautja — La Longue Chasse / The PIT`.

## Ce qui a réellement été produit

Un nouveau dessin individuel original représente **un Shock Gauntlet lourd, avec deux manivelles visibles et un émetteur circulaire à lueur rouge**, inspiré de l'armement de Jotun ; ses proportions et ses matériaux ne sont **pas** certifiés conformes à PHG. Contrairement aux contact sheets précédentes, la source est bien **un seul objet sans personnage**. Le fichier généré avait un damier blanc/gris RGB intégré : un détourage technique a ajouté un canal alpha pour produire un candidat transparent.

**Inventaire V182 : 10 fichiers PNG, 13 entrées dans le ZIP :**

| Famille | Nombre | État |
| --- | ---: | --- |
| Gauntlet original détouré, 3/4 | 1 | Concept source principal, ~1510×1010, PNG alpha, non animé |
| Aperçu 384×256 | 1 | Le même concept réduit ; affichage non équipable en forge |
| Masque d'émission rouge | 1 | Extraction de couleurs depuis le même concept, étude |
| Quatre phases de lumière | 4 | Multiplicateurs d'alpha du masque ; **pas** une véritable animation d'ultrasons PHG |
| Manivelle supérieure, manivelle inférieure, émetteur | 3 | Découpes partielles **CROP-ONLY** : surfaces cachées manquantes, pas encore riggables |
| **Total** | **10** | **0 pièce validée 1:1 ; 0 intégration combat** |

Les 13 entrées ZIP sont ces 10 PNG, un aperçu JPG, un `manifest-v182.json` avec dimensions et SHA-256 de chaque PNG, et ce cahier de réception. Les PNG ont un alpha non vide et des pixels totalement transparents ; le ZIP a été vérifié par extraction et test CRC. **La validation de silhouette, de géométrie, de vues opposées et de mouvements articulés est encore requise.**

## Conservation, vérification et affichage

- [Archive ZIP V182 sur Google Drive](https://drive.google.com/file/d/1TERQNhhIvuJfabIj5ug3CJvf9fDxA67U/view?usp=drivesdk)
- [Aperçu JPG sur Drive](https://drive.google.com/file/d/1Gcy0TsjOe45nRPYRjGdgjFuRMom1e0Tl/view?usp=drivesdk)
- [PNG 384×256 sur Drive](https://drive.google.com/file/d/1s-_smw6GW82s8P6E-U0GinNYnuHltlQv/view?usp=drivesdk)
- [Dossier Drive V180–V182](https://drive.google.com/drive/folders/1VPgElKfaGxeMn5GqsgdEKhJoT2oGYLpr)
- [PR #232 GitHub](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/232)

L'archive ZIP est enregistrée en **6 segments Git** dans `art-source/phg-v182/archive/YAUTJA_PHG_V182_JOTUN_SHOCK_GAUNTLET_DRAFT.zip.part01` à `part06`. Taille **3 454 724 octets** ; les cinq premiers segments font **589 824 octets**, le dernier **505 604 octets** ; empreinte SHA-256 globale `f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3`.

Reconstruction sans toucher au jeu :

```bash
node scripts/restore-phg-v182-candidates.mjs --check
node scripts/restore-phg-v182-candidates.mjs --restore
```

L'aperçu est aussi disponible à `public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png`, seulement dans le panneau PHG de `HunterPieceForgeV146`. Aucune nouvelle sélection de gauntlet, déblocage ou stat ne dépend de cette image. Il n'a pas été copié dans les sprites `validated` des composants de combat.

## État de production et point de reprise exact

Le fichier [`CONTINUATION_STATE.json`](CONTINUATION_STATE.json) enregistre les quantités V180–V182 (40 + 15 + 10 PNG, y compris les aperçus et masques), les SHA-256 des trois ZIP, les neuf priorités suivantes et leurs statuts `missing-individual-art` / `draft-3q-composite-only` / `contact-sheet-derived-only`. Il évite de compter les planches ou les images dérivées comme des sprites validés. **0 nouveau sprite officiellement 1:1 et 0 animation jouable certifiée** à cette révision.

## Limites et prompts restants

- **Reconstruction Jotun nécessaire :** comparer aux captures officielles de la version PHG 3.6.0, relever la vraie taille de l'émetteur, le nombre de manivelles, le volume du manchon, l'implantation sur la prothèse et les attaches. Redessiner chaque sous-pièce avec ses surfaces dissimulées, à ses propres pivots pour rendre l'arme articulable.
- **Animation :** séries d'images indépendantes manivelle au repos/armement/charge/onde/décroissance ; vrai champ ultrasonique à produire après référence de gameplay (les masques lumineux actuels ne le simulent pas).
- **Main de Jotun :** les tentatives d'image de cette passe se sont transformées en planches composites, **aucune main cybernétique isolée livrée**. Ne pas inventer un bras robotique complet : l'histoire du DLC mentionne le remplacement d'une main.
- **Feral :** aucun bouclier à cinq états certifiables n'a été produit, faute de sortie graphique isolée. La fixation du bouclier sur le bras gauche reste à documenter par vues officielles ; le bouclier, le Crossbolt Gun et la Feral Spear restent sous prompts séparés.
- **Classe/espèce :** les références de classe PHG ne justifient pas de nouvelle « race » Yautja ni un nouveau changement de compétences.

**Sources primaires officielles :** [Jotun + Shock Gauntlet (IllFonic)](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) ; [Feral, armes et bouclier (IllFonic)](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699).

**État graphique :** `draft / original-inferred / not-1to1-certified / no-runtime-admission`. Les pixels de la source officielle n'ont pas été extraits ni copiés. Toute annonce de fidélité 1:1 nécessite un contrôle multi-angle et une validation visuelle humaine.

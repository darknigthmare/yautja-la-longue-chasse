# V181 — Berserker féminin et équipements détachés : candidats graphiques

**30 novembre 2026 · Yautja — La Longue Chasse / The PIT**

## Livrables réellement produits

Cette passe complète le [pack V180 de 40 PNG](../phg-v180/README.md) et la [bibliothèque de prompts V179](../phg-v179/README.md), sans remplacer aucune ressource validée dans le jeu. L'archive V181 contient **15 PNG RGBA**, plus le manifeste SHA-256, README et aperçu JPEG (19 fichiers dans le ZIP).

| Type | Nombre | Portée vérifiable |
| --- | ---: | --- |
| Nouveau Berserker féminin complet | 1 | 1024×1536, vue de trois quarts démasquée, alpha véritable ; illustration originale de travail, non un modèle PHG certifié |
| Aperçu du même personnage | 1 | Même source, échelle ramenée à 256×384 pour examen du cadrage ; **n'ajoute aucune nouvelle pose** |
| Études d'équipement détachées | 13 | 3 gauntlets, 2 medicomps, 2 vues de wristblades, 1 tabard, 2 jambières, 1 harnais dorsal et 2 fragments du plasmacaster/backpack ; tailles réduites, découpées d'une planche générée |

**Aperçu dans la forge :** le PNG transparent 256 × 384 est aussi archivé à `public/game/assets/v181/draft/berserker-f-3q-unmasked.png` pour être consultable dans l'onglet « Corpulences PHG ». Ce fichier n'est **pas** utilisé comme corps animé ou comme élément équipable. La présence d'une image statique dans `public/game/assets` n'accorde ni validation artistique ni compatibilité gameplay.

**Pas de fidélité 1:1 certifiée.** La figure en pied ressemble à une interprétation de Berserker féminin, mais PHG n'est pas validé image par image. Les petits équipements sont des concepts partiels pouvant comporter résidus de fond, artefacts de segmentation ou des différences de matière. Ils sont rangés en `studies/`, pas en sprites animés du personnage. Les éléments `sprites/` ne contiennent qu'un original composite et sa réduction.

## Réception, archivage et contrôle

- [Archive complète V181 sur Google Drive](https://drive.google.com/file/d/1Qn3ylzDkb6pf5liW_vFZay5AYwDjMgSN/view?usp=drivesdk) ; [dossier V180–V181](https://drive.google.com/drive/folders/1VPgElKfaGxeMn5GqsgdEKhJoT2oGYLpr).
- [Aperçu du pack V181](https://drive.google.com/file/d/1lpfMsASWrFHhMuNjH4oe9MSo-oodYhdg/view?usp=drivesdk).
- [Berserker féminin master PNG](https://drive.google.com/file/d/13sK7Jms2nUjP-XUSh5OOoTDVJ0b7Xtft/view?usp=drivesdk) et [aperçu rig 256×384](https://drive.google.com/file/d/1m1iTVGxwV7JxM2kWGcaLJ3AncLnd187q/view?usp=drivesdk).
- Copie binaire en **5 blobs Git** : `art-source/phg-v181/archive/YAUTJA_PHG_V181_DRAFT.zip.part01` à `part05`.
- Taille exacte : **2 732 943 octets**, parties 1–4 de **589 824 octets**, dernière de **373 647 octets**.
- **SHA-256 attendu** : `e7eeb72b3e290158276f25b38a3896fa79c5428762a1043c99a9dc5e7338da27`.
- Manifest individuel `manifest-v181.json` contenu dans le ZIP : nom, dimensions, alpha, provenance et empreinte SHA-256 des 15 PNG.

Commandes :

```bash
node scripts/restore-phg-v181-candidates.mjs --check
node scripts/restore-phg-v181-candidates.mjs --restore
```

La restauration écrit uniquement dans `work-local/phg-v181`, sans écraser une archive existante. **Aucun fichier n'est automatiquement copié dans `public/game` ou activé dans The PIT.**

## Prompts de reconstruction haute définition

Les [11 prompts V181 ciblés](PROMPTS_RECONSTRUCTION_HQ.md) détaillent, un par sortie graphique, les quatre orientations du Berserker féminin, la main cybernétique et le Shock Gauntlet de Jotun, son onde séparée, le bouclier replié et déployé de Feral, son Crossbolt Gun + projectile et la véritable dorsale/backpack. **Ces prompts ont été ajoutés à la bible ; leurs futurs sprites ne sont pas encore produits ni certifiés 1:1.**

## Production complémentaire V182

Le [pack V182](../phg-v182/README.md) a ajouté une première illustration autonome du Shock Gauntlet, plus des découpes de travail de ses leviers et de son émetteur. Ce concept est **non certifié PHG 1:1** ; il ne représente pas la main cybernétique et ne remplace aucun sprite ou comportement du Jotun jouable. La forge en affiche une miniature de revue.

## Prochaines passes encore manquantes, priorité haute

1. **Berserker féminin :** obtenir plusieurs captures officielles de la variante exacte, comparer ratios et patterns ; refaire les angles gauche, droite, face, dos à la même échelle, puis démanteler tête, mandibules, predlocks, torse, bassin, bras/mains et jambes en calques riggables.
2. **Jotun :** main sectionnée et prothèse visible sans invention d'un bras complet, Shock Gauntlet à manivelles et sa pulsation d'ultrasons isolée du personnage. Source : [IllFonic 3.6.0](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412).
3. **Feral :** tête/masque osseux, Crossbolt Gun, projectile guidé, **bouclier extensible du bras gauche**, Feral Spear asymétrique (avant barbelé, arrière émoussé). Source : [IllFonic 3.0.0](https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939), [3.1.0](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699).
4. **Dorsal :** vue arrière dédiée avec harnais/attaches, câbles de backpack, mount/yoke/canon. Les découpes actuelles sont des mini-études, non des objets du moteur.
5. **QA moteur :** placements et z-order en Forge, Homeworld, HuntCanvas et The PIT ; pivots de squelette, collisions, caméra, scènes de marche/combat, sous-couches d'alpha, et validation artistique de chaque orientation.

Ne pas utiliser `validated` ou `1to1-certified` dans un atlas tant qu'un artiste n'a pas comparé **la même source visuelle, la même variante, le même angle et le même mouvement**. Ce document garantit seulement la conservation d'un candidat graphique.

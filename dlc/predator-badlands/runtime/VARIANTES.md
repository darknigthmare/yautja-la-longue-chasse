# Variantes du codex Badlands

Le [relevé V14](../../../art-source/project-recovery-20261117/badlands-october/supporting_documents/00_LIRE_MOI_PACKS_BADLANDS.txt) décrit quatorze familles dont l’apparence reste partiellement documentée. Les 18 illustrations de cet atlas interprètent treize de ces familles. La quatorzième, l’Elephant Tree entier, dispose déjà du [sprite nº 51](../../../public/game/imports/v85/library/7ba7231ab3d64c6b880a47570e5fe4dd1b771226b369ebb9c0438ee42f289aed.png). Sa cime et ses parties enfouies restent des reconstitutions.

| Famille | Variantes du codex | Appui visuel |
| --- | --- | --- |
| Njohrr retenu | Posture finale reconstituée | Silhouette du nº 111. Le côté et l’état du membre occulté restent incertains. |
| Boîtier de Dek | Ouvert, intérieur visible | Coque du nº 128 |
| Vulture au nid | Ailes repliées sur le nid | Morphologie du nº 160 |
| Bouchée de Squirt | Ressource comestible isolée | Matière du nº 137 |
| Champ de Puffer | Ossements épars | Description du décor dans le relevé V14 |
| Désert de Yautja Prime | Petit amas d’arrière-plan | Matières du grand ensemble nº 144 |
| Plante à fleurs noires | Bouton fermé | Rosette et corolles des nº 130 et 143 |
| Accessoires synthétiques et médicaux | Raccord de sondes, injecteur de Tessa, module de Thia, bracelet de contention | Ambiance des laboratoires nº 66 et 165 |
| Smyth | Tenue technique noire | Visage et gabarit du nº 57 |
| Soute de Weyland-Yutani | Cage, conteneur, battant utilisé comme bouclier | Équipement et encadrement des nº 164 et 165 |
| Bio-masque de Dek | Coque endommagée | Forme intacte du nº 70 |
| Écran de diagnostic | Boîtier à poignée | Instruments de la famille du nº 107 |
| Lecteur oculaire | Appareil mural | Description du plan recensé dans le relevé V14 |
| Elephant Tree | Arbre entier existant | Nº 51, lianes détaillées au nº 148 |

[supplement.json](supplement.json) donne pour chaque entrée le cadre en pixels dans [supplement.webp](supplement.webp), puis les détails observés ou extrapolés. Les planches utilisent les images de jeu V14 comme références visuelles. La [V15](../../../art-source/predator-badlands/v15/README.md) ajoute les tassettes de Njohrr et le plafonnier du laboratoire. Les 18 illustrations portent sur d’autres objets ou états. Les formes hors champ, les couleurs modifiées par les éclairages et les postures inventées pour le jeu empêchent de certifier une reproduction 1:1 du film.

## Planches et découpes

Les trois planches maîtresses de six cellules ont été générées avec un fond transparent, en conservant le style et les silhouettes des références du projet. [Faune, décor et équipement](originals/supplement-life.png) · [Laboratoire, flore et personnel](originals/supplement-lab.png) · [Accessoires et structures](originals/supplement-prop.png).

Dans le manifeste, `source` désigne le PNG depuis la racine du dépôt. `sourceRect` donne la découpe dans la planche originale et `rect` sa position dans l’atlas. Chaque rectangle utilise l’ordre `[x, y, largeur, hauteur]` depuis le coin supérieur gauche. Pour reconstruire le WebP, exécuter `python3 dlc/predator-badlands/runtime/build_supplement.py` avec Pillow installé.

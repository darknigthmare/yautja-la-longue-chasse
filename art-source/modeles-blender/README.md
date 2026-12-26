# Modèles faits dans Blender

Corps humains et armes de `public/game/models/humains/`, produits par les scripts de `scripts/blender/`.

| Partie | Origine |
| --- | --- |
| Anatomie, peaux, vêtements, chaussures, cheveux | [Paquets MakeHuman](https://static.makehumancommunity.org/assets/assetpacks.html) distribués sous CC0 ; aucun paquet CC-BY |
| Assemblage du corps | extension [MPFB 2.0.18](https://extensions.blender.org/add-ons/mpfb/) pour Blender, utilisée comme outil et absente du dépôt |
| Gilets, casques, casquettes, chapeaux, sacs, ceinturons, cagoules | modelés pour le jeu : `scripts/blender/gear.py` |
| Armes à feu | modelées pour le jeu : `scripts/blender/weapons.py`, d'après les proportions d'armes réelles, sans marque |
| Pose, squelette, teintes, cuisson des textures, niveaux de détail | `scripts/blender/people.py` ; recettes des vingt-trois corps dans `people.json` |
| Proies de la réserve (`proie-*`, `armes-proies`) | tenues et armes modelées d'après les planches du jeu 2D (pillard, milicien, tireuse), en texture 2048 |
| Décor, mobilier, véhicules, structures (`public/game/models/decor/`) | entièrement modelés pour le jeu : `kit.py`, `vehicles.py`, `street.py`, `country.py`, `indoors.py`, `perches.py`, `forms.py`, `aircraft.py`, `rails.py`, `ships.py`, `boats.py`, `signs.py` |
| Faune (`public/game/models/faune/`) | entièrement sculptée par le code : `faune/` (volumes, plumes, poil, robes peintes), sans modèle ni photo importés |
| Yautja des Îles (`public/game/models/yautja/`) | sculpture de SPEE (`app/game/spee/yautja*.ts`) cuite par `scripts/make-isles-yautja-v1.mjs`, allures dans `app/game/data/islesYautjaV1.json` |

Empreintes : `paquets-cc0.sha256` (archives téléchargées, non versées au dépôt), `humains.sha256`, `decor.sha256`, `faune.sha256` et `yautja.sha256` (fichiers du jeu).

## Refaire les modèles

Blender 5.3 en module Python (`bpy` 5.3.1), MPFB installé, paquets extraits dans son dossier de données.

```
python scripts/blender/people.py <données MPFB> <sortie> [corps…]
python scripts/blender/weapons.py <sortie> [proies]
python scripts/blender/decor.py <sortie> <feuille>
python scripts/blender/levels.py <feuille.glb> <sortie.glb> [treillis]
node scripts/blender/pack.mjs <entrée.glb> <public/game/models/decor/feuille.glb>
python scripts/blender/faune/faune.py <sortie> size=512 [espèces…]
```

Un corps demande une vingtaine de secondes, une feuille de décor plusieurs minutes. `levels.py` ne sert qu'à refaire les niveaux lointains sans recuire.

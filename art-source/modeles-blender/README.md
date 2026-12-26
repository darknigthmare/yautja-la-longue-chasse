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
| Décor, mobilier, véhicules, structures (`public/game/models/decor/`) | entièrement modelés pour le jeu : `kit.py`, `vehicles.py`, `street.py`, `country.py`, `indoors.py`, `perches.py` |

Empreintes : `paquets-cc0.sha256` (archives téléchargées, non versées au dépôt), `humains.sha256` et `decor.sha256` (fichiers du jeu).

## Refaire les modèles

Blender 5.3 en module Python (`bpy` 5.3.1), MPFB installé, paquets extraits dans son dossier de données.

```
python scripts/blender/people.py <données MPFB> <sortie> [corps…]
python scripts/blender/weapons.py <sortie> [proies]
python scripts/blender/decor.py <sortie> <feuille>
python scripts/blender/levels.py <feuille.glb> <sortie.glb> [treillis]
node scripts/blender/pack.mjs <entrée.glb> <public/game/models/decor/feuille.glb>
```

Un corps demande une vingtaine de secondes, une feuille de décor plusieurs minutes. `levels.py` ne sert qu'à refaire les niveaux lointains sans recuire.

# Le Serment des Trois Cendres — reprise des dernières archives

Le lecteur autonome et l’expédition du Warp utilisent désormais la version 3
de `Le-Serment-des-Trois-Cendres-DLC.zip`, reçue le 2 décembre 2026.
Le programme complet conserve ses 263 fichiers : 116 étaient déjà identiques,
32 sont mis à jour et 115 sont ajoutés. Aucun fichier propre au lecteur précédent
n’est supprimé. L’index et le composant hôte gardent leur point d’entrée actuel.

Les ajouts comprennent l’examen du biomask en trois vues, les choix de geste de
Sa’ren, Vharak et Keshra, 108 objets de terrain, des portraits et le PDF du lot.
Le texte de la [bible du Serment](LE_SERMENT_DES_TROIS_CENDRES.md) reste la
référence du récit. [Ouvrir le lecteur](../../public/dlc/serment-des-trois-cendres/index.html).

## Sources graphiques raccordées

Le dernier pack `Le-Serment-des-Trois-Cendres-Sprites.zip` apporte 318 PNG
individuels : 114 poses d’acteur, 181 objets, 9 emblèmes de maisons, 9 effets,
3 portraits et 2 détails du biomask. Ils sont conservés sans retouche dans
`art-source/archive-recovery-20261204/serment-des-trois-cendres/PNG/`, avec le
catalogue et l’aperçu d’origine. Les 242 fichiers `Jeu/` de l’archive sont
strictement identiques aux ressources `art/` du dernier DLC et ne sont pas
dupliqués.

Le [manifeste de reprise](../../production/archive-recovery-20261204/serment-des-trois-cendres.json)
relie chaque PNG au WebP utilisé par le lecteur. Pour les acteurs, il précise
l’atlas, la cellule, la ligne, la colonne, le nom de pose et l’appui au sol.
Les 56 poses du pisteur proviennent du jeu de base ; la provenance de chaque
famille reste celle déclarée dans l’index original. L’import ne certifie pas
une nouvelle fidélité cinématographique ou un rig pour d’autres modes.

## Sauvegardes et vérifications

La clé `yautja.trois-cendres.v1.<chronique>` et les messages
`trois-cendres:chapitre` / `trois-cendres:verdict` sont conservés.
Les anciens points de reprise sans `gestures` sont acceptés sans inventer
de choix. Les jugements de contrats et l’issue du récit restent persistants.

Sept tests passent, dont deux scénarios réels dans Chromium : reprise d’une
ancienne chronique terminée, suspension/reprise puis rejeu d’un contrat sans
perdre son jugement ; reprise d’un ancien secteur, examen du biomask,
enregistrement du témoignage puis rechargement. Les cinq autres contrôles
couvrent les terrains accessibles, les fichiers attendus et l’intégrité des
263 fichiers du lecteur et des 318 PNG avec leurs correspondances d’atlas.
Ces scénarios ne sont pas une traversée complète des neuf quêtes.

```bash
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node --test \
  tests/trois-cendres-campaign.test.mjs \
  tests/trois-cendres-contracts.test.mjs \
  tests/trois-cendres-archive-recovery-20261204.test.mjs
```

L’importeur `production/archive-recovery-20261204/import-trois-cendres.py`
vérifie les deux archives par SHA-256, puis refuse d’écraser des modifications
locales différentes de la base revue. Aucun script d’archive n’est exécuté par
l’extraction.

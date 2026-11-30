# Customisation du chasseur — PHG × Homeworld V113

La branche contient **44 PNG réutilisables** dans `public/game/imports/v85/drive-latest` (12/13 peaux selon archives, dreadlocks, parure et armures). Ils sont des reconstitutions guidées par référence, **pas** des textures officielles, pas des modèles UV pixel-à-pixel. Les trois City Hunter ’97 provisoires restent identifiés et la première version Demon archivée n’est pas sélectionnable.

La personnalisation ajoute des palettes organiques, des ligatures et des laques, chacune persistante sur la sauvegarde avec remise à `null` quand on revient à une teinte unie. Un preset de film est rétrogradé à `custom` si on le modifie ; un legacy save sans ces champs conserve son apparence.

L’**Atelier des parures** du district des Forges devient la **Teinturerie des Forges** sans déplacer son point d’accès. La **Maison des soins** reste un accès existant ; son aile pigmentaire peut accueillir une interface médicale lore-compatible, mais le scénario ne prétend pas qu’un ADN Yautja se reprogramme instantanément. Les pigments corporels resteront préférables aux modifications génétiques non attestées du canon.

Catalogue source complet : https://drive.google.com/drive/folders/1o6sNCx__9dOVg7rqQfJ8vHqztds0T7Wd

Le jeu doit appliquer les textures sur des calques indépendants (peau, dreads, équipement) ; voir les modules `HunterRigPreview`, `HomeworldModularHunter` et `HuntCanvas`.

## Évolution après fusion de V117/V118

Les trois sélecteurs expérimentaux `skinMaterialId`, `dreadMaterialId` et `outfitMaterialId` de la PR #25 étaient un schéma transitoire. Ils sont maintenant **importés** via `migrateLegacyPhgAppearanceV115` dans l'unique `appearance.chromaticsV113`, qui contient quatre canaux : peau, dreadlocks, vêtements et plaques. Ces champs transitoires ne doivent plus être écrits en parallèle par le jeu.

Le moteur commun `ChromaticSurfaceV113` (aperçu et Homeworld) et `chromaticCanvasSourceV113` (chasse) remplacent les anciens composites directs `phgMaterialForV113` pour éviter le double filtrage. Une teinte et un PNG peuvent être utilisés simultanément depuis V117. Le laboratoire de chromatophores, la teinturerie et l'établi du vaisseau sont les mêmes points d'accès physiques, sans transformation d'ADN canonique inventée.

Les 156 PNG présents seulement dans les archives Drive ne sont pas importés par cette fusion. Aucune correspondance UV 1:1 officielle n'est certifiée. Voir `docs/v116-phg-drive-coverage.md` et `docs/v117-phg-pigment-compositing.md`.

## Suite V180 — identité, cybernétique et inspection arrière

La V180 ajoute les **choix persistants** de corpulence par silhouette, d'ornements de dreadlocks, de morphologie faciale et de prothèses ; un inspecteur de dos technique accompagne les deux profils du rig V3 et le retrait temporaire du biomask en prévisualisation. Les nouveaux choix sont des données pour l'atelier, **pas des sprites 1:1 déjà livrés**.

- [Bible V180 : règles, source du lore, ergonomie, pipeline et acceptation](customisation-yautja-v180-bible.md)
- [Backlog d'assets V180 : 540 unités traçables, non réalisées](customisation-yautja-v180-art-backlog.csv)
- [Tests de contrats V180](../tests/hunter-customization-v180.test.mjs)


## Archives officielles des pièces V181

La [passe V181](customisation-yautja-v181-references.md) réunit les variantes des masques, peaux, dreadlocks, armures, prothèses, backpacks et armes recensées dans les films, PHG, AVP (2010) et figurines. Le [registre sourcé](customisation-yautja-v181-source-inventory.csv) trace 235 variantes : 21 réemplois de modules, 15 études locales V127/V129/V131/V132, 13 teintes simulées et 186 formes encore à illustrer ; aucune nouvelle forme 1:1 n'est annoncée comme achevée.


### V182 — extension de pièces interchangeables

Après les **235 fiches historiques V181**, la [suite V182](customisation-yautja-v182-manufacturer-references.md) apporte **67 nouvelles références** d'accessoires NECA/Kenner, Concrete Jungle, Badlands, AVP 1994/2010 et PHG. Le [CSV global](customisation-yautja-v181-source-inventory.csv) totalise maintenant **302 fiches / 33 slots** : 21 modules locaux, 15 matières existantes, 13 palettes simulées et 253 formes encore sans sprite graphique. Les formes V182 ne sont pas annoncées comme visuellement intégrées.


### V183 — armes, têtes et modules de figurines

Suite V183 : [48 accessoires NECA supplémentaires](customisation-yautja-v183-new-variants.csv) et [14 ensembles de références officiels](customisation-yautja-v183-official-assemblies.md). Total de l'archive : **350 fiches, 33 emplacements, 51 URL sources**, dont **301 sans sprite 1:1** ; 21 réemplois, 15 études déjà présentes, 13 teintes simulées. Le système de tenues reste compatible avec les anciens enregistrements ; aucune arme du jeu n'est équipée à la simple sélection d'une référence graphique.


### V184 — nouveaux manques officiels PHG après vérification des sources

Voir la [bible V184](customisation-yautja-v184-official-gaps.md) : trois biomasks Abyss/Cyclone/Vapor, trois trophées officiellement nommés et six fiches des équipements Feral du patch 3.00. Le [registre partagé](customisation-yautja-v181-source-inventory.csv) compte **362 références / 34 slots / 54 URL**, dont **313 à illustrer** ; le projectile Crossbolt Arrow possède son emplacement propre et le bouclier Feral se fixe **à gauche**. Ne pas confondre des cosmétiques de PHG avec des personnages, des castes ou des armes de film additionnelles.

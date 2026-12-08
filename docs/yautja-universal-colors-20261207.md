# Personnalisation universelle des couleurs Yautja

> État de la première livraison. Le [complément du 7 décembre 2026](yautja-colors-continuation-20261207.md) contient l’inventaire actualisé, les prélèvements de toutes les pièces et le raccord complet du combattant personnel du Pit.

Livraison du 7 décembre 2026, construite sur la continuation `4b14dcd0658d5edd87ebfdcc7c903cf4feeee7c9` de la PR #265.

## Ce que le joueur peut faire

L’**Atelier des pièces** possède un onglet **Pigments et palettes**. Le joueur choisit une pièce et une zone, recherche une référence puis applique un pigment, un triplet de couleurs ou une palette complète lorsque les surfaces sont connues. Une couleur de peau peut ainsi devenir la couleur d’une plaque, d’un masque, d’une arme ou d’une étoffe. La provenance du pigment ne restreint pas sa destination.

Le nuancier est également accessible depuis chaque pièce, les réglages locaux des variantes, les ateliers chromatiques et les lumières. Les filtres portent sur l’origine, la surface de référence et le nom du personnage ou de la teinte. Les noms vérifiés Hydra et Waves, ainsi que l’étiquette espagnole OLAS, retrouvent les pigments correspondants.

Les choix de l’Atelier des pièces passent par le brouillon, l’aperçu, **Enregistrer** et **Annuler** existants. La sauvegarde des tenues et les codes de partage conservent les pigments et les exceptions locales. Les armes et finitions gardent leurs conditions d’accès habituelles.

## Inventaire livré

| Source de palettes | Palettes | Portée |
| --- | ---: | --- |
| Personnages modulaires et collections accessoires | 83 | 76 personnages et sept collections, avec prélèvements séparés sur les surfaces disponibles |
| Anciennes planches de chasseurs | 192 | Variantes avec/sans masque et éditions regroupées par identité ; couleurs générales de chaque planche |
| Matières PHG déjà intégrées | 77 | Pigments prélevés sur les matières et les cases d’atlas réellement enregistrées |
| Sources des sept anciennes archives PHG | 156 | PNG vérifiés avec les SHA-256 du catalogue V120 ; pigments réutilisables |
| Préréglages de personnages existants | 53 | Interprétations chromatiques déjà présentes dans le jeu |
| Pigments originaux du clan | 20 | Nuancier antérieur conservé et partagé |
| Arsenal et accessoires produits | 170 | 163 modèles, sept groupes d’accessoires ; les 182 PNG et leurs états sont représentés |
| **Total** | **751** | **Palettes sélectionnables ; ce nombre ne représente pas autant de teintes officielles distinctes** |

Les données détaillées et les correspondances documentaires sont dans `production/yautja-colors-20261207/coverage.json`. Les références sans source couleur exploitable restent identifiées dans le registre de l’interface et dans cet inventaire. Une référence peut avoir plusieurs palettes et une palette plusieurs références ; ces nombres ne doivent pas être additionnés comme des personnages uniques.

Le catalogue comporte **1 522 échantillons** et **3 504 valeurs hexadécimales distinctes**. Sur les **350 références documentaires**, **237** possèdent une palette associée. **113** restent sans correspondance couleur revue : 86 références PHG, 24 de comics et trois d’autres jeux. Il s’agit de noms, motifs, classes ou identités à compléter, pas nécessairement de 113 couleurs distinctes absentes des prélèvements numérotés. La liste nominative est conservée dans l’inventaire et dans l’interface.

## Rendu des personnages et de l’équipement

Les **2 267 pièces modulaires**, réparties sur les **52 emplacements** existants, possèdent un raccord de couleur explicite. L’aperçu, Homeworld et le rendu Canvas de chasse utilisent le même descripteur. Les vêtements suivent le canal des étoffes ; les coiffes, queues, appendices faciaux, trophées et équipements gardent leurs emplacements respectifs.

Les **163 modèles d’arsenal** utilisent leur famille réelle pour rejoindre les contrôles armes, lames de poignet, canon ou équipement de ceinture. Les modèles longs sont recolorés dans leur rectangle natif, sans recadrage dans le rectangle du corps. Les projectiles physiques conservent leur transformation et reçoivent le pigment approprié. Le combattant personnel du Pit reprend ses calques d’équipement existants.

La composition des matières et des trois zones fonctionne ensemble. L’alpha de la source est rétabli exactement après composition, ce qui conserve la silhouette et les bords transparents. Le cache partagé est limité à 128 surfaces et 16 millions de pixels ; le scénario corps UHD et deux armes vérifie la réutilisation des surfaces entre les images d’animation.

## Priorités et conservation de l’apparence

| Réglage | Comportement |
| --- | --- |
| Palette commune | Alimente la pièce puis, à défaut, le canal de surface |
| Pigments locaux d’une pièce modulaire | Prennent priorité sur la palette commune |
| Couleurs d’origine d’une pièce | Restituent son sprite sans pigment ni matière de remplacement |
| Application avec remplacement local activé | Retire les exceptions concernées des pièces modulaires et des assemblages |
| Application avec remplacement local désactivé | Conserve ces exceptions ; elles restent visibles au-dessus de la palette commune |
| Conserver les matières | Maintient les matières actuelles lors d’une application complète |
| Copier un triplet | Remplace les trois zones, y compris les zones volontairement vides du prélèvement |
| Rétablir les pigments d’origine | Efface les pigments communs et locaux ; garde les matières, finitions, lumières et marques gagnées |

Une opération de pigment conserve la morphologie, les pièces choisies, les équipements, leur possession, les ancrages, les transformations et les réglages d’énergie. Elle conserve aussi l’origine des biomasks Alpha/Samurai lorsqu’un préréglage devient personnalisé. Le second canon Narin utilise le raccord du canon, même lorsque son emplacement de montage est `chest-accent`.

## Nature des couleurs et des références

Le [relevé documentaire](yautja-color-reference-research-20261207.md) distingue les publications IllFonic, les références de fabricants et éditeurs, les observations communautaires et les sources déjà présentes dans le projet. Un nom confirmé par une note de mise à jour ne suffit pas à lui attribuer une valeur RGB.

Les pigments mesurés sont des groupes de couleurs des fichiers existants. Le prélèvement exclut les pixels transparents et conserve la trace du chemin, du SHA-256 et de la case d’atlas éventuelle. Il recherche une couleur principale, une ombre et un accent clair. Ces triplets sont des aides de personnalisation, sans prétention de reproduire un shader, un albédo ou une texture UV officielle à l’identique.

Les anciennes planches entières et les illustrations d’armes possèdent des **palettes générales**. Le joueur peut appliquer leurs pigments à la pièce souhaitée ; une illustration entière ne reçoit pas artificiellement un découpage peau/armure. L’option de palette complète est réservée aux sources dont les surfaces sont effectivement séparées.

Les 156 pigments PHG récupérés ne changent pas le manifeste d’activation des textures V120. Les archives et chacun de leurs PNG ont été contrôlés ; les règles d’installation et de compatibilité des matières restent distinctes de la réutilisation d’une couleur.

## Limites artistiques et périmètre de la vérification

Les trois zones de recoloration suivent actuellement les ombres et les reflets des sprites. Elles ne constituent pas une segmentation dessinée de chaque sangle, rivet ou gravure. Les yeux et mandibules incorporés à un seul bitmap de tête ne gagnent pas, par ce lot, un calque anatomique séparé. Les appendices faciaux déjà séparés sont raccordés à leur propre contrôle.

Les palettes transférables ne créent pas les corps ou les pièces manquants de la continuation. Elles ne constituent pas non plus une intégration de toutes les silhouettes modulaires dans le combattant personnel du Pit. Les limites de fidélité artistique des ressources générées restent celles de leurs sources.

Les essais vérifient les opérations de personnalisation, leur persistance, les rectangles et pixels des calques, les contrôles au clavier et l’interface mobile. Le bilan ne revendique pas un parcours complet de campagne ni une validation artistique humaine de chaque référence. Le contrôle TypeScript ciblé porte sur les fichiers concernés ; le contrôle global de ce checkout reste limité par les dépendances et ressources extérieures au lot.

## Preuves et reproduction

Le bilan consolidé est `production/yautja-colors-20261207/verification.json`. Les passes intermédiaires sont conservées sans être additionnées à la passe finale.

La passe locale finale réussit **149 tests dans 17 fichiers**, sans échec ni test ignoré, et **13 scénarios d’interface** avec les composants réels et le sérialiseur durable. Elle ne trouve aucune erreur JavaScript, erreur console ni ressource manquante. Les six captures ont été inspectées ; l’interface tient dans une largeur de 390 pixels. Les deux contrôles de pixels supplémentaires confirment l’alpha exact, les dimensions natives et la parité DOM/Canvas. TypeScript ne signale aucun diagnostic dans les **19 fichiers ciblés**.

La qualification locale utilise Node 24.22.3, TypeScript 5.9.3, React/ReactDOM 19.2.8, esbuild 0.25.12, Playwright Core 1.63.0 et Chromium 158.0.8127.0. Le workflow conserve Node 22, minimum compatible avec le verrou du projet. Les prélèvements utilisent Pillow 13.0.0 et NumPy 2.3.5.

Les générateurs sont déterministes avec les versions Python et bibliothèques inscrites dans les reçus :

```bash
python scripts/build-yautja-color-library.py --archives /chemin/vers/les/sept/archives
python scripts/build-yautja-archive-color-palettes.py --check
python scripts/build-yautja-arsenal-colors.py --check
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-color-library.test.mjs tests/yautja-archive-colors.test.mjs tests/yautja-arsenal-colors.test.mjs tests/user-hunter-colors.test.mjs tests/hunter-equipment-colors.test.mjs
node scripts/qa-hunter-color-library.mjs --out production/yautja-colors-20261207/qa/library-ui/final
```

Le générateur principal sans `--archives` conserve les pigments d’archives déjà vérifiés ; il ne prétend pas refaire leur contrôle binaire sans les ZIP. La CI dédiée exécute les tests de sauvegarde/rendu et les trois contrôles navigateur avec Chromium. Elle publie les rapports, empreintes et captures comme artefacts du commit vérifié.

# V183 — accessoires NECA / Dark Horse et assemblages de références

**Projet :** Yautja — La Longue Chasse · PR #231 · 30 novembre 2026  
**Suite :** [V180 corps, cybernétique et dos](customisation-yautja-v180-bible.md) · [V181 inventaire officialisé](customisation-yautja-v181-references.md) · [V182 pièces interchangeables](customisation-yautja-v182-manufacturer-references.md).

## Portée exacte de la passe

L'audit fabricant NECA ajoute **48 nouvelles fiches d'accessoires** aux 302 précédentes : **350 références dans 33 slots**. Le catalogue contient maintenant **51 URL sources distinctes**. **Aucune des 48 fiches V183 n'apporte un sprite 1:1** : toutes sont au statut `reference-a-illustrer`, avec lien NECA et provenance.

| Catégorie globale | Nombre (350 fiches) | Remarques |
| --- | ---: | --- |
| Module local existant | 21 | Adaptation locale V3/V62, non certifiée conforme pixel par pixel |
| Matière locale déjà installée | 15 | V127/V129/V131/V132, restrictions de compatibilité |
| Pigment simulé | 13 | Hex originaux approximatifs, pas UV PHG |
| Référence seule, art manquant | **301** | 253 précédentes + 48 V183 ; sauvegardable, pas de nouveau rendu réel |

Répartition par média du registre : **158 références de jeux, 161 de figurines, 31 de films**. Les liens de fabricant sont des références de **produit** : la boîte peut contenir des accessoires absents de l'œuvre originale, voire issus de crossovers ou de scènes supprimées. **Ne pas mélanger les continuités.**

Registre [consolidé](customisation-yautja-v181-source-inventory.csv) ; [seulement les 48 nouvelles fiches V183](customisation-yautja-v183-new-variants.csv).

## 1. Ahab — Dark Horse / NECA Ultimate

**Source fabricant NECA :** https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1

Ahab possède une **Engineer Gun** pouvant être portée en main *ou fixée dans le dos*, un **Engineer skull** en trophée, une **cape textile**, un nouveau pagne/jupette, des genouillères et un gauntlet droit nouveaux, deux et trois lames interchangeables, lance et mains alternatives.

Ne pas rendre l'Engineer Gun comme un plasmacaster d'épaule : elle dispose de son propre point de rangement dorsal et nécessite une silhouette/manipulation. Les deux états de wristblades occupent le **même slot** `lames-poignet`, de sorte qu'un seul est sélectionné. Deux vues arrière doivent montrer le fusil rangé et retiré, la cape dessous et les attaches de trophées.

## 2. City Hunter Ultimate — Predator 2 (1990)

**Source NECA :** https://store.necaonline.com/blogs/news/shipping-this-week-predator-2-ultimate-city-hunter-action-figure

**Neuf fiches** : deux sculptures de tête, cinq mains interchangeables, crâne ensanglanté avec colonne, gauntlet ouvrant, lance-filet amovible, effet de tir du canon, lance repliée, lance déployée et Smart Disc de la figurine.

**Correction de rig :** la page confirme le Smart Disc, mais ne garantit pas le **point exact de rangement sur le dos**. Le catalogue l'enregistre comme accessoire autonome `gadget` sans lui inventer une attache dorsale. Le lance-filet est lui aussi une pièce séparée, pas une texture de gauntlet. La lance repliée et déployée sont deux états d'une seule arme à animer (pas deux armes utilisables en combat simultanément).

## 3. Fugitive Lab Escape — The Predator (2018)

**Source NECA :** https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-laurie-strode-ultimate-lab-escape-predator-karate-kid-assortment-and-tournament-2-pack-and-ultra-deluxe-crash-1

Six fiches : tête non masquée bouche fermée, tête masquée aux yeux LED rouges, biomask endommagé, cinq mains, shuriken, fusil. Séparer les volumes du biomask, son dommage et les sources lumineuses ; le visage sans masque ne remplace pas la tête anatomique Feral ou Classic. Contrôler la pose de l'équipement en captivité/laboratoire.

## 4. Assassin / Upgrade Predator — film 2018

**Source NECA :** https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure

Sept fiches : exoskin biologique blindé (pas une armure cybernétique interchangeable), deux têtes et deux jeux de mains, wristblade détachable, wrist cannon détachable, cuirasse organique, carapace dorsale. La figurine blindée mesure près de 30 cm ; ce n'est **pas** une preuve que la même échelle doive être appliquée comme facteur de taille en jeu. Le rig actuel à deux bras peut nécessiter une silhouette et des os d'équipement dédiés plutôt que l'augmentation arbitraire d'un ancien sprite.

## 5. Emissary #1 et #2 — scènes supprimées

**Sources NECA :** https://store.necaonline.com/blogs/news/shipping-this-week-1-4-scale-tmnt-shredder-ultimate-emissary-predator-1-godzilla-king-of-the-monsters-mothra-and-ultimate-dancing-clown-pennywise ; https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-emissary-predator-3

Deux fiches de figurine différentes, donc **deux assemblages distincts** : têtes masquée/démasquée, deux paires de mains, fusil et protections de terrain pour chacun. Ces costumes appartiennent aux **scènes supprimées de The Predator**, pas au montage cinéma. Les découpes d'armes de combat humanoïdes et harnais humains doivent être vérifiées pour éviter de plaquer des armes militaires au hasard.

## 6. Sinestro Corps Predator — crossover DC / Dark Horse

**Source NECA :** https://store.necaonline.com/blogs/news/nycc-2019-convention-exclusives-complete-roundup-and-pre-sale-details-1

Sept références : deux têtes, backpack détachable, mains interchangeables, épée, lance, insigne/armure de corps et anneau de pouvoir **référencé par le crossover comics**. NECA précise que l'histoire fait intervenir des membres du Sinestro Corps Yautja munis de power rings, mais ne confirme pas dans le texte que l'anneau est une *pièce amovible individuelle* de sa figurine. **Le slot anneau est documentaire tant qu'une photo du kit ne prouve pas sa découpe.**

Catégorie `crossover` obligatoire. Ne jamais transformer ce crossover en preuve de technologie Yautja ordinaire ni en rang/clan canonique du monde natal.

## 7. Assemblages par ensemble de figurine : 14 presets documentaires

Le nouveau module `app/game/hunterOfficialAssembliesV183.ts` décrit 14 compositions : Ahab, City Hunter, Fugitive, Assassin, Emissary #1, Emissary #2, Sinestro, Kwei, Dek Bone Bison, Stone Heart, Viper, Golden Angel, Clan Leader tentacules **épaules** et Clan Leader tentacules **poignets**. Il s'appuie sur **88 références associées** à ces assemblages.

**Le panneau `HunterOfficialAssemblyPickerV183.tsx` permet de les sauvegarder d'un seul clic** via `commitCustomizationV146` et les champs de sélection existants, sans ajouter une nouvelle sauvegarde ou débloquer réellement des armes. Les champs non concernés par l'assemblage restent intacts. Les deux montages des tentacules du Clan Leader sont **mutuellement exclusifs** : choisir les poignets supprime les références attachées aux épaules et inversement. Une référence déjà présente est reconnue et son état affiché.

La prévisualisation de dos V180 reste **technique** : elle montre les repères des pièces sélectionnées et les liens vers les sources, pas le sprite géométrique 1:1 des nouveaux objets.

## 8. Critères d'intégration artistique et d'animation

| Famille | Lot prioritaire de vrais cutouts à produire | Contrôle obligatoire |
| --- | --- | --- |
| Ahab | Engineer Gun main/dos, supports, Engineer skull, cape, lames 2/3 | Fixations réelles, bras, occlusion cape/dreadlocks, pivot |
| City Hunter | Net launcher, gauntlet ouvert, combistick fermé/ouvert, effet de canon | Transitions cohérentes, arme rangée/sortie et poids |
| Fugitive | Masque LED, masque endommagé, visage bouche fermée, mains | Biomask on/off et décals/laser, version écran |
| Assassin | Exoskin blindée, bras et carapace arrière, deux têtes | Volume silhouette, joints, hitboxes inchangées sans gameplay explicite |
| Emissaries | Fusils, protections de terrain et têtes des deux individus | Scènes coupées étiquetées, références visuelles et proportions |
| Sinestro | Pièces de crossover, backpack, ring (si photo suffisante) | Continuité séparée, VFX non magiques dans le mode normal |

### Définitions de « terminé »

- **Référence** : URL officielle et identification de la pièce, présente dans le registre.
- **Sprite créé** : PNG indépendant avec alpha, pivot, contours et provenance.
- **Sprite intégré** : asset réellement chargé dans le moteur au bon emplacement et sauvegardable.
- **Validation 1:1** : contrôle humain de face/profil/dos, proportions, pixels, palettes, animation, équipements et captures en jeu.
- **Gameplay terminé** : moveset, hitboxes, projectiles, VFX/SFX, sauvegardes, performances, concurrence des équipements et tests en partie.

V183 livre le **premier niveau et le système de compositions persistantes**, sans prétendre aux quatre autres. L'installation d'images issues des sources de fabricant en textures de jeu est exclue : elles servent de références et nécessitent des créations adaptées à la direction artistique du projet.

## Tests et suivi

- `tests/hunter-official-additions-v183.test.mjs` : provenance, 48 IDs, classification crossover/cut, save et formes d'armes.
- `tests/hunter-official-assemblies-v183.test.mjs` : 14 compositions, 88 pièces, normalisation, montages exclusifs et UI.
- `.github/workflows/hunter-official-customization-v181.yml` : contrôle V180–V183 de référence, save, tests et lint.
- La suite GitHub Actions V114 comprend un `npm ci` pour résoudre la dépendance TypeScript de son helper de scène.


## V184 — nouveaux ensembles Feral documentaires

Deux configurations Feral de [Hunting Grounds 3.00](customisation-yautja-v184-official-gaps.md) complètent les 14 ensembles d'origine : bouclier **replié** ou **déployé**, Crossbolt Gun et **carreau indépendant**, lance asymétrique, support sur le bras anatomique **gauche**. Il n'y a toujours pas de sprite 1:1 de ces nouvelles pièces. Les recettes V184 remplacent la sélection du bouclier dans **le même emplacement** ; elles ne portent pas deux boucliers à la fois. **Total : 16 ensembles documentaires**, **362 variantes source** et **313 références sans art dédié**.


## V185 — morphotypes distincts des assemblages de costume

Les [17 morphotypes NECA](customisation-yautja-v185-neca-morphologie.md) sont un champ source de l'apparence **séparé des 16 assemblages d'équipements**, et ne débloquent pas leurs armes. Les pièces déjà référencées pour Viper, Stone Heart, Clan Leader et Feral peuvent être retrouvées via le nouveau filtre morphologique ; les nouvelles pièces V185 restent des calques à dessiner. Le registre de pièces V180–V185 compte 399 références, dont 350 sans art dédié.

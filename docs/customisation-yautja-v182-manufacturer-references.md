# V182 — Références officielles des pièces interchangeables (NECA, Kenner, AVP, PHG)

**Date :** 30 novembre 2026  
**Dépôt :** `darknigthmare/yautja-la-longue-chasse`, PR #231  
**Point de départ :** V180 pour la morphologie, V181 pour les références de pièces déjà enregistrées. **Cette version n'efface ni les choix V181 ni les sauvegardes.**

## Résultat V182

L'audit des produits NECA, des archives publicitaires SEGA/Rebellion, du jeu Capcom 1994 et des DLC IllFonic a permis d'ajouter **67 fiches de références vérifiables** à la personnalisation, sans inventer de géométrie 1:1.

L'archive du jeu rassemble désormais **302 références**, réparties sur **33 emplacements** (contre 235 sur 16), avec **44 URL sources** distinctes. La répartition des 302 références est :

| Classement | Nombre | Ce que le joueur obtient |
| --- | ---: | --- |
| Modules déjà présents | 21 | Pièces locales réutilisables, silhouette existante |
| Matières déjà présentes | 15 | Études V127/V129/V131/V132 et restrictions de masque existantes |
| Études de teintes | 13 | Pigments simulés, non identiques aux textures originales |
| Références sans sprite spécifique | **253** | Choix de référence enregistrable, mais **visuel inchangé** |

La V182 **ne contient pas 67 nouveaux PNG**. Chacune de ses 67 fiches porte `integration: "reference-a-illustrer"`. Les copies de modèle, le découpage et les animations restent à fabriquer. Les 44 URL ne garantissent pas toutes la présence des trois vues ; l'asset doit être validé sur une ou plusieurs photographies/captures précises de l'objet, pas uniquement sur un descriptif commercial.

**Registres :** [302 fiches consolidées](customisation-yautja-v181-source-inventory.csv) ; [67 nouvelles fiches V182](customisation-yautja-v182-new-variants.csv).

## La raison des 17 nouveaux emplacements

Un costume d'une figurine peut posséder plusieurs accessoires simultanés. Le seul slot V181 `arme` ou `gauntlet` empêchait d'en enregistrer plusieurs pour une même tenue. La V182 ajoute des **emplacements de référence** spécifiques, indépendants :

| Catégorie | Slots |
| --- | --- |
| Anatomie / face | `anatomie`, `mandibules`, `faceplates`, `tete-alternative`, `main-alternative` |
| Armures | `plastron`, `armure-dos`, `epaule-gauche`, `epaule-droite` |
| Membres / armes | `bras-gauche`, `bras-droit`, `lames-poignet`, `arme-secondaire` |
| Dos / objets | `dos-ornement`, `masque-accessoire`, `bouclier`, `gadget` |

Les anciens 16 slots continuent à fonctionner : biomask, predlocks, teintures, armures, trophées, dos et autres. Les sélections V182 sont dans **le même** `appearance.officialSelectionsV181` sécurisé ; aucun deuxième système de sauvegarde n'est créé.

**Attention aux membres :** gauche/droite = côté **anatomique** du Yautja. Lorsque le fabricant indique seulement des « mains alternatives » sans identifier un côté, une seule fiche `main-alternative` conserve la référence ; ne pas inventer une séparation gauche/droite certifiée.

## Références sources et découpe cible

### 1. Badlands — Dek et Kwei

**NECA Kwei (précommande annoncée, livraison prévue au T2 2027)** : plaques de masque et d'expression interchangeables, mains alternatives, épées Yautja en version rétractée/déployée, « Yautja toy » et bouclier. Dans notre atelier les accessoires doivent être sélectables dans plusieurs slots à la fois ; les poses de visage ne remplacent pas les mandibules du chasseur de base.

Source constructeur : [NECA Ultimate Kwei](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-kwei-predator-deks-brother-7-inch-scale-action-figure).

**NECA Dek en Bone Bison** : masque Bone Bison amovible, plaques d'expression, gantelet en bec de vautour, fouets de razor grass enroulé/déployé, Squirt (compagnon/objet associé). Le Squirt n'est **pas** à greffer sur l'anatomie du Yautja : il appartient au slot `gadget`, tandis que les fouets nécessiteront des segments d'animation. Le personnage du film et la version de figurine sont des références distinctes.

Source constructeur : [NECA Ultimate Dek Bone Bison](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure).

### 2. Concrete Jungle — Stone Heart et Scarface

**Stone Heart** : prothèses/corps massivement modifiés par Borgia Industries, mandibules interchangeables, mains et lames alternatives, **tête, torse et dos lumineux**. Ce n'est pas une mécanique standard de soins Yautja. Le rig et les articulations cybernétiques de Stone Heart doivent garder une identité spéciale (colosse cyborg) et trois couches de lumière indépendantes. Un simple « bionic-hunter » tint V180 ne constitue pas sa reproduction.

Source constructeur : [NECA Stone Heart](https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator).

**Scarface** : deux sculptures de tête, **Spear Gun** et **Maul**. Cette passe conserve les accessoires dans `tete-alternative`, `arme` et `arme-secondaire` jusqu'au découpage. Ne pas lui attribuer les yeux LED de Stone Heart par erreur.

Source constructeur : [NECA Ultimate Scarface](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-video-game-appearance-ultimate-scarface-predator).

### 3. Créations Kenner / NECA

**Viper Predator** (création NECA licenciée, Serpent Clan) : **deux gauntlets à lames**, un sur chaque avant-bras, et masque amovible, plus deux paires de mains. Ce n'est pas le **Snake Predator** de la Lost Tribe, ni le **Serpent Predator** de précommande AVP 2010. La V182 crée `bras-gauche` et `bras-droit` spécifiquement pour son équipement double. Prochain asset : montures indépendantes sur les deux poignets + VFX/moveset double.

Source constructeur : [NECA Viper Predator](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12).

**Deluxe Clan Leader** : casque amovible, bâton et **tentacules flexibles** fixables aux épaules **ou** aux poignets. Prévoir deux ensembles de points d'ancrage ; un changement d'emplacement doit libérer l'ancien support, et la physique des mèches/tentacules ne doit pas se confondre avec les dreads. Le chiffre de 8,5 pouces qualifie la hauteur de la figurine à l'échelle 7 pouces, pas une taille biologique canonique.

Source constructeur : [NECA Clan Leader](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader).

**Series 13** : Renegade (armes originales modernisées), Cracked Tusk (lance et disque), Scavage (masque amovible). Les corps sont à illustrer individuellement ; aucune arme spécifique n'est inventée pour Renegade sans photo/texte plus précis.

Source constructeur : [NECA Series 13](https://store.necaonline.com/blogs/news/shipping-this-week-predator-7-scale-action-figures-series-13).

**Series 10** : Lava Planet, Hive Wars et Nightstorm ont chacun des corps spécifiques. Ici trois nouvelles fiches `anatomie` ; les détails d'armure/armes sont **à vérifier** avant création d'autres entrées.

Source constructeur : [NECA Series 10](https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures).

**Golden Angel** (*Predator: 1718*, personnage associé à Greyback) : trois têtes, mains alternatives, collier de trophées, Smart Disc, canon d'épaule, épée rangée dans le fourreau dorsal et pistolet à silex à la ceinture. Le fourreau et le pistolet exigent **une vue de dos et une position de rangement**, pas seulement un portrait.

**Bad Blood vs Enforcer Ultimate** : nouvelles sculptures alternatives de tête masquée/démasquée et traitements d'armures spécifiques. Ne pas confondre la figurine sous licence Dark Horse avec une nouvelle scène de film.

Source constructeur pour les deux : [NECA Toy Fair 2018](https://store.necaonline.com/blogs/toy-fair/toy-fair-2018-day-2-reveals-action-figures-from-aliens-series-13-alien-vs-predator-arcade-more).

### 4. Jeux plus anciens et bonus introuvables ailleurs

**Aliens vs. Predator (Rebellion, 2010)** : le vrai nom de précommande est **Serpent Predator**, avec un masque pour le chasseur de Xénomorphes, confirmé par la carte promotionnelle SEGA/Xbox. En V181 l'appellation « Alien/Serpent » était conservée comme catalogue secondaire ; V182 ajoute le **Serpent** sous son nom officiel et sa source promotionnelle. Distinguer ce masque des Snake/Serpent de figurines et des comics.

Source éditeur : [Carte AVP Xbox 360](https://www.xzone.cz/download/AVP_360_PREORDER_UK_lr.pdf).

**Alien vs. Predator arcade (Capcom 1994)** : deux silhouettes jouables distinctes, **Predator Warrior** et **Predator Hunter**. Ces portraits/sprites ne doivent pas être rabattus sur un unique `classic` ou `super`. L'étude doit extraire visuellement les proportions de profil, peau, plaques et armes propres à chaque personnage, avec un futur raccordement The PIT en plus du configurateur de La Longue Chasse.

Archive de document de fabricant : [flyer Capcom 1994](https://flyers.arcade-museum.com/videogames/show/5025). Ne pas confondre le dépliant authentique archivé et un mod de sprites de 2010.

**Predator: Hunting Grounds (IllFonic)** : Battle Axe Viking, Norse Hammer Valkyrie, Katana Samurai, Wrist Launcher City Hunter '97, version Classic Combistick à neuf tints, aspect Hook pour Exiled, skin de Smart Disc pour Cleopatra. Les formes reçoivent des **fiches de référence** ; les armes qui existent déjà dans notre jeu ne sont pas remplacées sans atlas exact.

Source éditeur : [IllFonic DLC](https://predator.illfonic.com/).

## Inspection dorsale associée aux choix V182

Le composant `HunterRearInspectionV180.tsx` lit désormais **les références officielles effectivement sélectionnées dans la tenue**. Pour les emplacements physiquement situables sur un Yautja vu de dos (épaules gauche/droite, avant-bras gauche/droit, module dorsal, fourreau, bouclier, gauntlet, canon), il affiche des **repères numérotés de fixation** et une liste de noms de pièces avec leur URL de référence. Les autres références de la tenue restent listées sans faux point d'ancrage.

Ce repère est **un document d'implantation technique**, pas une géométrie arrière inventée. Le joueur doit toujours pouvoir identifier qu'une plaque Stone Heart ou un tentacule Clan Leader n'est **pas encore physiquement dessiné** ; les vrais sprites seront livrés après leur validation 1:1.

## Manifestes et tests

- `app/game/hunterOfficialAdditionsV182.ts` : 67 fiches supplémentaires, IDs `v182-*`, **aucun faux module graphique**.
- `app/game/hunterOfficialVariantsV181.ts` : tableau V181 conservé et étendu par concaténation avec V182 ; recherche et normalisation identiques.
- `app/game/types.ts` : union des 33 slots sécurisés.
- `app/game/HunterOfficialVariantArchiveV181.tsx` : libellés des 17 nouveaux slots, filtrables et persistants.
- `tests/hunter-official-additions-v182.test.mjs` : 67 nouvelles entrées, non duplication des IDs, références distinctes main/face/bouclier/arme, import sauvegarde et conservation de l'ancienne apparence.
- `docs/customisation-yautja-v182-new-variants.csv` : liste de production de 67 lignes.
- `docs/customisation-yautja-v181-source-inventory.csv` : registre global actualisé de 302 lignes.

## Critères graphiques stricts et prochaine passe

1. **Ne jamais convertir un objet de figurine en nouvelle race**. La famille anatomique reste celle de la scène/jeu source, les accessoires interchangeables sont un traitement de licence.
2. Produire des vues **profil / face (si utilisée) / dos**. L'épaule et le dos sont prioritaires : Viper dual blades, tentacules Clan Leader, Golden Angel sheath, cyber Stone Heart et bouclier Kwei.
3. Chaque sprite : PNG transparent pleine silhouette ou pièce séparée, pivot de rig, images du bon média, masque alpha, occlusion, mouvement et rang de profondeur, puis test en combat/forge.
4. Aucune de ces 67 nouvelles fiches n'est « art-reviewed », « intégré en gameplay » ou « copie 1:1 » sans vérification humaine. Les assets de référence publicitaires ne sont **pas** injectés comme sprites officiels du jeu.
5. Valider les tests React/TypeScript et la CI V181/V182 après les corrections de lint ; un test de sauvegarde réussi ne vaut pas validation artistique.


## V183 — continuité de la recherche

Pour prolonger l'inventaire V182, voir la [bible V183](customisation-yautja-v183-official-assemblies.md) et son [delta de 48 pièces supplémentaires](customisation-yautja-v183-new-variants.csv). Le catalogue cumulé compte désormais **350 variantes**, dont **301 à illustrer**, avec **14 assemblages de références** sélectionnables atomiquement. La production artistique V180 et les nouvelles scènes de dos restent des tâches séparées non déclarées terminées.


## V184 — manques issus directement des notes IllFonic

Les [12 références PHG V184](customisation-yautja-v184-official-gaps.md) complètent les 67 fiches V182 et 48 fiches V183 : **362 choix documentaires enregistrables**, 34 emplacements, 313 formes manquantes, 16 ensembles. Les trophées restent cosmétiques et le bouclier de Feral est exclusivement porté au bras gauche selon le patch 3.00.


## V185 — morphotypes NECA liés aux accessoires existants

Le [profil morphologique V185](customisation-yautja-v185-neca-morphologie.md) relie maintenant les accessoires V182 **Viper (2 gauntlets), Clan Leader (épaules ou poignets), Stone Heart (cyber), Hive Wars, Lava Planet, Cracked Tusk et Nightstorm** sans les recopier. Le filtre de l'atelier affiche leurs fiches historiques et les 37 nouvelles études anatomiques en gardant les IDs source et le statut graphique de chaque pièce. Le registre courant compte **399 fiches / 34 slots / 61 URL**, dont **350 à illustrer**.

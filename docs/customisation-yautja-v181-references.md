# Bible V181 — références des parties de Yautja issues des médias officiels

**Chantier :** `feature/yautja-customization-v180-20261129` / PR #231, 30 novembre 2026.  
**Objet :** prolonger [l'atelier V180](customisation-yautja-v180-bible.md), en comparant les données et assets présents aux figurines, jeux et films pour identifier **les parties anatomiques, armures et équipements manquants**, et rendre ces références accessibles dans la personnalisation.

## Résultat comptable

Dans son état historique V181, le [catalogue de production en code](../app/game/hunterOfficialVariantsV181.ts) recensait **235 références de variantes de pièces et de teintes**, dont **148 fiches de jeu vidéo, 56 de figurines et 31 de film**. Ce ne sont **pas 235 nouveaux sprites**.

| État de chaque fiche V181 | Nombre | Ce que l'atelier fait réellement |
| --- | ---: | --- |
| `reuse-module` | 21 | Réemploie une pièce **déjà présente** dans le moteur V3/V62, sans certification 1:1 |
| `teinte-interpretee` | 13 | Applique un hex approché dans la chaîne chromatique V113/V146, sans reproduire une texture/UV officielle |
| `etude-materiau-local` | 15 | Réutilise les études de matière **déjà existantes** V127/V129/V131/V132 : 8 biomasks Alpha/Samurai avec compatibilité de classe, 6 matières de peau, 1 matière de dreadlocks Tank |
| `reference-a-illustrer` | 186 | Mémorise le choix du joueur, mais **ne change pas le sprite** tant que l'art manque |

Le [**registre CSV V181**](customisation-yautja-v181-source-inventory.csv) fournit une ligne par variante : provenance, média, champ de personnalisation, art réellement présent, besoin de fabrication et statut 1:1 (non validé). Les références sans art ont `needs_new_art=true`, pas « intégré visuellement ».

**Réconciliation du 7 décembre 2026 :** les 46 biomasks encore marqués à illustrer dans cet export disposaient déjà d’éditions raccordées à l’atelier. Les 60 lignes biomask pointent maintenant vers 59 identités équipables (Serpent conserve son alias documentaire), sans certification 1:1 automatique. Les 346 autres lignes sont préservées, dont 311 restent à illustrer selon leur suivi existant. Les chiffres V181 à V186 plus bas sont des jalons historiques. [Correspondances, contrôles et réserves artistiques](../production/biomasks-editions/reconciliation-20261207.md).

**34 URLs sources** distinctes, dont éditeurs, studio cinéma, NECA et deux index secondaires explicitement étiquetés. Ne pas confondre **volume des fiches** et **nombre de personnages**, ni doublonner les mêmes masques déjà intégrés dans la galerie existante. L'inventaire V180 des 540 unités d'assets reste un backlog distinct et ne doit pas être additionné à V181 sans faire les correspondances de pièces.

Répartition dans le registre : 55 biomasks, 11 teintures de masque, 15 dreadlocks, 2 teintures de dreadlocks, 8 motifs et 9 teintes de peau, 11 décals/peintures, 10 teintes d'armure, 38 pièces d'armure, 19 références faciales, 3 éléments cybernétiques, 9 gauntlets, 8 plasmacasters, 13 backs/backpacks, 10 trophées et 14 armes/accessoires.

## Méthode et vérification

1. **Comparer au dépôt** : fichiers `hunterLookOptions.ts`, `biomaskCatalogueV62.ts`, `hunterLore.ts`, `hunterPiecesV146.ts`, `hunterCustomizationV180.ts`, `hunterChromaticsV113.ts` et les vrais assets V3.
2. **Identifier une partie précise** : film, masque, casque, face découverte, mèches, peau, plastron, épaule, dos, gauntlet, outil ou trophée.
3. **Qualifier la référence** : page éditeur/fabricant vs inventaire spécialisé secondaire. Une simple suggestion de forum **n'est pas** une option officielle du jeu.
4. **Cartographier l'état** : art local exact ou approximatif ; effet de couleur possible ; aucune ressource graphique correspondante.
5. **Intégrer sans mensonge** : enregistrer une référence dans un champ séparé, afficher son URL d'origine et sa véritable disponibilité ; appliquer uniquement un module existant ou une étude de teinte explicite.
6. **Passer à l'art 1:1** : exiger une référence lisible de face/profil/dos, une planche transparente autonome, un ancrage validé, animation et collisions, contrôle dans le moteur, puis revue artistique.

Les liens sources **documentent l'existence** d'un objet, d'une silhouette ou d'une option ; ils ne garantissent pas à eux seuls des orthographies de fichiers, un jeu complet d'images sous tous les angles, l'exactitude d'une couleur codée, ni l'autorisation de reprendre une texture propriétaire.

## 1. Predator: Hunting Grounds — plus important gisement d'options

### Masks et finition de biomask

**Déjà réemployables par leurs identités locales** : Jungle, City, Scar, Celtic, Chopper, Wolf, Feral, Boar, Snake, Falconer, Berserker/Mr. Black, Fugitive, Dek et Enforcer ; certains n'ont qu'une **interprétation locale** de l'œuvre, pas une coque officielle certifiée.

**Masques PHG à produire** : `Default`, `Eclipse`, `Immortal`, `Inferno`, `Journeyman`, `Nocturne`, `Phalanx`, `Plague`, `Phoenix`, `Prophet`, `Wretch`, `Haze`, `Rival`, `Salamander`, `Mors`, `Foxtrot`, `Tank`. Le corpus s'appuie sur les notes officielles des patches 1.10, 2.14, 2.28 et 2.40 ; **la liste est un lot vérifié, pas une prétention à l'exhaustivité de toutes les variantes de PHG**.

**Finitions sélectionnables :** Obsidian, Platinum, Gold comme études de teinte libre ; **Requiem, Nova, Ogre, Instinct, Glypic, Tyrant, Warlord et Paroxysm réutilisent les matières originales déjà enregistrées V131/V132 dans ce dépôt** quand le biomask et la lignée PHG le permettent. Ces huit matières ne sont pas de nouveaux sprites 1:1. Distinguer **variation de teinte** et **nouvelle coque**. Les notes 2.19 limitent plusieurs couleurs à des catégories comme Alpha/Samurai : éviter d'en faire une compatibilité officielle de toutes les classes ; la liberté de mélange dans notre jeu est un choix distinct. L'hex local n'est pas prélevé du modèle original.

### Réutilisation des études déjà produites V127/V129

L'audit des fichiers a confirmé que **Terror, Slice, Virus et Aurora** possèdent déjà une étude de matière V127, **Mottle Dread et Waves/Gator** une étude V129 de peau, et **Tank** une étude V129 de *surface de dreadlocks seulement*. Le sélecteur V181 sait maintenant appliquer ces matériaux enregistrés sur le canal de peau ou de mèches du rig sans les considérer comme de nouvelles textures officielles. La géométrie des dreadlocks Tank reste spécifiquement manquante : **une texture de surface ne crée pas une coiffure**.

Le registre `app/game/data/phgOfficialCosmeticsV141.json` fournit également six noms distincts de Warpaint PHG : **Waves, Sun, Erode, Cortex, Retch et Attend**, ainsi que trois coques PHG à documenter séparément : **Mr Black, City Hunter Rebreather et Saber (Dutch's Shoulder Pauldron)**. Ces neuf formes sont ajoutées aux références **à illustrer**, et non au total des nouveaux sprites réellement intégrés.

Les mises à jour IllFonic Exalted et Witch confirment les **Dual Swords** et le **drone** ; chacun a une fiche d'équipement, sans annoncer de gameplay livré.

### Peau, predlocks et marques

**Motifs nommés à documenter puis fabriquer par calque :** Terror, Slice, Virus, Aurora, Mottle, Raptor, Shatter, Waves (Gator). Un motif UV officiel par classe n'est pas nécessairement transférable 1:1 entre Alpha, Elder, City Hunter ou Feral.

**Teintes :** Ivy et Hydra, Mottle Grape/Dread/Ash, Raptor Putrid, Shatter Bleak/Tsunami, Waves (Gator). Les pigments V113/V125 du dépôt sont déjà des **études** et certaines des 44 ressources V113 étaient préalablement présentes ; ne pas annoncer une nouvelle importation visuelle à cause de cet inventaire.

**Dreadlocks manquantes :** Tank, implantation lourde de Mr. Black, Falconer, Wolf, Feral, Jotun, Oni, l'Exiled tint et les mèches propres aux autres classes. Les notes 2.39/2.40 confirment **Tank predlocks** et **Tank mask** séparés, ainsi que la réduction de niveau de déblocage du style de mèches de 500 à 150. Nous **n'importons pas** les règles de niveau de PHG : elles appartiennent à leur jeu.

**Peintures/cicatrices :** Rise, Ire, Fury, slot Scar des masques. Le catalogue ne présente pas les propositions de fans (ex. « Shattered » complet, « Trophy Belt » demandé sur forum) comme des options déjà ajoutées par IllFonic.

### Armures, pièces, classes et accessoires

Les familles localement codées Classic/City/AVP/Super/Feral ne couvrent pas les **pièces individuelles** des classes Samurai, Viking, Valkyrie, Cleopatra, Anubis, Exalted, Oni, Jotun, Father, Exiled, Emissary, Bionic, Gladiator, Pirate, Amazon et Witch. La V181 crée des références distinctes, par exemple plastron, épaules, manches et tenues, sans dupliquer une classe entière comme « nouveau sprite de plastron ».

Les palettes suivantes peuvent être **simulées dès maintenant** : Obsidian, Platinum, Gold, Crimson, Sage, Requiem, Nova, Paroxysm, Tyrant, Warlord. La forme de chaque armure et la position des sangles restent celles des sprites locaux jusqu'à la création de variantes 2D.

**Trophées exacts PHG à illustrer :** Massacre Machete, Russian Pernach et Lorena's Amorcito (2.19).

**Accessoires attestés en 2025–2026 :**
- **Anubis** : Eye of Ra, dérivé de handheld plasmacaster (notes 3.2.0) ;
- **Oni** : Chain Whip (annonce IllFonic 2025) ;
- **Jotun** : main cybernétique de remplacement et Shock Gauntlet (2026) ;
- **Father** : Yautja Sword (annonce 2026).
Ces armes et prothèses sont distinguées des simples slots de texture. Les reproduire demande nouveaux calques, VFX et gameplay spécifiques ; le présent lot n'y prétend pas.

### Sources officielles vérifiées

- [Patch 1.10 — masques, couleurs et shaders](https://forum.predator.illfonic.com/t/patch-notes-1-10/9811)
- [Patch 2.05 — pigments, peintures et armures](https://forum.predator.illfonic.com/t/patch-notes-2-05/14947)
- [Patch 2.08 — Terror, Slice, Virus, Rise](https://forum.predator.illfonic.com/t/patch-notes-2-08/15883)
- [Patch 2.14 — Wretch, Haze, Rival](https://forum.predator.illfonic.com/t/patch-notes-2-14/18974)
- [Patch 2.19 — teintes, masques Alpha et trophées](https://forum.predator.illfonic.com/t/patch-notes-2-19/20975)
- [Patch 2.28 — Salamander, Mors, Foxtrot](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642)
- [Patch 2.32 — masque Mr. Black, système Scar](https://forum.predator.illfonic.com/t/patch-notes-2-32/25524)
- [Patch 2.39 — Tank predlocks, Aurora, Exiled](https://forum.predator.illfonic.com/t/patch-notes-2-39/27316)
- [Patch 2.40 — Tank mask, correctifs](https://forum.predator.illfonic.com/t/patch-notes-2-40/28174)
- [Anubis, Eye of Ra](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078)
- [Oni, Chain Whip](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985)
- [Jotun, prothèse et Shock Gauntlet](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412)
- [Father, Yautja Sword](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649)
- [Catalogue d'extensions IllFonic](https://predator.illfonic.com/) ; [classes sur Steam](https://store.steampowered.com/app/1556200/Predator_Hunting_Grounds/).

## 2. Aliens vs. Predator (2010) — variants multijoueur

**Dossiers de référence du jeu Rebellion :** `Dark`, `Claw`, `Stalker`, `Hunter`, `Wolf`, `Spartan`, `Lord`, et le costume de précommande parfois appelé `Alien` ou `Serpent` selon les supports. Le catalogue V181 évite les doublons exacts avec les masques Jungle, Celtic et Wolf déjà illustrés ; il conserve cependant les nouvelles formes **Claw**, **Stalker (demi-masque)**, **Spartan**, **Lord** et **Serpent/Alien** comme assets spécifiques à dessiner.

C'est **le matériau du jeu original** qu'il faut référencer, non une figure de Fan Art ou un mod. Pour les contours exacts, collecter des captures au moins profil droit/gauche et arrière, et isoler masques, plaques, yeux, dreadlocks et vêtements.

Référence secondaire spécialisée : [AvP Galaxy — skins multijoueur AvP 2010](https://www.avpgalaxy.net/games/aliens-vs-predator-2010/multiplayer-skins/). Les qualificatifs propres à cette source sont marqués `catalogue-secondaire`.

## 3. NECA / Kenner — figures et pièces interchangeables

Le roster `hunterLore.ts` comprend déjà les Lost Tribe (Boar, Shaman, Warrior, Snake, Scout, etc.), mais **leur présence dans la bible ne signifie pas que les têtes interchangeables, colliers, plaques et armes de la figurine sont équipables**.

Détails prioritaires :

- **Ultimate Jungle Hunter :** tête et mains interchangeables, gauntlet ouvrant, skull & spine, effet de canon, **backpack amovible**. Source : [NECA](https://store.necaonline.com/blogs/news/shipping-this-week-restocks-of-the-ultimate-jungle-hunter-predator-1).
- **Ultimate Snake :** tête masquée/démasquée, disques, skull & spine, combisticks, **deux faux à double lame**. Source : [NECA](https://store.necaonline.com/products/predator-2-ultimate-snake-7-inch-action-figure).
- **Ultimate Samurai :** deux têtes, katana, combisticks en deux états, canon d'épaule articulé. Source : [NECA](https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure).
- **Ultimate Lasershot :** remise à niveau d'un concept Kenner 1990, œil de ciblage LED, masque amovible, **bouclier de poignet détachable**, câble/grappin du canon, main griffue interchangeable. Source : [NECA](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1).
- **Ultimate Dek / Bone Bison :** têtes, mains et plaques d'expression interchangeables, équipement Bone Bison et fouets de razor grass. Source : [NECA](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure).
- **Lost Tribe Series 6 :** Warrior, Lost Predator/Borg et Scout en figurine ; ne pas considérer un jouet comme preuve de détail visible à l'écran. Source : [NECA](https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures).
- Pour **Boar/Shaman/Warrior**, le détail des armes et têtes Ultimate provient aussi de [l'inventaire illustré AvP Galaxy](https://www.avpgalaxy.net/merch/neca/predator/other/) : source **secondaire**, à confronter aux emballages NECA avant `art-reviewed`.

**Règle :** les figurines fournissent souvent plusieurs angles et accessoires, mais une pièce interchangeable n'est pas obligatoirement montrée dans son film d'origine. Marquer correctement la continuité « licence/figurine » sans transférer une évolution de jouet dans le canon film sans preuve.

## 4. Films et long métrage animé — vrais plans à prélever

Les fiches de studio servent de **source primaire d'œuvre et point de départ visuel** :

- [Predator (1987)](https://www.20thcenturystudios.com/movies/predator) : tête ouverte, filet, plaques, backpack, caster.
- [Predators (2010)](https://www.20thcenturystudios.com/movies/predators) : Mr. Black, Falconer, Tracker et Classic Captive ; vérifier les épaules, crânes et équipements.
- [Alien vs. Predator (2004)](https://www.20thcenturystudios.com/movies/alien-vs-predator) : Scar/Celtic/Chopper et les protections lourdes d'épreuve ; la marque du sang acide est un **marquage** et pas une nouvelle coque.
- [AVP Requiem (2007)](https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem) : Wolf, masque endommagé et équipements de chasse.
- [The Predator (2018)](https://www.20thcenturystudios.com/movies/the-predator) : Fugitive, Assassin/Upgrade et silhouettes biologiques.
- [Prey (2022)](https://www.20thcenturystudios.com/movies/prey) : Feral, matériau du masque, mandibules, cuir et bras.
- [Killer of Killers (2025)](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) : chasseurs d'époques différentes, gardes d'arène, armures et masques spécifiques.
- [Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands/) : Dek, Kwei et équipements, à croiser avec la figurine NECA Bone Bison.

**Attention :** les 31 fiches film sont d'abord des **points d'enquête dans les œuvres**. Le site du studio confirme la sortie de l'œuvre, pas chaque accessoire individuel ; ne pas attribuer à la page une preuve d'image détaillée qui n'y apparaît pas. La revue 1:1 doit conserver la capture exacte et son timestamp.

## 5. Intégration réelle de l'interface

### Fichiers et sauvegarde

- `app/game/hunterOfficialVariantsV181.ts` : source normalisée, 235 IDs stables par emplacement, URL, medium, statut et `applyHunterOfficialVariantV181`.
- `app/game/HunterOfficialVariantArchiveV181.tsx` : recherche et filtres par partie, source, disponibilité graphique ; action de sélection et lien vers l'éditeur/studio/fabricant ; statut affiché pour éviter de confondre référence et art.
- `app/game/types.ts` : `officialSelectionsV181` optionnel dans `HunterAppearance`, key par emplacement.
- `app/game/save.ts` : validation `normalizeOfficialSelectionsV181` ; ID inconnu ou mal rattaché à un slot supprimé à l'import.
- `app/game/GameClient.tsx` : affiche l'archive dans **Personnalisation du Yautja** et utilise la voie de sauvegarde existante `commitCustomizationV146`.

### Visibilité en jeu

- Un biomask **déjà représenté** (21 réemplois au total, toutes catégories confondues) remplace le module local par son ID existant. Les textures du dépôt demeurent des interprétations locales.
- Une **teinte simulée** met à jour les canaux V113 et les primaires des bonnes pièces V146 (armure poitrine/épaule ou biomask). Aucun shader original de PHG n'a été copié ni mesuré : l'hex est une **interprétation visuelle**.
- Une **étude locale V127/V129** de peau ou dreadlocks s'applique aux canaux `chromaticsV113.skinMaterialId` ou `dreadMaterialId` ; les **études V131/V132** de biomask s'appliquent uniquement à un masque Alpha/Samurai autorisé. Tous restent des calques originaux provisoires, pas des UV 1:1 extraits du jeu.
- Une **référence sans sprite** inscrit un ID dans `appearance.officialSelectionsV181[slot]`. Elle reste visible dans la liste et dans la sauvegarde, **mais l'apparence 2D est inchangée**. Si une pièce ne paraît pas différente, c'est volontaire, pas une génération manquée silencieuse.
- Les choix réguliers V62/V113/V146/V180 et les presets de films restent la source des assets existants. Les 235 variantes ne créent pas 235 styles de dreadlocks ni 235 masques valides dans le moteur.
- Des contrôles de sélection/persistance ajoutés dans `tests/hunter-official-variants-v181.test.mjs`.

### Suite artistique obligatoire avant 1:1

Prioriser le lot : **17 biomasks PHG absents**, les masques AVP 2010 Spartan/Lord/Stalker, les dreadlocks Tank et formes spécifiques, les armures Bionic/Anubis/Oni/Jotun/Exalted/Father, l'optique Lasershot, la prothèse de main Jotun, les équipements Wolf et les backpacks NECA/films. Chaque lot : **source + vue avant + profil + dos + découpe séparée + sprite transparent + poses et pivots + captures QA**, puis intégration unitairement avec confirmation de réussite. C'est une suite de production distincte de cette passe d'inventaire et de code.

**État final du registre : 235 fiches — 21 modules locaux, 15 matières originales installées, 13 simulations de teintes et 186 formes sans art spécifique.** Les fiches d'un média ne constituent pas toutes des pièces distinctes à produire : dédoublonner par calque, source, classe et vue avant génération.

**Ne pas fusionner tant que la CI ciblée, les importations de sauvegardes et un parcours navigateur du configurateur ne sont pas contrôlés.**


## Extension V182 — état actuel du registre partagé

Depuis la passe V182, le tableau `HUNTER_OFFICIAL_VARIANTS_V181` concatène **67 références supplémentaires** conservées dans `hunterOfficialAdditionsV182.ts`, soit **302 fiches / 33 emplacements / 44 URL**. Le [CSV consolidé](customisation-yautja-v181-source-inventory.csv) suit le total actuel ; le [CSV V182](customisation-yautja-v182-new-variants.csv) isole la nouvelle passe. L'inventaire historique de 235 fiches ci-dessus reste lisible pour tracer les décisions V181 ; il n'est plus le total du moteur.

**Répartition actuelle** : 21 réemplois de pièces, 15 études de matières déjà installées, 13 simulations de teintes et **253 références sans sprite dédié** (dont les 67 de cette passe). Nouvelle [bible V182 et ses sources fabricant/éditeur](customisation-yautja-v182-manufacturer-references.md). La documentation du jeu ne déclare toujours pas ces nouveaux accessoires comme reproductions 1:1.


## V183 — cumul en novembre 2026

Après l'ajout des 48 références NECA décrites dans la [bible V183](customisation-yautja-v183-official-assemblies.md), le [registre CSV partagé](customisation-yautja-v181-source-inventory.csv) compte **350 fiches provenant de 51 URL distinctes**, dont **301 références sans nouvelle illustration**, 21 modules locaux, 15 études de matières installées et 13 pigments simulés. Le code conserve la classification des continuités (`screen-film`, `screen-deleted`, `comic-expanded`, `crossover`) dans les fiches V183. L'éditeur permet un filtre des **48 nouveautés** et **14 assemblages** de pièces. Aucun de ces ajouts de registre ne doit être compté comme un nouveau sprite 1:1.


## V184 — derniers manques PHG certifiés par IllFonic

Le [catalogue courant](customisation-yautja-v181-source-inventory.csv) compte **362 fiches et 54 URL sources distinctes**, réparties sur **34 emplacements**, dont **313 références encore sans sprite spécifique**. Les **12 références V184** proviennent exclusivement d'annonces IllFonic 2020/2021 et de la [mise à jour PHG 3.00](customisation-yautja-v184-official-gaps.md) ; elles n'impliquent aucune nouvelle caste canonique. Les **16 assemblages** comprennent deux états exclusifs de bouclier Feral. Les totaux V181 (235), V182 (302) et V183 (350) ci-dessus restent des jalons historiques ; seul le registre CSV consolidé représente le total actuel.


## V185 — audit anatomique des figurines

Nouvelle [bible V185](customisation-yautja-v185-neca-morphologie.md) : profils morphologiques sources (17) et 37 parties à découper, notamment **Spiked Tail, Hornhead, Alpha, Feral**. Le registre V181 sert toujours à assurer la compatibilité des sauvegardes : le [CSV actuel des 399 références](customisation-yautja-v181-source-inventory.csv) relie les profils aux pièces V181–V185 sans créer de doublons. Les 17 profils de morphotype ne sont **pas** additionnés aux 399 fiches de pièces pour prétendre à 416 sprites uniques.


## Synchronisation du registre V259 — 10 décembre 2026

Le CSV consolidé compte désormais **407 références, soit 408 lignes avec l’en-tête**. La ligne `city-plasma-caster-reference` manquait à l’export alors que le [registre source V259](../app/game/hunterOfficialCityCasterV259.ts) la contient déjà. Les 406 lignes de données précédentes restent inchangées ; les totaux des étapes V181 à V186 ci-dessus restent historiques.

Cette référence HCG distribuée par Sideshow pointe vers le modèle existant `city-plasma-caster` du [manifeste d’arsenal](../app/game/data/producedArsenal.json), sans créer d’asset ni d’arme. Son illustration locale reste `generated-unvalidated`, avec une fidélité `not-certified-1-to-1`. Le CSV conserve `reference-a-illustrer`, `visual_certified_1to1=false` et `needs_new_art=true` : le support articulé City n’est pas montré dans cette référence et reste à produire ; la présence du canon généré ne clôt pas ce travail ni sa revue artistique.

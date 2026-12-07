# Références de pigments et teintes Yautja

> Ce relevé initial est conservé comme historique. Consulter le [complément et l’inventaire actualisé](yautja-colors-continuation-20261207.md) pour les associations PHG, comics et AvP 2010 ajoutées ensuite.

Relevé documentaire du **7 décembre 2026**, pour la personnalisation universelle de **Yautja The Long Hunt**.

Le registre exploitable est `app/game/data/yautjaColorSources.json`. Il relie les noms de cosmétiques PHG, les identités de personnages et les références utilisateur aux matériaux déjà catalogués par le projet. Il ne contient **aucune valeur hex inventée**. Une source qui confirme un nom ne fournit pas nécessairement sa couleur, et une reconstruction du projet ne devient pas un shader officiel parce que son nom est attesté.

## Couverture du registre

| Ensemble | Entrées | Ce que le nombre représente |
| --- | ---: | --- |
| PHG | 171 | Noms de cosmétiques et 34 classes, avec leur canal d’origine |
| Films | 24 | Personnages et éditions visuelles déjà documentés dans le projet |
| Scènes supprimées | 2 | Emissary #1 et #2, conservés dans une continuité distincte |
| Comics | 49 | Personnages, adaptations NECA et une palette éditoriale Marvel |
| Figurines sous licence | 15 | Créations et variantes Kenner/NECA |
| Jeux sous licence hors PHG | 9 | Références notamment AVP 2010 et Concrete Jungle |
| Fan-film avec produit sous licence | 3 | Big Red, Albino et Wasp, issus de Batman: Dead End |
| Crossover | 1 | Sinestro Corps Predator |
| Références utilisateur | 76 | Identifiants exacts des variantes déjà intégrées |
| **Total** | **350** | **Entrées documentaires, pas 350 teintes officielles distinctes** |

Le registre contient 173 sources, dont les références utilisateur locales. Les sources web effectivement consultées pendant ce relevé portent `checkedOn: "2026-12-07"`. Les références reprises du dépôt sans nouvelle inspection portent `checkedOn: null`. Cette distinction évite de présenter un ancien lien comme une vérification récente.

Répartition par canal d’origine : **54 peau, 21 armure, 38 biomasque, 14 dreadlocks, 1 arme, 9 peintures et 213 palettes de personnages ou de références utilisateur**. Les canaux conservent l’origine documentaire. Le partage d’un pigment entre tous les canaux relève du système de personnalisation de ce projet.

## Noms PHG vérifiés dans des publications officielles

Les notes [2.0 Part II](https://forum.predator.illfonic.com/t/patch-2-0-part-ii/13552), [2.05](https://forum.predator.illfonic.com/t/patch-notes-2-05/14947), [2.08](https://forum.predator.illfonic.com/t/patch-notes-2-08/15883), [2.19](https://forum.predator.illfonic.com/t/patch-notes-2-19/20975) et [2.39](https://forum.predator.illfonic.com/t/patch-notes-2-39/27316) fournissent les noms ci-dessous. Les doublons entre classes sont regroupés par famille et canal ; ils ne sont pas comptés une fois par classe.

| Famille de peau | Noms repris |
| --- | --- |
| Classic | Pebbles, Lavender, Crimson, Swamp, Blood, Bruise |
| Default | Pulse, Seafoam, Brush, Ivy, Cell, Grave |
| Gator | Aquatic, Parched, Moss, Smash, Tension, Waves |
| Mottle | Marsh, Chestnut, Twilight, Buried, Ash, Grape, Dread |
| Raptor | Sand, Fierce, Algae, Hydra, Nuke, Putrid |
| Shatter | Fracture, Lush, Cinnamon, Menace, Bleak, Tsunami |
| Jungle Hunter ’87 | Wasteland, Undergrowth, Badland, Quagmire |
| Elder | Ancient, Relic, Primeval, Stoic |
| Noms publiés comme « Skin Patterns » | Terror, Slice, Virus, Aurora |

Pour les trois premiers motifs de la dernière ligne, la note 2.08 confirme les noms sans publier une table complète de leur rattachement aux familles du menu. Les hypothèses historiques `Default/Terror`, `Classic/Slice` et `Gator/Virus` restent des correspondances à vérifier, et non une raison de renommer arbitrairement une vignette.

Les teintes d’armure confirmées par les publications examinées comprennent **Crimson, Sage, Platinum, Golden, Paroxysm, Tyrant, Warlord, Requiem et Nova**. La publication [PlayStation de juin 2020](https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/) distingue les teintes d’armure et de masque, et confirme également Obsidian pour les armes Predator. La [note 2.25](https://forum.predator.illfonic.com/t/patch-notes-2-25/23620) confirme l’existence des teintes exclusives PlayStation et Epic pour Valkyrie, sans donner de valeurs RGB.

Les noms génériques de biomasque relevés sont **Vanadium, Crimson, Olive, Sage, Systemic, Apostle, Marine, Obsidian, Platinum, Golden et Bronze**. La note 2.19 ajoute les références de masque **Requiem, Nova, Ogre, Instinct, Glypic, Tyrant, Warlord et Paroxysm**, avec des compatibilités Alpha/Samurai précisées dans les données existantes. **Glypic** est conservé tel qu’écrit dans cette note ; le matériau d’armure historique nommé **Glyphic** reste une entrée distincte.

Les peintures **Ire, Fury, Rise, Waves, Sun, Erode, Cortex, Retch et Attend** sont des décorations. **Waves/Gator** et **Waves/Warpaint** sont deux références différentes. Ogre est une référence de biomasque, pas une matière d’armure démontrée par la note 2.19.

## Noms communautaires explicitement signalés

Les critiques de shaders publiées par GrimmReaper fournissent des noms complémentaires, avec `sourceKind: "community-observation"` et `evidence: "community-observed"` :

- [Biomasques](https://forum.predator.illfonic.com/t/the-shader-kings-mask-shader-review/20757) : Alpha — Talus, Radius, Sacrum, Mandible, Scaphoid, Zygomatic, Ulnar, Trochlea, Fissure ; Samurai — Imperial, Dragon, Ghost, Shadow, Pyre, Wraith, Azure, Honor, Royal ; City Hunter — Gray.
- [Predlocks](https://forum.predator.illfonic.com/t/the-shader-kings-predlocks-shader-review/20695) : Brown/Silver, Marbled/Bronze, Banded/Red, Green/Bronze, Marbled Orange/Silver, Marbled Green/Bronze, Red Speckled/Silver, Blue Banded/Silver, Marbled/Red ; Alpha — Primordial, Ashen, Mire, Hematic.

Ces observations sont utiles pour identifier un choix du menu. Elles ne donnent pas une mesure colorimétrique. Le nom seul ne permet pas de déduire une couleur : cette critique décrit notamment du rouge pour Obsidian et du vert pour Vanadium sur les masques. Un même nom peut également produire un aspect différent selon la classe et la matière.

Les noms **Gunmetal, Bronze, Obsidian, Olive, Vanadium, Marine, Systemic, Instinct et Glyphic** sur armure, ainsi que **Dominion**, **Demon** et plusieurs exclusivités de plateforme sur peau, sont repris du catalogue documentaire du projet avec un niveau de preuve distinct. Leur présence dans ce registre n’élève pas les reconstructions V120 au rang d’originaux du jeu.

## Deux correspondances de menu revérifiées visuellement

| Référence | Correspondance | Preuve et limite |
| --- | --- | --- |
| Raptor / Hydra | `skin_raptor_swatch05` | Le menu montre **HYDRA**, avec la cinquième vignette encadrée. Le lien du nom au numéro de vignette a été revu directement. |
| Gator / Waves | `skin_gator_swatch05` | Le menu espagnol montre **OLAS**, avec la cinquième vignette cochée. L’association à Waves utilise la traduction et la famille Gator de la note 2.19. |

Sources Hydra : [discussion et capture de 5HJack](https://forum.predator.illfonic.com/t/female-predator-nuke-skin-and-waves-skin/19720), [image originale](https://forum.predator.illfonic.com/uploads/default/original/3X/6/3/63095e7e3513753e21abb223cc98641c9d28eb46.jpeg). La vignette sélectionnée est gris bleu avec des bandes ardoise. Le fil traite aussi d’un bug Nuke : cela ne transforme pas Hydra en Nuke.

Sources Waves : [signalement de grimlock96](https://forum.predator.illfonic.com/t/viking-gator-skin-bug/20660), [image originale](https://forum.predator.illfonic.com/uploads/default/original/3X/e/b/ebdecff57eaa657ce91e2a5b77652c67ce6032e2.png). Le corps du Viking est précisément l’objet du signalement de bug. **Le corps affiché ne doit pas servir de référence de pigmentation Waves ; la vignette cochée fait foi pour cette correspondance.**

Les images de menu restent soumises à l’affichage du jeu. Les valeurs d’un prélèvement sur une reconstruction ou une capture sont des valeurs adaptées au projet, pas des RGB officiels.

## Personnages, films, comics et produits sous licence

Les 34 classes PHG du catalogue V177 sont toutes référencées, dont les versions masculines et féminines Hunter/Scout/Berserker et les ajouts jusqu’à **Jotun** et **Father**. Leurs annonces officielles confirment les identités : [Jotun / 3.6.0](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) et [Father / 3.7.0](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649). Une classe n’est pas assimilée à une teinte plate unique : peau, métal, tissu, os et dreadlocks peuvent fournir plusieurs pigments.

Les références hors PHG ont été rapprochées des catalogues V181–V186 et V197. Les alias d’un même personnage sont regroupés : Jungle Hunter/Jungle Hunter (1987), Boar, Snake, Shaman, Lasershot, les noms AVP 2010 et Broken Tusk/Dachande. Les éditions visuellement différentes restent distinctes, par exemple Feral Camo Reveal, Fugitive Lab Escape et Dek Bone Bison. Le Stalker d’AVP 2010 reste séparé du Stalker Kenner phosphorescent.

Les publications primaires suivantes ajoutent ou consolident les familles à traiter :

| Source primaire | Références utiles | Interprétation retenue |
| --- | --- | --- |
| [NECA Series 10](https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures) | Lava Planet, Hive Wars, Nightstorm | Variantes Kenner/NECA ; palettes à relever sur les images, sans hex déduit du nom |
| [NECA Series 13](https://store.necaonline.com/blogs/news/shipping-this-week-predator-7-scale-action-figures-series-13) | Renegade, Cracked Tusk, Scavage | Éditions Kenner/NECA ; les incarnations de comics demeurent documentées séparément |
| [NECA Series 16](https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute) | Spiked Tail, Stalker, Ghost | La phosphorescence de Stalker est un effet de figurine ; elle ne prouve pas une espèce biologique lumineuse |
| [NECA Series 18](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) | Hornhead, Broken Tusk | Personnages de comics adaptés en figurines ; Machiko reste humaine et ne devient pas une peau Yautja |
| [NECA Viper](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12) | Viper | Création NECA, distincte d’un personnage de film |
| [NECA Ahab](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1) | Ahab | Personnage Dark Horse ; le produit constitue une référence visuelle sous licence |
| [NECA Bad Blood / Enforcer](https://store.necaonline.com/blogs/news/shipping-this-week-nightmare-on-elm-street-accessory-set-ultimate-bad-blood-enforcer-predator-2-pack-1) | Bad Blood, Enforcer | Identités et adaptations des comics confirmées |
| [NECA Albino](https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2013-exclusive-meet-the-albino-predator-action-figure) | Albino / Dead End | Finition albinos et décoration tribale documentées ; origine fan-film conservée |
| [NECA Big Red](https://store.necaonline.com/blogs/news/174240839-shipping-predators-1-4-scale-nightmare-on-elm-st-series-4-kick-ass-2-prop-replicas) | Big Red / Dead End | Armure et casque rouges, lames dorées décrites par le fabricant ; aucune valeur numérique officielle |
| [Marvel Black, White & Blood](https://www.marvel.com/comics/collection/127227/predator_black_white_blood_treasury_edition_trade_paperback) | Palette éditoriale noir, blanc et rouge | Traitement graphique de l’anthologie ; aucune conclusion de peau blanche naturelle ou de sang rouge Yautja |

Les autres personnages de comics du registre proviennent du catalogue secondaire existant et portent `project-secondary-ledger`. Une planche couleur identifiable doit compléter cette preuve avant de qualifier une nouvelle couleur de pigmentation propre au personnage. L’encrage, l’éclairage, une couverture et une édition monochrome ne sont pas automatiquement interchangeables.

## Contrat de données pour le catalogue universel

Chaque entrée conserve :

- `id`, `name`, `origin`, `family`, `channel` : identité stable et origine documentaire ;
- `sourceId`, `sourceUrl`, `sourceKind`, `evidence` : provenance et nature de la preuve ;
- `variantNames`, éventuellement `aliases` et `additionalSourceIds` : correspondances sans doublonner les personnages ;
- `existingMaterialIds`, `assetRefs` : matériaux ou sprites déjà connus du projet, et coordonnées d’atlas quand disponibles ;
- `nameMapping` pour Hydra et Waves : capture exacte, étiquette affichée, vignette sélectionnée et limites ;
- `documentedColorFamilies`, uniquement lorsque le texte primaire confirme une famille qualitative, sans en déduire un code couleur.

| Valeur `evidence` | Interprétation |
| --- | --- |
| `name-confirmed` | Nom ou catégorie confirmé dans une publication primaire examinée |
| `community-observed` | Nom rapporté dans une observation communautaire identifiée |
| `character-confirmed-palette-unmeasured` | Personnage confirmé ; palette numérique non fournie |
| `project-source-ledger` | Référence reprise du catalogue antérieur, sans nouvelle validation de tous ses détails |
| `project-secondary-ledger` | Référence de personnage issue d’un catalogue secondaire existant |
| `editorial-color-scheme-confirmed` | Palette d’édition confirmée, distincte d’une pigmentation biologique |
| `authored-asset-not-certified` | Référence utilisateur et rendu généré existant, non certifié comme original d’une licence |

Les chemins d’assets correspondent à l’enregistrement dans les sources du jeu, pas à une affirmation que chaque fichier binaire se trouve dans ce checkout. Chaque `assetRef` porte `officialPixels: false`. Les études V125–V132 sont des reconstructions originales du projet. Les statuts signifient :

| Statut d’asset | Signification |
| --- | --- |
| `registered-installed` | Référence intégrée dans le registre runtime ou confirmée par son manifeste d’installation |
| `catalogued-not-installed` | Matière répertoriée, absente du manifeste d’activation V120 lors du relevé |
| `source-file-only` | Fichier documentaire présent dans l’inventaire, non exposé sous ce matériau dans le runtime |
| `registered-generated-unvalidated` | Sprite de variante utilisateur généré et enregistré ; validation artistique non supposée |

Le manifeste V120 est vide au moment du relevé. La récupération des PNG d’origine en vue de prélever des pigments ne justifie pas, à elle seule, de changer son état d’installation ni d’activer des textures de corps entières. Le pigment dérivé doit garder le lien au PNG, à son empreinte et à son origine de reconstruction.

Pour les personnages et équipements, prélever les familles de surface séparément : peau, marques, os, métal, cuir, tissu, dreadlocks et accents. Un reflet, une ombre, un fond de photo ou un élément tenu en main ne doit pas remplacer la couleur propre de la pièce. Les couleurs prélevées peuvent être proposées sur les autres canaux conformément à la demande utilisateur, en conservant la provenance de leur source.

## Lacunes maintenues explicitement

**Sector, Ward et Tract** ne sont pas attestés par la note 2.0 citée dans les anciens travaux. Les études associées restent des adaptations. **Aurora, plusieurs tints de peau, la nouvelle teinte Exiled de 2.39 et les différentes versions d’exclusivités de plateforme** demandent encore des captures nommées pour certifier leurs correspondances visuelles. Les vignettes numérotées ne sont pas rebaptisées d’après leur seule position.

La note Jotun/3.6.0 dit que le motif Default de Feral a été ajusté. Elle ne permet pas, seule, de décider si l’albédo, le camouflage ou plusieurs composants ont changé. Les références Feral avant/après ne doivent pas créer une nouvelle pigmentation officielle supposée.

Le [catalogue officiel PHG](https://predator.illfonic.com/) annonce notamment des ensembles de 16 teintes d’armure pour Samurai et City Hunter et neuf shaders d’armes City Hunter. Il ne fournit pas une table universelle de noms et de RGB. Le registre est donc un inventaire de preuves extensible ; il ne revendique pas l’exhaustivité absolue de toutes les couleurs de chaque plan, variante promotionnelle, figurine et réédition de la franchise.

## Validation effectuée

Le JSON a été relu avec le parseur standard : identifiants de records et de sources uniques, sources référencées présentes, canaux reconnus et coordonnées d’atlas dans leurs dimensions. Les liens V120 sont conservés comme non installés selon le manifeste ; les correspondances natives particulières conservent leur identifiant runtime historique, notamment `phg-samurai-red-lacquer`. Aucune activation runtime, aucun changement de sauvegarde et aucune modification de sprite ne sont effectués par ce registre documentaire.

## Pigments des apparences historiques V44

Le catalogue `pitUserHuntersV44.json` conserve 193 groupes de chasseurs et 411 apparences : 410 images V44 et une apparence de duel final de Jungle Hunter issue de V57. Le relevé produit **192 palettes regroupant 410 échantillons d’apparence**, dans `yautjaArchiveColorPalettes.json`. Chaque image avec casque, sans casque ou d’une édition particulière possède son propre échantillon et son SHA-256. Le reçu `production/yautja-colors-20261207/archive-sampling-receipt.json` enregistre les 410 correspondances entre les PNG récupérés et les empreintes du catalogue.

L’entrée `user-lot2-16`, « Créature blanche et rouge à quatre bras », est exclue après inspection visuelle : son identité Yautja n’est pas établie. Elle ne désigne pas le Four-Armed Predator de comics, dont les apparences sont conservées sous `user-four-armed`. Les libellés descriptifs des autres archives restent des libellés fournis ; l’ajout de leurs pigments ne certifie pas une nouvelle identité canonique.

Ces planches représentent des silhouettes habillées entières. Elles fournissent donc des **pigments globaux**, avec `channel: "reference"` et `channels: {}`. Aucun découpage peau/armure n’est déduit. Le joueur peut réutiliser chaque triplet sur la destination de son choix ; le triplet ne constitue pas un remplacement automatique de toute la tenue. Les noms d’apparence et les réserves `interpretation` d’origine restent dans les données.

Le script `scripts/build-yautja-archive-color-palettes.py` réutilise la fonction `sample()` de `build-yautja-color-library.py`. L’extraction écarte les pixels d’alpha inférieur à 224, regroupe les couleurs proches, puis conserve un ton dominant, une ombre et un accent clair. L’inspection d’Albino et de Lava Planet a confirmé que les fonds visibles dans l’aperçu sont transparents dans les PNG. Les triplets restent représentatifs : une fine décoration orangée ou jaune peut ne pas figurer parmi les trois couleurs retenues. Ils ne constituent ni un albédo officiel, ni l’intégralité des couleurs d’une planche.

Les associations avec le registre documentaire sont explicites. Les éditions Golden Angel, Feral Camo Reveal, Fugitive Lab Escape, Dek Bone Bison et Armored Lost sont associées au niveau de l’apparence concernée. Les huit interprétations JLA déjà présentes sont reliées à la famille [Meta-Predators](https://www.avpcentral.com/meta-predators), et Ancient — Homeworld au [Homeworld Elder](https://www.avpcentral.com/homeworld-elder) ; ces deux sources restent communautaires. Le Stalker de la Lost Tribe, le Stalker Kenner, le Stalker d’AVP 2010 et le Stalker d’Extinction conservent des identités distinctes. Le Samurai NECA est une édition de la classe PHG, comme le confirme sa [fiche produit sous licence](https://store.necaonline.com/products/predator-hunting-grounds-ultimate-samurai-predator-7-inch-scale-action-figure).

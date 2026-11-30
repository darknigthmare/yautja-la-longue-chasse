# V185 — morphotypes NECA, anatomie Yautja et distinction des espèces

**Projet** : Yautja — La Longue Chasse · PR #231 · 30 novembre 2026  
**Continuité de travail** : V180 corps/prothèses/dos, V181–V184 références film, PHG, NECA, comics et variantes cosmétiques.  
**Cible** : auditer les personnages **Spiked Tail, Hornhead, Alpha, Feral et les figurines Kenner/NECA** et transformer leurs véritables différences anatomiques en choix source-bound de l'atelier, **sans inventer des races homologuées**.

## 1. Règle fondamentale : race ≠ morphotype ≠ individu ≠ classe ≠ caste

La franchise montre différents **physiques** de Yautja, mais les noms de figurines NECA ne sont pas tous des noms de races. Dans l'atelier :

- **Espèce / taxon** : seul un média source explicite peut justifier l'attribution d'une taxonomie. Ne pas créer une branche de l'espèce à partir d'un motif de peau, d'un casque, du biome, d'un grade, de l'âge ou d'une posture.
- **Famille de silhouette de film** : les physiques **classique**, **Super Predator** et **Feral** restent trois formes de référence principales. Cela ne démontre pas que le terme « Feral » désigne une espèce scientifique distincte.
- **Individu nommé** : **Hornhead**, **Spiked Tail**, **Broken Tusk**, **Nightstorm**, **Ghost**, **Viper** sont des identités de personnages ou de figurines licenciées. Leurs particularités peuvent être anatomiques, rituelles, ou être des *accessoires*.
- **Âge/genre/rang/caste** : *Youngblood, Elder, Huntress, Enforcer, Bad Blood* désignent des statuts, rôles, âges, sexes ou personnages selon le média — **pas automatiquement des sous-espèces biologiques**. La V180 a déjà six rigs, incluant jeune/ancien/chasseresse comme silhouettes.
- **Classe de jeu / DLC** : *Alpha Predator*, *Bionic Predator*, *Samurai*, *Viking*, *Gladiator* sont des classes/personnages dans PHG. Leur existence comme classe n'établit pas de population biologique spécifique.
- **Amengi** : dans **l'histoire étendue propre à NECA de l'Alpha Predator**, les Amengi sont une **espèce extraterrestre distincte**, ancienne puissance dominatrice des ancêtres Yautja. L'Alpha porte une armure de type insectoïde provenant de ses ennemis : **ne pas classifier l'armure Amengi comme une peau de Yautja**, ni créer une « race Yautja Amengi ».

**Ce que la V185 ajoute réellement** : **17 profils morphologiques sourcés**, chacun associé au rig V3 **existant le plus proche**, et **37 nouvelles fiches de parties** (corps, tête, coiffure, masque, dos, etc.) *à dessiner*. Le profil est enregistré dans la sauvegarde ; lorsqu'on sélectionne Feral ou Super, la silhouette V3 correspondante peut être affichée. Les pointes, cornes, prolongements, organes et pièces originales des figurines **ne sont pas encore des sprites physiques 1:1**.

## 2. Spiked Tail — NECA/Kenner, source majeure de confusion

**NECA Series 16 (2016)** : [présentation constructeur](https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute). Cette série regroupe **Spiked Tail**, **Stalker** et **Ghost**, avec masques amovibles et accessoires propres aux figurines, en hommage aux designs Kenner de la décennie 1990.

**Description détaillée secondaire** : [OAFE, examen de la figurine Spiked Tail](https://www.oafe.net/yo/necapredkenst.php). L'appendice qui descend derrière le personnage **n'est pas décrit comme une queue biologique** : il s'agit de dreadlocks réunies en **énorme tresse** dont l'extrémité porte une **masse**. Les pointes crâniennes, la coiffure à masse, le biomask garni de pointes métalliques et l'appareillage bas du visage doivent être **des pièces indépendantes**. La source secondaire explique également l'armure de jambe mécanique : aucune **amputation chirurgicale** n'est établie par la seule forme de ces pistons.

**Plan de découpes** :
1. tête crânienne à pointes (silhouette de face, profil droit, profil gauche, arrière) ;
2. biomask et arêtes de masque (avec/sans masque) ;
3. respirateur bas du visage, sans supposer une mutilation ;
4. plusieurs segments de dreadlocks + **tresse commune** ;
5. masse à l'extrémité de la coiffure, attachée au bon dernier segment, **pas d'os de queue corporelle** ;
6. armures de jambe à pistons, séparées des membres biologiques ;
7. étude de peau/motif inspirée par l'aspect du jouet (UV 1:1 inconnus).

**Contrat d'animation** : pour permettre la grande tresse mobile et sa masse, prévoir des attaches `headBack → braidRoot → braidMid → braidEnd → maceTip`, occultations devant/derrière le torso/paquetage, événements de traînée et collisions décoratives. **Aucune arme active ou nouvelle hitbox n'est inventée** pour la masse tant qu'un moveset et une référence de combat ne sont pas produits.

## 3. Hornhead — comics *Predator: Life & Death* et NECA Series 18

[NECA Series 18 (29/10/2018)](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) annonce Hornhead avec un **masque amovible**, une **épée** et un **fourreau dorsal**. Il figure aux côtés de Broken Tusk et Machiko dans une série inspirée de Dark Horse. La source NECA confirme le **personnage**, pas une race de « Hornheads ».

**Arbitrage morphologique** : reproduire le **relief crânien spécifique** observé sur la sculpture en portant **deux états, masque porté et tête découverte**. Tant que la capture détaillée sans biomask n'est pas validée, ne pas affirmer que toutes les pointes visibles sont des excroissances organiques héréditaires.

**Sprites manquants** : tête/morphologie découverte, casque, épée, fourreau arrière, attaches au dos et occultations avec dreadlocks. L'outil de référence ne copie ni le crâne de Spiked Tail, ni les cornes d'un masque viking, ni une forme générée aléatoirement.

## 4. Alpha — le Premier Chasseur n'est pas une nouvelle sous-espèce

**Sources** : [reprise de l'annonce NECA Alpha 100th](https://www.avpgalaxy.net/2020/01/18/neca-officially-announces-the-ultimate-alpha-predator/) (secondaire, description constructeur citée) ; [IllFonic PHG patch 1.14](https://forum.predator.illfonic.com/t/patch-notes-1-14/12068) (classe Alpha officiellement disponible).

La figurine originale NECA porte une armure **d'aspect insectoïde**, en hommage au projet visuel abandonné du Predator de 1987 ; l'armure Amengi relève de son **équipement**, pas de la génétique des Hish/Yautja. La figure propose masque amovible, crochet, gantelets, **trois paires de mains**, wristblades, staff et shuriken.

**Sprites manquants** : biomask sculpté propre, plastron/exosquelette **porté**, lames osseuses, crochet, staff, shuriken, mains alternatives ; ne pas réemployer un biomask Feral et certifier la copie 1:1. Le rig `classic` V3 est le **proxy courant** dans notre jeu.

## 5. Feral — silhouette du film *Prey* et variantes de figurines

**Sources fabricant NECA** : [Ultimate Feral Predator](https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator) ; [Ultimate Camo Reveal](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive).

La **silhouette Feral film** a déjà son rig de base `feral` dans notre jeu, avec une approximation d'anatomie. NECA fournit mandibules et mains alternatives, lance-projectiles, lance rabattue/déployée, bouclier rabattable, biomask osseux. La version **Camo Reveal** propose notamment backpack magnétique, Wolf head/spine et accessoires. **Camo Reveal n'est pas une deuxième race** : c'est une apparence de camouflage du même Feral.

L'équipement PHG 3.00 avait déjà été recensé en [V184](customisation-yautja-v184-official-gaps.md), notamment l'arme à carreaux guidés et le bouclier à gauche. Les nouvelles références NECA sont **des objets du kit film/figurine**, à comparer au DLC sans copier les mêmes textures deux fois. Une variation du plastique translucide ne devient pas une mutation biologique.

## 6. Stalker, Ghost, Nightstorm, Clan Leader, Viper et Bionic

**Stalker** et **Ghost** sont déjà confirmés par la [Series 16 NECA](https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute). La qualité **phosphorescente** de Stalker est confirmée pour la figurine. [La revue spécialisée OAFE](https://www.oafe.net/yo/necapredkenstalk.php) relate son clan nocturne et ses munitions pliées ; ce **récit Kenner/NECA** n'est pas une règle générale sur l'évolution de tous les Yautja. Ne pas offrir une « race fantôme » sous prétexte du nom Ghost.

**Nightstorm**, **Hive Wars**, **Lava Planet** : [NECA Series 10](https://store.necaonline.com/blogs/news/174240327-closer-look-predators-series-10-action-figures) documente ces silhouettes Kenner différentes. Nightstorm doit être dessiné avec ses propres reliefs/armures ; un biome volcanique ou un maquillage doré ne prouve aucune lignée taxonomique. Chaque profil conserve une étiquette « individu de figurine Kenner ».

**Clan Leader** : les [tentacules de la figurine NECA](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader) sont des **attaches d'équipement** montables aux **épaules OU poignets**. La V183 gère déjà cette exclusivité. La V185 l'inscrit comme morphotype de référence, pas comme Yautja à tentacules biologiques.

**Viper**, [NECA Series 12](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12), est un individu du Serpent Clan, pas une espèce « Viper ». Ses gauntlets des deux bras étaient déjà dans le catalogue V182 : le filtre V185 les réutilise, **sans fiche ou sprite dupliqué**.

**Bionic**, [DLC Hunting Grounds sur Steam](https://store.steampowered.com/app/1996830/Predator_Hunting_Grounds__Bionic_Predator_DLC_Pack/), représente un **chasseur reconstruit** ; les pièces cybernétiques ne définissent pas une espèce. **Stone Heart** (*Concrete Jungle*) est un individu modifié par Borgia Industries, différent des reconstructions de membres Yautja traditionnelles. Les sept parties Stone Heart et les deux fiches Bionic étaient déjà recensées en V181/V182 et sont simplement retrouvées par le filtre morphologique.

## 7. Sélection dans le jeu : ce qui a été réellement codé

- **17 profils source-bound** dans `app/game/hunterMorphologyProfilesV185.ts` et [CSV des profils](customisation-yautja-v185-morphology-profiles.csv) : aucun profil n'est déclaré espèce nouvelle.
- **37 nouvelles fiches de parties** dans `app/game/hunterOfficialAdditionsV185.ts` : [delta sourcé](customisation-yautja-v185-morphology-parts.csv). Les profils correspondants couvrent Spiked Tail, Hornhead, Alpha, Feral, Stalker, Ghost, Nightstorm et Broken Tusk.
- **Sélection sous « Lignées, morphotypes et figurines NECA »** dans `HunterLookBasics.tsx`. Le profil modifie au besoin le **gabarit V3 déjà disponible** (`super` ou `feral`) et conserve l'ensemble du masque, armure, équipement, pigmentation, prothèses et apparence existants. Le crâne, la queue fictive, les cornes, plaques et tresses spécifiques ne sont PAS rendus sans leurs nouvelles planches.
- **Persistance V185** : champ optionnel `appearance.morphologyProfileIdV185`, contrôle de correspondance avec `bodyMorphId`. Les sauvegardes V1–V184 restent sans champ V185 ; un ID inconnu ou incompatible est rejeté.
- **Le joueur peut toujours changer manuellement de rig**. Si le gabarit choisi ne correspond plus au profil enregistré, le lien de référence morphologique est effacé pour éviter un intitulé de forme incohérent.
- **Filtre « Pièces du profil »** dans `HunterOfficialVariantArchiveV181.tsx` : sélection d'une figurine → ses pièces V185 ET celles déjà présentes V181–V184 (Viper, Stone Heart, Clan Leader, Feral, Bionic, etc.) sont retrouvées par des IDs historiques explicites, sans doublon. Les 17 profils possèdent tous au moins une entrée source compatible.
- **Statut d'art** `reference-only-no-certified-1to1-rig` pour tous les profils. Le rendu V3 est déclaré **proxy/approximation**, jamais un sprite NECA exact.

### Bilan V180–V185

Le manifeste principal atteint **399 références de pièces** sur **34 slots**, avec **61 URL sources** distinctes, dont **350 pièces en attente de sprite spécifique**, plus les 17 profils documentaires de morphologie. Il reste **21 modules anciens réutilisables**, **15 études de matériaux locaux** et **13 pigments simulés**. Les 17 profils n'entrent **pas** dans le compteur des 399 pièces : ce sont des choix de référence structurels.

Le backlog V180 de 540 unités et les lignes V185 se recoupent. Ne pas additionner artificiellement les chiffres de production pour annoncer un nombre de sprites achevés.

## 8. Registre artistique de fabrication et niveau de preuve

Chaque variante reçoit les tâches **tête ou pièce individuelle** × **face / profil gauche / profil droit / dos**, et seulement après : **pose de combat, masque porté / retiré, pivots, formes des armes et segments articulables, occlusion, VFX éventuels, test in-game, validation des références**. Lorsqu'une face n'a jamais été montrée dans le comics ou que l'art promotionnel ne fournit pas une vue arrière, classer cet angle « référence complémentaire à collecter » plutôt que l'inventer comme « reproduction 1:1 ».

**Pistes prioritaires par sculpture** :

| Priorité | Kit | Détail non négociable |
| --- | --- | --- |
| P0 | Spiked Tail | Crête crânienne, **tresse-masse** et respirateur, jamais queue corporelle |
| P0 | Hornhead | Crâne NECA masqué / découvert, épée et fourreau arrière |
| P0 | Alpha | Coque d'armure **Amengi externe**, biomask indépendant, armes osseuses |
| P0 | Feral | Crâne, mandibules, dreadlocks, biomask osseux, équipement film distinct du DLC |
| P1 | Stalker et Ghost | Phosphorescence seulement si source, masques et dreads exactes |
| P1 | Nightstorm et Kenner | Silhouette et armure de chaque sculpture, sans nouvelle race inventée |
| P1 | Clan Leader et Viper | Tentacules modulaires et deux gauntlets indépendants, déjà recensés |
| P1 | Bionic et Stone Heart | Prothèses de blessures vs augmentation Borgia, différences clairement identifiées |

### Statuts à ne jamais confondre

`source-verified` = référence sourcée ; `queued-art` = besoin artistique identifié ; `sprite-created` = PNG transparent réellement produit ; `runtime-integrated` = bon calque monté dans le rig ; `visual-approved-1to1` = fidélité des vues, couleurs et proportions vérifiée ; `gameplay-approved` = états, animations, hitboxes/VFX testés.

**En V185, seuls les deux premiers niveaux sont atteints pour les 37 nouvelles pièces**, et le sélecteur est connecté au gabarit V3 existant. Aucun PNG NECA exact n'a été fabriqué, aucune race officiellement nouvelle n'a été décrétée et aucune simulation générique de horns ou de tail n'est présentée comme un modèle source.

## 9. QA de sauvegardes, visuels et continuité

Les tests `tests/hunter-morphology-v185.test.mjs` couvrent 17 profils, 37 pièces, 399 lignes CSV, collisions des IDs, préservation des valeurs de tenues et des rigs, nettoyage des champs invalides, passage Feral → Alpha, source du masque, et lien stable des pièces existantes.

**Conserver la PR en brouillon** tant que GitHub Actions, typecheck, lint, intégration navigateur et contrôle visuel 1:1 ne sont pas validés. La documentation de fabrication et les sélecteurs fonctionnels ne suffisent pas à déclarer terminées les nouvelles morphologies de NECA.

## V186 — deux variantes distinctes et aperçu corporel facultatif

La [bible V186](customisation-yautja-v186-anatomie-qa.md) complète les **17 profils historiques V185** par Wasp (*Batman: Dead End*, fan-film repris en figurine NECA) et Armored Lost (configuration d'armure de la Lost Tribe, pas une race). Leurs [7 pièces documentaires](customisation-yautja-v186-new-parts.csv) portent le total à **406 fiches** ; les [19 profils](customisation-yautja-v185-morphology-profiles.csv) restent des références, pas des espèces nouvelles. Le [backlog de calques à quatre vues](customisation-yautja-v185-art-angle-backlog.csv) contient maintenant **260 tâches** non illustrées. La fonction `hunterRigBodyBuildV186.ts` rend optiquement visibles les quatre corpulences dans **la seule prévisualisation de personnalisation**, avec un bouton explicite activé par l'utilisateur et un avertissement de non-fidélité 1:1. Aucune hitbox ni animation source n'est modifiée.

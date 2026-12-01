# V209 — Prompts Codex manquants (générés)

> 1er décembre 2026. Fidélité 1:1 à la franchise pour ce qui est connu (films, Predator: Hunting Grounds, comics) ; créations du projet sinon, signalées. Négatif commun : *text, logo, watermark, UI, frame, cropped, extra limbs, blurry, cartoon, anime*.

## A. Décors V19 sans rendu natif (336 / 800)

Prompts complets (déjà rédigés dans le catalogue V19) : `art-source/v19-missing/PROMPTS_V209.json` — chemin source (`masterPath`, fond chroma) et chemin runtime pour chaque élément.

| Biome | Planète | Éléments | Exemples |
|---|---|---|---|
| volcano | Cinder-12 | 46 | statue renversée, veine de lave, évent de vapeur, fissure thermique, cendre à traces |
| swamp | Naraka-Delta | 49 | front de marée, vasière aspirante, évent de vase acide, traînée de mucus d’Hydre, vase noire |
| desert | Serekh-9 | 58 | chargement enseveli, pilier érodé, croûte prête à céder, cratère de percée, champ de verre tranchant |
| ocean | Pelagos-M | 61 | pilier corallien, module pressurisé renversé, crête de coquilles, ligne de vague scélérate, pylône électrique actif |
| fungal | Mycora-V | 62 | tronc de tour fongique, barricade de vesse-de-loup, réservoir de stérilisant, capsule de spores, collet mycélien |
| ruins | Acheron-Sigma | 60 | bouclier de sentinelle brisé, socle de console prismatique, émetteur gravitationnel, obélisque de champ nanite, projecteur de grille photonique |

## B. Cibles des 47 chasses terrestres (V208)

Sprite de combat 384 × 384 (bêtes : 512 × 320), poses : idle, charge, garde, danger, fuite, à terre. Chemin : `public/game/earth/hunts/<contrat>/<pose>.webp`.

| Contrat | Région | Cible | Prompt |
|---|---|---|---|
| T-CT-01A | Okavango | Lisle | *present-day human antagonist Lisle in Okavango, lisle à la lame. aucun éléphant ne doit tomber pendant la chasse., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-01C | Okavango | L’héritier de Lisle | *present-day human antagonist L’héritier de Lisle in Okavango, passe sous les drones et atteins le poste du baobab sans être filmé., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-02B | Sundarbans | Le dernier pilote | *present-day human antagonist Le dernier pilote in Sundarbans, à marée haute seulement. le pilote armé fuit vers la mer., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-02C | Sundarbans | Celle-des-Racines | *real-world Celle-des-Racines (Sundarbans), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-03C | Pantanal | L’héritier de Rourke | *present-day human antagonist L’héritier de Rourke in Pantanal, aucun nouveau feu. la chasse se fait sur les cendres, sans couvert., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-04A | Kimberley | Carver | *present-day human antagonist Carver in Kimberley, aucun tir pendant l’orage. un pilote désarmé ne se tue pas., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-04C | Kimberley | Le chef de la sécurité | *present-day human antagonist Le chef de la sécurité in Kimberley, aucune image ne doit rester : les serveurs tombent avant le chef., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-05A | Everglades | Wade Tolliver | *present-day human antagonist Wade Tolliver in Everglades, aucun témoin ; la panthère n’est pas touchée., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-05B | Everglades | La Reine du Canal | *real-world La Reine du Canal (Everglades), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-05C | Everglades | Le chef du gang des marais | *present-day human antagonist Le chef du gang des marais in Everglades, bordure urbaine sans témoin. chasse sur les toits., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-06A | Carpates | Anton Grell | *present-day human antagonist Anton Grell in Carpates, les loups libérés ; combat entre les lames de la scie., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-06B | Carpates | Brise-Hêtre | *real-world Brise-Hêtre (Carpates), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-06C | Carpates | Le chef braconnier | *present-day human antagonist Le chef braconnier in Carpates, ilie popa est épargné ou honoré., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-07A | Congo | Ossian Dray | *present-day human antagonist Ossian Dray in Congo, aucun groupe vaincu n’est frappé ; les porteurs sont épargnés., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-07B | Congo | Le léopard | *real-world Le léopard (Congo), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-07C | Congo | Le chef de la sécurité de la mine | *present-day human antagonist Le chef de la sécurité de la mine in Congo, aucune image envoyée. les robots de chantier ne sont pas des proies., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-08A | Bornéo | Harlan Vos | *present-day human antagonist Harlan Vos in Bornéo, ne jamais toucher le sol ; l’arbre est sauvé., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-08B | Bornéo | La panthère nébuleuse | *real-world La panthère nébuleuse (Bornéo), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-08C | Bornéo | L’héritier de Vos | *present-day human antagonist L’héritier de Vos in Bornéo, peu de couvert : l’alerte ne dépasse pas 2., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-09A | Nouvelle-Guinée | Bram Kessler | *present-day human antagonist Bram Kessler in Nouvelle-Guinée, aucun mineur désarmé n’est blessé ; kessler sans arme à distance., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-09B | Nouvelle-Guinée | Le chef des mercenaires | *present-day human antagonist Le chef des mercenaires in Nouvelle-Guinée, aucune lumière allumée : chasse au thermique., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-10A | Kamtchatka | Yuri Stavin | *present-day human antagonist Yuri Stavin in Kamtchatka, les geysers ne servent jamais contre un humain., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-10B | Kamtchatka | Vieux-Cendre | *real-world Vieux-Cendre (Kamtchatka), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-10C | Kamtchatka | Le chef des braconniers | *present-day human antagonist Le chef des braconniers in Kamtchatka, trouver le nouveau passage avant eux ; leurs combinaisons trompent le thermique., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-11A | Namib | Lucas Ferreira | *present-day human antagonist Lucas Ferreira in Namib, chasse à l’aube dans le brouillard ; aucun corps sur la plage., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-11B | Namib | Le Solitaire des Dunes | *real-world Le Solitaire des Dunes (Namib), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-11C | Namib | Le chef des pilleurs | *present-day human antagonist Le chef des pilleurs in Namib, combat dans un navire sans équipage., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-12A | Tibesti | Simon Arkell | *present-day human antagonist Simon Arkell in Tibesti, passagers désarmés épargnés ; duel du chef., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-12B | Tibesti | Le chef de l’escorte | *present-day human antagonist Le chef de l’escorte in Tibesti, combat pendant la tempête : visibilité nulle pour tous., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-12C | Tibesti | Le chef d’escorte des drones | *present-day human antagonist Le chef d’escorte des drones in Tibesti, arrêter le convoi sans détruire la cargaison qui prouve le trafic., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-13A | Gobi | Teodor Ilić | *present-day human antagonist Teodor Ilić in Gobi, à découvert de jour ; l’ours du gobi est évité., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-13B | Gobi | Le chef de meute | *present-day human antagonist Le chef de meute in Gobi, la meute encercle ; sans camouflage., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-13C | Gobi | Le chef de la sécurité de la centrale | *present-day human antagonist Le chef de la sécurité de la centrale in Gobi, nouveaux couverts, nouvelles caméras., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-14A | Alang | Dmitri Volkan | *present-day human antagonist Dmitri Volkan in Alang, aucun ouvrier blessé ; tuer volkan sans blesser l’otage., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-14B | Alang | Le chef des gardes | *present-day human antagonist Le chef des gardes in Alang, pas un pas sur la plage : trop d’ouvriers., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-14C | Alang | Le synthétique de W-Y | *present-day human antagonist Le synthétique de W-Y in Alang, récupérer un composant avant w-y., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-15A | Mustang | Jonas Weller | *present-day human antagonist Jonas Weller in Mustang, objets rendus intacts ; aucun tir dans les grottes peintes., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-15C | Mustang | Le chef des plongeurs pilleurs | *present-day human antagonist Le chef des plongeurs pilleurs in Mustang, combat sous l’eau., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-16A | Altiplano | Inés Valcárcel | *present-day human antagonist Inés Valcárcel in Altiplano, traverser le salar sans être vu., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-16B | Altiplano | Ombre-du-Salar | *real-world Ombre-du-Salar (Altiplano), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-16C | Altiplano | Le synthétique de sécurité W-Y | *present-day human antagonist Le synthétique de sécurité W-Y in Altiplano, aucun synthétique n’envoie d’image : détruire la tête., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-17A | Brooks Range | Abel Strand | *present-day human antagonist Abel Strand in Brooks Range, vaincre strand sans camouflage., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-17B | Brooks Range | Grand-Dos | *real-world Grand-Dos (Brooks Range), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-17C | Brooks Range | L’élève de Strand | *present-day human antagonist L’élève de Strand in Brooks Range, duel accepté., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-18A | Iakoutie | Pavel Orlov | *present-day human antagonist Pavel Orlov in Iakoutie, chasse d’hiver complète : surveille ta chaleur., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-18B | Iakoutie | Dent-de-Fer | *real-world Dent-de-Fer (Iakoutie), wild animal, accurate anatomy, {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| T-CT-18C | Iakoutie | Le chef des orpailleurs | *present-day human antagonist Le chef des orpailleurs in Iakoutie, permafrost fondu : attention aux pièges., {POSE}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |

## C. Sentinelles d'époque du Warp (V207)

| Scène | Sentinelle | Prompt |
|---|---|---|
| fjord | Guetteur au flambeau | *Viking-age Norse lookout, 841 AD, wool tunic, round shield, torch, patrolling, walking and alert poses, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| fortress | Garde de la porte | *Norse fortress gate guard, 9th century, spear and mail, patrolling, walking and alert poses, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| harbor | Vigie du quai | *1715 Caribbean harbour watchman, tricorn, musket, lantern, patrolling, walking and alert poses, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| plains | Trappeur | *1719 French fur trapper of the Great Plains (Prey, 2022), musket, fur coat, patrolling, walking and alert poses, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |
| greyback | Porteur de lanterne | *pirate lantern bearer in a 1715 cove (Predator 2 Greyback flintlock lore), cutlass, patrolling, walking and alert poses, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* |

## D. The PIT — Les Masques Brisés (20 combattants)

Création originale du projet (rivaux et héros Yautja). Profil droit (le combat de THE PIT est en vue latérale), animations idle, marche, garde, spéciaux, super, KO. Toile 256 × 384, sol 366.

| Combattant | Rôle | Rival | Prompt |
|---|---|---|---|
| Silex | Polyvalent à moyenne portée : estoc, tir ponctuel et récupération d’arme. | Le Porte-Masques | *original Yautja fighter Silex, polyvalent à moyenne portée : estoc, tir ponctuel et récupération d’arme. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Porte-Masques, rogue Yautja, darker trophies* |
| Cendre | Pression rapprochée et variations de rythme. | La Maîtresse des Cendres | *original Yautja fighter Cendre, pression rapprochée et variations de rythme. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *La Maîtresse des Cendres, rogue Yautja, darker trophies* |
| Brisecroc | Saisies, déplacement adverse et filet risqué. | Le Ravisseur | *original Yautja fighter Brisecroc, saisies, déplacement adverse et filet risqué. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Ravisseur, rogue Yautja, darker trophies* |
| Vigie | Contrôle de distance à l’arc au prix de l’immobilité. | La Traqueuse d’Échos | *original Yautja fighter Vigie, contrôle de distance à l’arc au prix de l’immobilité. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *La Traqueuse d’Échos, rogue Yautja, darker trophies* |
| Éclat | Trajectoires aller-retour et gestion d’une arme unique. | Le Collecteur | *original Yautja fighter Éclat, trajectoires aller-retour et gestion d’une arme unique. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Collecteur, rogue Yautja, darker trophies* |
| Rempart | Défense active et punition, vulnérable aux prises et aux bas. | La Garde d’Os | *original Yautja fighter Rempart, défense active et punition, vulnérable aux prises et aux bas. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *La Garde d’Os, rogue Yautja, darker trophies* |
| Suture | Lanceur à chargeur limité et interceptions précises. | Le Chasseur de Reliques | *original Yautja fighter Suture, lanceur à chargeur limité et interceptions précises. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Chasseur de Reliques, rogue Yautja, darker trophies* |
| Sillage | Mobilité et feinte de camouflage lisible. | Le Scelleur | *original Yautja fighter Sillage, mobilité et feinte de camouflage lisible. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Scelleur, rogue Yautja, darker trophies* |
| Balafre | Contre-attaque et lecture du rythme. | Le Juge Déchu | *original Yautja fighter Balafre, contre-attaque et lecture du rythme. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Juge Déchu, rogue Yautja, darker trophies* |
| Herse | Coups lourds engagés et contrôle du sol. | Le Premier Parjure | *original Yautja fighter Herse, coups lourds engagés et contrôle du sol. Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light* ; rival *Le Premier Parjure, rogue Yautja, darker trophies* |

## E. Effets de boss et d'ambiance des huit chasses

Planches d'effets 1024 × 256 (8 images), additifs sur fond noir. Chemin : `public/game/vfx/v209/<planete>/<effet>.webp`.

| Planète | Boss | Effets à produire |
|---|---|---|
| Oseris-IV | Commandante Vey | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Nivalis-K | Cryostalker Alpha | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Cinder-12 | Le Bad Blood | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Naraka-Delta | Hydre de vase | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Serekh-9 | Matriarche Sandmaw | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Pelagos-M | Léviathan abyssal | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Mycora-V | Cœur-Mère mycélien | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |
| Acheron-Sigma | Gardien d'obsidienne | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |

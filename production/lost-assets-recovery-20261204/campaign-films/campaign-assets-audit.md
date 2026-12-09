# Campagnes cinéma — audit des sources promises et perdues

**État du 4 décembre 2026. Base examinée : `c40bdb3f29091e286aed4bd9f493af529ef93307`.**

L’audit retrouve **84 fichiers graphiques encore utiles comme sources** : 28 SVG de Predator 2 et 56 PNG/SVG de Killer of Killers. Ils étaient présents dans une livraison antérieure et absents de l’archive suivante. La sélection conserve la dernière source identifiable de chaque sujet, avec provenance et empreintes. Les moteurs actuels restent V0.3 et V0.5.

Ces sources sont des dessins schématiques. Leur récupération à l’octet ne constitue pas une validation de fidélité visuelle au film. L’audit distingue les fichiers effectivement perdus, les dessins remplacés, les productions jamais livrées et les raccords de code manquants.

## 1. Livraisons réellement les plus récentes

| Campagne | Livraison retenue | Vérification des branches et sources | Conclusion |
| --- | --- | --- | --- |
| Predator (1987) | V0.3, PR #122 | Archive V0.3, import `318adcc…`, HEAD courant | Les sept PNG sont des captures du jeu procédural. Aucun lot natif de personnages perdu n’est établi. |
| Predator 2 | V0.3, PR #242 | Branche `dlc/predator-2-jungle-urbaine-v04`, tête `86d1dd7…`, trois archives V0.1 à V0.3 | Le nom de branche « v04 » n’atteste aucune livraison V0.4. V0.3 n’est pas cumulative pour ses images. |
| Jim Hopper | V0.5 | Archive complète ; branche `feature/hopper-1987-dlc` à `0a56eb5…` | La branche n’apporte pas de nouvelle production graphique. Les 96 éléments du plan restent prévus. |
| Prey | V0.6 enrichie par PR #244, 2 décembre | Tête `046b491…` : 173 fichiers, aucun absent au HEAD ; seul README diffère | La livraison moderne est déjà présente. Les anciens vecteurs ne doivent pas remplacer ses sprites récents. |
| Killer of Killers | V0.5, PR #245 | Tête `03046b6…`, toutes les éditions V0.1 à V0.5 comparées | Les 183 images de V0.5 sont toutes présentes. Une partie des anciennes études cumulatives a disparu du dernier paquet. |

Sources GitHub : [PR #122](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/122), [PR #242](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/242), [PR #244](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/244), [PR #245](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/245).

Les recherches de branches dédiées ont été paginées jusqu’à épuisement pour `prey`, `predator`, `hopper` et `killer`. Les résultats de comparaison des branches sont conservés dans `campaign-assets-audit.json` et `latest-branch-subtree-comparison.json`, avec les références GitHub épinglées.

## 2. Predator 2 : 28 fichiers omis, retrouvés

La conversation du **29 septembre 2026 à 18:39:51 UTC** annonce V0.2 avec 16 personnages et 12 armes/objets, explicitement sous forme de proxies originaux. À **19:54:01 UTC**, V0.3 ajoute 18 éléments de décor et annonce encore des sprites détaillés par personnage et état.

La comparaison des archives confirme cette différence : V0.2 contient 40 fichiers, dont 28 SVG dans `assets/sprites` et `assets/props`. V0.3 contient 32 fichiers, dont les 18 SVG `assets/environment`, mais aucun des 28 précédents. Aucun remplaçant plus récent de ces fichiers n’a été identifié dans la livraison dédiée.

### Personnages récupérés — 256 × 384, pose frontale fixe

`harrigan`, `danny`, `leona`, `jerry`, `keyes`, `willie`, `city-hunter`, `greyback`, `snake`, `scout`, `boar`, `stalker`, `warrior`, `shaman`, `lost`, `guardian`.

### Cartes d’objets récupérées — 320 × 128

`smart-disc`, `medikit`, `biomask`, `combistick`, `harrigan-shotgun`, `wrist-blades`, `net-gun`, `speargun`, `uv-lamp`, `nitrogen-projector`, `plasma-caster`, `flintlock-1715`.

Le ZIP V0.2 a pour SHA-256 `00a9ce19098b0c34321a628e96513d791dceba487c8ab65223bb0c5636f5dd9e` et pour blob Git `e421cf61a7a8170d21e32b66eac9b82838c9eb0b`. Chaque fichier restauré conserve exactement ses octets. Les dates internes des membres sont explicitement qualifiées de métadonnées ZIP sans fuseau.

**Raccord retenu après inspection :** une galerie de 46 sources dans le Codex, plus la carte correspondant réellement à l’arme sélectionnée dans le HUD. Les personnages et décors procéduraux de V0.3 sont conservés. Une première tentative de substitution faisait apparaître des pictogrammes de décor flottants et dégradait les silhouettes ; elle a été retirée avant livraison. Les cartes d’armes ne sont pas traitées comme des projectiles ou des armes détourées.

Sources et preuve : `dlc/predator-2-1990/recovered-art-v0.2.0/provenance.json` et ses 28 images ; tests et captures finaux décrits plus bas.

## 3. Killer of Killers : sélection sémantique des sources omises

Les dernières archives contiennent : V0.2, 116 fichiers graphiques ; V0.3, 277 ; V0.4, 318. V0.5 réorganise le contenu et conserve 183 images dans son inventaire physique. Le comptage inclut les différents formats d’un même dessin ; il ne signifie pas autant de sujets artistiques distincts.

Une comparaison par nom propose d’abord **139 fichiers** présents dans V0.4 mais absents sous le même nom en V0.5. Le contrôle complémentaire examine les SHA dans tous les 414 fichiers V0.5, les noms normalisés, les identités d’acteurs, l’inventaire d’équipement, les fonds et les événements. Aucun candidat n’a de SHA identique dans V0.5.

| Décision | Fichiers | Motif |
| --- | ---: | --- |
| Exclure `back_biter` | 2 | Remplacé par `support/backbiter` et ses feuilles natives. |
| Exclure anciennes interfaces/cartes de chapitre | 59 | Leur rôle est repris par les interfaces DOM, scènes et dossiers de V0.5. |
| Exclure sujets couverts par des fonds plus récents | 12 | Arène, pont du porte-avions, cryostase, pont japonais, palissade. Sélection prudente, sans prétendre une équivalence d’octets. |
| Exclure sujets couverts par des événements plus récents | 10 | Harpons, filet, chaîne, collier. Ces événements ne sont pas présentés comme de nouveaux sprites d’armes indépendantes. |
| Récupérer les dernières études sans successeur indépendant identifié | **56** | **28 sujets**, chacun en PNG et SVG, conservés pour consultation. |

### Les 28 sujets conservés

`arena_weaponrack`, `crop_circle`, `cyborg_lash`, `flak_battery`, `grendel_shock`, `hoverbike`, `japan_bamboo`, `japan_torii`, `kenji_katana`, `oni_combistick`, `oni_mine`, `samurai_armor`, `scout_ship`, `security_drone`, `tetrabrachial`, `torres_flintlock`, `trophy_totem`, `ursa_axe`, `ursa_shield`, `viking_longship`, `viking_shieldwall`, `warlord_boneaxe`, `warlord_spear`, `wildcat`, `wildcat_guns`, `yautja_banner`, `yautja_console`, `yautja_sentinel`.

Les hovercycles Homeworld plus récents ont été examinés comme faux doublons possibles : ce sont des adaptations du jeu, sans preuve qu’ils remplacent les objets filmiques KOK. Aucun successeur filmique du vaisseau/capsule de Torres n’a été établi dans cette comparaison.

Les PNG de 15 sujets partagent exactement le même pictogramme dans les 80 % supérieurs de l’image, avec un libellé différent : notamment Wildcat, vaisseau du Warlord et captif tétrabrachial. Ces fichiers existent bien, mais ne représentent pas un dessin individuel achevé de leur sujet. Leur remise en galerie ne remplace donc pas les avions, captifs ou véhicules procéduraux.

Le résumé de conversation retrouvé mentionne « 52 sprites d’armes ». Le paquet V0.5 ne confirme pas ce chiffre : ses documents annoncent **52 objectifs tactiques**, son inventaire contient 24 entrées d’équipement sans chemin d’image, et `ASSET_DATA` ne comporte aucun groupe d’armes. Cette affirmation historique ne sert pas de preuve de livraison.

### Raccords de rendu manquants corrigés avec les images V0.5

Les boss terrestres **Grendel, Oni, Back Biter et Warlord** utilisaient des rectangles alors que leurs sources existaient. Ils utilisent désormais les feuilles natives correspondantes. Les adversaires nommés protégés conservent leurs objets de combat et leurs règles ; représenter Kenji et Kiyoshi ne crée pas un second adversaire dans la simulation. Les ennemis génériques conservent leur rendu lorsqu’aucune identité visuelle correspondante n’est livrée.

Les feuilles principales font **1 152 × 192, six cellules de 192 × 192**. Les supports font **512 × 128, quatre cellules de 128 × 128**. Le rendu choisit repos, déplacement, attaque ou réaction selon l’état réel et respecte le mode de mouvement réduit. Le profil de Back Biter regarde le joueur, sans inverser les feuilles frontales des humains. Certaines feuilles de support « idle » et « walk » sont identiques dans les sources : leur raccord n’est pas annoncé comme une nouvelle animation artistique.

Les portraits fixes de **Naru, Harrigan et Dutch** sont employés dans les capsules existantes. Les fonds **Zoran Fortress, Japan Garden et Kawakami Day**, livrés mais ignorés par le sélecteur, sont raccordés aux thèmes correspondants ; les pièces de cryostase choisissent leur fond dédié. Les avions ne sont pas remplacés par des portraits de pilotes.

Sources : `dlc/killer-of-killers/recovered-art-through-v0.4.0/provenance.json`, `semantic-selection.json`, `kok-semantic-candidates.json` et les 56 images sélectionnées.

## 4. Productions prévues sans images dans les livraisons vérifiées

### Jim Hopper

La conversation du **29 septembre 2026 à 22:20:43 UTC** et `docs/ASSET_PLAN_1_TO_1.md` annoncent le plan V0.5 de **96 éléments**. Le manifeste les marque tous `planned-original-redraw`, avec `runtimePath: null` : 43 états de personnage, 20 props, 12 ensembles de fonds, 3 environnements, 1 état d’équipement, 7 éléments de décor, 3 calques d’environnement, 3 effets et 4 éléments d’interface.

Ce sont des travaux à produire, pas 96 fichiers perdus. Les 18 PNG du paquet sont des captures. Les 59 fichiers de la livraison réelle correspondent exactement à l’archive.

Les noms et personnalités de Mace, Rook, Sparrow, Wire et Doc sont explicitement reconstruits. Leur identité visuelle ne peut pas être certifiée « 1:1 au film ». Le plan ne donne aucune dimension native d’image ; toute dimension proposée pour une future production doit rester marquée comme choix nouveau. La liste complète des 96 IDs est conservée dans `campaign-assets-audit.json`.

### Predator (1987)

Le moteur V0.3 dessine l’équipe, le Jungle Hunter et les décors par code Canvas. Ses sept PNG sont des captures 1 280 × 720, pas des planches de personnages. L’archive présente 29 membres identiques au même chemin, une capture identique renommée pour corriger l’encodage du nom, et trois fichiers de maintenance déjà modifiés lors de PR #122 : README, vérificateur et sommes de contrôle. Aucun sprite natif perdu n’est déduit de ces quatre différences.

### Prey

La conversation du **2 décembre 2026 à 16:09:48 UTC** correspond à la livraison vérifiée PR #244 : 33 fichiers de sprites contenant 51 images, six séquences de quatre images, trois portraits, neuf accessoires et quinze décors pour 37 chapitres. Les ajouts récents — carreau du Feral, piège, cage, loge, tente et fleur — sont présents et raccordés dans la branche actuelle.

Une fidélité artistique plan par plan et un parcours intégral des chapitres restent des vérifications distinctes. Le fait que l’ancienne QA n’ait parcouru que les deux débuts ne prouve pas une perte de sprites.

## 5. Premier lot artistique traçable

`production-batch-candidates.json` prépare neuf demandes précises, sans génération ni approbation automatique : quatre personnages Predator 2 (Harrigan, Leona, Keyes, City Hunter masqué), quatre feuilles de repos détaillées KOK (Ursa, Grendel, Oni, Warlord) et l’état `jungle-hunter-idle` du plan Hopper.

Chaque entrée fournit la promesse datée, le fichier source local, son rôle réel, ses dimensions et orientation connues, le contrat runtime et les dimensions proposées lorsqu’elles ne figuraient pas dans la livraison. Les références canoniques viennent des pages studio [Predator](https://www.20thcenturystudios.com/movies/predator), [Predator 2](https://www.20thcenturystudios.com/movies/predator-2), [Killer of Killers](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) et de la [figure licenciée City Hunter](https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter).

Ces pages sont vérifiées ; aucun contrôle visuel image par image du film n’est revendiqué. Deux images directes de la galerie studio ont renvoyé une erreur de lecture. Les anciens croquis servent de contrat de cadrage, pas de référence canonique suffisante.

## 6. Vérification du raccord

Le banc `scripts/qa-film-visuals-20261204.mjs` ouvre les vrais lecteurs préparés avec la CSP desktop. Il clique les commandes réelles de lancement et de Codex, observe les `drawImage`, vérifie l’entrée clavier, le chargement des galeries et l’isolation de stockage/pause par propriétaire. Pour les salles avancées KOK, il utilise les points d’accès QA déjà présents : il s’agit d’un contrôle ciblé de rendu, pas d’une campagne intégralement jouée.

Le rapport final et les captures sont dans `browser-film-visuals-final/`. Il inclut aussi le raccord AVP réalisé en parallèle : les 68 études du Codex se chargent avec les contrôles réels. Les résultats des tests ciblés, de lint, des empreintes et de l’inspection visuelle sont consignés dans `film-visual-validation.json`.

Les sources des archives restent inchangées. Les adaptations n’existent que dans la préparation du runtime. Les overlays n’acceptent que des images, refusent les symlinks et refusent de remplacer un chemin déjà fourni par le runtime récent. Aucun installateur contenu dans les archives n’a été exécuté.

L’empreinte desktop couvre désormais les racines du catalogue et leurs overlays, les préparateurs et les deux adaptateurs visuels. Les fichiers préparés ignorés par Git ne peuvent plus masquer un changement de leurs sources à ce contrôle.

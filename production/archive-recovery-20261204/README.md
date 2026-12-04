# Derniers packs extraits — 4 décembre 2026

Quatre packs d'archives et la suite Git LOT08 sont raccordés à la bibliothèque visuelle existante du jeu,
accessible dans **Menu → Archives → Sprites**. Les boutons « Customisation »,
« Homeworld », « Galerie des trophées » et « The PIT » ouvrent directement
leur sélection. Les filtres, fiches, provenance et liens vers les PNG originaux
fonctionnent avec le registre existant. Le lecteur du **Serment des Trois
Cendres** reçoit également sa dernière livraison complète.

| Source retenue | PNG importés | Choix de version |
| --- | ---: | --- |
| `YAUTJA_CUSTOMISATION_LOT07_20261204.zip` | 88 | Sélection de travail du dernier lot cumulatif complet contrôlé ; 26 reprises non retenues sont exclues. |
| PR257, commit `e814f6f` — suite LOT08 | 5 | Cinq sources nouvelles déjà publiées sur GitHub, raccordées à la galerie ; aucun ZIP supplémentaire ni fusion de gameplay. |
| `YAUTJA_HOMEWORLD_233_SPRITES_20261103.zip` | 150 | 50 pièces de marché, 50 de montures et 50 de chenils ; les 83 sources précédentes sont déjà présentes dans Git. |
| `Yautja_Galerie_Trophees_128_Sprites_Independants_V1.zip` | 128 | Petits décors et supports statiques, conservés à leur définition native ; aucune collection ou acquisition de trophée créée. |
| `THE_PIT_REFERENCES_12_SPRITES_V1.zip` | 12 | Dix PNG absents et deux déjà présents comme sources, désormais consultables ; aucune nouvelle identité jouable ajoutée. |

La bibliothèque récupérée compte **383 fiches** : les 378 du lot initial et
cinq sources LOT08 supplémentaires. Les 238 PNG Customisation/Homeworld
totalisent **386 912 149 octets** ; les 128 PNG de la galerie des trophées
ajoutent **1 587 595 octets**. Ils sont conservés sans édition dans
`public/game/imports/archive-recovery-20261204/`. Les douze références PIT
sont servies sous `public/game/dlc/the-pit/reference-packs/v1/PNG/`.
Les deux PNG PIT déjà présents réutilisent les mêmes blobs Git ; dix nouvelles
empreintes sont ajoutées pour ce pack. Les six personnages du second lot PIT
étaient déjà identiques et raccordés au registre existant.

Chaque pack possède son reçu de provenance : [Customisation lot 07](customisation-lot07.json),
[Homeworld](homeworld-batch50.json), [galerie des trophées](trophy-gallery.json)
et [références PIT](../../dlc/the-pit/reference-packs/source-map.json).
Le choix, les exclusions et les limitations fournies restent consultables.

La [suite LOT08 de la PR257](customisation-pr257.json) conserve ses cinq PNG
dans leurs chemins `public/assets/` déjà publiés, pour **6 939 935 octets**.
Le filtre « Customisation · LOT08 · 5 sources » expose le fléau Warrior,
la moitié à lame du combistick Feral, la main City corrigée, l'étude Greyback
et le gabarit Super habillé. Les 88 sélections LOT07 restent identiques.
L'ancienne main City à six doigts n'était pas présente dans cette galerie.
Les détails et qualifications se trouvent dans la
[note de continuation](../../dlc/CONTINUATION_20261204.md).

Le lot 07 apporte **86 équipements ou états et 2 études de corps équipées**.
Le choix explicite de la meilleure version de travail prime sur le numéro de
révision : l’essai Feral main A R2 reste exclu, tandis que R3 devient la version
retenue selon la comparaison documentée du lot 06, conservée dans le lot 07.
Les études de corps restent classées en références et ne terminent aucun des
17 gabarits neutres. Les 150 objets Homeworld restent des décors indépendants.

### Reprise du lot 05 vers le lot 07

La livraison complète du **4 décembre à 15:12, Europe/Paris**, est figée pour
cette reprise : **294 257 702 octets**, SHA-256
`fa12248bf8d36baf07c056ee1d64f3f77908a98bfbc67b88a833d65977d032eb`.
Son empreinte correspond à la notice livrée ; les **382 membres** passent le
contrôle CRC et les **114 PNG** correspondent tous au manifeste par SHA-256.
Le lot 06 est inclus dans ce cumul. La copie complète locale était disponible
au contrôle ; aucune identité Library non retournée par l’outil n’est inventée.

**65 sélections précédentes gardent leurs octets et URL**, et **23 PNG retenus**
sont ajoutés : 22 composants/états nouveaux et la main Feral A R3. La seule
copie R1 devenue obsolète, non suivie et sans référence runtime, est exclue du
nouvel envoi. Ses octets restent dans les archives originales et son ancien
[reçu lot 05](customisation-lot05.json) demeure une preuve historique.
L’importeur refuse les copies publiques de versions exclues au lieu de les
effacer automatiquement ou de les compter comme courantes.

Le filtre `archive-customisation-lot05-20261204` et le répertoire public
`customisation-lot05` restent stables pour conserver les liens existants.
Le libellé visible **« Customisation · sélection lot 07 »**, le nom de
l’archive et la provenance correspondent à la sélection actuelle.
Le [contrôle de reprise](customisation-lot07-qa.json) consigne les vérifications
et les limites, séparément des résultats historiques du lot 05.

## Raccord et état réel

- `app/game/data/archiveRecoveredSprites20261204.json` décrit les 238 sources
  légères chargées par `recentSpriteLibraryV85.ts` et `recentSpriteCodexV85.ts`.
- `app/game/data/archiveRecoveredCustomisationPr257.json` ajoute les cinq
  références de la livraison Git LOT08 sans charger son code de gameplay.
- Le panneau `RecentSpriteLibraryV85.tsx` affiche les deux packs, la sélection
  courante, les groupes, les dimensions et le PNG original à sa proportion native.
- Le registre réserve ces fichiers à `source-library-review` : aucune
  attribution d’objet, modification de sauvegarde, substitution de corps animé,
  validation artistique humaine ou attache au rig n’est déduite de l’import.
- Les décors Homeworld sont consultables pour préparation et revue ; leur
  placement physique, leurs collisions et l’échelle dans chaque scène restent
  distincts de ce raccord documentaire et visuel.

Les manifestes préservent les limitations du producteur : études générées
non certifiées 1:1 pour les pièces, adaptations originales pour les constructions
Homeworld. Les chemins locaux de génération et les galeries HTML embarquant une
seconde copie des images ne sont pas repris.

Les supports de trophées mesurent seulement 27–212 pixels de large et
32–195 pixels de haut. Les modèles de porte ouverte et fermée ne sont pas
déclarés comme les images d’une animation. Les douze concepts PIT restent
des poses de référence indépendantes : leur présence dans cette galerie
n’insère ni combattant, ni animation, ni hitbox dans un duel.

## Le Serment des Trois Cendres

La version 3 de l’archive DLC comporte 263 fichiers : **116 identiques** à la
base, **32 mis à jour** et **115 ajoutés**. Les changements de code ont été
comparés avant remplacement : examen du biomask, trois choix de geste
persistés, objets et portraits complémentaires. Aucun fichier propre au
lecteur précédent n’est supprimé. Le composant hôte, la clé de sauvegarde V1
et les messages de chapitre/verdict restent inchangés.

Le dernier pack Sprites fournit **318 PNG sources** dans
`art-source/archive-recovery-20261204/serment-des-trois-cendres/`.
Le manifeste relie chaque source au WebP utilisé, et les poses d’acteur à leur
cellule d’atlas. Les 242 fichiers `Jeu/` identiques au dernier DLC sont réutilisés,
sans seconde copie. [Reçu complet](serment-des-trois-cendres.json) ·
[Note de campagne et recette](../../docs/campagne/LE_SERMENT_ARCHIVES_20261204.md).

## Inventaire et méthode de comparaison

Le [registre des familles](archive-family-coverage.json) détaille les versions
retenues, la méthode de vérification et les limites. **281 métadonnées d’archives
ont été repérées ; cela ne signifie pas que 281 archives ont été décompressées.**
Dans ce sous-inventaire, les membres de **24 archives, soit 2 777 fichiers**, ont
été comparés aux empreintes Git. Les comparaisons des deux RAR Badlands,
du pack PIT 18 et des deux packs de références PIT sont consignées séparément
par leurs tâches d’intégration.

Les empreintes de blob Git permettent de retrouver un fichier même s’il a été
renommé. Pour les gros packs déjà importés, les reçus de production, les SHA
existants et les chemins référencés dans l’arbre Git sont contrôlés avant de
décider d’un nouveau téléchargement. Les exports de conception reproductibles
sont régénérés depuis le code courant pour éviter de remplacer des corrections
plus récentes par un ancien ZIP. Ces preuves sont distinguées dans les reçus.

| Famille | Dernière livraison examinée et décision |
| --- | --- |
| Films Predator, AVP, AVPR, Prey, Badlands, Hopper, Predator 2 et Killer of Killers | Dernières archives comparées ; rapprochement et raccord détaillés par les sources sous `dlc/`. Les lecteurs et passerelles plus récents du dépôt sont conservés. |
| Badlands RAR V14 et lot 14 | 178/178 et 19/19 membres identiques à des blobs déjà présents ; aucune réimportation. |
| Clans et lignées V5 | 190 + 190 PNG déjà référencés, tous leurs chemins présents dans HEAD. Les lots individuels de 19 ne sont pas ajoutés une seconde fois. |
| Gardes, rangs, cours, cavaliers et productions V6 | Les chemins des packs existants du registre, y compris les versions ultérieures V6.6–V6.15, sont présents. Les anciennes itérations ne prennent pas la place de leurs versions préférées. |
| PNJ Homeworld V84 | Les 640 chemins natifs du manifeste sont présents dans l’arbre Git. |
| PHG | Les 78 textures sont référencées ; les neuf images du pack V133 sont identiques à HEAD. Les registres ultérieurs jusqu’à V141 sont conservés. |
| Guerres de clans V120 | Les 1 200 lignes et 44 colonnes du CSV régénéré sont identiques après lecture : [comparaison](clan-v120-comparison.json). |
| Guerres de clans V127 | Les 6 000 identifiants sont présents. Terre et audit sont identiques ; les corrections ultérieures de climat et de profils restent en place : [comparaison](clan-v127-comparison.json). |
| Guerres de clans V129 | Les 27 fichiers de données régénérés sont identiques octet par octet ; 24 missions et 72 étapes déjà décrites dans le code : [comparaison](clan-v129-comparison.json). |
| Compagnons — 39 brouillons | Les 39 PNG sont déjà dans Git. Leurs limites artistiques et les acteurs plus récents sont conservés. |
| Warp Universe — lot 06 | Les 13 SHA de blobs du reçu correspondent à HEAD. Trois sources de module ont déjà un raccord ultérieur ; les portraits ne constituent pas une campagne Predators 2010 livrée. |
| Planètes et tribus | Le registre V37 référence 119 images V2, 45 V3 et 40 V4 ; les 204 images et 204 vignettes existent dans Git. V5 est un dossier de préparation. |
| Xeno Prime | Les sources V2.3 du 6 novembre, 150 sprites et six fonds, sont plus récentes que les anciennes archives de septembre. Leur état documentaire et les travaux de gameplay ouverts restent distincts. |
| Nurserie | Les atlas, orientations, pivots, clips et suivis V47/V71/V172 actuels sont conservés ; l’ancien pack V2 ne les remplace pas. |
| PIT — bibles, finishers et catalogue d’animations | Archives de tableaux, prompts et plans de production, sans nouveaux clips natifs livrés. Bible du 27 novembre et systèmes V80/V93/V112 actuels conservés ; tous les anciens concepts ne sont pas déclarés réalisés. |
| Bible Concepts du 3 décembre | Trente entrées rapprochées : 18 documents déjà présents, dont sept plus récents conservés, outils antérieurs remplacés et emballages historiques écartés. [Index](../../docs/bible/README.md) · [reçu](bible-concepts.json). |
| Hive Warriors | Le paquet cible explicitement un autre dépôt ; il n’est pas appliqué à La Longue Chasse. |

Le [contrôle des packs du registre](existing-runtime-pack-coverage.json) conserve
les nombres de chemins vérifiés et les SHA d’archives déjà déclarés. Cette
méthode n’est pas une nouvelle vérification pixel à pixel de chaque ancien lot.
Le lot indépendant **100 humains / 200 images, version 2.0**, est désormais
raccordé à la rubrique existante des fiches de conception du panneau du clan.
La comparaison des 452 membres de l’archive confirme **180 PNG nouveaux et
20 PNG identiques à des sources déjà présentes**, tous servis dans leur format
natif. Les 100 biographies, portraits et vues en pied restent des références
statiques de conception ; cet import ne produit pas de corps animés ou de
nouveaux PNJ jouables. Le pack V6.1 des 22 humains acceptés au clan est une
famille distincte, déjà conservée dans son registre.

La [provenance des 452 membres](human-concepts.json) et la
[notice des sources humaines](../../art-source/human-concepts/v2.0/README.md)
documentent les empreintes, les 251 fichiers de métadonnées conservés et
l’exclusion du HTML embarquant la galerie. **Quatre tests dédiés et six
vérifications navigateur passent**, sans erreur JavaScript ou HTTP, avec le
vrai panneau du clan, ses images et la politique CSP de l’application PC :
[rapport et captures](human-concepts-browser/report.json). Ce raccord est
indépendant des 383 fiches de la bibliothèque décrites plus haut.

## Vérification

**Quatorze tests de bibliothèque passent** : sélection, exclusions, empreintes
des fichiers servis, dimensions, groupes, registre/codex et impossibilité
d’utiliser les sources comme corps de PNJ. La reprise vérifie également
les 65 sélections conservées, les 23 ajouts et l’absence de la copie R1 obsolète.
Les cinq tests de la suite Git LOT08 vérifient sa provenance, ses identités,
les octets publiés et la conservation des 88 sélections LOT07.
**Sept tests du Serment avaient passé la recette précédente**,
dont deux scénarios de compatibilité des sauvegardes exécutés dans Chromium.

La recette de galerie utilise le vrai composant React, ses registres et les
PNG publics dans un serveur local isolé. **Seize contrôles passent sans erreur
JavaScript ni HTTP** : quatre raccourcis, images natives visibles, groupes,
pagination, recherche, réinitialisation, fermeture, sélection Feral R3 et
décodage des 23 nouveaux PNG aux dimensions natives. Les nouvelles captures
Feral R3 et Snake ont été ouvertes. Les quatre contrôles supplémentaires LOT08
vérifient le filtre des cinq sources, leurs dimensions natives, la main City R2,
la provenance Git et le classement des deux études de corps. Les captures
LOT08 et City ont été inspectées. Cette recette ne parcourt pas le menu du
jeu complet et ne certifie pas la fidélité artistique ou le calage au rig.
[Résultats lot 07 et portée](customisation-lot07-qa.json).
[Résultats actuels LOT08 et conservation du lot 07](customisation-pr257-qa.json).
Les anciens résultats TypeScript, ESLint et galerie restent consignés dans
le [reçu historique](qa-summary.json), sans leur attribuer les nouveaux fichiers.

```bash
node --experimental-strip-types --test tests/archive-recovery-20261204.test.mjs tests/customisation-git-continuation-20261204.test.mjs
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node scripts/qa-archive-recovery-gallery-20261204.mjs
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node --test tests/trois-cendres-campaign.test.mjs tests/trois-cendres-contracts.test.mjs tests/trois-cendres-archive-recovery-20261204.test.mjs
```

Le runner écrit son bundle temporaire, son résultat et ses captures sous
`outputs/archive-recovery-gallery-20261204/`, dossier ignoré par Git. Un chemin
de sortie peut être fourni comme premier argument. Le script est conservé ;
les bundles et captures de contrôle ne sont pas ajoutés au dépôt.

L’import peut être reproduit, à partir des deux archives originales, avec :

```bash
python3 production/archive-recovery-20261204/import-selected-assets.py --archives-dir /chemin/vers/les/archives
python3 production/archive-recovery-20261204/import-trophy-gallery.py /chemin/vers/Yautja_Galerie_Trophees_128_Sprites_Independants_V1.zip
python3 production/archive-recovery-20261204/import-trois-cendres.py --archives-dir /chemin/vers/les/archives
```

L’importeur sélectionne les entrées de manifeste, vérifie chaque SHA-256 et
refuse de remplacer un fichier portant déjà des octets différents. Il n’exécute
aucun script provenant des archives. Les archives ZIP et leurs anciennes
versions ne sont pas ajoutées au dépôt.

Le petit fichier `serment-baseline-tree.json` conserve les 148 empreintes
du lecteur antérieur ; l’importeur du Serment l’utilise par défaut pour
reconnaître les fichiers remplacés et refuser un écrasement de modifications
locales plus récentes. Un autre arbre peut être fourni explicitement avec
`--baseline-tree` après revue.

# SPEE V10.4 — Écarts 3D et pistes de réutilisation

**Décision de préparation.** Commencer par vérifier les ressources déjà identifiées à Verdant, les ancrages de l’appareil personnel et les pièces de la tenue du chasseur. Les trois familles ne demandent pas le même travail. Verdant possède des maillages dont les fichiers ont été contrôlés. Le plan du vaisseau fournit des dimensions en unités SVG. Les représentations 2D du chasseur servent à vérifier son identité et ses variantes. La profondeur, les articulations et les dégagements en 3D restent à établir.

Ce bilan rapproche des registres, des sources de conception et du suivi natif. Il ne valide aucun rendu SPEE. Les numéros **M3D** de [modeles.csv](modeles.csv) désignent des travaux proposés. Plusieurs travaux peuvent porter sur un même objet. Ils ne mesurent ni le nombre de fichiers manquants ni la progression du jeu. Les conditions de production figurent dans [SPEE_Production_Modeles_V107.md](SPEE_Production_Modeles_V107.md).

## 1. Périmètre et méthode

La comparaison utilise les fichiers du jeu à la révision [7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26), les liens documentaires de [Base 77621eb9](https://github.com/darknigthmare/Yautja_Base/tree/77621eb9bcbe4db638edba7af91d1156cb71c1f1) examinés dans [V10.5](SPEE_Correspondances_Base_V105.md), et les priorités consolidées de V10.0. Les révisions historiques `d9d23e0e` et `32018b8d` restent celles du dossier de départ. Sur le jeu, les textes du plan V21, des deux notes de livraison V21/V22, des quatre registres d’archipel, de monde vivant, de souterrains et de compagnons, et du manifeste des modèles étaient identiques aux deux révisions comparées. Ce contrôle ne s’étend pas à l’ensemble du dépôt. La validation de Base reste ouverte selon [G00](SPEE_G00.md).

| Constat | Portée de la preuve | Décision |
|---|---|---|
| Fichier nommé dans un manifeste | Chemin attendu, taille et empreinte éventuellement déclarées | Rapprocher les octets et les dépendances, décoder, contrôler le droit d’usage |
| Modèle affecté à un autre identifiant | Association existante dans le registre | Examiner anatomie, locomotion et volumes. Conserver l’identité de chaque espèce |
| Aucune affectation dans un registre précis | Écart local de couverture | Rechercher une autre source, un générateur, un modèle partagé ou une archive |
| Dessin, sprite, plan ou pivot 2D | Référence de vue, d’identité ou d’implantation | Conserver l’original. Demander les vues, mesures et faces cachées manquantes |
| Géométrie présente et incompatible | Écart établi par un essai à joindre | Adapter uniquement le composant en cause, puis rejouer les essais |
| Recherche bornée et documentée sans solution exploitable | Manque confirmé sur la révision et le périmètre recherchés | Ouvrir une création pour un élément original ou un contenu fourni et autorisé. Sinon maintenir le blocage |

La clé de comparaison comprend domaine, ID local, continuité, variante fonctionnelle, morphologie, vue, composant et révision. Conserver les liens multiples vers Base, les empreintes des fichiers et les autorisations séparément. Les couleurs, poses et changements de caméra ne créent aucune instance. Une archive inaccessible, un pointeur LFS ou une licence inconnue laisse l’élément à vérifier.

## 2. Ce que le suivi natif établit

Sources du jeu — [PROGRESSION.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/progression-20261214/PROGRESSION.xlsx), [Bible de campagne](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/campagne/BIBLE_DE_CAMPAGNE.md), quatrième passe R4 et volet des planètes vivantes. Les références historiques des feuilles restent attachées à leurs propres révisions.

| Feuille et lignes | Information utilisable | Limite pour SPEE |
|---|---|---|
| Personnalisation 5–12 | Six options corporelles `classic`, `young`, `huntress`, `super`, `elder`, `feral` et deux options de tête `reference`, `legacy-clan` | `super` ne certifie pas un Berserker PHG. La tête de clan est originale. Aucune compatibilité 3D croisée acquise |
| Voyages 6 et 47 | SYS02-R1-QA-002 exige le désamarrage avant départ. SYS02-R1-QA-043 sépare la présence du pilote entre mission et conseil | Deux scénarios ouverts. Distinguer appareil amarré, Clan Ship et pilote |
| Mobilité 5–7 | SYS02-R5-01 à 03 relient identités, manifeste, arrimage et chemin chargé | Mesurer le passage de la charge avec le porteur, puis le repli en cas de refus |
| Perchoirs 5–8 | Château d’eau, grue, mirador, panneau. Le mirador présente 4 m de hauteur dans l’essai relevé | Références de contrôle des appuis. Ne pas déplacer ces objets à Verdant ni déduire une altitude de branche |
| Animations 5–14 | Deux montures, cinq mouvements par monture et relevés de contacts par pose | Rapprocher les contacts des nouveaux squelettes. Les échelles de dessin et cadences ne fixent pas la taille ou le temps de simulation 3D |
| Fidélité artistique 5–7 | Les images d’abordage ont des bornes alpha et un pivot déclaré, avec relecture en scène attendue | Ne pas convertir ces coordonnées d’image en points d’attache métriques |

**Correction nécessaire pour D01.** La Bible distingue les huit espaces du vaisseau personnel des règles du Clan Ship. Le raccourci « Clan Ship V21/V22 » de V10.0 désigne ici une référence de parcours à clarifier. Préserver les deux identités. Identifier l’appareil effectivement pilotable, son propriétaire et la liaison d’amarrage avant de fixer la coque de l’aller-retour. Aucune équivalence automatique avec une fiche AVP, Apex ou un appareil de film.

## 3. Modèles des Isles et risques de double comptage

Le [manifeste des modèles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/public/game/isles/models/manifest.json) déclare **36 GLB pour 30 valeurs distinctes de champ id**, totalisant **24 362 708 octets déclarés**. Six fichiers de course reprennent l’ID d’un personnage. Un total de fichiers téléchargés ne permet pas de déduire la mémoire graphique. Les déclarations de provenance renvoient à trois répertoires `art-source/isles-meshy-20261128`, suffixés respectivement sans lettre, `b` et `c`.

| Famille | Fichiers / ID | Candidats relevés | Vérification avant réemploi |
|---|---|---|---|
| Humains | 13 / 7 | `archeologue`, `braconnier`, `unite-tactique`, `fermier`, `bucheron`, `biker`, `detenu` | Pour les six paires, comparer squelette, pose de repos, noms des articulations et racine du clip de course. Aucune entrée `archeologue-course.glb` dans ce manifeste |
| Faune | 10 / 10 | `ours-brun`, `loup`, `chien`, `cerf`, `sanglier`, `jaguar`, `lion`, `buffle`, `crocodile`, `requin` | Vérifier les volumes, appuis et séquences réelles. Un maillage statique peut demander un squelette et des clips |
| Transports | 12 / 12 | `metro`, `train`, `train-fret`, `bus`, `camion`, `pickup`, `ferry`, `bateau`, `avion`, `avion-brousse`, `helicoptere`, `telepherique` | Sur les quinze clés de transports, `cargo`, `barge` et `motoneige` n’ont pas d’ID homonyme ici. Vérifier les associations natives |
| Architecture | 1 / 1 | `autel` | Candidat pour 9.1. Vérifier le raccord au stamp `pyramid`, la base, les accès et la collision |

Le sous-ensemble à inspecter d’abord pour Verdant réunit les fichiers de l’autel, du jaguar, du sanglier, du crocodile, du pickup, du bateau, de l’avion de brousse, de l’archéologue et les deux fichiers du braconnier. Ces **10 fichiers et 9 ID** représentent **7 553 196 octets déclarés**. Ce choix sert à examiner des réemplois. Leur présence simultanée dans la scène n’est pas requise.

### Écarts confirmés dans les fichiers lus

L’[inventaire physique V10.3](SPEE_Inventaire_Physique_V103.md) et les [compteurs par fichier](preuves_assets.csv) confirment les 36 exports et permettent de préciser les besoins.

- Les treize GLB humains contiennent chacun un habillage de squelette et un clip. Les six fichiers de course contiennent chacun 288 triangles et aucune image intégrée ou référencée. Contrôler leur emploi comme source d’animation avec la bonne géométrie.
- L’archéologue possède une source de course sous `art-source/isles-meshy-20261128/20261128_121354_archeologue_01a22213/running_armature_glb.glb`. Vérifier sa compatibilité avant de commander un mouvement supplémentaire.
- Les vingt-trois autres exports ne contiennent ni habillage de squelette ni clip. Le jaguar (8 205 triangles), le sanglier (7 955) et le crocodile (8 309) sont des candidats géométriques. Pour chacun, rechercher le mouvement externe ou procédural avant de prévoir un squelette et des clips.
- Le registre de rendu `islesModelsV1.json` comporte 32 clés. Les variantes `helicoptere-militaire` et `helicoptere-argos` réemploient le fichier de l’hélicoptère avec une teinte et un kit. Préserver leurs clés sans compter de nouvelle coque.

### Couverture de la faune

Jointure des clés de `species` avec `speciesModels.models` dans [islesLivingWorldV1.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesLivingWorldV1.json). Les 77 clés se répartissent en 9 renvois homonymes, 35 renvois à une autre clé et 33 sans affectation explicite. Les 44 affectations utilisent dix modèles. Le modèle `chien` est commun à deux clés qualifiées.

| Modèle du registre | Clés renvoyées vers un autre nom | Contrôle déterminant |
|---|---|---|
| ours-brun | ours-polaire, mutant | Silhouette et proportions propres à chaque variante |
| loup | loup-arctique, coyote, hyene | Dos, hauteur d’épaule et allure |
| chien | chien-errant, chien-de-garde | Compatibilité des rôles et gabarits |
| cerf | cerf-des-landes, antilope, mouflon, chevre, chevre-sauvage, elan, renne, poney-des-landes, zebre, cheval-sauvage | Distinguer les équidés, le port de tête, les bois et les appuis |
| sanglier | mouton, phacochere, tapir | Museau, masse, membres et marche |
| jaguar | puma, guepard, panthere, lynx | Longueur des membres, queue et course |
| lion | fauve-du-zoo | Identifier l’animal avant de choisir une variante |
| buffle | rhinoceros, morse, vache, gnou | Revoir en priorité le morse amphibie et le rhinocéros |
| crocodile | alligator, anaconda, python, crocodile-marin | Tester les serpents sans membres et le contact continu au sol ou dans l’eau |
| requin | barracuda, dauphin | Vérifier la silhouette et le plan de battement de la queue |

Les **33 clés sans lien** restent à rapprocher du rendu réel. Le regroupement suivant organise le travail par mouvement à vérifier.

- Vol, perche ou nage de surface — `aigle`, `oiseau-de-mer`, `corbeau`, `vautour`, `perroquet`, `heron`, `pigeon`, `mouette`, `harpie`, `canard`, `flamant`, `pelican`, `macareux`, `chouette`, `toucan`, `chauve-souris`. Distinguer les membranes des ailes à plumes.
- Nage, rive ou fond — `phoque`, `tortue`, `raie`, `ragondin`, `crabe`.
- Reptation et petits appuis — `serpent-a-sonnette`, `vipere`, `salamandre`, `iguane`.
- Course, saut ou grimpe — `singe`, `rat`, `renard-arctique`, `chat`, `ecureuil`, `lapin`, `tatou`, `renard`.

**Verdant seul.** Sur dix clés, trois ont un modèle homonyme (`jaguar`, `sanglier`, `crocodile`), deux utilisent une substitution (`anaconda` vers `crocodile`, `tapir` vers `sanglier`) et cinq restent à résoudre (`singe`, `perroquet`, `harpie`, `toucan`, `chauve-souris`). Pour une observation P0, préférer un modèle identifié et contrôlé. Maintenir les autres écarts ouverts, sans changement de statistiques ni apparition arbitraire.

## 4. Terrain et décors de Verdant

Sources — [plan V3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesArchipelagoV1.json), registre du monde vivant et [réseaux V2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesSouterrainsV2.json). Les coordonnées ci-dessous reproduisent le champ `at` brut. Aucun angle n’est déclaré sur ces huit entrées. Ne pas choisir un cap par défaut lors de la validation.

| Zone | at brut | Stamp | Élément à contrôler ou à compléter |
|---|---|---|---|
| 9.1 L’autel yautja | 8.013 / 10.804 | pyramid | Correspondance avec `autel`, socle, dégagement |
| 9.2 Les chutes et le repaire | 7.187 / 10.594 | camp | Accès au camp, raccord du sol humide et des chutes |
| 9.3 Le fleuve | 7.632 / 10.555 | none | Berges, profondeur, gué et raccord d’eau selon le tracé |
| 9.4 Camp des braconniers | 7.694 / 10.883 | camp | Volume du camp distinct de 9.2, accès et accessoires |
| 9.5 Fouilles archéologiques | 8.3 / 10.737 | dig | Emprise des tentes et relief des fouilles |
| 9.6 Piste cachée | 7.424 / 10.771 | camp | Hangar à retrouver. Vérifier séparément le volume d’atterrissage et la sortie |
| 9.7 Port-Tahren | 8.047 / 10.385 | village | Une case témoin, seuil et intérieur cohérents |
| 9.8 La canopée | 7.885 / 10.584 | none | Points d’appui et lien `verdant-caves` de type `karst`, accès aller-retour à résoudre |

Le plan porte sept sommets de contour pour Verdant. Le registre de relief donne 380 m pour la Sœur de pierre. L’altitude locale de chaque zone et la profondeur des volumes bâtis ne découlent pas de ce sommet. Vérifier l’échelle du constructeur natif avant toute conversion. Le marqueur `none` indique l’absence de stamp et ne prive pas la zone de géométrie ou d’accès.

Les quatre profils locaux sont `jungle-giant` (28–45 m), `tree` (7–18 m), `palm` (6–14 m), `bush` (1–1,6 m). Prévoir des contrôles distincts pour le support porteur et le feuillage de couverture. Les douze autres profils des Isles restent hors du premier parcours. Les valeurs 0–0 de `lichen` et `kelp` ne permettent pas de fixer une hauteur de maillage.

## 5. Appareil, chasseur et interactions

| Ensemble | Preuve et portée | Écart à fermer |
|---|---|---|
| V21 | [Plan natif](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/shipLevelLayout.ts) et [livraison V21](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/ship-level-delivery-v21.md). Huit salles, deux ponts, six coursives, deux puits, quatre échelles, douze portes | Origine métrique, profondeur, épaisseur de coque, axes de rotation, enveloppe du porteur et continuité de la collision |
| V22 | [Livraison V22](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/ship-interior-delivery-v22.md). Sept modules illustrés avec pivots. Les vues statiques décrites sont des exports du composant | Vérifier les volumes d’usage et les attaches séparées des équipements. Exiger une capture du jeu pour la validation SPEE |
| Jungle Hunter | Lien partiel `long-hunters/jungle-hunter` vers `yautja-film-jungle-hunter` selon V10.5. Représentations de l’atelier et du PIT à traiter par vue | Vérifier la représentation associée à la variante choisie, les cotes sourcées, le squelette et les compatibilités. Une image parallèle ou latérale ne définit pas la profondeur |
| Équipement | V5.4, V6.2 et V9.1–V9.4 identifient les opérations et les attaches. V9.4 cite `yautja-film-plasmacaster-1987` | Mesurer les dégagements du masque, des mandibules, des parures, du dos et des bras. Conserver les éléments fournis par version. Aucune certification de visée ou de dommage |
| Compagnons | [Catalogue V56](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/companionCatalogueV56.json). Dix entrées originales `original-companion-01` à `-10` et une interprétation `user-preddog-2018`. Une pose et zéro clip déclarés par entrée | Chercher les représentations complémentaires. Choisir un original contrôlé pour P1, vérifier le gabarit au chenil, au sas et sur le terrain |
| Prothèses et trophées | V9.5, V9.7 et V10.0. Six emplacements anatomiques et prise de possession exclusive | Séparer membre naturel, variante cosmétique, soins, état de l’objet et support d’exposition. Vérifier morphologie et latéralité, sans transposer les statistiques |

## 6. Décision de sortie

**À traiter avant une commande de modèle.** Joindre chaque demande à un ID et une vue, rechercher les éventuels fichiers sources, tester le décodage et les droits, puis choisir entre réutiliser, adapter, compléter, créer ou bloquer. Pour une incompatibilité, joindre le relevé exact de la pose ou de l’accès en cause. Pour une absence, garder les révisions, emplacements, motifs de recherche, exclusions et archives non lues.

**Priorité proposée.** Vérifier en premier les GLB locaux, le pilote et le passage chargé entre les deux appareils. Réserver la validation du trajet P0 à une reconnaissance sans combat obligatoire. Les autres espèces, les accessoires de chasse active et les extensions restent suivis séparément. La fidélité de la trajectoire, de la silhouette et des matériaux demandera des mesures et des captures en jeu.

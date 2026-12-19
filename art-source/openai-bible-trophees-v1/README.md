# Vague OpenAI · Trophées (fidèles à la Bible), v1

## Objet
60 nouveaux trophées détourés (TRO-11 à TRO-70). Ils prolongent le pilote `openai-bible-pilote-v1` (PR #394, TRO-01 à TRO-10, conservés tels quels). Chaque image montre ce que le jeu nomme comme trophée d'une proie : crâne, mâchoire, crête, corne, vertèbre, masque ou arme. Les noms et proies viennent de `public/game/assets/v17/enemy-trophies/manifest.json` et de `app/game/ecologyV8.ts` (descriptions des proies). Les huit trophées de boss viennent de `public/game/assets/v15/trophies/manifest.json`. Le champ `counterpartOf` désigne l'asset d'exécution que l'image pourrait remplacer. Aucune intégration n'est faite dans le jeu.

## Choix
- **Style du pilote** : fond transparent, `gpt-image-2.6-flare`, qualité high, 1024×1024. Os propre, laiton noirci, cordelette tressée, pendentifs d'os gravés de glyphes inventés. Lumière de musée et liseré ambre.
- **Design des films** (décision de l'utilisateur : « c'est un fan game ») : les crânes de ruche (dôme allongé lisse, sans yeux, dents métalliques, mâchoire interne) et les masques Bad Blood (biomasque à arcade, lentilles étroites, tubes de mâchoire, tresses) suivent l'apparence de référence. Les prompts les décrivent en mots, sans aucun nom d'œuvre ni d'acteur. Les compositions sont nouvelles. Les Bad Blood suivent la Bible (« masque rayé », marques effacées, prises restituées).
- **Humains** : uniquement des combattants armés (tireuse, commando, pillards, mercenaire, braconnier armé). Le crâne propre est présenté avec le casque, la visière ou l'arme, sans chair ni colonne. L'insigne de Vey ne montre aucun reste humain (pièce d'honneur). Les civils et non-combattants sont exclus (voir plus bas).
- **Machines** (synthétique, lourd en exosquelette) : noyau et casque, aucun fluide.
- Les sources Bible sont indiquées par image dans `provenance.json` : *Le manteau osseux de Killer of Killers* (PROVENANCE_DES_TROPHEES), *Trophées : usages*, *La voie Bad Blood* / *Enforcer*, *Ruches et Reine Mère* (BIBLE_DE_CAMPAGNE) et *Visuels en jeu* (RELECTURE_DES_CREATIONS).

## Production
- 65 requêtes API : 60 premiers tirages, dont 4 refus de sécurité (TRO-19, 21, 22, 27). Les 4 ont été adoucis une fois, ce qui fait 4 succès. TRO-27 a été refait une fois parce que le tirage était hors brief.
- Les prompts refusés ou écartés restent dans `prompts.jsonl` (`promptRefused`, `promptOffBrief`). Chaque requête est inscrite au journal `ledger.jsonl`.
- Les PNG bruts ont été supprimés après conversion (contrainte disque) ; leurs sha256 sont conservés, avec ceux des WebP.
- Le canal alpha a été vérifié sur les 60 fichiers : coins transparents, 40 à 72 % de pixels transparents.
- Planches : `planches/planche-trophees-1.webp` à `-5.webp` (12 images chacune).
- Générateur : `scripts/generate-openai-bible-trophees-v1.mjs` (`--only`, `--force`, `--dry-run`, `--sheets`). Il copie le générateur du pilote, avec une concurrence de 2 et une garde disque à 500 Mo.

## Relecture par image
| Id | Titre | Proie | Contrepartie (assets/) | Apparence | Observation | Verdict |
|---|---|---|---|---|---|---|
| TRO-11 | Crâne de Cryostalker (boss) | cryostalker | `v15/trophies/trophy-cryostalker.webp` | original | crâne long et vertèbres, os givré ; conforme | retenu |
| TRO-12 | Masque du Paria (boss Bad Blood) | Paria de Cinder-12 | `v15/trophies/trophy-bad-blood.webp` | films | biomasque de référence (crête, lentilles, tubes) et tresses coupées ; les rayures sont discrètes | retenu |
| TRO-13 | Crâne trifide de l'Hydre (boss) | Matriarche hydre du delta | `v15/trophies/trophy-swamp-hydra.webp` | original | trois crânes réunis sur une base commune ; conforme | retenu |
| TRO-14 | Mandibules de Sandmaw (boss) | Sandmaw | `v15/trophies/trophy-desert-sandmaw.webp` | original | deux lames croisées ; la matière fait un peu bois poli (à valider) | à valider |
| TRO-15 | Crête du Léviathan (boss) | Léviathan océanique | `v15/trophies/trophy-ocean-leviathan.webp` | original | vertèbre-couronne aux veines turquoise ; conforme | retenu |
| TRO-16 | Noyau du Cœur-Mère (boss) | Cœur-Mère mycélien | `v15/trophies/trophy-fungal-hivemind.webp` | original | nœud mycélien pétrifié dans un reliquaire ; conforme | retenu |
| TRO-17 | Masque du Gardien (boss) | Gardien ancien | `v15/trophies/trophy-ruins-ancient-guardian.webp` | original | face d'obsidienne fendue, trois capteurs ; conforme | retenu |
| TRO-18 | Insigne de Vey | Vey (humaine armée) | `v15/trophies/trophy-vey.webp` | original | casque, crosse et insigne, aucun reste humain ; conforme | retenu |
| TRO-19 | Dôme crânien | Drone xénomorphe | `v17/enemy-trophies/enemy-trophy-dome-cranien.webp` | films | dôme de ruche au design des films ; adouci après refus | retenu |
| TRO-20 | Dôme crânien carbonisé | Drone xénomorphe des cheminées | `v17/enemy-trophies/enemy-trophy-dome-cranien-carbonise.webp` | films | dôme carbonisé sur un socle de basalte ; conforme | retenu |
| TRO-21 | Dôme crânien givré | Drone xénomorphe cryoadapté | `v17/enemy-trophies/enemy-trophy-dome-cranien-givre.webp` | films | dôme givré ; adouci après refus | retenu |
| TRO-22 | Dôme crânien moucheté | Éclaireur xénomorphe vert-mousse | `v17/enemy-trophies/enemy-trophy-dome-cranien-mouchete.webp` | films | dôme moucheté vert mousse ; adouci après refus | retenu |
| TRO-23 | Dôme hydrodynamique | Xénomorphe nageur | `v17/enemy-trophies/enemy-trophy-dome-hydrodynamique.webp` | films | dôme lisse bleu-noir ; conforme | retenu |
| TRO-24 | Dôme incrusté | Xénomorphe du temple | `v17/enemy-trophies/enemy-trophy-dome-incruste.webp` | films | débris de temple incrustés ; conforme | retenu |
| TRO-25 | Dôme à fructifications | Drone xénomorphe mycélien | `v17/enemy-trophies/enemy-trophy-dome-a-fructifications.webp` | films | fructifications séchées ; conforme | retenu |
| TRO-26 | Couronne chitineuse | Prétorien xénomorphe | `v17/enemy-trophies/enemy-trophy-couronne-chitineuse.webp` | films | tête à large crête de la caste de garde ; conforme | retenu |
| TRO-27 | Biomask fendu | Bad Blood duelliste | `v17/enemy-trophies/enemy-trophy-biomask-fendu.webp` | films | biomasque fendu et recousu, tresses ; refait une fois (premier tirage doré, générique) | retenu |
| TRO-28 | Canon dorsal profané | Bad Blood artilleur plasma | `v17/enemy-trophies/enemy-trophy-canon-dorsal-profane.webp` | films | canon d'épaule à émetteur triangulaire, gravures rayées ; conforme | retenu |
| TRO-29 | Projecteur de filet dentelé | Bad Blood maître-filet | `v17/enemy-trophies/enemy-trophy-projecteur-de-filet-dentele.webp` | films | lanceur et filet barbelé ; conforme | retenu |
| TRO-30 | Générateur de cape instable | Bad Blood traqueur occulté | `v17/enemy-trophies/enemy-trophy-generateur-de-cape-instable.webp` | films | gantelet au module de camouflage fêlé ; conforme | retenu |
| TRO-31 | Collier de prises volées | Bad Blood boucher de trophées | `v17/enemy-trophies/enemy-trophy-collier-de-prises-volees.webp` | films | collier de petits crânes non humains, pendentifs de restitution ; conforme | retenu |
| TRO-32 | Marque de sang reniée | Initié du clan paria | `v17/enemy-trophies/enemy-trophy-marque-de-sang-reniee.webp` | original | plaque frontale entaillée d'une croix ; conforme | retenu |
| TRO-33 | Marque de clan effacée | Déserteur du clan des Voûtes | `v17/enemy-trophies/enemy-trophy-marque-de-clan-effacee.webp` | original | épaulière à marque meulée ; la marque effacée se lit peu | à valider |
| TRO-34 | Mandibule membraneuse | Brute River Ghost | `v17/enemy-trophies/enemy-trophy-mandibule-membraneuse.webp` | original | mâchoire à membrane translucide ; conforme | retenu |
| TRO-35 | Plaque de gorge cryogène | Cryostalker subadulte | `v17/enemy-trophies/enemy-trophy-plaque-de-gorge-cryogene.webp` | original | plaque de gorge en écailles givrées ; conforme | retenu |
| TRO-36 | Plaque frontale régénérative | Kalisk juvénile | `v17/enemy-trophies/enemy-trophy-plaque-frontale-regenerative.webp` | original | plaque frontale à cernes de croissance ; conforme | retenu |
| TRO-37 | Crête d'impact | Ravageur à crête osseuse | `v17/enemy-trophies/enemy-trophy-crete-d-impact.webp` | original | crâne à crête de bélier ; conforme | retenu |
| TRO-38 | Anneau mandibulaire | Matriarche Sandmaw | `v17/enemy-trophies/enemy-trophy-anneau-mandibulaire.webp` | original | anneau de dents dans un cerceau ; conforme | retenu |
| TRO-39 | Tricrâne cartilagineux | Hydre de vase | `v17/enemy-trophies/enemy-trophy-tricrane-cartilagineux.webp` | original | trois crânes de cartilage ; conforme | retenu |
| TRO-40 | Optique balistique | Tireuse coloniale | `v17/enemy-trophies/enemy-trophy-optique-balistique.webp` | original | crâne, casque et lunette de tireuse armée ; aucune chair | retenu |
| TRO-41 | Viseur anti-camouflage | Contre-chasseur OWLF | `v17/enemy-trophies/enemy-trophy-viseur-anti-camouflage.webp` | original | crâne, casque à capteurs multiples et couteau de commando ; aucune chair | retenu |
| TRO-42 | Masque de raid | Pillard de frontière | `v17/enemy-trophies/enemy-trophy-masque-de-raid.webp` | original | crâne, masque soudé et fusil à canon scié ; aucune chair | retenu |
| TRO-43 | Visière de raid | Pillard des dunes | `v17/enemy-trophies/enemy-trophy-visiere-de-raid.webp` | original | crâne, visière, foulard et carabine ; aucune chair | retenu |
| TRO-44 | Bouclier de contrat | Gardien mercenaire | `v17/enemy-trophies/enemy-trophy-bouclier-de-contrat.webp` | original | bouclier balistique, fusil, crâne casqué ; aucune chair | retenu |
| TRO-45 | Masque de braconnier | Braconnier de frontière | `v17/enemy-trophies/enemy-trophy-masque-de-braconnier.webp` | original | crâne masqué, collet et fusil ; aucune chair | retenu |
| TRO-46 | Noyau mnésique | Synthétique de sécurité corporatif | `v17/enemy-trophies/enemy-trophy-noyau-mnesique.webp` | original | crâne synthétique et noyau lumineux ; la silhouette évoque peu un androïde humain (à valider) | à valider |
| TRO-47 | Noyau de servomoteur | Lourd corporatiste | `v17/enemy-trophies/enemy-trophy-noyau-de-servomoteur.webp` | original | servomoteur et casque d'exosquelette, aucun reste ; conforme | retenu |
| TRO-48 | Crâne à filtres nasaux | Chacal de poussière | `v17/enemy-trophies/enemy-trophy-crane-a-filtres-nasaux.webp` | original | museau à filtres alvéolés ; conforme | retenu |
| TRO-49 | Crête chromatophore | Traqueur des récifs | `v17/enemy-trophies/enemy-trophy-crete-chromatophore.webp` | original | collerette irisée ; conforme | retenu |
| TRO-50 | Crête de résonance | Grégaire à crête-tambour | `v17/enemy-trophies/enemy-trophy-crete-de-resonance.webp` | original | crête creuse alvéolée ; conforme | retenu |
| TRO-51 | Crocs à canal thermique | Bondisseur des brumes | `v17/enemy-trophies/enemy-trophy-crocs-a-canal-thermique.webp` | original | deux crocs cannelés ; conforme | retenu |
| TRO-52 | Crocs rainurés | Fauve des roseaux | `v17/enemy-trophies/enemy-trophy-crocs-rainures.webp` | original | mâchoire supérieure à crocs rainurés ; conforme | retenu |
| TRO-53 | Crocs vitrifiés | Gueule-cendre volcanique | `v17/enemy-trophies/enemy-trophy-crocs-vitrifies.webp` | original | crocs d'obsidienne ambrée ; conforme | retenu |
| TRO-54 | Double mandibule ambrée | Traqueur à mâchoire d'ambre | `v17/enemy-trophies/enemy-trophy-double-mandibule-ambree.webp` | original | doubles mandibules d'ambre ; conforme | retenu |
| TRO-55 | Corne de basalte | Bélier de basalte | `v17/enemy-trophies/enemy-trophy-corne-de-basalte.webp` | original | corne spiralée de basalte ; conforme | retenu |
| TRO-56 | Corne stratifiée | Bélier du glacier | `v17/enemy-trophies/enemy-trophy-corne-stratifiee.webp` | original | corne en strates de glace ; conforme | retenu |
| TRO-57 | Cornes de sel noir | Bélier des salines | `v17/enemy-trophies/enemy-trophy-cornes-de-sel-noir.webp` | original | cornes et calotte encroûtées de sel ; conforme | retenu |
| TRO-58 | Canines du dominant | Macaque-tonnerre | `v17/enemy-trophies/enemy-trophy-canines-du-dominant.webp` | original | crâne de primate à grandes canines ; conforme | retenu |
| TRO-59 | Bec en crochet | Échassier au bec-crochet | `v17/enemy-trophies/enemy-trophy-bec-en-crochet.webp` | original | bec en crochet ; conforme | retenu |
| TRO-60 | Lobe mandibulaire | Mâchoire flottante | `v17/enemy-trophies/enemy-trophy-lobe-mandibulaire.webp` | original | lobe végétal à épines, botanique ; conforme | retenu |
| TRO-61 | Mâchoire thermophobe | Fouisseur blafard | `v17/enemy-trophies/enemy-trophy-machoire-thermophobe.webp` | original | mâchoire blafarde à dents d'aiguille ; conforme | retenu |
| TRO-62 | Plaque nucale ferrique | Crocodile à plaques ferriques | `v17/enemy-trophies/enemy-trophy-plaque-nucale-ferrique.webp` | original | plaque d'écailles rouille ; conforme | retenu |
| TRO-63 | Vertèbre abyssale | Léviathan abyssal | `v17/enemy-trophies/enemy-trophy-vertebre-abyssale.webp` | original | vertèbre poreuse sur trépied ; conforme | retenu |
| TRO-64 | Vertèbre caudale | Vouivre de fumée | `v17/enemy-trophies/enemy-trophy-vertebre-caudale.webp` | original | queue en crochet enfilée sur une cordelette ; conforme | retenu |
| TRO-65 | Vertèbre gravée | Serpent glyphique | `v17/enemy-trophies/enemy-trophy-vertebre-gravee.webp` | original | vertèbre à glyphes lumineux ; conforme | retenu |
| TRO-66 | Arche dorsale | Porteur à dos d'os | `v17/enemy-trophies/enemy-trophy-arche-dorsale.webp` | original | arche à éperons sur râtelier ; conforme | retenu |
| TRO-67 | Omoplate dentelée | Brouteur dos-rasoir | `v17/enemy-trophies/enemy-trophy-omoplate-dentelee.webp` | original | omoplate dentelée ; conforme | retenu |
| TRO-68 | Rostre diamanté | Foreur de banquise | `v17/enemy-trophies/enemy-trophy-rostre-diamante.webp` | original | rostre spiralé à pointe cristalline ; conforme | retenu |
| TRO-69 | Dard de silice | Scorpion de verre | `v17/enemy-trophies/enemy-trophy-dard-de-silice.webp` | original | dard de silice translucide ; conforme | retenu |
| TRO-70 | Cœur de glyphes | Gardien d'obsidienne | `v17/enemy-trophies/enemy-trophy-c-ur-de-glyphes.webp` | original | cœur d'obsidienne gravé dans un reliquaire ; conforme | retenu |

Relecture artistique faite sur les planches par l'agent technique. La validation de l'art-director et de l'utilisateur reste à faire. Il n'y a ni intégration en jeu ni mesure de performance.

## Reste à produire
Inventaire de référence : `public/game/assets/v17/enemy-trophies/manifest.json` (203 trophées nommés) et `public/game/assets/v15/trophies/` (8 trophées de boss), sur `origin/main`.
Déjà couverts par le pilote : crâne à quatre narines, crâne canin à crête, crâne écholocateur, mâchoire en scie, double mâchoire fossilisée (Quatza-Rij), plaque d'unité.

**Exclus par règle (civils ou non-combattants, aucun trophée humain)** : analyseur génétique (exobiologiste), décodeur de glyphes (archéologue corporatiste), scanner minéral (prospectrice), sonde bathymétrique (géomètre), implant fongique (colon infecté). Avant de traiter la tablette fossile (archéologue *armé*), le foret diamanté (mineur) et la balise de récupération, décider s'ils comptent comme combattants. Les montrer alors avec leur arme, ou en objet seul.

**Reste à produire (environ 135)**
- Dômes et ruche : dôme crânien intact (drone errant), glande acide palustre.
- Bad Blood : balise de clan profanée, brassard surchargé, bobine monofilament.
- Humains armés et machines : plaque d'affectation, écu de convoi, capteur sismique, collier de prises illégales, carte de pillage, compas de contrebande, clé de sécurité, émetteur de bouclier, injecteur multidoses, cape isotherme, optique gyrostabilisée, outil de phase, icône du culte, masque respiratoire gravé, buse de stérilisation, propulseur dorsal, harpon monofilament, crochet à trophées. Noyaux : noyau mnésique vitrifié, noyau étanche, noyau bioélectronique, noyau de guerre, mémoire étanche, cœur glyphique gelé, cœur de stèle, laser de forage, lentille de sentinelle, matrice de ciblage, réacteur de purge, vérin industriel, capsule de nanites.
- Faune, parties dures : bec caméléon, bec irisé, incisive métallique, pince concasseuse, pince cryosaline, griffe translucide, oreille thermique, carapaces (calorique, filtrante, glyphique, nacrée, thoracique ailée), élytres (blindé, conducteur, métallique), écaille balistique, coquille spiralée, os d'échasse, vertèbre segmentée, vertèbres articulées, omoplate végétalisée, rostre fouisseur, nageoire basaltique, nageoire dentelée, plaque saline, plaque réflective, plaque mimétique, squelette siliceux, nématocyste géant, polype harpon, photophore abyssal, proboscis barbelé, chambre de pression, pied locomoteur, cœur minéralisé, œuf minéralisé, cristal miragène, aiguille d'obsidienne, germe cristallin, prisme floral, tube sporifère, tubercule capacitif, noyau gyroscopique, noyau racinaire, noyau symbiotique, synapse végétale, ganglion conducteur, vessies (électroluminescente, vocale), cavité résonnante, enveloppe catalytique, flotteur organique, gel cicatrisant, réservoir hydrique.
- Parties molles et botanique (priorité basse, à traiter en organes séchés ou conservés, sans chair) : ailes, membranes, glandes, poches, sacs, organes électrocytes, cœurs (corallien, nécrophage, synaptique, thermogène, ligneux), iris, langue adhésive, tendon élastique, nœuds, nodule, peau prismatique, plume miroir, serre membraneuse, bulbes, graines, rhizomes, pistil, corolle, spore mémorielle, lamelle nécrotique, filament porteur, cerveau mycélien, crâne mycélien, canine couverte de spores, bois sporulé.
- Franchise v16 (87 pièces sous licence) : hors de cette vague, une décision de cadrage est nécessaire pour chacune.

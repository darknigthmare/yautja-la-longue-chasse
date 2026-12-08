# V186 — correction de provenance NECA, corps visibles et variantes non biologiques

**Yautja — La Longue Chasse · 30 novembre 2026 · PR #231**

Cette passe poursuit [la bible V185](customisation-yautja-v185-neca-morphologie.md), elle ne repart pas de zéro. La source principale est le constructeur NECA, et chaque référence est reliée au système de sauvegarde V146/V180. **L'objectif est d'identifier les vrais manques sans promouvoir des figurines, des accessoires ou des fan-films au rang de nouvelle espèce.**

## 1. Variantes NECA Series 11 désormais identifiées

[Source constructeur — NECA Series 11, 16 décembre 2013](https://store.necaonline.com/blogs/news/shipping-predators-series-11-a-new-pacific-rim-action-figure-2-pack-and-tf2-blu-soldier-and-heavy).

**Wasp Predator** : NECA présente ce chasseur comme provenant du **fan-film *Batman: Dead End***, et non d'un long métrage de la chronologie principale. La figurine comprend un **staff avec une tête d'Alien empalée**. Notre programme ne transforme ni « Wasp » en race héréditaire, ni le bâton en équipement canonique de tous les Yautja.

Le catalogue distingue trois lignes sources : apparence de la figurine, bâton et tête d'Alien à son extrémité. La tête est un **élément du bâton** ; sa sélection dans le slot trophée ne signifie pas qu'il peut déjà être accroché au dos, ni que le jeu a développé une animation de combat pour cet objet. Les vrais cutouts RGBA devront être conçus comme objets indépendants articulables.

**Armored Combat Lost Predator** : selon NECA, c'est une **nouvelle configuration** de la figurine d'un membre déjà connu de la **Lost Tribe de *Predator 2***. Le fabricant annonce un **nouveau masque, backpack, armure et armes**. Ce nom n'est **pas une race « Armored Lost »**. Une fiche distincte est créée pour chaque famille de pièces, mais l'armement reste désigné comme **« à identifier »** tant qu'une photo homologuée n'en confirme pas les formes.

[Annonce NECA des versions Ultimate (Toy Fair, février 2020)](https://store.necaonline.com/blogs/news/toy-fair-2020-day-1-reveals-1) : Scout et Armored Lost sont réédités avec un corps Ultimate. Cette réédition n'implique pas une seconde anatomie biologique.

## 2. Personnages qu'il faut exclure des choix biologiques

Dans la gamme NECA Series 18, [Hornhead, Broken Tusk **et Machiko Noguchi**](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) apparaissent ensemble. Mais **Machiko est une humaine ayant gagné le respect des Yautja**, pas un Yautja d'une « caste féminine ». Elle peut avoir son propre costume, personnage ou mode combat, **pas occuper une sous-espèce Yautja**.

De même :
- **Alpha** est un personnage original NECA, repris en classe *Hunting Grounds*. Son armure provient du lore **Amengi**, une espèce distincte, et ne devient pas de l'anatomie Yautja.
- **Spiked Tail** possède une coiffure à tresse et masse, pas une queue biologique démontrée.
- **Hornhead** est un individu de comics, pas la preuve que les cornes sont une caractéristique d'espèce.
- **Feral** de *Prey* est un individu à silhouette et crâne distincts. *Camo Reveal* est une variante d'effet visuel de figurine, pas une race « transparente ».
- **Wasp** et **Armored Lost** reçoivent des profils de référence documentaires, pas de nouveaux IDs de race génétique.

## 3. Nouvelle visualisation réelle dans l'atelier, avec limites annoncées

Le jeu possède déjà les six gabarits V3 : `classic`, `super`, `feral`, `elder`, `young`, `huntress`. Les références NECA sont attachées au gabarit existant le plus proche, **sans prétendre que les figurines ont déjà des sprites distincts**.

La V186 introduit un mode **facultatif et désactivé par défaut** de comparaison des corpulences :

| Corpulence V180 | Effet visuel sur la seule prévisualisation | Provenance |
| --- | --- | --- |
| Sec / pisteur | Largeur x0,94 ; hauteur x1,01 | **étude optique inventée pour l'ergonomie**, pas proportions NECA |
| Athlétique | x1,00 ; x1,00 | Sans modification |
| Puissant | x1,055 ; x1,015 | Étude optique non 1:1 |
| Colosse | x1,095 ; x1,035 | Étude optique non 1:1 ; interdite aux gabarits incompatibles, par exemple Youngling |

Le bouton **« Comparer les corpulences (simulation) »** dans `GameClient.tsx` agit sur le seul `HunterRigPreview` du menu de personnalisation. Les autres utilisations du rig, le moteur mission, les collisions, l'armement et les sauvegardes conservent leurs comportements. `hunterRigBodyBuildV186.ts` garantit la compatibilité avec la matrice des corpulences V180.

**Important :** ces petites échelles **n'ajoutent aucun nouveau sprite anatomique et ne valident aucune fidélité 1:1**. Le texte de l'atelier et le lecteur d'écran les déclarent comme études approximatives. L'étape artistique réelle reste la sculpture de nouvelles parties de corps, leur montage, puis l'inspection de tous les angles.

## 4. État précis de production

La collection de parties `HUNTER_OFFICIAL_VARIANTS_V181` contient désormais :

- **406 fiches de pièces** (235 initiales V181, 67 V182, 48 V183, 12 V184, 37 V185 et 7 V186) ;
- **34 emplacements** anatomiques et matériels, dont projectiles séparés ;
- **62 URL sources distinctes**, certaines primaires NECA/IllFonic/studio et d'autres index secondaires explicitement désignés ;
- **19 profils de morphologie** (17 V185 historiques + Wasp et Armored Lost), **non comptés comme 19 espèces** ;
- **21 modules locaux réemployés**, **15 études de matières locales déjà présentes**, **13 études de coloris**, **357 références sans sprite spécifique** ;
- **260 tâches d'angles pour les profils** (228 V185 + 32 V186), toutes planifiées et **non dessinées**, ne pas ajouter mécaniquement aux 540 tâches V180 historiques.

Registres modifiés : [CSV partagé de 406 fiches](customisation-yautja-v181-source-inventory.csv) ; [19 profils](customisation-yautja-v185-morphology-profiles.csv) ; [260 tâches par angle](customisation-yautja-v185-art-angle-backlog.csv) ; [7 nouvelles pièces Series 11](customisation-yautja-v186-new-parts.csv).

## 5. Contrôle qualité à respecter pour les futures planches

Une fiche `reference-a-illustrer` n'est pas un PNG et ne change **pas** la géométrie du personnage. Pour l'intégrer visuellement en vrai 1:1 :
1. obtenir les vues exactes face/profil gauche/profil droit/dos sur plusieurs supports officiels du même personnage ;
2. séparer la crête, les mandibules, les dreads, la coque, la cuirasse, le backpack, les membres cyber, les armes et leurs variantes repliées ;
3. fabriquer **un sprite transparent par pièce** avec alpha sans découpe, pivot et nom stable ;
4. contrôler les occlusions et l'animation (lors d'un masque ôté, d'une visée, d'une roulade, et en mode dos) ;
5. mettre en jeu seulement après comparaison **et validation graphique humaine**, sans prétendre à une fidélité basée sur une photo isolée.

À l'issue de V186, les références et les systèmes de sauvegarde/aperçu sont modifiés, **mais aucun nouveau sprite NECA exact, aucune nouvelle animation de tresse-masse et aucun nouveau gameplay d'arme n'est livré**.

## 6. Régressions et CI

Les logs du commit V185 montraient un échec TypeScript : `continuityV183` n'acceptait pas `licensed-figure`, pourtant utilisé dans les 37 fiches V185. Cette union est corrigée. Une assertion historique V183 visait l'ancien filtre brut `continuityV183` alors que le configurateur passe désormais par `hunterOfficialContinuityV184` ; le test est aligné sur le contrat actuel.

Les tests V186 couvrent : les **19 profils**, **7 nouvelles fiches**, la conservation des anciennes sauvegardes, l'absence de nouvelles espèces inférées, le mode build désactivé par défaut, son application **uniquement dans l'atelier**, la correspondance des 406 IDs CSV et les 260 lignes de production.

**PR #231 reste en brouillon jusqu'à preuve de tests, typecheck, lint et QA visuelle.** Il ne faut pas confondre les références enregistrées, les fichiers graphiques fabriqués, les assets intégrés et les sprites certifiés 1:1.

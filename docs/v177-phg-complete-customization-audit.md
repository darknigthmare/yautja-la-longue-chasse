# V177 — Personnalisation Yautja : audit PHG des corpulences et éléments manquants

**Date : 30 novembre 2026.** Source primaire : *Predator: Hunting Grounds* (PHG), versions officielles et notes de mise à jour ; référence complémentaire à la DA des films et accessoires/figurines officiels (à relever par variante). **Cette évolution ne fournit pas d'assets extraits du jeu PHG ni de restitution visuelle certifiée 1:1.**

## Périmètre réellement intégré dans ce lot

- Registre `app/game/phgCustomizationReferencesV177.ts` : **34 références de corpulences et individus** (classes de base masculines et féminines, classes et DLC), chacune munie de son URL, de sa silhouette approchée et d'un état explicite `approximate-existing-body`.
- Menu **Corpulences PHG** ajouté au composant de forge `HunterPieceForgeV146` ; sélection en direct via `onPreview`, puis confirmation via le flux d'enregistrement existant.
- Identifiant de référence persistant `phgBodyReferenceIdV177`, validé dans `save.ts` ; les sauvegardes anciennes restent valables ; les références inconnues ou incompatibles avec la morphologie courante sont ignorées.
- Liste de **26 familles de personnalisation** : état actuel, manque exact, origine de la fonctionnalité (catégorie réellement visible dans PHG ou granularité supplémentaire inventée pour ce fan-game).
- Noms officiels de pièces / peintures recoupés sans assimilation abusive entre la peau, les predlocks, les biomasks et l'armure.
- Tests de contrat : normalisation, sauvegarde, IDs, distinctions de catégories, raccord de l'atelier. Ils ne remplacent pas une inspection visuelle en navigateur.

### Limite essentielle

La base du jeu n'a aujourd'hui que six silhouettes bitmap (`classic`, `elder`, `super`, `feral`, `huntress`, `young`). Le choix PHG ne fait **que sélectionner le corps approchant**, sans découper/scaler physiquement un Berserker ou une Scout. Le gabarit « Berserker féminin » pointe provisoirement sur `huntress` et nécessite réellement un nouveau dessin massif. Ni cette sélection ni les couleurs existantes ne constituent une preuve de fidélité 1:1. Le choix de corpulence est cosmétique et **ne modifie pas les statistiques, capacités, classe de chasse ou équipement**.

PHG distingue des **classes de jeu** Hunter, Scout, Berserker, plusieurs modèles masc./fém., puis des **classes de personnages DLC**. Il ne faut pas les enregistrer comme de nouvelles « races » biologiques. Les lignées et figures NECA (Spiked, Hornhead, Alpha, Feral, etc.) doivent garder une provenance distincte, et un skin/costume nommé ne doit pas être présumé espèce.

## V178 — Deuxième passe de personnalisation (30 novembre 2026)

**Implémenté sur la même branche PR #232**, au-dessus du registre V177 :

1. **Sélecteur de morphologie réellement dessinée** : nouveau module `app/game/hunterAppearanceControlsV178.ts`, six corps V3 identifiés, deux variantes de têtes V62/V63, choix persistants dans la même apparence que la campagne. Changer la morphologie manuellement révoque l'identifiant de référence PHG, pour éviter d'afficher « Scout PHG » sur un corps librement modifié.
2. **Onglet « Corps et tête » de la forge** : corps / tête / biomask ou visage découvert / peau / dreadlocks / couleur des dreads / famille et teinte d'armure. Un changement de famille efface les anciennes surcharges de plastron et d'épaule pour que le nouveau style soit visible ; l'onglet « Pièces » permet ensuite de réaffecter ces deux silhouettes individuellement. Les pigmentations passent par `applyHunterLookChoice` pour nettoyer les anciennes surcharges chromatiques de même canal, pas effacer les autres pièces.
3. **Choix du gauntlet** : un lien ouvre l'armurerie et son système de déblocage V134 réellement propriétaire des études de chasse. Les couleurs boîtier, couvercle, rivets et lumière restent indépendantes dans l'éditeur par pièce. Il n'existe pas de déblocage automatique depuis la forge ; une tenue non enregistrée empêche la navigation.
4. **Inspection du chasseur** : sélection **profil droit / profil gauche** dans les contrôles déjà existants, même jeu de propriétés rigged, en plus du retrait du biomask, de l'ouverture du gauntlet, de l'extension des wristblades et de la visée. La forge considère désormais le **masque sélectionné mais non encore sauvegardé** lors de l'aperçu. **Il ne s'agit PAS d'une vue dorsale ;** cette dernière attend toujours des sprites de dos, les plaques de backpack, les câbles et le pivot du plasmacaster.
5. **Couleurs indépendantes des jambières proches/opposées** : nouvelle entrée `shin-far` du registre V146, supportée dans **HunterRigPreview, HomeworldModularHunter et HuntCanvas**. La jambe éloignée conserve automatiquement les anciennes couleurs `shin` tant qu'aucune couleur locale `shin-far` n'a été créée. On ne fabrique pas de géométrie ou de modèle PHG spécifique à partir de ce réglage.
6. **Tests** : `tests/hunter-anatomy-cosmetics-v178.test.mjs`, ajustement du contrat de teinture côté éloigné dans `tests/homeworld-hunter-armor-v114.test.mjs`. Régression du reste du jeu et rendu visuel en navigateur encore à vérifier.

7. **Références de cosmétiques officielles triables dans la forge** : formes et teintes de biomasks, teintes d'armure, motifs de peau, predlocks, peintures de guerre, armes et matériel. Tous ces noms sont encore marqués **référence à produire**, avec un lien vers les notes officielles ; aucun sprite invalide n'est équipé à leur place. Sources supplémentaires pour **Drone de Witch**, **Dual Swords**, **Feral Spear**, **Shock Gauntlet** et **Eye of Ra**.

**Restent non réalisés :** 34 designs PHG de référence à étudier (six corps bitmap existants restent des proxies), tête de chaque DLC, vraie vue de dos et masquage des accessoires dorsaux, épaulette indépendante gauche/droite, géométries individuelles pour les deux jambières, styles de wristblades, medicomp détaillé, échantillons de peaux/textures PHG certifiés et variantes NECA spécifiques. Ne pas annoncer « fidelity 1:1 » sans planches source, sprites isolés, animation et revue artistique.

## V179 — 106 prompts PHG détaillés + annexe NECA inter-médias

La [bibliothèque de production des sprites V179](customization/phg-v179/README.md) couvre désormais **34 personnages/classes**, **26 familles de pièces**, **34 cosmétiques PHG** et **12 armes/effets détachés**. Chaque fiche possède un prompt complet à copier, une URL de source, les calques, poses et orientations à produire, ses critères de QA et la trajectoire d'installation dans le rig 2D. Les livrables comprennent [le manifeste JSON](customization/phg-v179/PHG_SPRITE_PROMPT_MANIFEST_V179.json), [une file JSONL](customization/phg-v179/PHG_SPRITE_PROMPTS_V179.jsonl) et [un générateur reproductible](../scripts/build-phg-sprite-prompt-pack-v179.mjs).

Une [annexe NECA/Dark Horse](customization/phg-v179/PROMPTS_NECA_INTERMEDIAS_V179.md) ajoute **8 prompts sources inter-médias**, notamment Alpha figurine, Spiked Tail, Hornhead, Broken Tusk et Machiko (humaine). Ils ne sont pas intégrés abusivement au registre PHG. **Tous les états graphiques sont encore « à produire » ; aucune ressource générée n'est certifiée 1:1.**

## V180 — Premier pack de candidats PNG publié dans la PR #232

La [livraison V180 des sprites candidats](customization/phg-v180/README.md) contient **40 PNG isolés** : 5 morphologies prioritaires × 4 vues d'étude, 2 fichiers de Scout masculin (dont un master haute définition) et 18 équipements / calques détachés. Le ZIP complet est conservé en **11 segments binaires** dans `art-source/phg-v180/archive/` (6 040 784 octets, SHA-256 `4cb9ae024ebc011661d27301524f217cbee4195b116eccf785cd777fbbb6a459`) et en copie Google Drive. Reconstitution sans activer le jeu par `node scripts/restore-phg-v180-candidates.mjs --check` puis `--restore`.

**Attention :** ces sprites sont des concepts générés et découpés, pas des reconstitutions 1:1 attestées. Vues extraites de petite planche, contours/alpha et anatomies à refaire en haute définition et à comparer aux sources PHG. N'utiliser ni `validated` ni `production-ready` pour eux. Le nouveau workflow V180 vérifie seulement les octets de l'archive.

## V181 — Berserker féminin haute définition et études modulaires

La [bible de livraison V181](customization/phg-v181/README.md) ajoute **15 fichiers PNG candidats** : un nouveau Berserker féminin 3/4 démasqué en 1024×1536, son aperçu 256×384, et **13 petites découpes** de gauntlet/medicomp/wristblades/tabard/jambières/backpack. Les cinq blobs binaires de la PR #232 reconstruisent le ZIP de 2 732 943 octets (SHA-256 `e7eeb72b3e290158276f25b38a3896fa79c5428762a1043c99a9dc5e7338da27`). Le contrôleur `node scripts/restore-phg-v181-candidates.mjs --check` vérifie l'intégrité ; `--restore` écrit hors du runtime.

**Rendu de concept dans la forge :** un PNG 256×384 se trouve à `public/game/assets/v181/draft/berserker-f-3q-unmasked.png` ; l'onglet « Corpulences PHG » l'affiche à titre de comparaison sans l'équiper. La silhouette du chasseur reste celle du moteur actuel. Les proportions, la vue de dos et les animations doivent encore être confirmées avec des captures PHG de la même classe. Pas de validation 1:1.

La [suite corrective de onze prompts haute définition V181](customization/phg-v181/PROMPTS_RECONSTRUCTION_HQ.md) précise séparément les vues du Berserker féminin, la main prothétique de Jotun, son Shock Gauntlet/onde et le bouclier, Crossbolt Gun et backpack de Feral.

## V182 — Première étude isolée du Shock Gauntlet de Jotun

La [réception V182](customization/phg-v182/README.md) ajoute **une illustration autonome** du Shock Gauntlet de Jotun avec alpha reconstitué, un aperçu 384×256 et huit découpes/masques/états lumineux *dérivés du même dessin* (10 PNG au total). L'archive GitHub (6 segments, SHA-256 `f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3`) est disponible sur [Google Drive](https://drive.google.com/file/d/1TERQNhhIvuJfabIj5ug3CJvf9fDxA67U/view?usp=drivesdk). Le test `node scripts/restore-phg-v182-candidates.mjs --check` vise à prouver l'intégrité binaire, **pas la fidélité visuelle 1:1**.

Un petit PNG `public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png` est affiché dans la forge PHG pour revue seulement ; aucun objet de combat ni déblocage n'est activé. La main cybernétique de Jotun, les vraies manivelles articulées et le bouclier de Feral restent non produits isolément à cette étape (les autres essais d'image ont abouti à des planches).

## Éléments à produire en fidélité 1:1

| Couche | État contrôlé dans le dépôt | Écart / travail P0 |
|---|---|---|
| Morphologies | 6 bitmaps modulaires + registre 34 références V177 | Scouts adultes H/F, Berserker F, morphologies propres Bionic, Oni, Jotun, Anubis, Amazon, Viking ; rigging et poses pour chaque |
| Têtes | 2 têtes (`reference`, `legacy-clan`) et mode sans masque | Têtes PHG propres à chaque individu, mandibules, tusks, yeux, ossements, cornes, asymétries, cicatrices |
| Peau | 8 fonds, 5 motifs génériques, nuanciers ; choix directement disponible dans V178 | Motifs officiels par classes et UV auteur ; patterns `Mottle/Dread`, `Waves (Gator)`, `Aurora`, `Terror`, `Slice`, `Virus` |
| Predlocks | 8 silhouettes disponibles, teintes et ressorts 2D | Géométries PHG spécifiques, `Tank`, mèches par groupe, anneaux individuels et volume dorsal |
| Biomask | Bibliothèque V62/V133, teintes et retrait | Formes `Mr. Black`, `City Hunter Rebreather`, `Saber`, `Tank`, `Bone` ; variantes PHG attestées ; warpaints/scars adaptées à chaque masque |
| Plastron / armure | 4 plastrons, 4 épaulettes, couleur par pièce V146 | Sélection par côté gauche/droite ; cuir, sangles, fixations, badges, gravures et variantes propres aux DLC |
| Tabards/pagnes/capes | Couleurs de ceinture/pagne, catégorie cape | Sprites de tissus avant/arrière, pendants flottants, tissus cérémoniels, animations, collisions et profondeur |
| Cuissards/genouillères/jambières | Couleur par catégorie ; V178 sépare la teinte proche/opposée mais pas encore la géométrie | Modèles anatomiques non uniformes, gauche/droite, boots, plaques souples/rigides, raccords de rig |
| Gauntlet | Registre V132, affichages, blockouts V139 | Géométries par référence, capot/boîtier/câble, intérieur, ouverture/fermeture, écran/symboles séparés |
| Wristblades | Arme et lame sur l'autre bras | Différentes longueurs/formes/nombres, gaine détachée, interpolation d'extension/rétraction, collisions de combat correspondantes |
| Medicomp | Fonction médicale du jeu, sans modèle cosmétique complet | Carcasse/boîte médicale, seringue, consommables, pose et interaction avec le vrai système de soin |
| Backpack | Ancrage du lanceur d'épaule | Vue arrière indépendante, sac dorsal, réservoir/accumulateur, alimentation plasma, câbles et joints |
| Plasmacaster | Canon de base et pigments | Socle, tourelle/bras articulé séparés, variantes de canon, rotation, laser et arrière |
| Prothèses | Références Bionic et Jotun, sans atlas fidèle | Main et bras interchangeables, raccord anatomique, broches, câbles, animations et sockets propres |
| Trophées/jewelry | Parures et trophées existants | Attaches par poitrine, hanche et dos, ossements/dents/chaînes mobiles et silhouettes officielles |

**Source visuelle par variante :** chaque nouvelle planche doit contenir : `sourceUrl`, titre du média, date/patch, classe compatible, vue face/profil/dos, image ou timecode de référence, statut `reference-confirmed` / `original` / `inferred`, manifest d'empreinte, rig et os, matériel, galerie QA. **Ne jamais changer le statut `validated` des atlas sans revue artistique humaine.**

## Pipeline 2D demandé (prochaine production)

1. **Fiche avant dessin :** classe PHG et DLC exact, premier et dernier matériau, plusieurs vues, dimensions en silhouettes comparées. Différencier screenshot PHG, archive officielle, prototype de jeu et concept cut-content.
2. **Planches détachées :** au moins tête/mandibules, dreads arrière et côtés, torse/abdomen, bassin, bras et avant-bras séparés, mains, cuisses, tibias, pieds, épaules G/D, coffre, pagne avant/arrière, gauntlet, medicomp, housing/lames, pack, joug et canon. Alpha correct et aucun accessoire coupé.
3. **Rig et compatibilité :** conserver os, pivots et `hunterRig` ; ajouter fiche de fitting par morph ; ne pas se contenter d'un étirement uniforme de la bitmap classique. Prioriser 256×384 pour la compatibilité avec les couches actuelles tant que les gabarits de production n'ont pas été révisés ; vérifier les sprites finalisés à l'échelle du jeu.
4. **Vues :** vraie projection dos et vue de face découvertes (pas un simple flip horizontal du profil), pose masqué/démasqué, ouverture du gauntlet, extensions wristblade, medicomp, montage du backpack, visée et impacts du plasmacaster. Vues gauche/droite de profil toujours nécessaires.
5. **États :** idle/run/jump/landing/attack/hit/death/cloak, masque mis/retiré, rétraction et extensions de lame, arêtes d'armure, teintes et couleurs séparées. Prothèse avec articulation et éventuels dommages.
6. **QA réelle :** placement des armures en 6 morphs et nouveaux corps, tests masquer/ôter masque, superposition du dos, film de pose, compatibilité replay/sauvegarde, capture navigateur en forge/Homeworld/HuntCanvas/The PIT ; contrôle visuel humain pour fidélité 1:1.

## Priorités

- **P0 (fonctionnel/provenance livré)** : références fiables, sélection de la silhouette approchée, persistance, audit du manque visuel. Reste validation CI/navigateur.
- **P0 art non livré** : morphologies manquantes (Scout H/F adultes et Berserker F), tête sans masque, vrais portraits et dos, variantes mask PHG majeures, rig des prothèses, backpack/canon.
- **P1** : asymétrie par bras et jambe, séparation medicomp/gauntlet/blades, tabards et pagnes avant/arrière, mouvements secondaires dreads et cape.
- **P2** : matériaux et peintures PHG complets, warpaints spécifiques et compatibilité restrictions par classe, trophées, miniatures validées, équivalent The PIT.

### Références de départ à recouper pour chaque sous-variante

- PHG présentation classes : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/
- PHG site officiel/patches : https://predator.illfonic.com/
- Patch 2.08 (Mottle/Dread est une **peau**, pas un style de predlocks) : https://forum.predator.illfonic.com/t/patch-notes-2-08/15883
- Patch 2.19 (teintes armure Requiem/Nova, huit teintes masques distinctes, Waves/Gator peau, six warpaints, trois formes de masque) : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975
- Patch 2.40 (Tank predlocks et biomask) : https://forum.predator.illfonic.com/t/patch-notes-2-40/28174
- Patch 2.42 (Bionic / Bone) : https://forum.predator.illfonic.com/t/patch-notes-2-42/28894
- DLC `Witch` avec **Drone** et **Dual Swords** : https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352
- Feral Spear (mention officielle 3.0.2) : https://forum.predator.illfonic.com/t/patch-notes-3-0-2-hotfix/34115
- DLC `Feral` : https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939
- DLC `Anubis` et arme `Eye of Ra` : https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078
- DLC `Jotun` : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412
- DLC `Father` : https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649
- Références locales précédentes : `docs/v113-customization-phg.md`, `docs/v129-phg-patch-cosmetics.md`, `docs/v141-phg-official-cosmetic-separation.md`, `app/game/data/phgOfficialCosmeticsV141.json`.

> **Légende statut :** « présent dans registre » ≠ « art prêt » ≠ « option graphique fonctionnelle » ≠ « fidélité 1:1 certifiée ». Le présent PR porte l'inventaire de référence, une sélection provisoire et sa persistance, pas un pack de nouveaux sprites.

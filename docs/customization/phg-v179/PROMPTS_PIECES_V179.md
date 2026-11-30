# V179 — Pièces modulaires et personnalisation

> Masques, gauntlets, Medicomp, prothèses, armures et segments de rig — **prompts, pas sprites livrés**. Les références visuelles multi-angles ne sont pas encore capturées. La fidélité 1:1 est l'objectif de contrôle, **pas une validation actuelle**.

**Généré depuis :** [app/game/phgCustomizationReferencesV177.ts](../../../app/game/phgCustomizationReferencesV177.ts) et [`PHG_SPRITE_PROMPT_MANIFEST_V179.json`](PHG_SPRITE_PROMPT_MANIFEST_V179.json). **Date :** 2026-11-30.

## Contrat commun

Les prompts incluent un cahier des charges partagé (master PNG transparent 1024×1536 quand le personnage tient dans un rig 256×384, pièces mobiles/masques de zone séparés, VUES réelles, SHA-256, pivots, validation humaine). Chaque prompt doit être utilisé avec captures officielles classées par ID et sans inventer de détails si une vue manque.

Un fichier = un sprite / calque / vue / pose / frame. Les sorties master ne sont jamais assimilées aux assets originaux du jeu PHG. Les sprites ne sont installés qu'après contrôle alpha, proportions, rig, classes, vues et identités visuelles.

## Index des 26 fiches

01. **Corpulence / silhouette** — `phg-slot-body` · P0 · official PHG category
02. **Tête sans masque / mandibules / yeux** — `phg-slot-face` · P0 · official PHG category
03. **Peau, tons et motifs** — `phg-slot-skin` · P1 · official PHG category
04. **Predlocks, longueurs et volumes** — `phg-slot-dreads` · P1 · official PHG category
05. **Anneaux, os, gaines, tresses par mèche** — `phg-slot-dread-ornaments` · P1 · project-expanded per-part editor
06. **Biomask : formes et visière** — `phg-slot-biomask` · P0 · official PHG category
07. **Mask shaders, warpaints et scars** — `phg-slot-mask-surface` · P1 · official PHG category
08. **Verres, laser et détérioration du biomask** — `phg-slot-mask-lenses` · P1 · project-expanded per-part editor
09. **Plastron / thorax / sangles** — `phg-slot-plastron` · P1 · project-expanded per-part editor
10. **Épaulettes gauche et droite** — `phg-slot-epaules` · P0 · project-expanded per-part editor
11. **Dorsale / backpack** — `phg-slot-dos` · P0 · project-expanded per-part editor
12. **Plasmacaster / épaulette / bras articulé** — `phg-slot-plasmacaster` · P0 · project-expanded per-part editor
13. **Gauntlet : boîtier, capot, afficheur** — `phg-slot-gauntlet` · P0 · project-expanded per-part editor
14. **Medicomp / kit médical** — `phg-slot-medicomp` · P0 · project-expanded per-part editor
15. **Wristblades / logement / lames** — `phg-slot-wristblades` · P0 · project-expanded per-part editor
16. **Shock Gauntlet Jotun** — `phg-slot-shock-gauntlet` · P0 · official PHG category
17. **Prothèses cybernétiques** — `phg-slot-protheses` · P0 · official PHG category
18. **Brassards des deux bras** — `phg-slot-brassards` · P1 · project-expanded per-part editor
19. **Pagne avant / arrière** — `phg-slot-pagne` · P1 · project-expanded per-part editor
20. **Tabard, ceinture, suspentes** — `phg-slot-tabard` · P1 · project-expanded per-part editor
21. **Cuissards gauche / droite** — `phg-slot-cuissard` · P1 · project-expanded per-part editor
22. **Genouillères gauche / droite** — `phg-slot-genou` · P1 · project-expanded per-part editor
23. **Jambières, tibias, bottes** — `phg-slot-jambieres` · P1 · project-expanded per-part editor
24. **Filet corporel** — `phg-slot-filet` · P1 · project-expanded per-part editor
25. **Trophées et décorations portées** — `phg-slot-trophees` · P1 · official PHG category
26. **Cape et tissus dorsaux** — `phg-slot-cape` · P1 · project-expanded per-part editor

---

## 01 — Corpulence / silhouette (`phg-slot-body`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/slot/body/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Nouveaux dessins pour Scout adulte, Berserker féminin, Oni, Jotun, Father, etc. en 2 orientations

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Corpulence / silhouette » (identifiant body). Elle n'est à ce jour que « existing-partial » dans le registre V177 : 6 silhouettes, choix de gabarit de référence. MANQUANT IDENTIFIÉ : Nouveaux dessins pour Scout adulte, Berserker féminin, Oni, Jotun, Father, etc. en 2 orientations. Référence PHG de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/.
DESCRIPTION ARTISTIQUE PRÉCISE : Recréer les proportions du corps intégral par sous-pièces articulées ; comparer Hunter/Scout/Berserker PHG à sexe/âge identiques et NE JAMAIS traiter une classe de jeu comme une race biologique.
CALQUES OBLIGATOIRES : Anatomie nue; Tête; Torso; Pelvis; Bras/mains G et D; Jambes/pieds G et D; Filet éventuel. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : pose anatomique neutre, course, extension musculaire, assis/accroupi, hit. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 02 — Tête sans masque / mandibules / yeux (`phg-slot-face`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Crâne sans biomask · Mandibules individuelles (2 paires si la référence les montre) · Tusks et dents · Paupières/yeux · Articulations mandibulaires · Cicatrices attestées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/face/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Têtes PHG spécifiques, os, mâchoires, yeux, cicatrices faciales

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Tête sans masque / mandibules / yeux » (identifiant face). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Visage découvert, 2 variantes de tête, couleurs. MANQUANT IDENTIFIÉ : Têtes PHG spécifiques, os, mâchoires, yeux, cicatrices faciales. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Rendre les mandibules et le museau authentiques à la variante montrée ; bouche fermée, entrouverte, rugissement ; masque retiré réellement compatible avec le crâne sous-jacent.
CALQUES OBLIGATOIRES : Crâne sans biomask; Mandibules individuelles (2 paires si la référence les montre); Tusks et dents; Paupières/yeux; Articulations mandibulaires; Cicatrices attestées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : mandibules fermées, souffle, ouverture, rugissement, yeux clignés, cicatrice. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 03 — Peau, tons et motifs (`phg-slot-skin`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-08/15883

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Masque de couleur peau · Motif primaire · Motif secondaire · Transitions ventre/membres · Zones organiques non colorées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/skin/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Motifs PHG authentifiés et palettes par classe : Gator, Mottle, Aurora, Terror, Slice, Virus

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Peau, tons et motifs » (identifiant skin). Elle n'est à ce jour que « existing-partial » dans le registre V177 : 8 bases, motifs de projet et pigments. MANQUANT IDENTIFIÉ : Motifs PHG authentifiés et palettes par classe : Gator, Mottle, Aurora, Terror, Slice, Virus. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-08/15883.
DESCRIPTION ARTISTIQUE PRÉCISE : Produire une surface organique propre au shader officiel : enregistrer palette et répartition des zones depuis la capture source, sans transformer une teinte de biomask en peau. Gator/Mottle/Aurora et autres doivent rester des variantes distinctes.
CALQUES OBLIGATOIRES : Masque de couleur peau; Motif primaire; Motif secondaire; Transitions ventre/membres; Zones organiques non colorées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : sous-couche originale, motif primaire, secondaire, pigment en dégradé, alpha. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 04 — Predlocks, longueurs et volumes (`phg-slot-dreads`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-39/27316

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Racines et cuir chevelu · Groupes latéraux proches/éloignés · Mèches centrales arrière · Pointes détachées · Tressage et ligatures vérifiés.

**Chemin de production suggéré :** `art-source/phg-v179/slot/dreads/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Thicker/Thinner, Alpha, Young Blood, Viking, Tank et nouvelles géométries par classe

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Predlocks, longueurs et volumes » (identifiant dreads). Elle n'est à ce jour que « existing-partial » dans le registre V177 : 8 coiffures et couleurs. MANQUANT IDENTIFIÉ : Thicker/Thinner, Alpha, Young Blood, Viking, Tank et nouvelles géométries par classe. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-39/27316.
DESCRIPTION ARTISTIQUE PRÉCISE : Reproduire nombre, diamètre, longueur, implantation, poids et anneaux réels sur 3/4 ET dos. Éviter toute symétrisation ou copie de cheveux humains.
CALQUES OBLIGATOIRES : Racines et cuir chevelu; Groupes latéraux proches/éloignés; Mèches centrales arrière; Pointes détachées; Tressage et ligatures vérifiés. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : au repos, mouvement horizontal, saut, réception, recul, vue de dos. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 05 — Anneaux, os, gaines, tresses par mèche (`phg-slot-dread-ornaments`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-39/27316

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Anneaux unité par unité · Os / bijoux · Gaines et manchons · Attaches au cuir chevelu · Perles et attaches de dos.

**Chemin de production suggéré :** `art-source/phg-v179/slot/dread-ornaments/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Accessoires détachés sur chaque mèche, attaches visibles de dos

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Anneaux, os, gaines, tresses par mèche » (identifiant dread-ornaments). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Quelques coiffures avec anneaux peints. MANQUANT IDENTIFIÉ : Accessoires détachés sur chaque mèche, attaches visibles de dos. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-39/27316.
DESCRIPTION ARTISTIQUE PRÉCISE : Chaque anneau doit s'accrocher sur une mèche propre ; ajouter des couches avec rotation d'attache, jamais des anneaux flottants collés au torse.
CALQUES OBLIGATOIRES : Anneaux unité par unité; Os / bijoux; Gaines et manchons; Attaches au cuir chevelu; Perles et attaches de dos. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : fixation, oscillation, rotation inertielle, collision tête et épaule. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 06 — Biomask : formes et visière (`phg-slot-biomask`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Coque externe · Partie mandibulaire du masque · Respirateur si attesté · Oculaires · Attaches latérales · Doublure et arête dorsale.

**Chemin de production suggéré :** `art-source/phg-v179/slot/biomask/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Modèles PHG restants, variantes Rebreather / Bone / Tank / Mr. Black

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Biomask : formes et visière » (identifiant biomask). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Masques, concepts et retrait. MANQUANT IDENTIFIÉ : Modèles PHG restants, variantes Rebreather / Bone / Tank / Mr. Black. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
DESCRIPTION ARTISTIQUE PRÉCISE : Contrôler silhouette de profil, vue frontale, trous de vision, joint inférieur, provenance propre à chaque modèle ; restaurer texture neutre + tintes séparées.
CALQUES OBLIGATOIRES : Coque externe; Partie mandibulaire du masque; Respirateur si attesté; Oculaires; Attaches latérales; Doublure et arête dorsale. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : retiré, présentation en main, posé, activation laser, abîmé. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 07 — Mask shaders, warpaints et scars (`phg-slot-mask-surface`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Base neutre · Carte R/G/B de zones pigmentées · Warpaint PHG exact · Scar/decal PHG exact · Carte d'usure séparée.

**Chemin de production suggéré :** `art-source/phg-v179/slot/mask-surface/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Masques de zone par modèle, pigments officiels et compatibilités

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Mask shaders, warpaints et scars » (identifiant mask-surface). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Teintes et calques de marques partiels. MANQUANT IDENTIFIÉ : Masques de zone par modèle, pigments officiels et compatibilités. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
DESCRIPTION ARTISTIQUE PRÉCISE : Warpaint et Scar sont des overlays spécifiques à une forme de masque : respecter les compatibilités PHG, notamment Pirate ; garder un masque vierge inchangé lorsque l'overlay est retiré.
CALQUES OBLIGATOIRES : Base neutre; Carte R/G/B de zones pigmentées; Warpaint PHG exact; Scar/decal PHG exact; Carte d'usure séparée. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : mask vierge, peinture A/B, cicatrice, érosion, nettoyage. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 08 — Verres, laser et détérioration du biomask (`phg-slot-mask-lenses`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Oculaire gauche · Oculaire droit · Émetteur laser, trois points si référencé · Carte de lumière · Dégâts en plusieurs états.

**Chemin de production suggéré :** `art-source/phg-v179/slot/mask-lenses/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Vitrages par modèle, destruction sur vues avant/arrière

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Verres, laser et détérioration du biomask » (identifiant mask-lenses). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Laser / teintes / dommages. MANQUANT IDENTIFIÉ : Vitrages par modèle, destruction sur vues avant/arrière. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Oculaires correctement alignés sur les prises de vue ; distincts des trois points du laser et du viseur du plasma ; fissures et lumières pilotables.
CALQUES OBLIGATOIRES : Oculaire gauche; Oculaire droit; Émetteur laser, trois points si référencé; Carte de lumière; Dégâts en plusieurs états. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : lueur éteinte, veille, visée, dommage, brisé. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 09 — Plastron / thorax / sangles (`phg-slot-plastron`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Plaque principale · Plaques latérales · Sangles arrière · Boucles/rivets · Harnais dessous · Dos du harnais.

**Chemin de production suggéré :** `art-source/phg-v179/slot/plastron/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Styles PHG par classe, harnais séparés, sangles indépendantes

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Plastron / thorax / sangles » (identifiant plastron). Elle n'est à ce jour que « existing-partial » dans le registre V177 : 4 plaques de poitrine, teintes 3 zones. MANQUANT IDENTIFIÉ : Styles PHG par classe, harnais séparés, sangles indépendantes. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Garder un torse et des plaques séparés ; lire contour de poitrine même sans masque, straps arrière réels, clamp aux corps lourd/mince.
CALQUES OBLIGATOIRES : Plaque principale; Plaques latérales; Sangles arrière; Boucles/rivets; Harnais dessous; Dos du harnais. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, bras levé, garde, inclinaison torse, choc. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 10 — Épaulettes gauche et droite (`phg-slot-epaules`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Coque épaule gauche · Coque épaule droite · Sangle et charnière · Socle plasmacaster si atteste · Parures indépendantes.

**Chemin de production suggéré :** `art-source/phg-v179/slot/epaules/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Épaulières réellement asymétriques, attaches et supports de canon

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Épaulettes gauche et droite » (identifiant epaules). Elle n'est à ce jour que « existing-partial » dans le registre V177 : 4 styles d'épaule, même famille dans le rig. MANQUANT IDENTIFIÉ : Épaulières réellement asymétriques, attaches et supports de canon. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Asymétrie gauche/droite obligatoire : le socle du canon ne remplace pas la coque, et le bras doit conserver l'amplitude de combat.
CALQUES OBLIGATOIRES : Coque épaule gauche; Coque épaule droite; Sangle et charnière; Socle plasmacaster si atteste; Parures indépendantes. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : bras au repos, extension bras, visée, chute, riposte. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 11 — Dorsale / backpack (`phg-slot-dos`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Harnais dorsal · Backpack/carter · Réservoir ou unité d'énergie si visible · Câbles flexibles · Connecteur du bras caster · Fixations sur ceinture.

**Chemin de production suggéré :** `art-source/phg-v179/slot/dos/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Sprite dorsal de dos, sac, modules d'énergie, attaches et câbles

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Dorsale / backpack » (identifiant dos). Elle n'est à ce jour que « reference-only » dans le registre V177 : Points d'ancrage de l'équipement. MANQUANT IDENTIFIÉ : Sprite dorsal de dos, sac, modules d'énergie, attaches et câbles. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Vraie vue arrière dessinée d'après capture ; pas de symétrie d'un profil 2D ni d'invention de backpack sur les classes n'en montrant pas. Relier câbles et attachages au pelvis.
CALQUES OBLIGATOIRES : Harnais dorsal; Backpack/carter; Réservoir ou unité d'énergie si visible; Câbles flexibles; Connecteur du bras caster; Fixations sur ceinture. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : immobile de dos, torsion, camouflage, tir canon, déploiement accessoires. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 12 — Plasmacaster / épaulette / bras articulé (`phg-slot-plasmacaster`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Base shoulder mount · Bras supérieur · Bras inférieur · Yoke/tête · Canon · Barillet/bouche · Verres/viseurs et laser · FX de tir séparés.

**Chemin de production suggéré :** `art-source/phg-v179/slot/plasmacaster/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Variantes de canon/joug/laser séparées par classe, vues arrière

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Plasmacaster / épaulette / bras articulé » (identifiant plasmacaster). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Canon et couleurs de pièces. MANQUANT IDENTIFIÉ : Variantes de canon/joug/laser séparées par classe, vues arrière. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Conserver séparés ses six degrés de composants (monture, bras, tête, canon, bouche, laser) et produire sa silhouette vue de dos ainsi que ses pivots d'articulation.
CALQUES OBLIGATOIRES : Base shoulder mount; Bras supérieur; Bras inférieur; Yoke/tête; Canon; Barillet/bouche; Verres/viseurs et laser; FX de tir séparés. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : rangement, déploiement, visée haut/bas, charge, feu, refroidissement. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 13 — Gauntlet : boîtier, capot, afficheur (`phg-slot-gauntlet`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Carcasse/cuff · Capot/charnière · Écran ouvert · Afficheur/écritures · Éclairage · Câbles et boutons · Contour intérieur.

**Chemin de production suggéré :** `art-source/phg-v179/slot/gauntlet/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Façades et mécanismes PHG vérifiés 1:1, animations d'ouverture/fermeture

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Gauntlet : boîtier, capot, afficheur » (identifiant gauntlet). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Catalogue V132, rig V139, teintes V146. MANQUANT IDENTIFIÉ : Façades et mécanismes PHG vérifiés 1:1, animations d'ouverture/fermeture. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Capot réellement articulé et boîtier aligné à l'avant-bras; afficher intérieur, écran lisible en jeu, rotation ouverte / fermée, sans y fusionner le Medicomp ou Shock Gauntlet.
CALQUES OBLIGATOIRES : Carcasse/cuff; Capot/charnière; Écran ouvert; Afficheur/écritures; Éclairage; Câbles et boutons; Contour intérieur. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : capot fermé, 25%/50%/75%/100% ouvert, scan/hologramme, refermé. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 14 — Medicomp / kit médical (`phg-slot-medicomp`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Malle ou trousse médicale distincte · Injecteur · Aiguille ou consommable · Ampoule/seringue si montrée · Main d'interaction · FX de guérison séparé.

**Chemin de production suggéré :** `art-source/phg-v179/slot/medicomp/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Outil médical détaché du gauntlet, injecteur, consommable et animations

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Medicomp / kit médical » (identifiant medicomp). Elle n'est à ce jour que « reference-only » dans le registre V177 : Fonction de soins en jeu. MANQUANT IDENTIFIÉ : Outil médical détaché du gauntlet, injecteur, consommable et animations. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Outil médical séparé de l'ordinateur de poignet ; inventorier les pièces vues en PHG/films, états fermeture/préparation/injection/retrait et consommation sans inventer un modèle canonique.
CALQUES OBLIGATOIRES : Malle ou trousse médicale distincte; Injecteur; Aiguille ou consommable; Ampoule/seringue si montrée; Main d'interaction; FX de guérison séparé. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : équipé, sortie du rangement, préparation, injection, rangement. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 15 — Wristblades / logement / lames (`phg-slot-wristblades`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Logement/lames rétractées · Lame gauche · Lame droite · Lame(s) additionnelle(s) attestée(s) · Verrous/glissières · Déploiement/retrait.

**Chemin de production suggéré :** `art-source/phg-v179/slot/wristblades/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Longueurs, nombres, pointes et cinématique d'extension indépendantes

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Wristblades / logement / lames » (identifiant wristblades). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Wristblades sur l'autre avant-bras, couleurs. MANQUANT IDENTIFIÉ : Longueurs, nombres, pointes et cinématique d'extension indépendantes. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Une image par pièce mobile, logement et lames non fusionnés, longueur et nombre suivis par la référence (pas toujours deux), états rentré / 25 / 50 / 75 / 100 %
CALQUES OBLIGATOIRES : Logement/lames rétractées; Lame gauche; Lame droite; Lame(s) additionnelle(s) attestée(s); Verrous/glissières; Déploiement/retrait. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : rétracté, sortie 25/50/75/100%, impact/parade, rétraction. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 16 — Shock Gauntlet Jotun (`phg-slot-shock-gauntlet`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Boîtier d'impact · Manivelles mécaniques · Parties mobiles · Émetteur ultrasonique · Anneaux d'onde séparés · Attaches main prothétique si attestées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/shock-gauntlet/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Arme PHG spécifique : onde sonique, boîtier, VFX et gameplay, distincte du medicomp

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Shock Gauntlet Jotun » (identifiant shock-gauntlet). Elle n'est à ce jour que « reference-only » dans le registre V177 : Aucun asset propre validé. MANQUANT IDENTIFIÉ : Arme PHG spécifique : onde sonique, boîtier, VFX et gameplay, distincte du medicomp. Référence PHG de départ : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412.
DESCRIPTION ARTISTIQUE PRÉCISE : Partie mécanique de Jotun : cranks + intégration plasma documentés, VFX ultrasonique indépendant, ne pas en faire un brassard médical.
CALQUES OBLIGATOIRES : Boîtier d'impact; Manivelles mécaniques; Parties mobiles; Émetteur ultrasonique; Anneaux d'onde séparés; Attaches main prothétique si attestées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : manivelle, charge ultrasonique, onde, recul, repos. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 17 — Prothèses cybernétiques (`phg-slot-protheses`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Membre organique sain · Moignon/transition si visible · Prothèse de main · Chaque articulation et piston attestés · Câbles/fils · Porte-armes et gantelets compatibles.

**Chemin de production suggéré :** `art-source/phg-v179/slot/protheses/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Bras, main, articulation, prises, cicatrice et variantes de finition

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Prothèses cybernétiques » (identifiant protheses). Elle n'est à ce jour que « reference-only » dans le registre V177 : Références Bionic / Jotun. MANQUANT IDENTIFIÉ : Bras, main, articulation, prises, cicatrice et variantes de finition. Référence PHG de départ : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412.
DESCRIPTION ARTISTIQUE PRÉCISE : Conserver exactement l'anatomie amputée attestée (main Jotun) et les raccords mécaniques visibles ; aucun bras complet ou doigts additionnels imaginés sans captures PHG.
CALQUES OBLIGATOIRES : Membre organique sain; Moignon/transition si visible; Prothèse de main; Chaque articulation et piston attestés; Câbles/fils; Porte-armes et gantelets compatibles. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, flexion de doigts, contraction/griffe, frappe, blessure. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 18 — Brassards des deux bras (`phg-slot-brassards`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Brassard gauche · Brassard droit · Sangles · Surplis/plaques · Couvercles · Réserves de déplacement wristblade/gauntlet.

**Chemin de production suggéré :** `art-source/phg-v179/slot/brassards/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Géométries indépendantes gauche/droite et raccord avec prothèse

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Brassards des deux bras » (identifiant brassards). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Bracer, gauntlet, wristblades. MANQUANT IDENTIFIÉ : Géométries indépendantes gauche/droite et raccord avec prothèse. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Chaque avant-bras a son registre : ordinateur sur proche, wristblades sur opposé dans notre rig actuel ; options symétriques peuvent exister par projet mais ne doivent pas être présentées comme officielles.
CALQUES OBLIGATOIRES : Brassard gauche; Brassard droit; Sangles; Surplis/plaques; Couvercles; Réserves de déplacement wristblade/gauntlet. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : coude plié, extension, garde, animation ordinateur. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 19 — Pagne avant / arrière (`phg-slot-pagne`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Pagne avant · Pagne arrière · Ceinture · Ties/nœuds · Pendants · Doublure.

**Chemin de production suggéré :** `art-source/phg-v179/slot/pagne/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Étoffes avant et arrière indépendantes, mouvement de tissu

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Pagne avant / arrière » (identifiant pagne). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Belt, pagne, couleurs. MANQUANT IDENTIFIÉ : Étoffes avant et arrière indépendantes, mouvement de tissu. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Deux pans tissus séparés, accroches réelles, ombres et motifs source ; animation de tissu compatible course/saut et masquage des cuissards.
CALQUES OBLIGATOIRES : Pagne avant; Pagne arrière; Ceinture; Ties/nœuds; Pendants; Doublure. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, course, saut, vent, freinage, crouch. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 20 — Tabard, ceinture, suspentes (`phg-slot-tabard`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Panneau avant · Panneau arrière · Motifs attestés · Sangles et pinces · Bordure · Panneaux latéraux.

**Chemin de production suggéré :** `art-source/phg-v179/slot/tabard/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Tabards rigides ou textiles, longueur et motif indépendants

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Tabard, ceinture, suspentes » (identifiant tabard). Elle n'est à ce jour que « reference-only » dans le registre V177 : Ceinture et pagne communs. MANQUANT IDENTIFIÉ : Tabards rigides ou textiles, longueur et motif indépendants. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Distinguer un tabard réel présent sur le costume source d'une extension d'atelier originale ; ne pas ajouter un tabard à toutes les classes PHG.
CALQUES OBLIGATOIRES : Panneau avant; Panneau arrière; Motifs attestés; Sangles et pinces; Bordure; Panneaux latéraux. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, rotation, course, accroupi, saut, attaque. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 21 — Cuissards gauche / droite (`phg-slot-cuissard`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Cuissard gauche · Cuissard droit · Sangles · Fermoirs · Plaques articulées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/cuissard/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Silhouettes asymétriques par type de corps

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Cuissards gauche / droite » (identifiant cuissard). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Couleurs et plaque de cuisse. MANQUANT IDENTIFIÉ : Silhouettes asymétriques par type de corps. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Gauche/droite distincts, cône du muscle et attaches sous le plastron ; pièces interchangeables seulement après QA anatomique.
CALQUES OBLIGATOIRES : Cuissard gauche; Cuissard droit; Sangles; Fermoirs; Plaques articulées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, marche, course, lever jambe, hit. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 22 — Genouillères gauche / droite (`phg-slot-genou`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Genouillère gauche · Genouillère droite · Pivot · Lanière · Protubérances attestées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/genou/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Familles de plaques physiques et articulation

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Genouillères gauche / droite » (identifiant genou). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Pièce genou et pigments. MANQUANT IDENTIFIÉ : Familles de plaques physiques et articulation. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Genouillères par jambe, pivot local et volume qui suit flexion ; vérifier déformations lors des coups de pied.
CALQUES OBLIGATOIRES : Genouillère gauche; Genouillère droite; Pivot; Lanière; Protubérances attestées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : angle 0°/45°/90°, réception, pied frappant, choc. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 23 — Jambières, tibias, bottes (`phg-slot-jambieres`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Jambière gauche proche · Jambière droite éloignée · Sangles de cheville · Plaques de tibia · Bottes/pieds si attestés · Pivot de genou.

**Chemin de production suggéré :** `art-source/phg-v179/slot/jambieres/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Géométries propres PHG, griffes, fixations et variantes de bottes

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Jambières, tibias, bottes » (identifiant jambieres). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Jambière teinte et offsets par corps. MANQUANT IDENTIFIÉ : Géométries propres PHG, griffes, fixations et variantes de bottes. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Jambière proche et opposée en géométries indépendantes ; V178 ne sépare aujourd'hui que les couleurs et non les meshes ; contrôler chevilles et bottes.
CALQUES OBLIGATOIRES : Jambière gauche proche; Jambière droite éloignée; Sangles de cheville; Plaques de tibia; Bottes/pieds si attestés; Pivot de genou. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : course, saut, accroupi, esquive, impact tibia. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 24 — Filet corporel (`phg-slot-filet`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Filet buste · Filet bassin · Filets bras G/D · Filets jambes G/D · Accroches · Déchirures seulement si attestées.

**Chemin de production suggéré :** `art-source/phg-v179/slot/filet/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Densité, déchirures et couleurs localisées

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Filet corporel » (identifiant filet). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Calques filet selon morph. MANQUANT IDENTIFIÉ : Densité, déchirures et couleurs localisées. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Éviter l'effet maillage plaqué uniformément : reproduire de vrais trous, bandes et ruptures de maille source, avec alpha transparent entre les fils.
CALQUES OBLIGATOIRES : Filet buste; Filet bassin; Filets bras G/D; Filets jambes G/D; Accroches; Déchirures seulement si attestées. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : tendu, plié, ombre, mouvement sous pièces, déchirure si attestée. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 25 — Trophées et décorations portées (`phg-slot-trophees`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG category.

**Calques distincts :** Crâne/tête de proie si référencé · Vertèbres · Anneaux de suspension · Lien/corde · Accroches torse, hanche et dos.

**Chemin de production suggéré :** `art-source/phg-v179/slot/trophees/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Points d'attache sur hanche, poitrine, dos et animation

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Trophées et décorations portées » (identifiant trophees). Elle n'est à ce jour que « existing-partial » dans le registre V177 : Trophées et parures. MANQUANT IDENTIFIÉ : Points d'attache sur hanche, poitrine, dos et animation. Référence PHG de départ : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
DESCRIPTION ARTISTIQUE PRÉCISE : Ne pas inventer espèces de proies ou symboles : reproduire seulement les trophées attestés, avec attaches et poids réel indépendants du corps.
CALQUES OBLIGATOIRES : Crâne/tête de proie si référencé; Vertèbres; Anneaux de suspension; Lien/corde; Accroches torse, hanche et dos. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos accroché, course, prise en main, gravité, vent. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La famille de cosmétiques ou d'équipement est attestée dans PHG, mais pas forcément la liberté de modifier séparément chacune des sous-pièces. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 26 — Cape et tissus dorsaux (`phg-slot-cape`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. project-expanded per-part editor.

**Calques distincts :** Tissu face avant · Doublure · Panneaux arrière · Collet · Sangles/agrafe · Franges et pans animables.

**Chemin de production suggéré :** `art-source/phg-v179/slot/cape/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Sprite de dos, simulation, masquage et poses

### Prompt principal à copier

```text
OBJECTIF : pour le projet Yautja — La Longue Chasse, produire une nouvelle famille de sprites 2D isolés « Cape et tissus dorsaux » (identifiant cape). Elle n'est à ce jour que « reference-only » dans le registre V177 : Entrée couleur cape dans le catalogue. MANQUANT IDENTIFIÉ : Sprite de dos, simulation, masquage et poses. Référence PHG de départ : https://predator.illfonic.com/.
DESCRIPTION ARTISTIQUE PRÉCISE : Vraies vues de dos et de profil obligatoires si cape visible ; pas de cape par défaut pour Father sur la seule foi d'une autre représentation.
CALQUES OBLIGATOIRES : Tissu face avant; Doublure; Panneaux arrière; Collet; Sangles/agrafe; Franges et pans animables. Chacun doit être un PNG transparent indépendant, à son pivot osseux propre, avec plan de couche arrière/avant et emplacements de fixation. Ne pas générer des copies sans différences. 
ÉTATS VISUELS : repos, course, tour, saut, rafale, chute. Chaque état est à enregistrer sans changer le nombre de composants ; états de dommage seulement si la source en montre ou si marqués créations originales. Prévoir corps Hunter/Scout/Berserker et variantes spéciales de proportions différentes, sans étirer mécaniquement l'image.
VÉRIFICATION DES SOURCES : La granularité gauche/droite ou le découpage détaillé est une extension propre à notre jeu ; ne pas la présenter comme une option de menu native PHG. Le document du patch ne remplace pas des captures d'angles ; relever précisément la source et le modèle pour chaque version. Respecter la même palette, l'usure, la matière, le tissage, la gravure, les raccords et l'asymétrie. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- geometry from actual source, not only class name
- independent layer and matching pivot
- render same in three systems
- future The PIT ready after animation review
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.


---

**Fermeture du lot :** attester chaque asset avec source, angle, pivot, alpha, hash SHA-256 et preuve de rendu effectif en Forge, Homeworld, HuntCanvas et The PIT. Un prompt créé n'implique aucune livraison graphique.

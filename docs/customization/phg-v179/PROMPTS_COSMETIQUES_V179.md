# V179 — Variantes cosmétiques officielles PHG

> Formes, teintes, peintures et différences de catégorie — **prompts, pas sprites livrés**. Les références visuelles multi-angles ne sont pas encore capturées. La fidélité 1:1 est l'objectif de contrôle, **pas une validation actuelle**.

**Généré depuis :** [app/game/phgCustomizationReferencesV177.ts](../../../app/game/phgCustomizationReferencesV177.ts) et [`PHG_SPRITE_PROMPT_MANIFEST_V179.json`](PHG_SPRITE_PROMPT_MANIFEST_V179.json). **Date :** 2026-11-30.

## Contrat commun

Les prompts incluent un cahier des charges partagé (master PNG transparent 1024×1536 quand le personnage tient dans un rig 256×384, pièces mobiles/masques de zone séparés, VUES réelles, SHA-256, pivots, validation humaine). Chaque prompt doit être utilisé avec captures officielles classées par ID et sans inventer de détails si une vue manque.

Un fichier = un sprite / calque / vue / pose / frame. Les sorties master ne sont jamais assimilées aux assets originaux du jeu PHG. Les sprites ne sont installés qu'après contrôle alpha, proportions, rig, classes, vues et identités visuelles.

## Index des 34 fiches

01. **Mr. Black** — `phg-cosmetic-mask-mr-black` · P0 · official PHG mask-shape
02. **City Hunter Rebreather** — `phg-cosmetic-mask-city-rebreather` · P0 · official PHG mask-shape
03. **Saber (Dutch’s Shoulder Pauldron)** — `phg-cosmetic-mask-saber` · P0 · official PHG mask-shape
04. **Tank** — `phg-cosmetic-mask-tank` · P0 · official PHG mask-shape
05. **Bone** — `phg-cosmetic-mask-bone` · P0 · official PHG mask-shape
06. **Requiem** — `phg-cosmetic-armor-requiem` · P1 · official PHG armor-tint
07. **Nova** — `phg-cosmetic-armor-nova` · P1 · official PHG armor-tint
08. **Requiem** — `phg-cosmetic-mask-tint-requiem` · P1 · official PHG mask-tint
09. **Nova** — `phg-cosmetic-mask-tint-nova` · P1 · official PHG mask-tint
10. **Ogre** — `phg-cosmetic-mask-tint-ogre` · P1 · official PHG mask-tint
11. **Instinct** — `phg-cosmetic-mask-tint-instinct` · P1 · official PHG mask-tint
12. **Glypic** — `phg-cosmetic-mask-tint-glypic` · P1 · official PHG mask-tint
13. **Tyrant** — `phg-cosmetic-mask-tint-tyrant` · P1 · official PHG mask-tint
14. **Warlord** — `phg-cosmetic-mask-tint-warlord` · P1 · official PHG mask-tint
15. **Paroxysm** — `phg-cosmetic-mask-tint-paroxysm` · P1 · official PHG mask-tint
16. **Terror** — `phg-cosmetic-skin-terror` · P1 · official PHG skin-pattern
17. **Slice** — `phg-cosmetic-skin-slice` · P1 · official PHG skin-pattern
18. **Virus** — `phg-cosmetic-skin-virus` · P1 · official PHG skin-pattern
19. **Waves (Gator)** — `phg-cosmetic-skin-waves-gator` · P1 · official PHG skin-pattern
20. **Aurora** — `phg-cosmetic-skin-aurora` · P1 · official PHG skin-pattern
21. **Mottle/Dread** — `phg-cosmetic-skin-mottle-dread` · P1 · official PHG skin-pattern
22. **Tank** — `phg-cosmetic-predlocks-tank` · P0 · official PHG predlocks
23. **Waves** — `phg-cosmetic-warpaint-waves` · P1 · official PHG warpaint
24. **Sun** — `phg-cosmetic-warpaint-sun` · P1 · official PHG warpaint
25. **Erode** — `phg-cosmetic-warpaint-erode` · P1 · official PHG warpaint
26. **Cortex** — `phg-cosmetic-warpaint-cortex` · P1 · official PHG warpaint
27. **Retch** — `phg-cosmetic-warpaint-retch` · P1 · official PHG warpaint
28. **Attend** — `phg-cosmetic-warpaint-attend` · P1 · official PHG warpaint
29. **Shock Gauntlet** — `phg-cosmetic-weapon-shock-gauntlet` · P0 · official PHG weapon
30. **Eye of Ra (Anubis)** — `phg-cosmetic-weapon-eye-of-ra` · P0 · official PHG weapon
31. **Dual Swords** — `phg-cosmetic-weapon-dual-swords` · P0 · official PHG weapon
32. **Feral Spear** — `phg-cosmetic-weapon-feral-spear` · P0 · official PHG weapon
33. **Yautja Sword** — `phg-cosmetic-weapon-yautja-sword` · P0 · official PHG weapon
34. **Drone (Witch)** — `phg-cosmetic-gear-witch-drone` · P0 · official PHG gear

---

## 01 — Mr. Black (`phg-cosmetic-mask-mr-black`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-shape.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-mr-black/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Mr. Black » (mask-mr-black) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-shape, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Masque Mr. Black : refaire exactement la géométrie de la version PHG ; documenter rainures, volumes respirateur, surface oculaire, fixations, mâchoire et coupe de profil. Le masque « Saber » est répertorié dans le patch 2.19 avec la précision d'origine « Dutch's Shoulder Pauldron », à conserver comme provenance sans supposer que son dessin est une épaulette dans le jeu.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 02 — City Hunter Rebreather (`phg-cosmetic-mask-city-rebreather`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-shape.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-city-rebreather/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « City Hunter Rebreather » (mask-city-rebreather) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-shape, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Masque City Hunter Rebreather : refaire exactement la géométrie de la version PHG ; documenter rainures, volumes respirateur, surface oculaire, fixations, mâchoire et coupe de profil. Le masque « Saber » est répertorié dans le patch 2.19 avec la précision d'origine « Dutch's Shoulder Pauldron », à conserver comme provenance sans supposer que son dessin est une épaulette dans le jeu.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 03 — Saber (Dutch’s Shoulder Pauldron) (`phg-cosmetic-mask-saber`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-shape.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-saber/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Saber (Dutch’s Shoulder Pauldron) » (mask-saber) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-shape, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Masque Saber (Dutch’s Shoulder Pauldron) : refaire exactement la géométrie de la version PHG ; documenter rainures, volumes respirateur, surface oculaire, fixations, mâchoire et coupe de profil. Le masque « Saber » est répertorié dans le patch 2.19 avec la précision d'origine « Dutch's Shoulder Pauldron », à conserver comme provenance sans supposer que son dessin est une épaulette dans le jeu.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 04 — Tank (`phg-cosmetic-mask-tank`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-40/28174

**Couverture visée :** left · right · front · back. official PHG mask-shape.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tank/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Tank » (mask-tank) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-shape, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-40/28174.
PRIORITÉ EXACTE : Masque Tank : refaire exactement la géométrie de la version PHG ; documenter rainures, volumes respirateur, surface oculaire, fixations, mâchoire et coupe de profil. Le masque « Saber » est répertorié dans le patch 2.19 avec la précision d'origine « Dutch's Shoulder Pauldron », à conserver comme provenance sans supposer que son dessin est une épaulette dans le jeu.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 05 — Bone (`phg-cosmetic-mask-bone`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-42/28894

**Couverture visée :** left · right · front · back. official PHG mask-shape.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-bone/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Bone » (mask-bone) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-shape, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-42/28894.
PRIORITÉ EXACTE : Masque Bone : refaire exactement la géométrie de la version PHG ; documenter rainures, volumes respirateur, surface oculaire, fixations, mâchoire et coupe de profil. Le masque « Saber » est répertorié dans le patch 2.19 avec la précision d'origine « Dutch's Shoulder Pauldron », à conserver comme provenance sans supposer que son dessin est une épaulette dans le jeu.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 06 — Requiem (`phg-cosmetic-armor-requiem`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG armor-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/armor-requiem/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Requiem » (armor-requiem) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE armor-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte d'ARMURE « Requiem » : capturer sur plastron, épaules, bracers et jambes à lumière identique ; générer palette neutre, 3-zone tint map et atlas micro-usure séparés, aucun biomask ténébré par confusion des canaux.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 07 — Nova (`phg-cosmetic-armor-nova`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG armor-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/armor-nova/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Nova » (armor-nova) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE armor-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte d'ARMURE « Nova » : capturer sur plastron, épaules, bracers et jambes à lumière identique ; générer palette neutre, 3-zone tint map et atlas micro-usure séparés, aucun biomask ténébré par confusion des canaux.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 08 — Requiem (`phg-cosmetic-mask-tint-requiem`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-requiem/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Requiem » (mask-tint-requiem) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Requiem » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 09 — Nova (`phg-cosmetic-mask-tint-nova`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-nova/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Nova » (mask-tint-nova) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Nova » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 10 — Ogre (`phg-cosmetic-mask-tint-ogre`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-ogre/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Ogre » (mask-tint-ogre) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Ogre » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 11 — Instinct (`phg-cosmetic-mask-tint-instinct`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-instinct/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Instinct » (mask-tint-instinct) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Instinct » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 12 — Glypic (`phg-cosmetic-mask-tint-glypic`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-glypic/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Glypic » (mask-tint-glypic) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Glypic » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 13 — Tyrant (`phg-cosmetic-mask-tint-tyrant`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-tyrant/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Tyrant » (mask-tint-tyrant) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Tyrant » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 14 — Warlord (`phg-cosmetic-mask-tint-warlord`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-warlord/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Warlord » (mask-tint-warlord) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Warlord » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 15 — Paroxysm (`phg-cosmetic-mask-tint-paroxysm`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG mask-tint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/mask-tint-paroxysm/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Paroxysm » (mask-tint-paroxysm) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE mask-tint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Teinte de biomask « Paroxysm » : la COQUE reste celle d'un modèle compatible et seul son matériau shader, ses usures et sa palette sont à reproduire. Ne pas appliquer aux plastrons les images d'un shader de masque ; particularités de classe et limitations à relever.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 16 — Terror (`phg-cosmetic-skin-terror`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-08/15883

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-terror/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Terror » (skin-terror) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-08/15883.
PRIORITÉ EXACTE : Motif de PEAU « Terror » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 17 — Slice (`phg-cosmetic-skin-slice`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-08/15883

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-slice/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Slice » (skin-slice) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-08/15883.
PRIORITÉ EXACTE : Motif de PEAU « Slice » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 18 — Virus (`phg-cosmetic-skin-virus`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-08/15883

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-virus/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Virus » (skin-virus) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-08/15883.
PRIORITÉ EXACTE : Motif de PEAU « Virus » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 19 — Waves (Gator) (`phg-cosmetic-skin-waves-gator`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-waves-gator/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Waves (Gator) » (skin-waves-gator) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Motif de PEAU « Waves (Gator) » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 20 — Aurora (`phg-cosmetic-skin-aurora`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-39/27316

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-aurora/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Aurora » (skin-aurora) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-39/27316.
PRIORITÉ EXACTE : Motif de PEAU « Aurora » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 21 — Mottle/Dread (`phg-cosmetic-skin-mottle-dread`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-08/15883

**Couverture visée :** left · right · front · back. official PHG skin-pattern.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/skin-mottle-dread/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Mottle/Dread » (skin-mottle-dread) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE skin-pattern, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-08/15883.
PRIORITÉ EXACTE : Motif de PEAU « Mottle/Dread » : enregistrer variation ventre/dos/bras/jambes à partir des UV visibles ; Mottle/Dread n'est jamais une géométrie de dreadlocks, « Waves (Gator) » reste une peau malgré son nom.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 22 — Tank (`phg-cosmetic-predlocks-tank`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-40/28174

**Couverture visée :** left · right · front · back. official PHG predlocks.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/predlocks-tank/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Tank » (predlocks-tank) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE predlocks, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-40/28174.
PRIORITÉ EXACTE : Prédlocks « Tank » : géométrie tridimensionnelle transposée en calques avant/arrière propres (nombre, largeur, nœuds, épaisseur, comportement au saut). Mask/tint Tank est un asset complètement séparé.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 23 — Waves (`phg-cosmetic-warpaint-waves`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-waves/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Waves » (warpaint-waves) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Waves » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 24 — Sun (`phg-cosmetic-warpaint-sun`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-sun/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Sun » (warpaint-sun) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Sun » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 25 — Erode (`phg-cosmetic-warpaint-erode`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-erode/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Erode » (warpaint-erode) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Erode » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 26 — Cortex (`phg-cosmetic-warpaint-cortex`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-cortex/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Cortex » (warpaint-cortex) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Cortex » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 27 — Retch (`phg-cosmetic-warpaint-retch`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-retch/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Retch » (warpaint-retch) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Retch » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 28 — Attend (`phg-cosmetic-warpaint-attend`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back. official PHG warpaint.

**Calques distincts :** base map, zone mask, alpha overlay and palette.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/warpaint-attend/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Attend » (warpaint-attend) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE warpaint, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-2-19/20975.
PRIORITÉ EXACTE : Warpaint « Attend » : decal exact sur gabarit de biomask autorisé, composé en overlay alpha et non intégré dans une nouvelle coque ; consulter contraintes Pirate/Scar officielles.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 29 — Shock Gauntlet (`phg-cosmetic-weapon-shock-gauntlet`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

**Couverture visée :** left · right · front · back. official PHG weapon.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/weapon-shock-gauntlet/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Shock Gauntlet » (weapon-shock-gauntlet) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE weapon, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412.
PRIORITÉ EXACTE : Arme « Shock Gauntlet » : reconstituer la silhouette, les pièces mobiles, les poignées et la posture d'utilisation d'après captures PHG ; pour Shock Gauntlet, séparateur onde sonore ; Yautja Sword, tranchant chauffé au plasma ; Feral Spear, arrière émoussé/avant barbelé ; Eye of Ra, aucune géométrie inventée depuis le nom ; Dual Swords, deux lames dissociées et non accessoires imposés à Witch.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 30 — Eye of Ra (Anubis) (`phg-cosmetic-weapon-eye-of-ra`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078

**Couverture visée :** left · right · front · back. official PHG weapon.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/weapon-eye-of-ra/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Eye of Ra (Anubis) » (weapon-eye-of-ra) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE weapon, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078.
PRIORITÉ EXACTE : Arme « Eye of Ra (Anubis) » : reconstituer la silhouette, les pièces mobiles, les poignées et la posture d'utilisation d'après captures PHG ; pour Shock Gauntlet, séparateur onde sonore ; Yautja Sword, tranchant chauffé au plasma ; Feral Spear, arrière émoussé/avant barbelé ; Eye of Ra, aucune géométrie inventée depuis le nom ; Dual Swords, deux lames dissociées et non accessoires imposés à Witch.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 31 — Dual Swords (`phg-cosmetic-weapon-dual-swords`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352

**Couverture visée :** left · right · front · back. official PHG weapon.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/weapon-dual-swords/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Dual Swords » (weapon-dual-swords) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE weapon, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352.
PRIORITÉ EXACTE : Arme « Dual Swords » : reconstituer la silhouette, les pièces mobiles, les poignées et la posture d'utilisation d'après captures PHG ; pour Shock Gauntlet, séparateur onde sonore ; Yautja Sword, tranchant chauffé au plasma ; Feral Spear, arrière émoussé/avant barbelé ; Eye of Ra, aucune géométrie inventée depuis le nom ; Dual Swords, deux lames dissociées et non accessoires imposés à Witch.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 32 — Feral Spear (`phg-cosmetic-weapon-feral-spear`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back. official PHG weapon.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/weapon-feral-spear/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Feral Spear » (weapon-feral-spear) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE weapon, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://predator.illfonic.com/news/patch-notes-3-00/.
PRIORITÉ EXACTE : Arme « Feral Spear » : reconstituer la silhouette, les pièces mobiles, les poignées et la posture d'utilisation d'après captures PHG ; pour Shock Gauntlet, séparateur onde sonore ; Yautja Sword, tranchant chauffé au plasma ; Feral Spear, arrière émoussé/avant barbelé ; Eye of Ra, aucune géométrie inventée depuis le nom ; Dual Swords, deux lames dissociées et non accessoires imposés à Witch.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 33 — Yautja Sword (`phg-cosmetic-weapon-yautja-sword`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649

**Couverture visée :** left · right · front · back. official PHG weapon.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/weapon-yautja-sword/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Yautja Sword » (weapon-yautja-sword) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE weapon, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649.
PRIORITÉ EXACTE : Arme « Yautja Sword » : reconstituer la silhouette, les pièces mobiles, les poignées et la posture d'utilisation d'après captures PHG ; pour Shock Gauntlet, séparateur onde sonore ; Yautja Sword, tranchant chauffé au plasma ; Feral Spear, arrière émoussé/avant barbelé ; Eye of Ra, aucune géométrie inventée depuis le nom ; Dual Swords, deux lames dissociées et non accessoires imposés à Witch.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 34 — Drone (Witch) (`phg-cosmetic-gear-witch-drone`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352

**Couverture visée :** left · right · front · back. official PHG gear.

**Calques distincts :** isolated component, attachments and optional VFX.

**Chemin de production suggéré :** `art-source/phg-v179/cosmetic/gear-witch-drone/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** verify exact compatible classes, capture source screenshots

### Prompt principal à copier

```text
MISSION « Drone (Witch) » (gear-witch-drone) : produire la forme, le shader ou l'équipement PHG officiel correspondant à la CATÉGORIE gear, avec une fidélité d'identité maximale et toutes les preuves visuelles requises. Source de départ https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352.
PRIORITÉ EXACTE : Équipement « Drone (Witch) » : Drone Witch officiel, jetable, camouflage et pulse de détection ; produire le drone en plusieurs angles, son déploiement, position en vol, furtivité et pulsation comme sprites distincts.
À LIVRER : vue gauche, droite, face et dos si la pièce possède un volume ; base neutre transparent, couches de zones de teinte séparées et anims uniquement si la catégorie s'y prête. Lorsque c'est un motif ou une teinte, ne PAS créer de nouveau modèle, seulement matériau/overlay mappé sur une géométrie confirmée et compatible PHG. Capturer en parallèle l'item par défaut pour comparaison.
SÉPARATION : pas de fusion visuelle avec la peau si c'est un biomask, ni avec les dreads si c'est un motif de peau ; pas d'effet collé au mesh d'une arme. Respecter restrictions de classe sans attribuer les cosmétiques à des origines biologiques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- official source item category correct
- separate materials and geometry
- class compatibility independently verified
- no fabricated PHG UV provenance
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.


---

**Fermeture du lot :** attester chaque asset avec source, angle, pivot, alpha, hash SHA-256 et preuve de rendu effectif en Forge, Homeworld, HuntCanvas et The PIT. Un prompt créé n'implique aucune livraison graphique.

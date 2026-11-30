# V179 — Armes, équipements et VFX détachés

> Armes, projectiles, déploiements et effets indépendants — **prompts, pas sprites livrés**. Les références visuelles multi-angles ne sont pas encore capturées. La fidélité 1:1 est l'objectif de contrôle, **pas une validation actuelle**.

**Généré depuis :** [app/game/phgCustomizationReferencesV177.ts](../../../app/game/phgCustomizationReferencesV177.ts) et [`PHG_SPRITE_PROMPT_MANIFEST_V179.json`](PHG_SPRITE_PROMPT_MANIFEST_V179.json). **Date :** 2026-11-30.

## Contrat commun

Les prompts incluent un cahier des charges partagé (master PNG transparent 1024×1536 quand le personnage tient dans un rig 256×384, pièces mobiles/masques de zone séparés, VUES réelles, SHA-256, pivots, validation humaine). Chaque prompt doit être utilisé avec captures officielles classées par ID et sans inventer de détails si une vue manque.

Un fichier = un sprite / calque / vue / pose / frame. Les sorties master ne sont jamais assimilées aux assets originaux du jeu PHG. Les sprites ne sont installés qu'après contrôle alpha, proportions, rig, classes, vues et identités visuelles.

## Index des 12 fiches

01. **Crossbolt Gun de Feral** — `phg-effect-feral-crossbolt-gun` · P0 · official PHG equipment/behavior where identified
02. **Projectile Crossbolt Arrow** — `phg-effect-feral-crossbolt-arrow` · P0 · official PHG equipment/behavior where identified
03. **Bouclier extensible bras gauche de Feral** — `phg-effect-feral-shield` · P0 · official PHG equipment/behavior where identified
04. **Feral Spear** — `phg-effect-feral-spear` · P0 · official PHG equipment/behavior where identified
05. **Champ d'ultrasons du Shock Gauntlet** — `phg-effect-jotun-shock-wave` · P0 · official PHG equipment/behavior where identified
06. **Drone de Witch** — `phg-effect-witch-drone` · P0 · official PHG equipment/behavior where identified
07. **Pulsation de balayage Drone** — `phg-effect-witch-drone-scan` · P1 · official PHG equipment/behavior where identified
08. **Yautja Sword de Father** — `phg-effect-father-yautja-sword` · P0 · official PHG equipment/behavior where identified
09. **Eye of Ra d'Anubis** — `phg-effect-anubis-eye-of-ra` · P0 · official PHG equipment/behavior where identified
10. **Injecteur Medicomp** — `phg-effect-medicomp-syringe` · P1 · official PHG equipment/behavior where identified
11. **Orbe de plasma et impact séparés** — `phg-effect-plasma-caster-shot` · P1 · official PHG equipment/behavior where identified
12. **Déploiement des Wristblades** — `phg-effect-wristblades-extension` · P0 · official PHG equipment/behavior where identified

---

## 01 — Crossbolt Gun de Feral (`phg-effect-feral-crossbolt-gun`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/feral-crossbolt-gun/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Arme compacte PHG qui tire des flèches guidées : boîtier, poignée, mécanisme, viseur et bouche séparés. Adapter aux mains avec pivots.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Crossbolt Gun de Feral (feral-crossbolt-gun) — référence officielle https://predator.illfonic.com/news/patch-notes-3-00/. Arme compacte PHG qui tire des flèches guidées : boîtier, poignée, mécanisme, viseur et bouche séparés. Adapter aux mains avec pivots.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 02 — Projectile Crossbolt Arrow (`phg-effect-feral-crossbolt-arrow`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/feral-crossbolt-arrow/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Projectile rapide et guidé avec silhouette propre, orientation de vol et impact perforant ; effet de guidage séparé.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Projectile Crossbolt Arrow (feral-crossbolt-arrow) — référence officielle https://predator.illfonic.com/news/patch-notes-3-00/. Projectile rapide et guidé avec silhouette propre, orientation de vol et impact perforant ; effet de guidage séparé.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 03 — Bouclier extensible bras gauche de Feral (`phg-effect-feral-shield`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/feral-shield/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Couvercle replié, panneaux articulés déployés, état surcharge d'énergie et arcs de dégâts; main gauche seule selon PHG.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Bouclier extensible bras gauche de Feral (feral-shield) — référence officielle https://predator.illfonic.com/news/patch-notes-3-00/. Couvercle replié, panneaux articulés déployés, état surcharge d'énergie et arcs de dégâts; main gauche seule selon PHG.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 04 — Feral Spear (`phg-effect-feral-spear`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/feral-spear/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Combistick asymétrique officiel avec extrémité arrière émoussée et extrémité avant barbelée, prise à deux mains.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Feral Spear (feral-spear) — référence officielle https://predator.illfonic.com/news/patch-notes-3-00/. Combistick asymétrique officiel avec extrémité arrière émoussée et extrémité avant barbelée, prise à deux mains.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 05 — Champ d'ultrasons du Shock Gauntlet (`phg-effect-jotun-shock-wave`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/jotun-shock-wave/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** L'onde doit apparaître comme un anneau/volume de choc localisé par l'émetteur ; comportement knockback, sans confondre avec tir plasma.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Champ d'ultrasons du Shock Gauntlet (jotun-shock-wave) — référence officielle https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412. L'onde doit apparaître comme un anneau/volume de choc localisé par l'émetteur ; comportement knockback, sans confondre avec tir plasma.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 06 — Drone de Witch (`phg-effect-witch-drone`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/witch-drone/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Drone jetable flottant, camouflage actif et balayage marquant les cibles dans un rayon ; pas le drone de Falconer.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Drone de Witch (witch-drone) — référence officielle https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352. Drone jetable flottant, camouflage actif et balayage marquant les cibles dans un rayon ; pas le drone de Falconer.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 07 — Pulsation de balayage Drone (`phg-effect-witch-drone-scan`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/witch-drone-scan/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Pulsation distincte référençable, impulsion annulaire et indicateurs de cible, sans pixels d'interface ni décor.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Pulsation de balayage Drone (witch-drone-scan) — référence officielle https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352. Pulsation distincte référençable, impulsion annulaire et indicateurs de cible, sans pixels d'interface ni décor.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 08 — Yautja Sword de Father (`phg-effect-father-yautja-sword`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/father-yautja-sword/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Lame Yautja personnelle à tranchant chauffé au plasma ; distinguer lame froide, chauffage et impact de la même géométrie.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Yautja Sword de Father (father-yautja-sword) — référence officielle https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649. Lame Yautja personnelle à tranchant chauffé au plasma ; distinguer lame froide, chauffage et impact de la même géométrie.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 09 — Eye of Ra d'Anubis (`phg-effect-anubis-eye-of-ra`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/anubis-eye-of-ra/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Identifier précisément la forme de l'arme officielle sur capture : ne pas inférer une silhouette à partir de son nom.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Eye of Ra d'Anubis (anubis-eye-of-ra) — référence officielle https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078. Identifier précisément la forme de l'arme officielle sur capture : ne pas inférer une silhouette à partir de son nom.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 10 — Injecteur Medicomp (`phg-effect-medicomp-syringe`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/medicomp-syringe/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Sous-partie médicale, aiguille/amorce/retrait ; références PHG et films à capturer avant de fixer forme ou couleur.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Injecteur Medicomp (medicomp-syringe) — référence officielle https://predator.illfonic.com/. Sous-partie médicale, aiguille/amorce/retrait ; références PHG et films à capturer avant de fixer forme ou couleur.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 11 — Orbe de plasma et impact séparés (`phg-effect-plasma-caster-shot`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/plasma-caster-shot/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Sortie bouche du plasmacaster, trajectoire et explosion/éclats séparés ; aucun plasma soudé au canon.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Orbe de plasma et impact séparés (plasma-caster-shot) — référence officielle https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. Sortie bouche du plasmacaster, trajectoire et explosion/éclats séparés ; aucun plasma soudé au canon.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 12 — Déploiement des Wristblades (`phg-effect-wristblades-extension`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back. official PHG equipment/behavior where identified.

**Calques distincts :** main detached sprite · moving parts · source-matched effect layers.

**Chemin de production suggéré :** `art-source/phg-v179/effect/wristblades-extension/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Série de calques temporels pour le logement, les lames, verrouillages et traînées, synchronisée avec attaque et collision.

### Prompt principal à copier

```text
EFFET / ACCESSOIRE DÉTACHÉ Déploiement des Wristblades (wristblades-extension) — référence officielle https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. Série de calques temporels pour le logement, les lames, verrouillages et traînées, synchronisée avec attaque et collision.
SORTIES : un PNG transparent par pièce/famille de pose et par FRAME ; éléments découplés du corps et des armes, avec ancre canon / main / ceinture appropriée. États au repos, préparation, action, fin d'animation et état masqué selon sa nature. 6–12 images par séquence initiale selon le mouvement de référence, plus la vue inverse lorsque l'asymétrie l'exige.
TRAVAIL : ne pas ajouter d'effets non vus dans PHG ; conserver les parties occultées séparées, l'alpha propre et la silhouette lisible 2D 60 Hz. Le comportement gameplay reste dans le moteur, les sprites ne définissent pas de nouvelles mécaniques.
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- gameplay event source-matched
- source visible and reviewed
- no attached projectile to fighter sprite
- separate hitbox/trajectory logic
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.


---

**Fermeture du lot :** attester chaque asset avec source, angle, pivot, alpha, hash SHA-256 et preuve de rendu effectif en Forge, Homeworld, HuntCanvas et The PIT. Un prompt créé n'implique aucune livraison graphique.

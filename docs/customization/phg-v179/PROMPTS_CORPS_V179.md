# V179 — Corps et personnages PHG

> Morphologie, tête nue, équipements et animations par classe — **prompts, pas sprites livrés**. Les références visuelles multi-angles ne sont pas encore capturées. La fidélité 1:1 est l'objectif de contrôle, **pas une validation actuelle**.

**Généré depuis :** [app/game/phgCustomizationReferencesV177.ts](../../../app/game/phgCustomizationReferencesV177.ts) et [`PHG_SPRITE_PROMPT_MANIFEST_V179.json`](PHG_SPRITE_PROMPT_MANIFEST_V179.json). **Date :** 2026-11-30.

## Contrat commun

Les prompts incluent un cahier des charges partagé (master PNG transparent 1024×1536 quand le personnage tient dans un rig 256×384, pièces mobiles/masques de zone séparés, VUES réelles, SHA-256, pivots, validation humaine). Chaque prompt doit être utilisé avec captures officielles classées par ID et sans inventer de détails si une vue manque.

Un fichier = un sprite / calque / vue / pose / frame. Les sorties master ne sont jamais assimilées aux assets originaux du jeu PHG. Les sprites ne sont installés qu'après contrôle alpha, proportions, rig, classes, vues et identités visuelles.

## Index des 34 fiches

01. **Hunter — modèle masculin** — `phg-body-hunter-m` · P1 · official-class-or-patch-page
02. **Hunter — modèle féminin** — `phg-body-hunter-f` · P1 · official-class-or-patch-page
03. **Scout — modèle masculin** — `phg-body-scout-m` · P0 · official-class-or-patch-page
04. **Scout — modèle féminin** — `phg-body-scout-f` · P0 · official-class-or-patch-page
05. **Berserker — modèle masculin** — `phg-body-berserker-m` · P0 · official-class-or-patch-page
06. **Berserker — modèle féminin** — `phg-body-berserker-f` · P0 · official-class-or-patch-page
07. **Jungle Hunter '87** — `phg-body-jungle-hunter-87` · P1 · official-class-or-patch-page
08. **City Hunter '97** — `phg-body-city-hunter-97` · P1 · official-class-or-patch-page
09. **Elder / Greyback** — `phg-body-elder` · P1 · official-class-or-patch-page
10. **Alpha Predator** — `phg-body-alpha` · P0 · official-class-or-patch-page
11. **Samurai** — `phg-body-samurai` · P1 · official-class-or-patch-page
12. **Viking** — `phg-body-viking` · P1 · official-class-or-patch-page
13. **Valkyrie** — `phg-body-valkyrie` · P1 · official-class-or-patch-page
14. **Cleopatra** — `phg-body-cleopatra` · P1 · official-class-or-patch-page
15. **Amazon** — `phg-body-amazon` · P1 · official-class-or-patch-page
16. **Pirate** — `phg-body-pirate` · P1 · official-class-or-patch-page
17. **Exiled** — `phg-body-exiled` · P1 · official-class-or-patch-page
18. **Mr. Black** — `phg-body-mr-black` · P0 · official-class-or-patch-page
19. **Falconer** — `phg-body-falconer` · P1 · official-class-or-patch-page
20. **Captured** — `phg-body-captured` · P1 · official-class-or-patch-page
21. **Wolf** — `phg-body-wolf` · P1 · official-class-or-patch-page
22. **Emissary** — `phg-body-emissary` · P1 · official-class-or-patch-page
23. **Bionic** — `phg-body-bionic` · P0 · official-class-or-patch-page
24. **Scar** — `phg-body-scar` · P1 · official-class-or-patch-page
25. **Celtic** — `phg-body-celtic` · P1 · official-class-or-patch-page
26. **Chopper** — `phg-body-chopper` · P1 · official-class-or-patch-page
27. **Feral** — `phg-body-feral` · P0 · official-class-or-patch-page
28. **Gladiator** — `phg-body-gladiator` · P1 · official-class-or-patch-page
29. **Anubis** — `phg-body-anubis` · P0 · official-class-or-patch-page
30. **Exalted** — `phg-body-exalted` · P1 · official-class-or-patch-page
31. **Witch** — `phg-body-witch` · P0 · official-class-or-patch-page
32. **Oni** — `phg-body-oni` · P0 · official-class-or-patch-page
33. **Jotun / Grendel** — `phg-body-jotun` · P0 · official-class-or-patch-page
34. **Father** — `phg-body-father` · P0 · official-class-or-patch-page

---

## 01 — Hunter — modèle masculin (`phg-body-hunter-m`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/hunter-m/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Base équilibrée ; affiner torse, nuque et hanches sur vues PHG

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Hunter — modèle masculin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID hunter-m. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Hunter PHG masculin adulte : proportions équilibrées, rapport poitrine-bassin et largeur des deltoïdes à mesurer, silhouette lisible sans équipement. Comparer directement au Hunter féminin et au Scout adulte avant tout dessin. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 02 — Hunter — modèle féminin (`phg-body-hunter-f`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/hunter-f/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Retrouver gabarit de chasseuse sans imposer une armure

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Hunter — modèle féminin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID hunter-f. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Hunter PHG féminin : relever les vraies proportions PHG du buste, des épaules, du bassin, des jambes et du crâne ; ne pas simplement affiner le corps masculin ni assimiler cette classe à la Huntress originale. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 03 — Scout — modèle masculin (`phg-body-scout-m`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/scout-m/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Un Scout adulte est plus élancé qu'un Young Blood : plaque dédiée nécessaire

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Scout — modèle masculin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID scout-m. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT young N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Scout PHG masculin : anatomie d'adulte élancée, ceinture scapulaire et musculature plus légères que Hunter, longueurs de membres à étalonner depuis des vues de profil ; Young Blood du moteur n'est qu'un substitut. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « young ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 04 — Scout — modèle féminin (`phg-body-scout-f`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/scout-f/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Silhouette Scout féminine distincte de la Huntress générale

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Scout — modèle féminin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID scout-f. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Scout PHG féminin : créer un rig adulte mince spécifique, conserver ses rapports osseux avec les vues source ; ne jamais recycler la silhouette Huntress sans comparaison visuelle. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 05 — Berserker — modèle masculin (`phg-body-berserker-m`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/berserker-m/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Le Super Predator n'est pas anatomiquement le Berserker PHG

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Berserker — modèle masculin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID berserker-m. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Berserker PHG masculin : mesurer volume thoracique, membres épais et posture lourde ; ne pas confondre sa classe d'armure avec la lignée Super Predator. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 06 — Berserker — modèle féminin (`phg-body-berserker-f`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/berserker-f/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Manque une morphologie lourde féminine ; ne pas étirer la Huntress

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Berserker — modèle féminin » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID berserker-f. Référence de départ : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Berserker PHG féminin : nouveau corps massif à part entière, vrais volumes deltoïdes, cuisses et avant-bras ; interdiction d'étirer artificiellement l'asset Huntress. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 07 — Jungle Hunter '87 (`phg-body-jungle-hunter-87`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/jungle-hunter-87/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Refaire anatomie, visage et casque depuis le personnage, non le seul plastron

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Jungle Hunter '87 » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID jungle-hunter-87. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Jungle Hunter '87 selon PHG : biomasque et crâne sans casque distincts, filet de peau, harnais et gauntlet de sa version de jeu ; distinguer le PHG du plan de film de 1987. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 08 — City Hunter '97 (`phg-body-city-hunter-97`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/city-hunter-97/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Contrôler tête, mandibules et bassin, séparément du biomask

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « City Hunter '97 » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID city-hunter-97. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : City Hunter '97 selon PHG : proportions et mandibules spécifiques, biomask/rebreather et accessoires urbains en pièces distinctes ; ne pas copier une silhouette Jungle Hunter recolorée. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 09 — Elder / Greyback (`phg-body-elder`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/elder/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Conserver la stature d'ancien et les predlocks distincts

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Elder / Greyback » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID elder. Référence de départ : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975. LE VISUEL EXISTANT elder N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Elder / Greyback : anatomie vieillissante, masse du torse et longues predlocks distinctes ; séparer texture d'âge, parures et véritable structure cranio-faciale. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « elder ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 10 — Alpha Predator (`phg-body-alpha`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-19/20975

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/alpha/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Tête et proportions Alpha dédiées ; corps Elder provisoire

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Alpha Predator » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID alpha. Référence de départ : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975. LE VISUEL EXISTANT elder N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Alpha Predator : tête et corps de la variante PHG/figurine à vérifier sur référence multi-angle ; attention à la forme unique de la face et aux décorations organiques, aucune attribution d'Elder générique. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « elder ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 11 — Samurai (`phg-body-samurai`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/samurai/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Armure et silhouette Samurai ne doivent pas être fusionnées

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Samurai » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID samurai. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Samurai : séparer silhouette biologique et plaques inspirées de l'armure samouraï ; reproduire la géométrie de la plaque haute, les bordures et les lanières visibles, sans inventions historiques supplémentaires. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 12 — Viking (`phg-body-viking`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/viking/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Gabarit imposant + épaules et chevelure propres

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Viking » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID viking. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Viking : gabarit lourd de la classe PHG, couvre-chef, protection et tissus séparés, silhouette de dos nécessaire ; éviter de copier la forme Berserker avec une hache ajoutée. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 13 — Valkyrie (`phg-body-valkyrie`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/valkyrie/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Épaules et casque Valkyrie distincts

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Valkyrie » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID valkyrie. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Valkyrie : silhouette propre du DLC, crâne/biomask et armure cérémonielle modulaires ; comparer au Hunter féminin et à Cleopatra pour conserver la distinction de classe. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 14 — Cleopatra (`phg-body-cleopatra`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/cleopatra/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Silhouette, ornementation et bijoux égyptiens distincts

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Cleopatra » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID cleopatra. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Cleopatra : proportions propres au personnage PHG, bijoux, parures, tissus et masque en calques distincts ; ne pas recréer de hiéroglyphes non visibles dans les sources. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 15 — Amazon (`phg-body-amazon`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/amazon/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Morphologie robuste propre, non simple recoloration

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Amazon » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID amazon. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Amazon : corps féminin robuste et armure propre à la classe, équilibre épaules/cuisses, asymétrie de l'équipement relevée à partir des vues PHG. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 16 — Pirate (`phg-body-pirate`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/pirate/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Costume asymétrique et tête indépendants

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Pirate » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID pirate. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Pirate : couches d'équipement et de tissus asymétriques, tête/biomask et parure indépendants ; PHG restreint certaines options Warpaint/Scar du biomask Pirate, ne pas les simuler comme canoniques. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 17 — Exiled (`phg-body-exiled`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/exiled/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Texture et armure insulaire / chaînes séparées du corps

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Exiled » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID exiled. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Exiled : silhouette et costume de la classe PHG, cuir, os, textiles et attaches visibles à photographier ; ne pas attribuer une origine biologique à des éléments vestimentaires. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 18 — Mr. Black (`phg-body-mr-black`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/mr-black/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Tête Super Predator spécifique + grand biomask

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Mr. Black » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID mr-black. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Mr. Black : morphologie Super Predator propre au jeu, crâne et predlocks particuliers, masque Mr. Black distinct ; comparer au Falconer sans leur donner le même corps. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 19 — Falconer (`phg-body-falconer`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/falconer/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Corpulence Super Predator plus fine que Mr. Black

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Falconer » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID falconer. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT young N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Falconer : stature et visage Super Predator spécifiques, équipement et éventuel drone séparé ; surtout ne pas confondre son matériel de référence avec le Drone Witch introduit plus tard. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « young ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 20 — Captured (`phg-body-captured`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/captured/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Ne pas confondre masque et silhouette du prisonnier

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Captured » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID captured. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Captured : captif des Super Predators, identité et anatomie distinctes des autres modèles ; ne pas remplacer ses marques de captivité par des pièces imaginées. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 21 — Wolf (`phg-body-wolf`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/wolf/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Vieillissement, cicatrices faciales, asymétrie de l'armure

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Wolf » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID wolf. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT elder N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Wolf AVP:R adapté PHG : vieillissement et cicatrices faciales, perte/état des mandibules si réellement visible, harnais et armure asymétriques ; collecter références exactes de la version PHG corrigée. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « elder ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 22 — Emissary (`phg-body-emissary`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/emissary/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Équipement inspiré de l'armée humaine, anatomie distincte

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Emissary » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID emissary. Référence de départ : https://predator.illfonic.com/. LE VISUEL EXISTANT classic N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Emissary : gabarit et équipement spécifique du personnage PHG, accessoires d'inspiration militaire montés sur un corps Yautja ; vérifier les raccords et la compatibilité du plasmacaster. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « classic ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 23 — Bionic (`phg-body-bionic`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-2-42/28894

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/bionic/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Séparer prothèse, attaches, bras sain et asymétrie

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Bionic » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID bionic. Référence de départ : https://forum.predator.illfonic.com/t/patch-notes-2-42/28894. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Bionic : surface cybernétique, limites organique/métal, implantation et articulations en couches séparées ; n'inventer ni membre amputé ni mécanisme hors champ si non attesté par références. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 24 — Scar (`phg-body-scar`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/scar/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Gabarit AVP adulte jeune et visage sans masque

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Scar » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID scar. Référence de départ : https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879. LE VISUEL EXISTANT young N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Scar AVP selon PHG : silhouette du jeune chasseur, tête démasquée, biomask marqué et protection propre ; contrôler le costume PHG et les vues de film comme sources secondaires distinctes. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « young ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 25 — Celtic (`phg-body-celtic`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/celtic/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Gros plastron AVP et proportions tête/épaules propres

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Celtic » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID celtic. Référence de départ : https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Celtic AVP selon PHG : protection très ample et masse visuelle du plastron, tête/masque et épaulières distincts du corps ; mesurer au lieu de gonfler une silhouette standard. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 26 — Chopper (`phg-body-chopper`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/chopper/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Visage et casque AVP spécifiques

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Chopper » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID chopper. Référence de départ : https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879. LE VISUEL EXISTANT young N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Chopper AVP selon PHG : forme de masque et parures spécifiques, silhouette sous armure et accessoires propres, sans emprunt au modèle Celtic. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « young ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 27 — Feral (`phg-body-feral`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://predator.illfonic.com/news/patch-notes-3-00/

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/feral/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Origine et proportions de Prey ; conserver sans casque

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Feral » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID feral. Référence de départ : https://predator.illfonic.com/news/patch-notes-3-00/. LE VISUEL EXISTANT feral N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Feral PHG / Prey : masque osseux, peau et anatomie particulières, lance asymétrique, Crossbolt Gun et bouclier extensible sur bras gauche uniquement selon l'équipement affiché ; capturer les vues de l'état replié/déployé. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « feral ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique.  Inclure variantes de bouclier replié/déployé séparées et monture gauche selon capture officielle.
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 28 — Gladiator (`phg-body-gladiator`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/gladiator/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Carrure d'arène, armure inspirée du spectacle humain

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Gladiator » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID gladiator. Référence de départ : https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Gladiator : silhouette et armure d'arène de la classe officielle, équipements détachés et traces d'usure uniquement si vus dans les captures, sans ajouter de gladiateur historique générique. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 29 — Anubis (`phg-body-anubis`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/anubis/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Ancien de lignée cérémonielle ; masque et Eye of Ra indépendants

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Anubis » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID anubis. Référence de départ : https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078. LE VISUEL EXISTANT elder N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Anubis : costume et crâne de la classe PHG, cérémonial à vérifier sur captures ; l'arme Eye of Ra a son propre atlas, ne la fusionner ni au gauntlet ni au corps. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « elder ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 30 — Exalted (`phg-body-exalted`)

**Priorité :** P1. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/exalted/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Morphologie jeune et armes jumelles distinctes

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Exalted » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID exalted. Référence de départ : https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Exalted : silhouette agile de la classe PHG, proportions exactes à relever, accessoires et armement séparés ; ne pas attribuer les Dual Swords à la classe sans confirmation des captures. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 31 — Witch (`phg-body-witch`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/witch/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Scout féminine à matériaux os et peau, pas une espèce

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Witch » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID witch. Référence de départ : https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352. LE VISUEL EXISTANT huntress N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Witch : PHG la décrit comme Scout féminine en Bretagne ancienne, métal remplacé par os et peau, drone jetable pour le repérage ; cape, tissus et accessoires seulement si vus. Les Dual Swords sont une arme devenue gratuite dans le même patch, pas un élément organique de Witch. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « huntress ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique.  Le drone jetable est un gear, pas une partie du corps.
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 32 — Oni (`phg-body-oni`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/oni-predator-is-here/36985

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/oni/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** PHG décrit explicitement une forme élancée et discrète

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Oni » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID oni. Référence de départ : https://forum.predator.illfonic.com/t/oni-predator-is-here/36985. LE VISUEL EXISTANT young N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Oni : classe élancée, camouflage et anatomie vérifiés sur les captures spécifiques ; ne pas combiner au hasard des masques de Samurai et des pièces Ninja de figurines. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « young ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique. 
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 33 — Jotun / Grendel (`phg-body-jotun`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/jotun/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Prothèse de main confirmée ; main et Shock Gauntlet séparés

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Jotun / Grendel » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID jotun. Référence de départ : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412. LE VISUEL EXISTANT super N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Jotun/Grendel : Yautja de force brute, main amputée remplacée par une prothèse cybernétique attestée, Shock Gauntlet à manivelles produisant un champ ultrasonique ; ne pas ajouter un plasmacaster exclusif ou inventer un bras robotique complet. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « super ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique.  Inclure prothèse de main séparée et Shock Gauntlet indépendant du Medicomp.
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.

## 34 — Father (`phg-body-father`)

**Priorité :** P0. **Statut art :** `not-generated`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.

**Source officielle / de départ :** https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649

**Couverture visée :** left · right · front · back · three-quarter. official-class-or-patch-page.

**Calques distincts :** Anatomie nue · Tête · Torso · Pelvis · Bras/mains G et D · Jambes/pieds G et D · Filet éventuel.

**Chemin de production suggéré :** `art-source/phg-v179/body/father/{view}/{pose}/{part}-{frame}.png`

**Commentaire d'audit :** Chef ancien ; ne pas présumer d'une identité hors PHG

### Prompt principal à copier

```text
MISSION EXACTE : reproduire le personnage/classe « Father » tel que montré dans Predator: Hunting Grounds, et non une variante NECA/film approximative. Variante ID father. Référence de départ : https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649. LE VISUEL EXISTANT elder N'EST QU'UN PROXY NON VALIDÉ.
SILHOUETTE / IDENTITÉ : Father : Elder chef de clan de la mise à jour PHG du 28/04/2026, équipement et masque spécifiques, Yautja Sword à tranchant chauffé au plasma séparée ; ne pas inventer une cape sous prétexte d'une illustration d'un autre média. 
OBJECTIFS DE MESURE : dessiner chaque contour osseux et musculaire d'après la même tenue PHG sous les quatre angles. Comparer directement morphologie biologique, masque, tête découverte, skin shader, dreadlocks, accessoires et plastron ; garder les volumes propres à la classe, ne pas recycler automatiquement le proxy « elder ». Ne jamais confondre une spécialisation jouable PHG avec une race canonique.  L'arme Yautja Sword à plasma chauffé est un atlas distinct.
DÉCOUPAGE PHYSIQUE : crâne et mandibules (réalisations sans masque et masquée distinctes), dreads arrière / tempes / mèches détachées, colonne et torse, bassin, bras gauche et droit en trois segments, mains et griffes, cuisses G/D, genoux, tibias, pieds ; puis masque, plastron, épaulettes G/D, gauntlet, medicomp, wristblades, pagne avant/arrière, jambière G/D, backpack, socle/bras/canon plasmacaster et trophées UNIQUEMENT si présents dans la variante et sur les captures.
DÉMARCHE DE PRODUCTION : première livraison = silhouette nue et tête sans masque dans les deux profils puis FACE et DOS ; deuxième = armure et chaque outil isolé ; troisième = pose combat et animations complètes sans changement de silhouette ; quatrième = masques de couleurs/FX/mouvements secondaires. Une image = un sprite / une partie / un état / une orientation, jamais un assemblage. 
STYLE : dessin sprite 2D de haute qualité compatible avec la direction artistique Yautja — La Longue Chasse / The PIT, contours propres, volumes lisibles type jeu de combat 2D haut de gamme, rendu sans décor, perspective et éclairage COHÉRENTS avec les planches 2D déjà approuvées. La priorité est le design exact de la référence source, pas le style générique « Predator ».
SOURCES OBLIGATOIRES : réunir captures officielles sans interface des quatre orientations et au moins deux gros plans d'équipement ; enregistrer URLs directes, timestamp/patch/plateforme et corps/tenue affichés. Si l'angle manque, produire une fiche « à confirmer » et NON un sprite prétendument fidèle. Une page de patch sans gros plan ne suffit pas à certifier la forme.
FORMAT : un seul sprite ou élément par image PNG avec alpha propre, aucun collage, aucune planche-contact, aucun texte ni fond ni ombre portée hors sprite. Fournir master à échelle ×4 du rig 256×384 (1024×1536) quand sa silhouette tient ; parties longues dans canvas adapté sans rognage, ancres et coordonnées documentées. Séparer sprite brut, mask de recoloration R/G/B, light map, normal/depth si applicable.
VUES : gauche, droite, face, arrière véritable (pas une symétrie horizontale du profil), 3/4 si nécessaire ; silhouette complète et même échelle du bassin/crâne/pieds d'une vue à l'autre. Les côtés avec blessures, prothèses ou armures asymétriques doivent être dessinés séparément.
ANIMATIONS : idle, respiration, préparation combat, marche, course, saut, réception, accroupi, roulade/esquive, blocage, parade, attaque, impact, blessé, mort, roar, victoire, masque mise/retrait, ouverture gauntlet, déploiement de lame et équipement spécifique s'il est réellement présent. Découper les éléments mobiles, ne pas fusionner effet et personnage.
FIDÉLITÉ / QA : mesurer silhouette et points anatomiques depuis captures réelles (rapport tête/torse, largeur thorax, angle mandibule, inclinaison du casque, position d'accessoires, couleurs, textures, nombre de lames). Rejeter hallucination, symétrie facile, changement de sexe/caste, accessoires empruntés à d'autres variantes, artefacts, alpha opaque et membres coupés. Le statut après génération reste DRAFT ; « validated » seulement après revue artistique humaine.
RIG ET SOURCE : exporter un manifeste avec subjectId, slotId, viewId, poseId, frameIndex, pivot, boneId, zIndex, sourceUrl, screenshotPath, license/provenance, alphaBounds, sha256 et QA. Faire fonctionner le même sprite dans Forge, Homeworld, HuntCanvas et The PIT en respectant le rig existant ; ne pas changer les compétences des classes via le choix cosmétique.
```

### Vérifications pour admettre le sprite

- anatomy matches the specific character PHG screenshots
- separate masked/unmasked with intact mandibles
- back truly authored not mirrored
- all equipment isolated and attached to registered joints
- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.


---

**Fermeture du lot :** attester chaque asset avec source, angle, pivot, alpha, hash SHA-256 et preuve de rendu effectif en Forge, Homeworld, HuntCanvas et The PIT. Un prompt créé n'implique aucune livraison graphique.

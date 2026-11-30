# V181 — 11 prompts correctifs de production HQ et calques détachés

Ces instructions sont une **continuation de la bibliothèque V179**, orientée vers les lacunes constatées dans les PNG V180–V181. Chaque bloc doit servir à générer **un seul sprite PNG transparent par vue/pose/pièce** : aucun tableau, titre, écriture, grille, fonds ni collage. Les visuels multi-angles PHG doivent être fournis en références effectives ; les seuls liens de patches ne suffisent pas pour certifier le pixel 1:1.

**Sortie attendue :** rendu 2D réaliste pour le jeu, master ≥1024 px de haut si corps entier, alpha prémultiplié ou alpha straight documenté, une silhouette entière sans membre tronqué, couleurs et proportions correspondant à l'angle source, calques séparés pour éléments mobiles, aperçu rig 256×384 produit par conversion et non génération d'anatomie. **État de livraison :** `draft` jusqu'à comparaison artistique, pas de remplacement automatique de sprites existants.

**Règles anti-hallucination :** PHG Hunter/Scout/Berserker sont des classes, pas de nouvelles races ; Feral appartient au design spécifique *Prey* adapté à PHG, Jotun à un DLC récent ; ne pas fusionner avec des variantes de figurines NECA au nom semblable. Les prompts peuvent nécessiter plus d'une passe par calque et orientation.


## 1. Berserker féminin — face, tête démasquée — `berserker-f-front-unmasked`

**Référence officielle :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Berserker féminin — face, tête démasquée.
GÉOMÉTRIE ET FIDÉLITÉ : Reconstituer la morphologie ADULTE et massive propre au Berserker féminin de PHG : mesurer le diamètre crânien, les deux côtés du thorax et du bassin, la musculature du cou, la largeur des coudes et des genoux, la ligne des jambes et les mains griffues à partir d'une capture officielle du modèle féminin choisi. La tête et les mandibules doivent être visibles sans biomask ; l'expression est neutre avant un cycle de rugissement. Les cuirasses et les filets visibles sont des couches complémentaires, pas une peau soudée à la tôle.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : body/front/torso | body/front/head-unmasked | body/front/arms-left-right | armor/front/left-right | gear/front.
PIVOTS ET RIG : pelvis=(127,199), head=(133,95), groundY=366.
INTERDIT : Ne pas substituer le Berserker masculin, le Super Predator de Predators, ni une simple Huntress agrandie.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 2. Berserker féminin — profil gauche de référence — `berserker-f-profile-left`

**Référence officielle :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Berserker féminin — profil gauche de référence.
GÉOMÉTRIE ET FIDÉLITÉ : Corps intégral vu du profil gauche, même personnage et même tenue PHG que la vue de face. Contrôler la profondeur de tête, la forme des mandibules, la trajectoire des dreadlocks en arrière, l'épaisseur du torse, des cuissards et des jambières, la courbure des griffes et l'angle des pieds. Le bras devant doit masquer correctement le côté opposé, le gauntlet restera un calque non fusionné, le logement de wristblades distinct des deux lames.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : body/profile-left/head | body/profile-left/torso | body/profile-left/limbs | gauntlet-base | gauntlet-lid | blade-housing | blade-right-left.
PIVOTS ET RIG : head=(133,95), armFrontLower=(185,161), armBackLower=(55,149).
INTERDIT : Ne pas fabriquer ce profil par compression latérale ou symétrie de la vue 3/4 existante.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 3. Berserker féminin — profil droit et asymétrie — `berserker-f-profile-right`

**Référence officielle :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Berserker féminin — profil droit et asymétrie.
GÉOMÉTRIE ET FIDÉLITÉ : Véritable profil droit à partir de vues source dédiées ; mesurer la position des épaulières, la symétrie ou dissymétrie des bracers, l'implantation d'éventuels trophées, les dreads qui retombent sur l'épaule et les éléments de hanche. Représenter le chasseur à la même échelle rig que le profil gauche. Identifier les accessoires réellement présents dans la capture, sans déplacer fictivement l'ordinateur de poignet ou le plasmacaster d'un bras à l'autre.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : head-right | torso-right | dread-near-far | shoulder-right-left | gauntlet | belt-trophies | shin-near-far.
PIVOTS ET RIG : pelvis=(127,199), groundY=366.
INTERDIT : Interdire flip horizontal comme livraison finale 1:1, sauf aperçu explicitement étiqueté miroir provisoire.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 4. Berserker féminin — vraie vue de dos — `berserker-f-back`

**Référence officielle :** https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Berserker féminin — vraie vue de dos.
GÉOMÉTRIE ET FIDÉLITÉ : Vue orthographique du DOS entier : cuir chevelu et dreadlocks groupés, colonne, omoplates, straps passant sous l'armure, ceinture et arrière du pagne, arrière des cuissards, deux jambières, talons et articulations. Pas de masque ni visage visible en projection arrière ; backpack et alimentation plasma uniquement si attestés sur la variante PHG exacte. Préparer les zones vides pour monture dorsale, sans ajouter par défaut du matériel absent.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : back-head | back-dreads-near-far | back-torso | back-shoulders-left-right | back-belt | back-loincloth | back-legs-left-right | backpack-optional.
PIVOTS ET RIG : root=(128,366), head=(133,95), pelvis=(127,199).
INTERDIT : Jamais transformer la vue avant en fausse vue dorsale, ni coller des générateurs dorsaux non vus.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 5. Jotun — main cybernétique seulement — `jotun-cyber-hand`

**Référence officielle :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Jotun — main cybernétique seulement.
GÉOMÉTRIE ET FIDÉLITÉ : Sprite INDÉPENDANT représentant uniquement la main cybernétique de Jotun qui remplace un membre sectionné, avec plaque de raccord de poignet, doigts segmentés et articulation des phalanges, d'après des gros plans officiels. La peau et le métal au-delà du raccord restent sur un autre calque. Préparer quatre vues (face, dos, gauche, droite) et deux états (poing fermé / main ouverte) à échelle anatomique constante ; palette métal vieillie PHG, sans réinterpréter l'épaule ou le coude.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : hand-cyber-base | digits-each | cuff-attachment | joint-shadows | light-layer-if-sourced.
PIVOTS ET RIG : handBack=(45,219) or handFront=(212,216), selected according to actual screenshot.
INTERDIT : Ne jamais inventer un bras mécanique entier : IllFonic atteste une main remplacée, pas une prothèse intégrale.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 6. Jotun — Shock Gauntlet mécanique — `jotun-shock-gauntlet`

**Référence officielle :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Jotun — Shock Gauntlet mécanique.
GÉOMÉTRIE ET FIDÉLITÉ : Concevoir comme arme indépendante du corps : boîtier, manivelles grossières, attaches métalliques et émetteur associant mécanique et plasma. Poses fermé, armé, montée en charge, activation ultrasonique et retour. Les manivelles doivent être mobiles individuellement ; conserver l'enveloppe conforme à la capture et ses câbles visibles. Aucun élément d'interface ou HUD ne figure sur le sprite d'arme.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : shock-shell | crank-left | crank-right | emitter | cuff | cable | sonar-wave-separate-effect.
PIVOTS ET RIG : bind on forearm, not on mask; keep 256x384 rig reference.
INTERDIT : Ne pas fusionner avec Medicomp, ne pas ajouter de lames ou un feu plasma de plasmacaster.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 7. Jotun — onde ultrasonique détachée — `jotun-sonic-wave`

**Référence officielle :** https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Jotun — onde ultrasonique détachée.
GÉOMÉTRIE ET FIDÉLITÉ : Effet isolé uniquement : phase d'amorçage, apparition de l'onde, propagation, décroissance, dissipation. La zone de choc naît au bout de l'émetteur du Shock Gauntlet ; garder l'anneau/volume d'ultrasons séparé du gauntlet et du personnage. Produire six à douze frames de transparence avec pivot fixe et bounds constants, couleurs et densité à confirmer depuis gameplay officiel.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : vfx/charge | vfx/sonic-front | vfx/sonic-trail | vfx/collapse.
PIVOTS ET RIG : projectile-origin=gauntlet-emitter, do not shift the character root.
INTERDIT : Les effets d'ultrasons ne doivent pas être présentés comme un projectile de plasma si la source ne le montre pas.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 8. Feral — bouclier gauche replié — `feral-shield-folded`

**Référence officielle :** https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Feral — bouclier gauche replié.
GÉOMÉTRIE ET FIDÉLITÉ : Une seule pièce d'armement montée sur l'avant-bras GAUCHE : embase et plaques concentriques mécaniques au repos, charnières, points de verrouillage et mécanisme d'ouverture. Recueillir un gros plan officiel avant de reproduire forme, nombre de segments et matière. Produire les vues profil et frontale avec des pivots identiques à l'état déployé. Aucun personnage ni bras complet dans le fichier final.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : shield-base | folded-petals | hinge-left-right | straps-to-left-forearm.
PIVOTS ET RIG : left-forearm socket from confirmed PHG view.
INTERDIT : Ne pas le monter sur le bras droit ni le confondre avec un Smart Disc.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 9. Feral — bouclier gauche déployé — `feral-shield-deployed`

**Référence officielle :** https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Feral — bouclier gauche déployé.
GÉOMÉTRIE ET FIDÉLITÉ : Bouclier Feral ouvert : segments articulés déployés sur le bras gauche, mécanisme central et superposition des pièces en éventail ou disque selon les captures réellement vérifiées ; différence structurelle exacte entre replié et ouvert. Préparer états 0, 25, 50, 75, 100 % avec une pièce par PNG/frame et VFX d'absorption d'impact séparé. Garder le bras et le buste hors de l'image pour une intégration modulaire.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : shield-center | petals-independent | structural-frame | impact-spark | energy-overload-vfx.
PIVOTS ET RIG : same left-forearm center as folded state.
INTERDIT : Interdire bouclier à main autonome ou rayon laser inventé ; l'overload concerne l'énergie du jeu.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 10. Feral — Crossbolt Gun et flèche guidée — `feral-crossbolt-gun`

**Référence officielle :** https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Feral — Crossbolt Gun et flèche guidée.
GÉOMÉTRIE ET FIDÉLITÉ : Générer deux actifs distincts : (A) arme Crossbolt Gun, silhouette tenue en main selon vues officielles, poignée, arc/mécanisme, rail et canon ; (B) Crossbolt Arrow guidée, projectile seul avec variations d'orientation et piste de traînée séparée. Rédiger un prompt et un fichier final par actif. Assurer la bonne taille relative à la paume Yautja et l'emplacement de sortie, sans créer de projectile déjà collé au canon.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : crossbolt-gun-shell | grip | guide-mechanism | crossbolt-arrow | trail | hit-vfx.
PIVOTS ET RIG : front-hand weapon pivot; projectile muzzle independent.
INTERDIT : Ne pas remplacer par bow traditionnel, smart disc ni fusil humain.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

## 11. Backpack et monture plasma — arrière vérifiable — `backpack-true-rear-harness`

**Référence officielle :** https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939

```text
UN SEUL ASSET PAR IMAGE, PNG transparent, AUCUNE TYPOGRAPHIE, AUCUNE PLANCHE MULTI-VUES, AUCUN DÉCOR. Projet : Yautja — La Longue Chasse, 2D UHD.
SUJET : Backpack et monture plasma — arrière vérifiable.
GÉOMÉTRIE ET FIDÉLITÉ : Produire uniquement un harnais dorsal indépendant de la morphologie : straps d'épaule gauche/droite, attache thoracique derrière les omoplates, ancrage pelvis, port éventuel de réserve d'énergie et support du bras articulé. La version Feral ou Jotun ne reçoit pas automatiquement le même pack qu'un Hunter standard ; décrire seulement le matériel visible de la version cible et garder un état 'aucun pack' si absent. Une vue de dos physiquement dessinée et un trois-quarts arrière devront correspondre à la même géométrie.
CALQUES MOBILES / FICHIERS DIFFÉRENTS : back-strap-left | back-strap-right | back-carrier | caster-mount | power-cable | no-pack-variant.
PIVOTS ET RIG : torso=(127,199), casterShoulderMount from hunterRig.ts.
INTERDIT : Ne pas générer un backpack générique de SF ni une vue faussement miroir.
SORTIE : vue demandée intégrale ou partie entièrement visible, couleurs naturelles, usure vérifiée, texture netting/peau/métal localisée, éclairage directionnel neutre, qualité jeu de combat HD, taille et alpha adaptés au découpage, aucun effet non demandé.
REVUE : comparer à des captures officielles aux quatre angles de la version PHG exacte, annoter les écarts de proportions, les accessoires non vus et la compatibilité de chaque pivot dans Forge, Homeworld et HuntCanvas. Marquer les angles extrapolés « inferred », le sprite généré « draft » et aucun matériel « validated » avant contrôle humain.
```

---

**État de ce fichier :** 11 prompts supplémentaires créés, aucun asset graphique issu de ces 11 prompts certifié automatiquement. Contrôle unitaire à la génération et en jeu requis.

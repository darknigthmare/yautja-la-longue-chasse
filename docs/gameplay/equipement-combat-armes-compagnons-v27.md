# V27 — Armes de mêlée effectivement équipées pour les Acolytes et compagnons

**Projet :** Yautja — La Longue Chasse. **Date :** 8 décembre 2026.  
**Branche :** V27 empilée sur PR #284, qui dépend de la triade tactique V25.1 et de la maîtrise terrain du propriétaire #269.  
**Statut :** code de portée/équipement, rendu existant, fiche quartier et tests ajoutés. Pas d'images inédites, de certification 1:1, de nouveaux objets, de fusion ou déploiement.

## 1. Le manque corrigé

Les personnages de la triade possèdent déjà **un Loadout réellement défini** (deux emplacements d'armes, deux emplacements d'outils, armure). Les films, les compagnons originaux et les personnages historiques n'utilisent pas tous les mêmes équipements. Pourtant leur frappe d'escorte avait une portée fixe de **108 unités de jeu** et le rendu de mission choisissait systématiquement le premier slot d'arme avec une extension générique des wristblades.

La V27 commence à exploiter **les armes de mêlée réellement déclarées** à cette identité, avec une distinction de portée **physique** et de rendu, sans prétendre avoir fabriqué les nouveaux sprites des héros. Une arme officielle comme le smart-disc ou le plasmacaster n'est **jamais** convertie en mêlée ou en projectile imaginaire pour gonfler les statistiques.

## 2. Mécanique exacte

| Arme déjà présente dans les deux slots du vrai chasseur | Portée géométrique | Animations/rendu du jeu |
| --- | ---: | --- |
| Wristblades | 108 unités de jeu | Le slot réellement occupé est choisi, extension pendant la frappe du personnage |
| Combistick | 146 unités de jeu | Le slot déclaré est sélectionné ; frappe d'allonge, sans boule de plasma ni bonus de dégâts artificiel |
| Ni l'une ni l'autre | 108 unités (ancienne défense rapprochée) | Le porteur conserve son équipement, sans faux wristblades ni prétention d'arme signature certifiée 1:1 |

Ces distances sont des **valeurs originales d'équilibrage**, pas des dimensions canoniques des armes. Le même déplacement 2D, la physique, la trajectoire, les plateformes, le mur, le couvert opaque et la ligne de vue déterminent toujours si la vraie frappe peut toucher. Aucun bonus ou niveau n'est attribué par une simple posture.

### Selon les ordres V25

- **Suivre / Couvrir :** le compagnon préfère le combistick **s'il le possède déjà**, pour se positionner à l'avant et garder un ennemi menaçant à distance.
- **Tenir / Regrouper / Extraction :** il préfère les wristblades **s'il les possède déjà**, pour un combat plus proche.
- Si l'arme préférée n'est pas présente, il n'utilise **que l'autre arme de mêlée réellement équipée**. Si les deux manquent, il conserve la frappe rapprochée de compatibilité en attendant un traitement visuel spécifique.

Cette politique suit la personnalité et le matériel existant ; elle n'introduit pas de nouvelle caste, d'autorité de clan, de droit à un biomask, de véhicule ou de rang social.

**IMPORTANT :** le bonus de maîtrise V26.1 reste max(V22, loyauté V26) + serment pledged, plafonné à +6. La V27 ne change ni les PV, ni les dégâts de base, ni la cadence, ni les collisions de projectile, ni le choix du chef de clan.

## 3. Gestion des héros historiques et héritiers

Les compagnons tirés des références Predator/AVP/NECA/PHG conservent leurs **deux emplacements d'armes existants**. La V27 ne génère ni nouvelle arme signature de Exalted, Dark, Wolf, Scar, Celtic, Chopper, City Hunter ou Dek, et ne prête pas à un héritier original les équipements appartenant au mort.

Un Yautja de continuité historique part quand sa mission filmique arrive. Son ancien slot de combistick ne devient pas automatiquement la propriété du joueur. Un nouvel héritier du clan dispose de **son propre kit** et de ses propres reçus de loyauté.

**Le jeu représente encore les corps par ses six morphotypes bitmap natifs.** Le chargement du slot réel n'est pas un sprite 1:1 de l'arme filmique, et le comportement de la lance ne garantit pas une nouvelle animation de hampe articulée tant que ces images ne sont pas produites et validées.

## 4. Fichiers et gameplay raccordés

- app/game/systems/companionCloseCombatV27.ts : lecture des deux WeaponId du vrai Loadout, choix déterministe par posture, slot 0/1, portée physique et provenance « recorded-loadout » ou « unverified-close-defence ». Aucun registre d'acquisition.
- app/game/systems/huntInsertion.ts : le test réel de frappe prend désormais la portée de l'arme du compagnon. Les validations d'ennemi vivant, engagé, visible, non-boss, portée verticale et couvert opaque restent **toutes nécessaires**.
- app/game/HuntCanvas.tsx : le mini-chasseur affiché en mission sélectionne **le bon slot**, ne sort les wristblades pendant le coup que si c'est vraiment l'arme choisie, et montre la source/portée dans le HUD de triade.
- app/game/CompanionResidencePanel.tsx : affiche les vraies stats individuelles (PV, dégâts de base, intervalle de coups) et l'arme associée aux deux familles de tactiques. Ce panneau n'effectue **aucune mutation de la sauvegarde** et ne vend aucune arme.
- tests/companion-close-combat-v27.test.mjs : vérifie tous les ID du roster, les deux originaux Ka’rhek/Saar-Kesh, les deux slots d'armes, les postures, la portée géométrique, les couvertures, les ennemis fuyants, les boss et les raccordements JSX.
- Workflow V27 : exécution des nouveaux tests, du moteur natif (hunt-insertion) et du pont de loyauté V26, TypeScript et lint.

## 5. Recette joueur

1. **Ka’rhek :** en Suivre ou Couvrir, il utilise son combistick (slot 0, portée 146). En Tenir ou Regrouper, il utilise ses wristblades (slot 1, portée 108). Les deux modèles doivent être effectivement enregistrés dans son équipement ; le passage de posture ne les crée pas.
2. **Saar-Kesh :** dans son kit d'acolyte, les wristblades sont au slot 0 et le combistick au slot 1 : le rendu doit effectivement **changer de slot**, et non donner une arme du chef à ce cadet.
3. **Précision :** positionner un ennemi hostile à 130 unités : la lance peut toucher, les wristblades ne peuvent pas ; à 147 unités la lance ne touche pas. Les couverts opaques empêchent encore les deux.
4. **Code de chasse :** un ennemi qui se replie, n'a jamais engagé la triade, ou est un boss ne devient pas une cible gratuite. L'allonge ne doit pas faire passer l'attaque à travers un obstacle.
5. **Retour au vaisseau :** ordres extraction, sauvetage et statuts de blessure restent entièrement gérés par le moteur d'embarquement, pas par l'arme.
6. **Reprise :** le même ID compagnon et le même ordre de checkpoint rétablissent le même choix d'arme ; aucune nouvelle case de sauvegarde ou migration nécessaire.
7. **Compatibilité V21/V24 atelier :** les plaques, teintes, brassards forgés et matériaux possédés sont **orthogonaux** à cette compétence. Un brassard décoratif ne transforme pas le combo de base en canon/plasma.

## 6. Production artistique encore à réaliser

Chaque arme portée par une identité doit être revue à l'échelle de son morphotype et de la source visuelle 1:1 :

- **Combistick :** hampe (base + pointe + segments télescopiques), plusieurs états replié/déplié, poignée et main distinctes, pivot d'épaule/coude, accrochage dos/hanche, directions G/D, poses garde/extension/impact/repli et collision visuelle cohérente avec l'allonge 146.
- **Wristblades :** plusieurs lames et segments séparés, trappe, gauntlet, translation par rail, pivot poignet, pose dos, blocage à hauteur du corps, impacts et esquive. Une teinte de brassard de clan n'est pas une nouvelle paire officielle de lames.
- **Exalted/Dark/Wolf/Scar/Celtic/Chopper :** les véritables modèles doivent provenir des références attribuées à leur oeuvre (film/jeu/figurine), sans transformer les armes du joueur en patrimoine du héros. Les capacités et silhouettes particulières ne sont **pas jouables dans cette tranche**.
- **Fidélité 1:1** : sourcer la frame/édition/jeu, dimensions, alpha, colorimétrie, profondeur, occlusion dreadlocks, six corps, pivots et rendu en jeu. Le fait de choisir le vrai slot d'arme ne certifie pas les images.

## 7. Critères d'acceptation avant fusion

- CI du **dernier SHA** : nouveaux tests V27 + intégration V26 + vrai moteur/roster + TypeScript/ESLint.
- Test navigateur en vue de côté sur chaque morphotype, masque/visage, direction, dénivellation, garde/attaque, extraction et reprise.
- Ne pas réintégrer la PR #281 ancienne sans V26.1. Réconcilier aussi la garde-robe V24 de PR #279 et les biomasks V24.1 de PR #282.
- Aucune perte de données, double arme, promotion de rang ou signature canonique attribuée sans source et sans objet physiquement obtenu.
- **Non livré :** images/sprites UHD nouveaux, nouveaux projectiles, armes uniques animées, Vercel, fusion dans main, réussite CI tant que les jobs ne sont pas conclus.


## V27.1 — Couloir de frappe et sécurité de l'escouade

L'allonge réelle du combistick doit respecter la **présence des autres Yautja**, pas simplement les couverts du décor. La suite V27.1 ajoute une vérification géométrique de la trajectoire entre le centre du porteur et celui de sa cible. Une lance ou une lame ne peut pas traverser le second compagnon pour atteindre un adversaire alors que celui-ci se trouve réellement dans le couloir de frappe.

- **Compagnon debout :** frappe suspendue si son corps est entre la main et la cible, jusqu'à ce qu'une position sûre soit libre.
- **Compagnon au sol ou laissé derrière :** son corps reste physiquement présent et empêche encore la traversée. Une posture « Tenir » ne rend pas un équipier intangible.
- **Embarqué ou évacué :** ce corps ne peut pas rester un obstacle fantôme dans le combat, conformément au moteur d'extraction.
- **Compagnon derrière le tireur ou au-delà de la cible :** la frappe est autorisée si toutes les autres règles sont satisfaites.
- **Compagnon en hauteur hors de la trajectoire :** ne bloque pas abusivement une attaque au sol.
- **Coordonnées invalides :** la frappe est refusée, et non miraculeusement prolongée.

Le contrôle utilise un test de segment contre le rectangle du corps, avec **5 unités de marge de sécurité**. C'est une tolérance d'équilibrage et d'animation, pas une dimension officielle d'une lance Yautja. La V27.1 **n'ajoute pas** de dégâts amicaux ou de points de vie : elle évite une frappe incohérente. L'IA peut encore se déplacer réellement, regrouper la formation et tenter sa frappe au prochain cooldown normal.

**Implémentation :** companionMeleeCorridorClearV271 dans app/game/systems/companionCloseCombatV27.ts, appliqué par stepHuntCompanions après la portée et avant la ligne de vue. Les tests incluent un deuxième Yautja placé physiquement entre la lance et sa cible, puis écarté ; aucune hitbox, propriété, statut de mission ou sauvegarde n'est ajoutée.

**À réaliser visuellement :** animation d'évitement de lance entre alliés, échange d'axes de couverture, transition épaule-poignet, effets sonores gestuels et rigging 1:1 de hampe/pointes avant de certifier la chorégraphie. Aucun de ces sprites nouveaux n'est revendiqué dans V27.1.

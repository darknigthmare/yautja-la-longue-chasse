# V24 — Réconciliation des biomasks, pièces individuelles et vérification physique

**Yautja — La Longue Chasse** · tranche de production empilée sur PR #281 / #280 / #269, sans fusion production.  
**Statut :** catalogue source-aware, contrôle fichiers réel et page Dev. **Aucun nouveau biomask, planche UHD, animation ou certification 1:1 créé par ces outils**.

## 1. Pourquoi le chiffre « 46 masques manquants » ne doit pas être effacé

Une remontée antérieure indiquait **46 masques Yautja encore manquants**. Ce nombre vient d'un autre suivi, qui peut compter des masques propres à des skins/figurines, des variantes de face/époque, des pièces d'animation et d'autres domaines que la sélection actuelle.

Ce lot vérifie un périmètre **plus étroit et objectivement mesurable** : les identifiants qui sont réellement proposés dans le menu HunterLook du jeu. La réconciliation des 46 éléments exige encore **la liste source des 46**, leur version et leur correspondance avec les identités runtime, sans inventer des lignes ni supprimer celles qui restent à produire. 33 masques sélectionnables ne signifient donc ni 33 fichiers manquants ni 13 masques déjà fabriqués parmi les 46.

### 1.1. État de la sélection, observé dans le code

| Catégorie réelle | Nombre de fiches | Statut |
| --- | ---: | --- |
| Références guidées V62 : Predator, Predator 2, AVP, AVPR, Prey, Predators, NECA, Badlands | 14 | URL d'image connue ; géométrie 1:1 et source à certifier selon oeuvre |
| Créations de clan conservées V62 | 11 | **Silhouettes V3 partagées** avec des masques plus anciens ; identité propre pas encore validée |
| Concepts originaux V133 | 7 | PNG source et WebP candidats ; ne représentent pas automatiquement la géométrie de PHG |
| Elder original | 1 | Masque de clan original, non preuve d'identité canonique |
| **Total sélectionnable** | **33** | Ni contrat d'acquisition, ni taux de complétude artistique |

La variante « visage découvert » est une option **sans masque**, donc hors des 33. Plusieurs personnages peuvent utiliser le même masque : c'est un lien de preset à vérifier, pas une preuve de parenté ni forcément une erreur de canon. Le code V24 trace donc aussi **tous les liens du catalogue HunterPreset vers un BiomaskId**, y compris les silhouettes partagées.

### 1.2. Présence dans le dépôt — vérification de répertoire GitHub

Relevé réalisé sur la branche V24, sans validation du pixel :

- 14 fichiers PNG dans public/game/sprites/v62/masks : berserker, boar, celtic, chopper, city, dek, enforcer, falconer, feral, fugitive, jungle, scar, snake et wolf.
- 12 fichiers WebP dans public/game/assets/v3/actors/yautja/hunter/masks/registered : berserker, celtic, chopper, city, dek, elder, enforcer, feral, fugitive, jungle, scar et wolf.
- 7 WebP conceptuels dans public/game/assets/v133/concept-masks : glypic, instinct, nova, paroxysm, requiem, tyrant et warlord.

**Cette liste n'est pas une preuve de décodage, d'alpha, d'intégration, d'animation, de fidélité à une scène ou de source licenciée.** Le contrôle technique V24 inspecte ces aspects binaires et produit un manifeste de preuves par chemin ; la revue artistique 1:1 reste humaine.

## 2. Fonctionnalités V24 codées

### 2.1. Catalogue indépendant des sauvegardes

app/game/systems/biomaskProductionV24.ts dérive directement les 33 fiches du tableau MASK_OPTIONS, puis croise :
- REFERENCE_BIOMASKS_V62 et son oeuvre ;
- PRESERVED_BIOMASKS_V62, y compris legacyMaskId pour déceler une coque réutilisée ;
- les sept conceptBiomasks V133 ;
- les vrais chemins renvoyés par hunterMaskThumbnailPath et hunterMaskRigPath ;
- HUNTER_PRESETS pour relever les liens acteur/masque, et signaler les presets multiples.

Ce fichier n'ajoute **aucun BiomaskId**, ne donne pas de masque gratuit, ne crée aucune source de recette ni n'édite une sauvegarde. Champs de certification laissés à false.

### 2.2. Script de contrôle physique de la branche

scripts/audit-biomask-customization-v24.mjs :

- compile les exports TypeScript des vrais registres via esbuild, sans listes copiées ;
- valide les chemins public/game et bloque les séquences de remontée, les chemins extérieurs et les symlinks directs ;
- distingue chemin manquant, illisible, invalide et image lisible (avec/sans alpha) ;
- pour un fichier réellement lisible, calcule SHA-256, taille, dimensions, format et présence de canal alpha avec sharp ;
- émet le rapport JSON contenant provenance, maskId, réutilisation, fichiers trouvés/manquants et statuts, sans inventer de certificat ;
- mode --check : échoue sur une image corrompue ou un chemin invalide, mais **une image manquante reste une tâche de production, pas un unlock automatique ni une panne de build par défaut**.

Invocation : node scripts/audit-biomask-customization-v24.mjs --check --report outputs/qa-biomasks-v24/manifest.json

### 2.3. Page Dev

La page /dev/lore-inventory héberge app/dev/biomask-production-v24.tsx, une section dédiée aux masques avec recherche, filtres de provenance, option « coques partagées », détails techniques et liens à leurs profils.

Le bouton **Vérifier les fichiers des filtres** effectue au maximum six HEAD HTTP en parallèle et recherche **un type MIME image/** : il refuse de classer comme image un HTML renvoyé en fallback par la SPA. Statuts : accessible, manquant ou indéterminé. Il ne valide pas les pixels, le hash, les clips, ni la fidélité au canon. Le véritable inventaire approfondi reste le script Node.

## 3. Contrat de production d'un biomask 1:1

Chaque source identifiée doit produire un véritable **package de sprite par acteur et par morphotype compatible**, au minimum :

1. **Silhouette de référence** : masque porté, enlevé et gabarit facial sans masque ; ne pas confondre ossature Yautja et visage humain.
2. **Pièces transparentes séparées** : coque, visière/lentille, capteurs, charnières, attaches nuque, embase de visée et dommages/impacts.
3. **Projections** : G/D, face, dos, trois-quarts, inclinaison, masque de profondeur et occlusion sur les dreadlocks.
4. **Animations** : équiper, enlever, activer vision, scanner, changer vision, viser, prendre un coup, résister à une chute, casser ou retirer le masque, dissiper camouflage.
5. **Sources** : film (screencap et timecode), jeu (capture personnelle et version), figurine/comic (page/édition), original (bible et croquis). **Séparer année d'une œuvre et année diégétique** : Predator 2 est sorti en 1990 mais son récit se déroule en 1997.
6. **Alignement technique** : résolution sprite d'origine, proportions à taille de tête dans les six corps du jeu, pivot stable, couches devant/derrière, tête démasquée sans superposition.
7. **Certification** : preuve visuelle avant/après, chemins existants, hash, dimensions/alpha, transitions et contrôle *dans le jeu*, sur plusieurs animations ; ne jamais conclure « 1:1 » parce que le fichier est présent.

Les personnages historiques gardent leurs propres équipements ; leurs héritiers originaux reçoivent des masques distincts **obtenus par leurs propres rites** et non le même objet du film accordé automatiquement.

## 4. Grille des anomalies à traiter

| Détection | Action correcte |
| --- | --- |
| ID catalogué, chemin absent | Produire/lier le fichier, garder la fiche, revoir consommateurs et fallback |
| Fichier lisible, silhouette non conforme | Maintenir « non certifié », créer remplacement avec capture/source |
| Plusieurs skins utilisent une coque | Vérifier si cela est documenté ; créer des pièces spécifiques seulement si nécessaire |
| Masque original V3 reprenant coque film | Conserver l'original comme tel et créer sa coque propre si demandée, sans modifier l'acteur canonique |
| Front parfaitement calé mais dos non compatible | Réviser pivots, profondeur, occlusion dreadlocks et animations, ne pas valider |
| Image du visage trop humain | Revoir morphologie mandibulaire/crânienne, yeux, dreadlocks et échelle par race/morphotype |
| Nouvelle variante figurine/PHG absente des 33 | Réconcilier ID/œuvre/version, source visuelle et droit de sélection, puis proposer un nouveau maskId **dans une PR d'assets dédiée** |
| 46 éléments du suivi ≠ 33 IDs runtime | Faire une matrice par ID, source et état ; ne pas compter automatiquement comme « terminés » ou « absents » |

## 5. Raccords sans doublon avec les systèmes existants

- V21 garde la garde-robe individuelle (couleurs/dreads/laser) ; V24 n'offre ni nouveau stockage ni effet caché.
- V22 reste le registre des huit domaines de production (Yautja, animaux, véhicules, vaisseaux, maison) ; V24 ajoute **un zoom technique sur les masques** et leur fichier présent, pas une neuvième famille de propriété.
- V23 garde les bonus de maîtrise issus des chasses ; une nouvelle peinture/masque ne donne pas ce bonus ni le rang Elite.
- La chronologie V12/V13 et les héritiers V19/V20 n'attribuent aucun masque du mort à son représentant.
- Les masques de DLC Predator 1/2, AVP, Prey, PHG, NECA, Badlands, Killer of Killers et comics doivent être rapprochés de leur **référence et pack** avant de créer de faux duplicatas d'identités.

## 6. QA et statut de livraison

- tests/biomask-customization-audit-v24.test.mjs : couvre les 33 IDs sélectionnables, types, sources, identités des masques partagés, liens des presets et exécution réelle du script en répertoire temporaire ;
- workflow CI .github/workflows/biomask-source-audit-v24.yml : tests, typecheck, lint, audit PNG/WebP et publication du rapport JSON comme artifact si Actions fonctionne ;
- validation du **SHA final de la PR** obligatoire, plus inspection de l'interface et des 46 fiches du suivi original, non disponibles comme matrice certifiée à ce stade.

**Non livré :** création de fichiers d'image, retouches 1:1, nouveau biomask équipé, attribution de propriété, animations, scènes de mise/retrait, validation de toutes les références de la franchise, résolution réelle des 46 masques signalés, déploiement Vercel. Ces tâches ne peuvent pas être clôturées sur la seule base de ce rapport.


## V24.1 — Rapprochement des catégories officielles PHG déjà présentes dans le dépôt

**Extension de la même PR (08/12/2026).** Le catalogue historique app/game/data/phgOfficialCosmeticsV141.json fournit des références de personnalisation nommées ; elles sont maintenant consultées **sans confondre leurs natures** par app/game/systems/biomaskSourceReconciliationV241.ts et la page Dev.

| Famille source | Fiches PHG cataloguées | Comparaison au jeu |
| --- | ---: | --- |
| Masques de **géométrie** nommés | 3 | Mr Black, City Hunter Rebreather, Saber : référencés comme **formes à étudier**, aucune coque runtime automatiquement attribuée |
| **Teintes / matières** de biomask | 8 | Sept étudiées par des originaux V132 ; Ogre est seulement référencé à une autre étude V131, **pas déclaré installé comme V132** |
| **Warpaints** appliquées | 6 | Motifs et peintures de guerre ; ne créent **aucun** BiomaskId ni une nouvelle coque |
| **Compatibilités/correctifs** PHG | 3 | Pirate n'est pas magiquement débloqué par une note de patch ; Scar/Jungle exigent une revue source et contexte |

Les **vingt fiches de rapprochement** sont une matrice de **sources et règles**, pas un ajout de 20 masques, ni une réduction automatique du suivi des 46 manquants. Les sept études V132 Requiem, Nova, Instinct, Glypic, Tyrant, Warlord et Paroxysm sont **des créations interprétatives non certifiées 1:1**, malgré la similarité de nom avec une teinte officielle PHG.

Cette section est aussi filtrable dans /dev/lore-inventory, où elle affiche l'URL de référence, l'item PHG, l'étude originale éventuelle, la catégorie et le travail artistique à accomplir. Aucun bouton d'acquisition n'est introduit.

Le script de vérification physique et le workflow V24 ont été durcis : checkout **sparse** du code et des **répertoires biomask réels** V62/V3/V133 plutôt qu'un clonage intégral des gigaoctets du jeu ; vérification alpha/hachage/dimensions ; génération des types Next et contrôles TypeScript/ESLint. **Les CI restent à valider** sur le SHA définitif, la revue artistique 1:1 et la réconciliation Excel/anciens lots ne sont pas déclarées effectuées.

# V8 — Acolytes connus, héritiers mémoriels et alliances de continuité

**Yautja — La Longue Chasse · 7 décembre 2026 · PR #269, branche de développement.**
**Statut :** cinq nouveaux profils raccordés à la triade, aux recrutements existants, aux quartiers et à six contrats de chasse chacun. Ce sont des alliances écrites pour un fan-game et **non** une suite officielle ni des gabarits artistiques 1:1 déjà validés.

## 1. Inventaire canonique et règle de continuité

| Origine | Statut dans la source | Identité recrutée dans cette PR | Règle irrévocable |
| --- | --- | --- | --- |
| **Scar — AVP 2004** (`Y-175`, preset historique `scar`) | Mort après l'affrontement contre la Reine, puis victime du chestburster | **Kha'Rek**, `avp-scar-memory`, **nouveau** représentant original de la mémoire du rite | Ni clone, ni fils affirmé, ni masque historique transmis gratuitement |
| **Celtic — AVP 2004** (`Y-044`, preset `celtic`) | Mort contre Grid à Bouvetøya | **Tor'Kaal**, `avp-celtic-memory`, chasseur original gardant une tradition du filet | Pas de Celtic vivant en campagne, pas de récupération gratuite de son équipement |
| **Chopper/Gill — AVP 2004** (`Y-045`, preset `chopper`) | Mort dans l'attaque du Xénomorphe Grid | **Cha'Ruun**, `avp-chopper-memory`, chasseur original de la tradition commémorative | Aucun retour en tant que Chopper ou parenté officielle créée |
| **Exalted One — PHG 2025** (`Y-080`) | Jeune chasseuse dont la biographie raconte le rite, le temple et l'obtention de deux lames d'or | `phg-exalted-guest`, **même personnalité historique** en invitation **alternative** de fan-game | Pacte d'égale à égal ; le récit PHG reste intact, la rencontre avec le joueur n'est pas canonique |
| **Dark — AVP jeu 2010** (`Y-063`) | Young Blood au départ, ensuite Elite après son épreuve | `avp-dark-guest`, **même personnage** dans une rencontre **alternative** après son rite | Dark conserve son rang Elite ; il ne recommence pas comme simple novice soumis |

Ce périmètre n'ajoute **aucune espèce Yautja officiellement nouvelle**. Un clan, un biomask, des cornes, la couleur de peau, une prothèse, une classe PHG ou un titre de guerre ne sont pas en eux-mêmes une autre espèce. Les personnages historiques continuent d'exister dans les archives et dans leurs DLC, sans être fusionnés avec leurs représentants.

**Autres éléments catalogués et non accordés automatiquement :** Dek (forme son propre clan avec Thia et Bud après Badlands : contacts diplomatiques futurs), Kwei (mort : mémoire originale possible), Temple Guard (archétype/rôle, pas identité unique), Young Blood anonyme et autres figures des comics/NECA à vérifier œuvre par œuvre. L'option « même tribu veut venger le mort » reste une **fiction originale** clairement nommée, sans transformer une origine présumée en fait canon.

### Références externes à examiner à l'étape art/QA
- Film *Alien vs. Predator* (2004), profils Scar/Celtic/Chopper et devenir : https://www.avpcentral.com/predators-from-avp-2004
- Source officielle IllFonic sur Exalted et les Dual Swords : https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265
- Campagne Dark / AVP 2010 (source secondaire, révision à demander sur captures de jeu) : https://en.wikipedia.org/wiki/Aliens_vs._Predator_(2010_video_game)
- *Predator: Badlands* : https://www.20thcenturystudios.com/movies/predator-badlands

Les liens constituent des **sources et pistes**, pas des fiches de sprites certifiés, des licences de gameplay transférées ou la preuve de chaque animation.

## 2. Cinq recrutements avec prix, niveaux et statistiques issus du code

Les valeurs ci-dessous sont des **valeurs originales d'équilibrage du jeu** dans `knownYoungBloodCompanionsV1.ts`, non les stats canon des films, jeux ou DLC. Le niveau de design ne vaut pas rang ni expérience personnelle acquise.

| Candidat | Statut / niveau conseillé | PV / dégâts / cadence | Requis au préalable | Nouvelle chasse puis recrutement |
| --- | --- | --- | --- | --- |
| Kha'Rek — veilleur de Scar | Rare, niv. 21, Blooded | 111 PV, 9 dégâts / 1,72 s | 1 750 honneur ; ruines + ruche terminées | Ruines, score ≥ 72 et 3 scans ; 3 décisions, alcôve à 45 marques |
| Tor'Kaal — gardien de Celtic | Rare, niv. 21, Blooded | 130 PV, 11 dégâts / 2,05 s | 2 250 honneur ; ruines + volcan terminés | Marais, score ≥ 75 et 3 scans ; 3 décisions, alcôve à 45 marques |
| Cha'Ruun — mémoire de Chopper | Rare, niv. 21, Blooded | 103 PV, 10 dégâts / 1,78 s | 1 950 honneur ; ruche + jungle terminées | Ruche, score ≥ 73 et 3 scans ; 3 décisions, alcôve à 45 marques |
| Exalted One — invitée | Élite, niv. 31, Elite joueur | 142 PV, 14 dégâts / 1,58 s | 4 500 honneur ; jungle + ruines terminées | Ruines, score ≥ 86 et 3 scans ; 3 décisions, alcôve à 45 marques |
| Dark — invité | Légendaire, niv. 41, Elite joueur | 154 PV, 14 dégâts / 1,42 s | 5 700 honneur ; ruines + ruche terminées | Glace, score ≥ 88 et 4 scans ; 3 décisions, alcôve à 45 marques |

Les cinq dossiers demandent en plus un statut de justice **recognized/conditional**. L'exil seul et Bad Blood ne permettent pas d'acheter leur allégeance. Toute mission Warp actuellement active est incompatible avec la signature : retour au hub principal d'abord. **Cela n'établit pas encore une synchronisation automatique des 2004, 2010 et 2025 dans le monde** : les rencontres Exalted et Dark sont des invitations non canoniques explicites, en attendant de vraies routes d'époques compatibles.

**Le prix de 45 marques paie l'alcôve** (réservation de pièces au quai) : les personnes ne sont pas vendues. Les vaisseaux, masques historiques, armes ou grades des personnages de référence ne sont pas acquis avec l'accord.

## 3. Parcours en six chasses de loyauté

Tous les nouveaux candidats disposent d'une histoire individuelle de **six chapitres**, non une simple réputation de catalogue :

| Parcours | Étapes jouées sur cartes de campagne existantes | Thème des choix |
| --- | --- | --- |
| Kha'Rek, « Les Cendres du Sang » | ruines → ruche → glace → jungle → marais → océan | Preuves du rite, mémoire de Scar, retrait du clan |
| Tor'Kaal, « Le Filet et l'Honneur » | marais → ruines → ruche → désert → volcan → océan | Modestie, piège défaillant, duel loyal |
| Cha'Ruun, « L'Ombre avant la Lame » | ruche → jungle → ruines → glace → marais → océan | Angles morts, solidarité et mémoire de Chopper |
| Exalted, « Les Deux Lames de l'Exaltée » | ruines → jungle → désert → volcan → glace → océan | Droit de la guerrière à ses deux épées et duel sous contrôle |
| Dark, « Les Signaux de BG-386 » | glace → ruines → ruche → volcan → marais → océan | Secours, preuves, rang Elite déjà obtenu |

**Conditions réelles de l'étape :** reconnaissance/recrutement personnel, personnage **physiquement affecté** à la coque et sélectionné parmi les deux partenaires, chasse réellement nouvelle avec `runId` de session, score et scans requis, état `extracted` avec santé positive, puis débrief aux archives et décision conforme au code du personnage.

La sixième étape accepte **serment de coopération** ou **indépendance**. Le serment déjà développé n'accorde que le modeste bonus de soutien existant, appliqué en combat uniquement quand cet allié est présent ; le choix indépendant conserve son dossier sans autoriser un déploiement automatique.

**L'ancien catalogue V7 comptait sept arcs / 42 chapitres.** La V8 comporte **12 arcs / 72 chapitres de terrain** (dont 30 pour ce lot), sans inventer 30 nouveaux mondes. Les **120 quêtes scénarisées V2** restent une production distincte : cartes, personnages, animations, dialogues, VFX/SFX et interactions encore à créer.

## 4. Intégration au moteur

- `app/game/systems/knownYoungBloodCompanionsV1.ts` : cinq profils source-aware, recrutements uniques, statistiques, minimum de rang/honneur, chasses requises, début de continuité, décision de refus, identité de référence, apparence/équipement de **substitution existants**.
- `companionResidence.ts` : cinq appels de contact additionnels, vraie reconnaissance, trois préparations, résidents et quartiers uniques, maximum d'arcs supplémentaires optionnels compatible avec anciennes sauvegardes, conditions d'époque pour le Warp actif.
- `planetInsertion.ts` : vraie triade, statistiques de vie, dégâts et rythme, apparences de secours, armes existantes. Un membre doit être **réellement installé sur la coque sélectionnée**.
- `CompanionQuartersScene.tsx` et `CompanionResidencePanel.tsx` : visage/rig modulaires **de remplacement**, conditions de contact et consultation des chapitres et de la progression.
- `companionLoyaltyContractsV1.ts` : cinq groupes de six chasses et dialogues de décision à choix limité.
- `acquisitionProgressionV1.ts` : origine, statut de continuité, niveau conseillé, preuves exigées, sans vente de personnes.

Les apparences V8 ne prétendent **pas** être les visuels définitifs fidèles à 1:1. Pour Exalted, les **deux épées d'or** restent du contenu artistique et des armes à construire en parties séparées, pas un équipement fictif distribué avec ce patch. Pour Dark, le jeu original AVP 2010 doit être relu visuellement, corps, biomask, armures et combats avant certification.

## 5. Production 1:1 encore requise

Chaque personnage doit recevoir, après validation de références, une superposition sur le gabarit compatible puis des couches parfaitement alignées : corps entier, visage sans masque, masque et accessoires, yeux/mandibules, dreadlocks, torse, membres, équipement, armes en plusieurs morceaux, pivot, vue latérale et arrière, poses, course, saut, attaque, projection, blessures, camouflage et VFX/SFX.

**Source de comparaison :** `hunterLore.ts` et le catalogue maître connaissent déjà Scar/Celtic/Chopper ; conserver leur sprite historique dans le DLC et faire un **sprite distinct** pour les héritiers originaux. Les modèles vivants Exalted/Dark doivent être revus depuis les sources du jeu. Aucun de ces visuels n'est déclaré généré ou intégré dans cette PR.

## 6. Tests et refus attendus

- Une campagne ancienne sans `loyalty` garde ses sauvegardes sans 12 arcs gratuits.
- Aucun acte d'achat n'attribue un Yautja. Les **45 marques** concernent exclusivement son hébergement, après accord.
- Une fiche source présente dans l'inventaire **n'est pas un allié déjà recruté**.
- Une nouvelle chasse, les prérequis de rang/justice et les décisions de formation sont réellement nécessaires.
- L'engagement d'un compagnon distinct empêche l'obtention d'un reçu de loyauté par son camarade resté au port.
- Aucune résurrection de Scar, Celtic ou Chopper, aucun retour du personnage Dark au rang Young Blood, pas de disparition des deux épées historiques d'Exalted.
- Le choix indépendant bloque la triade tout en gardant les archives et l'identité.
- Import/export, propriétaire, revision, dossiers d'une autre époque, armures et positions des quartiers doivent être testés avant fusion.

**Statut GitHub :** travail dans la PR #269, pas fusionné. Typecheck complet, CI et validation navigateur à confirmer avant tout statut terminé ou déploiement Vercel.

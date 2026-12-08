# Audit V5 — races, morphologies, archétypes, véhicules, créatures et équipements connus

**Yautja — La Longue Chasse** · **7 décembre 2026** · **PR #269** · **statut : audit source + intégration de l'inventaire dans `/dev` ; ni nouvel acteur jouable ni art 1:1 certifié**.

## 1. Résultat vérifiable, pas de fausses nouveautés

Le dépôt contient déjà des couches de référence très étendues : catalogue maître de 260 lignes brutes issu de la bible, supplément V14, 53 presets de chasseurs, catalogue de mobilité de 50 modèles (34 machines + 16 montures), classes de vaisseaux et registre d'ennemis V7. Les 260 lignes ne sont pas 260 individus canoniques distincts : aliases, groupes/clans, variantes de DLC, personnages nommés et concepts de jeux y coexistent. Le catalogue complémentaire V5 recense **48 candidats de réconciliation**, pas « 48 races officielles nouvelles ».

Le fichier de preuve machine-lisible est [loreCoverageCandidatesV5.json](../../app/game/data/loreCoverageCandidatesV5.json). Le lecteur [loreCoverageAuditV5.ts](../../app/game/systems/loreCoverageAuditV5.ts) vérifie que les IDs d'alias, modèles et ennemis pointent encore vers les registres du jeu. L'interface [Inventaire Dev](../../app/dev/lore-inventory.tsx) permet recherche, priorités et provenance. Les [22 archétypes métier](../../app/game/systems/hunterArchetypeDesignV5.ts) et [fiches de stats spécifiques](../../app/game/systems/loreCandidateStatsV5.ts) y sont affichés, mais **ne modifient pas les sauvegardes**.

### 1.1. Taxonomie obligatoire

| Catégorie | Critère fiable | À ne pas faire |
| --- | --- | --- |
| Espèce biologique | Source explicite d'une lignée biologique distincte, anatomie/physiologie sourcées | Décréter une nouvelle race parce qu'un Yautja possède des cornes, une prothèse ou une armure |
| Morphotype/gabarit | Silhouette, crâne, membres, traits de peau, corps `classic/elder/super/feral/huntress/young` | Fusionner tous les morphs et écraser les points pivots du rig |
| Clan, tribu, famille | Groupe social/culturel, histoire, symboles et territoire | Créer une unité individuelle par alias ou une nouvelle espèce par clan |
| Rang | Blooded, Elite, Elder, rites et prestige vérifiés dans la chronique | Donner rang automatiquement via une couleur ou un niveau XP |
| Archétype métier | Chasseur, pisteur, médecin, maître-chenil, pilote, Enforcer, etc. | Traiter un poste comme une mutation anatomique |
| Affiliation judiciaire | Enforcer sous mandat; Bad Blood par rupture prouvée; exilé indépendant | Confondre exilé et Bad Blood, ou uniforme avec mandat |
| Individu de franchise | ID canonique, œuvre/continuité et statut temporel | Ressusciter une figure morte ou lui attribuer une parenté non attestée |
| Apparence PHG/NECA | Skin, figurine, masque, peinture ou marketing sous licence | En déduire une identité nouvelle, une puissance réelle ou un véhicule filmique canonique |

### 1.2. Éviter les doublons détectés

- **Grendel / Jotun** : personnage du segment Viking de Killer of Killers déjà présent via le preset `kok-jotun`. PHG ajoute des variations et le Shock Gauntlet : **ajouter un équipement et une variante**, pas un deuxième Yautja identique.
- **Father / Njohrr** : même identité historique déjà représentée dans le jeu par `dek-father`; la Yautja Sword annoncée dans PHG est un **module d'arme** et non un deuxième chef.
- **Oni de Killer of Killers / Oni de Hunting Grounds** : contexte et présentation différents. Les analyser source par source avant d'affirmer une identité unique ou d'en faire deux clones sans justification.
- **Blade Fighter K-93 / Viper** : deux entrées déjà dans les 50 modèles de mobilité; leur art et gameplay demandent des corrections, **ne pas les compter comme nouveaux véhicules 51 et 52**.
- **Motos Badlands et Escape Orb** : les modèles `hunter_hoverbike`, `clan_hoverbike` et `escape_orb` existent. Il faut rapprocher la version film finale des concepts WIP, pas réinventer ces machines.
- **Bone Bison** : le jeu possède une monture de guerre originale `bone_bison_war_mount`. La présence d'un Bone Bison dans Badlands **ne démontre pas qu'il est dressé par les Yautja**. Ajouter une fiche de faune sauvage séparée.
- **Kalisk juvénile / adulte / Bud** : `kalisk-juvenile` existe comme ennemi; Bud peut être un **individu** et l'adulte une **phase de boss**, aucun des deux n'est automatiquement un chien disponible à CITY-28.
- **Machiko, Thia, Tessa** : allié humain ou synthétique, jamais une variante biologique Yautja; rig, voix, intelligence et sauvegarde spécifiques.

## 2. Catalogue complet des 48 dossiers à produire ou réconcilier

**Lecture des colonnes :** P0/P1/P2 = urgence de revue, *niveau* = cible de design (1–50, non XP), statut = comparaison aux registres regardés seulement; les méthodes d'acquisition sont des **propositions de conception**, pas des boutiques fonctionnelles. Un lien indique la source inscrite dans le dossier, pas une certification du visuel 1:1.

### Chasseurs nommés déjà connus des sources (15)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Exalted One Predator | 31 / T4 élite | roster Y-080 ; catalogue only | [Predator: Hunting Grounds DLC 2025](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) |
| P0 | Oni Predator (PHG) | 31 / T4 élite | roster Y-154 ; catalogue only | [Predator: Hunting Grounds DLC 2025](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) |
| P0 | Viper Predator | 31 / T4 élite | roster Y-241; mobilité blade_fighter_viper ; catalogue only | [NECA Series 12 / clan Serpent](https://necaonline.com/2014/09/closer-look-viper-predator-action-figure-series-12/) |
| P1 | Amazon Predator | 21 / T3 rare | roster Y-009 ; catalogue only | [PHG Hunting Party 2](https://predator.illfonic.com/news/coming-soon-predator-hunting-grounds-nextgen-with-bonus-content/) |
| P1 | Anubis Predator | 41 / T5 légendaire | roster Y-014 ; catalogue only | [Predator: Hunting Grounds DLC](https://forum.predator.illfonic.com/c/news/21) |
| P1 | Exiled Predator | 21 / T3 rare | roster Y-081 ; catalogue only | [Predator: Hunting Grounds DLC](https://predator.illfonic.com/) |
| P1 | Gladiator Predator | 31 / T4 élite | roster Y-096 ; catalogue only | [Predator: Hunting Grounds DLC](https://forum.predator.illfonic.com/c/news/21) |
| P1 | Hive Wars Predator | 31 / T4 élite | roster Y-108 ; catalogue only | Kenner / NECA |
| P1 | Hornhead Predator | 21 / T3 rare | roster Y-110 ; catalogue only | NECA / secondary reference |
| P1 | Lasershot Predator | 31 / T4 élite | roster Y-128 ; catalogue only | NECA / Kenner |
| P1 | Pirate Predator | 21 / T3 rare | roster Y-157 ; catalogue only | [PHG Hunting Party 2](https://predator.illfonic.com/news/coming-soon-predator-hunting-grounds-nextgen-with-bonus-content/) |
| P1 | Spiked Tail Predator | 21 / T3 rare | roster Y-202 ; catalogue only | NECA / Kenner licensed collectible |
| P1 | Viking Predator (PHG) | 21 / T3 rare | roster Y-240 ; catalogue only | [Predator: Hunting Grounds DLC](https://predator.illfonic.com/news/coming-soon-predator-hunting-grounds-nextgen-with-bonus-content/) |
| P2 | Nightstorm Predator | 21 / T3 rare | roster Y-150 ; catalogue only | Kenner / NECA |
| P2 | Scavage Predator | 11 / T2 inhabituel | roster Y-178 ; catalogue only | Kenner / NECA |

### Variantes d'identité existante (3)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Father / Njohrr PHG adaptation | 41 / T5 légendaire | roster Y-084; preset dek-father ; existing preset needs equipment | [Badlands / Predator: Hunting Grounds DLC 2026](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) |
| P0 | Jotun / Grendel PHG adaptation | 31 / T4 élite | roster Y-116; preset kok-jotun ; existing preset needs equipment | [Predator: Hunting Grounds DLC 2026 / Killer of Killers](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) |
| P1 | Witch Predator — drones | 21 / T3 rare | roster Y-249; preset witch ; existing preset needs equipment | [Predator: Hunting Grounds DLC 2025](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352) |

### Morphologies et silhouettes, pas nouvelles races attestées (5)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P1 | Bionic / prosthetic body variant | 31 / T4 élite | roster Y-029; preset bionic ; existing preset needs variants | [Predator: Hunting Grounds DLC](https://predator.illfonic.com/news/coming-soon-predator-hunting-grounds-nextgen-with-bonus-content/) |
| P1 | Feral morphological style | 21 / T3 rare | roster Y-085; preset feral-hunter ; existing preset needs variants | [Prey (2022)](https://www.20thcenturystudios.com/movies/prey) |
| P1 | Super Predators | 31 / T4 élite | roster Y-210 ; existing group not species | [Predators (2010)](https://www.20thcenturystudios.com/movies/predators) |
| P1 | Yautja à quatre bras | 31 / T4 élite | roster Y-090 ; catalogue only | Expanded universe / figurine, vérification à compléter |
| P1 | Yautja à trois mandibules | 21 / T3 rare | roster Y-216 ; catalogue only | Expanded universe / source primaire à identifier |

### Personnages non Yautja (3)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Thia — synthétique de Badlands | 21 / T3 rare | non relié aux registres inspectés ; candidate no character preset | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |
| P1 | Tessa — synthétique de Badlands | 31 / T4 élite | non relié aux registres inspectés ; candidate no character preset | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |
| P2 | Machiko Noguchi / humaine liée aux Yautja | 21 / T3 rare | non relié aux registres inspectés ; not in master as yautja | Aliens vs Predator: Prey (comic/novel) |

### Boss de faune (1)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Kalisk adulte | 41 / T5 légendaire | ennemi kalisk-juvenile ; juvenile enemy only | [Predator: Badlands (2025)](https://www.avpgalaxy.net/predator-movies/predator-badlands/kalisk/) |

### Compagnons animaux non canins (1)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Bud — jeune Kalisk | 11 / T2 inhabituel | ennemi kalisk-juvenile ; candidate not in hound roster | [Predator: Badlands (2025)](https://www.avpgalaxy.net/predator-movies/predator-badlands/bud/) |

### Faune à ajouter/revoir (5)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Bone Bison sauvage (Genna) | 21 / T3 rare | mobilité bone_bison_war_mount ; mount original adaptation only | [Predator: Badlands (2025)](https://www.avpcentral.com/badlands-creatures-genna-monsters-guide) |
| P1 | Luna Bug | 11 / T2 inhabituel | non relié aux registres inspectés ; candidate no enemy id | [Predator: Badlands (2025)](https://www.avpcentral.com/badlands-creatures-genna-monsters-guide) |
| P2 | Explosive Grub | 1 / T1 commun | non relié aux registres inspectés ; candidate no enemy id | [Predator: Badlands (2025)](https://www.avpcentral.com/badlands-creatures-genna-monsters-guide) |
| P2 | Genna Vulture | 11 / T2 inhabituel | non relié aux registres inspectés ; candidate no enemy id | [Predator: Badlands (2025)](https://www.avpcentral.com/badlands-creatures-genna-monsters-guide) |
| P2 | Rock Biter | 21 / T3 rare | non relié aux registres inspectés ; candidate no enemy id | [Predator: Badlands (2025)](https://www.avpcentral.com/badlands-creatures-genna-monsters-guide) |

### Flore et environnements dangereux (2)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P1 | Razor Grass (Genna) | 11 / T2 inhabituel | ennemi razor-reed ; candidate specific environment | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |
| P1 | Tree Vine / arbre carnivore (Genna) | 21 / T3 rare | ennemi carnivore-vine ; candidate specific environment | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |

### Véhicules du catalogue à terminer (1)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Blade Fighter Viper — fonctionnalité manquante | 31 / T4 élite | mobilité blade_fighter_viper ; catalogue vehicle no full runtime | [NECA Viper + Blade Fighter](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12) |

### Variantes de véhicules à réconcilier (5)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Badlands Hoverbike — adaptation film | 21 / T3 rare | mobilité hunter_hoverbike ; catalogue model needs screen | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |
| P0 | Blade Fighter K-93 — version Kenner | 31 / T4 élite | mobilité blade_fighter_k93 ; catalogue vehicle no full runtime | [NECA / Kenner 1993 hommage](https://necaonline.com/2014/12/closer-look-predator-blade-fighter-vehicle-and-packaging/) |
| P1 | Cargo Sled — variante/remorque | 11 / T2 inhabituel | mobilité trophy_carrier ; needs catalogue reconciliation | Demande historique V33 / production originale |
| P1 | Escape Orb / sièges d'éjection Badlands | 11 / T2 inhabituel | mobilité escape_orb ; catalogue model needs screen | [Predator: Badlands 2025 / concept WIP](https://www.20thcenturystudios.com/movies/predator-badlands) |
| P1 | Hover Bike Clan Lord | 31 / T4 élite | mobilité clan_hoverbike ; proposed variant not new vehicle | Demande historique de jeu / création originale |

### Vaisseaux connus à approfondir (1)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Navire de Kwei — modules / continuité | 21 / T3 rare | vaisseau kwei-ship ; ship already catalogued needs pieces | [Predator: Badlands (2025)](https://www.20thcenturystudios.com/movies/predator-badlands) |

### Armes séparées (4)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P0 | Chain Whip / Fouet à chaîne Oni | 21 / T3 rare | non relié aux registres inspectés ; weapon module not current two slot | [PHG DLC Oni 2025](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) |
| P0 | Shock Gauntlet Jotun | 31 / T4 élite | non relié aux registres inspectés ; weapon module not current two slot | [PHG DLC Jotun 2026](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) |
| P0 | Yautja Sword Father | 31 / T4 élite | non relié aux registres inspectés ; weapon module not current two slot | [PHG DLC Father 2026](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) |
| P1 | Dual Swords Exalted | 21 / T3 rare | non relié aux registres inspectés ; weapon module not current two slot | [PHG DLC Exalted 2025](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) |

### Gadgets, drones et modules (2)

| Priorité | Candidat | Niveau cible et tier | Présence / manque principal | Source |
| --- | --- | --- | --- | --- |
| P1 | Falconer drone de Predators | 21 / T3 rare | non relié aux registres inspectés ; gear module not current two slot | [Predators 2010](https://www.20thcenturystudios.com/movies/predators) |
| P1 | Witch Scout Drone | 21 / T3 rare | non relié aux registres inspectés ; gear module not current two slot | [PHG DLC Witch 2025](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352) |

## 3. Archétypes : 22 métiers sans créer 22 races

Le registre [hunterArchetypeDesignV5.ts](../../app/game/systems/hunterArchetypeDesignV5.ts) propose 22 rôles, chacun avec spécialités, faiblesses, rang minimal, origine des règles, méthode d'acquisition envisagée, niveau et tier. Exemples : pisteur, chasseur de canopée, traqueur des glaces, duelliste, maître-filet, artificier plasma, soigneur, armurier, maître-chenil, cavalier, pilote, ingénieur de coque, gardien, deux services Enforcer, deux branches renégates, mentor et gladiateur.

Ces archétypes visent les six morphologies du jeu, **après validation spécifique** de l'anatomie, des armes, de la taille et des poses : elles ne sont pas déclarées déjà compatibles sans QA. Les professions/roles existants dans `homeworldNpcVariantsV84.ts` servent de points d'ancrage : ne pas créer 22 nouveaux PNJ simplement en lisant une classe. Les unités rares connues ont des missions de loyauté séparées et doivent accepter le service.

## 4. Fiches de stats et de progression

**Tous les 48 candidats ont** un tier de design T1–T5, un niveau conseillé 1/11/21/31/41, un plafond cible 50 et des familles de caractéristiques détaillées. Les valeurs sont **nulles pour les champs non développés**. Seuls les 8 indices d'un véhicule de mobilité déjà catalogué sont recopiés avec statut `source-catalogue` : ce ne sont pas les stats d'un nouveau véhicule jouable.

- Yautja/mentor : vie, résistances, endurance, camouflage, perception, armes, rang, XP et loyauté selon profils communs.
- Boss/faune : vie, phases, régénération, armure, vitesse, dégâts, charge, perception, comportements de meute, biomes et trophées.
- Bud et autres compagnons non canins : anatomie, mobilité propre, lien, protection, habitat et conditions de transport. **Ne pas réutiliser artificiellement le rig d'un hound.**
- Flore dangereuse : dégât au contact, état de coupure, portée, déclencheur, force d'agrippement, collision, repousse et interactions environnementales.
- Armes : dégâts, cadence, hitboxes, pivots, segments, charge, portée, coûts d'énergie/endurance et armes modulaires.
- Drones : batteries, autonomie, signal, camouflage, durée, rayon de scan, contrôle, destruction et retour.
- Véhicules et vaisseaux : conserver les indices natifs, traiter moteurs, cockpit, sièges, boucliers, modules, VFX et acquisition comme travaux distincts.

## 5. Reconnaissance et acquisition par domaine

Les méthodes SHOP/QUEST/REWARD/DISCOVERY/EVENT/CAPTURE/CRAFT/CLAN-CONTRACT/FACTION/TOURNAMENT/HERITAGE/TRAINING-LOAN/SALVAGE/AGREEMENT/CLAN-COMMISSION sont **des candidats** pour chaque dossier de contenu. Seules les actions propres aux registres existants peuvent octroyer une possession. L'écran Dev est en lecture seule. La piste d'une espèce n'accorde pas une monture, le masque d'un mort n'accorde pas son clone, une classe Enforcer exige un mandat réel et un élève ne devient Blooded qu'après rite de la chronique. Les éléments individuels Yautja ne sont pas achetables comme une marchandise.

## 6. Pipeline de production recommandé pour chaque élément

1. Retrouver la preuve primaire : œuvre, édition/version, capture film/niveau, calendrier de continuité, image de l'objet sous une ou plusieurs vues ; conserver URL et le niveau de confiance. Pour les sources secondaires (ex. certaines créatures de Genna), vérifier le film lui-même avant d'attribuer une identité canonique.
2. Réconcilier les IDs existants (`catalogueRoster`, `hunterLore`, `mobility/catalogue`, `enemyRosterV7`, `shipCatalogue`, sprite packs, DLC). Si c'est un alias : pointer sur l'ID existant plutôt que le dupliquer.
3. Choisir la vraie famille (individu / morph / classe / espèce / machine / arme / PNJ / environnement). Appliquer le bon blueprint de stats, rig, animations, scènes, IA et capacités.
4. Produire visuels complets et pièces séparées **sous même perspective/échelle** ; définir pivots, masques, corps, membres, armes, points de prise, VFX/SFX, séquences de mort, course, saut, attaque et camouflage. NECA : aspect vivant/cinématique, pas texture plastique de jouet.
5. Créer un mode d'acquisition au **lieu physique** : maître, rite, vendeur, événement, chasse, découverte/capture non létale, remise de mission ou récupération ; reçu source et état sauvegardé uniques. Les contrats Enforcer/Bad Blood sont filtrés selon justice/mandats.
6. Connecter gameplay à la campagne, aux montures/chenil/garage, au Clan Ship, aux planètes, au RTS/Outer Ops et The PIT selon droits ; éviter les doubles déploiements.
7. Ajouter test du moteur réel, scène navigateur, sauvegarde ancienne/future, preuve artistique frame par frame, performance du rig modulaire et mise à jour des statuts DEV.

## 6.1. Contenus à surveiller lors de l'audit intégral des autres médias

**Ces noms sont déjà présents dans le roster, la bible ou les presets inspectés : ne pas les additionner aux 48 dossiers comme « absents » sans preuve.** Leur approfondissement réclame surtout des vérifications d'animations, de rangs, d'armes séparées, de scènes et de continuité.

| Piste complémentaire | Source à rapprocher | Manques à rechercher et précautions |
| --- | --- | --- |
| Big Mama, Valkyrie, Cleopatra, Huntress et représentantes de clan | Comics, PHG, productions originales | Matriarches, guerrières, cour, tailles et voix : le genre ou la fonction ne justifie pas une nouvelle espèce. Réutiliser la morphologie huntress et produire les différences réellement sourcées |
| Greyback / Golden Angel, Shaman, Ancient, Elders | Predator 2, NECA, comics, PHG | Étudier versions jeunes/anciennes, biomasks et héritages d'armures ; un Elder rencontré n'est pas vendable comme Acolyte |
| Scarface et Stone Heart | Predator: Concrete Jungle | Statuts/épisodes, prothèses, transformation et équipement lourd à conserver par scène, sans traitement de variante en nouveau personnage arbitraire |
| Ancient (Terre, LV-1201), Enforcer, Castes AVP Extinction | Aliens versus Predator: Extinction, AvP2, Primal Hunt | Séparer classe RTS, espèce, rang et unité ; contrôler maniabilité et échelle avant un archétype de combat |
| Predator Warrior et Hunter (arcade) | Alien vs. Predator arcade Capcom | Deux designs iconiques mais appartenance à continuité/croisement différente ; rôle dans The PIT distinct de recrutement homeworld |
| Wasp, Alien Head / Serpent Hunter, Viper, figures Kenner/NECA | Gammes sous licence | Séparer design de figurine, identité, masque interchangeable, pièces et personnage autonome |
| Captured/Classic, Fugitive, Assassin, Emissary, PHG DLC historiques | Predators, The Predator, Predator: Hunting Grounds | Vérifier dégâts, armes, réacteurs/gauntlets, DLC supprimés ou apparitions hors chronologie ; déjà des dossiers/presets, pas duplicatas |
| Serviteurs, gardes, chasseuses royales, forgerons, Enforcers et Bad Blood | Homeworld V84, archives de clan, bible V6 | Ces professions disposent déjà de rôles et parfois de dizaines de PNG fixes : contrôler leur identité, animation, poste, puissance et statut légal avant génération |

Les éléments « non vérifiés dans cette vague » ne doivent pas recevoir une étiquette « manquant dans tout le dépôt » sans traversée des DLC, anciens packs statiques, casques, équipages de clan, silhouettes The PIT, 50 véhicules/montures et sources Excel par feuille/cellule.

## 7. Preuves, classifications et limites

Le registre initial n'inscrit **aucune espèce Yautja canonique supplémentaire**. La liste n'est **pas** exhaustive de toutes les œuvres sorties à la date du jeu. Les DLC et référentiels PHG/NECA peuvent avoir des versions encore non rapprochées. Il existe des images statiques importées dans les anciens ZIP, mais une illustration ne prouve ni un cycle d'animation, ni le rig découpé, ni la fidélité 1:1. L'absence d'une entrée dans ces **registres inspectés** ne signifie pas l'absence dans tous les 3,43 Go du dépôt.

**Livré dans cette passe :** fiches de recherche, stats et archetypes de design, contrôle de rattachement et page Dev. **À faire :** sprites animés, classes réellement jouables, bosses, montures/vehicules/armes utilisables, quêtes, shops, CI et certification artistique.

Sources du dépôt : [Roster maître](../../app/game/catalogueRoster.ts), [presets](../../app/game/hunterLore.ts), [50 mobilités](../../app/game/systems/mobility/catalogue.ts), [faune/ennemis V7](../../app/game/enemyRosterV7.ts), [catalogue vaisseaux](../../app/game/shipCatalogue.ts), [spéc V33 véhicules](../v33-vehicles-production-spec.md), [inventaire V26](../known-yautja-sprite-roster-v26.md).


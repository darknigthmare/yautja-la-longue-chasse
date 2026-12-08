# Yautja — La Longue Chasse

## Compléments de conception · 3 décembre 2026

Cette annexe développe les concepts et les critères encore incomplets de la bible du jeu, à partir de la base `843c3e21a7a7f4f7e23facdeff85818a2e623f84`. Elle couvre **36 domaines**, rapproche **68 missions et 138 sujets transverses**, détaille **8 topologies de chasse**, **60 contrats terrestres**, **10 scènes** et **40 événements audio/visuels**. Les **336 fiches de décors V19** conservent les identifiants et prompts d’origine. Les 336 décors de ces fiches figurent désormais au catalogue de la PR. [Voir les 258 nouveaux sprites par planète](../../art/qa/decors-v19-20261203/README.md).

Les motifs de conception décrivent les objectifs de production. Le relevé de vérification et les planches de sprites documentent les décors livrés. Les autres propositions gardent leur statut de conception. Les états historiques du dépôt sont conservés. Les travaux de la PR [#236](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/236) ont été inspectés au commit `fcf0fe5f01d14b7f1582e804eb3c823b5a102f16` et restent distingués de main.

Le [dossier interactif](DOSSIER.html) permet de chercher les domaines, restes et briefs. Le [registre des 206 entrées](REGISTRE.md), les [plans de chasse](NIVEAUX.md), les [contrats Terre](CONTRATS_TERRE.md) et les [scripts](SCENES.md) donnent les détails de production. Le JSON [BIBLE_COMPLEMENTS.json](BIBLE_COMPLEMENTS.json) constitue la source structurée de ce document.

## Lecture par domaine

1. [Vision du jeu et expérience du chasseur](#domaine-vision)
2. [Lore, continuités et fidélité 1:1](#domaine-lore)
3. [Cohérence, précédence et invariants](#domaine-coherence)
4. [Menus, navigation et première ouverture](#domaine-menudesign)
5. [HUD, carte, journal et codex](#domaine-hud)
6. [Grammaire de chasse et décisions](#domaine-gameplaydesign)
7. [Déplacement, interaction et maîtrise](#domaine-gameplay)
8. [Combat, arsenal et sensations](#domaine-combat)
9. [IA, perception, escouades et écologie](#domaine-ai)
10. [Niveaux, boucles et topologies](#domaine-leveldesign)
11. [Monde natal, cité et lieux de vie](#domaine-worlddesign)
12. [Récit, six origines et personnages](#domaine-narrative)
13. [Missions, contrats et scènes de preuve](#domaine-quests)
14. [Rangs, honneur, justice et fins de voie](#domaine-progression)
15. [Durée de jeu et rythme de la carrière](#domaine-gamelength)
16. [Cinématiques en jeu et moments forts](#domaine-cinematics)
17. [Narration, voix et langue](#domaine-narration)
18. [SFX et identité sonore des actions](#domaine-sfx)
19. [Musique originale et transitions](#domaine-music)
20. [VFX, lisibilité et dangers](#domaine-vfx)
21. [Direction artistique et références](#domaine-artdirection)
22. [Animation, visages et raccords](#domaine-animation)
23. [Personnalisation et identité du joueur](#domaine-customization)
24. [Compagnons, meutes et liens](#domaine-companions)
25. [Véhicules, montures et portage](#domaine-mobility)
26. [Vaisseaux, espace, Ancrage et réserve](#domaine-shipsspace)
27. [Économie, atelier et trophées](#domaine-economycrafting)
28. [The PIT, guerres, Queen Hunt, Warp et The Isles](#domaine-gamemodes)
29. [Coopération, autorité et reconnexion](#domaine-multiplayer)
30. [Accessibilité et difficulté](#domaine-accessibility)
31. [Localisation, terminologie et écriture](#domaine-localization)
32. [Sauvegardes, héritage et intégrité](#domaine-savesystems)
33. [Architecture et intégration](#domaine-technology)
34. [Performance, chargement et budgets](#domaine-performance)
35. [QA, essais de jeu et validation de fidélité](#domaine-qualityassurance)
36. [Production, dépendances et ordre de réalisation](#domaine-production)

<a id="domaine-vision"></a>

## 1. Vision du jeu et expérience du chasseur

### Motifs de conception

- Le dépôt définit une vie de chasseur, depuis la nurserie jusqu’à la transmission, dans un jeu latéral avec des scènes de cité et des modes distincts.
- La préparation, l’observation, la prise et le retour donnent un sens commun aux combats, aux relations et aux trophées.

### Spécification

**Promesse :** Vivre une chasse dont le mérite et les conséquences demeurent après le retour au clan.

**Piliers :** - **Name :** Comprendre avant de frapper

  **Rule :** Une cible importante possède un indice lisible, une méthode pour vérifier l’hypothèse et une réponse que le joueur peut exploiter.
- **Name :** Choisir la prise

  **Rule :** Le statut d’une proie peut changer pendant la scène ; abandonner une mise à mort peut résoudre un objectif d’honneur.
- **Name :** Revenir avec les siens

  **Rule :** Corps, survivants, équipement et trophées empruntent des trajets physiques ; un écran de victoire ne les transporte pas implicitement.
- **Name :** Laisser une histoire

  **Rule :** Le journal conserve qui a agi, qui a vu et à qui appartient la pièce ; l’héritier retrouve les faits disponibles.

**Boucle de session :** - Choisir une intention au hub
- Préparer équipement, équipiers et retour
- S’insérer
- Observer et relier les traces
- Choisir itinéraire et méthode
- Affronter ou renoncer
- Prélever ou récupérer
- S’extraire et déposer
- Recevoir les réactions du clan

**Limits Of Scope :** Les extensions Terre, Warp, The Isles et The PIT enrichissent cette vision avec leurs règles propres. Elles ne remplacent pas les huit chasses ni les rites communs.

### Raccord au projet

- [README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/README.md)
- [app/game/GameClient.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/GameClient.tsx)
- [app/game/data.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/data.ts)

### Critères d’acceptation

- Sur une chasse entière, le joueur peut expliquer son choix d’équipement, un indice utilisé et la raison de sa récompense.
- Une extraction laisse un changement consultable au hub : pièce déposée, compagnon de retour, dette ou fait de chronique.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-lore"></a>

## 2. Lore, continuités et fidélité 1:1

### Motifs de conception

- Les films, les romans, les comics, PHG et les figurines décrivent des individus et parfois des continuités différentes.
- Le Warp temporel, les seuils chiffrés, ARGOS et le Black God du projet sont déjà des choix explicites de La Longue Chasse.

### Spécification

**Contrat de fidélité :** Pour une adaptation identifiée : même version de référence, même silhouette et équipement, mêmes capacités attestées et même contexte. Pour une création du jeu : cohérence documentée avec le clan et les systèmes ; aucune certification canonique inventée.

**Niveaux de provenance :** - screen-observation
- production-testimony
- licensed-expanded
- licensed-text-reproduced
- project-original
- unresolved

**Fiche de source :** - œuvre
- version ou édition
- individu ou clan
- scène ou page si disponible
- fait observé
- interprétation retenue
- contre-exemple
- usage dans le jeu

**Règles de continuité :** - Séparer le film Prey (2022) du roman Aliens vs. Predator: Prey (1994).
- Présenter les interdits du clan jouable comme son code. Une technologie employée par un autre groupe ne constitue pas automatiquement une règle universelle.
- Conserver les identifiants techniques des « races » pour les sauvegardes ; distinguer dans les fiches lignée, clan, classe de jeu, statut, mutation et apparence.
- Lost Tribe désigne un groupe ; Cyborg une modification ; Exiled un statut ; les styles Viking ou Samurai de PHG ne démontrent pas des espèces séparées.
- Le masque cérémoniel de Quatza-Rij n’est pas un biomask de chasse : pas de visée laser fonctionnelle. Le corps complet de la bête reste une interprétation originale.
- Ne pas présenter la taille, la force ou les rôles sociaux d’un sexe comme une loi attestée dans toutes les œuvres. Les règles d’équilibrage et coutumes de notre clan restent explicites.
- L’Ancienne déchue, la planète télépathe et le rang Black God restent des créations du projet. Cetanu n’est pas présenté comme un rang canonique acquis par le joueur.

**Registre des sources :** SOURCES_LORE.json

**Conflicts :** ARBITRAGES.json

**Review Output :** - conforme à la référence nommée
- adaptation explicitée
- création cohérente du projet
- référence insuffisante

### Raccord au projet

- [docs/campagne/LANGUE_YAUTJA.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/LANGUE_YAUTJA.md)
- [docs/campagne/planetes-tribus/SOURCES_LORE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/planetes-tribus/SOURCES_LORE.md)
- [app/game/hunterLore.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterLore.ts)

### Critères d’acceptation

- Chaque affirmation de franchise renvoie à une source dont la portée couvre réellement l’affirmation.
- Une référence inaccessible ou reproduite par un revendeur est signalée avec ce statut, sans devenir une source primaire.
- Une validation technique ne modifie pas le statut de revue artistique humaine prévu par hunterSpriteAtlas.ts.

**Choix de structure :** Fusionner tous les supports en une chronologie unique rendrait plusieurs affirmations contradictoires ; conserver leur provenance permet de maintenir les choix du jeu sans les faire passer pour une règle de franchise.

<a id="domaine-coherence"></a>

## 3. Cohérence, précédence et invariants

### Motifs de conception

- La bible conserve des fiches anciennes et des révisions prioritaires ; un numéro de mission ne suffit pas à définir un ordre jouable.
- La PR #236 apporte du contenu supplémentaire mais reste une branche séparée de la base auditée.

### Spécification

**Precedence :** - Demande et décisions explicites du propriétaire
- Décisions de raccord nommées et datées dans la bible et ses annexes
- Campagne révisée L-01 à L-10 et échelle des rangs
- Fiches historiques R2 et propositions encore non arbitrées

**Campaign Invariants :** - Unblooded : formation encadrée ; une élimination d’entraînement ne confère pas Blooded.
- Young Blood : Quatza-Rij à trois puis reconnaissance. Blooded : pyramide, mérite de chacun, marque et retour.
- Le vaisseau personnel s’acquiert à Blooded. Le transport du pack ne vaut pas propriété de coque.
- Elite exige le Quatza-Rij solitaire, les rites du clan et une crête de reine réellement rapportée.
- Le seuil d’honneur ouvre une épreuve ; il ne remplace pas son reçu. Une perte ultérieure ne retire pas un rang déjà acquis.
- Un compagnon recruté, affecté et déployé conserve une identité unique ; aucune copie de lui n’apparaît simultanément à bord.
- Un trophée original n’occupe qu’un emplacement. Un objet échangé quitte effectivement la collection.
- Les récompenses et morts d’une branche Warp ne contaminent pas la campagne hors d’un transfert explicitement autorisé.
- L’âge propre du joueur progresse même quand la date de destination du Warp recule.
- La tête morte XP-Z09 ne valide jamais la reine active XP-Z12 ; le Cœur-Mère de Mycora reste un autre être.

**Branch Policy :** Décrire séparément la présence sur main, la présence dans la PR et les vérifications effectivement rejouées. Ne pas promouvoir une ligne historique parce qu’un fichier existe dans une branche.

### Raccord au projet

- [app/game/systems/rankRiteDossierV168.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/rankRiteDossierV168.ts)
- [app/game/systems/clanChronicle.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/clanChronicle.ts)
- [app/game/save.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/save.ts)

### Critères d’acceptation

- Un parcours commencé avant cette annexe conserve ses identifiants, son propriétaire et ses récompenses.
- La matrice des 206 entrées couvre chaque ID de l’inventaire source une fois dans sa catégorie.
- Les contradictions non tranchées sont visibles dans ARBITRAGES.json avec la décision déjà applicable et la limite à préserver.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-menudesign"></a>

## 4. Menus, navigation et première ouverture

### Motifs de conception

- CampaignMainMenu et les contrôles remappables existent déjà ; le manque concerne surtout la continuité des parcours et les états exceptionnels.
- Une identité visuelle yautja peut accompagner des libellés français immédiatement compréhensibles.

### Spécification

**Ordre du menu :** - Continuer
- Charger une lignée
- Nouvelle chasse
- Modes de jeu
- Réglages
- Crédits

**Reprise :** Afficher le personnage, le rang reconnu, le lieu, la date et le type de reprise. Une chasse suspendue prend la priorité prévue par le moteur ; expliquer le résultat si une donnée est incompatible.

**Nouvelle partie :** - Choisir lignée et corps
- Nommer le chasseur
- Choisir une des six origines
- Régler difficulté et aides
- Présenter le clan tiré
- Jouer ou passer l’enfance avec un résumé des faits effectivement créés

**Fiches de mode :** Chaque mode donne perspective, durée de session indicative, conditions d’accès et portée de sauvegarde. Une fonctionnalité non raccordée ne s’ouvre pas sur une page vide.

**Réglages :** - Commandes
- Image et caméra
- Son et sous-titres
- Aides de chasse
- Accessibilité
- Sauvegardes

**Navigation :** - Focus visible et restauré après fermeture
- Retour cohérent vers l’installation ou le menu d’origine
- Raccourcis issus du remappage actif
- Descriptions accessibles des commandes indisponibles
- Aucune information essentielle uniquement au survol

**Première ouverture :** Choisir le volume, la taille des textes et le mode mouvement réduit avant la cinématique. L’activation audio suit une action du joueur. Ces réglages restent accessibles à tout moment.

**Direction visuelle :** Métal sombre, os et trois points comme motifs de composition ; les glyphes décoratifs ne remplacent pas les mots d’action. Les animations de fond ralentissent quand un panneau de lecture s’ouvre.

### Raccord au projet

- [app/game/CampaignMainMenu.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/CampaignMainMenu.tsx)
- [app/game/useMenuGamepad.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/useMenuGamepad.ts)
- [app/game/systems/menuNavigation.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/menuNavigation.ts)
- [app/game/ControlBindingsPanel.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ControlBindingsPanel.tsx)

### Critères d’acceptation

- Créer, quitter puis reprendre une partie au clavier, à la manette et au tactile sans impasse de focus.
- Tester une liste vide, une sauvegarde future, une erreur de stockage et une commande remappée.
- À 390 px et à 1280 px, le bouton principal et le retour restent lisibles sans couvrir le contenu ciblé.

**Choix de structure :** Un menu entièrement en glyphes renforcerait la décoration mais compliquerait l’action ; garder les signes dans le décor et les commandes en texte localisé.

<a id="domaine-hud"></a>

## 5. HUD, carte, journal et codex

### Motifs de conception

- Le biomask et le gantelet ont un rôle dans la fiction, mais le joueur doit comprendre l’action même masque retiré.
- Le dépôt conserve déjà la découverte des secteurs et la priorité de reprise.

### Spécification

**Modes :** **Classic :** Vie, énergie, endurance, arme et objectif court dans une zone stable.

**Biomask :** Même information disponible ; capteurs, cibles et minuteurs suivent le masque, les aides essentielles restent accessibles au gantelet.

**Hiérarchie de lecture :** - Danger immédiat et provenance
- État du chasseur
- État de l’outil actif
- Intention de mission
- Détails consultables

**Lecture du scan :** Afficher observation, degré d’incertitude et moyen de confirmation. Un filtre n’identifie pas une personne hors de sa ligne de perception.

**Carte :** Montrer lieux visités, passages connus, sorties sûres et pistes choisies. Une salle découverte par illustration reste inconnue dans le journal du personnage.

**Journal :** Une entrée distingue acte, auteur, témoin et interprétation. Les relevés n’annoncent pas un coupable avant que le joueur ait réuni la preuve.

**Retour des impacts :** Direction et type par forme, texte bref et son ; aucun code uniquement rouge/vert. Le mouvement réduit remplace la secousse par une bordure et un indicateur stable.

**Codex :** Les fiches inconnues gardent leur identité masquée. Les références de fabrication et les états de production restent dans les outils de développement.

### Raccord au projet

- [app/game/HuntCanvas.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HuntCanvas.tsx)
- [app/game/systems/explorationProgress.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/explorationProgress.ts)
- [app/game/YautjaGlossaryV147.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/YautjaGlossaryV147.tsx)

### Critères d’acceptation

- Retirer le masque ne rend ni le soin, ni le retour, ni la compréhension d’une attaque impossible.
- Une carte rouverte après suspension conserve les découvertes et ne révèle aucun secteur supplémentaire.
- Un parcours en niveaux de gris et un parcours muet donnent accès aux mêmes décisions.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-gameplaydesign"></a>

## 6. Grammaire de chasse et décisions

### Motifs de conception

- Les huit chasses possèdent des terrains et des Apex distincts ; la répétition vient quand seuls les noms changent.
- L’honneur doit être la conséquence d’un geste et d’un contexte lisibles.

### Spécification

**Contrat de rencontre :** - Intention de l’acteur
- Indice perceptible
- Hypothèse du joueur
- Vérification possible
- Choix de méthode
- Réaction de l’adversaire
- Conséquence au retour

**Verbes de jeu :** - Observer
- Scanner
- Écouter
- Grimper
- Se dissimuler
- Leurrer
- Désarmer
- Affronter
- Secourir
- Récupérer
- Prélever
- Rapporter

**Objectifs :** **Required :** Preuve ou acte nécessaire à la mission.

**Honor :** Méthode facultative qui change le mérite.

**Discovery :** Lieu, connaissance ou raccourci qui nourrit le retour.

**Échec et poursuite :** Un échec de discrétion change une patrouille, un trajet ou une extraction. Il ne ferme pas automatiquement le contrat si l’objectif demeure faisable. Une faute grave est conservée et présentée au jugement.

**Réponses du joueur :** Toute contre-mesure spécialisée est introduite par un indice : capteur tenu, fusée préparée, pas dans une matière bruyante, appel de radio. L’IA peut soupçonner sans connaître immédiatement la position exacte.

**Rejeu :** Varier l’entrée, la météo et le trajet de la cible après une première résolution ; garder sa méthode distinctive. Les contrats rejouables ne répètent pas indéfiniment une récompense unique.

### Raccord au projet

- [app/game/data.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/data.ts)
- [app/game/systems/huntSystems.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntSystems.ts)
- [app/game/honorRules.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/honorRules.ts)

### Critères d’acceptation

- Chaque chasse possède au moins une décision de méthode dont les conséquences sont visibles dans la même rencontre.
- Deux routes vers le même objectif imposent des risques ou usages d’outils différents.
- Le joueur peut achever une mission autorisant le renoncement sans être forcé de tuer une cible devenue indigne.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-gameplay"></a>

## 7. Déplacement, interaction et maîtrise

### Motifs de conception

- La chasse utilise un moteur Canvas 2D propre au projet ; la cité et les scènes de navire ont d’autres contrats spatiaux.
- Une image de passage ou d’échelle ne prouve pas que l’acteur puisse réellement l’utiliser.

### Spécification

**Déplacement :** Conserver les commandes et la physique existantes. Mesurer saut, hauteur de prise, accélération et dégagement réel avec les configurations d’équipement concernées avant de fixer les espaces.

**Métriques de niveau :** **Required Gap :** Cible de conception : au plus 70 % de la portée de saut mesurée dans le contrôleur.

**Optional Gap :** Jusqu’à 90 % seulement pour un défi annoncé avec retour sûr.

**Corridor :** Largeur du collider plus marge de retournement et de lecture ; vérifier aussi le personnage équipé et le portage.

**Interactions :** - Une action de proximité a un point d’usage, une distance et une orientation.
- Afficher la cause d’un refus : outil, rang, état de cible ou place occupée.
- Offrir bascule ou maintien selon préférence pour scan, visée et interactions longues.
- Le retour de focus ne réutilise pas une touche restée tenue comme une nouvelle interaction.

**Stealth Movement :** La vitesse, la matière du sol et l’état du camouflage produisent des indices distincts. Le joueur peut réduire son bruit en changeant de route plutôt qu’en attendant une jauge.

**Portage :** Vérifier la largeur des portes, les haltes et les deux sens de trajet pour un corps, un blessé ou une crête. Un compagnon qui porte libère son arme correspondante et retrouve son état au dépôt.

### Raccord au projet

- [app/game/huntHeldControls.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/huntHeldControls.ts)
- [app/game/systems/controlBindings.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/controlBindings.ts)
- [app/game/systems/worldBlueprints.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/worldBlueprints.ts)
- [app/game/systems/homeworldUsageEnvelopesV81.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/homeworldUsageEnvelopesV81.ts)

### Critères d’acceptation

- Mesurer le contrôleur réel pour au moins les configurations légère, lourde et chargée ; les mesures restent distinctes des cibles.
- Reprendre après pause, perte de focus, changement de scène et déconnexion d’une manette sans action fantôme.
- Toutes les interactions obligatoires ont une approche et une sortie praticables.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-combat"></a>

## 8. Combat, arsenal et sensations

### Motifs de conception

- Les lames, le combistick, le plasma et le disque ont déjà des systèmes propres ; les améliorations doivent conserver leur identité.
- Le mérite du coup et l’attribution du trophée sont deux faits distincts.

### Spécification

**Rôles des armes :** - **Weapon :** Lames de poignet

  **Role :** Pression rapprochée et riposte

  **Cost :** Engagement au contact

  **Mastery :** Lire la préparation, défendre puis exploiter la récupération.
- **Weapon :** Combistick

  **Role :** Allonge, projection et récupération

  **Cost :** Risque de laisser l’arme au sol

  **Mastery :** Préparer un rappel ou reprendre physiquement la lance.
- **Weapon :** Plasma caster

  **Role :** Tir puissant après ligne et verrou

  **Cost :** Énergie, bruit et effet sur le trophée

  **Mastery :** Choisir une fenêtre où la ligne restera ouverte.
- **Weapon :** Smart disc

  **Role :** Trajectoire guidée et coupe précise

  **Cost :** Exposition pendant le guidage

  **Mastery :** Lire obstacles et trajet de retour sans traverser les parois.
- **Weapon :** Arc et outils de capture

  **Role :** Discrétion ou contrôle ciblé

  **Cost :** Préparation et portée utile

  **Mastery :** Faire venir la proie dans une ouverture choisie.

**Contrat d’attaque :** - Armement lisible
- Fenêtre active raccordée à la pose
- Résolution d’impact unique
- Récupération exploitable
- Signal de résultat

**Cibles d’essai :** Cibles d’essai : arrêt d’impact local de 30–70 ms selon arme, sans arrêter le réseau ni les commandes critiques ; intensité et secousse réglables. Garder les valeurs existantes jusqu’à mesure et essai.

**Branches d’amélioration :** - Puissance : dégâts ou pénétration avec coût en énergie/bruit
- Discrétion : émission ou maniement avec puissance moindre
- Utilitaire : contrôle, rappel ou lecture sans remplacer les deux autres

**Duels :** Le début, les armes permises et la fin d’un duel sanctionné sont annoncés par les participants et témoins. Une reddition modifie la résolution avant un nouveau coup.

**Bosses :** Phases, signaux, vulnérabilités et risques de prélèvement sont définis individuellement dans NIVEAUX.json.

### Raccord au projet

- [app/game/systems/huntMeleeCombat.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntMeleeCombat.ts)
- [app/game/systems/huntSystems.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntSystems.ts)
- [app/game/systems/pitCombat.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/pitCombat.ts)
- [app/game/systems/pitImpactFeedback.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/pitImpactFeedback.ts)

### Critères d’acceptation

- Un même impact ne produit ni deux dégâts ni deux gains quand la sauvegarde ou la connexion est rejouée.
- Le joueur peut reconnaître l’attaque et sa récupération sans lire un texte de débogage.
- Le prélèvement, la qualité et l’extraction restent séparés de la seule mort du boss.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-ai"></a>

## 9. IA, perception, escouades et écologie

### Motifs de conception

- Le camouflage ne doit pas donner une invisibilité absolue ni autoriser l’IA à connaître tout le monde.
- Une escouade humaine et une meute animale ne partagent pas les mêmes moyens de transmettre une information.

### Spécification

**Perception :** **Sight :** Distance, angle, contraste et occultation ; le masque actif détermine ce que le Yautja perçoit.

**Hearing :** Événement avec origine, portée, matière et horodatage ; une estimation remplace la position exacte après perte.

**Tracks :** Traces persistantes selon météo, surface et âge ; un relevé indique sa fiabilité.

**Communication :** Radio, cri ou signal visible transmet seulement les faits dont l’émetteur dispose.

**États humains :** - Tâche ou patrouille
- Soupçon local
- Vérification en binôme
- Contact confirmé
- Couverture et appel
- Repli ou contre-chasse
- Perte et recherche
- Reddition ou reprise de tâche

**Specialists :** - Observateur thermique qui doit réellement lever son capteur
- Porteur de fusées avec stock lisible
- Radio qui peut être interrompue
- Piégeur qui prépare un passage
- Chef dont la chute change la coordination

**Cloak Response :** Distinguer distorsion proche, eau ou impact révélateur, silhouette momentanée et contact confirmé. Une révélation expire selon sa cause ; la patrouille garde une dernière position connue.

**Morale :** Réagir à la perte du chef, à un cadavre découvert et à un soutien arrivé. Une fuite est une décision jouable avec route et fin ; elle ne téléporte pas l’acteur.

**Ecology :** Prédateurs, juvéniles et proies civiles ont des territoires, refuges et réactions au danger. Une femelle au nid ne devient pas une cible de contrat par proximité. Les espèces inventées restent attribuées à leur planète.

**Companion AI :** Obéir au rappel avant la poursuite, réserver un appui libre, reprendre après blocage et ne pas réaliser automatiquement le geste de rang à la place du joueur.

**Fairness :** Conserver cause et destinataire des décisions dans les outils de QA ; les marqueurs de développement n’apparaissent pas dans le HUD joueur.

### Raccord au projet

- [app/game/systems/huntSystems.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntSystems.ts)
- [app/game/ecologyV8.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ecologyV8.ts)
- [app/game/ecologyEncounterV8.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ecologyEncounterV8.ts)

### Critères d’acceptation

- Une IA derrière une paroi ne déclenche pas un tir par connaissance du joueur seul.
- Après perte du contact, examiner l’ancienne position puis reprendre une recherche bornée.
- Au rappel du chien, une cible abandonnée n’est pas frappée plus tard par une commande périmée.
- Après rechargement, un acteur en fuite retrouve une destination et ne duplique pas un appel de renfort.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-leveldesign"></a>

## 10. Niveaux, boucles et topologies

### Motifs de conception

- Oseris possède douze salles pilotes et une cible déclarée de quarante-huit ; les autres chasses gardent six secteurs qui doivent conserver leurs identifiants.
- Les marées, plateformes détruites et routes fermées demandent une vérification par état du monde, au-delà d’un simple dessin de carte.

### Spécification

**Deliverable :** NIVEAUX.json contient huit fiches de chasse, huit graphes de conception et une extension Oseris de 48 salles réparties en huit sous-régions.

**Identity Rule :** Les IDs existants du pilote Oseris sont conservés. Les autres IDs de conception sont des emplacements documentaires à raccorder au moteur ; ils ne prétendent pas être déjà des WorldScreen.

**Structure :** Prévoir une route principale lisible, une alternative qui change le risque, une boucle de retour, un refuge et une sortie accessible après le climax.

**Teaching :** Introduire la règle de terrain dans une zone à faible coût d’échec, la combiner à un adversaire, la détourner puis l’utiliser au climax.

**Gates :** Chaque passage nomme ses prérequis et chaque objet utile son lieu d’obtention. Les graphes suivent les clefs possédées par état de parcours ; ils ne fusionnent pas des acquis de branches incompatibles.

**Destruction :** Garder une route de retour au porteur d’un trophée après effondrement ou marée haute. Une perte de raccourci ne doit pas détruire le dernier chemin d’extraction.

**World Scale :** Conserver les 8 400 px des parcours actuels. L’extension 48 salles peut subdiviser les sous-espaces et développer la hauteur ; la géométrie finale dépendra des mesures du contrôleur.

**Metric Limit :** Les graphes vérifient un ordre et une connectivité documentaires. Les collisions, sauts et caméras restent à qualifier dans le jeu réel.

### Raccord au projet

- [app/game/systems/oserisLevelDesign.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/oserisLevelDesign.ts)
- [app/game/systems/worldBlueprints.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/worldBlueprints.ts)
- [app/game/worldScreens.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/worldScreens.ts)

### Critères d’acceptation

- Atteindre l’objectif et une extraction dans chaque état de terrain déclaré dans NIVEAUX.json.
- Vérifier le retour des branches facultatives avec les clefs possédées à cet instant.
- Rejouer en géométrie grise avec les capacités et la charge autorisées avant d’ajouter les décors.

**Choix de structure :** Uniformiser les huit planètes en 48 salles diluerait leurs formes propres ; réserver cet objectif à Oseris et dimensionner les autres topologies autour de leur règle de terrain.

<a id="domaine-worlddesign"></a>

## 11. Monde natal, cité et lieux de vie

### Motifs de conception

- La bible nomme dix régions et trente-six lieux CITY ; les communautés V2–V5 ajoutent des usages locaux qui ne sont pas tous raccordés.
- Une cité crédible se comprend par les trajets de ses habitants et par l’usage de ses objets.

### Spécification

**Geography :** Conserver capitale, anneau de frontière et dix régions du V6. Les ouvertures liées au clan de départ ne ferment pas les trois promenades communes de jeunesse.

**Site Grammar :** - Arrivée identifiable
- Voie principale praticable
- Point de service ou rencontre
- Objet partagé qui motive la scène
- Détour facultatif
- Sortie et retour

**Communities :** **Citernes :** Eau, départs de convois et réserves ; poids, jauges et traces d’usage rendent la ressource tangible.

**Hautes Branches :** Appuis en hauteur et surveillance ; des passerelles laissent passer deux acteurs ou signalent une priorité.

**Forges Basses :** Pièces en cours, récupération et mérite de fabrication ; séparer feu, circulation et présentation.

**Caldeira :** Chaleur, haltes et protections ; les accès sûrs sont visibles avant le danger.

**Veilleurs :** Observation et transmission ; le champ visuel d’un poste explique ce que son occupant sait.

**Living World :** Des routines simples alternent travail, repos, service et réaction à un incident local. Le changement d’horaire ne fait pas disparaître un PNJ porteur d’une quête obligatoire sans autre moyen de le joindre.

**Residence :** Première résidence à Blooded, une seule active. Déplacement et dépôt des pièces conservent la provenance ; une exposition change réellement de lieu.

**Regional Travel :** Les voyages à pied, en skiff, monture et véhicule conservent leur accès. Le plan propose un trajet ou une balise, pas une téléportation cachée.

### Raccord au projet

- [app/game/HomeworldHub.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HomeworldHub.tsx)
- [app/game/HomeworldCityScene.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HomeworldCityScene.tsx)
- [app/game/systems/homeworldRegionsV68.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/homeworldRegionsV68.ts)
- [app/game/systems/homeworldNavigationV109.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/homeworldNavigationV109.ts)

### Critères d’acceptation

- Parcourir arrivée, service, détour et retour dans les deux sens avec les obstacles présents.
- Constater une activité propre à chaque communauté, sans imposer un duel à toute interaction.
- Vérifier portes, bancs, ateliers et passages avec leurs enveloppes d’usage réelles.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-narrative"></a>

## 12. Récit, six origines et personnages

### Motifs de conception

- Les origines changent les relations et le sens des étapes, tandis que les rites demeurent communs.
- Harek, Yena, Tov et Saar possèdent déjà des rôles précis ; une nouvelle scène doit prolonger ces individus.

### Spécification

**Question du récit :** Qu’est-ce que ce chasseur choisit de transmettre : une prise, une méthode, une dette ou une place dans le clan ?

**Origines :** - **Id :** O1

  **Title :** Rejeté du clan

  **Arc :** Trouver deux exclus, gagner une reconnaissance observable, décider entre le défi sanctionné et la fondation.

  **Guardrail :** Varek et Ruun gardent leurs identités ; Dek reste une référence, sans reprendre son intrigue.
- **Id :** O2

  **Title :** Héritier du masque

  **Arc :** Distinguer mérite reçu et mérite accompli ; rendre au pisteur oublié la part qui lui revient.

  **Guardrail :** Le masque légué ne donne ni rang ni preuve rétroactive.
- **Id :** O3

  **Title :** Porteur des derniers noms

  **Arc :** Rassembler les survivants, préserver leur droit de partir et fonder un groupe qui existe autrement que par ses morts.

  **Guardrail :** Une relique n’est jamais substituée au sauvetage d’un vivant disponible.
- **Id :** O4

  **Title :** Nom entaché

  **Arc :** Établir les faits de la faute ancienne, répondre à Evar et choisir ce que réparer engage aujourd’hui.

  **Guardrail :** L’héritier n’est pas personnellement coupable par sa naissance ; le clan peut néanmoins le surveiller.
- **Id :** O5

  **Title :** Dette envers l’Étranger

  **Arc :** Après Blooded, laisser à Mara l’initiative d’une aide et construire une alliance dont chacun connaît le coût.

  **Guardrail :** Ni recrutement automatique ni servitude implicite pour une vie épargnée.
- **Id :** O6

  **Title :** La Longue Chasse

  **Arc :** Grandir avec Yena et Tov, répondre à Harek, apprendre de Saar puis accompagner la relève.

  **Guardrail :** L’issue de Harek dépend d’actes conservés ; une phrase isolée ne le transforme pas automatiquement en Bad Blood.

**Direction des personnages :** **Harek :** Fierté sous pression de lignée ; peut reconnaître une méthode sans perdre son mordant.

**Yena :** Propose un passage après l’avoir observé ; demande un signal et peut refuser un risque inutile.

**Tov :** Agit sur les outils et les appuis ; protège par un geste, avec un humour concret.

**Saar :** Montre une contrainte puis laisse tenter ; son vieillissement et son absence changent les scènes de transmission.

**Chapter Pattern :** Chaque acte ouvre une responsabilité nouvelle puis la fait éprouver sur le terrain. Le dernier échange nomme ce qui a été accompli, sans transformer tous les personnages en guichets de récompense.

**Additional Branch Work :** Les prologues O1–O5, O6-M27 et les Derniers Regards de #236 sont des travaux existants à rapprocher, sans réécrire leurs quêtes ni attribuer leur intégration à main.

### Raccord au projet

- [app/game/systems/youthCampaign.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/youthCampaign.ts)
- [app/game/systems/originSoloReturnO6.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/originSoloReturnO6.ts)
- [app/game/systems/clanChronicle.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/clanChronicle.ts)
- [docs/campagne/QUETES_VIVANTES_20261109.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/QUETES_VIVANTES_20261109.md)

### Critères d’acceptation

- Pour chaque origine, retrouver une conséquence au trio, au retour Elite et au choix de clan.
- Un personnage absent, mort ou non recruté ne prononce pas une réplique de présence.
- Masquer les noms de trois répliques doit laisser reconnaître leurs intentions et responsabilités.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-quests"></a>

## 13. Missions, contrats et scènes de preuve

### Motifs de conception

- L’inventaire contient 68 fiches de campagne et 60 contrats terrestres nommés parmi les transverses.
- La présence d’un journal ou d’un duel de remplacement ne suffit pas à qualifier une chasse native complète.

### Spécification

**Coverage :** REGISTRE.json conserve les 68 missions et les 138 transverses, avec leur état historique, leurs restes et leur rattachement au complément.

**Earth Contracts :** CONTRATS_TERRE.json donne pour chacun des 60 contrats son titre, sa fiche source, la résolution distinctive à préserver et ses critères de recette. Les 20A–20E restent cinq contrats distincts.

**Mission State Model :** - indisponible
- renseignée
- acceptée
- préparée
- en cours
- objectif résolu
- prise ou preuve transportée
- extraction confirmée
- rapport déposé

**Alternate Outcomes :** La fiche distingue mort légitime, reddition, fuite, renoncement et capture quand ces issues sont prévues ; chacune ouvre une conséquence définie.

**Evidence :** Une preuve porte un auteur, une source, un lieu, un instant et la chaîne de possession. Le journal peut conserver une interprétation contestable sans la convertir en fait certain.

**Unique Rewards :** Un identifiant de résolution protège le rang, l’objet unique et l’événement de chronique contre un rejeu ou une reprise réseau.

**Side Quest Value :** Une annexe doit changer une route, un lien, un service, une information ou un usage de trophée. Éviter une collecte qui ne fait qu’allonger un compteur.

### Raccord au projet

- [production/INVENTAIRE_BIBLE_20261127.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/production/INVENTAIRE_BIBLE_20261127.json)
- [app/game/systems/earthFieldHunts.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/earthFieldHunts.ts)
- [app/game/systems/earthFieldJournal.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/earthFieldJournal.ts)
- [app/game/systems/campaignSoloV70.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignSoloV70.ts)

### Critères d’acceptation

- Jouer dépôt, piste, résolution, prise et retour pour chaque contrat annoncé comme chasse complète.
- Suspendre avant et après chaque transition qui accorde une récompense ; la reprise n’en accorde pas une seconde.
- Un contrat d’époque E3/E4 ne fait pas reparaître le même humain des siècles plus tard sans la filiation ou l’exception écrite.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-progression"></a>

## 14. Rangs, honneur, justice et fins de voie

### Motifs de conception

- Les dix seuils et la condition du Black God à 40 000 sont déjà décidés ; les modifier pour arranger une durée trahirait le projet.
- L’honneur dépensable et les sources admises pour un rang ont des fonctions différentes dans le code.

### Spécification

**Seuils :** - **Level :** 1

  **Honor :** 100
- **Level :** 2

  **Honor :** 500
- **Level :** 3

  **Honor :** 1500
- **Level :** 4

  **Honor :** 3000
- **Level :** 5

  **Honor :** 5000
- **Level :** 6

  **Honor :** 8000
- **Level :** 7

  **Honor :** 12000
- **Level :** 8

  **Honor :** 18000
- **Level :** 9

  **Honor :** 25000
- **Level :** 10

  **Honor :** 40000

**Reconnaissance :** Pour chaque épreuve : vérifier seuil admissible, prérequis narratifs, action qualifiante, témoin ou retour prévu puis reçu durable. Ne pas déduire le rang d’un score de dégâts ou d’un trophée affiché.

**Sources d’honneur :** Conserver auteur, méthode, contexte et identifiant de source. Les gains libres, entraînements et primes rejouables gardent les limites déjà prévues par honorSourcesV169.

**Tribunal :** - Présenter l’acte reproché
- Consulter les preuves conservées
- Entendre un témoin réellement disponible
- Choisir une réponse ou reconnaître les faits
- Recevoir peine et voie de réparation
- Constater les effets sans effacer le rang acquis

**Bad Blood :** L’exil résulte d’actes et d’un jugement ; il ferme les accès concernés tout en conservant les faits de carrière. Les autres voies et la rédemption suivent les décisions existantes.

**Enforcer :** Un mandat nomme cible, autorité et limites. Une reddition ouvre interpellation et escorte quand la mission le prévoit ; le statut ne justifie pas n’importe quelle victime.

**Titles :** Battlemaster, Warlord, Prince et King restent des titres parallèles selon la bible. Adjudicator, Philosopher et Black God sont les constructions de carrière du jeu.

### Raccord au projet

- [app/game/systems/honorProgressionV166.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorProgressionV166.ts)
- [app/game/systems/honorSourcesV169.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorSourcesV169.ts)
- [app/game/systems/rankRiteDossierV168.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/rankRiteDossierV168.ts)
- [app/game/systems/honorTribunalV147.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorTribunalV147.ts)

### Critères d’acceptation

- Dépenser de l’honneur à l’atelier ne duplique ni ne supprime les preuves de rang admises par le moteur.
- Une perte sous le seuil referme l’épreuve future sans retirer un rang acquis.
- Présenter des preuves différentes au jugement peut changer une peine seulement selon les branches écrites.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-gamelength"></a>

## 15. Durée de jeu et rythme de la carrière

### Motifs de conception

- Les 68 fiches incluent des scènes courtes et huit chasses dont les temps de référence totalisent environ deux heures ; ce total ne représente pas toute la carrière.
- La montée jusqu’à 40 000 doit rester progressive. Il faut mesurer le rendement d’honneur et les temps de trajet avant d’annoncer une durée finale.

### Spécification

**Statut des durées :** Cibles de conception, aucune durée de partie mesurée dans cette livraison.

**Cibles de parcours :** **First Epilogue Hours :** - 25
- 38

**Full Career Black God Hours :** - 55
- 85

**Completion With Earth Warp And Origins Hours :** - 100
- 150

**Repeat Hunt Minutes :** - 10
- 25

**Budget du premier épilogue, en heures :** - **Part :** Enfance

  **Min :** 0.5

  **Max :** 0.75
- **Part :** Pack, outils, trio et Blooding

  **Min :** 3

  **Max :** 4.5
- **Part :** Vaisseau et huit chasses avec préparation et retours

  **Min :** 5

  **Max :** 7.5
- **Part :** Adjutant, Xeno Prime et preuves Elite

  **Min :** 4

  **Max :** 6
- **Part :** Voie de clan et guerre narrative

  **Min :** 5

  **Max :** 7
- **Part :** Transmission, mémoire et premier épilogue

  **Min :** 4

  **Max :** 6
- **Part :** Contrats choisis et respirations

  **Min :** 3.5

  **Max :** 6.25

**Modèle de rythme :** **Formula :** temps_restant = (seuil_suivant - honneur_admis_actuel - récompenses_écrites_restantes) / rendement_admis_mesuré_par_heure

**Example :** À 25 000, le dernier intervalle est de 15 000. À 600–900 points admis par heure, il représente 16 h 40 à 25 h avant les récompenses écrites restantes. Cet exemple est un calcul, pas une mesure ni un nouveau barème.

**Sessions :** - Contrat court : 10–20 min
- Chasse avec retour : 20–40 min
- Chapitre majeur ou ruche : 35–60 min
- Session de cité et préparation : 10–25 min

**Pacing :** Après deux séquences de forte pression, placer une halte utile : observation, débrief personnel, préparation d’une route ou repos. La halte apporte un choix, pas un trajet vide imposé.

**Validation :** Chronométrer au moins trois profils de maîtrise, séparer temps actif, lecture, essais, hub et menus ; publier médiane et dispersion par segment. Ne pas compter les replays, les origines et les modes indépendants deux fois dans la campagne.

### Raccord au projet

- [docs/campagne/BIBLE_DE_CAMPAGNE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/BIBLE_DE_CAMPAGNE.md)
- [app/game/systems/honorProgressionV166.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorProgressionV166.ts)
- [app/game/systems/honorSourcesV169.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorSourcesV169.ts)

### Critères d’acceptation

- La somme des segments du premier épilogue est exactement 25–38 h dans le budget documentaire.
- Les promesses de durée finales ne sont remplacées par des mesures qu’après parcours chronométrés.
- Un changement de rendement d’honneur est évalué contre tous les seuils avant application.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-cinematics"></a>

## 16. Cinématiques en jeu et moments forts

### Motifs de conception

- Les scènes majeures doivent montrer qui agit et qui reconnaît l’acte ; une caméra spectaculaire ne doit pas fabriquer une victoire.
- La mise en scène doit fonctionner avec le corps, le masque et les compagnons réellement présents.

### Spécification

**Scripts :** SCENES.json contient dix scènes découpées en plans, gestes jouables, sous-titres, événements SFX/VFX et conséquences de sauvegarde.

**Camera :** Établir le lieu, suivre l’objet ou le regard qui motive le changement, puis rendre le contrôle face au prochain appui. Conserver le personnage créé et son équipement effectif.

**Skip Contract :** Passer une scène amène au même point de contrôle et au même état acquis que la voir. Un saut ne sélectionne pas une décision restée au joueur.

**Interaction :** Les gestes importants restent joués : remettre un crâne, poser une marque, soutenir un blessé, ranger une arme ou déposer un masque. Les entrées acceptées sont remappées.

**Rejeu :** Une relecture de souvenir n’accorde ni rang ni objet. Les choix historiques visibles restent ceux du journal.

**Scope :** Pas de nouvelle cinématique prétendument rendue : les scripts sont des livrables de conception détaillés à produire avec les assets admis.

### Raccord au projet

- [app/game/PlanetArrivalCinematic.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/PlanetArrivalCinematic.tsx)
- [app/game/systems/planetArrival.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/planetArrival.ts)
- [app/game/systems/clanChronicle.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/clanChronicle.ts)

### Critères d’acceptation

- Voir, passer, interrompre et reprendre une scène mènent aux mêmes faits de progression hors choix explicite.
- La caméra et le premier plan ne cachent jamais l’indice nécessaire au geste demandé.
- La présence ou l’absence d’un compagnon s’accorde avec la sauvegarde et la mise en scène.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-narration"></a>

## 17. Narration, voix et langue

### Motifs de conception

- Le français doit être disponible immédiatement ; la bible interdit de fabriquer des traductions yautja sans attestation.
- Une intention se joue par l’objet regardé, le rythme et l’action, pas par des grognements ajoutés à une phrase humaine interchangeable.

### Spécification

**Language :** Français lisible dès l’ouverture ; annotation latine uniquement quand sa forme est documentée pour la notion. Aucun glyphe généré comme traduction.

**Voice Casting :** Voix originales dirigées par individu et rôle. Prévoir respiration, clics et effort selon l’état du corps ; ne pas présenter un traitement synthétique comme une voix officielle.

**Voice Profiles :** **Mentor :** Peu de mots, temps laissé au novice, commentaire du geste qu’il a réellement vu.

**Rival :** Phrase courte sur le choix présent, pas une menace générique à chaque rencontre.

**Healer :** Cherche où et comment le blessé peut prendre appui avant de parler du résultat de la chasse.

**Archivist :** Demande la provenance et distingue témoignage et déduction.

**Human :** Intention locale et connaissance limitée ; le traducteur du masque ne donne pas une pensée cachée.

**Barks :** Priorité : danger immédiat, ordre, événement de mission, relation, ambiance. Une réplique interrompue ne se relance pas en boucle ; un ordre contradictoire annule le précédent.

**Subtitles :** Nom ou fonction du locuteur, texte réglable, fond et contraste ; légendes directionnelles pour les indices sonores utiles. Les noms d’auteur du clan ne reçoivent pas de fausse étymologie canon.

### Raccord au projet

- [app/game/systems/bibleVoiceProfilesV88.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/bibleVoiceProfilesV88.ts)
- [app/game/yautjaLanguageV147.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/yautjaLanguageV147.ts)
- [docs/campagne/NOMS_YAUTJA.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/NOMS_YAUTJA.md)
- [docs/campagne/LANGUE_YAUTJA.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/LANGUE_YAUTJA.md)

### Critères d’acceptation

- Toute forme yautja affichée peut être reliée à son attestation ou demeure un nom propre explicitement inventé.
- Une réplique de témoin ne révèle pas un fait hors de sa portée sensorielle ou de ce qui lui a été rapporté.
- Toutes les décisions restent compréhensibles en parcours muet.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-sfx"></a>

## 18. SFX et identité sonore des actions

### Motifs de conception

- Le moteur sonore et les identifiants existants donnent une base ; les boucles présentes ne couvrent pas tous les gestes et toutes les transitions.
- Une action utile doit conserver son signal dans le mix et dans les légendes, y compris sous vide.

### Spécification

**Event Sheet :** AUDIO_VFX.json précise 40 événements de production avec déclencheur, arrêt, variante, spatialisation et équivalent visuel.

**Layers :** **Weapons :** Manipulation, énergie ou souffle, départ, trajet si audible, impact par matière et retour éventuel.

**Body :** Respiration, effort, appui et blessure ; variantes sans répétition immédiate.

**World :** Fond stable, détails proches localisés, événement de danger et modification après résolution.

**Ui :** Confirmation, refus explicite, changement d’outil ; conserver une dynamique inférieure aux dangers.

**Priorities :** - Alerte létale et ordre
- Attaque lisible
- Réponse de l’outil
- Proximité utile
- Ambiance décorative

**Vacuum :** Couper la propagation aérienne extérieure. Conserver contacts transmis à la combinaison, interface interne et communications autorisées ; leur timbre les distingue.

**Variation :** Produire au moins quatre prises distinctes pour les pas et impacts courants, puis varier légèrement sans dénaturer l’identité. Un fichier repitché seul n’est pas une nouvelle prise.

**Delivery :** Masters WAV 48 kHz / 24 bits comme cible de production ; exports selon le pipeline audio actuel. Déclarer boucle, attaque, queue et niveau de référence dans le manifeste.

### Raccord au projet

- [app/game/sound.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/sound.ts)
- [app/game/audioFiles.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/audioFiles.ts)
- [app/game/systems/sceneAudio.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/sceneAudio.ts)
- [scripts/build-audio-manifest.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/scripts/build-audio-manifest.mjs)

### Critères d’acceptation

- Écouter ouverture, pause, reprise, changement de scène et destruction de l’émetteur sans boucle orpheline.
- Un avertissement nécessaire reste perceptible avec musique forte ou dynamique réduite.
- Une scène sous vide ne réintroduit pas un cri aérien extérieur par un événement générique.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-music"></a>

## 19. Musique originale et transitions

### Motifs de conception

- La bible possède déjà des IDs MUS et des prompts ; ils doivent rester la référence de catalogue.
- Le même morceau relancé à chaque panneau brise la continuité et ne traduit pas les états de chasse.

### Spécification

**Catalogue :** Conserver MUS-01 à MUS-72 et les extensions nommées dans leurs annexes. Attribuer à chaque morceau un état : brief, composé, exporté, intégré, écouté en contexte.

**Stems :** - Exploration : texture et motif parcimonieux
- Soupçon : pulsation discrète
- Combat : rythme et accents
- Apex : motif spécifique avec espace pour le télégraphe
- Retour : résolution ou absence suivant l’issue

**Transitions :** Changer au point musical approprié lorsque c’est possible ; un danger immédiat conserve sa priorité sans attendre la mesure. Une même source continue après pause et ne redémarre pas à zéro à chaque onglet.

**Motif Use :** Le motif du chasseur peut évoluer avec son âge et sa responsabilité. Les variations de clan restent des créations musicales du jeu ; elles ne représentent pas une musique universelle de race.

**Silence :** Avant une trace ou un retour de corps, laisser le silence porter l’attention. Prévoir un état de mix qui retire la musique sans supprimer l’alerte ou les paroles.

**Missing Contexts :** Vérifier menu, galaxie, exploration, combat, boss, monde natal et cérémonies contre le manifeste de la révision réellement livrée ; la liste historique de manquants n’est pas un relevé audio actuel.

### Raccord au projet

- [app/game/sound.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/sound.ts)
- [scripts/build-audio-manifest.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/scripts/build-audio-manifest.mjs)
- [docs/campagne/BIBLE_DE_CAMPAGNE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/BIBLE_DE_CAMPAGNE.md)

### Critères d’acceptation

- Écouter les transitions après victoire, repli, mort, pause et reprise à froid.
- Aucun empilement de deux thèmes ne demeure après un changement de scène.
- Le catalogue musical distingue prompt, fichier produit et écoute qualifiée.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-vfx"></a>

## 20. VFX, lisibilité et dangers

### Motifs de conception

- Les effets doivent expliquer l’origine, l’espace et la phase d’un danger ; un effet décoratif ne doit pas fabriquer une collision.
- Le mode mouvement réduit est déjà un contrat à préserver.

### Spécification

**Phase Grammar :** **Anticipation :** Délimitation et direction lisibles ; indice sonore correspondant.

**Active :** Contact et zone effective cohérents avec les dégâts.

**Recovery :** Dissipation qui annonce la reprise du passage sans masque opaque persistant.

**Biome Signatures :** **Jungle :** Halos de fusée persistants, pluie et projecteurs

**Ice :** Fissures d’éruption, neige, plaques et stalactites

**Volcano :** Évents, braises, cendres et purge

**Swamp :** Remous, niveaux d’eau et bile

**Desert :** Vibration du sable, crête mobile et verre

**Ocean :** Arc du bond, sonar, embruns et métal frappé

**Fungal :** Relais, propagation de spores et routes mémorisées

**Ruins :** Réfraction localisée, prismes et disparition annoncée

**Cloak :** Réfraction attachée au corps et à son état ; vérifier contour, arme et dreadlocks. L’eau ou une fusée peut révéler la silhouette selon sa règle propre.

**Reduced Motion :** Remplacer secousse, flash et distorsion forte par contours stables, motifs de sol et légendes ; conserver durée et portée des signaux.

**Pools :** Borner particules, lumières et traces par scène. Les effets expirés sont libérés ; un redémarrage de boss efface les zones actives du précédent essai.

**Camera Rule :** Un flash de victoire ou un effet plein écran n’empêche pas une dernière esquive, un prélèvement ou une décision.

### Raccord au projet

- [app/game/HuntCanvas.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HuntCanvas.tsx)
- [app/game/systems/huntFieldFeedbackV112.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntFieldFeedbackV112.ts)
- [app/game/systems/huntAccessibilityV112.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntAccessibilityV112.ts)

### Critères d’acceptation

- Comparer zone visible et zone de dégâts pour chaque phase d’un danger.
- Après pause ou rechargement, l’effet correspond à l’état simulé et ne rejoue pas un impact acquis.
- Achever un boss et lire son télégraphe en mouvement réduit.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-artdirection"></a>

## 21. Direction artistique et références

### Motifs de conception

- Le projet conserve des créations originales et des références de franchise ; leurs états de production doivent rester distincts.
- La silhouette entière et les détails propres au modèle comptent davantage qu’une teinte proche.

### Spécification

**Hierarchy :** - Silhouette et proportions
- Visage et mandibules
- Implantation des dreadlocks
- Masque et optique
- Armure et armes
- Matières et palette
- Usure et marques gagnées

**Reference Packet :** Une fiche par variante avec source principale, vues autorisées, éléments invariants, différences de version et images comparées. La fidélité se juge à l’échelle du jeu et en gros plan.

**Body Rules :** Conserver un corps complet, un pivot au sol stable et des attaches d’équipement identifiées. La pièce gauche et la pièce droite ne sont pas supposées symétriques.

**Biome Palettes :** **Jungle :** Verts profonds et reflets de pluie, alarmes chaudes ponctuelles

**Ice :** Valeurs froides avec repères de chaleur locaux

**Volcano :** Cendres neutres, lave en accent ; préserver les silhouettes

**Swamp :** Plans de vase et eau différenciés par valeur

**Desert :** Ocres, verre et ombres froides

**Ocean :** Bleus de profondeur, métal et bioluminescence locale

**Fungal :** Matières organiques différenciées des signaux interactifs

**Ruins :** Obsidienne et réfraction sans effacer les appuis

**Environment Backlog :** Conserver le total V19 de 800 ressources. Le relevé historique de 464 paires et 336 manquantes n’est pas modifié par la rédaction du complément.

**Review :** Importer uniquement après contrôles d’intégrité, alpha, dimensions, silhouette et revue adaptée. Le drapeau validated garde le sens de revue artistique humaine du dépôt.

**Missing Specifications :** ASSETS_V19_MANQUANTS.json : 336 briefs exacts du catalogue, complétés par critères de scène et d’usage ; aucune image produite ou admise implicitement.

### Raccord au projet

- [app/game/hunterSpriteAtlas.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterSpriteAtlas.ts)
- [app/game/environmentPropCatalogue.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/environmentPropCatalogue.ts)
- [app/game/environmentPropAvailabilityData.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/environmentPropAvailabilityData.ts)
- [docs/customization/phg-v179/README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/customization/phg-v179/README.md)

### Critères d’acceptation

- Comparer modèle et référence dans les vues, poses et pièces asymétriques réellement utilisées.
- Ne pas compter une recoloration ou un fichier dérivé comme une nouvelle géométrie ou animation.
- La recette indique les références disponibles et les parties encore interprétées.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-animation"></a>

## 22. Animation, visages et raccords

### Motifs de conception

- Les planches fixes ne suffisent pas aux déplacements, attaques et gestes relationnels.
- Une pose réussie doit conserver l’identité et les attaches pendant toute la transition.

### Spécification

**Base Set :** - Repos respiré
- Marche
- Course
- Départ et arrêt
- Saut, sommet, chute, réception
- Grimpe et sortie
- Visée et relâchement
- Armement, frappe et récupération
- Impact et blessure
- Soin
- Prélèvement
- Portage et dépôt
- Mort et corps au repos

**Facial :** Animer respiration, focalisation, clic et effort avec mandibules raccordées au visage ; le masque cache ce qu’il doit cacher. Une ouverture permanente de la bouche n’est pas une émotion universelle.

**Equipment :** Contrôler lames, canon, gantelet et disque aux attaches de chaque gabarit. Les anneaux de dreadlocks suivent une chaîne stable et évitent de traverser masque ou épaules.

**Events :** Relier prise d’appui, fenêtre active, émission audio et fin d’interaction à des événements nommés ; le changement de vitesse ne crée pas de double impact.

**Fallbacks :** Une animation absente est répertoriée comme absente ; un repli technique conserve le contrôle mais ne compte pas comme clip produit.

**Review Order :** Comparer contact au sol, centre de masse, anticipation, trajectoire, arrêt et retour au repos, puis examiner l’équipement et les expressions.

### Raccord au projet

- [app/game/hunterSpriteMotion.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterSpriteMotion.ts)
- [app/game/hunterSpriteAtlas.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterSpriteAtlas.ts)
- [app/game/pitFighterAnimation.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/pitFighterAnimation.ts)

### Critères d’acceptation

- Pas de déplacement du pivot entre poses qui fasse glisser les pieds ou bondir le corps.
- Les fenêtres de frappe et les signaux suivent le mouvement à plusieurs vitesses de lecture.
- Les compteurs distinguent image, pose, séquence et animation jouée en combat.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-customization"></a>

## 23. Personnalisation et identité du joueur

### Motifs de conception

- Les systèmes de peau, dreadlocks, biomask, armure et brassard sont déjà répartis dans des modules distincts.
- Les variantes PHG et NECA peuvent avoir une géométrie et des emplacements lumineux propres.

### Spécification

**Editor Order :** - Corps et morphologie
- Peau et motifs
- Dreadlocks et ornements
- Visage et marques
- Masque et optique
- Armure et trophées portés
- Arsenal et gantelet
- Voix et préférences

**Materials :** Définir pour chaque pièce les zones teintables, matières, limites de palette et émission propres à la référence. Les UV officielles non vérifiées restent distinctes des matières d’auteur.

**Asymmetry :** Un laser monté à la tempe, un anneau ou une pièce latérale garde son côté dans les vues ; ne pas certifier une vue opposée par simple miroir.

**Earned Marks :** Les marques Blooded, cicatrices et ornements gagnés ont un événement de provenance ; un aperçu cosmétique n’accorde pas la reconnaissance de rang.

**Outfits :** Préserver la priorité des tenues enregistrées et affectées à un mode. Afficher l’aperçu et la configuration équipée de façon cohérente après reprise.

**Multiplayer Readability :** Les partenaires sont identifiables par contour et emblème réglables ; le camouflage et les couleurs ne rendent pas une équipe illisible.

**Admission :** Le lot 1:1 d’une variante exige corps, pièces, vues, attaches et poses correspondantes. Un portrait réussi ne valide pas le personnage jouable entier.

### Raccord au projet

- [app/game/hunterAppearanceControlsV178.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterAppearanceControlsV178.ts)
- [app/game/hunterMaterialsV113.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/hunterMaterialsV113.ts)
- [app/game/conceptMaskFitV137.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/conceptMaskFitV137.ts)
- [app/game/phgBiomaskTintsV131.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/phgBiomaskTintsV131.ts)

### Critères d’acceptation

- Changer une pièce puis recharger conserve exactement son identifiant et les paramètres admis.
- Vérifier le résultat de face, de dos et en vue latérale avec l’arme utilisée.
- Un preset historique peut être relu même si des pièces nouvelles ne sont pas encore admises.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-companions"></a>

## 24. Compagnons, meutes et liens

### Motifs de conception

- Les décisions ALL-01 à ALL-10 imposent recrutement et affectation réels avant présence personnelle à bord.
- Un animal, un équipier et un humain allié ont des besoins et des capacités distincts.

### Spécification

**Life Cycle :** - Rencontre
- Accord ou acquisition prévue
- Recrutement
- Affectation à un lieu compatible
- Préparation
- Déploiement
- Blessure, retour ou mort
- Mémoire et réaction

**Presence :** Une cabine appartient à l’affectation, même quand son occupant est déployé. Son avatar reste au lieu où il se trouve réellement.

**Hound Orders :** - **Bond :** 0

  **Order :** Revenir
- **Bond :** 25

  **Order :** Pister
- **Bond :** 50

  **Order :** Rabattre
- **Bond :** 75

  **Order :** Attaquer
- **Bond :** 100

  **Order :** Aptitude signature documentée pour l’espèce

**Bond :** Conserver le gain maximal de cinq points par séance. Le lien ne transforme pas un ordre encore dangereux en résultat garanti.

**Death :** La mort définitive suit les actes et la difficulté déjà décidés. Une scène ultérieure reconnaît l’absence et propose le retour du masque quand il reste récupérable.

**Moral Attribution :** Une attaque ordonnée engage le joueur selon les règles de campagne. La poursuite s’arrête à la reddition ou au rappel si l’ordre l’exige.

**Species :** Le chenil présente comportement, soins, habitat et méthode d’acquisition propres. Les visites de refuge et de meute non produites gardent leur chantier.

### Raccord au projet

- [docs/campagne/COMPAGNONS_ET_ALLIES_PREMIUM.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/COMPAGNONS_ET_ALLIES_PREMIUM.md)
- [docs/campagne/CHENIL_SPECIALITES_V147.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/CHENIL_SPECIALITES_V147.md)
- [app/game/CompanionCataloguePanel.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/CompanionCataloguePanel.tsx)
- [app/game/CompanionQuartersScene.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/CompanionQuartersScene.tsx)

### Critères d’acceptation

- Recruter sans affecter ne fait apparaître ni avatar ni compartiment personnel.
- Rappel, blessure, départ et rechargement conservent un seul individu et un seul ordre valide.
- Le dialogue et le mémorial reflètent une mort enregistrée sans ressusciter le compagnon.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-mobility"></a>

## 25. Véhicules, montures et portage

### Motifs de conception

- Le catalogue de cinquante fiches et les seize montures possède déjà des identités et conditions qu’il faut préserver.
- La traversée, le combat monté et le transport interplanétaire sont des capacités différentes.

### Spécification

**Progression :** Acquisition par quête, service ou rencontre ; aucun véhicule ne donne un rang ni ne contourne les rites du trio et du solitaire.

**Mount Bond :** - **Bond :** 25

  **Capability :** Déplacement en main
- **Bond :** 50

  **Capability :** Monte
- **Bond :** 75

  **Capability :** Charge
- **Bond :** 100

  **Capability :** Manœuvre du terrain

**Handling :** Chaque famille définit accélération, freinage, rayon de virage, pente, terrain permis, place du cavalier, charge et descente sûre.

**Habitats :** Une monture locale ne quitte pas sa planète sans habitat adapté au navire concerné. Les besoins viennent de sa fiche et de l’individu acquis.

**Combat :** Une charge a anticipation, trajectoire engagée, collision et récupération. Le cavalier ne traverse pas un appui trop bas et peut renoncer avant engagement.

**Transport :** Le cargo porté modifie la route disponible ; il conserve masse, volume, propriétaire et destination. Un chargement ne disparaît pas au changement de scène.

**Animation :** Produire allures, virages, montée/descente, fatigue, charge et réaction propres à l’espèce ; une animation de cheval générique ne valide pas le Burrow Wyrm ou le Razorwing.

### Raccord au projet

- [app/game/systems/mobility/catalogue.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/mobility/catalogue.ts)
- [app/game/systems/mobility/controller.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/mobility/controller.ts)
- [app/game/systems/mobility/ledger.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/mobility/ledger.ts)
- [app/game/systems/mobility/mountTerrainXVIII.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/mobility/mountTerrainXVIII.ts)

### Critères d’acceptation

- Reprendre un trajet monté ou chargé avec la même position, le même individu et la même cargaison.
- Tester demi-tour, passage trop étroit, quai, arrêt forcé et descente sans coincer le joueur.
- Les seize capacités et leurs limites de terrain sont attribuées aux fiches exactes.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-shipsspace"></a>

## 26. Vaisseaux, espace, Ancrage et réserve

### Motifs de conception

- Le vaisseau personnel possède huit salles fonctionnelles ; le navire de clan et l’Ancrage ont d’autres conditions d’acquisition.
- L’exploration spatiale combine routes entre systèmes et déplacements locaux, pas une seule téléportation de menu.

### Spécification

**Ownership :** Vaisseau personnel après Blooded ; navire de clan par la voie de clan choisie ; Ancrage à Elite selon la bible ; réserve acquise ensuite selon sa mission.

**Eight Rooms :** Conserver les huit fonctions de M022 et leurs installations. Les compartiments de compagnons s’ajoutent seulement quand recrutement, affectation et compatibilité sont établis.

**Space Loop :** - Choisir une route
- Engager temps et préparation
- Recevoir un incident contextualisé
- Éviter, combattre ou aborder selon les options disponibles
- Résoudre personnes et matériel
- Revenir à la route ou à une escale

**Event Renewal :** Rattacher signal et renouvellement à la graine, au système et à l’ellipse enregistrée. Un rechargement ne retire pas une conséquence ni ne retire deux fois le coût du trajet.

**Boarding :** Entrée, airlock, zone de lecture, incident central et retour. Prévoir état pressurisé ou sous vide, personnes vivantes, cargaison et preuve d’origine.

**Clan Ship :** Les capacités 7/13/19 sont des places, pas des recrues. Équipage actif et absences se lisent dans les postes et les choix disponibles.

**Reserve :** Prise de possession, capture vivante, quarantaine/habitat compatible, relâche, surveillance, arènes et défense sont des étapes séparées. Une capture n’est pas un trophée obtenu par mise à mort.

**Anchorage :** Salle de trophées, atelier, chenil et quai réutilisent provenance, habitats et propriétaire ; les pièces du navire ne se dupliquent pas à la base.

### Raccord au projet

- [app/game/ShipHub.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ShipHub.tsx)
- [app/game/ClanShipHub.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ClanShipHub.tsx)
- [app/game/systems/shipAcquisitionV89.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/shipAcquisitionV89.ts)
- [app/game/systems/spaceRoutesV159.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/spaceRoutesV159.ts)
- [app/game/systems/clanShipSpaceEncounter.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/clanShipSpaceEncounter.ts)

### Critères d’acceptation

- Faire préparation, départ, incident, amarrage et dépôt sans transfert implicite de propriété.
- Un incident résolu ne se régénère pas après fermeture et reprise de la même route.
- La réserve refuse un transfert sans habitat ou place au lieu de supprimer silencieusement l’animal.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-economycrafting"></a>

## 27. Économie, atelier et trophées

### Motifs de conception

- Le rang, l’honneur, les matériaux et les trophées ont déjà des rôles distincts.
- Une amélioration doit changer une décision d’usage sans rendre immédiatement obsolète l’arme voisine.

### Spécification

**Currencies :** **Rank :** Accès à une famille et reconnaissance narrative.

**Honor :** Dépense d’atelier et faveurs selon les règles existantes ; source admissible de rang conservée séparément.

**Materials :** Métal, chitine/acide, os/cuir et composants.

**Trophies :** Original à provenance : exposer, porter, échanger ou étudier selon état.

**Crafting Flow :** - Consulter effet et coût
- Vérifier matériaux déposés et rang
- Choisir une branche
- Confirmer une dépense unique
- Voir et essayer l’effet
- Conserver ancienne configuration quand le système le permet

**Trophy Flow :** - Prise légitime
- Prélèvement et qualité
- Transport
- Dépôt
- Préparation à l’atelier
- Choix d’usage

**Ownership :** Un objet porté ne reste pas exposé à la maison. Un échange retire l’original et conserve son historique. Une étude impossible après cession reste impossible.

**Balance :** Comparer trois configurations viables par palier. Les prix et recettes finaux viennent d’essais ; ce complément n’invente pas une nouvelle monnaie ni un nouveau seuil.

**Scars And Quality :** Un trophée endommagé conserve une histoire et un intérêt de collection ; il ne devient pas systématiquement sans valeur par une différence de score.

### Raccord au projet

- [app/game/systems/trophyUsagesV147.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/trophyUsagesV147.ts)
- [app/game/systems/trophyWorkshop.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/trophyWorkshop.ts)
- [app/game/systems/honorSourcesV169.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/honorSourcesV169.ts)

### Critères d’acceptation

- Refus de stockage ou fermeture pendant confirmation ne double ni coût ni récompense.
- Le même trophée peut être retrouvé à un seul emplacement après export/import.
- Les améliorations changent le comportement annoncé et leur coût reste visible avant achat.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-gamemodes"></a>

## 28. The PIT, guerres, Queen Hunt, Warp et The Isles

### Motifs de conception

- Les modes partagent le personnage mais possèdent des règles d’accès, de sauvegarde et de récompense distinctes.
- Les DLC et branches cinéma comportent déjà des travaux propres qui ne doivent pas être fusionnés par simple catalogue.

### Spécification

**Pit :** Conserver petite Fosse de jeunesse, duels sanctionnés et mode complet Blooded. Les vingt rencontres des Masques Brisés exigent combats, animations et couches d’arène propres avant qualification.

**Clan Wars :** L’arc G-1 à G-8 traite terrain disputé, déclencheur de voie, médiation, dépôt, défense, siège, duel et arbitrage. Le libre sur trente planètes s’ouvre selon les conditions de carrière ; la guerre multijoueur garde sa session indépendante.

**Queen Hunt :** Ruches écrites de rang distinctes des ruches rejouables. Petite/moyenne/grande gardent les cibles 10/18/25 min comme hypothèses. La Descente offre une remontée réellement praticable avec prise transportée.

**Warp :** Conserver accès facultatif Adjutant, module et retour réservé. Pour chaque époque : arrivée, chasse six secteurs, contrats. Les Chroniques respectent les issues des œuvres ; une Réécriture annonce sa continuité séparée avant entrée.

**Isles :** Le plan complet demeure quatorze îles avec Shallows, îlots et plateformes. Verdant jouable et les extensions prévues sont montrés selon leur état réel. Le mode reste indépendant de la campagne.

**Mausoleum :** Les films joués et les avatars débloqués ne recrutent pas les individus dans la campagne. La mémoire d’un chasseur de lignée conserve ses faits.

**Branch Tracking :** Les PR #243, #244 et #245 restent les chantiers identifiés Badlands, Prey et Killer of Killers au relevé de la session ; elles ne sont pas déclarées fusionnées.

### Raccord au projet

- [docs/the-pit/BIBLE_THE_PIT.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/the-pit/BIBLE_THE_PIT.md)
- [docs/campagne/WARP_UNIVERSE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/WARP_UNIVERSE.md)
- [docs/campagne/MODE_THE_ISLES_20261121.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/MODE_THE_ISLES_20261121.md)
- [app/game/systems/queenHuntV163.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/queenHuntV163.ts)
- [app/game/systems/clanWarPlanetsV96.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/clanWarPlanetsV96.ts)

### Critères d’acceptation

- Lancer puis quitter chaque mode retrouve sa session et sa portée de récompense.
- Les cartes, arènes et campagnes prévues restent distinguées de celles effectivement jouables.
- Un résultat de mode indépendant ne modifie pas implicitement une quête de campagne.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-multiplayer"></a>

## 29. Coopération, autorité et reconnexion

### Motifs de conception

- La campagne prévoit 1 à 3 joueurs avec l’hôte maître ; la PR #236 contient un transport WebRTC qui ne prouve pas, à lui seul, une qualification entre appareils.
- Les rites solitaires et la présence coopérative demandent une règle de reconnaissance explicite.

### Spécification

**Campaign Authority :** L’hôte décide histoire, positions faisant autorité, objectifs, décès et attribution. Les invités envoient des intentions avec numéro de séquence ; les reprises rejettent les actions périmées.

**Guest Persistence :** Les invités conservent les récompenses autorisées par le règlement de campagne. Un reçu signé par la session, identifiant d’événement et propriétaire évite les doubles écritures ; ne pas supposer un service serveur absent.

**Join Leave :** Rejoindre sur état stable, recevoir instantané puis événements. À la déconnexion, maintenir ou remplacer l’avatar selon règle affichée ; un retour ne crée pas une seconde copie.

**Host Loss :** Sauvegarder le dernier état confirmé et revenir au salon avec possibilité de reprise ; la migration d’hôte n’est pas annoncée tant qu’elle n’est pas mise en œuvre.

**Rites :** La bible autorise des variantes coopératives avec demi-honneur et reconnaissance de l’hôte. Pour le Quatza-Rij dit solitaire, conserver une mention d’écart et un reçu de variante assistée ; ne pas appeler ce reçu une preuve solitaire 1:1.

**Other Modes :** **Pit :** État de combat et règles d’équilibre propres au roster ; tester latence et résultats identiques.

**Clan Wars :** Session dédiée multi-clans, sauvegarde distincte et ordres faisant autorité.

**Isles :** Salon, rôles, victoire humaine ou Yautja et simulation distantes à qualifier pour le nombre annoncé.

**Validation Matrix :** - Deux puis trois appareils réels
- Latence variable et perte de paquets simulées
- Pause et perte de focus
- Départ d’un invité porteur
- Perte de l’hôte
- Reconnexion avant et après attribution
- Deux profils locaux différents

### Raccord au projet

- [app/game/systems/campaignCoopLobby.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignCoopLobby.ts)
- [app/game/systems/campaignCoopLobbyBrowser.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignCoopLobbyBrowser.ts)
- [app/game/systems/campaignCoopRewards.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignCoopRewards.ts)
- [app/game/systems/campaignCoopExercise.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignCoopExercise.ts)

### Critères d’acceptation

- Observer le même objectif, la même santé et le même porteur sur deux appareils.
- Une reconnexion après attribution ne répète aucune récompense et ne remplace pas le propriétaire de campagne.
- Un rite assisté et un rite solitaire conservent des faits distincts.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-accessibility"></a>

## 30. Accessibilité et difficulté

### Motifs de conception

- Les aides doivent conserver l’intention de chasse et permettre d’accéder à l’information utile.
- L’échec d’une manipulation motrice ne doit pas être confondu avec le choix moral du joueur.

### Spécification

**Controls :** - Remappage complet affiché en contexte
- Maintien/bascule pour visée et scan
- Fenêtres de saisie ajustables pour gestes longs
- Réduction des répétitions rapides
- Navigation clavier et manette sans souris

**Visual :** - Taille du texte et fond des sous-titres
- Modes de contraste et formes distinctes
- Mouvement réduit
- Flash et secousse réglables
- Repères de cible ne dépendant pas d’une couleur

**Audio :** - Volumes musique/effets/paroles quand le pipeline le permet
- Dynamique réduite
- Légendes des alertes et indices
- Direction visuelle d’une source utile

**Cognitive :** - Récapitulatif de l’intention sans résoudre la piste
- Journal consultable
- Signal clair des actes irréversibles
- Aide graduée après tentatives, désactivable

**Difficulty :** Conserver Normal, Réalisme et Hardcore tels que décidés. Les aides de lecture et de commande ne retirent pas une reconnaissance de rang par défaut.

**Assists :** Une aide de visée modifie l’exécution, pas la dignité de la proie. La décision d’attaquer, d’épargner ou de réclamer une prise reste explicite.

### Raccord au projet

- [app/game/HuntAccessibilityPanelV112.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HuntAccessibilityPanelV112.tsx)
- [app/game/systems/huntAccessibilityV112.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/huntAccessibilityV112.ts)
- [app/game/ControlBindingsPanel.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/ControlBindingsPanel.tsx)

### Critères d’acceptation

- Parcourir une chasse muette et une scène de lecture à texte agrandi sans perte d’objectif.
- Le mode mouvement réduit conserve tous les signaux de phase et les interactions.
- Les aides restent actives après export/import et changement de mode si leur portée le prévoit.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-localization"></a>

## 31. Localisation, terminologie et écriture

### Motifs de conception

- Le français constitue la langue de lecture du projet ; les noms et identifiants de source doivent rester traçables.
- Un texte d’interface et une réplique n’ont pas les mêmes contraintes de longueur ni de registre.

### Spécification

**Glossary :** Maintenir un terme français par fonction, avec nom de source et variantes admises. Conserver les IDs des rangs, objets et missions indépendants du libellé.

**Text Types :** - Action courte
- Cause d’indisponibilité
- Objectif
- Sous-titre
- Légende sonore
- Journal de fait
- Hypothèse
- Codex et provenance

**Rules :** - Éviter les chaînes construites par morceaux qui empêchent accords et pluriels.
- Séparer nom propre, titre et traduction attestée.
- Indiquer les ellipses par âge du joueur et date locale quand nécessaire.
- Relire débordements et retours à la ligne à 130 % de la longueur française.

**Human Languages :** Attribuer langue et locuteur à chaque réplique humaine ; le sous-titre peut être en français sans prétendre qu’un humain parle yautja.

**Quality :** Une relecture de langue n’établit pas le lore. Une vérification de lexique ne remplace pas la direction d’interprétation.

### Raccord au projet

- [docs/campagne/NOMS_YAUTJA.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/NOMS_YAUTJA.md)
- [docs/campagne/LANGUE_YAUTJA.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/LANGUE_YAUTJA.md)
- [app/game/controlBindingLabels.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/controlBindingLabels.ts)
- [app/game/yautjaLanguageV147.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/yautjaLanguageV147.ts)

### Critères d’acceptation

- Aucun terme inventé n’est présenté comme traduction yautja attestée.
- Les noms longs, accents et touches remappées restent lisibles dans les panneaux étroits.
- Le journal conserve les identifiants quand un libellé change.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-savesystems"></a>

## 32. Sauvegardes, héritage et intégrité

### Motifs de conception

- Le dépôt possède déjà campagne, chasse active, checkpoints, sessions de modes et formats d’export distincts.
- Les contenus futurs doivent s’ajouter sans écraser une sauvegarde incompatible ni doubler une récompense.

### Spécification

**Owner :** Conserver createdAt et les contrats existants de propriétaire. Chaque sous-état se relie au même chasseur et porte sa version.

**Commit Points :** - Choix irréversible confirmé
- Objectif acquis
- Objet ou corps pris/déposé
- Extraction
- Reconnaissance de rang
- Fin de route ou ellipse

**Write Failure :** Présenter l’erreur, garder l’état récupérable et éviter une confirmation de sauvegarde mensongère. Une seconde tentative ne double pas la dépense.

**Migration :** Vérifier absence de champ, ancienne version, futur format, donnée invalide et propriétaire différent. Documenter valeurs de repli et conservation des acquis.

**Archive :** L’export léger et l’archive intégrale gardent leur portée. L’aperçu d’import décrit ce qui sera remplacé ; la campagne est écrite selon l’ordre déjà établi.

**Hardcore Legacy :** Une mort définitive crée un seul legs : masque, arme choisie si prévue, légende et faits disponibles. Aucun rang hérité ; la fin Bad Blood conserve ses exceptions.

**Temporal Identity :** Date de destination et âge propre restent distincts. Les personnes de plusieurs branches ne sont pas fusionnées par leur seul nom.

### Raccord au projet

- [app/game/save.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/save.ts)
- [app/game/systems/activeHuntSave.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/activeHuntSave.ts)
- [app/game/systems/campaignSlots.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/campaignSlots.ts)
- [app/game/systems/hardcoreV155.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/hardcoreV155.ts)

### Critères d’acceptation

- Recharger à chaque point de validation retrouve une preuve unique et un état praticable.
- Une ancienne sauvegarde peut être relue ou refusée explicitement sans perte silencieuse.
- Une lignée importée n’acquiert pas les objets d’un autre propriétaire.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-technology"></a>

## 33. Architecture et intégration

### Motifs de conception

- Le jeu utilise TypeScript, React/Next, Canvas 2D, DOM/CSS et WebGL selon les scènes.
- Les packages verrouillés et les contrats de sauvegarde sont plus fiables que des exemples issus d’un autre moteur.

### Spécification

**Engine :** Conserver le moteur maison et les dépendances du package-lock. Aucun portage Unreal, Unity ou Godot n’est introduit par ce complément.

**Boundaries :** **Definitions :** Données de mission et catalogues stables.

**Simulation :** Règles pures et événements, indépendants de l’affichage.

**Presentation :** Canvas, DOM et WebGL suivant la scène existante.

**Persistence :** Propriétaire, versions et écritures dans les modules de sauvegarde existants.

**Assets :** Registres et admission avant usage runtime.

**Integration Method :** Étendre une boucle voisine et vérifier données, logique, interaction, présentation et persistance ensemble. Ne pas ajouter une seconde chronologie pour résoudre un problème d’affichage.

**Builds :** **Typecheck :** npm run typecheck

**Standard :** npm run build

**Production :** npm run build:production

**Desktop :** npm run build:desktop

**Next Guidance :** Avant tout changement applicatif Next, lire les guides installés de la version verrouillée conformément à AGENTS.md. Ce lot documentaire n’utilise aucune nouvelle API Next.

**Portée de cette livraison :** Les nouveaux outils lisent les données de conception et leurs preuves ; ils ne sont pas importés dans GameClient et ne changent aucune partie sauvegardée.

### Raccord au projet

- [AGENTS.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/AGENTS.md)
- [docs/GAMEDEV_AGENT_GUIDE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/GAMEDEV_AGENT_GUIDE.md)
- [package.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/package.json)
- [app/game/GameClient.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/GameClient.tsx)

### Critères d’acceptation

- Tous les chemins d’intégration cités existent au commit de base.
- Le contrôle du complément s’exécute sans npm ci, réseau ni modification des assets.
- Les commandes annoncées comme exécutées sont séparées des commandes recommandées pour les prochaines intégrations.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-performance"></a>

## 34. Performance, chargement et budgets

### Motifs de conception

- Un jeu de chasse lisible exige une cadence stable pendant les pics de pluie, de meute et de boss.
- Un objectif de FPS sans matériel et scénario mesurés reste une cible.

### Spécification

**Targets :** **Desktop :** 60 images/s, budget de trame 16,7 ms comme cible.

**Mobile :** 30 images/s, budget 33,3 ms comme cible sur appareil de référence à nommer.

**Measurement :** Relever médiane, p95, p99, mémoire et chargement sur un scénario reproductible de cinq minutes.

**Hot Scenes :** - Canopée pluvieuse avec fusées et escouade
- Pyramide en déplacement avec triade
- Marée haute et trois têtes d’Hydre
- Cité avec service et obstacle mobile
- Retour de ruche avec alliés et effets
- Mode réseau avec trois avatars

**Loading :** Précharger le groupe d’assets du prochain espace ; libérer celui quitté après la transition utile. Les priorités visuelles ne masquent pas une erreur de ressource.

**Budgets :** Borner nombre d’acteurs actifs, particules, sources audio et résultats de cheminement conservés. Choisir les nombres finaux après profilage des scènes existantes.

**Fallback :** Réduire d’abord particules décoratives, résolution de reflet et couches de fond. Garder les télégraphes, les collisions et le rythme de simulation.

**Memory :** Suivre images décodées et ressources audio après dix changements de scène et reprises ; chercher une croissance persistante plutôt qu’un seul pic.

### Raccord au projet

- [app/game/HuntCanvas.tsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/HuntCanvas.tsx)
- [app/game/systems/sceneAudio.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/systems/sceneAudio.ts)
- [app/game/planetMaterialRendererV101.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/planetMaterialRendererV101.ts)
- [app/game/homeworldRouteWorkerV111.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/app/game/homeworldRouteWorkerV111.ts)

### Critères d’acceptation

- Nommer appareil, navigateur, résolution, scène, population et durée pour chaque mesure.
- Comparer avant/après sur la même révision d’assets et le même trajet.
- Aucun gain de performance annoncé sur la seule réussite d’une compilation.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-qualityassurance"></a>

## 35. QA, essais de jeu et validation de fidélité

### Motifs de conception

- Le dépôt conserve des tests et des recettes historiques de niveaux différents ; la nouvelle livraison doit préciser ce qu’elle vérifie elle-même.
- Une réussite documentaire, un test de règle et une partie observée ne répondent pas à la même question.

### Spécification

**Layers :** - **Kind :** Conception

  **Proof :** IDs uniques, couverture de l’inventaire, liens, calculs, graphes et règles de provenance.
- **Kind :** Logique

  **Proof :** Règles, sérialisation, échec d’écriture, récompenses et transitions.
- **Kind :** Intégration

  **Proof :** Module appelé depuis la scène avec état et assets effectifs.
- **Kind :** Parcours

  **Proof :** Actions réelles de préparation à retour, avec contexte initial déclaré.
- **Kind :** Art et son

  **Proof :** Référence nommée, images comparées, animations jouées et écoute en contexte.
- **Kind :** Matériel et réseau

  **Proof :** Appareil physique, commande concernée et connexion observée.

**Fidelity Matrix :** - Silhouette
- Visage
- Dreadlocks
- Masque et laser
- Armure
- Arsenal
- Comportement
- Voix
- Continuïté et contexte

**Critical Routes :** - Nouvelle partie vers Blooded
- Préparation et extraction des huit chasses
- Preuves séparées d’Elite
- Acquisition du clan puis guerre
- Mort et legs Hardcore
- Deux puis trois appareils en coop
- Reprise d’ancienne sauvegarde
- Lecture et commandes à 390 px

**Evidence Record :** - révision
- scénario
- état de départ naturel ou préparé
- actions
- résultat observé
- captures ou logs
- limites

**Portée de cette livraison :** L’auditeur vérifie exclusivement le complément de conception ; il ne convertit pas un reste ouvert en fonctionnalité achevée.

### Raccord au projet

- [docs/GAMEDEV_AGENT_GUIDE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/GAMEDEV_AGENT_GUIDE.md)
- [tests/save-storage-status.test.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/tests/save-storage-status.test.mjs)
- [tests/hunt-systems.test.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/tests/hunt-systems.test.mjs)
- [tests/hunterSpriteAtlas.test.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/tests/hunterSpriteAtlas.test.ts)

### Critères d’acceptation

- Un contrôle échoue si un ID manque, si un graphe est bloqué ou si une revendication de complétude n’a pas de preuve adaptée.
- Les attestations historiques restent inchangées et identifiées comme historiques.
- Le rapport final distingue précisément les nouveaux contrôles des essais non exécutés.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

<a id="domaine-production"></a>

## 36. Production, dépendances et ordre de réalisation

### Motifs de conception

- Une quantité importante de travail existe déjà dans les branches ; réécrire ces contenus multiplierait les divergences.
- La priorité utile est de fermer des parcours entiers, puis d’élargir leur couverture.

### Spécification

**Lots de production :** - **Id :** P0

  **Goal :** Réconcilier source et branches

  **Deliver :** Comparer #234/#236 et main, résoudre conflits de types, sauvegardes et assets ; garder leurs reçus et limites.

  **Exit :** Une base de travail compilable avec matrice de présence exacte.
- **Id :** P1

  **Goal :** Fermer les rites et la reprise

  **Deliver :** Trio, cérémonie, pyramide native, gestes qualifiants, corps et retour ; anciennes sauvegardes.

  **Exit :** Parcours de nouvelle partie à Blooded et dossier Elite cohérents.
- **Id :** P2

  **Goal :** Terminer les huit chasses

  **Deliver :** Topologies, états de terrain, Apex adultes, prélèvements, V19, musique et mix.

  **Exit :** Huit parcours préparation–extraction avec recettes visuelles et sonores.
- **Id :** P3

  **Goal :** Jouer la carrière et ses conséquences

  **Deliver :** Trois voies de clan, guerre G-1–G-8, Ancrage, réserve, alliés et transmission.

  **Exit :** Premier épilogue et branche de fin de carrière sans rupture de propriétaire.
- **Id :** P4

  **Goal :** Étendre les terrains et époques

  **Deliver :** Soixante contrats Terre, six branches historiques Warp, incidents spatiaux et abordages.

  **Exit :** Chaque contrat annoncé complet possède sa route native et son retour.
- **Id :** P5

  **Goal :** Qualifier les modes et le réseau

  **Deliver :** The PIT, Isles, guerre dédiée, coop et reconnexion sur matériel.

  **Exit :** Portée et nombre de joueurs annoncés éprouvés entre appareils.
- **Id :** P6

  **Goal :** Fidélité et finition

  **Deliver :** Matrice d’assets par modèle, animation, voix, accessibilité, performance et chronométrage.

  **Exit :** Revue de référence et essais de jeu adaptés aux affirmations de sortie.

**Estimation :** Aucune date de sortie ni charge AAA fictive n’est déduite de cette rédaction. Estimer les tâches après choix des assets admis, de l’équipe et des plateformes réellement ciblées.

**Suivi :** REGISTRE.json complète l’inventaire historique sans réécrire ses états. Chaque future preuve peut être ajoutée avec sa révision et son scénario.

**Condition d’achèvement :** Un concept détaillé peut être déclaré documenté. Une fonctionnalité n’est terminée que lorsque données, comportement, présentation, sauvegarde et recettes applicables sont livrés.

### Raccord au projet

- [production/INVENTAIRE_BIBLE_20261127.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/production/INVENTAIRE_BIBLE_20261127.json)
- [docs/campagne/README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/README.md)
- [docs/GAMEDEV_AGENT_GUIDE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/GAMEDEV_AGENT_GUIDE.md)

### Critères d’acceptation

- Chaque reste a un domaine, une dépendance et une condition de fin observable.
- La portée d’une PR future indique les parcours qu’elle ferme, pas seulement un nombre de fichiers ou de prompts.
- Le catalogue n’affiche pas 100 % de jeu achevé sur la seule complétion de la documentation.

**Choix de structure :** Étendre les contrats existants plutôt que créer un second système parallèle.

## Provenance et arbitrages

- **SRC-BADLANDS** — [Présentation de Dek par l’équipe de Badlands](https://thewaltdisneycompany.com/news/predator-badlands/). Dek exilé, Kalisk, alliance avec Thia et équipement non encore acquis par cet individu. **Portée :** Ne prouve pas que tous les jeunes Yautja ni tous les clans suivent la même règle d’équipement.
- **SRC-KOK** — [Predator: Killer of Killers — fiche du studio](https://www.20thcenturystudios.com/movies/predator-killer-of-killers). Anthologie : guerrière viking, conflit au Japon féodal, pilote de la Seconde Guerre mondiale. **Portée :** La page de présentation ne justifie pas à elle seule les dates exactes et le détail des rites de toutes les séquences.
- **SRC-PREY** — [Prey — fiche du studio](https://www.20thcenturystudios.com/movies/prey). Naru, nation comanche, confrontation à un chasseur doté de sa technologie. **Portée :** La page ne démontre ni une interdiction universelle d’arme ni la biologie d’une lignée.
- **SRC-PREY-NOTES** — [Prey — notes de production du studio](https://lumiere-a.akamaihd.net/v1/documents/prey_final_production_notes_bios_59_82be4e25.pdf). Cadre de 1719 et intention de chasse du Predator dans cette production. **Portée :** Ne pas confondre date de récit, année de sortie et date d’une autre œuvre intitulée Prey.
- **SRC-PREDATORS** — [Predators — fiche du studio](https://www.20thcenturystudios.com/movies/predators). Humains combattants déplacés et chassés sur une autre planète. **Portée :** Le statut juridique de toute réserve et les conditions d’acquisition de celle du joueur sont des choix de notre campagne.
- **SRC-SWS-P2** — [Predator 2 — les costumes et la scène de Greyback](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits). Conception du City Hunter et des Lost Predators, galerie et reconnaissance de Harrigan par Greyback. **Portée :** Une scène de respect ne définit pas toutes les lois, tous les clans ou un système universel de primes.
- **SRC-SOUND** — [Entretien avec David Stone sur le son de Predator (1987)](https://designingsound.org/2010/08/06/predator-1987-exclusive-interview-with-david-stone/). Travail sonore, mise en scène auditive et point de vue du chasseur. **Portée :** Référence d’intention et de fabrication ; aucune bande-son originale n’est livrée par ce complément.
- **SRC-PHG** — [Predator: Hunting Grounds — présentation par IllFonic](https://predator.illfonic.com/about/). Chasse asymétrique, canopée, Fireteam, PNJ et Stargazer. **Portée :** Les règles d’équilibrage du multijoueur ne s’appliquent pas automatiquement à tous les films ni au réseau de La Longue Chasse.
- **SRC-ENFORCER** — [NECA — Enforcer de la série 12](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-enforcer-predator-action-figure-from-series-12). Enforcer identifié comme issu de Predator: Bad Blood de Dark Horse ; référence de variante et de support. **Portée :** N’établit pas le barème judiciaire, les peines ou la structure du tribunal du projet.
- **SRC-LOST** — [NECA — présentation de la Lost Tribe, série 6](https://store.necaonline.com/blogs/news/174246983-predators-introducing-the-lost-tribe-from-our-series-6-action-figures). Warrior, Lost et Scout comme références de figurines de la fin de Predator 2. **Portée :** Cette page ne remplace pas les biographies ultérieures de la Rogue Space Tribe.
- **SRC-QUATZA** — [Texte commercial du masque cérémoniel Sideshow, reproduit par un revendeur](https://manofactionfigures.com/products/ceremonial-predator-mask-prop-replica-sideshow-collectibles). Peau et os de Quatza-Rij, chasse à trois, chasse solitaire ultérieure, masque sans visée laser et trois cercles. **Portée :** La fiche primaire Sideshow recherchée n’a pas pu être ouverte. Le corps de la créature, les niveaux et l’ordre retenu par le jeu ne sont pas certifiés par cette reproduction.
- **SRC-WARP-NECA** — [Bios NECA attribuées dans la bible du dépôt](https://avp.fandom.com/wiki/User_blog:Fox357magnum/NECA_Figures_Biographies). Source historique citée pour Armored Lost, Spiked Tail et Lasershot, à reprendre depuis le produit ou son emballage précis. **Portée :** Aucune nouvelle vérification primaire des bios du Warp dans cette livraison ; le portail et les branches temporelles restent une adaptation explicite du jeu.
- **SRC-GAME** — [Bible et décisions du projet au commit de base](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/campagne/BIBLE_DE_CAMPAGNE.md). Rangs chiffrés, six origines, huit chasses, ARGOS, Ancrage, Black God, modalités coop et décisions de raccord. **Portée :** Référence du jeu, pas preuve que ces éléments appartiennent au canon de la franchise.
- **SRC-CULTURE-PR236** — [Culture yautja — relecture existante sur la PR #236](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/fcf0fe5f01d14b7f1582e804eb3c823b5a102f16/docs/campagne/culture-yautja/README.md). Gestes, témoignages, coutumes attribuées, renoncement et prise en compte des contre-exemples. **Portée :** Fichier inspecté sur une branche ouverte ; sa présence n’est pas attribuée à main.

Les [quatorze arbitrages de lecture](ARBITRAGES.json) précisent les différences de continuité, l’ordre des rites et la portée des décisions du projet.

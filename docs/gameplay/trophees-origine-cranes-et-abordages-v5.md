# SPACE-05 — Proies des crânes Yautja et intérieurs d'abordage

**Livraison de code sur PR #269**, pas fusionnée ni publiée. Ce document corrige l'interprétation de la demande : rechercher les espèces **propriétaires des crânes** exposés dans les salles de trophées des films/comics/jeux, plutôt que seulement les créatures protagonistes.

## 1. Sources de référence et niveau de certitude

Stan Winston Studio précise que la majeure partie des crânes extraterrestres de *Predator 2* a été dessinée comme accessoires d'espèces **non nommées**. Le crâne de guerrier Xénomorphe y est identifiable et le studio donne la trace de sa fabrication. Source primaire : https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits.

Inventaires de travail : https://www.avpcentral.com/predator-trophy-rooms ; https://www.avpcentral.com/badlands-trophy-wall-guide. L'étude de *Predator: Badlands* fournit des interprétations de onze silhouettes, mais les rapprochements Engineer, River Ghost, primate/theropode terrestre ou espèces d'autres licences sont **souvent des hypothèses**, pas des fiches de canon. Le crâne de Harvester d'*Independence Day* est une référence de crossover : cela ne crée pas automatiquement une planète de cette licence.

Trois preuves sont tenues distinctes : **(a) le prop/crâne est visible**, **(b) l'espèce du film est formellement nommée**, **(c) un corps vivant animé fidèle à 1:1 existe et est réellement jouable**. (a) n'autorise jamais de prétendre (b) ou (c).

### 23 crânes étudiés dans le jeu

| Salle de trophées | Fiches liées | Cas connus / inconnus |
| --- | ---: | --- |
| Lost Tribe, *Predator 2* | 6 | Xénomorphe identifié ; humain identifiable ; crânes saurien, mandibulaire, humanoïde, à arêtes divergentes laissés inconnus |
| Scout Ship, *AVP-R* | 3 | Xénomorphe probable ; trophée massif et forme dite Space Jockey laissés non établis comme Engineer |
| Kwei, *Predator: Badlands* | 11 | Grand nombre de crânes anonymes, humain identifiable, Harvester signalé en crossover (pas une espèce librement spawnable) |
| Salle ancienne, *AVP2: Primal Hunt* | 3 | Reine et guerriers Xénomorphes dans la continuité du jeu ; humains en archive seule |

19 de ces fiches ont des **missions d'étude contre des analogues originaux du bestiaire V8**. Les trois collections de crânes humains et le Harvester crossover restent des archives ; aucune victime humaine sans défense ni Harvester historique ne devient une proie générique.

### Audit des visuels existants

- Le pack `public/game/assets/v16/franchise-trophies/manifest.json` recense **92 visuels disponibles**, dont beaucoup de crânes et des reliques non crâniennes. `FRANCHISE_TROPHY_ARCHIVE_ASSETS` est le propriétaire de ces artworks. Notre nouvelle galerie les utilise directement ; elle n'invente pas de fichiers 1:1 ou de nouveaux médias.
- Le dossier `app/game/systems/trophyWallPreyV5.ts` identifie 23 crânes, avec formes, statut de preuve, source, étude anatomique et lien à l'asset existant. `trophyWallAssetCoverageV5.ts` énumère **tous les assets non encore attribués** et leurs spécimens crâniens ; l'UI montre ce restant dans une liste paginée. Les 92 ne sont pas déclarés « 92 espèces identifiées ».
- Les 19 analogues du bestiaire sont décrits dans `trophyWallHuntsV5.ts`, et `trophyWallPreyProfilesV5.ts` fournit niveaux, santé, dégâts, vitesse, armure, endurance, détection, furtivité, signatures thermiques, résistances acide/toxines/énergie/étourdissement, attaques, contre-jeu et seuil de fuite. Le moteur HuntCanvas reprend au minimum **HP, vitesse et dégâts**, le reste est une fiche de design non encore exécutée.
- `TrophyWallPreyPanelV5.tsx` + CSS : galerie par œuvre, images réelles, incertitude de la classification, fiche de combat et lien vers la chasse d'étude, inventaire complémentaire des images non encore associées.
- Les chasses d'étude sont des **simulations de morphologie** : leurs cibles sont des espèces du jeu, pas les victimes déterrées d'un film, ni des morts arbitrairement ressuscités.

## 2. Abordages approfondis réellement intégrés

**Le moteur source reste `ShipBoardingV1` + `HuntCanvas` ; la couche V5 enrichit les intérieurs sans casser les anciennes classes/IDs de sauvegarde.**

### Six classes de bord à parcourir

| Coque et source du jeu | Fonction | Époque et droit |
| --- | --- | --- |
| Rôdeur Épine | Chasseur/pillard original | Déjà accessible via le système de rencontres existant |
| Barge Écorcheuse | Bad Blood et pillards | Même moteur de duel / pertes et honneur |
| Frégate Braise | Escorte et équipe de pont armée | Déjà existante |
| Escorte coloniale originale | Détachement militaire humain, salles de bord approfondies | Départ depuis un vrai site, **2179–2204** confirmé par la campagne ; ni USS Sulaco cloné ni USCM film certifié 1:1 |
| Transport de récupération automatisé | Automates/synthetiques hostiles, hangar, réacteur et données | Contrat 2104–2385 conditionné à la chronologie ; aucun civil innocent chassé |
| Rôdeur brouilleur de parias | Escortes renégates, pièges, chef armé | Coque originale et jugement indépendant d'un mandat Enforcer |

Les trois nouvelles classes possèdent des tableaux d'équipages et de combat dans `app/game/data/shipBoardingV1.json` ; elles sont accessibles via trois sites spatiaux authorés avec des IDs de lieu réels. Les six classes se déclinent en **attaque** et **défense**, avec un plan propre aux seeds.

### Pièces, géométrie et risques

- **Sas d'arrivée, ponts d'équipage, dortoirs, coursives, maintenance/propulseurs, armurerie, infirmerie, cargaison, hangar à navettes, réacteur, salles de trophées, passerelle, cellules et sas d'extraction** sont des salles nommées du plan V5 quand le trajet source les contient.
- Les salles ont une position continue en coordonnées monde, un pont (bas / supérieur / commandement), une atmosphère annotée, résistance, objectifs de conception et accessoires modulaires. Les navires de grande taille contiennent davantage de sous-compartiments.
- Physique **jouable** : plateformes surélevées réelles, échelles et couvertures destructibles ajoutées au `WorldBlueprint` ; les anciennes fuites de plasma, sas à vapeur et vagues de soldats/boss sont conservés.
- **Sas scellés interactifs** : des primitives `sealed-door` du moteur existant bloquent réellement la collision et s'ouvrent quand le joueur marche sur une `pressure-plate` située en amont ; l'ouverture est prise en compte par `huntCustomRuntimeV1` et le rendu des primitives (pas un bouton factice). Le plan distingue un passage ordinaire d'un sas à dalle. L'ouverture est irréversible dans l'instance pour ne pas coincer le joueur.
- Éléments **visuels seulement** : interfaces d'armurerie, écrans, lit médical, caisses, trophées et machines. Ils n'accordent aucun pouvoir ou argent et n'ont pas de collision invisible. Les interactions économiques, drones de sécurité indépendants et services d'un vrai vaisseau amarré restent des extensions à réaliser.
- `shipBoardingInteriorDrawV5.ts` peint les salles, cadres de portes, consoles, airlocks, drones/équipements, avec pulsation lumineuse désactivable par préférence de mouvement réduit. Le renderer est désormais intégré à l'actual frame de `HuntCanvas`.
- `shipBoardingInteriorArtV5.ts` réutilise les **mesures alpha du kit V22** (lit médical, rack d'armurerie, terminal d'archives, poste de réparation) et **des trophées V17 originaux**, préchargés via l'asset bank de HuntCanvas. Ces crânes ne sont pas prétendus être les trophées personnels d'un Predator historique.
- `ShipBoardingV1.tsx` présente une carte de compartiments ; `SpaceHuntPlayableV4.ts` et `SpaceHuntBoardV4.tsx` utilisent les mêmes intérieurs pour les stations/épaves et les trois vaisseaux supplémentaires, quand l'époque et les droits sont réels.

### Identité et sauvegarde

La géométrie V5 et ses pièces sont ajoutées au fingerprint du niveau **uniquement si un plan d'intérieur V5 existe**, ce qui évite de changer les anciens fingerprints V1/V1.1 en cours de campagne. Les prises/récompenses des vraies routes restent sous V159 et ShipBoardingV1 ; les chasses d'étude utilisent un carnet spatial séparé, sans butin gratuit ni propriétaire implicite.

## 3. Statut de réalisation et restant à produire

| Domaine | Déjà présent dans la PR | À produire pour une version complète |
| --- | --- | --- |
| Crânes de films | 23 fiches reliées à du visuel préexistant, 19 analogues jouables, 92 artworks reconciliés | Disséquer toutes les formes anonymes en silhouettes non canoniques avec anatomie complète et cycles d'animation ; vérifier leurs proportions sur des captures d'écran film scène par scène |
| Vaisseaux 2D | Six classes de combat, plans multi-compartiments, passages scellés, quelques éléments réels de couverture/escalade | Chaque classe officielle : vraie silhouette extérieure 1:1, ponts 2D et 2,5D propres, portes/ascenseurs/sas par animation en plusieurs frames, matériaux et props séparés |
| Équipage | Vagues et boss du système existant, certaines variantes V8 réutilisées | IA intégrale des humains USCM/W-Y, synthétiques, Yautja de clans, drones, morsures/armes spécifiques et comportement de capitaines ; accessoires 1:1 |
| Interactions de bord | Dalles de pression, sas verrouillés, pièges/vents et combat réel | Dépressurisation avec suit, extinction/alarme, hacking biomask, prise de contrôle du poste, sas de secours, ascenseurs, navettes/dropships réellement pilotables, sauvetages, repli et négociation |
| Chasse | Carte des 41 sites cumulés et contrats de crânes de biomask | Étendues multi-niveaux, quêtes longues liées, stations 2,5D réellement accostables, vraie chasse sur stations humaines selon époque, fidélité des proies filmées et autres univers |
| Sauvegarde/QA | Schema V159, préservation V1, tests unitaires écrits | Exécution tests Node, TS, lint, browser PC/mobile/manette, tests de collisions, étanchéité des résultats non sauvés et fidélité artistique |

Un Xénomorphe de film peut avoir un crâne sûr sans que sa reproduction vivante soit 1:1 ; un « crâne saurien » peut être une **espèce originale au design inspiré du prop** sans prétendre être un dinosaure canonique. Les trophes dont l'origine reste inconnue ne deviennent jamais officiellement des Engineers, River Ghosts, Orks, etc. par simple ressemblance.

## 4. Fichiers V5 et tests

- `app/game/systems/trophyWallPreyV5.ts`, `trophyWallPreyProfilesV5.ts`, `trophyWallHuntsV5.ts`, `trophyWallAssetCoverageV5.ts` ; galerie `app/game/TrophyWallPreyPanelV5.tsx` + CSS et onglet dans `InterstellarAtlasV2.tsx`.
- `app/game/systems/shipInteriorPlanV5.ts`, `shipBoardingInteriorsV5.ts`, `app/game/shipBoardingInteriorArtV5.ts`, `app/game/shipBoardingInteriorDrawV5.ts`, modifications de `ShipBoardingV1.tsx`/CSS, `HuntCanvas.tsx`, `huntCustomLevelV1.ts`, données `shipBoardingV1.json` et intégration des trois vaisseaux en `spaceHuntSitesV4.ts`.
- `tests/trophy-wall-prey-v5.test.mjs`, `tests/ship-boarding-interiors-v5.test.mjs`, `tests/space-hunts-v4.test.mjs` mis à jour. Couverture des 23 crânes, 19 analogues, 92 médias, trois coques inédites, six classes V1/V5, géométrie, patrouilles, preuves d'abordage, porte+dalle physique, non-régression des anciens niveaux, historique et époque.

## 5. Recette obligatoire (non attestée au moment de ce commit)

Exécuter `node --test --test-concurrency=1 tests/trophy-wall-prey-v5.test.mjs tests/ship-boarding-interiors-v5.test.mjs tests/space-hunts-v4.test.mjs tests/ship-boarding-v1.test.mjs`, puis `npm run typecheck`, `npm run lint`, et le build complet sur un clone avec dépendances. Vérifier visuellement un abordage par classe et par direction, les 41 sites, 390×844, ordinateur, manette, retour d'arrière-plan, checkpoint du niveau, fermeture/réouverture de la sauvegarde, une dalle ouverte et un sas fermé, et un crâne source mal identifié.

**Ne pas fusionner sous prétexte que ce document existe.** Les tests ne sont pas déclarés réussis avant leur exécution, les assets des organismes inconnus ne sont pas certifiés 1:1, et Vercel peut encore être bloqué par `build-rate-limit`.
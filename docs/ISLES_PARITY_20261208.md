# The Isles : matrice de reprise des systèmes de chasse — 8 décembre 2026

## État et portée

Le chantier V268 raccorde aux scènes existantes de The Isles le personnage modulaire, les réponses de vision, le camouflage, l’arsenal, le bond, le travail de terrain et les partenaires déjà établis dans le jeu. Les règles communes sont réutilisées lorsque leur propriétaire est compatible ; leur géométrie est adaptée au sol `x/z` et à la hauteur `y` des Îles.

Cette matrice décrit les raccords présents dans le code. Elle ne signifie ni parité universelle avec tous les écrans de campagne, ni transformation des sprites en modèles 3D, ni fidélité cinématographique certifiée. Les règles propres aux scénarios des Îles — objectifs, missions, population, véhicules, réputation, choix narratifs — conservent leurs propriétaires.

**Entrées du raccord :** `app/game/IslesModeV1.tsx`, `app/game/isles/islesSceneV1.ts`, les adaptateurs `*V268.ts` du même dossier et le renderer modulaire partagé de `HuntCanvas.tsx`. Les données de campagne sont lues dans un snapshot indépendant. Les dépenses de cette sortie ne sont pas écrites dans cette campagne.

## Matrice des domaines repris

### Apparence, perception et son

| Domaine établi | Raccord effectif dans The Isles | Limite précise |
| --- | --- | --- |
| Apparence équipée et tenues | `islesHunterLoadoutV268` copie l’apparence effective, les deux armes, les deux équipements, l’armure, les améliorations, les réglages, la variante de gantelet et l’usure visuelle déjà possédées. | Aucun objet de catalogue n’est une preuve de possession. Ce passage n’attribue ni tenue ni amélioration. |
| Composition modulaire native | Le chasseur local utilise `createModularHunterCanvasRenderer` ; sa CanvasTexture est placée dans un plan soumis au test de profondeur de la scène. Les compagnons déployés disposent de leur propre apparence et renderer natifs. | Il s’agit de personnages en sprites orientés vers la caméra, pas de volumes anatomiques inspectables sous tous les angles. Les avatars distants gardent leur représentation et protocole antérieurs. |
| Poses et articulations | Repos, course, saut, chute, escalade, visée, extension des lames et pose du bond utilisent le rig partagé. Les pieds du raster ont un ancrage explicite dans le monde. | La circulation des Îles reste celle de son moteur à colonnes ; elle ne reprend pas toutes les trajectoires latérales d’un niveau Hunt. |
| Visage modulaire | Le renderer natif partage les quatre familles faciales, les paupières, le regard, le haut du visage et les quatre mandibules. Les pigments, motifs et marques passent dans la même surface déformée. | Les calibrations anatomiques existantes restent nécessaires. Une tête utilisateur non calibrée conserve son identité sans recevoir des articulations arbitraires. Un biomask opaque ne se déforme pas comme de la peau. |
| Biomask | Retrait/remise, flash manuel, flash automatique à l’activation ou au scan/tir approprié, couleur des lentilles et préférence de réduction/intensité sont raccordés. Le scan est refusé sans masque ou pendant le brouillage. | Les contours sont ceux des modèles effectivement calibrés. Le Feral ouvert n’obtient pas de fausses lentilles. |
| Visions | Cycle normal, thermique, électro et technologie Yautja. La scène utilise les palettes communes par matériau, en conservant la luminance et la texture. Terrain, végétation, eau, neige, lave, métal, technologie, véhicules et êtres vivants fournissent des signatures distinctes. | La couleur peinte ne définit pas la température. Les réponses sont des réglages de gameplay ; elles ne constituent pas une simulation physique de température absolue. |
| Chaleur et corps | La signature distingue vivant, carcasse et temps depuis la mort ; boue et sources chaudes participent à la réponse. Les projectiles et gadgets déclarent leur matériau. | Les valeurs sont relatives. La température n’est pas inférée à partir de la teinte rouge ou bleue d’un sprite. |
| Camouflage | Le chasseur local utilise les quatre profils communs, leurs durées, inversion continue et causes de rupture. La scène est capturée derrière lui dans une texture de rendu ; le shader en réfracte le contenu à travers son alpha. | La capture concerne le rendu local. Le shader 3D reprend les familles de traitement sans prétendre reproduire chaque pixel du composite Canvas latéral. Les anciens avatars distants gardent leur effet antérieur. |
| Voix et SFX | Une instance de `GameAudio` appartient à la scène. Mix de volume, pas, saut, coups, équipements, masque et camouflage sont raccordés. Cliquetis, growl, rugissement et douleur utilisent le canal vocal avec priorité et reçu de temps audio transmis au visage. | Les prises optionnelles ne sont utilisées que si elles existent. Le secours actuel est une synthèse originale provisoire, pas un échantillon de film. |
| Ambiance et cycle de vie | Ambiance selon le milieu, musique selon exploration/combat/boss, arrêt des voix à la pause, à la perte de visibilité et à la destruction ; ressources audio et renderers détruits avec la scène. | Une mesure de durée ou d’arrêt ne vaut pas validation artistique du son. |

### Déplacement, équipement et combat

| Domaine établi | Raccord effectif dans The Isles | Adaptation ou règle conservée |
| --- | --- | --- |
| Déplacement et endurance | Marche, course, saut, escalade, nage et passage dans l’eau restent dans `islesMovementV1`. Les multiplicateurs effectifs d’armure et d’emport sont appliqués à la marche, à la course, à l’escalade et au saut. | Le terrain, les collisions et la hauteur sont ceux des Îles. |
| Bond de chasseur | État partagé du bond : préparation, charge, validation, lancement et réception. Aperçu d’arc et de réception, coût d’endurance, refus de terrain bloqué, hors carte ou humide ; pose commune du rig. | L’impulsion métrique est une adaptation : charge de 0 à 1, vitesse horizontale de 10 à 18 m/s et verticale de 9 à 14 m/s avant pénalités d’emport. Ce ne sont pas des mesures canoniques de PHG. |
| Arsenal | Les 16 identités d’armes du catalogue commun alimentent le même résolveur d’attaque. Seules les armes réellement équipées occupent les deux emplacements de la sortie. | Les améliorations effectives sont copiées ; changer d’arme ne débloque rien. |
| Attaques à distance | Charge, dépense d’énergie/endurance/munitions, récupération, collision du trajet, impact, effet de zone, contrôle du disque, rappel et reprise des armes récupérables utilisent les données d’attaque communes. | Origine, trajectoire et portée sont projetées en mètres ; obstacles et destinataires restent validés par les Îles. |
| Visée | Sélection d’une cible devant le chasseur, portée et ligne de vue réelles, angle du bras/canon et trajectoire vers sa hauteur. | Ce raccord n’est pas une nouvelle caméra de tir libre. |
| Mêlée | Préparation, fenêtre active, récupération, nombre de victimes distinctes et coût d’endurance passent par `huntMeleeCombat`. | Un même passage de lame ne redonne pas des dégâts sans registre de victimes. |
| Défense | Parade, riposte et esquive utilisent les fenêtres du système commun. Les vrais coups entrants passent par la mitigation ; l’esquive ne soigne pas après un impact fatal. | La parade conserve le dégât résiduel prévu par l’adaptateur et consomme sa fenêtre. |
| Techniques | Attaque lourde, frappe aérienne, brise-garde, projection et exécution demandent une arme et un contexte admissibles. Recul, réaction verticale, étourdissement et rebond sont appliqués aux vrais individus. | Les commandes ne fabriquent ni déblocage de carrière ni cible admissible. Les conditions communes d’arme, de victime et d’endurance restent actives. |
| Équipements | Filet, piège, capteur de mouvement et leurre sonore utilisent leurs charges, récupération, portée et durée effectives. Les contraintes, marques et leurres sont raccordés aux populations réelles. | Les deux emplacements sont issus du loadout ; le catalogue complet n’est pas distribué au départ. |
| Ressources | Santé, énergie, endurance, charges de médicomp et capacité de trophées proviennent de l’armure effective. Le canon conserve sa surchauffe et son refroidissement. | Les conditions météorologiques, le froid, la chaleur et les consommations propres à chaque scénario restent actifs. |
| Médicomp | Soin explicite et interruptible, charge consommée à la fin, santé plafonnée. Une aide à un compagnon coûte également une charge réelle de cette sortie. | Les charges sont des ressources de session ; aucun débit de la campagne n’est effectué. |
| Dégâts et Code | Les impacts alimentent les fonctions de dégâts existantes de Free, Reverse et du monde. Désarmement, duel, victimes protégées, mort, honneur, fautes et missions gardent leur propriétaire. | Le raccord d’arsenal ne contourne pas un duel ni un choix narratif pour infliger des dégâts. |

### Terrain, carcasses et conservation

| Domaine établi | Raccord effectif dans The Isles | Garantie et limite |
| --- | --- | --- |
| Wristcomp | Scan et lecture de piste utilisent les coûts/récupérations de `huntWristcomp`, journal borné, relevés visibles et épingle de la position observée. La touche N et le menu appellent la même commande. | Une lecture de l’interface ne scanne pas et ne dépense pas une seconde fois. L’épingle ne suit pas magiquement un contact qui s’est déplacé. |
| Pistes | Les traces viennent de déplacements réellement observés sur un appui compatible ; elles vieillissent et expirent avec les règles communes. | Un spawn immobile ne crée pas une piste ; hauteur et obstacles sont contrôlés au relevé. |
| Boue | Le reducer commun accumule la boue, lave dans l’eau, sèche sous la chaleur et calcule la visibilité thermique. | Le même état est utilisé par le rendu et la détection thermique ; il n’existe pas deux réserves de boue indépendantes. |
| Preuve de carcasse | Identité, état vaincu, santé et présence réelle sont fournis par `islesSessionSubjectsV268`. Chaque nouvelle mort reçoit sa propre identité de travail. | Un vivant revenu ne conserve pas l’ancienne position d’une carcasse. Les boss narratifs sont exclus du terrain, comme dans Hunt, et restent régis par leurs choix/spoils dédiés. |
| Rites | Analyse, marque, préparation, transport, suspension, prélèvements et effacement utilisent `ritesOfHuntV77`. Appui, mains libres, hauteur, portée, obstacles, blessures et disparition d’ancrage peuvent interrompre le geste. | La suspension utilise une coupe verticale temporaire : la coordonnée nord/sud `z` n’est jamais prise pour une hauteur. Les positions des vrais corps et leurs vues sont raccordées. |
| Masse d’une carcasse | Dimensions GLTF réellement chargées et mises à l’échelle, conversion commune et `anatomyBodyMassV112`. Le gabarit excessif reste non portable. | Il s’agit d’une masse de gameplay calculée, pas d’une masse biologique canonique. Pour une faune dont les dimensions manquent, la borne conservatrice de 300 kg empêche le port. |
| Anatomie et intégrité | Chaque impact réel affecte l’intégrité avant sa résolution. Les pièces secondaires sont explicitement définies pour les espèces prises en charge ; qualité et travail suivent le catalogue partagé. | Aucune table universelle de peau/tissu/os n’est inventée pour les humains, synthétiques ou espèces inconnues. Le prélèvement secondaire ne crée pas un second trophée principal. |
| Outils | Le Flaying Tool doit être possédé. Durée de travail selon sa condition, usure uniquement à l’achèvement et effet de l’outil renforcé sont communs. | Un geste interrompu, un sac plein ou un refus n’usent pas l’outil et ne retirent pas la partie anatomique. |
| Témoins et déshonneur | La confirmation garde l’identité exacte du corps. Le reducer produit la pénalité une seule fois ; seuls les témoins vivants, orientés vers le site et ayant une ligne libre reçoivent un reçu d’investigation. | La peur agrégée ne fait pas fuir toute la carte. La dignité d’un civil s’étant armé après provocation est alignée sur la règle d’honneur existante. |
| Emport | Masse, volume, pénalités de mouvement/saut/bruit et limite de dépôt sont communs. Déposer puis reprendre conserve l’identité unique d’une prise. | Les améliorations de `carryingCapacity` ajoutent des emplacements de trophées ; elles n’inventent pas un bonus de kg ou de volume. |
| Repaire | Livraison explicite des prises et affûtage d’un outil acquis, avec proximité réelle du repaire. | Avoir découvert un repaire n’autorise pas ces actions depuis toute la carte. |
| Trophée principal | La commande T continue d’utiliser le système de trophées du scénario, ses corps admissibles, sa capacité et ses récompenses. | Terrain et anatomie secondaire ne distribuent ni honneur positif, ni monnaie, ni nouveau rang. |

### Partenaires, IA et interface

| Domaine établi | Raccord effectif dans The Isles | Limite précise |
| --- | --- | --- |
| Chien de chasse | Chien réellement sélectionné et apte ; règles communes d’aptitude, lien, ordres, rappel, repérage, attaque, blessures et mort. Les variantes résidentes exigent leur contexte de vaisseau. | Aucun chien n’est créé parce qu’un modèle existe. Son état de sortie n’accorde ni lien permanent ni recrutement. |
| Compagnons | Au plus deux partenaires réellement prêts, assignés au vaisseau sélectionné et autorisés à embarquer. Apparence/loadout propres, suivi, maintien de position, attaque, santé, mise à terre et aide. | Les déplacements refusent les murs et les écarts de sol non franchissables ; ils ne téléportent pas automatiquement un partenaire au joueur. |
| Réactions adverses aux partenaires | Les tirs, morsures et pièges existants choisissent une seule cible admissible entre joueur et partenaire, avec portée, hauteur, obstacles et cadence native. Les dommages utilisent les reducers de support. | Un tir ne touche pas à la fois le joueur et son partenaire. Voir le partenaire ne révèle pas automatiquement le chasseur camouflé ; le duel garde sa cible exclusive. |
| Interruption du groupe | Pause et mort/reprise du chasseur gèlent volontairement le groupe et ses dommages, comme Hunt. Monter dans un véhicule n’arrête plus ses partenaires ni leurs blessures. | Les blessures, la mise à terre et la mort des partenaires sont limitées à la session ; elles ne modifient pas le roster ou le chenil de campagne. |
| Clavier et manette | Les raccourcis publiés des Îles restent disponibles ; les modifications volontaires des actions communes dans les réglages sont reprises. Les douze affectations de manette partagées sont lues ; le pavé ajoute bond, vision, masque et flash. | Les commandes propres à la carte, au scénario, au terrain et à l’escouade conservent leurs entrées dédiées. Cela ne promet pas une nouvelle interface universelle de remappage. |
| Accessibilité | Maintien/bascule pour visée et accroche, réglage système de réduction des mouvements et commandes tactiles. | Les valeurs de réglage sont lues ; leur éditeur reste dans les réglages existants. |
| Menus de terrain et de groupe | I ouvre le Wristcomp/terrain ; Q ouvre l’escouade et les techniques. Boutons reliés aux commandes réelles, motif des refus, progression du geste et confirmation explicite du déshonneur. | Ouvrir un menu ne crée pas de corps, de cible ou d’équipement. |
| Pause et photo | Échap, perte de focus/visibilité, dialogue de reprise, suspension des entrées/voix ; photo met la simulation en pause et exporte une capture PNG. | Le retour de photo restaure l’état de pause précédent. Les actions interdites ne restent pas en attente pour partir à la reprise. |

## Métriques et propriétaires propres aux Îles

Les systèmes de Hunt décrivent de nombreuses distances en pixels latéraux. Les adaptateurs utilisent la conversion de gameplay **40 pixels pour un mètre**. Elle s’applique aux portées, vitesses, rayons, corps et contraintes ; elle ne transforme pas les documents de référence de la franchise en données métriques réelles.

Le sol est `x/z`, la verticale est `y`. Les règles de déplacement, la carte à colonnes, l’eau, les obstacles, la caméra isométrique, les repaires et les intérieurs restent ceux des Îles. L’aperçu du bond sonde les mêmes empreintes de terrain que son mouvement. Les shaders de vision sont appliqués aux matériaux et au terrain ; le personnage en Canvas conserve sa transparence avant son intégration dans la profondeur 3D.

| Scénario des Îles | Propriétaire de simulation conservé | Données durables |
| --- | --- | --- |
| Carte de test | Mouvement et scène de test ; utile pour éprouver le matériel sans distribuer de progression. | Aucun profil de campagne écrit. |
| Reverse Hunt | Humains actifs/à terre/morts, extraction, pièces, désarmement, duel, autodestruction, score et issue de partie. | État de partie ; pas de transfert automatique du terrain vers une campagne. |
| Free Hunt / Verdant | Monde et population existants, alerte, contrats, légendaire, repaire, trophées et réputation. | Profil local des Îles, augmenté du dépôt de terrain et de l’usure. |
| Archipel / monde | Population et faune, climat, véhicules, événements, missions, boss, intérieurs, trophées, réputation et salles partagées existantes. | Même profil local des Îles ; fonctions de sauvegarde existantes. |

Les dommages des armes et partenaires passent par ces propriétaires. Les récompenses d’un meurtre, d’une mission ou d’un trophée ne sont pas recalculées une seconde fois par l’adaptateur de terrain ou de support.

## Contrat de sauvegarde

| Données | Provenance / propriétaire | Conservation |
| --- | --- | --- |
| Apparence, loadout, améliorations, réglages, outils et partenaires admissibles | Snapshot indépendant de la sauvegarde de campagne sélectionnée. | Lecture seule pour cette sortie. Les objets imbriqués nécessaires sont copiés. |
| Santé, énergie, endurance, munitions, charges et soins | Équipement de la session Isles. | Consommation dans la sortie ; aucun débit d’inventaire de campagne. |
| Santé, blessures, mise à terre et mort des partenaires | État vivant `islesHunterSupportV268`. | Session seulement ; ni condition durable du chenil, ni blessure du roster, ni reçu d’extraction de campagne. |
| Honneur, réputation, fautes, missions et trophées des Îles | Reducers et profil Isles antérieurs. | Persistance existante du mode, avec ses propres migrations. |
| Dépôt anatomique livré et condition de l’outil | Champ additionnel `IslesProfileV1.fieldcraftV268`. | Version, compteur de sortie, condition et pièces brutes réellement livrées ; normalisation, déduplication et vérification du catalogue. |
| Corps, opérations inachevées, prises au sol, pistes et observations | État vivant du terrain. | Liés à la sortie ; pas de restauration sur une population reconstruite. Cette limite est affichée dans le menu. |
| Voix, horloge faciale, flash et transition de camouflage | État transitoire et reçus audio. | Jamais sérialisés. Les seules préférences d’effets durables viennent de l’apparence. |

Le dépôt local ne conserve pas une pièce par simple prélèvement : il faut la livrer. Le menu explique la différence entre stock livré et prises laissées sur le terrain. L’atelier payant de conservation, la monnaie, les marques de clan et les travaux de campagne ne sont pas invoqués depuis ce dépôt.

## Limites restantes à ne pas masquer

1. **Rendu volumique et réseau :** le chasseur local et ses partenaires utilisent des billboards natifs en profondeur. Il n’existe pas de nouvelle modélisation 3D complète des membres ni de nouveau protocole transmettant toutes ces apparences aux chasseurs distants. Leurs avatars et messages gardent le comportement antérieur.
2. **Blessures détaillées :** santé, défense, soin et blessures des partenaires sont raccordés. Cela n’établit pas une reprise intégrale d’un système de blessures du joueur par membre ou d’une carrière médicale persistante.
3. **Progression de campagne :** les techniques communes effectivement raccordées et l’équipement possédé sont disponibles selon leurs conditions. Recrutement, résidence, extraction, commerce, atelier, carrière, monnaies et déblocages gardent leurs écrans et propriétaires de campagne ; aucune imitation locale de cette économie n’est ajoutée.
4. **Corps spéciaux :** les boss narratifs restent hors rites/anatomie ; leurs choix et spoils existants sont conservés. Une espèce sans table anatomique ne reçoit pas des pièces génériques. La masse calculée des modèles reste une règle de jeu.
5. **Partenaires :** les blessures et décès de cette chasse ne sont pas réinjectés dans la campagne. Leur présence dans la scène n’établit pas une synchronisation réseau complète de leur état.
6. **Fidélité artistique :** les figures natives, lentilles et familles de camouflage sont calibrées dans les limites documentées. Les réglages et la synthèse vocale provisoire ne sont pas une certification 1:1 des films ou de PHG. La comparaison de plans précis et l’écoute artistique restent distinctes des tests techniques.

Ces limites délimitent le raccord livré ; elles ne doivent pas être remplacées par une annonce « tous les systèmes du jeu sont désormais identiques ».

## Validation et preuves

### Règles et régressions

Le contrôle consolidé du parent compte **638 tests réussis**. À l’intérieur de cette exécution, les suites propres aux Îles représentent **394 tests uniques : 295 historiques et 99 nouveaux**. Ces nombres ne doivent pas être additionnés entre eux.

| Nouvelles suites des Îles | Nombre |
| --- | ---: |
| Parité équipement, vision, entrées et raccords | 39 |
| Terrain et persistance | 18 |
| Support et techniques | 25 |
| Ciblage réel des compagnons dans le monde | 3 |
| Menaces envers les compagnons dans Free/Reverse | 14 |
| **Total nouveau** | **99** |

Sortie consolidée : `production/restoration-20261208/checks/node-tests.txt`. La suite autonome de terrain et de ses dépendances communes comporte aussi 109 tests ; elle recoupe les comptages ci-dessus et n’est pas un supplément de 109 tests uniques des Îles. Son rapport avec empreintes est `production/facial-performance-20261208/review/fieldcraft-node-verification.json`.

Le contrôle TypeScript strict final a réussi : **64 fichiers modifiés et fixtures, 2 558 dépendances, aucun diagnostic, sources inchangées pendant le contrôle**. Le seul défaut de typage restant concernait le fixture visage : les champs nuls de `PieceColorsV146` ont été explicités, sans changement de production. Les empreintes de production et des tests Node étant identiques, le passage de 638 tests reste applicable ; la recette navigateur visage a également réussi ses dix scénarios sur son nouveau fixture.

### Recette navigateur

La recette de référence utilise la vraie scène, le renderer natif partagé, les modèles et les ressources audio vérifiés. Les sources lues, le bundle exécuté et les ressources servies doivent être identifiés par leurs empreintes ; une modification ultérieure n’est pas automatiquement couverte par un ancien rapport.

Rapport final d’intégration : `production/restoration-20261208/isles/verification.json` : **22 contrôles réussis**, 16 captures et un export photo PNG réellement téléchargé. Aucune erreur JavaScript, aucun avertissement et aucun échec HTTP, natif ou audio n’ont été relevés. Les tentatives précédentes restent dans le même dossier.

Le bundle exécuté est `cf10afd944fd5e964a8f8850303ab0abdc24616d0e820bb3bf09c41625f2f804`, avec 683 sources esbuild empreintées, 95 ressources `/game` et 26 ressources audio vérifiées. La recette couvre les contrôles clavier et tactiles, les quatre visions, le masque, l’horloge vocale, la réfraction, le bond et sa consommation, la pause, la perte de focus, la photo, de vrais impacts de mêlée et de plasma, les équipements, la fermeture de scène, les partenaires admis, le Wristcomp, un prélèvement réel et sa livraison/reprise de profil.

Deux observations concrètes complètent les assertions : un vrai tir de PNJ fait passer Ka’rhek de 100 à 89 PV ; le bouton d’aide le ramène à 100 et consomme un médicomp, de 2 à 1. Le vrai archipel s’ouvre avec 49 zones chargées, le chasseur, deux partenaires sans ressource native manquante et le chien prêt. Les captures de l’escouade, des commandes thermiques mobiles et du terrain dans l’archipel ont été relues par le propriétaire de la scène.

La recette visage séparée, ses planches de lentilles, son test de maillage et son WAV sont décrits dans `docs/YAUTJA_FACE_STEALTH_AUDIO_20261208.md`. Elle ne remplace pas la vérification des boutons, victimes, ressources et dégâts dans la scène Isles.

## Documents liés

- `docs/ISLES_HUNTER_SUPPORT_20261208.md` : partenaires admis, ordres, techniques, menaces réelles et état de session.
- `docs/ISLES_FIELDCRAFT_20261208.md` : contrat des sujets, rites, témoins, masse, dépôt et sauvegarde.
- `docs/YAUTJA_FACE_STEALTH_AUDIO_20261208.md` : calibrations, rendu facial, optique, camouflage, voix et limites de fidélité.
- `app/game/isles/islesHunterLoadoutV268.ts` : snapshot et droits réellement copiés.
- `app/game/isles/islesEquipmentV268.ts` et `islesHunterSupportV268.ts` : équipement, partenaires et techniques.
- `app/game/isles/islesSessionSubjectsV268.ts` et `islesCompanionTargetV268.ts` : identité des vraies populations et choix d’un destinataire de coup.
- `app/game/isles/islesVisionV268.ts`, `islesLeapV268.ts` et `islesInputV268.ts` : palettes, géométrie du bond et entrées communes.

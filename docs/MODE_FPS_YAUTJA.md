# Bible de la présentation FPS yautja

Mise à jour du 27 décembre 2026 sur la branche de la PR #495, révision `47193ff9`. Voir le [guide des cinq ajouts](#27-du-geste-à-la-mémoire) et ses [aperçus en jeu](../production/fps-chasses-20261227/README.md). La [livraison du 10 décembre](gameplay/fps-native-20261210.md) documente la première version.

## 1. Intention et périmètre

Ajouter la chasse subjective aux façons de jouer déjà présentes : se déplacer, observer ou combattre depuis le biomask et voir ses propres mains, ses armes et leurs gestes. Le poste fixe permet de tenir une position pendant que les adversaires agissent dans le même monde. Le joueur conserve ses campagnes, ses actions de clan et ses vues habituelles.

La demande prend pour inspiration le gameplay d'Alien Hive Wars. Aucun code de son éventuel mode Contact n'est établi comme dépendance de cette livraison. Les règles ci-dessous appartiennent à La Longue Chasse ; elles ne certifient pas une reproduction de cet autre jeu.

Deux hôtes ont des géométries différentes. Les réunir sous le mot FPS ne transforme pas leurs niveaux ni leurs contrats de sauvegarde :

| Hôte | Vue conservée | Présentation subjective ajoutée | Simulation propriétaire |
| --- | --- | --- | --- |
| Chasse native de campagne | Vue classique de la chasse | Passage en perspective 2,5D, mobile ou poste fixe | Le même `HuntCanvas`, son `stepGame`, ses objectifs, son arsenal et ses checkpoints |
| Action héroïque native des clans | Vue classique du même moteur | Les mêmes deux options de présentation | Le wrapper de clan et son checkpoint natif |
| Les Îles | Vues isométriques existantes | Véritable caméra perspective dans le terrain 3D, mobile ou poste fixe | Le même acteur, la physique, les missions et les ressources des Îles |

Le passage natif utilise sa longueur X et sa hauteur Y réelles. Il n'ajoute pas un déplacement latéral dans un troisième axe. Les Îles disposent déjà d'un monde X/Y/Z : leur vue subjective permet de se déplacer sur son plan horizontal et de regarder en yaw/pitch. Aucun de ces choix ne remplace la vue précédente.

## 2. Contrat additif

Le changement de vue modifie la présentation et la façon de fournir une visée. Il ne crée ni une seconde mission ni un second personnage. Un ennemi blessé reste blessé ; une munition tirée reste consommée ; les délais, collisions, conditions de sortie et restrictions continuent d'appartenir à la simulation native.

Les règles impératives sont les suivantes :

- Ne pas téléporter, recentrer ou soigner l'acteur lors d'un changement de vue.
- Ne pas réinitialiser une vague, un projectile, une charge, une surchauffe ou un objectif en changeant de caméra.
- Ne pas donner un équipement parce qu'un dessin de gantelet ou un profil de masque le suggère.
- Ne pas attribuer automatiquement rang, honneur, trophée, conquête ou récompense pour avoir choisi le FPS.
- Conserver les portes, exclusions de réseau, transitions et règles de reprise de chaque hôte.
- Permettre le retour à la vue habituelle sans convertir la sauvegarde.

Les choix de caméra et le zoom sont transitoires. Une reprise ne doit pas nécessiter un nouveau format de sauvegarde FPS. Les profils et ressources des Îles restent ceux de ce mode ; leur présence ne constitue pas un transfert vers l'inventaire de campagne.

## 3. Accès dans le jeu

### Chasses de campagne et actions héroïques de clan

`GameClient` monte `HuntCanvas` pour la campagne. `ClanWarHeroActionV116` monte le même composant sous le nom local `NativeHunt`. Le choix de présentation se fait dans la pause : classique, FPS mobile ou poste d'affût. La reprise conserve les validations du checkpoint de l'hôte ; l'initialisation de la chasse remet la présentation classique.

Ce raccord concerne les hôtes qui utilisent réellement `HuntCanvas`, dans un **couloir authored compatible**. L'admission refuse les géométries non cartographiées : eau, primitives et portes spéciales, compartiments de vaisseau, sections montées, boss aériens ou nageurs et certains volumes d'exploration ou de rencontre. Un motif est affiché et la vue classique reste disponible. Cinder (`volcano-bad-blood`) reçoit une exception ciblée après portage de ses dispositifs et retours du boss ; elle ne débloque pas les autres expansions. Le choix de vue n'ajoute pas, à lui seul, de nouveaux ordres de clan ni de nouvelles rencontres écrites dans les campagnes.

### Les Îles

Le sélecteur de point de vue conserve l'isométrique et propose FPS mobile et poste d'affût. Le mode en réseau refuse le poste fixe. Les boutons de regard et de déplacement restent des moyens d'entrée accessibles ; la présentation ne doit pas imposer une capture de souris pour accéder à la mission.

Le zoom du biomask propose ×1, ×2 et ×4. Il resserre la projection sans déplacer l'acteur ni faire pivoter le tir vers une cible voisine. Retirer le masque ramène le zoom à ×1. Le HUD et le réticule doivent suivre la même optique que le rayon de visée.

## 4. FPS mobile

Dans la chasse native, le déplacement reste celui du passage : avancer, reculer, sauter ou utiliser les capacités permises par la mission. La profondeur projetée correspond à l'axe du passage. Les ennemis conservent leurs positions et leurs peintres natifs ; ce ne sont pas de nouveaux adversaires générés pour un mini-jeu.

Dans les Îles, les intentions de marche sont calculées par rapport à la direction du regard sur le plan du sol. Lever la tête ne fait pas voler le personnage. Le rayon de la caméra vise une cible ou le premier obstacle opaque ; aucun voisin du réticule ne doit être sélectionné par attraction automatique. Les impacts restent vérifiés par le système d'équipement et le terrain.

Le recul visuel, le balancement et les gestes d'arme doivent provenir des événements ou états réels. Ils reviennent au repos et ne déplacent pas le corps physique. Les retours visuels ne remplacent jamais une collision, une consommation ou une réussite d'objectif.

## 5. Poste d'affût fixe

Le poste est une position tenue par le chasseur, pas un verrou qui annule la physique. Les ennemis continuent leur simulation ; ils n'avancent vers le joueur que si leur comportement et leur mission le prévoient. Choisir le poste ne déclenche pas automatiquement un assaut.

| Règle | Chasse native | Les Îles |
| --- | --- | --- |
| Admission | Vivant, au sol, immobile, hors escalade, balancement et transition | Au sol, immobile, hors eau, escalade, transport, indisponibilité et salle en réseau |
| Caméra | Position et orientation du passage tenues ; demi-tour interdit au poste | Position, yaw et pitch de caméra ancrés à l'entrée |
| Visée | Réticule dans le passage ; retour aux coordonnées natives | Visée indépendante bornée dans l'optique du poste ; caméra immobile |
| Mouvement volontaire | Intentions de translation/saut/bond supprimées | Intentions de marche et de saut/bond supprimées |
| Mouvement subi ou transition | Déplacement ou réorientation native imposée libèrent le poste vers mobile | Libère le poste vers mobile, y compris déplacement réel, esquive, eau, escalade, transport, changement de lieu ou réseau |
| Correction de position | Aucune restauration de coordonnées | Aucune restauration de coordonnées |

Les seuils d'admission et de libération sont des paramètres du jeu, pas des mesures de la franchise. Le poste ne donne ni invulnérabilité ni tir automatique. Les fins de mission restent natives : extraction, interaction, objectif ou défaite selon le scénario.

## 6. Armes, outils et états

L'inventaire doit être lu à trois niveaux distincts : une famille jouable, une identité de modèle produite et un comportement effectivement raccordé à l'hôte. Un nouveau dessin ou nom de film n'établit pas une nouvelle mécanique.

Le contrat actuel comporte **21 identifiants `WeaponId`** : lames de poignet, combistick, canon plasma, disque, arc, arme d'hast, épée, arme lourde de mêlée, fusil, fusil énergétique, canon de poignet, lance-harpon, shuriken, crochet, grappin, fouet, gantelet, drone de reconnaissance, mine laser, bouclier de poignet et bras articulé. Le catalogue les sépare en **20 armes équipables dans `WEAPONS` et une mine préparée, non équipable et sans artwork, dans `PREPARED_WEAPONS`**. Les **six `GearId`** sont filet, détecteur de mouvement, leurre audio, piège, seringue de traces de Wolf et nettoyeur de Wolf. L'outil de dépeçage permanent est un `FieldToolId`, distinct des deux emplacements d'accessoires chargés.

Le registre produit contient **235 modèles d'arsenal** et le patrimoine visuel comprend **63 kits**. Ces quantités décrivent un inventaire de modèles et de présentations ; elles ne signifient ni 235 mécaniques différentes ni 63 incarnations filmiques certifiées. L'API du premier plan reçoit un **`WeaponId`** et son éventuel modèle d'arme : elle ne promet pas un viewmodel pour chaque `GearId` du catalogue. Les accessoires gardent leurs dispositifs et effets dans le monde, dans la mesure du portage de l'hôte. Les champs de provenance, d'attache, d'état et de source de chaque entrée font foi.

| Domaine | Chasse native en FPS | Îles en FPS | Limite à conserver |
| --- | --- | --- | --- |
| Acquisition et sélection | Inventaire et sélection natifs conservés | Paquetage et état propres aux Îles | Aucune attribution depuis le profil cosmétique |
| Statistiques | Résolution native, améliorations et règles de mission | Résolution native partagée pour les modèles raccordés | L'équilibrage reste une adaptation de jeu |
| Mêlée et projectiles | Les mêmes requêtes et impacts que dans la chasse classique | Requêtes de mêlée et projectiles dans le terrain 3D | Un sprite visible n'est pas une collision réussie |
| Modèles produits | Source visuelle et attache du modèle sélectionné | Profil mécanique résolu et art du modèle sélectionné | Pas de promesse de tous les pouvoirs d'une œuvre |
| Déploiement, charge, magasin, chaleur | États natifs conservés | Mécanismes partagés raccordés sur les sessions explicitement compatibles | Les sessions sans option conservent le chemin antérieur |
| Guidage et sonique | Règles natives de l'arme | Guidage raccordé aux coordonnées 3D ; cône sonique spatial | Aucun verrouillage traversant un obstacle |
| Saignement/poison, drones, boucliers, réseaux | Les systèmes natifs gardent leur portée propre | Portage complet non établi par cette livraison | Ne pas déduire leur présence du catalogue |

L'option de profils de modèles des Îles est explicite. Son absence doit conserver le comportement antérieur, y compris la forme d'état et les attaques. Les magasins, réserves, déploiements, surchauffes et consommations ne doivent pas être remis à zéro par le changement de vue. Les lancers et retours doivent rester rattachés à leurs véritables projectiles et stocks.

Le rendu d'arme et sa source artistique utilisent la même projection. Les attaches sont distinguées : prise en main, poignet, épaule, bouclier ou bras articulé. Un canon d'épaule n'est pas dessiné comme un pistolet tenu ; un fourreau n'est pas une lame déployée. Le point de sortie inscrit dans le registre est une mesure du bitmap source, pas une dimension canonique.

Dans la chasse native, le clic principal FPS est routé selon le véritable type d'attaque projectile ou hybride, et non le seul indicateur de tir principal. Les mains suivent le swing natif effectivement engagé ; les images d'armes de secours sont aussi préchargées. Ce raccord ne modifie ni les statistiques ni les conditions d'impact.

## 7. Mains, avant-bras et poignets

Le premier plan expose les mains et les avant-bras du joueur. Les trois familles d'étude sont classique, AVP et Feral. La résolution actuelle utilise la morphologie Feral, puis le style d'armure AVP, sinon l'étude classique. Ce choix décrit l'apparence ; il ne donne pas les équipements associés aux personnages des films.

Trois atlas originaux de 1 024 × 1 536 pixels fournissent quatre poses par côté et par famille, soit **24 poses statiques** : prise, ouverte, poing et pince. Il ne s'agit pas de 24 animations. Les métadonnées conservent les crops, poignets, sorties de bras, prises et recouvrements de doigts. Les bras de base ne contiennent pas de boîtier de lames à deux rails mesurés : il ne faut pas leur attribuer les anciennes métadonnées d'un autre lot.

Leur statut demeure `generated-unvalidated` et leur représentation `original-study-not-certified-1to1`. Une livraison technique, un test d'alpha ou un recadrage correct ne constituent pas une validation anatomique et artistique humaine de toutes les prises.

Les exigences de direction artistique sont concrètes :

- Avant-bras entrant hors champ, jonction peau/manchette continue et mains proportionnées à la poignée.
- Pouce opposé aux doigts, poing fermé pour la frappe, pince compatible avec la corde ; aucune poignée traversant la paume.
- Gantelets asymétriques et appareils attachés au côté prévu par le modèle, sans universaliser Wolf, Scar ou Feral.
- Lames dans l'axe de leur boîtier et sorties propres à la référence retenue ; nombre, longueur et matière ne sont pas universels.
- Arme de lancer absente de la main lorsque son état natif indique qu'elle est en vol ou perdue ; aucune réapparition cosmétique qui contredise le stock.
- Revue au repos et pendant les gestes, au bureau et en portrait. Un cadrage correct au repos ne qualifie pas la garde, le soin ou la traction d'arc.

Ces exigences forment la recette artistique à réaliser. Elles ne sont pas une attestation que chaque association parmi les modèles produits a déjà été inspectée.

## 8. Biomask, visions, tri-laser et HUD

La vue doit rester lisible comme une vision subjective. Un cadre noir universel en forme de lunettes n'est pas une preuve de fidélité au cinéma. Les masques, couleurs et tracés doivent être attribués à une référence identifiable, puis comparés à ses plans ; les informations de confort du jeu doivent être signalées comme telles.

Le HUD contextuel partagé est raccordé à la chasse native et aux Îles. Il propose trois styles d'adaptation originale, classique, AVP et Feral, résolus à partir des identités natives de biomask. Les données fournies par l'hôte sont réelles : vitalité, énergie, endurance, arme et stock, charge, chaleur, camouflage, vision, zoom et distance seulement si la source confirme une acquisition. Masque retiré : aucun HUD de biomask. Brouillage : alerte seule.

Les glyphes sont abstraits, sans traduction canonique. Aucun scanner physiologique n'est ajouté. La partie haute reçoit les informations, la partie basse reste libre hors petit réticule ; les Îles réservent en plus un retrait supérieur de 120 pixels CSS pour leur interface. Cette mise en page est un choix de jeu, pas une mesure de film. Les profils filmiques complets restent un chantier : ces trois styles ne sont ni neuf répliques ni une interface reproduite à l'identique.

Les règles de conception à conserver sont les suivantes :

| Fonction | Donnée autorisée | Interdiction ou condition |
| --- | --- | --- |
| Réticule | Visée fournie au véritable tir ou à la véritable interaction | Ne pas donner un impact à partir du seul dessin du viseur |
| Tri-laser activable | État du laser et point d'impact accessibles dans l'hôte | Ne pas le confondre avec un droit de verrouillage ; rendu complet à prouver par hôte |
| Vision | Vision équipée et autorisée par la mission | Aucun capteur gagné par simple changement de profil HUD |
| Zoom | Projection du biomask et rayon cohérent | Pas de déplacement, de dégâts accrus ou d'acquisition automatique induits |
| Cible/analyse | Contact visible, ligne de vue, identifiant et état réellement disponibles | Pas de pouls, température, diagnostic ou intention inventés |
| Camouflage | État, énergie et restrictions de la simulation | Pas d'invisibilité absolue ajoutée par un effet d'écran |
| Ressources | Santé, énergie, réserves et délais de l'hôte | Pas de faux affichage médical présenté comme canonique |
| Mémoire | Trace datée ou contexte historique explicitement reconstitué | Une ancienne image n'indique pas la position actuelle d'un être vivant |

Les modes de vision spécialisés doivent traiter les espèces par leurs traits et les règles réelles de visibilité, pas par une couleur universelle appliquée à tous les organismes. Toute future lecture xénomorphe doit être justifiée par sa référence AVP, ses conditions de visibilité et sa recette de contraste ; elle ne confère pas un diagnostic complet.

## 9. Ennemis et rencontres

Les adversaires proviennent des catalogues et scènes de l'hôte : humains armés, Yautja hostiles, créatures et xénomorphes seulement là où leur présence est établie. Une identité de collection, un trophée, une image de masque ou un compagnon allié ne devient pas automatiquement un ennemi.

Les attaques, délais, alertes, morts et résistances restent natifs. La caméra ne doit ni remettre un boss à zéro ni convertir toute créature en assaillant de contact. Un tireur doit conserver ses lignes de tir ; une bête doit conserver son déplacement ; un neutre doit rester identifiable comme neutre. Un masque ne produit pas un jugement moral automatique.

Dans le passage 2,5D, les acteurs projetés gardent leurs peintres natifs. Cela conserve leur art et leurs états ; cela ne fabrique pas une face arrière ou un modèle volumétrique absent de la source. Dans les Îles, les ennemis restent ceux de la scène et de sa simulation 3D. Aucune nouvelle population de 235 ennemis ne découle des 235 modèles d'arsenal.

Les indices lisibles doivent précéder la conséquence : préparation d'une frappe, attaque à distance, trajet d'un projectile, charge ou repli. La lisibilité ne doit pas révéler derrière un mur une cible que la simulation ne permet pas de détecter.

## 10. Décor, niveaux et couverture

Le décor doit expliquer le terrain jouable : appuis, obstacles, profondeur, chemins de retour et interactions. Les plans lointains et effets d'atmosphère peuvent enrichir l'image ; ils n'ajoutent pas de collisions. Un élément opaque qui bloque un tir doit être représenté ou son absence doit être reconnue comme une limite de la présentation.

Les Îles gardent leur véritable terrain et leurs obstacles dans la caméra perspective. La chasse native projette les plateformes, acteurs, projectiles et marqueurs du passage, ainsi que les props/sites authored et PNJ neutres compatibles depuis leurs vrais peintres et états : site achevé, temps tenu et activation conditionnelle. Convois et points de tenue utilisent l'état réel d'escorte. Couverts, dangers, prises d'escalade et consoles de purge partagent leurs sources natives.

Les dispositifs inspectés sont également représentés : pièges, leurres, capteurs, mines et liens réels, scouts et observations temporaires datées, traces/odeurs sous scan, sacs déposés et transport d'extraction. Leur présence graphique ne change pas leur fonction ni leur propriétaire dans la simulation.

Cette couverture reste celle du couloir authored compatible. Les volumes complexes non cartographiés sont refusés à l'entrée et gardent leur représentation classique : eau, primitives spéciales, compartiments, montures, boss aériens ou nageurs et volumes propres à certaines rencontres. Par exemple, `AME-P-M01` sans géométrie spéciale reste admissible ; `AME-P-M03` avec eau et `AME-P-M05` avec mécanismes de portes sont refusées. Une recette finale doit vérifier le motif et la disponibilité de la vue classique ; aucun parcours FPS universel n'est annoncé.

Le portage Cinder représente séparément ses quatre dispositifs par leurs peintres, positions et états natifs, avec ligne de vue : module thermique, verrou thermique, retour conditionné par la protection acide et cache/trophée. Le trophée reste absent avant la découverte réelle de son caveau. Portes, trappe, pont, dangers et chaîne utilisent les plateformes et prises natives. Impulsion du sanctuaire, verrou énergétique, phase de duel et compte à rebours de purge restent lisibles ; les annonces natives de rupture du duel ne sont pas cachées dans le volet de commandes. Les conditions d'interaction et les conséquences restent celles de la mission.

Chaque future rencontre écrite doit choisir un lieu justifié dans la mission, une silhouette de terrain propre, une entrée et un retour. Éviter la répétition d'un même couloir ou d'une balise placée à distance fixe de chaque insertion. Les vues restent disponibles dans les hôtes compatibles ; cela ne dispense pas de concevoir les lieux des objectifs.

## 11. Portfolio de scénarios : existant et suite de conception

Le tableau distingue des systèmes déjà présents dans le jeu et les rencontres FPS qu'il reste à écrire ou à qualifier. Les propositions ne sont pas des missions livrées.

| Famille | Appui existant dans ce checkout | Rencontre à concevoir et vue adaptée | État FPS établi |
| --- | --- | --- | --- |
| Escorte de convoi | `AME-P-M04` et `AME-P-M06`, progression, menaces et intégrité natives | Accompagner un transport dans un secteur à couverts successifs ; mobile. Poste possible à un point de défense explicite | Convoi et tenue projetés depuis leurs peintres/états ; accès soumis à la géométrie de la mission, parcours final à qualifier |
| Observation | Objectifs authored `scan`, `reach`, `hold`, `interact` avec conditions réelles | Relever une patrouille depuis un affût sans déclencher le combat ; poste ou mobile | Sites/props/neutres compatibles projetés ; parcours à qualifier |
| Survie à une horde | Vagues et groupes hostiles natifs | Défendre une sortie pendant une durée ou un budget fini, puis rejoindre une véritable issue ; poste pour la défense, mobile pour le repli | Aucun nouveau scénario authored « horde FPS » établi |
| Duel | Champion de `AME-A-M08`, activation après observation du cercle ; boss natif de `AME-P-M05` | Défi accepté par deux individus, terrain et armes annoncés ; mobile ou poste seulement si le scénario le justifie | Adversaire et règles natifs conservés ; props compatibles projetés, `AME-P-M05` refusée pour sa géométrie spéciale ; parcours à qualifier |
| Chasse et pistage | Ennemis, traces, objectifs et restrictions des missions natives | Lire des indices, identifier la bonne proie puis choisir l'approche ; mobile | Pas de nouveau contrat FPS de pistage déclaré livré |
| Passage et choix d'approche | Plateformes, hauteurs, portes et mécanismes authored, dont trois niveaux dans `AME-P-M05` | Traverser par une route couverte ou exposée avec obstacles physiques distincts ; mobile | Passage et couverts compatibles projetés ; portes/primitives complexes refusées, route complète à qualifier |
| Mémoire sensorielle | Dix missions ancestrales Amengi avec `extractionMode:"memory"` et restrictions natives | Distinguer une mission historique jouée d'une lecture enregistrée immuable ; lecture fixe seulement si un vrai format de trace est ajouté | Missions mémoire existantes ; ni nouveau replay de biomask ni rendu historique FPS complet attestés |
| Rituel et préparation | Rituel natif ; libellé, jauge et erreurs transmis au FPS | Accomplir le geste natif au lieu prévu. Une chauffe des lames nécessiterait une règle séparée et une source explicite | Affichage du rituel raccordé ; accomplissement navigateur à qualifier ; aucune chauffe nouvelle annoncée |

Le convoi ne livre pas sa cargaison à cause du seul changement de vue. Une observation ne donne du renseignement que selon l'objectif et son propriétaire natifs. Une survie n'exige pas nécessairement d'éliminer toute vie présente. Un duel n'accorde pas automatiquement un rang. Une mémoire ne consomme ni ne rapporte des objets contemporains si le contrat historique l'interdit.

## 12. Fiche narrative obligatoire des futures rencontres

Toute nouvelle rencontre doit remplir la [fiche culturelle](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md). L'univers cinématographique, les jeux ou BD sous licence et les créations de campagne doivent rester identifiables. Un personnage peut appliquer, contester ou instrumentaliser un code ; il ne représente pas nécessairement tous les Yautja.

Exemple de fiche de conception pour une observation, **non ajoutée comme mission par ce document** :

| Champ | Décision de conception |
| --- | --- |
| Référence | Perception par biomask comme référence de franchise ; lieu, individu et objectif originaux de campagne |
| Point de vue | Un chasseur voit un passage depuis son propre affût ; il ignore ce qui se trouve hors de ses capteurs |
| Pratique et individu | Son clan demande un relevé avant une interception ; ce chasseur peut privilégier la discrétion |
| Geste lisible | Examiner l'itinéraire, tenir le relevé, interrompre en cas d'obstacle ou d'alerte ; l'information provient d'une action réelle |
| Conséquence | Rapport borné à l'observation réussie, selon la mission native ; aucune récompense de rang créée par le FPS |

Les scènes de convoi, duel, mémoire et rituel doivent préciser de la même façon les personnes concernées, ce qui est connu, le geste requis, les restrictions et le résultat. Les chants, clics et communications doivent avoir un émetteur, un canal et un destinataire ; une voix enregistrée n'est pas un ordre actuel.

## 13. Fidélité et provenance

Le périmètre documentaire conserve les films et les sources de jeux/BD sous licence identifiables dans les registres. Le [chapitre culturel](campagne/culture-yautja/README.md) fournit la hiérarchie des références. Les entrées de `producedArsenal` portent leurs liens et leurs références ; elles ne rendent pas automatiquement officiel le dessin produit pour le jeu.

| Niveau | Ce qui peut être affirmé | Preuve nécessaire |
| --- | --- | --- |
| Référence attestée | Un appareil, un geste ou un aspect est visible dans une œuvre ou une source de production identifiée | Œuvre/version et plan, image ou texte consultable |
| Adaptation documentée | Le jeu reprend cette famille avec ses propres valeurs, poses ou contraintes | Source du modèle, contrat mécanique et écarts déclarés |
| Réalisation technique | Le code, l'asset et les raccords existent dans la branche | Chemins et lecture source, puis contrôles adaptés |
| Comportement vérifié | Une entrée produit le bon changement d'état et le bon résultat | Test de comportement ou parcours réel identifié |
| Revue artistique | Les formes, attaches et gestes observés sont acceptés sur des vues précises | Comparaison visuelle conservée et périmètre annoncé |
| Fidélité 1:1 | Correspondance démontrée pour une référence et une vue définies | Comparaisons directes suffisantes ; statut non établi pour cette livraison |

La provenance doit distinguer film final, concept de production, jeu sous licence, BD, produit dérivé, reconstruction originale et source secondaire. Une silhouette d'accessoire de collection ne doit pas imposer à tous les personnages un nombre de lames ou une anatomie. Les familles Feral, AVP, classiques et les modèles issus des jeux gardent leurs propres sources.

## 14. Sauvegardes, temps et propriété des résultats

La simulation continue d'appartenir à l'hôte. La pause suspend ce qu'elle suspend déjà ; la caméra n'ajoute pas une deuxième horloge de combat. Changer de vue ne doit pas rejouer une consommation, un son d'attaque, un trophée ou une récompense.

La campagne conserve son inventaire et ses checkpoints. L'action héroïque de clan conserve son enveloppe et ses contrôles de reprise. Les Îles conservent leurs états et profils séparés. Le poste doit être abandonné lorsqu'une transition native l'exige, sans modifier la destination ni reconstituer artificiellement l'ancienne position.

Le contrat de compatibilité doit inclure les sessions anciennes sans option de modèles : forme d'état, attaques, réserves et événements conservés. Une vérification déterministe sur une longue séquence peut contrôler cette propriété ; elle ne remplace pas un parcours utilisateur de reprise.

## 15. Matrice de livraison du 10 décembre

| Élément | État de réalisation | État de preuve à cette édition |
| --- | --- | --- |
| Sélection classique / FPS natif mobile / poste | Implémentée dans `HuntCanvas` et ses hôtes natifs compatibles | Campagne : huit contrôles / onze PNG ; clan : huit contrôles / onze PNG avec vraie reprise de checkpoint ; essai refusé antérieur conservé |
| FPS natif sans simulation séparée | Implémenté, passage X/Y en perspective | Recettes des hôtes réels sous fixtures explicites ; ne constitue pas de la 3D libre |
| FPS 3D mobile / poste des Îles | Implémenté dans la caméra et les contrôles des Îles | Gel courant : 25 contrôles techniques et 14 captures, revue visuelle distincte |
| Poste sans restauration physique | Implémenté dans les deux hôtes | Blocage des intentions/retour de vue observés ; libération native sous impulsion vérifiée par moteur, libération Îles par esquive observée au navigateur |
| Optique ×1/×2/×4 des Îles | Implémentée, masque requis | Source et sélection de régressions ; ne pas déduire une recette exhaustive de l'optique du seul bilan des Îles |
| Profils mécaniques de modèles dans les Îles | Implémentation optionnelle | Sélection élargie courante : 274 cas, 273 réussites, un échec textuel ; périmètre et écarts dans la note datée |
| Mains et armes au premier plan | Raccord présent, 3 atlas / 24 poses | Art `generated-unvalidated` ; pas de certification 1:1 |
| HUD contextuel commun | Implémenté, trois styles d'adaptation originale | Tests purs et raccords exercés dans les recettes ; pas de répliques filmiques ni d'analyse physiologique |
| HUD filmiques complets | Prévu | Comparaisons et profils dédiés à produire |
| Couloir authored compatible en FPS natif | Props/sites/neutres, convoi, dispositifs et sources opérationnelles raccordés | Contrôles source/moteur et recettes d'accès/actions/reprise ; pas de mission complète de chaque scénario qualifiée |
| Exception Cinder | Quatre dispositifs et retours du boss natifs raccordés, ligne de vue et découverte conservées | Seize tests natifs ciblés et parcours UI clan réussis ; pas de victoire de boss ni de mission complète revendiquée |
| Géométries natives complexes | Refus explicite avec motif ; classique conservée | Cas d'admission à vérifier ; représentation FPS complète hors périmètre |
| Nouvelles rencontres des huit familles | Portfolio de conception | Ne pas les compter comme missions écrites ou jouées |

## 16. Recette et suite prioritaire

La [note de livraison](gameplay/fps-native-20261210.md) porte le bilan final et les preuves. Cinder et l'ajustement d'échelle du premier plan sont réalisés. La sélection élargie de 23 fichiers compte **274 cas, 273 réussites et un échec historique d'attente textuelle** ; elle n'est pas entièrement verte. Build, types et lint passent sur le gel. Les recettes des Îles (25 contrôles, 14 PNG), de campagne native (huit contrôles, onze PNG) et de clan natif (huit contrôles, onze PNG) passent techniquement : **41 contrôles et 36 PNG**, avec revue visuelle distincte et sans GameClient entier. L'attestation agrégée retrouve leurs sources et assets, et les preuves antérieures restent à leurs versions. La plateforme en bande pleine et les labels « RELEVÉ » lointains se chevauchant à Cinder restent des limites visuelles déclarées. Un build ne prouve pas une mission terminée, un test de projection ne qualifie pas l'anatomie. Le premier préflight des Îles reste bloqué dans l'historique. La préparation DLC/audio/données de biomes du checkout sparse n'a pas été exécutée : ce lot n'est pas une release complète.

Les critères d'acceptation sont :

1. Entrer dans chaque vue par l'interface, revenir à la vue habituelle, mettre en pause et reprendre sans perte de ressources ni nouvelle sauvegarde obligatoire.
2. Refuser un poste interdit, conserver sa caméra lorsqu'il est admis et le quitter sur déplacement réel sans recentrage.
3. Vérifier visée, obstacle, tir, stock, retour de projectile, chaleur et déploiement sur les familles réellement raccordées ; préserver le chemin ancien sans option.
4. Montrer les acteurs, convois, sites, neutres et dispositifs natifs compatibles ; vérifier leurs états. Refuser les volumes non cartographiés avec un motif et conserver la vue classique.
5. Inspecter mains, prises, boîtiers et armes au repos et pendant les gestes, sur grand écran et portrait. Conserver les échecs de revue comme tels.
6. Vérifier masque retiré, vision, optique et HUD avec les états réels ; ne pas révéler d'information ou d'équipement supplémentaire.
7. Jouer un parcours par famille de scénario effectivement écrite, avec réussite ou échec natifs, reprise et conséquences vérifiées. Ne pas remplacer cette recette par un résultat injecté.

Ordre de travail recommandé : finir la recette des deux hôtes et de leur admission ; inspecter les montages d'armes et les gestes ; compléter les mécanismes 3D encore absents ; cartographier ensuite les géométries complexes et écrire des rencontres situées et variées. Les profils filmiques doivent avancer par références comparées, sans bloquer l'accès aux systèmes natifs déjà jouables.

## 17. Sources de l'implémentation actuelle

- Hôtes : [HuntCanvas](../app/game/HuntCanvas.tsx), [GameClient](../app/game/GameClient.tsx), [action héroïque de clan](../app/game/ClanWarHeroActionV116.tsx), [Les Îles](../app/game/IslesModeV1.tsx).
- Présentation : [passage natif](../app/game/fps/huntFirstPersonV1.ts), [HUD contextuel](../app/game/fps/fpsBiomaskHudV1.ts), [caméra des Îles](../app/game/isles/islesFirstPersonV1.ts), [contrôles et poste](../app/game/isles/islesFpsControlsV1.ts), [scène des Îles](../app/game/isles/islesSceneV1.ts).
- Arsenal et mains : [équipement des Îles](../app/game/isles/islesEquipmentV268.ts), [profils de modèles](../app/game/systems/weaponModelGameplay.ts), [registre produit](../app/game/producedArsenal.ts), [rendu des mains](../app/game/fps/fpsHandsV1.ts), [sources des mains](../app/game/fps/fpsHandAssetsV1.ts).
- Créations et méthode : [guide gamedev](GAMEDEV_AGENT_GUIDE.md), [culture yautja](campagne/culture-yautja/README.md), [fiche de relecture](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).

Les anciennes branches et PR consultées sont des références historiques. Elles ne sont pas des fonctionnalités fusionnées dans cette base. Leur code ou leurs anciennes attestations ne doivent pas servir de preuve de la livraison présente sans être retrouvés, intégrés et vérifiés à nouveau.

## 18. Suite ciblée après `f92ec49e`

La [note de suite du 10 décembre](gameplay/fps-followup-20261210.md) complète les limites identifiées dans le bilan précédent, qui reste inchangé. Les contrats suivants sont implémentés et leurs preuves ciblées y sont attribuées :

- Passage natif : labels regroupés dans six boîtes bornées, ancres réelles conservées ; plateformes représentées par leurs dessus, fronts, dessous et côtés, palette native avec ombres originales de lisibilité. L'extrusion est une présentation du passage X/Y, sans nouveau terrain Z ni collision.
- Biomask natif : optique réelle ×1/×2/×4, commande en FPS avec masque porté hors pause, retour ×1 masque retiré. Pointeur manuel réellement respecté ; charge et verrouillage restent soumis à la visée native. Laser actif, progression/point de verrouillage et distance proviennent de l'hôte, sans acquisition fictive. La conversion 40 pixels/mètre est une convention de jeu ; une fin de rayon sans intersection ne devient pas une distance mesurée.
- Îles compatibles avec les modèles : saignement partagé du katana Samurai confirmé après dégâts effectifs sur cible survivante/active, puis impulsions via la voie normale des dégâts. L'effet ne vient ni du seul nom d'arme ni d'une requête bloquée. L'option absente garde les anciens états. Aucun profil de poison partagé n'est établi ; aucun poison n'est annoncé livré.

Ces ajouts ne changent pas le périmètre des hôtes, les restrictions de lieux, les sauvegardes ni la provenance originale du HUD et des poses. La suite compte **298/298 tests ciblés dans 26 fichiers et 17 contrôles UI uniques, avec 40 PNG bruts ; build/types/lint réussis**. Le saignement possède ses tests moteur et retours de boss, sans preuve UI de blessure ni poison livré. La relecture des vues Cinder ×1/×4 et du HUD des Îles reste limitée aux images observées. Le fond natif reste une illustration 2D : le zoom du monde projeté ne le transforme pas en décor 3D complet. Les [preuves de cette suite](gameplay/fps-followup-20261210.md#bilan-et-preuves) ne requalifient pas le bilan antérieur ; aucune victoire complète, validation de tout le jeu ou certification visuelle 1:1 n'est annoncée.

## 19. Axe, ciblage et couverture après `fac494d6`

La [note d'axe et d'arsenal](gameplay/fps-lock-arsenal-20261210.md) borne la nouvelle itération. La pose graphique partagée utilise la projection du **vrai point de tir** : manuel jusqu'au verrou natif complet, puis point verrouillé engagé. Canon, réticule et désignation partagent ce centre ; l'animation des trois points ne le déplace pas. Le triangle ne se ferme qu'à une progression native exactement égale à 1. L'acquisition de 0,38 seconde appartient à la simulation ; les effets graphiques ne sont pas un second timer. Cette chorégraphie est une adaptation originale, sans comparaison fraîche de pixels filmiques ni certification 1:1.

Le resolver fermé accepte un item actif `weapon` ou `gear` fourni par l'hôte, avec modèle et état demandés. L'inventaire fini comporte 235 modèles : 231 d'armes et quatre d'accessoires, 255 assets et 63 kits distincts. Le renderer raccorde les vingt armes équipables et six accessoires ; la mine préparée non équipable reste sans artwork ni modèle et son refus est légitime. Les deux slots d'accessoires réels peuvent être tenus et utilisés par les inputs primaires selon acceptation de l'hôte ; leurs stocks et alertes sont affichés. Dans les Îles, les outils Wolf peuvent être portés mais leur usage non raccordé est refusé avec message, sans consommation. Toutes les entrées produites ont une vue principale ; les rôles/états, neuf assets non liés et exclusions sont détaillés dans la matrice. Les 500 fichiers sources sont vérifiés, sans que cela certifie tous leurs gestes ou effets.

La pose commune est raccordée aux deux hôtes. Le verrouillage des Îles réutilise l'algorithme natif à partir de la cible vraiment intersectée, sous portée et ligne de vue ; les chemins hors FPS gardent leur fonctionnement antérieur. Les petites prises d'outil, épées et montures sont corrigées. Le registre de tubes comporte **21 axes inspectés : vingt sur les 42 canons produits, plus le legacy** ; les 22 autres restent sans calibration individuelle. Les données ne prouvent ni un alésage interne ni toute la franchise à l'identique.

Le bilan terminal compte **334/334 tests dans 30 fichiers, zéro test ignoré ; build/types/lint réussis sans dérive**. Trois contextes natifs apportent 18 contrôles réels de recherche/acquisition/verrouillage/tir et accessoires ; les Îles apportent cinq contrôles de recherche, point partagé et accessoires sur une île vide, sans verrou ennemi positif fabriqué. La galerie observe douze présentations mesurées, 27 entrées de famille (26 visibles et mine refusée), puis 235 modèles et 248 états visuels. Les **86 PNG bruts finaux et trois planches** sont des preuves de ces vues, pas de 235 maniements ou victoires. La [note finale](gameplay/fps-lock-arsenal-20261210.md#bilan-final-et-preuves) conserve les limites des fixtures, du portrait et de la revue visuelle. Les anciennes recettes gardent leur portée ; films, jeux/BD sous licence, produits dérivés et créations restent séparés, sans affirmation de tous leurs pouvoirs reproduits ou de fidélité 1:1.


## 20. Prises spécifiques et vues subjectives après `30434043`

La [note des prises et du canon POV](gameplay/fps-grips-20261210.md) porte la reprise demandée après les derniers aperçus. La base utilise quatre poses génériques de main et des illustrations latérales séparées ; leur présence et l'alignement d'un axe ne prouvent ni les doigts autour d'une poignée ni une perspective subjective correcte. Une nouvelle prise exige de vrais pixels et des contacts mesurés, pas un autre nom pour la même cellule. Une nouvelle vue de canon doit être dessinée depuis l'arrière ou le dessus, avec son tube s'éloignant vers le vrai point de tir et sa monture à la place prévue.

Le choix doit respecter la monture et les exceptions du modèle avant la famille : pistolet, arme longue, hampe à deux mains, garde d'épée, bord de disque, corde d'arc ou petit outil n'occupent pas la main de la même façon. Les variantes `classic`, `avp` et `feral` gardent leur peau, leurs griffes et leurs manchettes de référence ; elles ne sont pas trois certificats universels de fidélité. Les armes fixées au bras conservent leur lien avec l'avant-bras lorsque les doigts s'ouvrent. Le jeu reste propriétaire des états, charges, actions acceptées et du ciblage ; la reprise graphique ne les remplace pas.

Cette édition compte séparément profils de prise, cellules réellement nouvelles, modèles raccordés et captures relues. Le lot initial contient 96 cellules dans douze PNG et 156 liaisons de rôle/côté/famille : les alias compatibles ne créent pas de nouveaux sprites. Deux bras gauches isolés pour les profils Classic exacts Emissary et Broken Tusk portent le registre gelé à **98 cellules, 14 PNG et 158 liaisons**, sans variation dédiée AvP/Feral. Les 235 profils ne sont pas 235 prises attestées : 19 contacts primaires sont inspectés, 93 sont des pivots de travail et deux manquent explicitement ; la prise du soutien triangulaire Fugitive reste inachevée. La visée manuelle décalée d'Emissary reste sans cadrage qualifié dans les deux portraits étudiés, en dehors de la petite matrice finale. Les résultats de génération conservent leur statut d’étude non validée jusqu’à la revue appropriée, et aucune fidélité franchise 1:1 ne vient d’un test de chargement. À ce stade, aucune nouvelle image POV de canon n’a été produite : un cadrage plus compact des sources latérales ne ferme pas cette lacune et ne doit pas être présenté comme une perspective arrière nouvelle. Les sources primaires bloquées et les références locales réellement lues sont consignées dans la note. Les chiffres de livraison et de qualification seront renseignés après les nouveaux gels ; les preuves de §19 restent à leur commit.

## 21. Compositions subjectives d'après les captures du 12 décembre

En déplacement comme à l’affût, le joueur doit pouvoir reconnaître ce que fait le chasseur au premier coup d’œil. La position des bras indique si le chasseur soutient un fusil, commande son canon, déploie ses lames ou se soigne. Les [cinq captures fournies](../production/fps-reference-20261212/reference-audit.md) guident le cadrage. La peau, les griffes, les manchettes et les matériaux suivent la direction artistique de *La Longue Chasse*.

[Comparer les trois familles et voir les captures en jeu](../production/fps-reference-20261212/final/previews/README.md)

| Geste | Ce que voit le joueur | Quand l’afficher |
| --- | --- | --- |
| Tenir le fusil Broken Tusk | La partie arrière occupe le bas droit. La main droite ferme la prise principale, la gauche soutient l’avant. Le canon s’amincit vers la visée. | Le chasseur tient le modèle `broken-tusk-rifle-neca` dans son état par défaut. |
| Commander le canon d’épaule | L’ordinateur s’ouvre sur le poignet gauche. L’index droit touche une commande. Le canon reste hors champ, conformément aux deux captures de cette pose. | Le chasseur a sélectionné son canon plasma monté à l’épaule. L’ordinateur ne prend aucun emplacement d’équipement supplémentaire. |
| Déployer les lames de poignet | Les deux lames partent des logements du gantelet droit et passent au-dessus du poing. La main gauche reste libre. | Cette pose convient aux lames de base des trois familles et aux lames Jungle de la famille Classic. Dès que les lames sont repliées, le rendu retrouve l’image correspondante du modèle. |
| Utiliser le médicomp | Une lame bleue dans chaque main, les deux pointes convergent vers le centre. | Le jeu a accepté un soin. Les outils disparaissent dès que le traitement est interrompu ou terminé. |

### Lire la charge et la visée

La barre violette indique la charge du tir, de zéro jusqu’à la valeur transmise par l’arme. Les trois points rouges indiquent séparément l’acquisition de la cible. Un joueur peut donc préparer un tir avant que le triangle se ferme. Le point de tir reste celui de la simulation, même lorsque la cible se déplace. Les mains qui commandent le canon restent devant le corps.

La barre monte au-dessus des annonces, des sous-titres ou des commandes tactiles qui occupent le bas de l’écran. Seule la barre se déplace. Elle disparaît si la charge est inconnue, si le joueur tient un autre objet ou si le biomask est retiré ou brouillé.

### Respecter le déroulement du soin

La chasse engage la dose au début de l’application et permet de reprendre une application interrompue. Dans les Îles, le soin dure deux secondes, la dose est consommée à la fin et un déplacement peut annuler le geste. Les deux lames illustrent ces actions existantes. Elles n’ajoutent aucun objet à l’inventaire. Le [chapitre consacré aux blessures et aux soins](campagne/culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md#blessures-douleur-et-repos) décrit les nécessaires du Jungle Hunter et du City Hunter.

### Garder les mains au contact

La première version du [registre](../app/game/data/fpsReferenceViewmodelsV1.json) réunissait douze illustrations, soit quatre poses déclinées en Classic, AvP et Feral. La section 22 décrit la série actuelle. Chaque image réunit les deux mains, les avant-bras et l’équipement. L’ensemble pivote et change d’échelle d’un seul bloc. Le cadrage conserve les prises visibles et repousse les bords coupés des bras hors de l’écran. En portrait, une partie de l’arme ou des doigts peut sortir du cadre. Les autres modèles gardent leurs propres images et leurs prises parmi les 98 cellules disponibles.

La [note de gameplay](gameplay/fps-reference-20261212.md) décrit les mesures, les états compatibles et les limites de ces études graphiques. Les [contrôles du 12 décembre](../production/fps-reference-20261212/README.md) couvrent 391 tests ciblés, 52 présentations et 15 contrôles avec commandes réelles. En chasse mobile, une blessure suivie d’un soin a rétabli la santé de 152 à 160 et fait passer le stock de trois doses à deux. À l’affût et dans les Îles, les essais d’interface ont vérifié que la pleine santé empêche le soin. Ces résultats portent sur les vues et les actions observées. La fidélité à chaque modèle de la franchise reste à apprécier séparément.

## 22. Prises, matières et profondeur du passage

[Voir les comparaisons et les captures de mission](../production/fps-materials-20261212/README.md)

### Lire la pose depuis les yeux du chasseur

Quand Dachande lève le Burner, le joueur doit encore distinguer le sol devant lui et la silhouette qu’il observe. La main gauche soutient l’avant. La main droite reste plus proche et plus basse. L’arrière du fusil prend place dans le quart inférieur droit. Le métal sombre porte des arêtes frottées et des incrustations discrètes. Le cuir, la peau et les plaques du brassard gardent chacun leur grain. Les trois familles Classic, AvP et Feral ont leurs propres mains et avant-bras.

En affût et en déplacement, le jeu choisit la vue d’après le modèle en main et son état. Quand la cible se décale, le prolongement de l’axe peint rejoint le point de visée fourni par le jeu. Le canon d’épaule conserve sa commande au poignet gauche. Même si les trois points suivent une cible, les mains restent devant le corps. Le soin interrompt la pose courante et les deux outils montent ensemble jusqu’au moment de l’application.

| Équipement | Pose et geste visibles |
| --- | --- |
| Burner de Broken Tusk | Deux prises séparées, carcasse sombre et appui avant sous le fût. |
| Fusil d’Engineer d’Ahab | La main droite se loge dans la partie arrière massive. La main gauche suit les nervures vers l’avant. |
| Pistolet plasma de Wolf | La main gauche vient sous le corps court de l’arme. Les plaques rouges usées restent visibles au-dessus des doigts. |
| Lance-projectiles Feral et modèle de Scarface | Le modèle Feral présente ses longues nervures. Celui de Scarface conserve ses trois pointes et sa prise transversale. |
| Lance-filet de base et variante de Hunting Grounds | Le premier laisse la main gauche libre. Pour la variante cylindrique, les deux mains se répartissent autour du corps de l’objet. |
| Combistick de base | Les poings se referment à distance l’un de l’autre sur la même hampe. Le repli retrouve la prise courte à une main. |
| Smart Disc de base | Les doigts de la main droite passent par l’ouverture. Le disque disparaît à la perte de possession du dernier exemplaire. |
| Épée de Golden Angel | La pointe monte à droite de la visée. La garde et le pommeau accompagnent le poignet pendant le geste. |

Avec les lames du gantelet, la commande au poignet et le médicomp, cela représente **treize poses par famille**, soit **39 illustrations actives**. Les trois nouvelles vues du Burner prennent la suite des anciens fusils. Les autres armes conservent leurs images de catalogue et leurs prises. Un visuel indisponible, un objet replié sans pose dédiée ou un cadrage impossible déclenche le rendu par couches du modèle équipé. Le jeu ne prête pas à un modèle la silhouette d’un autre.

### Choisir son équipement

À la sélection de Dachande, le second emplacement accueille un fusil si cette famille est débloquée. Avant cela, il garde le canon d’épaule. Pour Ahab, le second emplacement passe du disque à la famille des armes énergétiques portées après déblocage. Le choix du joueur dans la famille reste prioritaire. Choisir Wolf comme modèle énergétique puis sélectionner Ahab laisse donc le pistolet de Wolf en main. La sélection du profil et les préférences enregistrées déterminent le résultat. Cette mise à jour ne distribue aucun objet et ne réécrit aucune partie en cours.

Dans les Îles, le chasseur termine le geste de pose du dernier capteur, leurre sonore ou piège. L’emplacement vide reste lisible sur le biomask et l’objet quitte la main. Le lance-filet reste en main lorsque sa réserve est vide.

### Garder la même profondeur en mouvement et à l’affût

En écran large, l’espace supplémentaire découvre les côtés du décor. La taille des mains suit la hauteur de la vue. En portrait, la composition peut pivoter pour conserver les prises visibles et les extrémités coupées des bras hors champ. Le bord d’une longue lame ou un doigt peut sortir de l’image, surtout lorsque la visée est très décentrée.

Dans les passages natifs, le fond conserve ses proportions et le zoom s’effectue autour de l’horizon. Le sol reprend la couleur de la mission. Son grain est projeté selon la position du chasseur, sa hauteur et le sens de sa marche. Un demi-tour retrouve les mêmes marques au sol et un poste immobile garde une projection stable. Les plateformes, obstacles et zones dangereuses conservent leurs limites de jeu. Les Îles gardent leur propre terrain en trois dimensions.

Les [mesures de placement](../app/game/data/fpsReferenceViewmodelsV1.json) correspondent aux images du jeu. Les parties invisibles sur les références ont été interprétées pour cette vue. Ces études ne constituent pas une certification de reproduction à l’identique des œuvres.

## 23. Le chasseur au repos et en action

Depuis la révision `f8f9f64e`, les vues mobile et fixe de la chasse et des Îles partagent **24 poses complètes par famille**. Classic, AvP et Feral ont chacune leurs mains et leurs brassards. Les 33 illustrations ajoutées portent le total à **72**. Une même pièce peut demander plusieurs poses. Le catalogue et les conditions de déblocage restent inchangés.

### Lire le geste dans le biomask

| Équipement | Ce que voit le chasseur |
| --- | --- |
| Lames de base | Au repos, le poing droit dépasse le carter vide. En mêlée, les lames sortent au-dessus du poing. À la fin du geste, les deux bras reviennent en position basse. |
| Gantelet Jungle | L’avant-bras gauche pivote vers les yeux. Le doigt droit rejoint le clavier quand le volet découvre les signes rouges. La chasse suit l’ouverture du gantelet pendant le relevé ou l’extraction. Dans les Îles, l’ouverture accompagne l’utilisation acceptée. |
| Bouclier Feral | Replié, il laisse le côté gauche dégagé. Déployé, son revers occupe ce côté de l’image, avec le poing devant la face intérieure. Le centre du champ reste lisible. |
| Canon de poignet de l’Assassin et lanceur de City Hunter | Le boîtier monte avec le poignet gauche et suit le point de visée. La main droite reste libre. Le canon d’épaule conserve sa commande distincte au poignet. |
| Lance-filet de City Hunter | La main droite tient la poignée sous la coque nervurée. La partie éloignée de la coque se resserre dans la direction du regard. L’emplacement appartient toujours aux gadgets. |
| Shurikens d’Alpha et de Wolf | Chez Alpha, les doigts se ferment sur l’une des cinq branches en os. Chez Wolf, ils passent dans le moyeu ajouré entre les six branches. Quand le dernier exemplaire quitte la main, la vue complète disparaît. |
| Lance d’Ahab | Les deux mains se ferment sur la même hampe en diagonale. Le fer à crochets se détache à gauche du regard. La main avant accompagne la poussée. |

Le soin prend priorité pendant les phases de préparation et d’application reconnues par la mission. À sa fin, la pose reflète le modèle, l’état et la possession actuels. Un geste de mêlée avec un objet de soutien sélectionné peut faire apparaître les lames de base, puis restituer cet objet sans l’activer.

### Tenir la garde dans les Îles

La garde du bouclier reprend les **1,4 seconde** de la chasse principale. Une fois la commande acceptée, relâcher le bouton laisse la garde se terminer. Son expiration, une surcharge ou un changement d’arme la replient. Un coup direct reçu de face entame la réserve d’énergie partagée avec le camouflage. Les atteintes de dos, le gaz et les dégâts d’environnement ne sont pas absorbés. Si le boss frappe dans un nuage de gaz, seule la part du coup direct peut être réduite. Changer de caméra conserve le temps et la réserve de la même partie.

### Tourner le regard en portrait

Chaque ensemble peint se déplace d’un bloc. Le moteur conserve la proportion entre la main, le brassard et l’objet. Il vérifie toute la ligne où l’image coupe chaque bras. Cette ligne peut contourner un coin de l’écran si elle reste entièrement hors champ. Le cadrage évite ainsi un saut des mains pendant le suivi latéral. Sur une visée extrême, si aucune position ne garde les prises visibles et les coupes hors champ, le jeu retrouve le rendu par couches du modèle choisi.

Dans les Îles, le premier affichage prépare les poses des différents états de l’objet et le soin. Les images déjà préparées sont réutilisées lors du retour au même modèle. Les variantes sans vue complète gardent leurs propres calques. Ces derniers corrigent aussi la position du carter sur le poignet, le contact avec le clavier et le passage des doigts autour du moyeu.

[Voir les comparaisons avant et après, les captures de jeu et les limites de la recette](../production/fps-field-20261212/README.md)

## 24. Orientations, relief et lecture du masque en vue subjective

Cette intégration du 12 décembre 2026 reprend la partie visuelle de la mise à jour `4036b7c6`. Les contrôles précédents restent documentés à la section 23.

### Orientations et appuis

Les neuf planches contiennent 81 poses. Le jeu choisit la planche par identifiant exact, puis sélectionne une vue de face, de trois quarts ou de dos. Les acteurs concernés sont les quatre adversaires AME-P01, AME-P02, AME-P03 et AME-P06, la patrouille coloniale, la tique à spores, le drone errant, le drone et le prétorien. Les deux drones ont chacun leur propre source.

En campagne, les poursuivants visibles se décalent légèrement si leurs silhouettes se superposent. Le premier reste sur l’axe. Les repères suivent la projection à l’écran et les pieds restent à la hauteur simulée. La réduction des mouvements limite les oscillations. Pendant le chargement ou en cas d’image invalide, le dessin habituel reste disponible. Les captures, les boss et les poses spéciales gardent leurs propres illustrations.

Dans les Îles, les patrouilles sans modèle 3D tournent en fonction de la position de la caméra. Le déplacement réel cadence les pas. Les civils, les personnages nommés et les modèles 3D existants conservent leur représentation. Le retour en vue isométrique rétablit les volumes habituels.

### Sols, surfaces et masque

Dans les passages, les matériaux V19 compatibles habillent les corniches, les parois, les piliers et les gravats. Le grain reste attaché à la surface lors d’un déplacement ou d’un changement de zoom. Dans les Îles, la finition des sols et le ciel suivent la lumière du jour en vue subjective normale. Les sous-sols et les autres visions conservent leurs couleurs, y compris le rouge natif.

Le masque affiche la vitalité en rouge et l’énergie en cyan sur ses bords. La dernière graduation se remplit en proportion de la valeur restante. Les motifs graphiques sont propres au jeu. Les étiquettes d’objectif s’écartent des silhouettes visibles au centre.

### Vérification

Depuis la racine du dépôt, `node scripts/measure-fps-facing-20261212.mjs` contrôle les dimensions, les empreintes des sources et les marges des poses. Les tests de rendu à exécuter sont `fps-enemy-facing-v1`, `fps-targeting-host-v1`, `fps-hunt-passage-relief-v1`, `fps-biomask-hud-v1` et `isles-first-person-scene-v1` dans `tests/*.test.mjs`.

## 25. Traques, affûts et duels

### Entrer dans une rencontre

Pendant la mission, un avis près de l’objectif annonce une occasion. Ouvrir **Pause**, puis choisir **Prendre le poste fixe** ou **Suivre en FPS mobile**. Le jeu vérifie à nouveau l’objectif, les acteurs et la stabilité de l’appui. Si le départ est indisponible, le texte indique le déplacement à faire. La simulation reste en pause jusqu’à la reprise.

**Quitter la rencontre** rend la vue précédente. Un changement de vue manuel interrompt le suivi. Quand le poste d’origine a perdu son appui, le retour se fait en mouvement. Une transition forcée garde la vue de sécurité du jeu. Les rencontres ne donnent aucune récompense supplémentaire. Les ennemis, les étapes, les pertes du convoi et les résultats de mission restent sous le contrôle de la chasse. Le suivi et la liste des affûts tenus durent jusqu’à la fin de la session ou la reprise d’un point de contrôle.

| Occasion | Quand l’ouvrir | Ce que le chasseur voit et fait |
| --- | --- | --- |
| Traque sur la corniche · AME-P-M01 | Pendant les trois premiers objectifs | En mouvement, suivre le nombre d’adversaires de la patrouille puis les repères de la borne et des traces. L’indication change selon la hauteur, le sens et la distance au site. |
| Guet du chemin de halage · AME-P-M04 | Pendant l’escorte, dépasser un relais que le convoi doit encore rejoindre, puis s’arrêter à proximité | Couvrir le chargement depuis le poste fixe. Lire son intégrité. Repartir en FPS mobile quand le relais est sûr ou si une menace déborde le poste par l’arrière. Le chasseur choisit quand se retourner. |
| Descente de la Reine | À l’approche d’un groupe actif devant soi | Trois affûts possibles, pour les éclaireurs, le couvain et l’arrière-garde. Le cri à la reprise alerte les ennemis. Tenir douze secondes de simulation ou éliminer le groupe. Les retardataires du même groupe sont comptés. Les survivants continuent d’agir quand le temps est écoulé. |
| Champion à vue nue · AME-A-M08 | Quatrième objectif, Champion actif | Rejoindre le cercle en vue mobile et suivre la vitalité de l’adversaire à portée du duel. |
| Prétendant de cendre · AME-P-M10 | Troisième objectif, Prétendant actif | Garder le rival en vue pendant l’approche et le combat. L’indication de demi-tour suit le côté où se trouve le rival. |
| Duel de la forge · Guerre des clans | Cible active de la forge volcanique, avant la purge | Se déplacer librement tant que le duel est ouvert. La purge ou la sortie du combat ferme la proposition. |

### Suivre les gestes du premier plan

- **Wolf** tient une boucle serrée. Les 44 sections de sa texture se déplient sur le mouvement de mêlée, gardent leurs points de jonction et reviennent à la main.
- **Oni** garde le boîtier au poignet gauche. Après une action acceptée, jusqu’à 17 maillons sortent, rejoignent l’axe du viseur et rentrent en une demi-seconde de simulation. Le repère de contact du jeu disparaît du rendu pendant cette présentation. La réduction des mouvements conserve un repère simple.
- **Jungle, Wolf, Scar, Celtic et Chopper** ont chacun un ancrage de bras articulé du côté gauche. La racine continue hors cadre sous la jauge. À la rotation, une bande de matière de la plaque fixe couvre le jour entre les pièces. Le dessin complet prend le relais si une pièce manque.

### Ce que laissent les intempéries et les contacts

La pluie perle sur les mains. La brume laisse de fines gouttes. La neige, le sable et les cendres déposent des grains différents. En campagne, le sol sous les pieds et les zones actives traversées règlent l’exposition. Dans les Îles, la météo, la mise à l’abri, le passage à gué et la nage interviennent. Un abri coupe les effets du ciel. La nage rince les traces de contact.

L’usure suit la santé du chasseur. En campagne, seules les particules récentes à proximité peuvent laisser une trace. Dans les Îles, le contact direct confirmé avec un humain peut laisser une marque pendant quatre secondes, réduites à 1,6 seconde sous la pluie. Les marques suivent la pose et son opacité, y compris en camouflage. L’option de réduction du sang conserve l’usure du matériel. La réduction des mouvements immobilise les gouttes.

### Tendre les arcs de Dek et PHG

La main gauche tient la poignée, le poignet droit s’approche de la corde. Les premiers 10 % du cycle servent à la prise. Ensuite les doigts, l’encoche et les deux segments de corde suivent un même point. Le trait passe au-dessus du pouce gauche. À pleine tension, le regard reste dégagé entre la poignée et la corde. Après une action acceptée, la main s’écarte et revient au repos en une demi-seconde. La perte de la charge efface le trait tenu. Le dessin ne consomme aucune ressource.

Les six pièces de Dek fournissent les deux branches mobiles, la poignée, la corde énergétique et les deux portions du trait. Sur PHG, le moteur masque la corde peinte de la vue de profil et trace celle qui rejoint les doigts. Les attaches de PHG restent fixes. En cas de chargement incomplet, le rendu conserve le mécanisme de repli sur la source disponible. Les poses sont des projections des illustrations du jeu. Les faces cachées ne sont pas documentées par cette vue.

## 26. Gestes, duels et mémoire du biomask

La campagne, les actions de clan prises en charge et les Îles gardent leur caméra habituelle. Le joueur peut passer en vue mobile ou s’immobiliser en poste fixe là où le terrain le permet. Les deux vues partagent la même partie. Une pose de main, un changement d’optique ou une animation de boss ne valide aucun objectif.

### Choisir un duel dans la chasse

Les quatre propositions suivantes complètent les six rencontres de la section 25. Une fois la cible active, ouvrir **Pause** puis choisir **Suivre en FPS mobile**. Le suivi indique d’abord l’approche et affiche la vitalité de l’adversaire à proximité. Le joueur peut quitter la présentation en cours de duel. L’hôte de la mission reste responsable de la victoire et du retour.

| Mission | Déclencheur | Cible |
| --- | --- | --- |
| AME-P-M05 | Observer les accès, actionner les deux treuils et atteindre la galerie basse | Maître des tunnels |
| AME-A-M03 | Franchir le palier, détourner le flux et vaincre les deux vigiles | Assaillant de la carrière |
| AME-A-M09 | Baliser les accès, neutraliser les trois secteurs et empêcher la reprise des machines | Régent de la fosse |
| Descente de la Reine | Troisième palier, cible active, priorité à la garde si un front de vague est encore proposé | Alpha du palier |

Le Champion de la cour, le Prétendant de cendre, le Maître des tunnels, l’Assaillant, le Régent, le Bad Blood de la forge, l’Alpha et Vey ont chacun neuf vues. Vey apparaît dans les hôtes compatibles qui emploient son identité. L’exploration libre de sa mission d’origine garde ses règles. Ces dessins prolongent les huit portraits du jeu. Les trois angles sont la face, le trois-quarts et le dos. Pour chaque angle, une pose de garde, un pas et une anticipation s’enchaînent selon l’allure et la préparation réelle. Le recul, l’entrave, la réaction au contact, la charge et la reprise utilisent ces mêmes dessins. L’appui mesuré sur chaque image reste au sol ou sur la plateforme. Une pose spéciale de scénario, une mort ou une image indisponible redonne la main au rendu d’origine.

Aux Îles, Kost et Hale ont deux modèles articulés originaux. Kost traverse les phases thermique, gaz et lame. L’état des pièces de Hale, sa rupture et l’attente du choix final se lisent sur son corps. Le mouvement d’action suit l’événement observé dans la simulation. La caméra isométrique conserve ses figurines.

### Changer de prise

Choisir une arme ou un objet, notamment avec **Changer** au tactile. Sur un changement accepté, les mains s’abaissent, s’ouvrent, rejoignent la prise et se referment. Le passage dure 0,48 seconde. Le lâcher du dernier consommable dure 0,32 seconde et la reprise 0,38 seconde. Les poignets se déplacent en continu. Les doigts passent par quatre positions dessinées de chaque côté pour les silhouettes classique, AVP et Feral, soit 24 cellules existantes. La main directrice et le retour dépendent de la sélection effective.

Les sélections rapides se regroupent avant la remontée. La pause fige le geste. Une visée prioritaire, une action ou la réduction des mouvements laisse immédiatement voir l’état utile. Aucun délai supplémentaire ne s’applique aux commandes.

### Lire le terrain

En chasse, le paysage lointain, les deux bords du passage et les appuis proches défilent à des vitesses différentes. Les roches, racines et pans de maçonnerie prennent leur matière dans les ressources locales. Les flancs restent en arrière des acteurs. Les creux et la limite praticable restent liés au terrain de la mission.

Les portes scellées et dalles reliées ouvrent les deux vues dans **AME-P-M05, P-M06, P-M09, A-M01, A-M04, A-M07 et A-M09**. La dalle change d’aspect une fois pressée. La porte s’enfonce au rythme du mécanisme de la mission, en 0,6 seconde. Les repères et cibles situés derrière la partie encore pleine restent masqués. La réduction des mouvements affiche directement l’état ouvert dès validation. Les terrains mixtes, les liaisons manquantes et l’eau gardent les restrictions existantes. Cette extension ne concerne aucune autre porte.

Aux Îles, les parois et le sol changent avec la matière. Les voûtes distinguent grotte, lave, métro et intérieur bâti. Elles utilisent le ciel et les parois déjà opaques. Le joueur retrouve les mêmes escaliers, obstacles et passages. La voûte est un décor sans nouvelle collision.

### Se soigner, accomplir un rite et consulter une trace

- **Médicomp**. Blessé, au sol et immobile, utiliser la commande de soin configurée ou le bouton de soin. Aux Îles, la touche par défaut est **H**. Les mains suivent la préparation et le contact en chasse, ou les deux secondes d’application aux Îles. Le stock, les interruptions et la santé relèvent du soin existant.
- **Rite**. Approcher une prise admissible et engager l’opération proposée par le terrain ou le trophée. Le geste accompagne l’examen, la marque, le prélèvement ou l’effacement lorsque l’action existe. Pour un trophée à glyphes, observer le signe puis confirmer à la commande indiquée. En poste fixe, gauche et droite répondent au rite sans déplacer le chasseur. Les options de temps et de confirmation restent actives.
- **Mémoire d’une marque**. Dans **Le dernier rite** sur Cinder-12, garder le masque, scanner une marque de clan et rester à portée de lecture, dans les 430 unités du terrain. En suivi ou en confrontation, hors action occupante, choisir **Lire le biomask · marque N** dans la barre FPS. La chasse se met en pause. Le fragment de sept secondes peut être quitté à tout instant par **Reprendre la chasse**. Dans la version du 22 décembre, les trois stèles recadraient un seul paysage. Chaque marque a maintenant son propre fragment (§ 27). Aucun nom, témoignage, équipement ou gain n’est attribué au porteur. L’exercice de clan de la forge ne donne pas accès à ces traces.

### Vérification de la reprise du 22 décembre 2026

- `node scripts/qa-fps-boss-encounters-20261222.mjs` : boss et quatre des dix rencontres, à l’écran.
- `node scripts/qa-fps-passage-gate-20261222.mjs` : porte et profondeur du passage.
- `node scripts/qa-fps-mask-memory-20261222.mjs` : relevé, lecture, pause et retour sur Cinder-12, bureau, mouvements réduits et portrait. Captures : `production/qa/evidence/reprise-323-lot6-20261222/`.
- `tests/fps-immersion-v1.test.mjs` : une marque relevée et proche, un masque porté, aucun accès dans l’exercice de clan.

Le chasseur est placé près de la marque par l’état de contrôle : aucune partie complète n’est annoncée. Les vues de trois quarts et de dos des boss sont des interprétations. Les galeries d’origine (175 Mo) restent sur la branche de la PR 323.

## 27. Du geste à la mémoire

### Choisir une embuscade

L’occasion s’affiche près de l’objectif. Dans **Pause**, choisir **Suivre en FPS mobile** pour se rendre sur place. À un poste stable, **Prendre le poste fixe** laisse venir l’adversaire. La vue habituelle reste disponible et les conditions du § 25 continuent de s’appliquer.

| Mission amengi | Proposition mobile | Geste attendu |
|---|---|---|
| AME-P-M02 | Les deux accès du cirque | Repérer, rejoindre et actionner l’accès |
| AME-P-M07 | Les traces du reliquaire | Examiner les deux indices successifs |
| AME-P-M08 | Les relais de la forge | Scanner puis intervenir sur le dispositif |
| AME-P-M09 | Les trois voies de la cour | Choisir le sol ou l’un des deux paliers |
| AME-A-M01 | Le relais d’entrave | Faire les deux relevés avant d’intervenir |
| AME-A-M05 | Les sorties des cages | Observer puis actionner la sortie |

Les neuf objectifs de garde couvrent treize postes sur P07, P09, A01, A02, A04, A05, A06 et A07, dont deux objectifs sur A07. Le compteur reprend les secondes validées sur ce site. Une menace à revers impose de se retourner. Une menace devant soi peut être combattue depuis l’affût. Un changement de poste, l’achèvement d’une étape ou la disparition d’une menace invalide une proposition qui ne correspond plus à la situation. Le **Convoi des archives** en P06 ajoute un relais avec les règles de l’escorte du chemin de halage. Les citernes P03 conservent les restrictions de déplacement en eau.

### Ce que voit le chasseur

1. **Arsenal**. Les trois familles de bras partagent 24 compositions chacune. Les rayures suivent les pièces métalliques, les arêtes prennent la lumière au mouvement et l’os garde un grain plus court. Sur les dix compositions avec axe de tir, l’impulsion varie selon l’arme. Le recul démarre sur la confirmation du tir. Un tir refusé ne réarme pas l’effet. Le canon d’épaule laisse le champ libre et la main droite commande les quatre témoins de charge au poignet gauche. Le Médicomp éclaire ses deux instruments pendant le traitement. Les autres équipements gardent le rendu par pièces et leurs articulations.
2. **Prise**. En quittant l’ordinateur du poignet, le pouce s’oppose aux doigts longs. Le rythme de fermeture dépend de la fonction de la main parmi 26 prises. Une fois la garde atteinte, les doigts peints avec l’arme gardent leurs points d’appui. Sur les mains libres séparées, les doigts visibles se replient pendant l’action. L’animation de transition respecte le réglage de mouvements réduits.
3. **Proies et rivaux**. Les neuf planches directionnelles possèdent 81 poses recalées sur les pieds et le thorax. Le déplacement mesuré entraîne la foulée, y compris pour huit boss. L’ennemi en recherche balaie son secteur, le tireur accuse le recul, une projection détache les pieds du sol et le filet contraint le corps. Le scan encadre la cible, le coup produit un éclat localisé. Sur les Îles, les humains et les trois dissidents déplacent leurs appuis de côté et à reculons.
4. **Terrain**. Distinguer une galerie d’obsidienne, une forge à chaînes, la canopée et les corniches de glace à la forme des supports. Les plans successifs suivent le relief réel des plateformes. Les ornements ne créent aucun appui. Sous les Îles, l’éclairage au sol et sur les parois indique le vrai point de retour de la grotte, du réseau de lave, du métro ou du bâtiment.
5. **Mémoire**. Dans **Le dernier rite**, chaque marque restitue ce que son porteur a pu voir. La chasse reste suspendue. Pendant les sept secondes du fragment, les touches à l’écran **01**, **02** et **03** figent une observation. **Revoir** reprend au début. **Reprendre la chasse** rend la main sans valider une action à la place du joueur.

| Marque sur Cinder-12 | Indice observé par le porteur | Conséquence pour le joueur |
|---|---|---|
| L’appel dans les cendres | L’impulsion se répète à l’identique sur une balise isolée | Examiner le relais avant d’approcher |
| Le guetteur du pont | La silhouette se tourne, trois points se resserrent, un trait descend du pont | Rompre la ligne de vue avec le tireur en hauteur |
| Les trois foyers | Le signal se transmet d’un pilier au suivant | Repérer les trois consoles de purge |

Ces reconstitutions originales rattachent les indices aux trois morts anonymes de la mission. Le masque ne révèle ni leur identité ni les pensées de leur adversaire. Scanner une marque, remettre un équipement et reprendre la partie continuent d’employer les règles de la campagne. Aucun nouveau champ de sauvegarde.

### Sources et limites

Les cinq vues fournies par le joueur guident le cadrage du fusil, de l’ordinateur, du soin et des lames. Le registre `fpsReferenceViewmodelsV1.json` conserve les axes, poignets et limites d’image du jeu. Les prises utilisent les atlas du dépôt. Les réactions emploient les planches directionnelles de la campagne et les squelettes des Îles. Les décors utilisent le catalogue V19, la vue existante de Cinder et le pont V37. La salle de purge est une nouvelle interprétation de ce lieu. Les mouvements, les finitions et les souvenirs sont des choix de mise en scène du jeu. La validation porte sur le cadrage et le fonctionnement décrit dans les [contrôles du lot](../production/fps-chasses-20261227/README.md).

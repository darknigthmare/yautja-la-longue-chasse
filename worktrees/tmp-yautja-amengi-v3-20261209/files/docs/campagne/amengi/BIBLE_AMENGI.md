# Yautja — La Longue Chasse
# Extension de bible : les Amengi, les camps cachés et la Première Chasse

Version de conception et d'intégration native : 9 décembre 2026, complément de production V3. Langue : français. Les systèmes, missions, personnages et lieux sont des créations du jeu, sauf les éléments explicitement sourcés en section 1. Le contrat natif V1 est implémenté dans HuntCanvas et conserve ses identifiants ; la production V3 complète la conduite P04, l'assemblage A10 et la marche de P01. La bible intégrale conserve ses objectifs de mise en scène ; ses durées, effectifs et valeurs d'équilibrage sont des cibles, pas des résultats de test.

## 0. Périmètre et état honnête

Cette bible décrit deux campagnes de dix missions, vingt personnages Amengi distincts, des lieux réutilisables entre les époques et leur production. **Les vingt adaptations natives sont implémentées**, avec objectifs spatiaux, combats, interactions, défenses, escorte, conduite et extraction selon le parcours. La mise en scène intégrale, les dialogues à choix, les grandes foules et les bibliothèques complètes d'animation restent planifiés. Les **146 tests automatisés distincts et sept cas navigateur réussis, dont P01 et A01 complets, sont les preuves historiques de la V2**. Ils ne constituent pas une qualification du code V3. La conduite P04 et les cinq gestes d'A10 sont implémentés ; **leur qualification navigateur distante V3 est en cours**. Aucun nouveau total global de tests ni parcours navigateur réussi n'est déduit des ajouts de cette passe.

| Élément | État à la rédaction | Condition avant validation complète |
|---|---|---|
| Vingt adaptations natives | **Implémentées dans HuntCanvas**, 128 identifiants d'objectifs requis, sorties comprises | Les sept cas et P01/A01 complets sont des preuves V2 historiques ; la qualification distante V3 de P04/A10 est en cours. |
| Version intégrale des vingt missions | **Spécifiée** : cinématiques, variantes narratives, métiers détaillés et récompenses étendues | Chaque séquence doit être produite, raccordée et vérifiée avant sa propre acceptation. |
| Vingt rôles Amengi | **Référencés dans les scènes natives** ; les interlocuteurs P07 et P09 restent distincts des hostiles | Comportements spécialisés et animation complète à poursuivre. |
| Vingt sprites fixes | **20 PNG maîtres livrés et conservés** ; huit révisions morphologiques intégrées précédemment | Les empreintes des vingt maîtres restent identiques. Validation artistique finale humaine en attente. |
| Complément graphique V2 | **8 poses clés d'attaque et 3 objets livrés et inspectés**, dans un lot séparé | Télégraphie et impact pour P01, P03, P05 et I02 ; aucune prétention à des cycles complets ni à une validation 1:1. |
| Complément graphique V3 | **13 PNG produits : 8 images de marche P01 et 5 objets d'assemblage A10** | Galerie autonome contrôlée ; qualification native en cours. Les états brut/découpé/lié sont des plaques de torse isolées, pas une carcasse complète. |
| Animations et rigs complets | **Bibliothèques complètes encore planifiées** ; marche P01 et premières poses clés produites | Le cycle ciblé ne fournit pas les autres locomotions, transitions, dégâts, morts et métiers ; le rig Alpha reste une adaptation modulaire. |
| Habitats et architecture | **20 parcours natifs définis**, avec géométrie, prises, couverts et interactions ; habillage réemployé | Les kits d'architecture détaillés de la version intégrale restent à compléter. |
| Raccordement homeworld | **Entrées natives raccordées au Littoral des Strates / Désert de Verre**, journal des deux arcs et mémoire ouverte après P07 | Le retour conserve son origine réelle ; la reprise V1 recommence à l'insertion. |

Identifiants techniques : les fiches courtes P01–P10 correspondent à `AME-P-M01`–`AME-P-M10` ; A01–A10 correspondent à `AME-A-M01`–`AME-A-M10`. Dans [campaigns.json](campaigns.json), `playable: false` qualifie la **version intégrale de la bible**. Le bloc `nativeRuntimeV1` décrit séparément les vingt adaptations implémentées, leurs objectifs physiques et l'état de leur qualification.

Le [bilan d'intégration V2](INTEGRATION_NATIVE_V2.md) distingue **146 tests automatisés distincts** et **sept cas navigateur réussis** dans une fixture de campagne réduite. Le [rapport smoke V2](../../qa/amengi-native-20261209/final-smoke/report.json) couvre cinq cas : journal, seuil physique, départ et abandon durables, isolation mémoire et mobile. Les rapports historiques [P01](../../qa/amengi-native-20261209/final-p01/report.json) et [A01](../../qa/amengi-native-20261209/final-a01/report.json) confirment chacun leurs six objectifs avec sortie, leur reçu durable et l'ouverture du chapitre suivant. **Deux parcours complets sur vingt ont ainsi été vérifiés dans la V2** ; les dix-huit autres n'ont pas été intégralement pilotés dans cette recette. Ces preuves portent sur le candidat `e571faef19b5c16f725c1b0cf82558fcad90b9ac`, avec seize empreintes communes, et ne sont pas réattribuées au code V3. Le souvenir préparait ses sept prérequis présents dans la fixture ; il ne démontrait pas la traversée de P01 à P07. Le [dossier de preuves V2](../../qa/amengi-native-20261209/README.md) conserve ces résultats et leurs limites. La [note de production V3](PRODUCTION_V3.md) décrit les nouveaux mécanismes ; leurs reçus navigateur distants restent à obtenir.

### 0.1 Contrat de la version native V1

Chaque mission enregistre son départ avant la simulation. Son rapport doit correspondre au même départ, à la même mission et aux identifiants d'objectifs effectivement accomplis. Un succès exige aussi la sortie de terrain ou de mémoire. Un échec ou un abandon compte comme une tentative sans ouvrir le chapitre suivant. Les rapports répétés restent idempotents.

La progression entre missions est durable. **Après fermeture ou rechargement, le parcours recommence à son insertion avec le même départ enregistré. Aucun checkpoint de position, de phase de boss, de convoi ou d'objectif partiel n'est annoncé en V1.** Les points de reprise détaillés dans les scénarios intégraux ci-dessous sont des cibles ultérieures.

La victoire de P07, reliquaire et sortie compris, ouvre A01. Les deux chaînes avancent ensuite indépendamment. Le kit ancien est isolé ; inventaire, apparence, compagnons, blessures, position de retour, réglages et époque du présent restent conservés. Le journal natif ne distribue ni monnaie, ni arme, ni trophée matériel, ni saut de rang. Les réglages du joueur restent utilisés dans la mémoire, avec les restrictions d'équipement ancien du parcours.

Dans les dix missions mémoire, camouflage moderne, visions équipées, grappin et **Medicomp moderne sont interdits**. Le stock de Medicomp de la session est nul et sa commande est refusée ; l'observation à vue nue reste disponible. Cette copie temporaire ne consomme ni ne modifie les ressources du présent. Le [contrat mémoire et ses preuves moteur](INTEGRATION_NATIVE_V2.md#6-kit-mémoire-isolé) détaille ces restrictions.

**P04 : conduite implémentée.** Après inspection, retrait du verrou et sécurisation du chargement, le joueur monte dans le skiff repris pour cette seule mission. La coque pilotée franchit quatre balises puis s'immobilise au débarquement. La descente exige un passage sûr ; rejoindre la destination à pied ne valide pas le transport. Le véhicule ne devient pas une possession du garage. Une panne produit un échec de transport avec les points de vie réels conservés ; elle ne fabrique pas une mort du pilote.

**A10 : assemblage progressif implémenté.** Le départ fournit le bâton et le crochet, sans masque final ni armes Alpha. Les gestes sont : prélèvement anonyme, découpe, liaison de l'armure, montage des armes, ajustement du masque. Ils demandent leurs postes, l'ordre prévu, un appui réel et du temps de simulation ; mouvement, dégâts, menace ou obstacle peuvent interrompre le geste. Les éléments gagnés ne soignent pas le personnage, ne restaurent pas ses charges et ne modifient pas le présent. Les trois états de carapace disponibles représentent des plaques thoraciques isolées ; le dessin d'une grande dépouille complète et les gestes cinématiques détaillés restent à produire.

Le [raccordement natif V2](INTEGRATION_NATIVE_V2.md) conserve les entrées, la sauvegarde et sa qualification historique. La [galerie V2](../../../public/game/amengi-v1/production-v2/index.html) présente les huit poses clés et les trois objets. Le [complément V3](PRODUCTION_V3.md) précise les acquisitions, commandes, sources et limites des nouveaux éléments. La fabrication cinématique du masque, les branches de dialogue, les variantes de poursuite et les grandes scènes de coalition restent dans la conception intégrale.

Les identifiants `AME-P01` à `AME-P10` désignent les personnages du présent ; `AME-I01` à `AME-I10`, les forces de l'ancien régime. Leurs noms, métiers, armes, tactiques, costumes et destins sont originaux. Ils ne sont jamais présentés comme vingt personnages officiels du film.

## 1. Lore : ce que nous retenons et ce que nous inventons

### 1.1 Trois sources et leur portée

| Source | Nature | Ce qu'elle établit ici | Limite |
|---|---|---|---|
| [AMA de Dan Trachtenberg, novembre 2025](https://www.reddit.com/r/movies/comments/1op4y4q/hey_rmovies_dan_trachtenberg_here_my_new_film/) | Déclaration directe du réalisateur, auteur identifié dans l'AMA vérifié | Les statues délabrées près du véhicule au début de *Badlands* sont des statues Amengi. | Cette identification ne confirme pas automatiquement chaque détail de tous les romans et de la notice NECA. |
| [Encart original de la figurine NECA Alpha Predator, scan](https://www.oafe.net/blog/wp-content/uploads/2020/12/necapredalpha9.jpg), avec [transcription de contrôle](https://www.oafe.net/blog/2020/12/neca-alpha-predator-addendum/) | Document officiel de figurine, consultable via un scan hébergé par un tiers | Dans cette continuité, les Hish-qu-Ten sont des ancêtres des Yautja soumis aux Amengi. Kaail conduit une révolte organisée ; il porte ensuite leur carapace en trophée. | Le récit NECA est une source de continuité étendue, pas la preuve que tous ses détails ont été montrés au cinéma. |
| [Entretien direct Dan Trachtenberg / AVP Galaxy, janvier 2026](https://www.avpgalaxy.net/website/interviews/dan-trachtenberg-2/) | Paroles du réalisateur, transcription éditée de l'entretien | Il apprécie l'idée de l'asservissement, du soulèvement et de la technologie reprise aux Amengi ; il confirme les statues et évoque son intérêt pour Alpha. | Ses commentaires n'établissent ni une date absolue, ni la géographie de nos missions, ni des populations actuelles cachées. |

Le récit NECA décrit une domination ancienne, des combats organisés par les maîtres, puis un soulèvement collectif conduit par Kaail. Après la victoire, des survivants Amengi sont pourchassés, réduits en esclavage ou exécutés, et leur technologie est réemployée. Notre campagne conserve cette origine sombre sans transformer le héros en inventeur solitaire de toute la civilisation.

La formulation du joueur « Hish ki tish » est normalisée en **Hish-qu-Ten** dans les notices qui suivent la continuité NECA, ou simplement **Hish** dans les dialogues de cette époque. Le jeu ne doit pas affirmer que ce terme est universellement interchangeable avec « Yautja » dans toutes les œuvres. Le roman *Forever Midnight* utilise une conception différente ; ses particularités ne sont pas ajoutées automatiquement au gabarit de *Badlands*. Une [analyse des descriptions et de l'évolution des Amengi](https://www.avpgalaxy.net/website/articles/the-amengi/) permet de repérer cette divergence, mais demeure une source secondaire.

### 1.2 Inventions assumées du jeu

Tout ce qui suit constitue une extension originale : les camps libres contemporains ; leurs générations de survivants ; leurs chefs et dissidents ; la région côtière « Rive des Idoles » ; les noms des lieux ; les liens entre reliques et mémoires ; le reliquaire jouable ; les choix du joueur ; les missions et leurs dialogues ; les technologies Amengi détaillées ; la survie d'une poignée de relais techniques ; les récompenses.

Pour rendre la présence actuelle crédible, les camps sont de petites communautés isolées, divisées et économiquement fragiles. Elles n'ont ni armada, ni empire secret intact, ni accès illimité à une technologie supérieure. Une faction armée tente de relancer un ancien réseau de contrôle ; d'autres survivants veulent seulement conserver leurs abris. Cette divergence produit des PNJ et des ennemis sans faire de toute l'espèce une seule personnalité.

Aucune date terrestre précise n'est ajoutée à l'époque d'Alpha. Le début du flashback couvre la fin des préparatifs ; le renversement proprement dit se déroule rapidement. Les siècles de domination sont évoqués par les lieux et le codex, pas simulés comme une campagne de plusieurs siècles.

### 1.3 Le biomask ancestral et les souvenirs jouables

Dans la conception intégrale, l'objet découvert est appelé **Biomask ancestral d'Alpha** et sa fiche précise qu'il s'agit d'un **masque ancien attribué au Premier Chasseur, monté ultérieurement dans un reliquaire de lecture**. L'apparence du trophée d'Alpha reste fondée sur la référence NECA. L'interface de lecture et les modules ajoutés appartiennent à notre jeu. En V1, P07 ouvre la mémoire par la progression enregistrée ; cette ouverture ne crée pas un objet d'inventaire supplémentaire.

La reconstitution mêle fragments enregistrés, archives de la révolte et tradition du clan. Les transitions signalent sobrement « fragment restauré » ou « reconstitution du reliquaire ». Ce dispositif n'est pas présenté comme une faculté officiellement attestée du masque NECA. Aucun voyage temporel, aucune réécriture du passé et aucun équipement futur transféré à l'ancêtre.

Le flashback utilise un kit temporaire d'Alpha. Le personnage actuel, ses possessions, ses compagnons, ses blessures et son emplacement restent conservés ; seules la tentative et la progression Amengi sont enregistrées par le rapport natif. Les morts du flashback ne blessent pas définitivement le personnage moderne. L'abandon se fait depuis la pause puis son rapport est conservé. Une reprise recommence à l'insertion ; les missions déjà terminées restent acquises. Les récompenses de connaissance et les checkpoints intermédiaires de la version intégrale restent à produire.

## 2. Implantation dans le jeu de base et articulation Badlands

### 2.1 Littoral des Strates : secteur de la Rive des Idoles

Le raccordement du jeu de base retient le **Littoral des Strates**, relié au **désert de verre** du homeworld. **Rive des Idoles** est le nom original de son secteur consacré aux statues et aux camps, pas une nouvelle planète ni un biome autonome. Les points d'intérêt ci-dessous s'attachent à ce registre commun. Les routes, statues et grottes compatibles déjà présentes sont réemployées ; seules les portions réellement absentes demandent de nouveaux niveaux.

Cette côte est une extension originale inspirée des volumes, matières, humidité et horizons de *Badlands*. Les points de vue fidèles au film sont conservés dans le DLC ; les routes libres et les camps ajoutés servent le jeu de base. Yautja Prime et le monde de chasse de *Badlands* restent des destinations distinctes : les organismes d'un monde ne sont pas déplacés automatiquement sur l'autre.

Le plan de production comprend sept ensembles de niveaux à réaliser ou adapter : 1) la route littorale et les idoles brisées ; 2) le cirque des abris bas ; 3) les citernes salées ; 4) les canyons de skiff ; 5) les grottes d'ocre à trois étages ; 6) la forge enfouie ; 7) l'ancienne cour régente. Les accès relient le désert principal, un chemin praticable à pied, une piste large pour véhicules et deux accès souterrains. Des raccourcis se débloquent de l'intérieur.

**Conception intégrale :** la traversée extérieure utilise la vue du homeworld. Les corniches et tunnels privilégient la 2D latérale. Les citernes, cour et ateliers emploient des espaces à profondeur contrôlée de type beat'em up. Chaque transition se fait par une entrée lisible avec caméra préparée et marqueur de sortie ; la position du joueur reste cohérente au retour. Un même lieu n'alterne pas de système de déplacement au milieu d'un coup. La V1 livre vingt parcours latéraux HuntCanvas ; les vues à profondeur contrôlée et la totalité des liaisons physiques décrites dans ce plan restent à réaliser.

### 2.2 Les deux campagnes

| Campagne | Identifiant | Porte d'entrée | Durée cible | Personnage joué | Réemploi après la campagne |
|---|---|---|---|---|---|
| **Sous les idoles** | `amengi_outcasts` | Découverte d'une attaque sur une route du homeworld, ou contrat du veilleur des routes | 4 à 5 heures, exploration facultative exclue | Avatar du joueur | Contrats de chasse, échanges avec survivants selon le dénouement, arène, skiff, passages libres |
| **La Première Chasse** | `amengi_alpha_memory` | Reliquaire trouvé à la mission P07 ; accessible ensuite au sanctuaire et depuis le codex des mémoires | 4 à 5 heures | Alpha dans une reconstitution de l'époque ancienne | Replay des souvenirs, variantes d'arène The PIT, techniques et objets commémoratifs |

Les durées sont des estimations de conception de la version intégrale ; elles ne mesurent pas les parcours natifs V1. Les dix missions du passé sont une chaîne séparée ; terminer leur totalité n'est pas obligatoire pour conclure la crise du présent. L'enrichissement des dialogues et la résolution alternative du système régent restent des objectifs narratifs ultérieurs.

### 2.3 Intégration équipements et personnages

Les armes, tenues, lames repliables, grappin, skiff et modules de masque associés à *Badlands* doivent utiliser les systèmes d'objets communs, leurs sockets, leurs rangs et leurs règles d'acquisition. Une version récupérable ou fabriquée sert le jeu de base ; la version narrative portée par un héros conserve son propriétaire et sa chronologie. Un personnage du film ne doit pas apparaître simultanément comme compagnon disponible et comme victime d'un événement déjà daté par la campagne.

Le skiff de cette chaîne n'est pas un nouveau modèle « canon Amengi ». Les parias ont détourné un véhicule Yautja et caché ses signatures ; le modèle à reproduire doit provenir des références du film. Les caches, cordages, plaques réparées et chargements sont nos pièces modulaires. La mission ne promet pas que tous les Amengi disposent de skiffs.

## 3. Direction artistique des vingt Amengi

### 3.1 Trois familles visuelles et fidélité aux références

La [revue des apparences du 9 décembre 2026](REVUE_APPARENCES_20261209.md) remplace la direction initiale qui donnait aux vingt individus le même gabarit issu des statues. La série retient désormais **douze silhouettes inspirées des statues, quatre du costume Boss Films de 1987 et quatre des restes Amengi portés par Alpha NECA**. Chaque époque présente les trois familles. Ces répartitions sont des choix artistiques du jeu ; elles n'inventent aucune caste biologique ni sous-espèce officielle.

| Famille de production | Références et caractéristiques à préserver | Personnages |
|---|---|---|
| `badlands-statues` — 12 | [Concepts de The Yard](https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/) et adaptations internes `amengi-guard-left.png` / `amengi-guard-right.png` : présence dressée, thorax rythmé, drapés et lances. Les dessins internes développent un crâne étroit à crête ; le petit visage et les jambes cachées des concepts ne constituent pas une anatomie intégrale établie. | P01, P02, P04, P06, P07, P09 ; I01, I04, I05, I06, I09, I10 |
| `boss-films-1987` — 4 | [Maquette et photos de Boss Films publiées avec l'entretien de Steve Johnson](https://www.stanwinstonschool.com/blog/the-original-predator-suit-jean-claude-van-damme) : tête ovoïde avancée, grandes masses oculaires latérales, cou développé, thorax costal étroit et membres allongés. C'est le costume abandonné avant le Predator du montage final de 1987 ; le lien Amengi vient de sa réinterprétation ultérieure. | P03, P08 ; I02, I03 |
| `alpha-neca-remains` — 4 | [Galerie officielle Alpha de NECA](https://necaonline.com/2020/01/predator-7-scale-action-figure-ultimate-alpha-predator-100th-edition-figure/) : masque à grandes surfaces oculaires en amande, nervure médiane marquée, carapace brun rouge/noir en arcs costaux. Le corps vivant reconstruit complète les restes visibles. | P05, P10 ; I07, I08 |

**Distinction essentielle :** Alpha est un Yautja qui porte une dépouille transformée en masque et armure. Sa peau blanche, ses mains et ses dreadlocks ne sont pas la biologie de l'Amengi. Les quatre personnages issus de cette référence possèdent une tête et une coque naturelles ; ils ne sont pas des Alpha maquillés ni des Yautja portant un masque. Randy Falk confirme l'hommage volontaire au design insectoïde abandonné dans [son entretien de 2020, question 16](https://toyhypeusa.com/2020/08/02/neca-toys-interview-with-randy-falk-on-horror-toylines/). La [notice originale du coffret](https://www.oafe.net/blog/wp-content/uploads/2020/12/necapredalpha9.jpg) rattache le trophée à la révolte dans la continuité NECA.

**Verrou de production :** chaque famille reçoit son gabarit vivant de référence, avec vues neutres de face, profil et trois-quarts à valider avant la série complète d'animations. Deux bras et deux jambes restent le choix de production commun ; le port de tête, les longueurs et les pivots diffèrent lorsque la morphologie l'exige. Ne pas ajouter un visage humain, des dreadlocks Yautja, une bouche de Predator copiée ou des membres supplémentaires au hasard. Ne pas fusionner automatiquement la morphologie du roman à bulle respiratoire avec ces gabarits. Une statue monumentale ne prouve pas une taille biologique gigantesque ; une armure découpée ne révèle pas toutes les articulations de la créature d'origine.

La correspondance aux détails visibles est un **objectif de fabrication et de revue**, pas une certification « 1:1 » déjà obtenue. Les vingt individus, leurs tissus reconstruits et leurs équipements originaux ne sont pas vingt personnages officiels. Leur exigence est : **références anatomiques identifiables, inventions délimitées, fonctions lisibles, qualité et perspective cohérentes avec les sprites du jeu**. La matrice complète, les photos exactes et leurs empreintes sont consignées dans la revue liée ci-dessus.

Les parias utilisent une chitine mate, la poussière saline, les déchirures, les réparations et des silhouettes qui se replient sous les roches. Les forces anciennes ont une carapace entretenue, des fixations ordonnées, des dispositifs intacts et des marqueurs de fonction. L'état de l'équipement distingue les époques ; il n'explique pas artificiellement une évolution de toute l'espèce. Le métier, la portée et le rythme restent lisibles au-delà de la couleur et de la famille de silhouette.

### 3.2 Roster : présent

Les colonnes d'équipement distinguent la pose fixe inspectée des pièces encore à produire. Les vingt PNG initiaux et leurs prompts archivés ont été rapprochés le 9 décembre 2026 ; une sacoche ou une arme portée ne prouve pas l'existence de ses états animés, d'un piège déployé ou d'une machine de décor. P05 porte un hachoir crochu, I01 une lance, I07 une massue, I09 un anneau et I10 un sceptre court. P10 conserve son couperet sur hampe à travers les phases ; le module de commande ajouté en combat reste un asset spécifié. La [matrice de revue](REVUE_APPARENCES_20261209.md#3-matrice-de-répartition-des-vingt-rôles) détaille les objets visibles et les besoins futurs.

| ID | Rôle et statut | Silhouette / matériaux | Arme ou outil | Comportement et contre-jeu | Utilisation |
|---|---|---|---|---|---|
| AME-P01 | **Éclaireur des cendres** — ennemi | Étroit, plaques basses, mantelet fragmenté et poussière sur la tête | Lame courbe, poche ; émetteur de piste à produire | Observe, marque une piste, fuit vers un poste s'il est découvert. Le couper de ses lignes de vue empêche l'alerte ; sa position de fuite reste visible. | P01, P02, P07, P08 |
| AME-P02 | **Sentinelle des failles** — ennemi | Carapace dorsale asymétrique servant d'appui, bandes salées | Longue lance réparée, lentille de guet | Garde une faille ou une passerelle, arme son estoc puis se retire. Le retrait de lance ouvre une fenêtre ; contournement et désaxage rompent sa garde. | P01, P03, P09 |
| AME-P03 | **Récupérateur de reliques** — ennemi / fuyard | Famille Boss Films : tête avancée, grands yeux latéraux, bras longs ; sac chargé et plaques dépareillées | Crochet, sac de reliques et cordage ; pièges déployés à produire | Ramasse les cellules tombées pour réparer un appareil. Le joueur peut l'intercepter, récupérer la cellule ou détruire le circuit. | P02, P04, P05 |
| AME-P04 | **Sapeur des citernes** — ennemi | Cartouches scellées latérales, coque entaillée, tissu de travail usé | Outil fourchu, charge scellée et cartouches ; mousse isolante à produire | Cherche les pompes, pose une charge télégraphiée, se retire. Le désarmement reste possible après sa mort ; aucune charge hors champ instantanée. | P03, P06, P09 |
| AME-P05 | **Porte-carapace** — ennemi lourd | Famille restes Alpha : grands reliefs oculaires et carapace costale robuste ; plaques récupérées et bouclier distinct du corps | Pavois ovale de coque et hachoir court crochu | Avance lentement et couvre les tireurs ; pivote après un délai. Attaques arrière ou destruction d'attaches exposent sa vraie carapace. | P03, P05, P06, P09 |
| AME-P06 | **Guetteur voilé** — ennemi | Voile ouvert, arme longue et étui de cellule ; capteur séparé à produire | Arme à faisceau et étui ; capteur et projecteur de poussière à produire | Repère les déplacements rapides et la poussière, puis tire depuis un angle dégagé. Sa préparation et son rechargement sont visibles ; leurre, couvert et immobilité réduisent son efficacité. | P03, P04, P07, P08 |
| AME-P07 | **Soigne-mue** — PNJ défensif | Boîtes de résine, bandages pour carapace, tenue moins armée | Trousse, bandages et fioles ; scellement en usage et spray optionnel à produire | Soigne des blessés, évacue des non-combattants ; ne rejoint pas automatiquement les attaques. Peut négocier un passage si la pompe est sauvée. | P03, P05, P10 |
| AME-P08 | **Maître des tunnels** — mini-boss | Famille Boss Films : cou projeté, dos voûté, bras allongés ; plaques de creusement et outils rapportés | Deux pics crochus et cordage ; câbles de traction déployés à produire | Change d'étage, ouvre des brèches limitées et abat une stalactite signalée. Le joueur coupe un câble ou emprunte le raccourci ouvert. | P05, P09 |
| AME-P09 | **Archiviste dissident** — PNJ | Étui de plaques de mémoire, carapace protégée par toile sombre | Tablette de mémoire ovale, sacoche ; aucune arme visible | Veut sauver les archives sans restaurer le régime. Sert d'interlocuteur ; ne révèle pas à lui seul toute l'histoire. Option d'évacuation utile, jamais escorté pendant des kilomètres. | P06, P07, P08, P10 |
| AME-P10 | **Prétendant de cendre** — boss | Famille restes Alpha : nervure faciale forte et coque costale épaisse ; insigne régent brisé et réparations visibles | Couperet sur hampe ; module de commande et états de rupture à produire | Tente d'imposer un ordre ancien à des survivants divisés. Trois phases liées à des machines de salle ; pas de puissance infinie ni de retour automatique après conclusion. | P08, P10 |

### 3.3 Roster : règne ancien

| ID | Rôle et statut | Silhouette / matériaux | Arme ou outil | Comportement et contre-jeu | Utilisation |
|---|---|---|---|---|---|
| AME-I01 | **Garde de procession** — ennemi | Armure de fonction symétrique, lignes claires, emblème discret | Longue lance cérémonielle et sceau de fonction | Patrouille en binôme ; l'un bloque le passage avec sa lance, l'autre appelle. Désorganisé lorsque la liaison est coupée. | A01, A04, A07, A10 |
| AME-I02 | **Lancier des fosses** — ennemi | Famille Boss Films : tête avancée, yeux latéraux, jambes souples ; insigne sur harnais et segments protégés | Lance de contrôle tenue à deux mains | Tient les passages, attaque en ligne, réarme lentement. Esquive latérale ou saut annoncé ; aucune frappe sans préparation. | A01, A05, A07, A10 |
| AME-I03 | **Vigile à faisceau** — ennemi | Famille Boss Films : cou dégagé et thorax fin ; module dorsal propre et stabilisateurs distincts du corps | Projecteur à faisceau et module dorsal | Charge un tir rectiligne, ventile après usage. Couvrir, désaxer ou interrompre la charge. L'énergie et les recharges sont visibles. | A03, A06, A08, A09, A10 |
| AME-I04 | **Rabatteur d'arène** — ennemi | Filet lesté tenu au bras, anneaux de ceinture, tenue fendue pour la mobilité | Filet lesté, bâton crochu et anneaux de capture | Tente d'isoler le joueur d'un allié. Filet destructible, possibilité d'aider l'allié ; immunité temporaire à un second filet après libération. | A02, A05, A07 |
| AME-I05 | **Maître des entraves** — mini-boss | Harnais de contrôle, clés mécaniques, posture dressée | Bâton de commande, contrôleur ovale et anneaux ; relais séparés à produire | Commande trois relais destructibles. Les liens ne fonctionnent que près d'un relais actif ; le joueur voit le circuit. | A01, A05, A06 |
| AME-I06 | **Technicien des forges** — ennemi / PNJ désarmable | Outils manuels précis, protection de forge et tête dégagée | Outil manuel et plaque amovible ; tourelle de décor à produire | Répare un dispositif, se rend ou fuit si isolé selon scénario. Les outils ne sont pas une arme de boss cachée. | A04, A06, A09 |
| AME-I07 | **Assaillant de carapace** — ennemi lourd | Famille restes Alpha : large thorax en arcs de coque et grands reliefs oculaires ; appareil entretenu | Massue courte et protège-avant-bras étroit | Charge sur trajectoire indiquée ; heurte les piliers et ouvre les façades. Peu de renforts simultanés pour conserver la lecture. | A03, A07, A08 |
| AME-I08 | **Champion de la cour** — boss de combat | Famille restes Alpha : motifs de crâne et de coque proches du trophée NECA, joints vivants reconstruits ; équipement de prestige | Deux lames courbes ; états de rupture et protection détachable à produire | Série apprise puis variation ; provoque le duel, utilise le terrain mais ne devient pas invulnérable sans raison. | A02, A08 |
| AME-I09 | **Prélat des registres** — commandant / mini-boss | Insignes de propriété, disques de contrôle, volume vertical | Anneau de mémoire et de commande ; transmission aux relais à produire | Renforce la coordination plutôt que les points de vie. Couper ses signaux rend les ennemis hésitants et ouvre son emplacement. | A02, A05, A06, A08 |
| AME-I10 | **Régent de la fosse** — boss | Apparat monumental, armure de cour et sceptre court ; machines de salle séparées | Sceptre court ; commandes et socle mobile séparés à produire | Privilégie machines, gardes et séparation. Une fois les machines brisées, combat court dangereux, sans transformer un dirigeant en dieu martial. | A09 |

### 3.4 Personnages de soutien

Le **Veilleur de la rive**, Yautja du présent, donne le premier contrat et vérifie les passages ; il n'ordonne pas une extermination sans informations. La **Gardienne du reliquaire**, artisan-mémorialiste du clan, stabilise le dispositif et annonce explicitement la nature fragmentaire des images. Tous deux sont des créations originales et réemploient les corps modulaires du jeu.

Dans le passé, trois alliés originaux appuient Alpha : **la Brise-Entraves** (libération et tactique), **le Porte-Cendres** (liaisons et reconnaissance) et **la Main-de-Pierre** (outils et brèches). Leurs titres sont des traductions fonctionnelles de jeu, pas du vocabulaire Yautja canon fabriqué. Ils agissent hors du champ du joueur pour rendre la révolte collective. Ils n'ont ni plasmacaster moderne, ni biomask moderne au début.

## 4. Campagne du présent : Sous les idoles

Chaque fiche distingue le parcours natif implémenté du scénario intégral prévu. Les choix, récompenses, animations dédiées et checkpoints mentionnés dans ce second bloc restent des objectifs de production. La règle de reprise V1 est celle de la section 0.1.

### P01 — Des traces sous les géants

**Parcours natif V1 implémenté** (`AME-P-M01`) :

1. Dégager la route de la patrouille.
2. Couper le leurre de la borne.
3. Observer les trois traces de récupération.
4. Désactiver le signal de corniche.
5. Inspecter les réparations de l’abri.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Entrée / durée cible :** découverte libre ou contrat ; 20–25 minutes. **Lieu / vues :** route côtière du homeworld, corniche latérale et pied des statues. **Objectif narratif :** établir qu'une force discrète récupère l'ancienne technologie ; ne pas révéler immédiatement son effectif.

**Déroulement :** 1) Secourir une patrouille attaquée et éteindre un appareil qui attire la faune. 2) Suivre trois traces matérielles vers une corniche ; chaque trace raccourcit la piste mais aucune n'est une obligation de pixel hunting. 3) Franchir une embuscade P01/P02 en choisissant la hauteur, le détour bas ou l'approche masquée. 4) Intercepter l'éclaireur au poste de signal ; s'il s'échappe, détruire le signal et continuer la piste par les débris. 5) Ouvrir un abri vide qui révèle des réparations récentes.

**Rencontres :** deux P01, deux P02, puis une vague maximale de trois ; la faune reste un risque de terrain et ne génère pas une guerre infinie. **Dialogue :** Veilleur : « Ces pierres ont cessé de commander. Quelqu'un les réveille. » Avatar : « Alors je suivrai ce qui bouge dessous. »

**Échec / checkpoints :** route après secours ; corniche avant embuscade ; abri. Fuite de l'éclaireur = variant d'alarme, pas échec de campagne. **Récompense :** entrée codex, route de la rive révélée, matériaux limités de réparation ; aucune arme majeure. **Dépendances :** statues existantes ; route humide, borne brûlée, trois traces visuelles, piège-son ; P01 en locomotion, observation et fuite ; P02 en garde, estoc et retrait de lance ; poussière humide, ricochets et cliquetis d'alerte. **Sortie :** `present.p01.complete` débloque P02 et la route en exploration.

### P02 — Les toits qui respirent

**Parcours natif V1 implémenté** (`AME-P-M02`) :

1. Repérer les deux accès du cirque.
2. Atteindre le poste de récupération.
3. Retirer le cœur de commande.
4. Contenir la riposte de l’atelier.
5. Lire le jalon vers les citernes.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 20–30 minutes. **Lieu :** cirque de roche, abris aux toits bas, accès supérieur masqué par des tissus minéraux. **But :** montrer un camp de survie et identifier les ravitailleurs armés.

**Déroulement :** 1) Observer les vents et les toits qui se soulèvent ; repérer deux entrées praticables. 2) Approcher un atelier où P03 reconstruit un émetteur avec les pièces volées. 3) Débrancher l'appareil en combat ou voler son cœur sans déclencher toutes les patrouilles. 4) Affronter un groupe P01/P03 lorsque l'appareil tombe. 5) Choisir de prendre uniquement le cœur de commande ou aussi une cache de ressources non vitales ; le stock d'eau du camp reste clairement séparé. 6) Découvrir le trajet vers les citernes.

**Variante :** si l'alarme P01 est restée active, une sentinelle supplémentaire apparaît, mais une entrée de fuite s'ouvre aussi ; pas de cumul punitif sans limite. **Dialogue :** P03, traduction lacunaire : « Le toit… tient encore. Prenez la pièce, pas l'abri. » Le choix de poursuivre un fuyard reste une décision de chasse, pas un meurtre obligatoire de tous les habitants.

**Checkpoints :** observation ; atelier sécurisé ; extraction. **Récompense :** schéma d'isolant pour masque/skiff et cache secondaire, une fois seulement. **Assets :** trois modules de hutte effondrable sans occuper les hitboxes ; toiles animées ; atelier, accumulateur, boîtes réparées, couchages visibles ; P03 porter/réparer/récupérer/fuir ; signal qui se coupe et vent à trois intensités. **Flag :** `present.camp_supplies_spared` influence P07/P10 sans bloquer la progression.

### P03 — L'eau sous les cendres

**Parcours natif V1 implémenté** (`AME-P-M03`) :

1. Désarmer les charges accessibles.
2. Tenir les deux conduites.
3. Arrêter les trois sapeurs identifiés.
4. Relancer la pompe de secours.
5. Recevoir le repère de la Soigne-mue.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** citernes, promenade extérieure, salle de pompe à profondeur contrôlée. **But :** séparer une tentative de sabotage des besoins des habitants ; introduire P07.

**Déroulement :** 1) Atteindre la pompe par deux voies ; voir P04 fixer une charge. 2) Interrompre la pose ou désamorcer après le retrait. 3) Défendre deux conduites en alternant les couverts ; P05 protège les sapeurs, P02 garde une passerelle et P06 tire depuis un couvert identifiable. 4) Ouvrir une vanne pour rendre le passage stable ; le débordement forme une route secondaire. 5) Rencontrer la Soigne-mue derrière une cloison ; elle propose un repère de galerie si la citerne est conservée.

**Rencontres / équilibrage :** trois sapeurs au total, deux lourds séparés, un tireur ; aucune minuterie de trente secondes pouvant condamner tout le camp hors écran. La pompe possède trois segments d'intégrité et s'arrête avant l'explosion ; une réparation de mission est possible même après un premier échec.

**Dialogue :** Soigne-mue : « Le chef prend l'eau pour ses machines. Les blessés prennent le sel. » Avatar : « Montre sa route. » **Checkpoints :** arrivée ; première conduite ; pompe relancée. **Récompense :** point de service local, module de filtration secondaire, accès bas aux grottes. **Assets :** pompes à cinq états, vanne, éclaboussures, mousse isolante, charge visible ; P04 pose/lance/replie ; P05 garde/charge/récupère ; P06 vise/tire/recharge ; P07 scelle/porte une boîte/se protège. **Flags :** état de la citerne et premier contact P07, sans destruction irréversible du homeworld.

### P04 — Le skiff volé

**Parcours natif implémenté, complété en production V3** (`AME-P-M04`) :

1. Inspecter le poste d’arrimage du skiff.
2. Retirer le verrou ajouté.
3. Sécuriser le chargement de mission.
4. Piloter le skiff chargé jusqu’au débarquement.
5. Décharger les pièces au débarquement.
6. Dégager le débarquement.
7. Rejoindre la sortie.

**Portée native V3 :** Interagir permet de monter après le troisième objectif et de descendre à l'arrêt sur un appui sûr. Gauche/Droite commandent la conduite, Sauter sert de frein et Viser de boost. Les quatre balises doivent être franchies dans l'ordre avec le conducteur à bord ; la destination demande un arrêt réel. Coque, pilote et obstacles utilisent la géométrie active. Le modèle et ses ressources restent propres à la session : aucun véhicule, permis ou chargement n'est ajouté au présent. Les sept identifiants d'objectifs restent inchangés. La qualification navigateur distante de ce raccord est en cours. [Contrôleur](../../../app/game/systems/mobility/huntSkiffV1.ts) · [contrat détaillé](PRODUCTION_V3.md#1-p04--reprendre-puis-piloter-le-skiff).

#### Scénario intégral prévu

**Durée :** 20–25 minutes. **Lieu :** atelier littoral, canyon salin, voie de halage. **But :** rendre le skiff exploitable dans le jeu de base et révéler l'approvisionnement du prétendant.

**Déroulement :** 1) Reprendre un skiff détourné, couper son verrou bricolé et l'inspecter. 2) Choisir un chargement léger pour maniabilité ou un blindage de mission réversible. 3) Poursuivre un transport P03 à travers trois tronçons lisibles ; les sorties de piste remettent le véhicule au dernier point sûr avec perte de quelques secondes. 4) Éviter les projecteurs de poussière P06 ; une alternative à pied rejoint les mêmes points d'embuscade. 5) Arrêter le convoi en neutralisant son attelage technique, puis terminer un combat court à pied.

**Contrôle :** accélération progressive, frein, inclinaison visuelle, montée/descente seulement dans les zones stables. En accessibilité, une assistance de trajectoire permet de garder les décisions de freinage et de combat. Aucun objet unique ne disparaît dans le vide.

**Dialogue :** Avatar : « Du matériel volé. Une route entretenue. Ils ne fuient plus seulement. » **Checkpoints :** avant embarquement ; deuxième tronçon ; débarquement. **Récompense :** autorisation d'usage et premier point de stationnement du skiff, réparation de base offerte pour finir la chaîne ; pièces cosmétiques récupérables. **Assets :** skiff source fidèle, pilote modulaire, assise et points de prise, vol stationnaire/virage/choc léger/panne ; canyon, balises, chargements et éclairs de capteur. **Flag :** `present.skiff_recovered`, acquisition idempotente et véhicule rappelable au service.

### P05 — Les trois profondeurs

**Parcours natif V1 implémenté** (`AME-P-M05`) :

1. Observer les accès superposés.
2. Actionner les deux postes de treuil.
3. Franchir la galerie basse du duel.
4. Vaincre le Maître des tunnels.
5. Ouvrir la commande du raccourci.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 30–35 minutes. **Lieu :** grottes d'ocre, réseau supérieur/central/inférieur. **But :** donner un véritable donjon vertical et rencontrer le Maître des tunnels.

**Déroulement :** 1) Entrer par la voie ouverte à P03 ou une fissure haute accessible au grappin. 2) Traverser les niches de mue sans déclencher le piège thermique ; les capteurs lisent les surfaces chaudes, pas tous les êtres vivants uniformément. 3) Réactiver deux plateformes mécaniques pour relier les étages. 4) P08 apparaît, détruit une passerelle et oblige à combiner escalade, tir sur câble et combat. 5) Le duel final se déroule autour de deux stalactites destructibles dont l'ombre et la vibration annoncent la chute. 6) Sortir par un raccourci vers la citerne et ouvrir la forge.

**Secondaire :** récupérer une résine médicale pour P07 ; aucun prélèvement sur un PNJ sans défense. **Boss :** forage en ligne, recul, traction ; pas de téléportation entre étages. Une chute ramène sur un replat avec dégâts plafonnés. **Dialogue :** P08 : « Vos monuments cachent nos chemins. » Avatar : « Tes chemins mènent à leur maître. »

**Checkpoints :** chaque étage ; avant duel. **Récompense :** résine de réparation de carapace pour craft et décor de trophée, entrée The PIT « Grotte d'ocre » après validation de la map. **Assets :** kit roche jaune, stalactites trois états, vapeur, plateformes, échelles et câbles ; P08 creuse/tracte/tombe/se redresse ; faune ambiante localisée et SFX spatialisés. **Flags :** boss vaincu/capturé/fui selon système disponible ; raccourci permanent.

### P06 — Le convoi sans bannière

**Parcours natif V1 implémenté** (`AME-P-M06`) :

1. Identifier les traces du convoyeur.
2. Protéger l’approche du convoi.
3. Neutraliser les deux assaillants.
4. Rencontrer l’Archiviste au lecteur.
5. Ouvrir le passage des archives.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** plateau des ateliers, deux convois à l'arrêt, traverse latérale. **But :** introduire le dissident et rendre le choix lisible dans l'action.

**Déroulement :** 1) Traquer un convoyeur portant des plaques d'archives. 2) Voir la faction du prétendant attaquer ses propres porteurs pour saisir le chargement. 3) Choisir d'intervenir immédiatement ou de contourner pour détruire le poste de contrôle ; les deux approches sauvent une partie du convoi. 4) Combattre les sapeurs P04 et le lourd P05, dont les attaques menacent les caches. 5) L'Archiviste s'abrite seul dans une zone stable après le combat ; parler ou récupérer son lecteur abandonné suffit à poursuivre. 6) Protéger la sortie pendant une courte activation du passage, pas une longue escorte lente.

**Dialogue :** Archiviste : « Il ne veut pas notre mémoire. Il veut nos genoux. » Avatar : « Alors garde ta mémoire et montre-moi son arme. » **Checkpoints :** entrée ; fin de l'attaque ; passage ouvert. **Échec :** si le PNJ est indisponible, son lecteur fournit les coordonnées ; pas de blocage. **Récompense :** analyse des relais régents, accès au tombeau-idole. **Assets :** chariots, étuis d'archives, couvertures, lecteur portable ; P09 protéger/ouvrir/transmettre ; P04/P05 réemployés ; son de plaques et traduction incomplète. **Flags :** `present.archivist_contact` et `present.archivist_safe`, dialogues alternatifs prévus.

### P07 — Le visage sous la pierre

**Parcours natif V1 implémenté** (`AME-P-M07`) :

1. Observer la base de la statue.
2. Lire trois transformations du lieu.
3. Couper les capteurs de l’entrée.
4. Ouvrir les trois verrouillages.
5. Sécuriser le reliquaire fermé.
6. Stabiliser la lecture du premier fragment.
7. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** base creuse d'une statue brisée, salle de réemploi Yautja, couloirs anciens. **But :** découvrir le biomask et ouvrir la deuxième campagne.

**Déroulement :** 1) Atteindre la statue par une route de skiff ou le tunnel P05. 2) Relever des marques de transformations successives : ancien lieu Amengi, sanctuaire Yautja, pillage récent. 3) Traverser un combat avec P06 et un groupe P01 ; leurs capteurs révèlent des pièges matériels que le joueur peut retourner. 4) Décrocher trois verrouillages du reliquaire sous pression de renforts limités. 5) Récupérer l'ensemble sans afficher une certitude artificielle sur chaque fragment. 6) Retour au service de la Gardienne et premier aperçu de mémoire de 45–60 secondes, rejouable et passable.

**Dialogue :** Gardienne : « La face est ancienne. Ce qui lui rend la voix est venu après. » Avatar : « Je veux entendre le premier coup. » **Checkpoints :** base ; chambre ; retour sûr. **Récompense :** accès `amengi_alpha_memory`, décoration du sanctuaire, nouvelle entrée de codex indiquant la source NECA et l'invention du dispositif. **Assets :** masque source, reliquaire ultérieur clairement séparé, socle, enveloppe, animation prendre/poser/accorder ; transitions mémoire sans flashes agressifs ; voix de mémoire distincte des communications présentes. **Flag :** déverrouillage indépendant du succès de P06.

### P08 — Ce qui reste du trône

**Parcours natif V1 implémenté** (`AME-P-M08`) :

1. Reconnaître l’alimentation de la forge.
2. Isoler les deux relais de la forge.
3. Arrêter la riposte du poste avancé.
4. Recevoir l’analyse de l’Archiviste.
5. Baliser les deux approches de l’assaut.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 20–30 minutes. **Lieu :** forge enfouie et interface du réseau régent. **But :** révéler le plan du prétendant et préparer l'offensive finale sans obliger à finir les flashbacks.

**Déroulement :** 1) Reconnaître la forge depuis deux points de vue. 2) Détruire ou détourner un relais d'entraves moderne bricolé sur un noyau ancien. 3) Le prétendant apparaît derrière une séparation : il ordonne un assaut puis quitte les lieux avant l'accès du joueur, sans faux combat invulnérable. 4) Sauver le lecteur P09 ou prendre une plaque équivalente dans la machine. 5) Choisir deux aides pour l'assaut : voie de skiff libérée, conduite d'eau restaurée, relais désaccordé. La troisième peut être obtenue par exploration facultative.

**Mémoire :** avoir terminé A06 ajoute une solution de dérivation plus rapide ; sans ce souvenir, l'Archiviste ou la Gardienne fournit une dérivation de terrain jouable. **Dialogue :** Prétendant : « La mémoire ne nourrit personne. L'obéissance, oui. » Avatar : « Tes machines mangent les tiens. » **Checkpoints :** vue de forge ; relais ; décision d'assaut. **Récompense :** charge de brouillage de mission, trois schémas de circulation. **Assets :** four/forge à l'arrêt, relais rapiécé, câbles, scène courte P10 commander/partir ; panneaux dont les états sont visibles dans l'espace. **Flags :** aides choisies ; aucun choix ne ferme la fin de campagne.

### P09 — La nuit des abris

**Parcours natif V1 implémenté** (`AME-P-M09`) :

1. Choisir une des trois approches.
2. Neutraliser les gardes de jonction.
3. Ouvrir la porte d’appui.
4. Arrêter le moteur de verrouillage.
5. Tenir les commandes de passage.
6. Rejoindre le seuil de la cour.
7. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 30–35 minutes. **Lieu :** réseau de trois points d'entrée vers la cour. **But :** assaut coordonné, preuves des conséquences des choix précédents.

**Déroulement :** 1) Briefing de 30 secondes : trois accès, état des auxiliaires, objectif principal. 2) Choisir la voie du véhicule, la galerie ou la citerne ; chaque route neutralise un dispositif différent. 3) Affronter un groupe mixte P02/P04/P05 à densité bornée, puis ouvrir une porte aux alliés. 4) P08 revient uniquement s'il s'était échappé ; sinon un chef de groupe non unique remplit la fonction avec moins de points de vie. 5) Couper le moteur d'entrave alimenté par l'eau et protéger pendant 60 secondes un mécanisme à deux commandes. 6) Rejoindre la cour ; les civils et PNJ se mettent à couvert hors du chemin principal.

**Conséquences :** citerne sauvée = voie humide praticable ; skiff récupéré = dépôt proche ; archiviste présent = identification d'une commande ; chaque absence possède un détour de combat ou de traversée. **Dialogue :** Veilleur : « La rive nous regarde. Fais tomber le maître, et laisse un chemin derrière toi. » **Checkpoints :** après chaque accès ; avant moteur ; cour. **Récompense :** accès final et butin borné de camp. **Assets :** kit de sièges légers, portails, charges déjà utilisées, signaux alliés, silhouettes de fuite, poussière nocturne ; animation de portes et d'arrêt machine. **Flag :** camps libérés du contrôle, pas destruction globale du biome.

### P10 — Une couronne de sel

**Parcours natif V1 implémenté** (`AME-P-M10`) :

1. Couper les deux machines de cour.
2. Déconnecter la commande externe du prétendant.
3. Vaincre le Prétendant de cendre.
4. Relever la provenance des pièces de cour.
5. Transmettre le constat aux témoins locaux.
6. Rejoindre la sortie.

#### Scénario intégral prévu

**Durée :** 30–35 minutes, épilogue inclus. **Lieu :** ancienne cour ouverte sur la mer. **But :** vaincre le prétendant et définir la place des survivants dans cette région.

**Boss en trois temps :** 1) P10 utilise deux machines latérales et des gardes limités ; le joueur détruit leurs lignes ou retourne leurs angles. 2) Le réseau coupé, il active un module de commande fixé à la hampe de son couperet ; chaque grande attaque ouvre sa défense. Ce module et ses états sont des assets de phase à produire. 3) Sa carapace d'apparat se brise ; il abandonne le module et raccourcit sa prise sur le même couperet. Le duel devient bref, agressif et lisible. Les machines ne reviennent pas à pleine vie après une reprise au checkpoint de phase.

**Résolution :** la faction armée est neutralisée. Le joueur choisit entre une évacuation surveillée des dissidents, une enclave sous conditions avec échanges restreints, ou le bannissement régional. Les branches utilisent les systèmes de réputation existants ; le jeu ne prétend pas définir le Code Yautja officiel pour toute la franchise. Une voie Bad Blood peut altérer la réaction des clans si le système la prévoit, sans devenir nécessaire pour obtenir le meilleur équipement.

**Dialogue :** Prétendant : « Nous avons été les maîtres. » Avatar : « Aujourd'hui, tu n'as même plus ceux qui te suivent. » Soigne-mue, si présente : « Donnez-nous le passage. Pas le trône. » **Récompenses :** trophée du boss combattu ; variante cosmétique de plaque ; plan de réparation ancien ; point d'arrêt de skiff et arène de cour. Récompenses communes de valeur égale entre conclusions. **Assets :** P10 trois états d'équipement, transitions de phase, chute, reddition/fin de combat ; machine éclatée, couronne séparée, objets d'épilogue ; musique par phases. **Persistance :** état final des camps, services disponibles et dialogues ; rejouer la mission n'annule pas silencieusement le choix de la première conclusion.

## 5. Campagne mémoire : La Première Chasse

Les parcours natifs utilisent le kit ancien isolé. Les scènes collectives, choix persistants de coalition et séquences de fabrication du scénario intégral restent à produire. La fin de chaque parcours et le retour de mémoire sont distincts des checkpoints intermédiaires prévus par la bible.

### A01 — La cage sans ciel

**Parcours natif V1 implémenté** (`AME-A-M01`) :

1. Observer les marques d’entraînement ancien.
2. Identifier le relais d’entrave.
3. Interrompre le cycle du relais.
4. Couvrir le point de sortie des cages.
5. Dissimuler l’outil au repère de service.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 20–25 minutes. **Personnage :** Alpha avant son équipement iconique. **Lieu :** cages de combattants, couloir de service, fosse d'entraînement. **But :** faire ressentir la contrainte et l'observation tactique sans réduire le personnage à une cinématique impuissante.

**Déroulement :** 1) Mouvement et combat bref au corps à corps contre une cible de dressage ; commandes familières malgré les armes réduites. 2) Subir un ordre d'ouverture de cage puis observer les relais d'I05. 3) Affronter deux I02 dans une épreuve où toucher le relais au bon moment coupe les entraves ; le joueur obtient une brèche réelle. 4) Aider la Brise-Entraves à se relever et cacher un outil. 5) Revenir à la cage par un trajet raccourci en découvrant une sortie possible.

**Direction narrative :** pas d'exposition encyclopédique au milieu de l'action ; l'ordre impérial se lit dans les cages, l'infrastructure et le comportement des gardes. **Dialogue :** Brise-Entraves : « Tu as regardé la porte avant le garde. » Alpha : « Le garde tombe. La porte reste. » **Checkpoints :** fosse ; outil caché. **Récompense mémoire :** coup de rupture, acquis uniquement dans le profil passé. **Assets :** Alpha corps/tenue initiale, trois alliés en variantes simples, cages, relais, lance ; I01/I02/I05 ; chaînes tendues/libérées, sons de métal sous carapace. **Flags :** `memory.a01.complete`, aucun transfert d'arme moderne.

### A02 — Le prix de la force

**Parcours natif V1 implémenté** (`AME-A-M02`) :

1. Terminer les deux affrontements de fosse.
2. Couvrir la sortie des combattants.
3. Rompre la commande du filet.
4. Observer la loge du champion.
5. Récupérer le sceau de passage.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** arène, loges de maîtres, couloirs inférieurs. **But :** comprendre comment les captifs sont instrumentalisés et gagner des alliés.

**Déroulement :** 1) Deux combats d'arène courts séparés par un passage de service. 2) Le joueur peut laisser se relever un captif rival lorsque les rabatteurs attaquent ; ce choix crée un renfort ultérieur, sans réécrire la victoire macrohistorique. 3) I04 lance son filet lesté sur l'allié ; couper les liens ou désarmer le rabatteur enseigne la coopération. 4) I08 se montre au-dessus de l'arène, fait démontrer un coup puis quitte la scène. 5) Alpha vole un sceau de passage pendant la sortie, avec combat de secours si repéré.

**Dialogue :** Maître des registres : « Chaque blessure a un prix. » Alpha, au rival : « Debout. Leur spectacle est terminé pour toi. » **Checkpoints :** avant chaque combat ; sortie. **Récompense :** sceau temporaire, accès A03, allié facultatif. **Assets :** gradins Amengi modulaires à faible détail, barres de pari abstraites sans interface moderne, portes d'arène, filet ; animation d'Alpha libérer un allié, renversement et coup de poing ; ambiance qui s'éteint au basculement. **Lien The PIT :** version sans esclaves décoratifs ni narration, après finalisation du LD combat.

### A03 — Les dents de la machine

**Parcours natif V1 implémenté** (`AME-A-M03`) :

1. Franchir le palier du chantier.
2. Détourner le flux du chantier.
3. Neutraliser les vigiles du passage.
4. Arrêter le lourd à la sortie de carrière.
5. Récupérer la plaque de chantier.
6. Rapporter la plaque au repère de la coalition.
7. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** carrières et appareils d'extraction à la base de futurs monuments. **But :** apprendre la faiblesse du réseau et obtenir le premier matériau d'armure.

**Déroulement :** 1) Traverser un chantier actif où les dangers sont anticipés par sons et vibrations. 2) Dérouter un flux industriel pour bloquer un ascenseur de garde. 3) Combattre I03 en utilisant les piliers et ses temps de refroidissement. 4) Attirer I07 contre une attache de structure, puis le vaincre dans l'espace ouvert. 5) Récupérer une plaque détachée de son équipement et une pièce de coque ; elles servent à une protection sommaire, pas déjà au masque final d'Alpha. 6) Rejoindre le Porte-Cendres qui connaît un relais vers les autres territoires.

**Dialogue :** Porte-Cendres : « Ils croient que la pierre leur obéit. » Alpha : « Elle ne connaît que le poids. » **Checkpoints :** chantier ; appareil bloqué ; sortie. **Récompense :** protection d'avant-bras de fortune, connaissance des conduites. **Assets :** carrières, foreuse/treuil, pierre fraîche, versions intactes des fondations de statues ; I03/I07 ; plaque détachable, chaleur et poussière. **Persistance :** l'appareil saboté reste arrêté dans A04/A07 et dans le fond du présent réutilisé.

### A04 — Les mains de la forge

**Parcours natif V1 implémenté** (`AME-A-M04`) :

1. Inspecter l’établi de l’atelier.
2. Neutraliser le poste de garde de la forge.
3. Couvrir trois préparations de l’atelier.
4. Sceller le coffre de pièces préparées.
5. Ouvrir le passage de service.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** forge impériale intacte, atelier des captifs, égout technique. **But :** armer un groupe, pas seulement améliorer le héros.

**Déroulement :** 1) Entrer par le conduit appris en A03. 2) Neutraliser deux I01 et choisir entre dérober discrètement des outils ou couper les alimentations. 3) I06 tente de remettre en route une tourelle ; l'interrompre, le désarmer ou contourner son poste. 4) Défendre Main-de-Pierre pendant trois interactions courtes distinctes ; le PNJ se met à couvert entre les actions. 5) Transporter un coffre d'armes de fortune jusqu'à un chariot ; le portage est de dix à quinze secondes, sans traversée pénible. 6) Ouvrir un passage permanent vers le réseau de cages.

**Dialogue :** Main-de-Pierre : « Une lame dans ta main. Dix dans les nôtres. » Alpha : « Ouvre les coffres. » **Checkpoints :** conduit ; atelier ; coffre chargé. **Récompense :** lance ancienne et lame de fortune dans la mémoire ; progression visuelle des alliés. **Assets :** outils non humains, enclume, énergie, chariot, pièces d'armes ; fabrication courte, remise d'arme, réparation I06. **Règle :** ne pas inventer que le plasmacaster final et tous les biomasks furent fabriqués cette nuit-là.

### A05 — Un même cri

**Parcours natif V1 implémenté** (`AME-A-M05`) :

1. Reconnaître les trois sorties de cages.
2. Couper les trois relais de cages.
3. Dégager le passage des combattants.
4. Arrêter la commande de transfert.
5. Tenir le lieu de rassemblement.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 30–35 minutes. **Lieu :** trois poches de territoire reliées par l'extérieur ancien. **But :** établir la révolte comme coalition.

**Déroulement :** 1) Choisir l'ordre des trois sorties : cages des carriers, enclos des combattants, poste de transport. 2) Dans la première, briser deux relais tenus par I05. 3) Dans la seconde, empêcher I04 d'isoler les captifs libérés. 4) Dans la troisième, arrêter le transfert d'un groupe grâce à une embuscade de I02/I09. 5) Chaque réussite ajoute un groupe visible au refuge, un rôle et une scène de reconnaissance de dix secondes. 6) Réunir les trois alliés autour d'une maquette de terrain faite de pierres et de fragments techniques.

**Dialogue :** Brise-Entraves : « Les fosses ont des noms différents. Les chaînes font le même bruit. » Alpha : « Alors qu'ils l'entendent cesser ensemble. » **Checkpoints :** par poche, ordre et aides sauvegardés. **Échec :** un convoi échappé ouvre un rattrapage court ; aucun captif-clef n'est supprimé définitivement par un timer caché. **Récompense :** trois aides de coalition, chacun avec une fonction de niveau. **Assets :** trois variantes de cages/territoires à partir du même kit ; captifs libérés, signaux tactiles/visuels ; scène de groupe et routes. **Flag :** masque de coalition `1|2|4`, reprise exacte de l'ordre commencé.

### A06 — L'heure des entraves

**Parcours natif V1 implémenté** (`AME-A-M06`) :

1. Disposer les deux balises de coordination.
2. Ouvrir la commande du relais.
3. Couper les trois ancrages d’entrave.
4. Poser la dérivation de commande.
5. Protéger la commande isolée.
6. Interrompre le signal secondaire.
7. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** relais central et réseau de conduites. **But :** préparer une fenêtre de soulèvement crédible.

**Déroulement :** 1) Déployer les alliés aux trois points choisis en A05. 2) Ouvrir le relais local sous défense I03/I06. 3) Affronter I05 avec ses trois points d'ancrage : chaque lien est visible dans l'espace et coupable au corps à corps. 4) Installer la dérivation de Main-de-Pierre. 5) Protéger la commande en alternant deux salles pendant une montée de pression bornée. 6) Couper la transmission principale ; I09 tente un signal secondaire, qu'il faut intercepter ou laisser partir en contrepartie d'une défense renforcée mais bornée à A07.

**Dialogue :** Alpha : « Pas un collier de plus. Coupez. » **Checkpoints :** relais extérieur ; après duel ; dérivation posée. **Récompense :** savoir de dérivation lisible ensuite dans le présent, sans apporter l'objet physique. **Assets :** relais intacts, panneaux d'accès, liens d'énergie lisibles sans éclairs excessifs ; I05 entrave/réarme/recul, alliés activent ; silence collectif puis alarme lointaine. **Lore :** la réussite ouvre une occasion ; elle ne rend pas tous les Amengi impuissants ni toute leur technologie détruite.

### A07 — Les portes ouvertes

**Parcours natif V1 implémenté** (`AME-A-M07`) :

1. Ouvrir les commandes des premières cages.
2. Couvrir le premier passage de la coalition.
3. Traverser les gardes du grand axe.
4. Déverrouiller la porte fragilisée.
5. Tenir trois postes du passage ouvert.
6. Rejoindre les gradins de la cour.
7. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 30–35 minutes. **Lieu :** cages, grand axe ancien et portes de cour. **But :** faire vivre le déclenchement simultané de l'insurrection.

**Déroulement :** 1) Ouvrir la première série de cages ; les alliés prennent en charge le reste. 2) Traverser une rue où des groupes agissent en profondeur ; limiter les personnages pleinement simulés à ceux du combat local. 3) Aider l'une de deux équipes momentanément bloquées ; l'autre réussit plus lentement hors écran, sans perte forcée de compagnon. 4) Combattre I01/I02/I04 en groupe combiné ; attirer la charge de I07 contre une porte fragilisée pour la rompre. 5) Tenir le passage pendant trois vagues courtes avec pause visible. 6) Accéder aux gradins de la cour.

**Dialogue :** Porte-Cendres : « Les autres portes s'ouvrent. Ce n'est plus seulement nous. » Alpha : « Garde-les ouvertes. » **Checkpoints :** cages ; axe ; porte. **Récompense :** symbole de coalition, accès A08. **Assets :** portes physiques, foule en plans séparés, poussière, bannières qui tombent, armes passées ; animations de groupes, bouclier qui cède ; musique gagnant percussion et voix non linguistiques. **Règle :** pas d'effondrement urbain qui supprimerait le chemin de retour au prochain checkpoint.

### A08 — La cour sans maîtres

**Parcours natif V1 implémenté** (`AME-A-M08`) :

1. Couper le relais d’ordres de la loge.
2. Traverser les deux gardes de cour.
3. Observer le cercle du duel.
4. Vaincre le Champion de la cour.
5. Récupérer la clef du passage régent.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** arène aristocratique et gradins techniques. **But :** vaincre le champion, casser la mise en scène du pouvoir.

**Déroulement :** 1) Traverser les loges désertées et couper les ordres d'I09. 2) Affronter un groupe I03/I07 avec un allié capable d'attirer l'un des ennemis. 3) Entrer dans l'arène : I08 exige le duel. 4) Première phase sur ses deux combinaisons principales ; deuxième phase après rupture d'une lame, il utilise le bord et des projections annoncées. 5) Le public de cour se disperse ; les Hish ouvrent les accès latéraux. 6) Récupérer une clef de cour et atteindre les portes régentes.

**Dialogue :** Champion : « Ta place reste dans le cercle. » Alpha : « Le cercle n'a plus de portes. » **Checkpoints :** loges ; duel ; sortie. **Équilibrage :** pas d'adds dans la phase de duel ; récupération après projection ; reprise au début de phase avec consommables mémoire standardisés. **Récompense :** lame de prestige utilisable seulement dans le flashback, animation de parade apprise. **Assets :** I08 riche en poses d'attaque/récupération/changement de prise, lame brisée séparée, loges/podium ; SFX carapace, souffle et silence du public.

### A09 — Le dernier régent

**Parcours natif V1 implémenté** (`AME-A-M09`) :

1. Baliser les accès de la coalition.
2. Neutraliser les trois secteurs mécaniques.
3. Empêcher la reprise des machines.
4. Renverser le régent local.
5. Ouvrir les portes à la coalition.
6. Quitter la mémoire.

#### Scénario intégral prévu

**Durée :** 30–35 minutes. **Lieu :** cour monumentale intacte, moteurs sous le trône, façade sur la mer. **But :** renverser le centre de pouvoir local dans une victoire collective.

**Déroulement :** 1) Les trois alliés sécurisent des accès et empêchent les renforts ; le joueur voit brièvement leurs actions. 2) I10 ferme trois secteurs mécaniques ; choisir leur ordre. 3) Neutraliser les relais : faisceau, plateforme, porte d'isolement. I06 peut réparer une fois un appareil s'il n'est pas interrompu ; cette réparation est annoncée et non infinie. 4) Combat contre I10 dépouillé de ses machines : enchaînements courts et coups lourds de sceptre, fatigue clairement visible. 5) Dernier affrontement près de la rambarde ; issue victorieuse fixe, sans choix de préserver un empire qui annulerait l'histoire. 6) Les portes s'ouvrent et la coalition entre.

**Dialogue :** Régent : « Sans nous, vous n'avez rien. » Alpha : « Nous nous avons. » **Checkpoints :** accès ; après chaque machine ; duel. **Récompense :** victoire, accès à l'atelier et au champ de bataille ; aucune couronne impériale portable sur Alpha. **Assets :** I10 commander/esquiver/heurter/épuisement/chute, trône mobile limité, trois machines détruites, façade ; score en couches. **Lore :** notre régent est un dirigeant local inventé, pas un empereur galactique officiel dont le nom serait canon. Sa dépouille n'est pas désignée automatiquement comme la source du masque d'Alpha.

### A10 — Le Premier Chasseur

**Parcours natif implémenté, complété en production V3** (`AME-A-M10`) :

1. Constater les traces du combat collectif.
2. Prélever la carapace anonyme à l’atelier.
3. Ajuster, lier et porter les pièces ancestrales.
4. Arrêter le détachement encore armé.
5. Couper le dernier rappel.
6. Rejoindre le repère de la communauté.
7. Sceller ce fragment et rejoindre la sortie mémoire.
8. Quitter la mémoire.

**Gestes natifs V3 :** le prélèvement prend 1,6 s de simulation. Le troisième objectif contient quatre opérations ordonnées : découpe et ajustement, 2,4 s ; liaison de la carapace, 2 s ; montage des lames et de la hampe, 2 s ; ajustement du masque, 1,6 s. Une pression commence un geste ; les ticks normaux le terminent si l'appui, la proximité, les prérequis et le poste restent sûrs. Une interruption recommence ce geste, sans effacer les précédents dans la session. Le masque apparaît seulement après le cinquième geste. L'acquisition ne remet à neuf ni santé, ni énergie, ni charges ; les huit identifiants terminaux sont conservés. [Contrôleur](../../../app/game/systems/amengiAncestralAssemblyV1.ts) · [kit progressif](../../../app/game/systems/amengiPlayerKitV1.ts).

**Art et provenance V3 :** les objets produits sont une plaque thoracique brute, sa découpe, son état lié, un brassard d'os et le masque séparé. Aucun corps Amengi complet n'est incorporé à ces cinq PNG. La grande carcasse anonyme reste la provenance narrative ; le propriétaire n'est pas nommé et I10 n'est pas désigné comme donateur. Le porteur reste le rig modulaire du jeu, sans validation artistique humaine 1:1. La qualification navigateur distante d'A10 est en cours.

#### Scénario intégral prévu

**Durée :** 25–30 minutes. **Lieu :** cour après bataille, atelier ouvert, route des fuyards armés. **But :** former l'image iconique d'Alpha et achever la mémoire sans gommer sa violence historique.

**Déroulement :** 1) Courte inspection du champ de bataille où les alliés portent les blessés et reprennent les outils. 2) Choisir une grande dépouille non identifiée de la famille visuelle `alpha-neca-remains`, puis assembler l'armure et le masque avec les formes et proportions NECA comme cible de revue. I07/I08 illustrent cette famille, mais aucun de leurs noms n'est attribué au donateur. Ne pas dessiner une tête statuaire qui se transformerait ensuite en masque NECA. 3) Dernière chasse contre un détachement armé qui cherche à réactiver un relais ; rythme plus libre, combinaison des aptitudes acquises. 4) Détruire son dispositif de rappel et conclure le combat. 5) Retour à la communauté ; reconnaissance collective, sans proclamation qui prétend dater la naissance biologique de toute l'espèce. 6) Le reliquaire saute ensuite des fragments : persécutions, asservissement de vaincus et transmission de techniques sont évoqués comme une mémoire sombre, sans mission imposant de tuer des non-combattants.

**Dialogue :** Main-de-Pierre : « Nous portions leurs marques. » Alpha : « Nous porterons ce que nous avons vaincu. » Gardienne, retour au présent : « Un commencement n'est pas une loi pour tous les jours qui suivent. » **Checkpoints :** armure assemblée ; dernière chasse ; épilogue. **Récompenses :** entrée codex complète, modèle cérémoniel d'Alpha dans l'atelier si la progression principale autorise sa fabrication, technique de rupture équilibrée, arène ancienne. Pas de corps d'Alpha réincarné ni de matériel ancien gratuit à l'infini. **Assets :** grande dépouille anonyme de morphologie compatible avec les restes Alpha, coque avant/après découpe, Alpha final à contrôler contre NECA, masque séparé, poses de montage, mains/réactions alliées, relais détruit ; fondus mémoire, un thème final. **Flags :** campagne mémoire terminée, récompenses marquées une fois, monde présent restauré. **Portée du lore :** NECA décrit le prélèvement d'une grande carcasse sans nommer son propriétaire ; le choix de mise en scène demeure original au jeu.

## 6. Production des sprites, animations et effets

### 6.1 Unités de production et découpe

Chaque sprite de personnage livré contient **un personnage, une pose, un angle, fond transparent**, sans planche de vingt personnages présentée comme vingt sprites utilisables. Les objets de décor ou d'assemblage sont fournis séparément. Les planches comparatives ne servent qu'à la revue. Les membres, carapaces, tête, outils, capes, sacs, protections et insignes sont séparés lorsque le moteur modulaire le permet ; leurs pivots correspondent au corps de référence de leur famille. Une arme tenue doit avoir une variante rangée si elle reste visible sur le personnage.

Les matériaux sont étiquetés pour les modes de vision : vivant, carapace externe, métal, tissu, liquide et source chaude. Le thermique utilise une carte adaptée à l'anatomie et au matériau ; il n'est pas une simple teinte uniforme. Le bleu du décor et la chaleur des organismes doivent rester lisibles avec les palettes déjà établies du jeu. L'intensité d'une machine est liée à son état, pas au seul nom de la texture.

Nommage conseillé : `ame_p01_body_side_idle_000.png`, `ame_p01_shell_front.png`, `ame_p01_tool_hook_side.png`, `ame_p01_materials.png`. Les formats, résolutions et pivots exacts reprennent le manifeste moteur existant. Ne pas inventer une résolution « UHD » unique qui casserait les performances et la taille d'écran.

### 6.2 Bibliothèques d'animation

Le complément V2 apporte deux poses clés, télégraphie et impact, pour P01, P03, P05 et I02. Il apporte aussi un relais d'entrave, un reliquaire fermé et une citerne paria. Les huit poses et trois objets ont été générés et inspectés séparément des vingt maîtres. Les tableaux suivants décrivent les **bibliothèques complètes encore planifiées** ; ils ne sont pas un relevé de frames déjà disponibles.

Le complément V3 produit **huit images de marche pour P01** et **cinq objets d'assemblage A10**, soit treize PNG sources et leurs treize WebP de rendu. Le manifeste consigne leur inspection par l'agent d'art ; la validation artistique humaine reste en attente. Le contrôleur de marche utilise la distance réellement parcourue, les attaques et le déplacement subi ; un corps arrêté ne parcourt pas ses images sur la seule horloge du renderer. La galerie autonome a passé ses contrôles de boucle, pause, ordre, objets et affichage mobile ; cette preuve ne qualifie pas les appuis, les collisions ou le rendu en mission, encore en cours de vérification. Les trois plaques thoraciques ne constituent pas une carcasse entière, et ces objets ne fournissent pas encore toutes les animations des mains et des outils prévues ci-dessous. [Production V3](PRODUCTION_V3.md) · [galerie V3](../../../public/game/amengi-v1/production-v3/index.html) · [rapport de galerie et d'art](../../../art-source/amengi/20261209/production-v3/review/review.json) · [manifeste V3](../../../public/game/amengi-v1/production-v3/manifest.json) · [contrôleur de locomotion](../../../app/game/systems/huntAuthoredLocomotionV3.ts).

| Pack | Contenu minimal | Cibles de frames de travail | Partage et validation |
|---|---|---|---|
| `AME-CORE` | Idle, écoute, regard, marche, course, frein, demi-tour, pas latéral, accroupi, relevé, réception, recul, hit léger/lourd, chute, mort, fuite | Idle 8 ; marche 12 ; course 12 ; autres 4–10 selon action | Actions communes, trois gabarits anatomiques à valider ; pivots et amplitude adaptés à chaque famille, aucune glissade des appuis. |
| `AME-MELEE` | Télégraphe, attaque courte/longue, combo 2, récupération, garde, garde brisée, désarmement | 8–14 par attaque complète | Dégâts uniquement aux frames actives ; transitions de récupération conservées. |
| `AME-RANGED` | Lever, viser, charger, tirer, recharger, ventiler, baisser | 4–12 par segment | Main/outil et projectile alignés ; droit/gauche vérifiés. |
| `AME-TRAP` | Poser, armer, lancer, tirer câble, désamorcer, interrompu | 6–12 | Objets persistants rattachés au sol, pas à l'animation une fois posés. |
| `AME-NPC` | Parler par gestes, offrir, recevoir, réparer, soigner, se protéger, évacuer | 6–16 | P07/P09 et techniciens ; logique PNJ séparée de la table d'ennemis. |
| `AME-HEAVY` | Préparer charge, charger, collision, se dégager, bouclier avancé, attaches arrachées | 8–16 | P05/I07 ; vulnérabilité latérale cohérente avec la silhouette. |
| `AME-BOSS` | Entrée, phases, deux/trois attaques uniques, enrage contrôlé, changement d'équipement, défaite | 10–20 | P08/P10/I08/I10 ; pas de substitution par une pose fixe et particules. |
| `ALPHA-MEMORY` | Tenue initiale, protection intermédiaire, équipement final ; libérer, casser relais, porter coffre, fabriquer masque, commande groupe | Réemploi locomotion Yautja + 8–20 pour interactions | Trois étapes visuelles ; dernier équipement fidèle à la référence NECA. |
| `SKIFF` | Monter, asseoir/agripper, accélérer, virer, freiner, réception, choc, descendre, panne | Rig modulaire + 6–12 poses spécifiques | Mains et pieds sur prises ; moteur, ombre et altitude synchronisés. |

Ces chiffres sont une cible de dessin ou d'échantillonnage, pas une obligation de stocker chaque frame si le moteur utilise un rig. Chaque personnage a au moins une animation de métier exclusive et des variations de posture ; le partage des noms d'actions ne dispense pas de vérifier les trois familles de corps et ne doit pas rendre les vingt personnages identiques.

### 6.3 Inventaire des décors et objets

| Famille | Présent | Passé | Réemploi |
|---|---|---|---|
| Statues Amengi | Brisées, érodées, partie ensevelie, base creuse | Intactes ou en chantier selon mission | Même modèle géométrique et orientation ; état et habillage changent. |
| Cour régente | Sel, fissures, machines rapiécées | Matériaux entretenus, circuits complets, tribunes actives | P10/A09/A10 ; arènes The PIT après adaptation. |
| Forge | Trois îlots encore alimentés, bricolage | Ligne complète, outillage précis | P08/A04/A06 ; état des mêmes passages lisible. |
| Citernes | Fuites, mousse et dépôts | Pompes intactes, conduites propres | Connexion géographique stable et shortcuts. |
| Cages / entraves | Débris, câbles recoupés, réemploi en abris | Instruments de contrôle fonctionnels | La forme doit raconter la réappropriation, pas une réutilisation invisible. |
| Abris parias | Toiles, dalles, cuves domestiques, caisses de réserve | Absents | Kit propre à la précarité du présent. |
| Grottes d'ocre | Géologie, fragments enfouis, mêmes trois niveaux | Passages moins effondrés et carrière ouverte | Jaune humide, stalactites destructibles, poussière. |
| Route de skiff | Balises cassées, cache de pièces, stationnement | Axe de transport ancien, véhicule d'époque non défini | Pas de rétro-injection automatique du skiff Yautja dans le règne Amengi. |
| Reliquaire | Masque ancien + technologie de conservation ajoutée | Seulement les éléments matériels réellement contemporains | Objet unique attribué, invention de mémoire indiquée. |
| Trophées | Carapaces des adversaires combattus | Armure finale d'Alpha | Origine et conditions d'obtention enregistrées. |

### 6.4 VFX et SFX

**VFX nécessaires :** poussière saline sèche et humide ; projections d'eau ; fissure de carapace par niveau ; impacts sur métal/chitine/roche ; énergie des relais intacte, instable et éteinte ; boucles de câble ; charge et ventilation de faisceau ; micro-débris de stalactite ; indicateur de filet destructible ; capteur de poussière directionnel ; fumée de skiff ; changement de phase du boss ; transition de mémoire ; corruption légère de fragment ; surbrillance d'interaction compatible avec tous les modes de vision.

Le sang Amengi et sa couleur sont des choix originaux à verrouiller dans la bible graphique, pas une déduction automatique de la couleur du sang Yautja. Le sang Yautja bioluminescent conserve le système commun. Les trophées et morts réemploient les paramètres de gore du joueur ; les options ne changent pas les hitboxes ni les objectifs.

**SFX nécessaires :** locomotion Amengi sur roche/sable/métal ; frottements de coque ; outils fins ; armes courtes/lances/boucliers ; charge et ventilation ; chaînes et filets ; signaux mécaniques ; murmures de camp ; océan et vent abrité/exposé ; pompe à trois états ; skiff aux différents régimes ; grands volumes souterrains ; motif d'entrave puis rupture ; voix Amengi synthétisées ou jouées de façon non humaine et dialogues sous-titrés.

Aucune nouvelle langue complète n'est présentée comme le vocabulaire officiel Amengi. Les intitulés français sont des traductions de jeu. Les vocalisations originales évitent les voix humaines simplement ralenties qui contrediraient le gabarit.

## 7. Systèmes, sauvegarde et équilibrage

### 7.1 États de mission

**V1 implémentée :** le journal `amengiCampaignV1` conserve le propriétaire, un départ actif, les tentatives et réussites par mission, les identifiants des missions terminées et des reçus idempotents. Les prérequis produisent les états fermé, disponible et terminé du journal. Un départ doit être conservé avant le montage de HuntCanvas. Un rapport malformé, étranger, contradictoire ou rattaché à un autre départ est refusé. Un échec d'écriture garde le résultat disponible pour réessayer.

La reprise V1 recommence à l'insertion. Elle conserve l'origine réelle et les écrans de retour dans `departureContext`, y compris quand une mémoire a été ouverte depuis la côte. Elle ne sauvegarde aucune position intermédiaire, santé de boss, escorte partielle ou scène cinématique.

**Version intégrale prévue :** un état `checkpoint`, des variables de choix versionnées et un `rewardClaimed` distinct de `completed` pourront compléter ce journal après implémentation et vérification. La conception doit conserver l'idempotence ; aucune récompense ne peut être doublée lors d'une reprise.

Les flags de PNJ peuvent être `unmet`, `contacted`, `safe`, `hostile`, `unavailable`. Ne pas appeler tous les habitants « ennemis » dans les capteurs de combat. Seules les actions et affiliations effectives activent une agression. Une escouade hostile peut se replier ; elle ne réapparaît pas instantanément dans le dos du joueur après la désactivation d'un camp.

Un objectif principal ne dépend jamais exclusivement d'un PNJ mobile pouvant mourir ou d'un objet physique pouvant tomber hors de la carte. Le secours narratif est concret : lecteur laissé, autre accès, pièce récupérable au dernier point sûr. Ces secours n'ajoutent pas de récompenses en double.

### 7.2 Budget d'équilibrage initial

| Catégorie | Vitalité relative initiale | Rôle | Limitation |
|---|---:|---|---|
| Éclaireur / récupérateur | 0,7–0,9 ennemi standard du rang | Mouvement et information | Fuit ou se replie ; dégâts modérés. |
| Sentinelle / vigile | 0,9–1,1 | Pression à distance | Charge/recharge visible et couverture possible. |
| Technicien / soigneur | 0,7–0,9 | Soutien et objectif | Réparation limitée ; aucune résurrection infinie. |
| Lourd | 1,4–1,8 | Front et protection | Faiblesses d'angle/attaches ; pas un simple sac de vie. |
| Mini-boss | 2,5–3,5 | Mécanique ciblée | Maximum deux accompagnants légers pendant l'apprentissage. |
| Boss | Phases de 1,5–2,5 chacune | Synthèse | Sauvegarde de phase ; fenêtre de soin ; pas d'adds infinis. |

Les valeurs héritent du rang et du réglage de difficulté du jeu. Elles sont à tester, pas des statistiques définitives. Les ennemis n'obtiennent pas gratuitement une vision omnisciente parce qu'ils appartiennent à une civilisation techniquement avancée. Une alarme augmente la coordination, le nombre de points de passage actifs ou la vitesse de réaction dans une borne définie ; elle ne multiplie pas indéfiniment les PV.

### 7.3 Récompenses et progression

**La V1 enregistre uniquement la progression des deux arcs et leurs tentatives.** Ses récompenses d'honneur et de marques sont nulles ; elle n'ajoute aucune arme, monnaie, possession, recrue ou trophée matériel au personnage. Rejouer un parcours peut ajouter une réussite au journal, sans doubler son déverrouillage.

La version intégrale prévoit des accès, modules utilitaires, matériaux et cosmétiques du présent, ainsi que des savoirs, techniques et objets commémoratifs liés à la mémoire. Ils devront utiliser les règles ordinaires d'acquisition, les rangs et un reçu d'attribution unique. L'équipement final d'Alpha utilisé dans A10 reste un kit de mémoire ; terminer la mission ne le transfère pas au présent.

### 7.4 Raccordement à la timeline et aux compagnons

Les deux arcs natifs V1 ne font pas avancer l'époque du présent et n'accordent aucun rang. La mémoire n'invoque pas Dek ou les héros du film dans l'antiquité. Les compagnons modernes restent dans le présent ; les alliés Hish et leurs scènes collectives appartiennent au scénario intégral à produire. Si une évolution ultérieure introduit un saut d'époque ou de rang ayant un effet temporel, elle devra employer l'avertissement existant des compagnons : noms affectés, raisons et possibilité de reporter.

## 8. Matrice mission → production

| Mission | Personnages centraux | Set neuf principal | Interactions uniques | Réemploi fort |
|---|---|---|---|---|
| P01 | P01 P02 Veilleur | Piste au pied des statues | Signal/fuite | Désert, statues, capteurs |
| P02 | P01 P03 | Abris parias | Débrancher cœur, vent des toits | Rocher, loot, furtivité |
| P03 | P02 P04 P05 P06 P07 | Citernes | Désamorcer, vannes | Eau, défense, soins |
| P04 | P03 P06 avatar pilote | Canyon skiff | Poursuite / récupération | Skiff Badlands, véhicule de base |
| P05 | P03 P05 P08 P07 | Grotte à trois niveaux | Câbles / stalactites / brèche | Souterrains, grappin |
| P06 | P04 P05 P09 | Convoi | Secours / ouverture courte | Caisse, transport, combat |
| P07 | P01 P06 P09 Gardienne | Reliquaire | Prendre / restaurer | Statues, mémoires biomask |
| P08 | P01 P06 P10 P09 | Forge ruinée | Dérivation | Forge ancienne A04 |
| P09 | P02 P04 P05 P08 Veilleur | Accès de cour | Assaut coordonné | Tout le kit extérieur |
| P10 | P10 P07 P09 | Cour ruinée | Boss / conclusion | Cour ancienne A09 |
| A01 | Alpha I01 I02 I05 | Cages | Entrave / brèche | Rig Yautja, réseau relais |
| A02 | I04 I08 I09 alliés | Arène | Filet / duel / sceau | The PIT après validation |
| A03 | I03 I07 Porte-Cendres | Carrière | Machine / plaque | Fondations homeworld |
| A04 | I01 I06 Main-de-Pierre | Forge intacte | Fabrication / coffre | Forge présente P08 |
| A05 | I02 I04 I05 I09 alliés | Trois poches | Libération non linéaire | Cages, transport |
| A06 | I03 I05 I06 I09 | Relais intact | Trois ancrages / signal | P08 dérivation |
| A07 | I01 I02 I04 I07 alliés | Grand axe | Portes / coalition | Route, cages, cour |
| A08 | I03 I07 I08 I09 | Cour-arène | Duel à lame brisée | Arène A02 |
| A09 | I03 I06 I10 alliés | Cour intacte | Trois machines / régent | P10 structure |
| A10 | Alpha final alliés, détachement restant | Atelier ouvert | Montage masque / mémoire finale | A04, A09, reliquaire |

## 9. Critères d'acceptation de la version intégrale

Ces critères évaluent l'aboutissement complet de la bible. La V1 native conserve son périmètre explicite : vingt parcours implémentés, reprise à l'insertion, kit isolé et progression sans récompense matérielle. Sa recette navigateur est suivie dans le document d'intégration ; elle ne valide pas automatiquement les éléments ci-dessous.

1. Les vingt fichiers de personnage sont distincts et identifiés ; aucun ID n'est une simple recoloration d'un autre. Les sources visibles et les reconstructions sont distinguées.
2. Chaque personnage annoncé animé possède sa locomotion, ses attaques ou interactions, ses hits et ses transitions ; les appuis, mains et armes sont vérifiés en contexte moteur.
3. La version intégrale des vingt missions possède un début, ses objectifs, une fin, les checkpoints intermédiaires prévus et les récompenses attribuées une seule fois. La V1 reprend à l'insertion et conserve uniquement la progression des arcs.
4. Les deux campagnes fonctionnent indépendamment une fois la mémoire ouverte ; P10 n'exige pas secrètement de terminer A10.
5. Sortir d'une mémoire restaure l'inventaire et les compagnons du présent. Une reprise sur récompense ne duplique pas d'objet.
6. Les NPC défensifs et les ennemis sont distingués ; aucune attaque automatisée du compagnon ne détruit un PNJ de dialogue simplement parce qu'il est Amengi.
7. Les routes et sorties sont franchissables avec les équipements minimums du rang ; aucune possession du grappin n'est imposée si un chemin était promis au sol.
8. Les transitions de vue conservent les positions, directions et collisions ; les gros personnages ne restent pas bloqués sous les abris.
9. Le skiff possède contrôle, collisions, sauvegarde, rappel, pose pilote, son et stationnement ; une illustration de skiff seule ne valide pas le véhicule.
10. Les décors du passé et du présent partagent une géographie reconnaissable ; les statues conservent le même axe et les mêmes proportions.
11. Les modes de vision lisent correctement carapace, corps, métal et énergie ; aucun ennemi invisible n'est omniscient sans comportement explicite.
12. Les sous-titres, annonces de danger, option d'aide au skiff, réduction de flash et réglages de gore sont testés avec les objectifs inchangés.
13. Les équipements d'Alpha initiaux et finaux sont chronologiquement distincts ; aucune arme future n'apparaît dans A01 par héritage de l'avatar actuel.
14. Le codex attribue le lore d'Alpha à la continuité NECA, les statues au film/commentaires du réalisateur et les campagnes originales au jeu.
15. Le rapport final de livraison sépare ce qui est conçu, dessiné, animé, intégré et effectivement testé.

## 10. Relecture culturelle des protagonistes

Cette passe applique les dossiers du projet `culture-yautja/README.md`, `RELECTURE_DES_CREATIONS.md` et `ALPHA_ET_AMENGI.md`. Les usages et conséquences restent attribués à un lieu, un mandat et des témoins. Le refuge nommé Kaail et l'arène 164 déjà existants sont des hommages ; leur nom ne permet pas de les annoncer comme le lieu historique authentifié de la révolte. Les décors de mémoire proposés sont des reconstitutions originales.

| Personnage | Motif propre et ce qu'il sait | Autorité / limite | Geste qui rend le choix visible | Conséquence vérifiable |
|---|---|---|---|---|
| Veilleur de la rive | Il a accepté le passage de trois chasseurs et le premier est revenu avec une attache arrachée ; il connaît la route, pas encore l'auteur du vol. | Mandat local de sécurisation des voies, pas pouvoir de juger toute une espèce. | Il compare l'attache rapportée à la marque laissée sur la borne et remet une balise au joueur. | Le registre donne d'abord une route manquante ; il ne nomme les Amengi qu'après une rencontre confirmée. |
| Gardienne du reliquaire | Elle sait reconnaître les couches de réparation du dispositif ; elle n'a pas assisté à la révolte. | Entretien et lecture des archives du clan ; elle peut contester une attribution trop certaine, pas proclamer toute la mémoire vraie. | Elle détache le module récent et le pose à côté de la coque ancienne avant de les reconnecter. | Le codex distingue objet attribué, module ultérieur et scène reconstituée. |
| Avatar du présent | Il veut rouvrir une route et peut souhaiter une prise personnelle. Ses informations sont celles de ses observations et des échanges compris. | Il exécute le mandat de son clan ; tout accord durable avec un camp doit être reconnu par ce clan dans l'épilogue. | Devant la pompe menacée, il peut laisser une cible fuir pour fermer la vanne ; la caméra garde les deux enjeux visibles. | Le rapport attribue la fuite, la conduite sauvée et les participants réels, sans récompenser une mise à mort inventée. |
| Soigne-mue | Elle voit les blessés et la baisse d'eau ; elle ignore l'identité véritable du chasseur sous son masque. | Elle peut céder l'usage de son passage, pas parler au nom de tous les camps. | Elle pose son outil au sol, montre la jointure fendue puis le conduit encore alimenté ; elle reprend l'outil après retrait de l'arme adverse. | Le passage est ouvert par elle et son stock reste présent ; le PNJ n'obtient pas soudain un statut de membre du clan. |
| Archiviste | Il a vu les ordres du prétendant et possède des plaques locales ; il ne détient pas toute l'histoire des Amengi. | Il peut remettre ses archives, pas garantir l'authenticité de chaque image du reliquaire. | Il ferme l'étui quand un garde exige la remise, puis l'ouvre de lui-même après le combat. | Le journal inscrit une remise volontaire et la provenance des plaques. |
| Alpha | Il observe ses gardiens et rassemble des captifs capables d'agir avec lui. La stratégie et l'attente font partie de sa force. | Leader reconnu par ceux qui acceptent son plan ; son nom ne remplace pas leur décision. | En A05, il montre une route puis attend que chaque allié place sa propre pièce sur le plan avant de donner le départ. | Les trois ouvertures d'A07 portent les contributions des alliés ; le dernier coup du joueur ne s'attribue pas tout le mérite. |
| Brise-Entraves | Elle connaît les cages et veut ramener ceux qu'elle a déjà tenté de libérer. | Décision sur sa route, pas obéissance aveugle à tous les ordres. | Elle refuse le chemin du duel quand elle entend le cri de sa cage ; Alpha voit le geste et choisit qui couvre l'autre voie. | Sa progression est visible ; les blessés qu'elle prend en charge restent les mêmes à la scène suivante. |
| Porte-Cendres | Il a traversé les relais et sait lesquels répondent encore. | Signaux uniquement aux alliés à portée ou réellement équipés d'un relais. | Il attend le retour du signe de Main-de-Pierre avant de rabattre sa balise. | Les alliés ne se déplacent pas tous au même instant sans réception du signal. |
| Main-de-Pierre | Il maîtrise les outils disponibles, connaît leur usure et limite ce qu'il promet. | Réparation et brèches ; il ne sait pas fabriquer toute technologie future. | Il essaye une attache, constate le jeu et exige une autre pièce avant de porter le coffre. | L'arme fabriquée porte sa réparation et le jeu n'efface pas cette usure à l'image suivante. |

**Paroles et compréhension :** les citations françaises sont des sous-titres de script. Au premier échange avec un Amengi, le joueur ne bénéficie pas automatiquement d'une traduction courante. P03 repose d'abord sur l'objet, le geste et quelques termes récupérés ; P06 peut fournir un lexique limité dans le lecteur. Les échanges plus détaillés de P08/P10 nécessitent ce lecteur ou une médiation explicite. Une option d'accessibilité peut afficher davantage de sens au joueur sans attribuer cette connaissance exacte au personnage.

**Témoins et réputation :** aucun malus global d'honneur n'est écrit uniquement sur la base de l'espèce d'une cible ou d'une récompense manquée. Toute conséquence suit un acte enregistré, la personne qui l'a vu ou reçu et la règle déjà documentée du clan jouable. La voie de bannissement P10 est une proposition au responsable local, avec un passage de validation dans l'épilogue ; le personnage du joueur ne devient pas roi du homeworld par une option de dialogue.

## 11. Notes de continuité pour l'équipe

Les statues Amengi constituent un lien fort avec *Badlands* parce que le réalisateur les identifie directement. Elles ne suffisent pas à certifier vingt designs originaux « officiels ». L'enthousiasme pour cette connexion doit se traduire par des gabarits cohérents, des lieux lisibles et des combats concrets.

La campagne présente est une histoire de chasse, d'infiltration, de reprise de routes et de rupture de machines. Les dialogues et archives soutiennent ces actions. La campagne ancienne est une libération collective ponctuée de combats, d'alliances et d'attaques coordonnées. Ni l'une ni l'autre n'est une suite d'enquêtes statiques ou de terminaux à lire.

Le dénouement ne prétend pas résoudre tout le sort des Amengi dans toute la galaxie. Il conclut les actes d'une faction et ouvre des usages durables de cette région du homeworld. Les ajouts restent localisés, raccordables au DLC et compatibles avec les futures décisions de chronologie du projet.

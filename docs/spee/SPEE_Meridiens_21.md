# SPEE 21 · Méridiens

## Le trajet du joueur

Le pilote choisit son lieu depuis l’orbite, garde la main sur le trajet et peut revenir au vaisseau de clan sans abandonner sa partie. Les commandes dépendent du lieu. Une même touche peut servir à différentes actions dans le vide, au sol ou à l’atelier. L’indication près de la cible fait foi.

### Sur Terre

- Depuis l’atlas, cherche une ville, un quartier, un sommet, une île, un lac ou des coordonnées. Pour isoler un homonyme, ajoute le pays après une virgule. « Cervin, Suisse » et « Mont Fuji » fonctionnent aussi hors ligne dans la version avec médias. Les noms proches deviennent sélectionnables à mesure que le globe grossit. La résolution du fond peut monter à 4 096 pixels selon le budget graphique.
- Une fois sur place, les données voisines arrivent par étapes. La rotation de la caméra ne vide pas les alentours. L’atlas hors ligne fournit les terres, les bassins, les contours, les lieux, l’habitat, la densité de population et les eaux. Une nouvelle couche prend la relève quand elle est prête.
- Avec les services de carte disponibles, les plans de bâtiments et les voies d’OpenStreetMap prennent la priorité. Les emprises complémentaires d’Overture sont recherchées par plages d’octets. Les quartiers déduits de la densité et de la hauteur moyenne sont des estimations. Les détails d’étage et les meubles générés le sont aussi.
- À pied, approche d’une rame à l’arrêt pour monter, descends à un autre arrêt et cherche les entrées de tunnel praticables. Sur les bâtiments accessibles, les escaliers peuvent rejoindre la terrasse. Un relevé local PLY ou GLB peut apporter une géométrie mesurée. Le relevé doit être autorisé et placé dans le bon repère.
- Déplie la ligne du relevé sous « Zoom local » pour lire la maille disponible et les deux hauteurs au point visé. La carte attend la fin de chaque grille avant de remplacer son ombrage. Un changement de cible peut annuler la lecture précédente.
- Dans les secteurs Copernicus, la carte suit la pente réelle du modèle de surface. Sur certaines cimes, un repère permet d’estimer une pointe que le radar a lissée. La mention « crête estimée » signale cette adaptation et la fiche conserve la mesure d’origine. Un repère de sommet ne garantit aucune zone sûre pour poser ton appareil.
- Au zoom rapproché, les 79 repères de relief embarqués disposent aussi d’images Sentinel-2. Déplie la source de l’image pour connaître sa date. Le chargement commence au choix de la cible ou à l’approche. La même image accompagne la descente. Une orthophoto locale ou aérienne plus précise peut la recouvrir. La couche du dessous reste visible dans les zones sans données.
- En vol ou à pied, ouvre « Pause » puis « Relief local ». La hauteur ellipsoïdale du pilote est égale à son altitude au-dessus de la mer plus l’ondulation du géoïde. À 120 km, la navette passe d’un repère à l’autre sans déplacer sa caméra.
- Pour charger un dossier HGT local, choisis d’abord sa référence verticale. SRTM utilise en général EGM96 et Copernicus GLO-30 utilise EGM2008. L’option WGS84 concerne les hauteurs déjà mesurées depuis l’ellipsoïde. Les fichiers d’origine restent intacts.
- Le relief en ligne se règle au même endroit. Mapzen prépare les environs. Les mesures Copernicus arrivent au choix de la cible ou sous 15 km de hauteur. Aux bords de la couverture, une grille plus large prend progressivement le relais. Les mesures n’interrompent ni l’atterrissage ni la marche. Le navigateur peut retenir les fenêtres visitées pour un retour hors connexion.
- Dans l’Antarctique, vise 80,22000° S et 179,99700° E sur la plateforme de Ross. La glace permanente porte le vaisseau si l’aire est praticable. Remonte vers 77,72300° S à la même longitude pour atteindre le front marin. La carte et le vol indiquent le type de surface. Dans « Relief local », la rubrique Antarctique donne le nombre de secteurs détaillés en mémoire.
- Au ras de l’eau, approche le front à faible vitesse. Si le nez ou le flanc menace de toucher la glace, « Front glaciaire · remonte la coque » apparaît. Prends de la hauteur avant de poursuivre. Les plateformes permanentes ne fournissent aucun affleurement à exploiter.
- Le niveau moyen de la mer sert de zéro. Un point à −85 m peut être sec. Pour décider du poser, la simulation examine l’eau, le relief et l’espace sous les patins. Les sondages de terrain destructifs restent exclus sur Terre.

Les [fiches des levés et des licences](SPEE_Terre_Sources_21.md) détaillent la résolution, la couverture et les limites de chaque couche. Une position WGS84 et des distances en mètres ne garantissent pas la forme réelle d’une façade ou le contenu d’une pièce.

### Lire le milieu au sol

En vol ou à pied sur la Terre, mets le jeu en pause et ouvre **Écosystème**. Le nom régional vient de la carte RESOLVE. La maille affichée indique si le secteur détaillé est chargé. **Relief local → Écorégions** précise combien de secteurs sont en mémoire. Un balayage de terrain donne aussi la famille de milieu.

Sur la côte californienne, regarde au-dessus des taillis pour distinguer les grands séquoias. Les racines des palétuviers donnent plus de largeur au pied des arbres des Sundarbans. Dans le Kimberley, les eucalyptus partagent la savane avec les boabs. Les marais des Everglades, les forêts boréales et le Sonora disposent respectivement de cyprès chauves, de bouleaux et de saguaros. La [fiche des sources](SPEE_Terre_Sources_21.md) explique ce qui est mesuré et ce que simule le jeu.

### Marcher dans la végétation

En sortie de navette, approche à pied d’une limite de culture, d’un bois ou d’une plage. Le sol nu laisse apparaître des mottes, des feuilles, du sable ou des pierres. Le couvert local et la hauteur d’eau guident le choix. Une matière plus précise apparaît progressivement à mesure que le sol occupe l’écran. Les parcelles et les routes déjà relevées gardent la priorité.

Dans l’herbe, recule d’un pas pour voir les tiges se relever. Chaque pied laisse le couvert couché pendant environ 3,2 secondes. Le rayon des touffes animées atteint 30 m en automatique et 44 m en qualité haute. En qualité économique, les petites rosettes et les graminées basses restent visibles. **T** écarte les grandes herbes du rendu thermique. Les pas ne creusent pas la Terre.

### Suivre un animal sur Terre

Sur la piste, regarde la forme des traces. Une empreinte de félin, les longues pattes d’un animal qui bondit et la sole arrondie d’un éléphant donnent des indices différents. Avec le masque en place, vise une trace de près en optique et presse **L**. Chaque relevé utilise cinq points. Passe en thermique avec **T** pour chercher l’animal dans les herbes. Vise-le et presse à nouveau **L**. Le **carnet** (**K**) rapproche les deux observations si elles se rapportent au même individu.

Le nom du modèle, le nom scientifique et le nombre d’observations GBIF dans la grande maille permettent de distinguer la rencontre jouée des relevés régionaux. « Habitat simulé » indique qu’aucun relevé du filtre n’a été trouvé pour ce taxon dans cette maille. Dans l’ouest de Madagascar, cherche par exemple les makis à front roux. Les rencontres varient avec l’endroit, l’heure et les déplacements des groupes.

Les silhouettes lointaines et les modèles détaillés partagent l’orientation et le gabarit. Le moteur prépare les animaux dans toutes les directions et conserve les espèces actives quand le chasseur se retourne. Il relâche les anciens modèles à mesure que le groupe change. Les anciennes pistes du carnet sans identification précise gardent leur libellé de famille.

### Largage en vol libre terrestre

Au-dessus d’une zone sèche, choisis le mode de sortie puis stabilise la navette avec **X**. **E** confirme le départ. La touche **3** ramène aux commandes de la navette tant que la charge est en soute. Le largage se joue sur la carte déjà sous la coque.

| Choix | Hauteur au-dessus du terrain | Déplacement latéral maximal | Retour |
|---|---|---|---|
| **1** · Capsule récupérable | 55 à 15 600 m | 24 m/s | Au sol, **R** retrace le chemin. Devant les portes, **E** ramène la capsule et son passager à la navette. |
| **2** · Harnais | 55 à 3 600 m | 16 m/s | **H** appelle le treuil. La charge peut être redéposée en cas d’annulation. |
| **4** · Drop Spear | 55 à 120 000 m | 4,5 m/s | Une fois les trois pétales ouverts, sors par l’intervalle avant. **H** demande la récupération du chasseur seul. |

Pendant la chute, déplace-toi avec **ZQSD** ou **WASD**. **Maj** donne la pleine vitesse. **V** alterne la vue extérieure et la vue du pilote. **Espace** freine tant qu’il reste enfoncé, **E** maintient un palier, **C** relance la descente. **F** accélère le temps sur une trajectoire verticale dégagée. Les manœuvres, les derniers 170 m, le déploiement et la récupération reviennent au temps réel. **X** inverse le rail de départ ou freine et remonte la charge en vol.

La navette accompagne le largage puis reste à 32 m de la zone. La capsule contrôle ses quatre pieds, ses portes et le passage de sortie. Le harnais demande moins de largeur. La Drop Spear contrôle aussi la place nécessaire aux trois bras. Surveille la pression de l’air, la vitesse verticale et les avertissements du masque. Une rive, un toit, la végétation, une pente ou la météo peuvent imposer un déport ou une récupération. Le rapport de mission attend la fin de la remontée. Après une capsule le pilote reprend la main à 32 m, après le treuil à 16 m.

#### Capsule à usage unique

Le modèle 23 du catalogue de mobilité mesure **3,10 m de haut pour 1,10 m de diamètre fermé**. Le rang Blooded permet d’installer son module orbital à la forge du bord. L’installation appartient au chasseur et à la coque utilisés. Elle suit la sauvegarde. Sélectionner une autre coque ou changer de chasseur ne transfère aucun module.

Un largage interrompu en vol garde la cartouche. L’impact consomme l’unique tir de cette sortie terrestre. Les trois protections restent sur place après l’extraction. Leurs intervalles restent praticables. La balise s’éteint une fois le chasseur à bord. L’onde visible au contact n’endommage aucun terrain terrestre.

Le profil de vol de la Drop Spear est un réglage de jeu. Sa masse de 495 kg, son freinage de 38 m/s², son seuil de pression dynamique de 28 kPa, son coefficient de traînée, les hauteurs d’emploi et l’effet thermique sont des choix de simulation. Le freinage anticipe la densité des couches inférieures de l’atmosphère. Les corridors des missions préparées au hangar conservent leurs propres consignes de pose.

### En dehors du système solaire

Les forages voisins sont réunis par sites. Les galeries, les habitats modifiés, les agglomérations et les épaves appartiennent au système où l’équipage les a laissés. Au retour, le temps écoulé entre dans l’évolution de la population et des métiers. Un système modifié peut passer sur disque quand le pilote le quitte.

Chaque partie possède son index de systèmes. Une écriture interrompue garde la version précédente. Une copie ancienne ouverte ailleurs ne doit jamais écraser une version plus récente. Le nombre de systèmes sur disque dépend du stockage disponible. Les plafonds de sécurité de chaque page, de la partie active et des sites restent en vigueur. Un refus de stockage demande de sauvegarder ou d’exporter avant de fermer.

Les petites parties restent transportables en JSON. Au-delà de 192 pages ou de 6 Mio d’archives en mémoire, l’export emploie le format `.spee`. Il se lit par morceaux. Pour transférer l’expédition, garder le fichier complet.

### Sauvegarde du chasseur

La [fiche des registres](SPEE_Registres_21.md) décrit les 24 registres emportés avec la partie, la reprise des anciennes données et la différence entre les copies de mission et d’expédition complète. Vérifie l’honneur et les trophées dans l’aperçu avant de créer une copie.

### Dans les cinq réserves

Au conseil, choisis le monde, le lieu de dépose, la doctrine, les proies et leur avance. Le clan propose le parachute, la capsule et le transport lourd. La première vue suit une proie, puis le paquetage. **E** accélère cette attente jusqu’à seize fois. Le temps normal reprend avant la descente du chasseur.

À la séparation, **ZQSD** ou **WASD** infléchit la trajectoire. L’altimètre indique la hauteur au-dessus du sol. Le freinage dépend du moyen retenu. La voile et la capsule laissent un espace de dégagement pour la marche. **X** propose le repli, un second **X** abandonne la chasse et **E** continue. Recharger une partie annule cette demande de repli.

Une proie immobilisée peut être capturée en maintenant **E**. Une fois la chasse terminée, suis le relèvement du vaisseau. **E** embarque à proximité. Décolle au manche ou utilise **N** pour assister la remontée. Un second **N** rend la main. Quitter la surface avant la fin de la traque compte comme un abandon.

En orbite, **H** engage le retour au système solaire. Une fois sur place, **H** permet de rejoindre le porteur à son mouillage. Tu peux reprendre les commandes et reporter l’amarrage. Le bilan reste dans la partie jusqu’à sa lecture au hangar. La chasse en réserve ne rapporte aucun honneur. Une reprise ne distribue jamais deux fois les fournitures.

Les durées du [catalogue de largage](../../app/game/systems/reserveHuntDeploymentV1.ts) donnent 5 s sous voile, 4,4 s en capsule et 5,6 s en transport lourd entre séparation et contact. L’échelle de distance de la réserve donne 60 m à la séparation. La dérive, les suspentes, le paquetage et les dégagements sont des interprétations 3D. Le conseil de la grande salle reste accessible en jeu libre. Les contraintes de rang, de stase et de chargement de la campagne 2D ne sont pas toutes transposées. Le départ du conseil commence sur les lieux du largage. Le trajet depuis le système solaire reste accessible en vol libre.

### Sur le vaisseau de clan

| Lieu | Action | Vérification |
|---|---|---|
| Ascenseur extérieur | Sortir en scaphandre, quitter la passerelle avec J, parcourir la carène. F et G font défiler les points d’intervention. | Le câble suit le trajet et la réserve tient compte du retour. Sept points de service sont accessibles. |
| Salle des machines | Affecter un technicien, choisir l’urgence et suivre la réparation. | Les pièces sont décomptées à la réussite. Le travail de coque exige un constat extérieur pour une remise en état complète. |
| Infirmerie | Suivre les rescapés, traiter une blessure, choisir une récupération naturelle ou confirmer une reconstruction. | La partie conserve les soins et les suites d’une blessure. |
| Passerelle et combat | Repérer un appel de détresse, approcher sous contrôle manuel et passer le sas quand la distance et la vitesse le permettent. | Les impacts emploient les coques et les départs de tir. N change le grossissement optique. |
| Transport en détresse | Explorer les coursives, rejoindre les consoles et guider les survivants vers le sas. | Le même transport ne produit pas une seconde récompense au retour. |
| Vivarium tribord | Consulter les six enclos, nourrir, soigner, héberger ou relâcher les bêtes. | Le gabarit de l’animal et la capacité du véhicule limitent le transport. Le registre conserve origines et parenté. |

### Masque, corps et compagnons

- Au sol, M permet de manipuler le masque ou de le reprendre à proximité. Maj + M sert à le déposer. Le modèle au sol conserve son état et ses coordonnées. Tant que le masque manque, ses visions sont indisponibles.
- Dans l’arsenal, 106 vues proviennent des modèles du jeu. Quatre planches de 420 × 154 pixels par case se chargent à l’ouverture. Une case absente est recalculée par le moteur si le matériel le permet. Le [générateur](../../scripts/make-spee-armory.mjs) réutilise la caméra, l’éclairage et les modèles de l’armurerie.
- La forge propose les pièces compatibles issues des quinze tenues spéciales du registre, six finitions et quatre options de dos, équipement d’origine compris. L’aperçu conserve les proportions du porteur. Une finition ne confère aucun bonus caché.
- Pour une capture, observe d’abord la proie et attends une situation autorisée avant d’utiliser Maj + X. Les soins, la place libre et le retour à bord comptent autant que la prise.
- Le Tournoi des Bêtes propose un entraînement monté et une épreuve chronométrée. Le pilote franchit les portes, choisit ses virages et saute les obstacles. La partie retient le résultat et le harnachement gagné.

### Dans la capitale et les dix régions

P ouvre le plan. E sert à franchir un seuil ou à s’adresser à l’occupant. La capitale compte 19 bâtiments publics et 24 demeures visitables. Les pièces, les services, les témoins et les preuves de l’enquête s’appuient sur les règles de la campagne. Les habitants des lieux de vie sont protégés.

Les dix régions comprennent chacune un village, des trajets à pied, des habitants et des haltes. Les 60 sites du grand plan comprennent dix camps, vingt vigies, vingt caches et dix archives. Les connaissances rejoignent le registre après visite. Les camps permettent une récupération par expédition.

Vingt foyers régionaux ont trois zones d’usage. Près d’une maison, H ouvre le foyer. Les droits, les objets déposés, l’accueil des invités, les départs et les déménagements appartiennent à cette partie. Le visiteur doit atteindre le lieu avant que sa scène puisse commencer.

### Contrats des clans

**P → Contrats** ouvre le journal depuis la cité ou un territoire. Chaque fiche situe le commanditaire et les villages sur le plan. Les traits lumineux suivent les routes d’approche. La distance annoncée est la somme des segments à vol d’oiseau, du seuil aux places des villages puis au seuil de départ. Le détour par les ponts ou par un passage praticable peut allonger le trajet.

| Commanditaire | Lieu de signature et de remise | Contrats | Marques de clan |
|---|---|---:|---:|
| Artisane du marché | Halle d’équipement des délégations | 22 | 602 |
| Soigneuse des délégations | Soins, accueil et repos | 2 | 92 |
| Officier des quais | Contrôle, inspection et relève | 3 | 176 |
| Conservatrice des marques | Registre des marques | 2 | 102 |
| Maîtresse des parures | Préparation, inspection et matériaux | 3 | 170 |

1. Approche du commanditaire et parle-lui avec **E**. Choisis **Contrats → Ici**. Tu peux suivre plusieurs demandes pendant une même patrouille.
2. Pars après avoir signé. Si tu as déjà commencé la visite du village, remets ce premier rapport et demande un carnet vierge au pisteur. Le plan permet aussi de rétablir le guidage après un détour. Pour gagner la Réserve, remets d’abord un rapport au Désert de Verre.
3. Accomplis l’action demandée. Pour une observation, suis les trois traces puis reste entre 4,83 et 12,65 m de l’animal pendant 1,5 s avant de consigner ton relevé. Pendant l’épreuve, écarte-toi de l’axe des charges et attends l’ouverture pour toucher l’animal.
4. Retourne au guide de chaque village pour faire confirmer le rapport. Le cap passe à l’étape suivante puis revient au bâtiment du commanditaire. La rubrique **Récits** suit les huit chapitres des *Balises du retour* et de *La mesure du chasseur*. Un chapitre exige la remise du précédent.
5. Présente les rapports en personne. Les 32 remises valent 1 142 marques au total. Chacune paie une seule fois. À ces gains s’ajoutent deux marques par patrouille rapportée, même quand aucun contrat ne la réclame.

Quitter le journal conserve la demande et les preuves. Mettre la demande de côté chez le commanditaire conserve son historique, mais sa reprise exige une nouvelle sortie. Le solde se recalcule à partir des remises et des achats de la partie.

### Hangar des convois

1. Dans la capitale, va aux **Forges profondes**. Approche-toi du responsable, presse **E** et ouvre le **Hangar des convois**. L’initiation au Grav-Sled est accessible dès le premier rang. Tu peux annuler ta réservation au comptoir.
2. Sors à pied. La flèche te conduit au dépôt par le ravin et le gué. Compte **969 m** par les lacets. Le trajet reste libre. Si tu reviens de l’autre rive, le plan peut redonner le cap vers les Forges.
3. À moins de trois mètres de la machine, presse **E** pour monter. **ZQSD** ou le stick gauche commandent le déplacement. **Maj** ou le clic du stick gauche donnent de la poussée. **Espace** ou la gâchette gauche freinent. **V** alterne guidon et poursuite. Avec la carcasse attelée, une troisième vue en hauteur montre toute la remorque. Le pilote garde la main, y compris au chargement.
4. Franchis les deux premières balises, immobilise-toi au quai et charge avec **E**. Passe la troisième balise. Au dépôt, arrête-toi, décharge puis confirme la remise. Le clan exige au moins 50 % de coque et dix secondes de conduite. La sortie dure au plus vingt minutes.
5. Pour renoncer, arrête-toi et confirme deux fois avec **X**. Hors dépôt, seul l’engin est remorqué. Le pilote reste sur place. Les prêts sont récupérés gratuitement. Pour un châssis personnel, la distance et les chocs déterminent la dette à régler.

Les traits turquoise au sol indiquent un itinéraire possible. L’anneau orange et la flèche désignent la prochaine opération. Les deux porteurs en service occupent leur propre voie. Dans le **Ravin des Anciens**, attends le dégagement de la voie au feu orange. Le gabarit rouge au quai signale un attelage impossible. Oriente le nez vers le bord proche en gardant de la place derrière le véhicule. Prends les virages au large pour protéger la remorque. Les anneaux turquoise indiquent l’avant du plateau. Les feux rouges s’intensifient au freinage. Sous 60 % d’intégrité, les voyants ambre s’allument près du chargement. Le clan refuse une épave dont l’attelage revient avec moins de 35 % d’intégrité.

| Machine | Longueur × largeur × hauteur au repos | Accès et usage |
|---|---|---|
| Grav-Sled | 2,30 × 0,80 × 0,35 m | 25 kg. Un tour réussi donne le permis. Au rang Blooded, un tour d’initiation réussi donne aussi droit au châssis, avec son usure. Retire-le aux Forges. |
| Glisseur de clan | 4,20 × 1,50 × 1,45 m | 420 marques. La première livraison rapporte 30 marques et donne droit à un échangeur. Le ravin des épaves fournit une pièce de blindage. |
| Porteur de trophées | 3,40 × 1,80 × 0,90 m | Une prise exposée permet le prêt pour le coffre de 75 kg. Le porteur personnel accepte aussi la carcasse de 150 kg sur mandat des Anciens. |
| Glisseur des dunes | 5,40 × 2,40 × 1,10 m | Permis et rang Blooded. Après la victoire sur la Matriarche de Serekh-9, retire le Skimmer au comptoir. La piste des dunes impose le vent de travers et un chargement de 25 kg. |

Le comptoir permet de repeindre la coque, les liserés et les feux, de recharger, de réparer et d’installer quatre modules de trois niveaux. Chaque exemplaire garde son état. Pour une carcasse complète, choisis entre la restituer au clan ou financer sa restauration. Le châssis restauré revient avec 20 % de coque et 5 % d’énergie.

À bord du vaisseau de clan, accroche une prise honorable. Devant le mur, ouvre **Trophées**. Avec le permis, le rang Blooded et 120 marques, confirme l’agrandissement. Deux alcôves en hauteur portent la capacité de 48 à 72 supports et le porteur entre au registre des Forges. Les prises suivantes restent dans le livre. Les meilleures gardent les places à hauteur du regard.

Les dimensions viennent de l’onglet `Modeles_50` du [classeur de mobilité](../../production/mobility-20261108/Yautja_Mobilite_Gameplay_20261108.xlsx), lignes des modèles 3, 5, 8 et 19. Les volumes, articulations et éclairages sont des interprétations 3D des planches du jeu. Le tracé d’exercice et son attelage reprennent les règles des parcours V1 et V24. La conversion spatiale reprend la foulée de la monture au galop dans le tournoi V156. Cette aire d’exercice mesure environ 164 × 101 m.

### Passage des Racines

Sur la chaussée des Racines, rejoins le Hunter Speeder de formation. Lis les consignes, charge le capteur, allume la machine et réussis l’essai de freinage. Prends le bon côté des racines pour atteindre le quai opposé. Remets le capteur, charge le relevé scellé et rapporte-le. V alterne le guidon et la vue arrière. La coque mesure 4,80 × 1,70 × 1,00 m suivant le modèle 6 du classeur de mobilité. Le prêt local et la propriété en campagne sont distincts.

### Carnet de surface et voies des réserves

Le [registre planétaire](../../app/game/systems/planetaryDestinationsV1.ts) couvre 92 destinations dans les 18 systèmes du jeu. Il distingue 40 mondes de reconnaissance, huit territoires de chasse et 44 observations orbitales. Le carnet respecte ces autorisations. Une lune visitable en vol libre conserve cette faculté. Les coordonnées des sites sur les planètes de fiction, la profondeur des voies et les deux aires de pose sont des créations du jeu.

Pour une première sortie, rejoins le système d’Oseris. Découvre les corps avec le balayage, puis choisis **Oseris-II** comme destination locale. Le menu **Y** permet aussi de viser un corps du système courant. Pilote ou déclenche ton saut avec **J**. Arrivé en orbite, ouvre **1 · Carnet de surface**.

1. Choisis la région et la voie. Le tracé turquoise du carnet indique le parcours choisi. Le rectangle orange correspond au danger de la voie basse. Inscris la sortie. Le vaisseau reste à sa position.
2. Pilote jusqu’aux coordonnées du carnet ou commande le saut local de **7 %**. Sa trajectoire tient compte de la rotation et de l’inclinaison de la planète. Une nouvelle pression sur **J** ou un freinage l’interrompt. À l’arrivée, le survol suit la rotation jusqu’à une poussée du pilote.
3. Presse **N** pour entrer dans l’atmosphère. Garde le cap ou reprends le contrôle de l’altitude. Sous 40 m, pose-toi avec **E** dans le cercle de 9 m. Presse **E** pour sortir. Une pose hors de ce périmètre laisse le relevé en attente.
4. Suis la boussole. Reste immobile au camp pendant quatre secondes pour reconnaître l’abri, huit pour installer un kit et deux pour vérifier un camp établi. Le tracé cyan passe par les hauteurs, le tracé ambre traverse le danger périodique. Dans une galerie, franchis le même seuil en entrant puis en sortant.
5. Avec le masque, relève l’indice puis le repère avec **X**. Pour identifier un contact vivant, tourne-toi vers lui à moins de 3,83 m, sans obstacle. Évite sa trajectoire d’attaque. Ses blessures et les observations se conservent. La reconnaissance ne distribue ni points d’honneur ni trophées de chasse.
6. Récupère la cache et active la balise de retour avec **E**. Passe le point de retrait, remonte dans la navette avec **E** et rapporte le relevé en orbite avec **N**. La première cache extraite de chaque région donne un kit sur cette planète. Le rapport ouvre la région suivante. Une nouvelle sortie peut partir d’un camp déjà établi.

Une partie garde une seule sortie en cours. Tu peux reprendre ton vol et revenir plus tard. Pour renoncer, ouvre le carnet en orbite et confirme le repli. Un camp installé et les observations subsistent. La cache doit revenir en orbite pour compter. Le registre est indépendant de la sauvegarde de campagne.

#### Origine et contrôles du carnet

Les [régions](../../app/game/systems/planetaryRegionsV2.ts) fournissent les huit champs de chaque profil et les prérequis. Les [rencontres](../../app/game/systems/planetaryFaunaV4.ts) fournissent les effectifs, les états, les dimensions, les identités et les conditions d’observation. Les abscisses et les hauteurs du terrain d’origine sont converties à **60 unités par mètre**. La simulation à 60 Hz utilise les volumes de la scène pour les déplacements et les lignes de vue. Les corps humains utilisent les modèles du projet dans `public/game/models/humains`. Les autres silhouettes s’appuient sur les planches communes de l’écologie V8 et les articulations du jeu.

- `node scripts/spee-chart-sites.mjs --check` recalcule les ancrages de terrain, indépendamment de la visite.
- `node --test tests/spee-field-survey.test.mjs tests/spee-field-art.test.mjs tests/spee-starflight.test.mjs` contrôle les deux voies, la géométrie, les retours, les sauvegardes et les arcs orbitaux.
- `SPEE_V34_ALL=1 node --test tests/spee-field-survey.test.mjs tests/spee-field-art.test.mjs` parcourt physiquement les 240 voies avec un journal cumulatif et vérifie les 128 modèles de site. Les parcours pilotent la marche à partir de la boussole. Les dégâts sont comptabilisés séparément dans ce banc d’essai. Le jeu applique les dégâts au chasseur.

### Les quatre voies d’une chasse

Au-dessus d’Oseris-IV, Nivalis-K, Cinder-12, Naraka-Delta, Serekh-9, Pelagos-M, Mycora-V ou Acheron-Sigma, ouvre **1** en orbite stable. Lis le risque de la voie et la coupe horizontale. Les rectangles ambrés indiquent les dangers, les points clairs les prises. Le relief et les obstacles restent en place lors d’une visite libre. **Survoler l’aire de pose** engage un saut local. Tu peux reprendre les commandes, descendre et te poser. Ce repérage libre ne donne ni trophée ni droit de chasse.

- Approche une prise jusqu’à voir **E**. Une pression l’engage. Avance pour monter, recule pour descendre. Une branche traversée à la montée arrête l’ascension. La course permet de la dépasser.
- Sur une liane, balance-toi vers la gauche ou la droite. **N** lâche la ligne et ajoute l’élan au bond. **E** desserre la prise. En cas de manque de souffle, les mains lâchent aussi. La gravité du corps reprend le dessus.
- Pour plonger dans le chenal de Pelagos-M, nage vers le fond en baissant le regard. Relâche la direction pour remonter. Les cordes au-dessus des fosses se saisissent à la surface.
- Le carnet peut être refermé. Une sauvegarde conserve l’appui, la longueur de corde, l’angle, la vitesse angulaire ou la profondeur de nage. Un bond interrompu garde la règle du vol libre et reprend sur le sol à la verticale.

Les huit [plans de campagne](../../app/game/systems/worldBlueprints.ts) donnent 256 plateformes, 199 prises, 48 couverts, 35 zones dangereuses et 32 voies. Leurs abscisses et élévations suivent le rapport de 60 unités par mètre. Les 140 m de chaque plan s’inscrivent dans le terrain planétaire. Les écartements latéraux, les piles, les fonds sous-marins et la végétation de bordure relèvent de l’adaptation 3D. Le [pendule V112](../../app/game/systems/canopyTraversalV112.ts) travaille sur le corps de 72 × 116 unités par pas de 1/120 s. Les décors utilisent deux niveaux de détail, préparés en tâche de fond pour la vue rapprochée.

Contrôle local avec `SPEE_V34_ALL=1 node --test tests/spee-field-traversal.test.mjs tests/spee-field-art.test.mjs`. Le test parcourt les prises atteignables depuis le sol ou l’eau et contrôle les positions de toutes les plateformes. Il échantillonne les appuis par placement direct et vérifie aussi la conservation de l’élan et le rechargement en suspension.

### Les huit prises du registre

En orbite stable au-dessus d’**Oseris-IV**, ouvre **1** puis choisis **Engager la chasse**. Le carnet donne le mandat, les risques et les conditions du code. Chaque retour réussi ouvre la planète suivante. Si tu as déjà inscrit une reconnaissance, termine-la ou confirme le repli avant de repartir.

1. Choisis **Survoler l’aire de pose**. **N** engage la descente. Tu gardes la main sur le cap et la poussée. Sous 40 m, **E** amorce la pose. Une autre pression te met à pied.
2. Relève les trois indices avec **X**. Une pile peut te masquer un indice à portée. Décale-toi et vérifie aussi la hauteur. **E** récupère les objets. Le carnet indique le nombre de prises nécessaires avant de franchir le dernier seuil.
3. Observe la cible avant de la frapper. Les témoins orange annoncent une attaque. Sors de l’axe, garde assez d’endurance pour **Espace** ou cherche un couvert. Les lames, la lance et les tirs partagent les mêmes réserves que la chasse libre.
4. Prends appui au sol près du corps puis presse **E**. Exécute les six gestes quand le curseur atteint la zone claire. **Q** ou **A** vers la gauche, **D** vers la droite, **F** pour les lames, **E** pour valider. Sur écran tactile, presse directement le geste. Après une interruption, reviens au corps.
5. Le chasseur lève la prise et la navette vide rejoint le point de sortie. Son trajet dure douze secondes si l’aire est libre. Laisse la place au train, confirme la balise avec **E** puis approche de la rampe et embarque. Remonte en orbite pour que le clan inscrive la victoire.

| Monde et cible | À suivre sur place | Trophée |
|---|---|---|
| Oseris-IV · Commandante Vey | Récupère un objet. Les fusées peuvent révéler le camouflage. | Insigne de Vey |
| Nivalis-K · Cryostalker Alpha | Quatre prises. Attire la charge vers les piliers pour fissurer les plaques. | Crâne de Cryostalker |
| Cinder-12 · Le Bad Blood | Trois récupérations. Si la purge démarre, coupe les trois consoles en moins de 45 s, même après la chute de la cible. | Masque du Paria |
| Naraka-Delta · Hydre de vase | Surveille les trois têtes et contourne les flaques laissées par la bile. | Crâne trifide de l’Hydre |
| Serekh-9 · Matriarche Sandmaw | Les vibrations portent dans le sable. Quitte la zone d’émergence. | Mandibules de Sandmaw |
| Pelagos-M · Léviathan abyssal | Garde une esquive pour le sonar et surveille le chenal. | Crête du Léviathan |
| Mycora-V · Cœur-Mère mycélien | Sors de la voie touchée par les spores. | Noyau du Cœur-Mère |
| Acheron-Sigma · Gardien d’obsidienne | Alterne les armes et romps la ligne de vue lorsque le champ se charge. | Masque du Gardien |

À partir de Naraka-Delta, chaque mandat demande six prises et deux récupérations avant le combat final. **Retour au clan** rappelle les scores, les marques et l’honneur. La première prise de chaque monde est exposée au hangar. Rejouer peut améliorer la qualité et le record. Le rang exige toujours ses épreuves. Aux Forges, le permis et le rang Blooded permettent de réclamer le Skimmer après le retour de Serekh-9. Le clan vérifie l’identité et la date de la prise avant la remise.

#### Reprise au milieu du combat

Le relief et les silhouettes proches restent visibles pendant la préparation des détails. Le Léviathan emploie d’abord une peau de 5 630 triangles. La peau à 17 522 triangles se pose sur les mêmes articulations. Elle reste en mémoire quand on se retourne. En combat rapproché, le passage du modèle léger au modèle détaillé se fait à 43 m pour une grande proie articulée et à 23 m pour les animaux de patrouille. La distance de retour au modèle léger dépasse ce seuil d’au moins neuf mètres pour éviter les bascules à répétition.

Sur le récif, le Léviathan prévient le chasseur durant 0,45 s avant de bondir. L’arc de 0,9 s atteint 3,83 m au-dessus du terrain. Le mouvement latéral commence au départ du saut. La direction du corps suit la montée puis la descente. Le nuage d’impact dépend du sol et de la présence d’eau. Les durées et la hauteur viennent de la [fiche d’attaque](../../app/game/data/huntCourseV1.json).

Sur petit écran, **Outils** donne accès au voile, aux visions, aux pièges et au carnet. **Armes** ramène aux commandes de combat. **Second** alterne entre les deux usages de l’arme. Pendant le rite, le pavé de déplacement et les armes laissent la place aux quatre gestes.

#### Sources et limites

Les [ordres du jeu](../../app/game/data.ts), les [plans](../../app/game/systems/worldBlueprints.ts) et les [destinations](../../app/game/systems/planetaryDestinationsV1.ts) fixent les associations de la [fiche V3.4](SPEE_Reserves_V34.md). Les règles de combat partagent les [phases des chefs](../../app/game/systems/huntSystems.ts), leurs [attaques propres](../../app/game/systems/expansionBossSignaturesV1.ts), les [dangers](../../app/game/systems/huntCourseV1.ts), le [rite](../../app/game/systems/trophyRitual.ts) et le [calcul de l’honneur](../../app/game/systems/honorProgressionV166.ts). Les vingt-quatre indices et les quatorze objets se rapportent aux huit mandats de ce registre.

Les silhouettes articulées, leurs volumes en profondeur et les huit trophées en relief interprètent les illustrations et les gabarits de ce dépôt. Certaines espèces partagent une anatomie. Les trajectoires latérales, les appuis, la ligne de vue, les zones d’impact en profondeur et le vol de la navette vide relèvent de la mise en scène 3D. Le logiciel vérifie l’échelle des plans et les règles de progression. Il ne garantit pas une ressemblance visuelle exacte sous tous les angles.

#### Rejouer les contrôles

- `SPEE_V34_ALL=1 node --test --test-concurrency=1 tests/spee-field-trails.test.mjs tests/spee-field-art.test.mjs tests/spee-figure-stream.test.mjs tests/spee-convoy.test.mjs`
- Le pilote d’essai reprend le carnet entre les huit départs. Chaque sortie commence avec un chasseur reposé, dans une nouvelle simulation du vol. Les trajets orbitaux sont accélérés. Au sol, le chasseur marche, combat, accomplit le rite et embarque par les commandes du moteur. Les durées de ce parcours sont des mesures de simulation.
- Les contrôles de sauvegarde portent sur les étapes, les positions, les états des combattants, les délais de la navette et les justificatifs du garage. Un justificatif incohérent entraîne le refus de l’import.

### Pistes de Terre

Depuis la carte terrestre, ouvre **Y → Contrats de terrain**. En vol spatial autour de la Terre, passe par **Y → Registre Terre**. La recherche porte sur les régions, les titres, les cibles et les numéros des fiches. Le filtre **Ouvertes** conserve les pistes dont les conditions de départ sont remplies.

1. Consulte la carte du contrat. Choisis **Préparer le départ au hangar** pour rejoindre la coque à pied. La séparation transfère le repère à la navette. Le pilote garde la main sur le cap et la descente. Depuis l’orbite, le repère accompagne aussi une séparation immédiate. **Survol libre** permet de repartir au-dessus du secteur et demande confirmation avant de remplacer un vol indépendant.
2. En approche, les contrôles de pente, d’obstacles, de bâtiments, de gués et de pose se répartissent sur plusieurs images. La piste essaie d’abord seize orientations autour du repère. Si aucun passage ne convient, elle recherche une clairière voisine. Le registre signale tout échec. La première entrée à pied fixe le tracé pour la sortie.
3. Suis le cap au sol. Rejoins les repères en marchant, y compris les détours du plan. L’équipement, le relief et l’eau influencent le passage. **Détails** déplie la carte locale. Les touches **1 à 9** et les boutons de la visière servent aux gestes, à l’observation, aux ordres de groupe et aux décisions. Un filtre de visée ou un changement de posture conserve le délai déjà écoulé.
4. Dans un duel, pare la charge, feinte la garde, esquive le danger ou coupe la fuite. Une menace laisse 2,4 secondes. L’ouverture dure 1,5 seconde. Oriente la vue avant de frapper. La lame porte à 2,55 m, le filet à 6,5 m. Le temps écoulé peut faire perdre l’ouverture ou infliger une blessure. Le coup et le choix final restent à la main du joueur.
5. Pour déposer la fiche, atteins une sortie, scelle le relevé et remonte à bord à proximité du site. Le registre conserve les prises, les choix, les pages du Patient et les marques de l’Ancien dans la partie. Les 26 exercices de reconnaissance gardent leur historique distinct. Les relevés 01A, 02A et 03A servent de prérequis. Une reconnaissance de 04A laisse le sort de Carver en suspens.

**La troupe du delta.** À l’Okavango, choisis le crépuscule ou la nuit sur la fiche 01B. Observe les lionnes depuis les repères puis reviens par la levée avant de déposer le relevé. La crue coupe le raccourci.

**ARGOS.** À Norilsk, le brouillage et les conditions du duel comptent. En cas de capture, retrouve ta liberté, les casiers et les captifs dans les six pièces de la base. Le compte à rebours avance par tranches de quinze secondes de jeu. Au bout de quinze minutes, le clan peut intervenir. La dette et le matériel encore retenu persistent après la sortie. Une expédition de récupération permet de rejoindre les consignes puis le toit.

**Rangs et chronique.** Les épreuves 06C, 12C et 18C du registre de reconnaissance ouvrent les grades de terrain. Après les deux dernières, une confirmation permet de franchir successivement les ellipses E3 et E4. Elles déterminent l’accès aux départs et aux gages de la chronique. Le globe conserve sa date de simulation, son relief et ses images actuelles.

#### Repères, sources et limites

Les [fiches de campagne](../campagne/TERRE_FICHES_MISSIONS_20261122.md), les [règles du journal](../../app/game/systems/earthFieldJournal.ts) et le [repérage de la troupe](../../app/game/systems/earthLionSurveyV174.ts) déterminent les parcours et les issues. Chaque case de la grille héritée occupe cinq mètres sur la tangente locale WGS84. Le départ à pied commence à 24 m du point de pose. Vingt régions reprennent les coordonnées du registre. Pour New York, le rendez-vous sur la Great Lawn de Central Park est un choix de mise en scène SPEE.

Les objets d’enquête, la base, les protagonistes et les crues de scénario sont des ajouts de jeu. Leur placement suit le terrain chargé. Les eaux de mission disparaissent avec le camp et la Terre reste protégée du terrassement. Les douze [modèles articulés](../../scripts/blender/spee_faune_terre.py) complètent les animaux du dépôt avec trois niveaux de détail chacun. Les tenues humaines et les bâtiments des missions restent des interprétations des fiches.

Pour rejouer les contrôles locaux depuis la racine du dépôt avec les médias du jeu, lance

```sh
SPEE_EARTH_ALL=1 node --test tests/spee-earth-duty.test.mjs tests/spee-earth-herd.test.mjs tests/spee-space.test.mjs
```

Le contrôle de marche prépare les prérequis de reconnaissance puis place la coque à trois mètres du sol. Les commandes de déplacement, de visée et de combat font le reste jusqu’à la remontée. Les tests de sortie du hangar et de franchissement de l’atmosphère s’exécutent séparément.

## Contrôles de référence

| Scénario | Critère contrôlé |
|---|---|
| Milieux | Les 847 écorégions sont représentées sur la grille à 30″. Contrôle du contenu des 463 secteurs, des 14 biomes et des 12 silhouettes végétales sur deux variantes et trois niveaux de détail. |
| Sol et prairies | [14 matériaux](../../tests/spee-earth-beds.test.mjs), [trois niveaux de végétation](../../tests/spee-earth-tufts.test.mjs) et [rendu WebGL hors connexion](../../tests/spee-earth-underfoot.test.mjs). Le même relief sert aux contrôles de couleur, de mouvement, de visibilité et de libération des textures. |
| Mammifères terrestres | [Milieux, anatomie, empreintes et sauvegarde](../../tests/spee-earth-wildlife.test.mjs). [Rendu hors ligne](../../tests/spee-earth-skins.test.mjs) des silhouettes et des modèles en optique et en thermique. Avec `SPEE_EARTH_ALL=1` et Chromium, les 89 modèles passent devant la même caméra pour contrôler gabarit et mémoire. |
| Contrats de Terre | [144 parcours](../../tests/fixtures/spee-terre-v171.json) dans 21 régions. 361 objectifs et 55 duels. Sur le relief fourni, les seize orientations suffisent dans chaque cas. 42 197 pas de 100 ms pour le parcours de référence, 4 088 ordres, 50 trophées. |
| ARGOS | Deux issues après capture. Évasion par les pièces de la base, puis sur une autre partie, sauvetage et retour pour le matériel. |
| Registre terrestre | Dans Chromium, départ préparé vers le Kimberley et repère vérifié au hangar. Contrôle du registre, de la marche et du duel à quinze formats de 320 × 568 à 1 180 × 736. |
| Noms de lieux | 1 306 380 repères naturels et 2 224 884 entrées de recherche reliés aux mêmes points. Sélection du Fuji, du Vinson, de l’Ararat et de l’Everest dans le navigateur. |
| Relief connecté | 57 réponses réelles décodées dans dix fenêtres, dont deux changements de maille et le méridien 180°. 5 000 points de raccord sur des pentes synthétiques. Grenoble en vol après coupure du réseau et 12 lectures du cache dans Chromium. |
| Couleurs de surface | 74 images, 68 729 475 pixels couverts sur 68 740 866. Contrôle du Fuji, du Vinson, de Paris et de l’Everest hors connexion. Les normales de pente sont interpolées entre les anneaux. Les points de contact et le budget de 194 024 octets GPU par anneau restent inchangés. |
| Modèles de surface | 18 277 519 valeurs décodées, 79 fenêtres, 20 sites de mission couverts. À 27,98791° N et 86,92529° E, le relief de jeu reste à 8 848 m de la carte au vol. Le radar interpolé donne environ 8 700 m. |
| Altimétrie mondiale | 37 333 440 hauteurs EGM2008 relues au centimètre stocké. Les 21 points de contrôle PROJ couvrent les pôles, les hautes montagnes et les deux côtés du méridien 180°. |
| Passage à 120 km | Six traversées dans Chromium, en cockpit et en caméra de poursuite. Écart de position du bras de caméra inférieur à un millionième de mètre. |
| Antarctique | 17 689 polygones détaillés. Sur 12 582 912 points de trois secteurs côtiers comparés aux archives SCAR avec GDAL, 57 écarts de classement, tous à moins de 5 cm du trait encodé. Reprise au-dessus de Ross à 120 et 600 m, survol et zoom de McMurdo, du front de Ross et de la péninsule. |
| Front de Ross | Près du méridien de changement de date, arrêt des quatre coques à 18 m au-dessus de l’eau, montée puis passage au-dessus du front. Géométrie contrôlée à 2, 6, 19, 70 et 1 800 m. Poser, débarquement, retour à bord, refus du poser en mer. |
| Terre sans réseau | 1 036 800 cellules, 2 880 sondages aux pôles, 720 raccords à l’antiméridien et 2 409 repères contrôlés. |
| Largage planétaire | Séparation, annulation, palier, changement de cap au pôle Sud et reprise des trois modes. Les essais de rentrée depuis 120 km couvrent le Sahara, la vallée de la Mort et l’Antarctique. |
| Module orbital | Vérification du rang à la forge, changement de coque, sauvegarde, gabarit fermé et trois charnières. Retour au treuil puis refus du second tir. |
| Réserves | 45 combinaisons de lieu et de moyen. Traque jouée sur Oth-Varr, capture, retour à pied, décollage, reprise en orbite, saut, amarrage et bilan. Repli confirmé sur Iskhel. |
| Registre terrestre | 20 arrivées, marche vers la marque, remontée à bord et un seul rapport par site. |
| Mémoire | 257 systèmes dans une session de navigateur, 128 sites par système, transfert, réouverture, quota et conflit d’écriture. |
| Coque et hangar | Départ, voyage, sortie sur la Lune, récupération et amarrage dans le même contexte WebGL. |
| Monde natal | Accès aux 43 intérieurs, visites, soins, enquête et parcours régionaux. |
| Seuils | 430 sorties simulées sur les 43 entrées et retour progressif en vue arrière. Contrôle du dégagement de la halle du marché en jeu. |
| Contrats | 32 remises obtenues par les gestes du jeu dans les dix régions. Dans Chromium, « Sous la cuirasse de cendre » rapporte 2 + 18 marques. Le paiement survit à la copie de la partie. Les essais repositionnent le personnage entre des points de contrôle. |
| Speeder | Gabarit de la coque et des bras sur 31 positions, quatre appuis du pilote, fret, aller-retour et reprise. |
| Forges et dépôt | Aller-retour à pied au pas de 1/60 s. 39 156 points de l’aire de manœuvre au niveau du sol prévu. Gabarits fermés mesurés sur les quatre modèles. Contrôles de l’interface de 320 à 1 270 px de large. |
| Convoi | Huit horaires de départ sur le parcours lourd. En jeu, attelage de 150 kg, virages en vue haute, retour sans collision, remise puis reprise de la sauvegarde. Les essais par navigateur placent le pilote au dépôt et rejouent les commandes. |
| Skimmer des dunes | Les huit prises du registre apparaissent au hangar. Après attribution aux Forges, essai en jeu avec une caisse de 25 kg, passage des balises sans collision, remise au dépôt puis export et reprise de la partie. Le contrôle place le pilote aux Forges puis à la piste. |
| Chargement à distance | Sur la piste d’initiation, le décor et les deux porteurs passent ensemble de 28 702 à 174 triangles au loin. La cour reste prête dans toutes les directions. |
| Registre | 120 régions, dont 40 couvertes. 152 616 sondages tous les 20 cm au plus. Contrôle de la caméra dans le passage, du seuil, des deux voies et des positions après déplacement de l’origine flottante. |
| Oseris-II | Dans Chromium, inscription de la voie haute, survol, descente, pose, sortie à pied, sept étapes, retour à bord, rapport en orbite et ouverture de la deuxième région. |
| Chasses du registre | Huit retours victorieux en 46 903 pas de simulation au sol. Le [journal d’essai](../../tests/fixtures/spee-chasses-v34.json) contient 24 indices, 14 récupérations, 41 prises secondaires, 3 consoles et 48 gestes. Ces huit parcours rapportent ensemble 4 451 marques et 3 161 points d’honneur. |
| Reprise en combat | Dans Chromium à 960 × 564 sur processeur, le premier rendu du Léviathan demande 41 programmes graphiques contre 152 lors de la mesure initiale. La tenue de l’adversaire de Cinder-12 et les deux peaux du Léviathan apparaissent sans abandon du calcul en arrière-plan. Les tests parcourent 13 anatomies et 9 tenues. |
| Petits écrans | Quinze formats de 320 × 568 à 1 180 × 736. Les commandes visibles dans la rencontre avec Vey restent dans le cadre. Le contrôle vérifie les rectangles, le centre tactile et le débordement des textes dans chaque mode. |
| Rite de Vey | Dans Chromium, quatre gestes au clavier et deux par les boutons du jeu. Contrôle du centre de chaque bouton de 320 à 1 180 px de large, en portrait et en paysage. |
| Mur des trophées | Essai en soute avec 76 prises. Le passage de quatre à six alcôves coûte 120 marques. Après rechargement, les 72 supports et le porteur attribué restent disponibles. |

Les compteurs de [progression](../progression.json) portent sur des écarts définis à l’avance. La couverture exhaustive des variantes, arènes et cages reste à contrôler. Les mesures de rendu logiciel servent à repérer des défauts. Une fréquence d’images sur machine de jeu exige une mesure sur ce matériel.
